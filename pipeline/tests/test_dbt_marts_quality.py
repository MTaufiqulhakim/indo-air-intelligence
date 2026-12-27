import os
import subprocess
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

import duckdb
import pytest

from indo_air.config import CITIES
from indo_air.ingest.bronze_store import upsert_bronze_records

PIPELINE_ROOT = Path(__file__).resolve().parents[1]
DBT_DIR = PIPELINE_ROOT / "dbt"


def _dbt_executable() -> str:
    candidate = Path(sys.executable).parent / ("dbt.exe" if os.name == "nt" else "dbt")
    return str(candidate) if candidate.exists() else "dbt"


def _run_dbt(args: list[str], bronze_dir: Path, duckdb_path: Path) -> subprocess.CompletedProcess:
    env = os.environ.copy()
    env["INDO_AIR_BRONZE_DIR"] = bronze_dir.resolve().as_posix()
    env["INDO_AIR_DUCKDB_PATH"] = duckdb_path.resolve().as_posix()
    return subprocess.run(
        [_dbt_executable(), *args, "--profiles-dir", str(DBT_DIR)],
        cwd=str(DBT_DIR),
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )


def _seed_synthetic_15_city_bronze(
    bronze_dir: Path,
    *,
    days: int = 10,
    bad_humidity: bool = False,
) -> None:
    """Build deterministic 15-city synthetic hourly data testing all 4 analytics."""
    start_utc = datetime(2026, 6, 1, 0, 0, tzinfo=UTC)
    ing_ts = datetime(2026, 6, 12, 0, 0, tzinfo=UTC)
    aq_rows: list[dict] = []
    era5_rows: list[dict] = []
    fc_rows: list[dict] = []

    for city in CITIES:
        for h in range(days * 24):
            ts_utc = start_utc + timedelta(hours=h)
            local_dt = ts_utc + timedelta(hours=city.utc_offset_hours)
            local_hour = local_dt.hour
            local_day_idx = (local_dt.date() - start_utc.date()).days
            is_night = local_hour >= 22 or local_hour <= 5
            is_rush = local_hour in (6, 7, 8, 9, 17, 18, 19, 20)

            pm25 = 24.0 if is_night else 18.0
            no2 = 28.0 if is_rush else 14.0
            so2 = 8.0
            precip = 0.0
            wind = 4.0 if is_night else 9.0
            humidity = 84.0 if is_night else 65.0

            if city.city_id == "jakarta":
                # 5-day streak (days 0..4), clean day 5, 2-day streak (6..7), clean day 8,
                # and high on days 9..10 so partial day 0 + day 10 sum to a complete 24h high day
                if local_day_idx in (0, 1, 2, 3, 4, 6, 7, 9, 10):
                    pm25 = 40.0 if is_night else 20.0
                else:
                    pm25 = 12.0 if is_night else 6.0
                no2 = 42.0 if is_rush else 12.0
                so2 = 7.0
            elif city.city_id == "cilegon":
                pm25 = 35.0 if is_night else 31.0
                no2 = 22.0 if is_rush else 20.0
                so2 = 42.0
            elif city.city_id == "manado":
                pm25 = 7.0 if is_night else 5.0
                no2 = 5.0 if is_rush else 4.0
                so2 = 2.0
            elif city.city_id == "bandung":
                # Cleanest window engineered at local hours 12, 13, 14
                pm25 = 8.0 if local_hour in (12, 13, 14) else 30.0
                # Single 2-hour moderate rain storm on day 3 starting at h=80 (after >3 dry hours)
                if h in (77, 78, 79):
                    pm25 = 50.0
                elif h == 80:
                    precip = 5.0
                    pm25 = 48.0
                elif h == 81:
                    precip = 4.0
                    pm25 = 40.0
                elif h == 82:
                    pm25 = 30.0
                elif h in (83, 84, 85, 86):
                    pm25 = 35.0

            if bad_humidity and city.city_id == "jakarta" and h == 5:
                humidity = 140.0

            aq_rows.append(
                {
                    "city_id": city.city_id,
                    "timestamp_utc": ts_utc,
                    "_ingested_at_utc": ing_ts,
                    "_source_api": "open_meteo_air_quality",
                    "pm2_5": pm25,
                    "pm10": pm25 * 1.6,
                    "nitrogen_dioxide": no2,
                    "sulphur_dioxide": so2,
                    "ozone": 30.0,
                    "carbon_monoxide": 350.0,
                    "us_aqi": min(300.0, pm25 * 2.5),
                }
            )
            weather_row = {
                "city_id": city.city_id,
                "timestamp_utc": ts_utc,
                "_ingested_at_utc": ing_ts,
                "_source_api": "open_meteo_era5" if h < (days - 2) * 24 else "open_meteo_forecast",
                "temperature_2m": 26.0 if is_night else 31.0,
                "relative_humidity_2m": humidity,
                "precipitation": precip,
                "wind_speed_10m": wind,
                "wind_direction_10m": 135.0,
                "surface_pressure": 1010.0,
                "shortwave_radiation": 0.0 if is_night else 450.0,
            }
            if h < (days - 2) * 24:
                era5_rows.append(weather_row)
            else:
                fc_rows.append(weather_row)

    upsert_bronze_records(bronze_dir, "air_quality", aq_rows)
    upsert_bronze_records(bronze_dir, "weather_era5", era5_rows)
    upsert_bronze_records(bronze_dir, "weather_forecast", fc_rows)


