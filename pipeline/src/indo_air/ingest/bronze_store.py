"""Idempotent monthly-partitioned Bronze Parquet storage with retention pruning."""

from __future__ import annotations

import os
from collections import defaultdict
from collections.abc import Sequence
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, Literal

import pyarrow as pa
import pyarrow.parquet as pq

from indo_air.config import AIR_QUALITY_VARS, WEATHER_VARS

BronzeDataset = Literal["air_quality", "weather_era5", "weather_forecast"]


def _build_schema(value_columns: tuple[str, ...]) -> pa.Schema:
    fields = [
        pa.field("city_id", pa.string(), nullable=False),
        pa.field("timestamp_utc", pa.timestamp("us", tz="UTC"), nullable=False),
        pa.field("_ingested_at_utc", pa.timestamp("us", tz="UTC"), nullable=False),
        pa.field("_source_api", pa.string(), nullable=False),
    ]
    fields.extend(pa.field(col, pa.float64(), nullable=True) for col in value_columns)
    return pa.schema(fields)


BRONZE_SCHEMAS: dict[BronzeDataset, pa.Schema] = {
    "air_quality": _build_schema(AIR_QUALITY_VARS),
    "weather_era5": _build_schema(WEATHER_VARS),
    "weather_forecast": _build_schema(WEATHER_VARS),
}


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def _records_to_table(records: Sequence[dict[str, Any]], schema: pa.Schema) -> pa.Table:
    columns: dict[str, list[Any]] = {field.name: [] for field in schema}
    for rec in records:
        for field in schema:
            val = rec.get(field.name)
            if val is not None and pa.types.is_timestamp(field.type):
                val = _as_utc(val)
            columns[field.name].append(val)
    arrays = [pa.array(columns[field.name], type=field.type) for field in schema]
    return pa.Table.from_arrays(arrays, schema=schema)


def _write_atomic(table: pa.Table, target_path: Path) -> None:
    target_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = target_path.with_suffix(".tmp.parquet")
    pq.write_table(table, tmp_path, compression="zstd")
    os.replace(tmp_path, target_path)


def upsert_bronze_records(
    bronze_root: Path,
    dataset: BronzeDataset,
    records: Sequence[dict[str, Any]],
) -> dict[str, int]:
    """Upsert hourly rows into monthly Parquet partitions keyed by (city_id, timestamp_utc)."""
    if not records:
        return {}

    schema = BRONZE_SCHEMAS[dataset]
    by_month: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for rec in records:
        ts = _as_utc(rec["timestamp_utc"])
        by_month[ts.strftime("%Y-%m")].append({**rec, "timestamp_utc": ts})

    dataset_dir = bronze_root / dataset
    dataset_dir.mkdir(parents=True, exist_ok=True)
    partition_counts: dict[str, int] = {}

    for ym, incoming in sorted(by_month.items()):
        part_path = dataset_dir / f"{ym}.parquet"
        merged_by_key: dict[tuple[str, datetime], dict[str, Any]] = {}

        if part_path.exists():
            existing = pq.read_table(part_path).to_pylist()
            for row in existing:
                key = (str(row["city_id"]), _as_utc(row["timestamp_utc"]))
                merged_by_key[key] = row

        for row in incoming:
            key = (str(row["city_id"]), _as_utc(row["timestamp_utc"]))
            ing_ts = _as_utc(row["_ingested_at_utc"])
            prior = merged_by_key.get(key)
            if prior is None or ing_ts >= _as_utc(prior["_ingested_at_utc"]):
                merged_by_key[key] = row

        ordered_rows = [merged_by_key[k] for k in sorted(merged_by_key)]
        table = _records_to_table(ordered_rows, schema)
        _write_atomic(table, part_path)
        partition_counts[ym] = table.num_rows

    return partition_counts


def prune_bronze_retention(
    bronze_root: Path,
    dataset: BronzeDataset,
    cutoff_utc: datetime,
) -> int:
    """Remove rows strictly older than cutoff_utc and delete emptied partition files."""
    dataset_dir = bronze_root / dataset
    if not dataset_dir.exists():
        return 0

    cutoff = _as_utc(cutoff_utc)
    schema = BRONZE_SCHEMAS[dataset]
    removed_total = 0

    for part_path in sorted(dataset_dir.glob("*.parquet")):
        rows = pq.read_table(part_path).to_pylist()
        kept = [r for r in rows if _as_utc(r["timestamp_utc"]) >= cutoff]
        removed = len(rows) - len(kept)
        if removed == 0:
            continue
        removed_total += removed
        if not kept:
            part_path.unlink()
        else:
            kept.sort(key=lambda r: (str(r["city_id"]), _as_utc(r["timestamp_utc"])))
            _write_atomic(_records_to_table(kept, schema), part_path)

    return removed_total


def has_bronze_data(bronze_root: Path) -> bool:
    """Return True only when all 3 Bronze datasets have at least one Parquet partition."""
    for dataset in ("air_quality", "weather_era5", "weather_forecast"):
        ds_dir = bronze_root / dataset
        if not ds_dir.exists() or not any(ds_dir.glob("*.parquet")):
            return False
    return True
