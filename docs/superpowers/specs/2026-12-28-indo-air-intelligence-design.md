# Indonesia Urban Air Quality & Extreme Weather Intelligence Platform — Design Specification

**Date:** 2026-12-28
**Status:** Approved by user (2026-12-28)
**Project Size:** Full multi-component project (Python ELT + DuckDB/dbt-duckdb warehouse + GitHub Actions automation + Next.js editorial dashboard)

---

## 1. Intent and Why

This project is a flagship Data Engineering and Data Analytics portfolio system built from scratch for a 7th-semester Data Science student targeting Data Engineer, Data Analyst, Data Scientist, and AI Engineer internships.

Most student air-quality projects stop at static notebooks or naive AQI gauges. This platform proves two complementary production capabilities in one live, zero-cost system:

1. **Production-grade Data Engineering:** Automated multi-source ELT over real public APIs, idempotent Bronze Parquet ingestion, hybrid weather stitching that resolves real-world reanalysis lag, Medallion Architecture and Star Schema modeling in DuckDB via `dbt-duckdb`, multi-layer data quality gates (`dbt test` + `pytest`), and daily GitHub Actions orchestration decoupled from `main` git history.
2. **Sharp, Non-Obvious Data Analytics:** SQL analytical marts using window functions, gaps-and-islands streaks, event-study alignment, and correlation statistics to answer four concrete urban air-quality questions across 15 Indonesian cities, presented through an editorial, high-contrast web intelligence report with an evidence-backed Executive Brief.

All UI copy, Executive Brief narrative, code identifiers, and `README.md` documentation are written in **English** for global and local technical recruiters.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Zero cost, zero API keys, 3-minute local reproduction:** Anyone cloning `main` can run the full pipeline (`uv` + `dbt-duckdb`) and launch the Next.js dashboard locally with zero secrets or paid cloud accounts.
- **15-city, 180-day hourly multi-source dataset:** Hourly air quality (7 pollutant/index fields) and hourly meteorology (7 weather fields) across 15 Indonesian metropolitan, industrial-corridor, regional urban, and clean coastal cities (~64,800 hourly rows over the active 180-day analysis horizon, plus a 7-day leading buffer so rolling 24h/7d window metrics are complete from Day 1).
- **Truthful timezone and weather-lag handling:** Store canonical `timestamp_utc` in Silver and Gold, derive true local wall-clock time per city (`Asia/Jakarta` UTC+7 vs `Asia/Makassar` UTC+8), and stitch ERA5 reanalysis (~5-day publication delay) with recent Weather Forecast actuals (`past_days`) via idempotent priority overwrite once ERA5 publishes.
- **Strict automated quality gates:** Fail CI before publishing if any uniqueness, not-null, referential integrity, physical range, freshness, completeness, or JSON contract check fails.
- **Editorial anti-slop dashboard:** High-contrast, WCAG AA compliant, mobile-responsive Next.js web application deployed free on Vercel, following `antislop` (`during` mode) rules with zero invented numbers and zero visual clichés.

### Non-Goals
- Real-time sub-minute streaming infrastructure (Kafka, Flink, Spark clusters).
- Paid or credential-gated cloud data warehouses (BigQuery, Snowflake, MotherDuck).
- Heavy ML black-box forecasting models or generative LLM chat sidebars.
- User authentication, saved accounts, or arbitrary ad-hoc SQL query execution from the browser.

### Anti-Goals (Failure Conditions)
- **Fabricated analytics or copy:** Any statistic, trend delta, or Executive Brief figure not computed directly from the Gold marts is a failure.
- **Naive WIB-only time conversion:** Treating Denpasar, Makassar, Balikpapan, or Manado as UTC+7 would shift diurnal trapping, rush-hour NO2, and safe outdoor windows by 1 hour.
- **Polluted `main` git history or binary repo bloat:** Daily automated data commits on `main`, or committing multi-megabyte `.duckdb` / `.parquet` binaries to `main`, would degrade recruiter code-review experience.
- **Generic AI dashboard aesthetic:** Purple-blue glow themes, uniform 4-KPI-card headers, bento-grid templates, decorative pulsing dots, em dashes in UI copy, dead controls, or horizontal overflow on mobile.

---

## 3. Constraints and External Data Realities

### External APIs (Open-Meteo, Free Non-Commercial Tier, No API Key)
1. **Air Quality API** (`https://air-quality-api.open-meteo.com/v1/air-quality`)
   - Backed by CAMS global atmospheric composition (~40 km global grid; historical archive available back to August 2022 via `start_date`/`end_date`, updated daily through current day).
   - Hourly variables: `pm2_5`, `pm10`, `nitrogen_dioxide`, `sulphur_dioxide`, `ozone`, `carbon_monoxide`, `us_aqi`.
   - Always queried with `timezone=GMT`.
2. **Historical Weather API / ERA5** (`https://archive-api.open-meteo.com/v1/archive`)
   - Backed by ECMWF ERA5 reanalysis (~11-25 km), with a **~5-day publication lag**.
   - Hourly variables: `temperature_2m`, `relative_humidity_2m`, `precipitation`, `wind_speed_10m`, `wind_direction_10m`, `surface_pressure`, `shortwave_radiation`.
   - Always queried with `timezone=GMT`.