def test_analytical_marts_and_quality_gates_pass_on_valid_fixture(tmp_path: Path) -> None:
    bronze_dir = tmp_path / "bronze"
    duckdb_path = tmp_path / "warehouse.duckdb"
    _seed_synthetic_15_city_bronze(bronze_dir, days=10)

    res = _run_dbt(
        ["build", "--exclude", "tag:live_freshness"],
        bronze_dir=bronze_dir,
        duckdb_path=duckdb_path,
    )
    assert res.returncode == 0, f"dbt build failed:\nSTDOUT:\n{res.stdout}\nSTDERR:\n{res.stderr}"

    con = duckdb.connect(str(duckdb_path), read_only=True)
    try:
        # 1. Night-time trapping ratio & gaps-and-islands longest streak for Jakarta
        nt = con.execute(
            "SELECT night_to_day_ratio FROM gold.mart_night_trapping WHERE city_id = 'jakarta'"
        ).fetchone()
        assert nt is not None and nt[0] == pytest.approx(2.0, rel=0.05)

        ov = con.execute(
            "SELECT longest_who_exceedance_streak_days FROM gold.mart_city_overview "
            "WHERE city_id = 'jakarta'"
        ).fetchone()
        assert ov is not None and ov[0] == 5

        # 2. Rain washout: 2-hour storm counts as 1 onset event, t+1 = -20%, t+2 = -40%
        rw = con.execute(
            """
            SELECT lag_hour, event_count, mean_pct_change, is_low_sample
            FROM gold.mart_rain_washout
            WHERE city_id = 'bandung' AND intensity_tier = 'moderate' AND lag_hour IN (1, 2)
            ORDER BY lag_hour
            """
        ).fetchall()
        assert len(rw) == 2
        assert rw[0][1] == 1
        assert rw[0][2] == pytest.approx(-20.0, abs=0.5)
        assert rw[0][3] is True
        assert rw[1][2] == pytest.approx(-40.0, abs=0.5)

        # National rollup exists
        nat_rw = con.execute(
            "SELECT COUNT(*) FROM gold.mart_rain_washout WHERE city_id = 'all_cities'"
        ).fetchone()[0]
        assert nat_rw > 0

        # 3. Signatures cover all 15 cities and classify archetypes sensibly
        sig_rows = dict(
            con.execute(
                "SELECT city_id, signature_archetype FROM gold.mart_city_signatures"
            ).fetchall()
        )
        assert len(sig_rows) == 15
        assert sig_rows["manado"] == "Coastal Clean Baseline"
        assert sig_rows["cilegon"] == "Industrial-Persistent"
        assert sig_rows["jakarta"] == "Transport-Dominated"

        # 4. Safe outdoor windows picks 12:00-15:00 for Bandung
        sw = con.execute(
            """
            SELECT best_outdoor_window_label
            FROM gold.mart_safe_outdoor_windows
            WHERE city_id = 'bandung' AND day_type = 'all'
            LIMIT 1
            """
        ).fetchone()
        assert sw is not None and sw[0] == "12:00-15:00"
    finally:
        con.close()


def test_physical_bounds_quality_gate_fails_on_impossible_humidity(tmp_path: Path) -> None:
    bronze_dir = tmp_path / "bronze"
    duckdb_path = tmp_path / "warehouse.duckdb"
    _seed_synthetic_15_city_bronze(bronze_dir, days=4, bad_humidity=True)

    run_res = _run_dbt(
        ["seed"],
        bronze_dir=bronze_dir,
        duckdb_path=duckdb_path,
    )
    assert run_res.returncode == 0
    model_res = _run_dbt(
        ["run", "--select", "silver", "gold.core"],
        bronze_dir=bronze_dir,
        duckdb_path=duckdb_path,
    )
    assert model_res.returncode == 0

    test_res = _run_dbt(
        ["test", "--select", "assert_physical_bounds_air_weather"],
        bronze_dir=bronze_dir,
        duckdb_path=duckdb_path,
    )
    assert test_res.returncode != 0


