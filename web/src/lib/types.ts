export type CorridorType =
  | "megacity_metro"
  | "industrial_corridor"
  | "regional_urban"
  | "coastal_baseline";

export type SignatureArchetype =
  | "Coastal Clean Baseline"
  | "Industrial-Persistent"
  | "Transport-Dominated"
  | "Mixed Urban-Industrial";

export type RainIntensity = "light" | "moderate" | "heavy";
export type DayType = "all" | "weekday" | "weekend";

export interface CityOverviewItem {
  city_id: string;
  city_name: string;
  province: string;
  island_region: string;
  corridor_type: CorridorType;
  latitude: number;
  longitude: number;
  iana_timezone: string;
  utc_offset_hours: number;
  pm25_mean_180d: number;
  pm25_median_180d: number;
  pm25_p90_180d: number;
  pm25_mean_24h: number | null;
  latest_us_aqi: number | null;
  latest_observed_utc: string;
  pm25_wow_delta_pct: number | null;
  pm25_mom_delta_pct: number | null;
  who_daily_exceedance_pct: number;
  who_hourly_exceedance_pct: number;
  longest_who_exceedance_streak_days: number;
  era5_coverage_pct: number;
  data_completeness_pct: number;
  active_hourly_rows: number;
  night_to_day_ratio: number | null;
  night_minus_day_ugm3: number | null;
  signature_archetype: SignatureArchetype;
  best_outdoor_window_label: string | null;
  best_window_pm25_mean: number | null;
}

export interface NationalSummary {
  city_count: number;
  mean_pm25_180d: number;
  mean_who_daily_exceedance_pct: number;
  cities_exceeding_who_half_days: number;
  worst_city_id: string;
  worst_city_name: string;
  worst_city_pm25_180d: number;
  cleanest_city_id: string;
  cleanest_city_name: string;
  cleanest_city_pm25_180d: number;
}

export interface OverviewPayload {
  generated_at_utc: string;
  window_start_date: string;
  window_end_date: string;
  national_summary: NationalSummary;
  cities: CityOverviewItem[];
}

export interface NightTrappingCityItem {
  city_id: string;
  city_name: string;
  corridor_type: CorridorType;
  night_pm25_mean: number;
  daytime_pm25_mean: number;
  midday_pm25_mean: number;
  night_to_day_ratio: number | null;
  night_minus_day_ugm3: number;
  night_wind_mean_kmh: number | null;
  day_wind_mean_kmh: number | null;
  night_humidity_mean_pct: number | null;
  day_humidity_mean_pct: number | null;
  corr_pm25_wind: number | null;
  corr_pm25_humidity: number | null;
}

export interface DiurnalProfilePoint {
  city_id: string;
  local_hour: number;
  pm25_mean: number | null;
  pm25_p25: number | null;
  pm25_p75: number | null;
  no2_mean: number | null;
  so2_mean: number | null;
  wind_speed_mean: number | null;
  humidity_mean: number | null;
  sample_hours: number;
}

export interface NightTrappingPayload {
  generated_at_utc: string;
  cities: NightTrappingCityItem[];
  diurnal_profiles: DiurnalProfilePoint[];
}

export interface RainWashoutPoint {
  city_id: string;
  intensity_tier: RainIntensity;
  lag_hour: number;
  event_count: number;
  baseline_pm25_mean: number;
  post_pm25_mean: number;
  mean_pct_change: number;
  median_pct_change: number;
  is_low_sample: boolean;
}

export interface RainWashoutPayload {
  generated_at_utc: string;
  events: RainWashoutPoint[];
}

export interface CitySignatureItem {
  city_id: string;
  city_name: string;
  corridor_type: CorridorType;
  pm25_mean_180d: number;
  pm25_median_180d: number;
  pm25_to_pm10_ratio: number | null;
  no2_rush_mean: number | null;
  no2_midday_mean: number | null;
  no2_rush_to_midday_ratio: number | null;
  so2_median: number | null;
  so2_p90: number | null;
  so2_night_to_day_ratio: number | null;
  so2_to_no2_ratio: number | null;
  so2_median_zscore: number;
  no2_rush_zscore: number;
  signature_archetype: SignatureArchetype;
}

export interface CitySignaturesPayload {
  generated_at_utc: string;
  cities: CitySignatureItem[];
  archetype_counts: Record<string, number>;
}

export interface SafeWindowHourCell {
  city_id: string;
  city_name: string;
  iana_timezone: string;
  day_type: DayType;
  local_hour: number;
  pm25_mean: number | null;
  pm25_p75: number | null;
  pct_hours_within_who_15: number | null;
  temp_mean_c: number | null;
  humidity_mean_pct: number | null;
  precip_prob_pct: number | null;
}

export interface SafeWindowCitySummary {
  city_id: string;
  city_name: string;
  iana_timezone: string;
  day_type: DayType;
  best_start_hour: number | null;
  best_outdoor_window_label: string | null;
  best_window_pm25_mean: number | null;
  worst_start_hour: number | null;
  worst_window_label: string | null;
  worst_window_pm25_mean: number | null;
}

export interface SafeWindowsPayload {
  generated_at_utc: string;
  city_summaries: SafeWindowCitySummary[];
  hourly_matrix: SafeWindowHourCell[];
}

export interface DailyTrendPoint {
  local_date: string;
  pm25_mean: number | null;
  pm25_p90: number | null;
  no2_mean: number | null;
  so2_mean: number | null;
  precipitation_sum: number;
  wind_speed_mean: number | null;
  temp_mean: number | null;
  who_exceeded_flag: boolean | null;
  pm25_rolling_7d: number | null;
  observed_hours: number;
}

export interface DailyTrendsPayload {
  generated_at_utc: string;
  series_by_city: Record<string, DailyTrendPoint[]>;
}

export interface AnchoredMetric {
  label: string;
  value: string;
  context: string;
}

export interface PolicyRecommendation {
  audience: string;
  title: string;
  action: string;
  evidence: string;
}

export interface ExecutiveBriefPayload {
  generated_at_utc: string;
  window_start_date: string;
  window_end_date: string;
  lead_headline: string;
  lead_summary: string;
  anchored_metrics: AnchoredMetric[];
  recommendations: PolicyRecommendation[];
  caveats: string[];
}

export interface CityCompletenessItem {
  city_id: string;
  city_name: string;
  active_hourly_rows: number;
  data_completeness_pct: number;
  era5_coverage_pct: number;
  latest_observed_utc: string;
}

export interface PipelineStatusPayload {
  last_run_utc: string;
  git_sha: string;
  pipeline_mode: "backfill" | "incremental" | "export";
  dbt_tests_passed: number;
  dbt_tests_total: number;
  fact_row_count: number;
  active_fact_row_count: number;
  city_count: number;
  era5_coverage_pct: number;
  forecast_coverage_pct: number;
  overall_completeness_pct: number;
  window_start_date: string;
  window_end_date: string;
  city_completeness: CityCompletenessItem[];
}

export interface ServingMeta {
  mode: "live_data_branch" | "bundled_snapshot";
  baseUrl: string | null;
  fallbackReason: string | null;
}

export interface DashboardBundle {
  overview: OverviewPayload;
  nightTrapping: NightTrappingPayload;
  rainWashout: RainWashoutPayload;
  citySignatures: CitySignaturesPayload;
  safeWindows: SafeWindowsPayload;
  dailyTrends: DailyTrendsPayload;
  executiveBrief: ExecutiveBriefPayload;
  pipelineStatus: PipelineStatusPayload;
  servingMeta: ServingMeta;
}
