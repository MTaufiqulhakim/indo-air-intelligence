import os
import subprocess
import sys
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

import duckdb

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


def test_dbt_silver_stitching_and_gold_star_schema(tmp_path: Path) -> None:
    bronze_dir = tmp_path / "bronze"
    duckdb_path = tmp_path / "warehouse.duckdb"
    ing_old = datetime(2026, 7, 1, 1, 0, tzinfo=UTC)
    ing_new = datetime(2026, 7, 2, 1, 0, tzinfo=UTC)

    # Review Focus #2: UTC-to-WITA (+8) vs WIB (+7) midnight & month-boundary rollover
    ts_boundary_1 = datetime(2026, 6, 30, 16, 0, tzinfo=UTC)  # JKT: Jun 30 23:00; MKS: Jul 1 00:00
    ts_boundary_2 = datetime(2026, 6, 30, 17, 0, tzinfo=UTC)  # JKT: Jul 1 00:00;  MKS: Jul 1 01:00
    ts_null = datetime(2026, 6, 30, 18, 0, tzinfo=UTC)

    aq_rows = []
    era5_rows = []
    fc_rows = []
    for city_id in ("jakarta", "makassar"):
        for idx, ts in enumerate((ts_boundary_1, ts_boundary_2, ts_null)):
            pm25 = None if ts == ts_null else 20.0 + idx * 10.0
            aq_rows.append(
                {
                    "city_id": city_id,
                    "timestamp_utc": ts,
                    "_ingested_at_utc": ing_old,
                    "_source_api": "open_meteo_air_quality",
                    "pm2_5": pm25,
                    "pm10": 45.0,
                    "nitrogen_dioxide": 18.0,
                    "sulphur_dioxide": 6.0,
                    "ozone": 32.0,
                    "carbon_monoxide": 340.0,
                    "us_aqi": 72.0,
                }
            )
            # Forecast covers all 3 hours with temp 28.0
            fc_rows.append(
                {
                    "city_id": city_id,
                    "timestamp_utc": ts,
                    "_ingested_at_utc": ing_new,
                    "_source_api": "open_meteo_forecast",
                    "temperature_2m": 28.0,
                    "relative_humidity_2m": 80.0,
                    "precipitation": 0.0,
                    "wind_speed_10m": 5.0,
                    "wind_direction_10m": 120.0,
                    "surface_pressure": 1010.0,
                    "shortwave_radiation": 0.0,
                }
            )
        # ERA5 covers only ts_boundary_1 with temp 26.5 -> must override forecast despite older ts
        era5_rows.append(
            {
                "city_id": city_id,
                "timestamp_utc": ts_boundary_1,
                "_ingested_at_utc": ing_old,
                "_source_api": "open_meteo_era5",
                "temperature_2m": 26.5,
                "relative_humidity_2m": 82.0,
                "precipitation": 0.0,
                "wind_speed_10m": 4.2,
                "wind_direction_10m": 115.0,
                "surface_pressure": 1011.0,
                "shortwave_radiation": 0.0,
            }
        )

    # Extra 24h prior row for Jakarta to verify rolling window behavior
    ts_earlier = ts_boundary_1 - timedelta(hours=1)
    aq_rows.append(
        {
            "city_id": "jakarta",
            "timestamp_utc": ts_earlier,
            "_ingested_at_utc": ing_old,
            "_source_api": "open_meteo_air_quality",
            "pm2_5": 10.0,
            "pm10": 30.0,
            "nitrogen_dioxide": 12.0,
            "sulphur_dioxide": 4.0,
            "ozone": 25.0,
            "carbon_monoxide": 280.0,
            "us_aqi": 45.0,
        }
    )
    era5_rows.append(
        {
            "city_id": "jakarta",
            "timestamp_utc": ts_earlier,
            "_ingested_at_utc": ing_old,
            "_source_api": "open_meteo_era5",
            "temperature_2m": 27.0,
            "relative_humidity_2m": 78.0,
            "precipitation": 0.0,
            "wind_speed_10m": 6.0,
            "wind_direction_10m": 110.0,
            "surface_pressure": 1011.0,
            "shortwave_radiation": 0.0,
        }
    )

    upsert_bronze_records(bronze_dir, "air_quality", aq_rows)
    upsert_bronze_records(bronze_dir, "weather_era5", era5_rows)
    upsert_bronze_records(bronze_dir, "weather_forecast", fc_rows)

    res = _run_dbt(
        [
            "build",
            "--select",
            "dim_city_seed",
            "silver",
            "gold.core",
            "--exclude",
            "gold.marts",
            "tag:live_freshness",
            "assert_city_completeness_and_rowcount",
        ],
        bronze_dir=bronze_dir,
        duckdb_path=duckdb_path,
    )
    assert res.returncode == 0, f"dbt failed:\nSTDOUT:\n{res.stdout}\nSTDERR:\n{res.stderr}"

    con = duckdb.connect(str(duckdb_path), read_only=True)
    try:
        assert con.execute("SELECT COUNT(*) FROM gold.dim_city").fetchone()[0] == 15

        # Verify ERA5 overrides Forecast on ts_boundary_1; Forecast fills ts_boundary_2
        jkt_rows = con.execute(
            """
            SELECT local_date, local_hour, day_period, weather_source, temperature_2m,
                   pm2_5, pm25_rolling_24h, is_pm25_missing
            FROM gold.fact_hourly_air_weather
            WHERE city_id = 'jakarta'
            ORDER BY timestamp_utc
            """
        ).fetchall()
        assert len(jkt_rows) == 4
        # Row 1: ts_boundary_1 -> 2026-06-30 23:00 WIB, era5_archive, temp 26.5, rolling 15.0
        assert jkt_rows[1][0] == date(2026, 6, 30)
        assert jkt_rows[1][1] == 23
        assert jkt_rows[1][2] == "night_trapping"
        assert jkt_rows[1][3] == "era5_archive"
        assert jkt_rows[1][4] == 26.5
        assert jkt_rows[1][6] == 15.0
        # Row 2: ts_boundary_2 -> 2026-07-01 00:00 WIB, forecast_recent, temp 28.0
        assert jkt_rows[2][0] == date(2026, 7, 1)
        assert jkt_rows[2][1] == 0
        assert jkt_rows[2][3] == "forecast_recent"
        assert jkt_rows[2][4] == 28.0
        # Row 3: ts_null -> raw NULL preserved, never zero-filled
        assert jkt_rows[3][5] is None
        assert jkt_rows[3][7] is True

        # Review Focus #2: Makassar (+8) rolls over to 2026-07-01 00:00 at 2026-06-30 16:00Z
        mks_row = con.execute(
            """
            SELECT local_date, local_hour, day_period
            FROM gold.fact_hourly_air_weather
            WHERE city_id = 'makassar'
            ORDER BY timestamp_utc
            LIMIT 1
            """
        ).fetchone()
        assert mks_row == (date(2026, 7, 1), 0, "night_trapping")
    finally:
        con.close()
