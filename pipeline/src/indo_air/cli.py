"""CLI entrypoint for Open-Meteo ingestion, dbt-duckdb transforms, and Gold JSON export."""

from __future__ import annotations

import os
import subprocess
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Annotated, Literal

import typer

from indo_air.config import BRONZE_RETENTION_DAYS, CITIES, ERA5_LAG_DAYS
from indo_air.export.publisher import export_all_marts, validate_exported_dir
from indo_air.ingest.bronze_store import (
    has_bronze_data,
    prune_bronze_retention,
    upsert_bronze_records,
)
from indo_air.ingest.client import OpenMeteoClient
from indo_air.ingest.open_meteo import (
    fetch_air_quality,
    fetch_weather_era5,
    fetch_weather_forecast,
)

app = typer.Typer(
    name="indo-air",
    help="Indonesia Urban Air Quality & Extreme Weather Intelligence ELT CLI.",
    no_args_is_help=True,
)

PIPELINE_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_BRONZE_DIR = PIPELINE_ROOT / "data" / "bronze"
DEFAULT_DUCKDB_PATH = PIPELINE_ROOT / "data" / "warehouse.duckdb"
DEFAULT_DBT_DIR = PIPELINE_ROOT / "dbt"
DEFAULT_EXPORT_DIR = PIPELINE_ROOT.parent / "web" / "public" / "data"


def _dbt_executable() -> str:
    candidate = Path(sys.executable).parent / ("dbt.exe" if os.name == "nt" else "dbt")
    return str(candidate) if candidate.exists() else "dbt"


def _ingest_window(
    *,
    bronze_dir: Path,
    mode: Literal["backfill", "incremental"],
    days: int = BRONZE_RETENTION_DAYS,
) -> None:
    now_utc = datetime.now(UTC)
    today_utc = now_utc.date()

    if mode == "incremental" and not has_bronze_data(bronze_dir):
        typer.echo("Bronze lake is empty; promoting incremental run to full 187-day backfill.")
        mode = "backfill"

    if mode == "backfill":
        aq_start = today_utc - timedelta(days=days)
        aq_end = today_utc
        era5_start = today_utc - timedelta(days=days)
        era5_end = today_utc - timedelta(days=ERA5_LAG_DAYS)
        forecast_past_days = 10
    else:
        aq_start = today_utc - timedelta(days=7)
        aq_end = today_utc
        era5_start = today_utc - timedelta(days=14)
        era5_end = today_utc - timedelta(days=ERA5_LAG_DAYS - 1)
        forecast_past_days = 10

    aq_all: list[dict] = []
    era5_all: list[dict] = []
    fc_all: list[dict] = []

    with OpenMeteoClient() as client:
        for idx, city in enumerate(CITIES, start=1):
            typer.echo(f"[{idx:02d}/{len(CITIES)}] Ingesting {city.city_name} ({mode})...")
            aq_all.extend(
                fetch_air_quality(client, city, aq_start, aq_end, now_utc=now_utc),
            )
            if era5_start <= era5_end:
                era5_all.extend(
                    fetch_weather_era5(client, city, era5_start, era5_end, now_utc=now_utc),
                )
            fc_all.extend(
                fetch_weather_forecast(
                    client,
                    city,
                    past_days=forecast_past_days,
                    now_utc=now_utc,
                ),
            )

    upsert_bronze_records(bronze_dir, "air_quality", aq_all)
    upsert_bronze_records(bronze_dir, "weather_era5", era5_all)
    upsert_bronze_records(bronze_dir, "weather_forecast", fc_all)

    retention_cutoff = now_utc - timedelta(days=BRONZE_RETENTION_DAYS + 2)
    for ds in ("air_quality", "weather_era5", "weather_forecast"):
        prune_bronze_retention(bronze_dir, ds, cutoff_utc=retention_cutoff)

    typer.echo(
        f"Bronze upsert complete: AQ={len(aq_all)} rows, "
        f"ERA5={len(era5_all)} rows, Forecast={len(fc_all)} rows."
    )


def _run_dbt_build(
    *,
    bronze_dir: Path,
    duckdb_path: Path,
    dbt_dir: Path,
    skip_freshness_check: bool = False,
) -> Path:
    duckdb_path.parent.mkdir(parents=True, exist_ok=True)
    env = os.environ.copy()
    env["INDO_AIR_BRONZE_DIR"] = bronze_dir.resolve().as_posix()
    env["INDO_AIR_DUCKDB_PATH"] = duckdb_path.resolve().as_posix()

    cmd = [_dbt_executable(), "build", "--profiles-dir", str(dbt_dir.resolve())]
    if skip_freshness_check:
        cmd.extend(["--exclude", "tag:live_freshness"])

    typer.echo(f"Running dbt build in {dbt_dir}...")
    proc = subprocess.run(cmd, cwd=str(dbt_dir), env=env, check=False)
    if proc.returncode != 0:
        raise typer.Exit(code=proc.returncode)
    return dbt_dir / "target" / "run_results.json"