def test_completeness_gate_fails_on_null_pm25_majority(tmp_path: Path) -> None:
    bronze_dir = tmp_path / "bronze"
    duckdb_path = tmp_path / "warehouse.duckdb"
    _seed_synthetic_15_city_bronze(bronze_dir, days=4)

    # Overwrite 20% of Jakarta hours with NULL pm2_5 -> must fail >= 90% completeness gate
    start_utc = datetime(2026, 6, 1, 0, 0, tzinfo=UTC)
    ing_ts = datetime(2026, 6, 13, 0, 0, tzinfo=UTC)
    null_rows = [
        {
            "city_id": "jakarta",
            "timestamp_utc": start_utc + timedelta(hours=h),
            "_ingested_at_utc": ing_ts,
            "_source_api": "open_meteo_air_quality",
            "pm2_5": None,
            "pm10": 40.0,
            "nitrogen_dioxide": 15.0,
            "sulphur_dioxide": 6.0,
            "ozone": 30.0,
            "carbon_monoxide": 350.0,
            "us_aqi": 70.0,
        }
        for h in range(24)
    ]
    upsert_bronze_records(bronze_dir, "air_quality", null_rows)

    assert _run_dbt(["seed"], bronze_dir=bronze_dir, duckdb_path=duckdb_path).returncode == 0
    assert (
        _run_dbt(
            ["run", "--select", "silver", "gold.core"],
            bronze_dir=bronze_dir,
            duckdb_path=duckdb_path,
        ).returncode
        == 0
    )
    test_res = _run_dbt(
        ["test", "--select", "assert_city_completeness_and_rowcount"],
        bronze_dir=bronze_dir,
        duckdb_path=duckdb_path,
    )
    assert test_res.returncode != 0


def test_rain_washout_ignores_non_adjacent_next_hour_for_intensity_tier(tmp_path: Path) -> None:
    bronze_dir = tmp_path / "bronze"
    duckdb_path = tmp_path / "warehouse.duckdb"
    _seed_synthetic_15_city_bronze(bronze_dir, days=5)

    # Inject a light rain onset (1.0 mm/h) at h=30 for Makassar, remove h=31,
    # and inject heavy rain (12.0 mm/h) at h=32 -> must NOT be classified as heavy
    start_utc = datetime(2026, 6, 1, 0, 0, tzinfo=UTC)
    ing_ts = datetime(2026, 6, 13, 0, 0, tzinfo=UTC)
    import pyarrow.parquet as pq

    part_path = bronze_dir / "air_quality" / "2026-06.parquet"
    aq_rows = [
        r
        for r in pq.read_table(part_path).to_pylist()
        if not (
            r["city_id"] == "makassar" and r["timestamp_utc"] == start_utc + timedelta(hours=31)
        )
    ]
    part_path.unlink()
    upsert_bronze_records(bronze_dir, "air_quality", aq_rows)

    era5_updates = [
        {
            "city_id": "makassar",
            "timestamp_utc": start_utc + timedelta(hours=30),
            "_ingested_at_utc": ing_ts,
            "_source_api": "open_meteo_era5",
            "temperature_2m": 28.0,
            "relative_humidity_2m": 80.0,
            "precipitation": 1.0,
            "wind_speed_10m": 6.0,
            "wind_direction_10m": 120.0,
            "surface_pressure": 1010.0,
            "shortwave_radiation": 200.0,
        },
        {
            "city_id": "makassar",
            "timestamp_utc": start_utc + timedelta(hours=32),
            "_ingested_at_utc": ing_ts,
            "_source_api": "open_meteo_era5",
            "temperature_2m": 28.0,
            "relative_humidity_2m": 80.0,
            "precipitation": 12.0,
            "wind_speed_10m": 6.0,
            "wind_direction_10m": 120.0,
            "surface_pressure": 1010.0,
            "shortwave_radiation": 200.0,
        },
    ]
    upsert_bronze_records(bronze_dir, "weather_era5", era5_updates)

    assert _run_dbt(["seed"], bronze_dir=bronze_dir, duckdb_path=duckdb_path).returncode == 0
    assert (
        _run_dbt(
            ["run", "--select", "silver", "gold.core", "mart_rain_washout"],
            bronze_dir=bronze_dir,
            duckdb_path=duckdb_path,
        ).returncode
        == 0
    )

    con = duckdb.connect(str(duckdb_path), read_only=True)
    try:
        heavy_count = con.execute(
            "SELECT COUNT(*) FROM gold.mart_rain_washout "
            "WHERE city_id = 'makassar' AND intensity_tier = 'heavy'"
        ).fetchone()[0]
        light_count = con.execute(
            "SELECT COUNT(*) FROM gold.mart_rain_washout "
            "WHERE city_id = 'makassar' AND intensity_tier = 'light'"
        ).fetchone()[0]
        assert heavy_count == 0
        assert light_count > 0
    finally:
        con.close()
