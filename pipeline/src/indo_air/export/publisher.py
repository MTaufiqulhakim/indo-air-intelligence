"""DuckDB Gold mart exporter to deterministic, Pydantic-validated JSON artifacts."""

from __future__ import annotations

import json
import os
from collections import Counter, defaultdict
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Any, Literal

import duckdb

from indo_air.export.brief_builder import build_executive_brief
from indo_air.export.contracts import (
    CONTRACT_BY_FILENAME,
    CityCompletenessItem,
    CityOverviewItem,
    CitySignatureItem,
    CitySignaturesPayload,
    DailyTrendPoint,
    DailyTrendsPayload,
    DiurnalProfilePoint,
    NationalSummary,
    NightTrappingCityItem,
    NightTrappingPayload,
    OverviewPayload,
    PipelineStatusPayload,
    RainWashoutPayload,
    RainWashoutPoint,
    SafeWindowCitySummary,
    SafeWindowHourCell,
    SafeWindowsPayload,
    StrictContractModel,
    sanitize_non_finite,
)


def _iso_val(val: Any) -> Any:
    if isinstance(val, datetime):
        dt = val.replace(tzinfo=UTC) if val.tzinfo is None else val.astimezone(UTC)
        return dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    if isinstance(val, date):
        return val.isoformat()
    return val


def _query_dicts(con: duckdb.DuckDBPyConnection, sql: str) -> list[dict[str, Any]]:
    cursor = con.execute(sql)
    cols = [desc[0] for desc in cursor.description]
    rows: list[dict[str, Any]] = []
    for raw in cursor.fetchall():
        row = {col: _iso_val(val) for col, val in zip(cols, raw, strict=True)}
        rows.append(sanitize_non_finite(row))
    return rows


def _read_dbt_test_counts(run_results_path: Path | None) -> tuple[int, int]:
    if run_results_path is None or not run_results_path.exists():
        return (0, 0)
    data = json.loads(run_results_path.read_text(encoding="utf-8"))
    results = data.get("results", [])
    test_results = [r for r in results if str(r.get("unique_id", "")).startswith("test.")]
    passed = sum(1 for r in test_results if r.get("status") == "pass")
    return (passed, len(test_results))


def _write_json_atomic(path: Path, model: StrictContractModel) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    raw_obj = sanitize_non_finite(model.model_dump(mode="json"))
    encoded = json.dumps(raw_obj, indent=2, sort_keys=True, allow_nan=False) + "\n"
    tmp = path.with_suffix(".tmp.json")
    tmp.write_text(encoded, encoding="utf-8")
    os.replace(tmp, path)


