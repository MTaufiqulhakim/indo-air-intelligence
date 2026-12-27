import json
from pathlib import Path

from indo_air.export.brief_builder import build_executive_brief
from indo_air.export.contracts import (
    CitySignaturesPayload,
    DailyTrendsPayload,
    ExecutiveBriefPayload,
    NightTrappingPayload,
    OverviewPayload,
    PipelineStatusPayload,
    RainWashoutPayload,
    SafeWindowsPayload,
    sanitize_non_finite,
)
from indo_air.export.publisher import export_all_marts, validate_exported_dir
from tests.test_dbt_marts_quality import _run_dbt, _seed_synthetic_15_city_bronze

FORBIDDEN_BUZZWORDS = (
    "ai powered",
    "next generation",
    "revolutionary",
    "seamless",
    "cutting edge",
    "game-changer",
)


def test_sanitize_non_finite_floats_and_strict_json_serialization() -> None:
    raw = {
        "corr_pm25_wind": float("nan"),
        "nested": [1.5, float("inf"), float("-inf"), {"ok": 2.0, "bad": float("nan")}],
    }
    cleaned = sanitize_non_finite(raw)
    assert cleaned == {
        "corr_pm25_wind": None,
        "nested": [1.5, None, None, {"ok": 2.0, "bad": None}],
    }
    dumped = json.dumps(cleaned, allow_nan=False)
    assert "NaN" not in dumped and "Infinity" not in dumped


def test_publish_gold_marts_and_brief_validates_all_8_contracts(tmp_path: Path) -> None:
    bronze_dir = tmp_path / "bronze"
    duckdb_path = tmp_path / "warehouse.duckdb"
    export_dir = tmp_path / "export"

    _seed_synthetic_15_city_bronze(bronze_dir, days=10)
    res = _run_dbt(
        ["build", "--exclude", "tag:live_freshness"],
        bronze_dir=bronze_dir,
        duckdb_path=duckdb_path,
    )
    assert res.returncode == 0, res.stdout

    written = export_all_marts(
        duckdb_path=duckdb_path,
        export_dir=export_dir,
        pipeline_mode="backfill",
        git_sha="abc1234",
        dbt_run_results_path=None,
    )
    assert len(written) == 8

    # Re-validate all 8 files strictly via Pydantic v2 contracts
    validated = validate_exported_dir(export_dir)
    assert isinstance(validated["overview.json"], OverviewPayload)
    assert isinstance(validated["night_trapping.json"], NightTrappingPayload)
    assert isinstance(validated["rain_washout.json"], RainWashoutPayload)
    assert isinstance(validated["city_signatures.json"], CitySignaturesPayload)
    assert isinstance(validated["safe_windows.json"], SafeWindowsPayload)
    assert isinstance(validated["daily_trends.json"], DailyTrendsPayload)
    assert isinstance(validated["executive_brief.json"], ExecutiveBriefPayload)
    assert isinstance(validated["pipeline_status.json"], PipelineStatusPayload)

    overview = validated["overview.json"]
    brief = validated["executive_brief.json"]
    status = validated["pipeline_status.json"]

    assert len(overview.cities) == 15
    assert status.city_count == 15
    assert status.fact_row_count == 15 * 10 * 24

    # Brief must reference real top polluted city and forbid em dashes and AI buzzwords
    brief_text = (export_dir / "executive_brief.json").read_text(encoding="utf-8")
    assert "—" not in brief_text
    lower_brief = brief_text.lower()
    for word in FORBIDDEN_BUZZWORDS:
        assert word not in lower_brief

    top_city = overview.cities[0]
    assert top_city.city_name in brief.lead_headline or top_city.city_name in brief.lead_summary
    assert len(brief.anchored_metrics) == 3
    assert len(brief.recommendations) == 3

    # Direct brief builder round-trip check
    rebuilt = build_executive_brief(
        overview=overview,
        night_trapping=validated["night_trapping.json"],
        rain_washout=validated["rain_washout.json"],
        city_signatures=validated["city_signatures.json"],
        safe_windows=validated["safe_windows.json"],
    )
    assert rebuilt.lead_headline == brief.lead_headline


def test_brief_builder_reports_tied_so2_leaders_and_shared_cams_caveat() -> None:
    live_dir = Path(__file__).resolve().parents[2] / "web" / "public" / "data"
    validated = validate_exported_dir(live_dir)
    brief = build_executive_brief(
        overview=validated["overview.json"],
        night_trapping=validated["night_trapping.json"],
        rain_washout=validated["rain_washout.json"],
        city_signatures=validated["city_signatures.json"],
        safe_windows=validated["safe_windows.json"],
    )
    policy_rec = brief.recommendations[2]
    assert "Bekasi" in policy_rec.evidence and "Jakarta" in policy_rec.evidence
    assert any("Bekasi" in c and "Jakarta" in c for c in brief.caveats)