3. **Weather Forecast API** (`https://api.open-meteo.com/v1/forecast`)
   - Zero lag; queried with `past_days=10&forecast_days=1` and `timezone=GMT` using the exact same 7 hourly weather variables to bridge the ~5-day ERA5 gap up to the latest completed UTC hour.
   - Because ERA5 reanalysis is more consistent for long-term trends while Forecast `past_days` fills recent days, Silver stitching prioritizes `era5_archive` over `forecast_recent` and tracks `weather_source` explicitly on every fact row.
4. **Rate-Limit Resilience:**
   - Pipeline uses `httpx` with bounded retry, exponential backoff + jitter on HTTP 429/5xx/timeouts, and polite pacing between requests so backfills and daily runs stay well within Open-Meteo's free tier limits.

### Toolchain and Hosting Constraints
- **Python pipeline:** Python 3.12 managed by `uv` (`pyproject.toml` + `uv.lock`), linted/formatted with `ruff`, tested with `pytest` and `dbt test`.
- **Warehouse:** Local DuckDB database file built ephemerally from Bronze Parquet (`data/bronze/`) on each run (`dbt build`), never committed to git.
- **Frontend:** Next.js (App Router, TypeScript, Tailwind CSS) on Node 24, deployed to Vercel Hobby free tier.
- **Automation:** GitHub Actions scheduled daily cron (`workflow_dispatch` also supported).

---

## 4. Approaches Considered and Selected Architecture

We evaluated three architectures for connecting the daily GitHub Actions ELT pipeline to the Next.js Vercel dashboard:

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **Approach A: Decoupled Orphan `data` Branch + Next.js ISR** | Daily GitHub Actions pulls prior Bronze from a single-commit squashed orphan `data` branch, runs incremental ELT + `dbt build` + quality gates, and force-pushes updated Bronze Parquet (~2 MB) and Gold JSON marts (~300 KB) to `data`. `main` holds one verified bundled JSON snapshot for zero-config local dev/first deploy; Vercel serves live data from `data` via ISR (`revalidate = 3600`) with automatic local fallback. | Adds a small fetch-with-fallback layer in Next.js, but keeps `main` git history 100% pure engineering commits, prevents repo bloat, and stays 100% free with zero API keys. | **Selected by user** |
| **Approach B: Static Marts Committed to `main` + Vercel Auto-Rebuild** | Daily GitHub Actions commits updated JSON marts directly to `web/public/data/` on `main`, triggering Vercel static rebuilds. | Simplest frontend (zero runtime fetch), but adds ~365 automated bot commits/year to `main`, cluttering recruiter inspection of git history. | Rejected |
| **Approach C: MotherDuck Cloud DuckDB + Next.js API Routes** | `dbt-duckdb` writes directly to MotherDuck; Next.js server routes query live SQL per user request. | Enables arbitrary live ad-hoc SQL, but requires external accounts/tokens on GitHub and Vercel, weakens 3-minute local reproduction, and introduces free-tier outage/cold-start risk. | Rejected |

---

## 5. Geographic Scope and Timezone Model (`dim_city`)

The platform tracks **15 Indonesian cities** spanning two timezones (`WIB / Asia/Jakarta` UTC+7 and `WITA / Asia/Makassar` UTC+8) and four analytical corridor categories:

| `city_id` | City | Province | Island Region | Corridor Type | Lat | Lon | IANA Timezone | UTC Offset |
|---|---|---|---|---|---:|---:|---|---:|
| `jakarta` | Jakarta | DKI Jakarta | Java | `megacity_metro` | -6.2088 | 106.8456 | `Asia/Jakarta` | +7 |
| `bekasi` | Bekasi | West Java | Java | `industrial_corridor` | -6.2383 | 106.9756 | `Asia/Jakarta` | +7 |
| `tangerang` | Tangerang | Banten | Java | `industrial_corridor` | -6.1783 | 106.6319 | `Asia/Jakarta` | +7 |
| `cilegon` | Cilegon | Banten | Java | `industrial_corridor` | -6.0025 | 106.0112 | `Asia/Jakarta` | +7 |
| `karawang` | Karawang | West Java | Java | `industrial_corridor` | -6.3227 | 107.3376 | `Asia/Jakarta` | +7 |
| `bandung` | Bandung | West Java | Java | `megacity_metro` | -6.9175 | 107.6191 | `Asia/Jakarta` | +7 |
| `semarang` | Semarang | Central Java | Java | `regional_urban` | -6.9667 | 110.4167 | `Asia/Jakarta` | +7 |
| `yogyakarta` | Yogyakarta | DI Yogyakarta | Java | `regional_urban` | -7.7956 | 110.3695 | `Asia/Jakarta` | +7 |
| `surabaya` | Surabaya | East Java | Java | `megacity_metro` | -7.2575 | 112.7521 | `Asia/Jakarta` | +7 |
| `denpasar` | Denpasar | Bali | Bali-Nusa | `regional_urban` | -8.6705 | 115.2126 | `Asia/Makassar` | +8 |
| `medan` | Medan | North Sumatra | Sumatra | `megacity_metro` | 3.5952 | 98.6722 | `Asia/Jakarta` | +7 |
| `palembang` | Palembang | South Sumatra | Sumatra | `regional_urban` | -2.9761 | 104.7754 | `Asia/Jakarta` | +7 |
| `makassar` | Makassar | South Sulawesi | Sulawesi | `regional_urban` | -5.1477 | 119.4327 | `Asia/Makassar` | +8 |
| `balikpapan` | Balikpapan | East Kalimantan | Kalimantan | `industrial_corridor` | -1.2379 | 116.8529 | `Asia/Makassar` | +8 |
| `manado` | Manado | North Sulawesi | Sulawesi | `coastal_baseline` | 1.4748 | 124.8421 | `Asia/Makassar` | +8 |