def export_all_marts(
    *,
    duckdb_path: Path,
    export_dir: Path,
    pipeline_mode: Literal["backfill", "incremental", "export"] = "export",
    git_sha: str = "local",
    dbt_run_results_path: Path | None = None,
    generated_at_utc: datetime | None = None,
) -> list[Path]:
    """Read Gold marts from DuckDB, validate all 8 Pydantic contracts, and write JSON files."""
    gen_ts = (
        datetime.now(UTC) if generated_at_utc is None else generated_at_utc.astimezone(UTC)
    ).strftime("%Y-%m-%dT%H:%M:%SZ")

    con = duckdb.connect(str(duckdb_path), read_only=True)
    try:
        bounds = con.execute(
            """
            SELECT
                MIN(local_date) AS window_start,
                MAX(local_date) AS window_end,
                COUNT(*) AS active_rows,
                ROUND(
                    AVG(CASE WHEN weather_source = 'era5_archive' THEN 100.0 ELSE 0.0 END), 1
                ) AS era5_pct,
                ROUND(
                    AVG(CASE WHEN weather_source = 'forecast_recent' THEN 100.0 ELSE 0.0 END), 1
                ) AS forecast_pct,
                ROUND(
                    AVG(
                        CASE WHEN NOT is_pm25_missing AND NOT is_weather_missing
                        THEN 100.0 ELSE 0.0 END
                    ),
                    1
                ) AS completeness_pct
            FROM gold.fact_hourly_air_weather
            WHERE is_in_active_180d_window
            """
        ).fetchone()
        total_fact_rows = int(
            con.execute("SELECT COUNT(*) FROM gold.fact_hourly_air_weather").fetchone()[0]
        )

        window_start = _iso_val(bounds[0])
        window_end = _iso_val(bounds[1])
        active_fact_rows = int(bounds[2])
        era5_pct = float(bounds[3] or 0.0)
        forecast_pct = float(bounds[4] or 0.0)
        overall_completeness = float(bounds[5] or 0.0)

        overview_rows = _query_dicts(
            con,
            "SELECT * FROM gold.mart_city_overview ORDER BY pm25_mean_180d DESC, city_id ASC",
        )
        city_items = [CityOverviewItem.model_validate(r) for r in overview_rows]
        worst = city_items[0]
        cleanest = city_items[-1]
        national_summary = NationalSummary(
            city_count=len(city_items),
            mean_pm25_180d=round(
                sum(c.pm25_mean_180d for c in city_items) / max(1, len(city_items)), 2
            ),
            mean_who_daily_exceedance_pct=round(
                sum(c.who_daily_exceedance_pct for c in city_items) / max(1, len(city_items)),
                1,
            ),
            cities_exceeding_who_half_days=sum(
                1 for c in city_items if c.who_daily_exceedance_pct >= 50.0
            ),
            worst_city_id=worst.city_id,
            worst_city_name=worst.city_name,
            worst_city_pm25_180d=worst.pm25_mean_180d,
            cleanest_city_id=cleanest.city_id,
            cleanest_city_name=cleanest.city_name,
            cleanest_city_pm25_180d=cleanest.pm25_mean_180d,
        )
        overview_payload = OverviewPayload(
            generated_at_utc=gen_ts,
            window_start_date=window_start,
            window_end_date=window_end,
            national_summary=national_summary,
            cities=city_items,
        )

        nt_cities = [
            NightTrappingCityItem.model_validate(r)
            for r in _query_dicts(
                con,
                "SELECT * FROM gold.mart_night_trapping ORDER BY night_minus_day_ugm3 DESC",
            )
        ]
        diurnal_points = [
            DiurnalProfilePoint.model_validate(r)
            for r in _query_dicts(
                con,
                "SELECT * FROM gold.mart_diurnal_profiles ORDER BY city_id ASC, local_hour ASC",
            )
        ]
        night_trapping_payload = NightTrappingPayload(
            generated_at_utc=gen_ts,
            cities=nt_cities,
            diurnal_profiles=diurnal_points,
        )

        rain_points = [
            RainWashoutPoint.model_validate(r)
            for r in _query_dicts(
                con,
                "SELECT * FROM gold.mart_rain_washout ORDER BY city_id, intensity_tier, lag_hour",
            )
        ]
        rain_washout_payload = RainWashoutPayload(
            generated_at_utc=gen_ts,
            events=rain_points,
        )

        sig_cities = [
            CitySignatureItem.model_validate(r)
            for r in _query_dicts(
                con,
                "SELECT * FROM gold.mart_city_signatures ORDER BY pm25_mean_180d DESC, city_id ASC",
            )
        ]
        archetype_counts = dict(sorted(Counter(c.signature_archetype for c in sig_cities).items()))
        city_signatures_payload = CitySignaturesPayload(
            generated_at_utc=gen_ts,
            cities=sig_cities,
            archetype_counts=archetype_counts,
        )

        safe_rows = _query_dicts(
            con,
            "SELECT * FROM gold.mart_safe_outdoor_windows ORDER BY city_id, day_type, local_hour",
        )
        summary_seen: set[tuple[str, str]] = set()
        safe_summaries: list[SafeWindowCitySummary] = []
        safe_cells: list[SafeWindowHourCell] = []
        for row in safe_rows:
            key = (row["city_id"], row["day_type"])
            if key not in summary_seen:
                summary_seen.add(key)
                safe_summaries.append(
                    SafeWindowCitySummary(
                        city_id=row["city_id"],
                        city_name=row["city_name"],
                        iana_timezone=row["iana_timezone"],
                        day_type=row["day_type"],
                        best_start_hour=row["best_start_hour"],
                        best_outdoor_window_label=row["best_outdoor_window_label"],
                        best_window_pm25_mean=row["best_window_pm25_mean"],
                        worst_start_hour=row["worst_start_hour"],
                        worst_window_label=row["worst_window_label"],
                        worst_window_pm25_mean=row["worst_window_pm25_mean"],
                    )
                )
            safe_cells.append(
                SafeWindowHourCell(
                    city_id=row["city_id"],
                    city_name=row["city_name"],
                    iana_timezone=row["iana_timezone"],
                    day_type=row["day_type"],
                    local_hour=row["local_hour"],
                    pm25_mean=row["pm25_mean"],
                    pm25_p75=row["pm25_p75"],
                    pct_hours_within_who_15=row["pct_hours_within_who_15"],
                    temp_mean_c=row["temp_mean_c"],
                    humidity_mean_pct=row["humidity_mean_pct"],
                    precip_prob_pct=row["precip_prob_pct"],
                )
            )
        safe_windows_payload = SafeWindowsPayload(
            generated_at_utc=gen_ts,
            city_summaries=safe_summaries,
            hourly_matrix=safe_cells,
        )

        trend_rows = _query_dicts(
            con,
            "SELECT * FROM gold.mart_daily_city_trends ORDER BY city_id ASC, local_date ASC",
        )
        series_by_city: dict[str, list[DailyTrendPoint]] = defaultdict(list)
        for row in trend_rows:
            cid = row.pop("city_id")
            series_by_city[cid].append(DailyTrendPoint.model_validate(row))
        daily_trends_payload = DailyTrendsPayload(
            generated_at_utc=gen_ts,
            series_by_city=dict(sorted(series_by_city.items())),
        )
    finally:
        con.close()

    brief_payload = build_executive_brief(
        overview=overview_payload,
        night_trapping=night_trapping_payload,
        rain_washout=rain_washout_payload,
        city_signatures=city_signatures_payload,
        safe_windows=safe_windows_payload,
    )

    tests_passed, tests_total = _read_dbt_test_counts(dbt_run_results_path)
    status_payload = PipelineStatusPayload(
        last_run_utc=gen_ts,
        git_sha=git_sha,
        pipeline_mode=pipeline_mode,
        dbt_tests_passed=tests_passed,
        dbt_tests_total=tests_total,
        fact_row_count=total_fact_rows,
        active_fact_row_count=active_fact_rows,
        city_count=len(city_items),
        era5_coverage_pct=era5_pct,
        forecast_coverage_pct=forecast_pct,
        overall_completeness_pct=overall_completeness,
        window_start_date=window_start,
        window_end_date=window_end,
        city_completeness=[
            CityCompletenessItem(
                city_id=c.city_id,
                city_name=c.city_name,
                active_hourly_rows=c.active_hourly_rows,
                data_completeness_pct=c.data_completeness_pct,
                era5_coverage_pct=c.era5_coverage_pct,
                latest_observed_utc=c.latest_observed_utc,
            )
            for c in sorted(city_items, key=lambda x: x.city_name)
        ],
    )

    payloads: dict[str, StrictContractModel] = {
        "overview.json": overview_payload,
        "night_trapping.json": night_trapping_payload,
        "rain_washout.json": rain_washout_payload,
        "city_signatures.json": city_signatures_payload,
        "safe_windows.json": safe_windows_payload,
        "daily_trends.json": daily_trends_payload,
        "executive_brief.json": brief_payload,
        "pipeline_status.json": status_payload,
    }

    written_paths: list[Path] = []
    for filename, model in payloads.items():
        out_path = export_dir / filename
        _write_json_atomic(out_path, model)
        written_paths.append(out_path)

    # Re-read every written artifact from disk and validate contracts before returning
    validate_exported_dir(export_dir)
    return written_paths


def validate_exported_dir(export_dir: Path) -> dict[str, StrictContractModel]:
    """Load and strictly validate all 8 JSON contract artifacts from disk."""
    validated: dict[str, StrictContractModel] = {}
    for filename, model_cls in CONTRACT_BY_FILENAME.items():
        path = export_dir / filename
        if not path.exists():
            raise FileNotFoundError(f"Missing required exported artifact: {path}")
        raw_text = path.read_text(encoding="utf-8")
        data = json.loads(raw_text)
        validated[filename] = model_cls.model_validate(data)
    return validated