@app.command()
def backfill(
    days: Annotated[
        int, typer.Option(help="Total Bronze history days to fetch.")
    ] = BRONZE_RETENTION_DAYS,
    bronze_dir: Annotated[
        Path, typer.Option(help="Bronze Parquet root directory.")
    ] = DEFAULT_BRONZE_DIR,
) -> None:
    """Backfill full 187-day air quality, ERA5 reanalysis, and recent forecast data."""
    _ingest_window(bronze_dir=bronze_dir, mode="backfill", days=days)


@app.command()
def incremental(
    bronze_dir: Annotated[
        Path, typer.Option(help="Bronze Parquet root directory.")
    ] = DEFAULT_BRONZE_DIR,
) -> None:
    """Fetch recent air quality, forecast actuals, and newly released ERA5 reanalysis days."""
    _ingest_window(bronze_dir=bronze_dir, mode="incremental")


@app.command()
def export(
    duckdb_path: Annotated[
        Path, typer.Option(help="Path to built DuckDB warehouse.")
    ] = DEFAULT_DUCKDB_PATH,
    export_dir: Annotated[
        Path, typer.Option(help="Output directory for JSON marts.")
    ] = DEFAULT_EXPORT_DIR,
    git_sha: Annotated[
        str, typer.Option(help="Git SHA embedded in pipeline_status.json.")
    ] = "local",
    dbt_dir: Annotated[Path, typer.Option(help="dbt project directory.")] = DEFAULT_DBT_DIR,
) -> None:
    """Export DuckDB Gold marts to validated JSON artifacts."""
    run_results = dbt_dir / "target" / "run_results.json"
    written = export_all_marts(
        duckdb_path=duckdb_path,
        export_dir=export_dir,
        pipeline_mode="export",
        git_sha=git_sha,
        dbt_run_results_path=run_results if run_results.exists() else None,
    )
    typer.echo(f"Exported and validated {len(written)} JSON artifacts to {export_dir}.")


@app.command()
def validate(
    export_dir: Annotated[
        Path, typer.Option(help="Directory of exported JSON marts.")
    ] = DEFAULT_EXPORT_DIR,
) -> None:
    """Strictly validate all 8 JSON artifacts against Pydantic v2 contracts."""
    validated = validate_exported_dir(export_dir)
    typer.echo(f"All {len(validated)} exported JSON contracts validated cleanly.")


@app.command()
def run(
    mode: Annotated[
        Literal["incremental", "backfill"],
        typer.Option(help="Ingestion mode: incremental (default) or backfill."),
    ] = "incremental",
    days: Annotated[
        int, typer.Option(help="History window when mode=backfill.")
    ] = BRONZE_RETENTION_DAYS,
    bronze_dir: Annotated[
        Path, typer.Option(help="Bronze Parquet root directory.")
    ] = DEFAULT_BRONZE_DIR,
    duckdb_path: Annotated[
        Path, typer.Option(help="DuckDB warehouse file path.")
    ] = DEFAULT_DUCKDB_PATH,
    dbt_dir: Annotated[Path, typer.Option(help="dbt project directory.")] = DEFAULT_DBT_DIR,
    export_dir: Annotated[
        Path, typer.Option(help="Output directory for JSON marts.")
    ] = DEFAULT_EXPORT_DIR,
    git_sha: Annotated[
        str, typer.Option(help="Git SHA recorded in pipeline_status.json.")
    ] = "local",
    skip_freshness_check: Annotated[
        bool,
        typer.Option(help="Exclude tag:live_freshness test (use only for offline fixture runs)."),
    ] = False,
) -> None:
    """Run full end-to-end ELT: ingest -> dbt build (with quality gates) -> export -> validate."""
    effective_mode: Literal["incremental", "backfill"] = (
        "backfill" if (mode == "incremental" and not has_bronze_data(bronze_dir)) else mode
    )
    _ingest_window(bronze_dir=bronze_dir, mode=effective_mode, days=days)
    run_results = _run_dbt_build(
        bronze_dir=bronze_dir,
        duckdb_path=duckdb_path,
        dbt_dir=dbt_dir,
        skip_freshness_check=skip_freshness_check,
    )
    written = export_all_marts(
        duckdb_path=duckdb_path,
        export_dir=export_dir,
        pipeline_mode=effective_mode,
        git_sha=git_sha,
        dbt_run_results_path=run_results,
    )
    typer.echo(
        f"ELT run ({effective_mode}) succeeded: {len(written)} JSON contracts published to "
        f"{export_dir}."
    )