---

## 6. Data Engineering Architecture

### 6.1 Repository Structure

```text
indo-air-intelligence/
├── .github/
│   └── workflows/
│       ├── ci.yml                 # Lint (ruff), pytest, dbt compile/build smoke, Next.js typecheck & build
│       └── daily-elt.yml          # Daily cron ELT -> dbt build -> quality gates -> publish to orphan `data` branch
├── DESIGN.md                      # Standalone UI direction & WCAG-verified palette specification for antislop
├── README.md                      # Architecture diagram, 3-minute local reproduction, real findings, engineering trade-offs
├── docs/
│   └── superpowers/specs/         # Design specifications
├── pipeline/
│   ├── pyproject.toml             # uv project config (httpx, duckdb, dbt-duckdb, pyarrow, pydantic, pytest, ruff)
│   ├── uv.lock
│   ├── src/indo_air/
│   │   ├── config.py              # City registry, API endpoints, retention & threshold constants
│   │   ├── ingest/
│   │   │   ├── client.py          # Resilient httpx client with exponential backoff + jitter
│   │   │   ├── open_meteo.py      # Fetchers for Air Quality, Weather ERA5, and Weather Forecast
│   │   │   └── bronze_store.py    # Idempotent monthly Parquet upsert + atomic write + 187d retention pruning
│   │   ├── export/
│   │   │   ├── contracts.py       # Pydantic schemas validating every Gold JSON mart + pipeline status
│   │   │   ├── brief_builder.py   # Deterministic, evidence-grounded Executive Brief generator from Gold marts
│   │   │   └── publisher.py       # Exports DuckDB Gold marts -> deterministic JSON files
│   │   └── cli.py                 # Entrypoint: `indo-air backfill`, `indo-air incremental`, `indo-air export`, `indo-air run`
│   ├── dbt/
│   │   ├── dbt_project.yml
│   │   ├── profiles.yml           # DuckDB local profile (env-configurable path)
│   │   ├── seeds/dim_city.csv
│   │   ├── models/
│   │   │   ├── silver/            # stg_air_quality, stg_weather_stitched, int_hourly_air_weather
│   │   │   └── gold/
│   │   │       ├── core/          # dim_city, dim_date, fact_hourly_air_weather
│   │   │       └── marts/         # 6 analytical marts (overview, night_trapping, rain_washout, signatures, safe_windows, daily_trends)
│   │   └── tests/                 # Singular SQL tests (physical ranges, freshness, completeness, row-count anomaly)
│   └── tests/                     # pytest unit, idempotency, stitching, and JSON contract tests
└── web/
    ├── package.json
    ├── next.config.ts
    ├── public/data/               # Initial verified Gold JSON snapshot (committed once for zero-config local dev & fallback)
    └── src/
        ├── app/                   # Next.js App Router pages, layout, loading/error boundaries
        ├── lib/                   # Data loader (orphan `data` branch ISR + local fallback), formatters, types
        └── components/            # Editorial broadsheet sections, Indonesia coordinate map, interactive charts, status drawer
```

### 6.2 Bronze Ingestion and Idempotent Upsert

- **Retention Window:** 187 calendar days (180-day active analysis horizon + 7-day leading buffer so rolling 24h and 7d window functions have zero cold-start edge bias on Day 1 of the 180-day window).
- **Partition Layout:**
  - `data/bronze/air_quality/YYYY-MM.parquet`
  - `data/bronze/weather_era5/YYYY-MM.parquet`
  - `data/bronze/weather_forecast/YYYY-MM.parquet`
