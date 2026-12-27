"""Pydantic v2 JSON publishing contracts with strict finite-float enforcement."""

from __future__ import annotations

import math
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, field_validator


def sanitize_non_finite(value: Any) -> Any:
    """Recursively replace NaN/Inf floats with None for strict RFC 8259 JSON."""
    if isinstance(value, float):
        return None if not math.isfinite(value) else value
    if isinstance(value, dict):
        return {k: sanitize_non_finite(v) for k, v in value.items()}
    if isinstance(value, list):
        return [sanitize_non_finite(v) for v in value]
    if isinstance(value, tuple):
        return [sanitize_non_finite(v) for v in value]
    return value


class StrictContractModel(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class CityOverviewItem(StrictContractModel):
    city_id: str
    city_name: str
    province: str
    island_region: str
    corridor_type: Literal[
        "megacity_metro",
        "industrial_corridor",
        "regional_urban",
        "coastal_baseline",
    ]
    latitude: float
    longitude: float
    iana_timezone: str
    utc_offset_hours: int
    pm25_mean_180d: float
    pm25_median_180d: float
    pm25_p90_180d: float
    pm25_mean_24h: float | None
    latest_us_aqi: float | None
    latest_observed_utc: str
    pm25_wow_delta_pct: float | None
    pm25_mom_delta_pct: float | None
    who_daily_exceedance_pct: float
    who_hourly_exceedance_pct: float
    longest_who_exceedance_streak_days: int
    era5_coverage_pct: float
    data_completeness_pct: float
    active_hourly_rows: int
    night_to_day_ratio: float | None
    night_minus_day_ugm3: float | None
    signature_archetype: str
    best_outdoor_window_label: str | None
    best_window_pm25_mean: float | None


class NationalSummary(StrictContractModel):
    city_count: int
    mean_pm25_180d: float
    mean_who_daily_exceedance_pct: float
    cities_exceeding_who_half_days: int
    worst_city_id: str
    worst_city_name: str
    worst_city_pm25_180d: float
    cleanest_city_id: str
    cleanest_city_name: str
    cleanest_city_pm25_180d: float


class OverviewPayload(StrictContractModel):
    generated_at_utc: str
    window_start_date: str
    window_end_date: str
    national_summary: NationalSummary
    cities: list[CityOverviewItem]


class NightTrappingCityItem(StrictContractModel):
    city_id: str
    city_name: str
    corridor_type: str
    night_pm25_mean: float
    daytime_pm25_mean: float
    midday_pm25_mean: float
    night_to_day_ratio: float | None
    night_minus_day_ugm3: float
    night_wind_mean_kmh: float | None
    day_wind_mean_kmh: float | None
    night_humidity_mean_pct: float | None
    day_humidity_mean_pct: float | None
    corr_pm25_wind: float | None
    corr_pm25_humidity: float | None


class DiurnalProfilePoint(StrictContractModel):
    city_id: str
    local_hour: int
    pm25_mean: float | None
    pm25_p25: float | None
    pm25_p75: float | None
    no2_mean: float | None
    so2_mean: float | None
    wind_speed_mean: float | None
    humidity_mean: float | None
    sample_hours: int


class NightTrappingPayload(StrictContractModel):
    generated_at_utc: str
    cities: list[NightTrappingCityItem]
    diurnal_profiles: list[DiurnalProfilePoint]


class RainWashoutPoint(StrictContractModel):
    city_id: str
    intensity_tier: Literal["light", "moderate", "heavy"]
    lag_hour: int
    event_count: int
    baseline_pm25_mean: float
    post_pm25_mean: float
    mean_pct_change: float
    median_pct_change: float
    is_low_sample: bool


class RainWashoutPayload(StrictContractModel):
    generated_at_utc: str
    events: list[RainWashoutPoint]


class CitySignatureItem(StrictContractModel):
    city_id: str
    city_name: str
    corridor_type: str
    pm25_mean_180d: float
    pm25_median_180d: float
    pm25_to_pm10_ratio: float | None
    no2_rush_mean: float | None
    no2_midday_mean: float | None
    no2_rush_to_midday_ratio: float | None
    so2_median: float | None
    so2_p90: float | None
    so2_night_to_day_ratio: float | None
    so2_to_no2_ratio: float | None
    so2_median_zscore: float
    no2_rush_zscore: float
    signature_archetype: Literal[
        "Coastal Clean Baseline",
        "Industrial-Persistent",
        "Transport-Dominated",
        "Mixed Urban-Industrial",
    ]


class CitySignaturesPayload(StrictContractModel):
    generated_at_utc: str
    cities: list[CitySignatureItem]
    archetype_counts: dict[str, int]


class SafeWindowHourCell(StrictContractModel):
    city_id: str
    city_name: str
    iana_timezone: str
    day_type: Literal["all", "weekday", "weekend"]
    local_hour: int
    pm25_mean: float | None
    pm25_p75: float | None
    pct_hours_within_who_15: float | None
    temp_mean_c: float | None
    humidity_mean_pct: float | None
    precip_prob_pct: float | None


class SafeWindowCitySummary(StrictContractModel):
    city_id: str
    city_name: str
    iana_timezone: str
    day_type: Literal["all", "weekday", "weekend"]
    best_start_hour: int | None
    best_outdoor_window_label: str | None
    best_window_pm25_mean: float | None
    worst_start_hour: int | None
    worst_window_label: str | None
    worst_window_pm25_mean: float | None


class SafeWindowsPayload(StrictContractModel):
    generated_at_utc: str
    city_summaries: list[SafeWindowCitySummary]
    hourly_matrix: list[SafeWindowHourCell]


class DailyTrendPoint(StrictContractModel):
    local_date: str
    pm25_mean: float | None
    pm25_p90: float | None
    no2_mean: float | None
    so2_mean: float | None
    precipitation_sum: float
    wind_speed_mean: float | None
    temp_mean: float | None
    who_exceeded_flag: bool | None
    pm25_rolling_7d: float | None
    observed_hours: int


class DailyTrendsPayload(StrictContractModel):
    generated_at_utc: str
    series_by_city: dict[str, list[DailyTrendPoint]]


class AnchoredMetric(StrictContractModel):
    label: str
    value: str
    context: str

    @field_validator("label", "value", "context")
    @classmethod
    def forbid_em_dash(cls, v: str) -> str:
        if "—" in v:
            raise ValueError("Em dash is forbidden in UI copy (antislop R-02)")
        return v


class PolicyRecommendation(StrictContractModel):
    audience: str
    title: str
    action: str
    evidence: str

    @field_validator("audience", "title", "action", "evidence")
    @classmethod
    def forbid_em_dash(cls, v: str) -> str:
        if "—" in v:
            raise ValueError("Em dash is forbidden in UI copy (antislop R-02)")
        return v


class ExecutiveBriefPayload(StrictContractModel):
    generated_at_utc: str
    window_start_date: str
    window_end_date: str
    lead_headline: str
    lead_summary: str
    anchored_metrics: list[AnchoredMetric]
    recommendations: list[PolicyRecommendation]
    caveats: list[str]

    @field_validator("lead_headline", "lead_summary")
    @classmethod
    def forbid_em_dash_text(cls, v: str) -> str:
        if "—" in v:
            raise ValueError("Em dash is forbidden in UI copy (antislop R-02)")
        return v

    @field_validator("caveats")
    @classmethod
    def forbid_em_dash_caveats(cls, items: list[str]) -> list[str]:
        for item in items:
            if "—" in item:
                raise ValueError("Em dash is forbidden in UI copy (antislop R-02)")
        return items


class CityCompletenessItem(StrictContractModel):
    city_id: str
    city_name: str
    active_hourly_rows: int
    data_completeness_pct: float
    era5_coverage_pct: float
    latest_observed_utc: str


class PipelineStatusPayload(StrictContractModel):
    last_run_utc: str
    git_sha: str
    pipeline_mode: Literal["backfill", "incremental", "export"]
    dbt_tests_passed: int
    dbt_tests_total: int
    fact_row_count: int
    active_fact_row_count: int
    city_count: int
    era5_coverage_pct: float
    forecast_coverage_pct: float
    overall_completeness_pct: float
    window_start_date: str
    window_end_date: str
    city_completeness: list[CityCompletenessItem]


CONTRACT_BY_FILENAME: dict[str, type[StrictContractModel]] = {
    "overview.json": OverviewPayload,
    "night_trapping.json": NightTrappingPayload,
    "rain_washout.json": RainWashoutPayload,
    "city_signatures.json": CitySignaturesPayload,
    "safe_windows.json": SafeWindowsPayload,
    "daily_trends.json": DailyTrendsPayload,
    "executive_brief.json": ExecutiveBriefPayload,
    "pipeline_status.json": PipelineStatusPayload,
}
