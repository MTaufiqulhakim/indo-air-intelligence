from datetime import UTC, datetime
from pathlib import Path

import pyarrow.parquet as pq

from indo_air.ingest.bronze_store import (
    has_bronze_data,
    prune_bronze_retention,
    upsert_bronze_records,
)


def _aq_row(
    city_id: str,
    ts: datetime,
    ingested_at: datetime,
    pm25: float | None = 25.0,
) -> dict:
    return {
        "city_id": city_id,
        "timestamp_utc": ts,
        "_ingested_at_utc": ingested_at,
        "_source_api": "open_meteo_air_quality",
        "pm2_5": pm25,
        "pm10": 40.0,
        "nitrogen_dioxide": 15.0,
        "sulphur_dioxide": 5.0,
        "ozone": 30.0,
        "carbon_monoxide": 350.0,
        "us_aqi": 78.0,
    }


def test_upsert_creates_monthly_parquet_partitions_and_is_idempotent(tmp_path: Path) -> None:
    assert not has_bronze_data(tmp_path)
    t1 = datetime(2026, 6, 30, 23, 0, tzinfo=UTC)
    t2 = datetime(2026, 7, 1, 0, 0, tzinfo=UTC)
    ing = datetime(2026, 7, 1, 2, 0, tzinfo=UTC)
    records = [_aq_row("jakarta", t1, ing, 21.5), _aq_row("jakarta", t2, ing, 19.0)]

    first = upsert_bronze_records(tmp_path, "air_quality", records)
    second = upsert_bronze_records(tmp_path, "air_quality", records)

    assert first == {"2026-06": 1, "2026-07": 1}
    assert second == {"2026-06": 1, "2026-07": 1}
    assert (tmp_path / "air_quality" / "2026-06.parquet").exists()
    assert (tmp_path / "air_quality" / "2026-07.parquet").exists()


def test_upsert_replaces_older_ingested_row_for_same_key(tmp_path: Path) -> None:
    ts = datetime(2026, 7, 5, 12, 0, tzinfo=UTC)
    old_ing = datetime(2026, 7, 5, 13, 0, tzinfo=UTC)
    new_ing = datetime(2026, 7, 6, 13, 0, tzinfo=UTC)

    upsert_bronze_records(tmp_path, "air_quality", [_aq_row("bekasi", ts, old_ing, 30.0)])
    upsert_bronze_records(tmp_path, "air_quality", [_aq_row("bekasi", ts, new_ing, 42.5)])

    table = pq.read_table(tmp_path / "air_quality" / "2026-07.parquet")
    assert table.num_rows == 1
    assert table.column("pm2_5").to_pylist() == [42.5]
    assert table.column("_ingested_at_utc").to_pylist() == [new_ing]


def test_upsert_preserves_null_floats_in_arrow_schema(tmp_path: Path) -> None:
    ts = datetime(2026, 7, 5, 14, 0, tzinfo=UTC)
    ing = datetime(2026, 7, 5, 15, 0, tzinfo=UTC)
    upsert_bronze_records(tmp_path, "air_quality", [_aq_row("manado", ts, ing, None)])

    table = pq.read_table(tmp_path / "air_quality" / "2026-07.parquet")
    assert table.column("pm2_5").to_pylist() == [None]


def test_prune_bronze_retention_removes_expired_rows_and_empty_files(tmp_path: Path) -> None:
    ing = datetime(2026, 7, 10, 0, 0, tzinfo=UTC)
    old_ts = datetime(2026, 1, 1, 0, 0, tzinfo=UTC)
    keep_ts = datetime(2026, 7, 1, 0, 0, tzinfo=UTC)
    upsert_bronze_records(
        tmp_path,
        "air_quality",
        [_aq_row("jakarta", old_ts, ing, 18.0), _aq_row("jakarta", keep_ts, ing, 22.0)],
    )

    removed = prune_bronze_retention(
        tmp_path,
        "air_quality",
        cutoff_utc=datetime(2026, 2, 1, 0, 0, tzinfo=UTC),
    )

    assert removed == 1
    assert not (tmp_path / "air_quality" / "2026-01.parquet").exists()
    table = pq.read_table(tmp_path / "air_quality" / "2026-07.parquet")
    assert table.num_rows == 1


def test_has_bronze_data_requires_all_three_datasets(tmp_path: Path) -> None:
    ts = datetime(2026, 7, 5, 12, 0, tzinfo=UTC)
    ing = datetime(2026, 7, 5, 13, 0, tzinfo=UTC)
    upsert_bronze_records(tmp_path, "air_quality", [_aq_row("jakarta", ts, ing, 25.0)])
    # Only air_quality present -> weather_era5 & weather_forecast still missing
    assert not has_bronze_data(tmp_path)

    weather_row = {
        "city_id": "jakarta",
        "timestamp_utc": ts,
        "_ingested_at_utc": ing,
        "_source_api": "open_meteo_era5",
        "temperature_2m": 28.0,
        "relative_humidity_2m": 75.0,
        "precipitation": 0.0,
        "wind_speed_10m": 6.0,
        "wind_direction_10m": 120.0,
        "surface_pressure": 1010.0,
        "shortwave_radiation": 300.0,
    }
    upsert_bronze_records(tmp_path, "weather_era5", [weather_row])
    assert not has_bronze_data(tmp_path)

    upsert_bronze_records(
        tmp_path,
        "weather_forecast",
        [{**weather_row, "_source_api": "open_meteo_forecast"}],
    )
    assert has_bronze_data(tmp_path)