- **Audit Columns:** Every Bronze row carries `_ingested_at_utc` (UTC timestamp) and `_source_api` (`open_meteo_air_quality`, `open_meteo_era5`, `open_meteo_forecast`).
- **Idempotency:** Merging incoming rows into each monthly Parquet partition deduplicates on `(city_id, timestamp_utc)` by keeping the record with the newest `_ingested_at_utc` (and non-null preference if timestamps tie), sorts deterministically by `(city_id, timestamp_utc)`, writes to a temporary `.tmp.parquet`, and atomically replaces the partition file. Running the same command twice produces byte-stable row counts with zero duplicates.
- **Cutoff Rule:** Both Air Quality and Forecast responses are trimmed strictly to `timestamp_utc <= floor_to_hour(now_utc) - 1 hour` so future forecast hours never leak into historical analytics.
- **Hybrid Backfill & Daily Incremental Strategy:**
  - `backfill --days 187`: fetches Air Quality (`today - 187d` .. `today`), ERA5 Archive (`today - 187d` .. `today - 6d`), and Forecast (`past_days=10`, `forecast_days=1`).
  - `incremental`: fetches Air Quality (last 7 days), ERA5 Archive (`today - 14d` .. `today - 5d` to capture newly released ERA5 days), and Forecast (`past_days=10`, `forecast_days=1`). If Bronze is empty (e.g., first CI run), `incremental` automatically falls back to a full 187-day `backfill`.

### 6.3 Silver Layer (`pipeline/dbt/models/silver/`)

- **`stg_air_quality`:** Reads `data/bronze/air_quality/*.parquet` via DuckDB `read_parquet(..., union_by_name=true)`, deduplicates `(city_id, timestamp_utc)` keeping latest `_ingested_at_utc`, casts numeric types, trims to completed UTC hours, and converts physically impossible negative pollutant readings to `NULL` with an audit flag.
- **`stg_weather_stitched`:** Unions `weather_era5` (`source_priority = 1`, `weather_source = 'era5_archive'`) and `weather_forecast` (`source_priority = 2`, `weather_source = 'forecast_recent'`), then selects the single winning row per `(city_id, timestamp_utc)` using `ROW_NUMBER() OVER (PARTITION BY city_id, timestamp_utc ORDER BY source_priority ASC, _ingested_at_utc DESC)`. This guarantees continuous hourly meteorology through today while automatically upgrading recent hours to ERA5 once available.
- **`int_hourly_air_weather`:** Joins `stg_air_quality` with `stg_weather_stitched` on `(city_id, timestamp_utc)` and enriches with `dim_city` to compute:
  - `local_timestamp` (`timestamp_utc + interval (utc_offset_hours) hour` — exact and DST-free because Indonesia has no daylight saving time).
  - `local_date`, `local_hour` (`0..23`), `local_date_key` (`YYYYMMDD` integer).
  - `day_period`: `night_trapping` (`22..23, 0..5`), `morning_rush` (`6..9`), `midday` (`10..15`), `evening_rush` (`16..21`).
  - **Missing-value policy:** Raw `NULL` values are preserved (never silently imputed or zero-filled). Completeness percentages are computed explicitly and surfaced in the pipeline health drawer.

### 6.4 Gold Star Schema (`pipeline/dbt/models/gold/core/`)

- **`dim_city`:** Conformed city dimension from `seeds/dim_city.csv` (15 cities with coordinates, province, island region, corridor type, IANA timezone, UTC offset).
- **`dim_date`:** Conformed local calendar dimension covering the active date range (`date_key`, `date_day`, `year`, `month`, `month_name`, `day_of_week`, `day_name`, `is_weekend`, `season_band` classifying Indonesia's climatological bands: `wet_monsoon` Nov-Mar, `transition` Apr/Oct, `dry_season` May-Sep).
- **`fact_hourly_air_weather`:**
  - Grain: 1 row per `(city_id, timestamp_utc)` across the active 180-day window (plus 7-day buffer used to compute window functions before final active-window filtering or flagged via `is_in_active_180d_window`).
  - Keys: surrogate key `hourly_obs_sk` (MD5/hash of `city_id || '|' || timestamp_utc`), FKs `city_id`, `local_date_key`.
  - Measures: `pm2_5`, `pm10`, `nitrogen_dioxide`, `sulphur_dioxide`, `ozone`, `carbon_monoxide`, `us_aqi`, `temperature_2m`, `relative_humidity_2m`, `precipitation`, `wind_speed_10m`, `wind_direction_10m`, `surface_pressure`, `shortwave_radiation`.
  - Lineage & derived columns: `weather_source`, `local_timestamp`, `local_date`, `local_hour`, `day_period`, `pm25_rolling_24h` (24-hour trailing moving average per city via window frame `ROWS BETWEEN 23 PRECEDING AND CURRENT ROW`), `pm25_above_who_15_flag` (`pm25_rolling_24h > 15.0`).

### 6.5 Gold Analytical Marts (`pipeline/dbt/models/gold/marts/`)

All 6 marts evaluate strictly on the active 180-day local-date horizon (`is_in_active_180d_window = true`):

1. **`mart_city_overview`** (15 city rows + summary rollup exported alongside):
   - `pm25_mean_180d`, `pm25_median_180d`, `pm25_p90_180d`, `pm25_mean_24h`, `latest_us_aqi`, `latest_observed_utc`.
   - `pm25_wow_delta_pct` (last 7d mean vs prior 7d mean) and `pm25_mom_delta_pct` (last 30d mean vs prior 30d mean).
   - `who_daily_exceedance_pct` (% of local calendar days with daily mean `pm2_5 > 15 µg/m³` — WHO 2021 24-hour guideline).
   - `who_hourly_exceedance_pct` (% of hours where `pm2_5 > 15 µg/m³`).
   - `longest_who_exceedance_streak_days` (SQL gaps-and-islands window calculation on daily exceedances).
   - `era5_coverage_pct` and `data_completeness_pct`.
   - Joined fields from `mart_night_trapping`, `mart_city_signatures`, and `mart_safe_outdoor_windows` for single-table executive sorting.

2. **`mart_night_trapping`** (city summary + 24-hour local diurnal curves):
   - Compares `night_pm25_mean` (`local_hour IN (22,23,0,1,2,3,4,5)`) vs `daytime_pm25_mean` (`6..21`) and `midday_pm25_mean` (`10..15`).
   - Computes `night_to_day_ratio`, `night_minus_day_ugm3`, `night_wind_mean_kmh` vs `day_wind_mean_kmh`, `night_humidity_mean_pct` vs `day_humidity_mean_pct`.
   - Computes city-level Pearson correlations `corr_pm25_wind` and `corr_pm25_humidity` using DuckDB `CORR()`.
   - Companion diurnal breakdown (`mart_diurnal_profiles`: 15 cities × 24 local hours) provides hourly mean PM2.5, p25/p75 PM2.5, NO2, SO2, wind speed, and relative humidity.

3. **`mart_rain_washout`** (event-study SQL mart using `LAG`/`LEAD` over hourly series):
   - **Rain onset event definition:** An hour `t=0` where `precipitation >= 0.5 mm/h` AND the preceding 3 consecutive hours (`t-3, t-2, t-1`) were dry (`precipitation < 0.2 mm/h`) AND at least 2 of those 3 pre-rain hours have non-null `pm2_5`. This prevents counting multi-hour rainstorms repeatedly or measuring washout against already-washed baselines.
   - **Intensity stratification:** Uses maximum hourly precipitation in `[t=0, t+1]` to classify events: `light` (`0.5 to < 2.5 mm/h`), `moderate` (`2.5 to < 7.5 mm/h`), `heavy` (`>= 7.5 mm/h`).
   - **Metrics per city × intensity × lag hour (`t+1 .. t+6`):** `event_count`, `baseline_pm25_mean` (mean of `t-3..t-1`), `post_pm25_mean`, `mean_pct_change`, `median_pct_change`, and `is_low_sample` (`event_count < 5`) so low-sample cells are visibly flagged rather than overstated.
   - Also outputs a national rollup across all 15 cities by intensity tier (`all_cities`).

4. **`mart_city_signatures`** (Transport vs Industrial city segmentation):
   - `no2_rush_mean` (`local_hour IN (6,7,8,9,17,18,19,20)`), `no2_midday_mean` (`local_hour IN (11,12,13,14,15)`), `no2_rush_to_midday_ratio`.
   - `so2_median`, `so2_p90`, `so2_night_to_day_ratio` (persistent 24h industrial plumes stay elevated even off-peak), `so2_to_no2_ratio`.
   - `pm25_to_pm10_ratio` (fine combustion aerosols vs coarse dust).
   - Transparent SQL segmentation (`signature_archetype`) using documented thresholds/standardized scores across the 15-city cohort:
     - `Coastal Clean Baseline`: `pm25_mean_180d <= 15.0` and `so2_median < cohort_median_so2` and `no2_rush_mean < cohort_median_no2`
     - `Industrial-Persistent`: elevated `so2_median` (top tier / z-score >= +0.5) and persistent baseline (`so2_night_to_day_ratio >= 0.85` or `so2_to_no2_ratio >= cohort_p75`)
     - `Transport-Dominated`: sharp diurnal NO2 commuter peak (`no2_rush_to_midday_ratio >= cohort_median` and `no2_rush_mean >= cohort_median`) without dominant SO2 industrial persistence
     - `Mixed Urban-Industrial`: remaining elevated cities with blended traffic and industrial/regional particulate signatures.
   - All raw underlying ratios and z-scores are exposed in the chart and table so recruiters can verify every classification directly.

5. **`mart_safe_outdoor_windows`** (city × local hour × `day_type` [`all`, `weekday`, `weekend`]):
   - Hourly `pm25_mean`, `pm25_p75`, `pct_hours_within_who_15`, `temp_mean_c`, `humidity_mean_pct`, `precip_prob_pct` (`% hours with precipitation >= 0.5 mm/h`).
   - Evaluates all 24 rolling 3-hour contiguous windows (wrapping cleanly or bounded to practical outdoor hours `05:00–21:00` local time for daytime activity recommendations, while displaying full 00–23h data in the heatstrip!).
   - Identifies per city: `best_outdoor_window_label` (lowest composite 3h PM2.5 within `05:00–21:00` local time, noting rain/heat context), `best_window_pm25_mean`, `worst_window_label`, and `worst_window_pm25_mean`.

6. **`mart_daily_city_trends`** (15 cities × 180 local dates = 2,700 rows):
   - `city_id`, `local_date`, `pm25_mean`, `pm25_p90`, `no2_mean`, `so2_mean`, `precipitation_sum`, `wind_speed_mean`, `temp_mean`, `who_exceeded_flag`, `pm25_rolling_7d`.

### 6.6 Data Quality & Testing Gate

**Layer 1 — dbt Tests (`dbt test`):**
- Schema tests (`models/**/schema.yml`): `not_null`, `unique` on surrogate/composite keys (`hourly_obs_sk`, `(city_id, local_date)`), `accepted_values` on `weather_source`, `corridor_type`, `day_period`, `signature_archetype`, and `relationships` foreign-key checks to `dim_city` and `dim_date`.
- Singular SQL quality tests (`pipeline/dbt/tests/`):
  - `assert_physical_bounds_air_weather.sql`: fails if any non-null value falls outside physical bounds (`pm2_5` 0-1500, `pm10` 0-2500, `no2` 0-1000, `so2` 0-1500, `o3` 0-1000, `co` 0-50000, `us_aqi` 0-500, `temperature_2m` 5-48, `relative_humidity_2m` 0-100, `wind_speed_10m` 0-150, `precipitation` 0-300, `surface_pressure` 850-1085).
  - `assert_freshness_within_36h.sql` (tagged `live_freshness`): fails if `max(timestamp_utc)` per city is older than 36 hours relative to `current_timestamp`. Enabled unconditionally in `daily-elt.yml` and live runs; excluded only in offline PR fixture smoke tests via `dbt build --exclude tag:live_freshness`.
  - `assert_city_completeness_and_rowcount.sql`: fails if any of the 15 cities is missing, has `< 90%` hourly coverage across the active 180-day window, or shows an anomalous daily row drop (> 30% missing hours in any complete day).

**Layer 2 — Python Test Suite (`pytest`):**
- Ingestion client tests (mocked `httpx` responses verifying exponential backoff retry on 429/503, error propagation after max retries, UTC cutoff trimming).
- Bronze store idempotency tests (re-ingesting overlapping ranges produces identical row counts, deduplicates on `(city_id, timestamp_utc)` keeping newest `_ingested_at_utc`).
- Weather stitching tests (confirming `era5_archive` overwrites `forecast_recent` for identical `(city_id, timestamp_utc)`).
- Analytical logic & JSON export contract tests (Pydantic validation checking finite numbers, zero `NaN`/`Infinity`, all 15 cities represented, and Executive Brief figures matching `overview.json` / analytical marts within rounding tolerance).

### 6.7 Publishing & CI/CD Orchestration

- **`.github/workflows/ci.yml`** (runs on push/PR to `main`):
  - Pipeline job: `uv sync` -> `ruff check` & `ruff format --check` -> `pytest` -> `dbt parse` & local fixture-backed `dbt build`.
  - Web job: `npm ci` -> `npm run lint` -> `npx tsc --noEmit` -> `npm run build` (verifying build succeeds cleanly against bundled snapshot `web/public/data/`).
- **`.github/workflows/daily-elt.yml`** (cron `0 22 * * *` UTC = 05:00 WIB daily, plus manual `workflow_dispatch` with `mode: incremental | backfill`):
  1. Checks out `main`.
  2. Attempts shallow fetch of orphan branch `data` into `pipeline/data/bronze/` (if branch does not exist yet, runs initial 187-day backfill automatically).
  3. Runs `uv run indo-air run --mode <incremental|backfill>` (ingest -> `dbt seed` -> `dbt build` -> `pytest` contract gate -> export JSON marts + `pipeline_status.json`).
  4. **Hard Gate:** If any ingestion error, `dbt test` failure, or Pydantic contract check fails, the workflow exits non-zero and **does not touch** the `data` branch.
  5. On success, prepares a clean temporary directory containing `bronze/` and `marts/` (including `pipeline_status.json` with exact UTC timestamp, commit SHA, dbt test counts, row counts, and ERA5 vs Forecast ratio), creates a single squashed orphan commit on branch `data`, and force-pushes `data` (zero cumulative git bloat).

---

## 7. Dashboard Design & Editorial Direction (`antislop` `during` mode)

A standalone `DESIGN.md` will be committed at the repository root before building the UI, codifying the full visual system below.

### 7.1 Design Read & Liveliness Dials
> Reading this as: Editorial environmental intelligence broadsheet and interactive analytical report for technical recruiters, data teams, and urban policy readers, in a Warm Archival Field-Atlas editorial style, dial **ENERGY 2 / RHYTHM 3 / MOTION 1**.

- **ENERGY 2 (Balanced authority):** Crisp broadsheet hierarchy with bold data-led typography and one strong laterite accent, avoiding timid blandness and gimmicky animation.
- **RHYTHM 3 (Asymmetric, mixed compositions):** Each of the 6 sections uses a composition driven by its analytical artifact (asymmetric lead dispatch + map; interactive ledger + timeline; narrative + diurnal dual-axis curve; full-width event-study chart; 2D scatter + archetype columns; 24-hour heatstrip matrix + editorial brief) — never repeated uniform card grids.
- **MOTION 1 (Hover and focus feedback only):** Calm instrument transitions (150ms state feedback on hover/focus/tab switches, strictly respecting `prefers-reduced-motion: reduce`), zero scroll-jacking, zero endless pulsing animations.
- **Identity Motif:** Double horizontal broadsheet rules (`2px solid` over `1px solid` ink rule) framing section headers and masthead datelines, paired with tabular numeric telemetry.
- **Visual Assets & Wordmark (R-23):** Typographic masthead wordmark ("Indonesia Air Intelligence") — no invented mascot, logo icon, or stock illustration.

### 7.2 WCAG AA Verified Color System (Light-First + Working Dark Mode Toggle)

All pairs verified via `antislop-human/contrast-check.py` (every text pair >= 4.5:1 normal text; control borders >= 3:1):

| Token | Light Mode ("Warm Newsprint & Volcanic Slate") | Dark Mode ("Nocturnal Inversion Slate") | Verified Contrast |
|---|---|---|---|
| Canvas background | `#F7F4EE` | `#121518` | Base |
| Elevated surface | `#EFEAE0` | `#1B2026` | Surface |
| Primary ink | `#17191C` | `#F0ECE4` | 16.05:1 (L) / 15.55:1 (D) |
| Secondary ink | `#4A4F57` | `#B4B0A8` | 7.51:1 (L) / 8.48:1 (D) |
| Control border | `#6B655B` | `#8C949E` | 5.26:1 (L) / 5.97:1 (D) |
| Deliberate accent | `#B8421B` (Laterite) | `#E8764F` (Luminous Terracotta) | 4.99:1 (L) / 6.23:1 (D) |
| Accent button label | `#FFFFFF` on `#B8421B` | `#121518` on `#E8764F` | 5.48:1 (L) / 6.23:1 (D) |
| Data: Within WHO (`<=15`) | `#1B6B50` (Mangrove) | `#4CC298` | 5.86:1 (L) / 8.27:1 (D) |
| Data: Elevated (`15-35`) | `#8A4F00` (Ochre) | `#E6A832` | 5.98:1 (L) / 8.73:1 (D) |
| Data: Severe (`>35`) | `#B8421B` (Laterite) | `#E8764F` | 4.99:1 (L) / 6.23:1 (D) |
| Data: Monsoon Rain | `#1D5B82` (Slate Blue) | `#63AEE0` | 6.66:1 (L) / 7.56:1 (D) |

### 7.3 Typography (R-06)
- **Display & Section Headlines:** `Newsreader` (optical editorial serif loaded via `next/font/google`) — establishes unmistakable field-report / broadsheet authority rather than generic SaaS sans-serif.
- **Body & UI Controls:** `IBM Plex Sans` — engineered legibility for dense analytical commentary, labels, and tables.
- **Numeric Telemetry & Timestamps:** `IBM Plex Mono` (`font-variant-numeric: tabular-nums`) — strictly confined to tabular numbers, coordinates, and UTC timestamps for column alignment, never used as oversized decorative headings.

### 7.4 Layout Wireframe Sketch (Desktop & Mobile)

```text
DESKTOP (>= 1024px)
+------------------------------------------------------------------------------+
| INDONESIA AIR INTELLIGENCE   | Ledger | Trapping | Washout | Signatures | Brief|
| Urban Air & Weather Monitor  | [Pipeline: Fresh 05:00 WIB] [Dark Mode]       |
+==============================================================================+
| [SECTION 1: LEAD DISPATCH & ARCHIPELAGO MAP - Asymmetric 5/7 Split]          |
|  Lead data-driven headline from   |  Interactive Indonesia 15-City SVG Map   |
|  real Gold marts (e.g. highest    |  (Corridor filter: All/Metro/Industrial/ |
|  WHO exceedance city & rate)      |   Regional/Coastal; click/Tab any city)  |
|  3 anchored factual indicators    |  Selected City Quick Readout Strip       |
+------------------------------------------------------------------------------+
| [SECTION 2: 15-CITY LEDGER & DRILLDOWN TIMELINE]                             |
|  Sortable City Comparison Table (City, Corridor, 180d PM2.5, WHO %, Night/Day|
|  Ratio, Best Safe Window, 7d Delta) -> clicking any row updates drilldown:   |
|  [Selected City 30D / 90D / 180D Daily PM2.5 + Rainfall Timeline Chart]      |
+------------------------------------------------------------------------------+
| [SECTION 3: NIGHT-TIME TRAPPING EFFECT - 4/8 Split]                          |
|  Evidence summary & wind/humidity |  24h Local-Time Diurnal Curve            |
|  correlation findings             |  (PM2.5 vs Wind Speed, Night shaded      |
|                                   |   22:00-06:00, City vs National toggle)  |
+------------------------------------------------------------------------------+
| [SECTION 4: RAIN WASHOUT EFFECT - Full-Width Event Study]                    |
|  [Intensity: Light | Moderate | Heavy] [City Selector: All Cities / 15 Cities]|
|  Event-study chart (t-3h baseline -> t+1h..t+6h % PM2.5 change, n=events)    |
+------------------------------------------------------------------------------+
| [SECTION 5: TRANSPORT VS INDUSTRIAL SIGNATURE - 7/5 Split]                   |
|  Interactive 2D Scatter Plot      |  Archetype Breakdown Table               |
|  X: NO2 Rush/Midday Ratio         |  (Transport vs Industrial vs Mixed vs    |
|  Y: Median SO2 (ug/m3)            |   Clean Baseline with real city counts)  |
+------------------------------------------------------------------------------+
| [SECTION 6: SAFE OUTDOOR WINDOWS & EXECUTIVE BRIEF]                          |
|  [Weekday | Weekend] 15 Cities x 24 Local Hours PM2.5 Heatstrip Matrix       |
|  Executive Brief (Commuters | Outdoor Workers & Logistics | Municipal Policy)|
|  Methodology & Data Provenance Footer (CAMS 40km + ERA5 5d lag note, GitHub) |
+------------------------------------------------------------------------------+

MOBILE (< 768px) - Reflows to dedicated mobile scale, 44x44px tap targets
+-----------------------------------+
| INDONESIA AIR INTELLIGENCE        |
| [Status] [Theme] [Menu]           |  <- Menu opens accessible sheet (Esc)
+===================================+
| Lead Headline + 3 Factual Figures |
| Compact Map + Horizontal City Bar |
| City Card List (replaces wide     |
| table to prevent horizontal       |
| overflow!) + Tap-to-Drilldown     |
| Stacked Analytical Sections       |
| (Interactive charts with tap      |
| tooltips, horizontal scroll ONLY  |
| inside contained 24h heatstrip    |
| with scroll hint, zero page X     |
| overflow)                         |
+-----------------------------------+
```

### 7.5 Interactive Resilience, Accessibility, and Data Serving
- **Data Serving (`web/src/lib/data.ts`):**
  - Reads `DATA_BRANCH_BASE_URL` (e.g. `https://raw.githubusercontent.com/<owner>/<repo>/data/marts`) via `fetch` with `next: { revalidate: 3600 }`.
  - Automatically falls back to bundled `web/public/data/*.json` if `DATA_BRANCH_BASE_URL` is unset or unreachable, surfacing `serving_mode: "live_data_branch" | "bundled_snapshot"` transparently inside the **Pipeline Status & Lineage Drawer**.
- **Pipeline Status & Lineage Drawer:** Clicking the header freshness indicator opens a keyboard-accessible dialog (`role="dialog"`, focus return, Escape to close) displaying last run UTC & WIB timestamps, dbt tests passed/total, pytest contract status, total hourly fact rows, ERA5 vs Forecast percentage split, and per-city data completeness.
- **Explicit UI States (R-27):** Loading state (`loading.tsx`), error boundary (`error.tsx`) naming cause and retry action, and filtered-empty state (e.g., if a user filters a corridor/rain intensity combination with zero qualifying events) with a one-click reset button.
- **Copywriting Discipline (R-02, R-16, R-17):** Zero em dashes (`—`) anywhere in UI strings or Executive Brief output, zero AI marketing buzzwords, zero fabricated metrics. Every chart title states the concrete analytical question it answers.

---

## 8. Engineering Calls Made in This Spec & Items Left to the Builder

### Calls Made (for your confirmation while reviewing)
1. **187-day Bronze fetch for a clean 180-day active window:** Pulls 7 extra leading days so rolling 24h and 7d window metrics are unbiased on Day 1 of the 180-day display window.
2. **Preserve nulls in `fact_hourly_air_weather` (no silent imputation):** Keeps raw missing sensor/reanalysis readings honest and exposes explicit completeness percentages in the Pipeline Status drawer.
3. **Rain onset event-study definition (`>= 0.5 mm/h` after 3 dry hours `< 0.2 mm/h`):** Prevents overlapping rain hours from contaminating pre-rain baselines and flags buckets with `< 5` events.
4. **Typographic broadsheet masthead (`Newsreader` + `IBM Plex Sans` + `IBM Plex Mono`) with Warm Newsprint light default + Nocturnal Inversion dark toggle:** Delivers strong domain identity and WCAG AA contrast across both modes without invented logo graphics.
5. **Custom lightweight SVG Indonesia 15-city coordinate map:** Avoids paid map tokens (Mapbox) and heavy tile bundles while remaining instant, high-contrast, and keyboard navigable.

### Left to the Builder (Implementation Phase)
- Exact charting library choice (e.g., `recharts` vs lightweight bespoke responsive SVG charts) provided all interactions work on keyboard and touch with >= 3:1 non-text contrast.
- Exact internal helper module decomposition inside `pipeline/src/indo_air/` and dbt SQL macro organization.
- Exact simplified GeoJSON/SVG path coordinates for the Indonesia archipelago outline.
- Exact GitHub Actions cache optimization details for `uv` and `npm`.
