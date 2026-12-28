# Indonesia Urban Air Quality & Extreme Weather Intelligence Platform

**Live Observatory:** [indo-air-intelligence.vercel.app](https://indo-air-intelligence.vercel.app/) | **Repository:** [github.com/MTaufiqulhakim/indo-air-intelligence](https://github.com/MTaufiqulhakim/indo-air-intelligence)

An automated, zero-cost Data Engineering and Data Analytics platform tracking hourly air quality (7 pollutants/AQI) and meteorology (7 weather variables) across 15 Indonesian urban, industrial, and coastal corridors over a rolling 180-day window.

Instead of a static notebook or single-city AQI gauge, this repository pairs a production-style ELT pipeline (**Python `uv` + `httpx` + Medallion Bronze Parquet + DuckDB + `dbt-duckdb` Star Schema + 67 automated data quality tests + daily GitHub Actions**) with a bilingual (**EN | ID**), WCAG AA editorial **Next.js** web observatory deployed free on **Vercel**.

---

## Architecture

```mermaid
flowchart LR
    subgraph Sources["Free Public APIs (No API Keys)"]
        AQ["Open-Meteo Air Quality<br/>CAMS Global (~40km, hourly)"]
        ERA5["Open-Meteo Weather Archive<br/>ECMWF ERA5 (~5-day lag)"]
        FC["Open-Meteo Weather Forecast<br/>past_days=10 (zero lag)"]
    end

    subgraph ELT["Automated ELT Pipeline (Python + uv + DuckDB + dbt-duckdb)"]
        ING["Resilient Ingest (httpx)<br/>Retry + backoff + UTC cutoff"]
        BRZ["Bronze Lake (Parquet/ZSTD)<br/>Monthly partitions, idempotent upsert<br/>187-day rolling retention"]
        SLV["Silver Views (dbt)<br/>ERA5 priority-1 over Forecast priority-2<br/>Per-city WIB (+7) / WITA (+8) local time"]
        GLD["Gold Star Schema & 7 Marts (dbt)<br/>dim_city, dim_date, fact_hourly_air_weather<br/>Night Trapping, Rain Washout, Signatures, Safe Windows"]
        GATE["Quality Gates<br/>67 dbt tests + pytest + Pydantic v2 JSON contracts"]
    end

    subgraph Publish["Zero-Bloat Publishing & Web Serving"]
        DATA["Orphan Git Branch: data<br/>Single squashed commit (bronze/ + marts/)"]
        WEB["Next.js App Router on Vercel<br/>ISR (1h revalidate) + bundled snapshot fallback"]
    end

    AQ --> ING
    ERA5 --> ING
    FC --> ING
    ING --> BRZ --> SLV --> GLD --> GATE --> DATA --> WEB
```

---

## Key Findings From Real 180-Day Data (2026-07-02 to 2026-12-28)

All figures below come directly from the verified Gold marts (`64,474` active hourly rows across 15 cities, `100.0%` completeness, `97.3%` ERA5 reanalysis / `2.7%` Forecast bridge, `67/67` dbt quality tests passing).

### 1. Night-time Trapping Effect (22:00 to 06:00 local time vs daytime)
Overnight PM2.5 exceeds daytime averages in **11 of 15 tracked Indonesian cities** as nocturnal wind speeds fall and relative humidity rises:
- **Karawang:** `134.4 ug/m3` overnight vs `67.0 ug/m3` daytime (`+67.4 ug/m3`, **2.00x ratio**; Pearson `r(PM2.5, wind) = -0.535`, `r(PM2.5, humidity) = +0.527`).
- **Bandung:** `112.7 ug/m3` overnight vs `65.5 ug/m3` daytime (`+47.2 ug/m3`, **1.72x ratio**; `r(wind) = -0.308`, `r(humidity) = +0.454`).
- **Bekasi:** `115.1 ug/m3` overnight vs `69.4 ug/m3` daytime (`+45.7 ug/m3`, **1.66x ratio**; `r(wind) = -0.474`, `r(humidity) = +0.469`).

### 2. Rain Washout Effect (Event Study, t+1h to t+6h after dry-preceded rain onset)
Isolating distinct rain onset events (`>= 0.5 mm/h` preceded by at least 3 consecutive dry hours `< 0.2 mm/h`) reveals that **light tropical showers barely wash out PM2.5**, while moderate and heavy storms deliver measurable drops peaking 3 hours after onset:
- **Light rain (`0.5-2.5 mm/h`, `n = 685` events):** peak median change of **-0.9%** at `t+1h` (mean `+3.8%`).
- **Moderate rain (`2.5-7.5 mm/h`, `n = 171` events):** peak median drop of **-9.0%** at `t+3h`.
- **Heavy rain (`>= 7.5 mm/h`, `n = 20` events):** peak median drop of **-13.0%** at `t+3h` (mean `-5.4%`).

### 3. Transport vs Industrial City Signatures
Transparent cohort SQL segmentation separates commuter traffic peaks (`NO2` rush-hour to midday ratio) from persistent 24-hour industrial emissions (median `SO2` baseline):
- **Industrial-Persistent (4 cities):** Bekasi (`SO2 48.1 ug/m3`), Jakarta (`SO2 48.1 ug/m3`), Tangerang (`SO2 38.6 ug/m3`), and Cilegon (`SO2 37.2 ug/m3`, flat `1.72x` NO2 rush ratio reflecting continuous petrochemical/steel corridor output).
- **Transport-Dominated (4 cities):** Bandung (`6.99x` NO2 rush-to-midday peak), Karawang (`6.25x`), Medan (`5.13x`), and Surabaya (`3.39x`).
- **Mixed Urban-Industrial (5 cities):** Yogyakarta, Palembang, Semarang, Makassar, Balikpapan.
- **Coastal Clean Baseline (2 cities):** Denpasar (`13.2 ug/m3` mean PM2.5, `SO2 1.8`) and Manado (`14.9 ug/m3`, `SO2 2.2`).

### 4. WHO Exceedance & Safest Daily Outdoor Windows
Across the 15-city cohort, **12 of 15 cities** breach the WHO 24-hour guideline (`15 ug/m3`) on at least half of observed days:
- **Highest chronic load:** Karawang (`89.5 ug/m3`, `100%` of days above WHO, `180-day` unbroken streak), Bekasi & Jakarta (`84.6 ug/m3`, `100%`, `180-day` streak), Bandung (`81.3 ug/m3`, `100%`, `180-day` streak), and Cilegon (`60.5 ug/m3`, `96.7%`, `172-day` streak).
- **Cleanest corridors:** Denpasar (`13.2 ug/m3`, `28.9%` breach days, `5-day` max streak), Manado (`14.9 ug/m3`, `30.6%`), and Balikpapan (`15.0 ug/m3`, `28.9%`).
- **Actionable safe-window shift:** In Java's high-trapping basins, afternoon mixed-boundary windows (`14:00-17:00` in Karawang at `37.3 ug/m3`, `11:00-14:00` in Jakarta/Bekasi/Bandung) are 2.3x to 4.1x cleaner than peak overnight/pre-dawn hours (e.g., Karawang averages `152.0 ug/m3` across `04:00-07:00` vs `37.3 ug/m3` across `14:00-17:00`), overturning the assumption that early morning is always cleanest for outdoor exercise.

---

## 3-Minute Local Reproduction

Prerequisites: **Python 3.12+**, **`uv`**, and **Node 22/24+**. Zero API keys or external accounts required.

### 1. Run the ELT pipeline & quality gates
```bash
cd pipeline
uv sync

# Run full unit + dbt fixture integration tests and linter
uv run ruff check src tests
uv run pytest -v

# Execute a live 187-day backfill from Open-Meteo -> DuckDB -> dbt build -> JSON export
uv run indo-air run --mode backfill --export-dir ../web/public/data
```

### 2. Launch the Next.js observatory locally
```bash
cd web
npm ci
npm test
npm run dev
```
Open `http://localhost:3000`. The app reads `web/public/data/*.json` automatically with zero environment variables required.

### 3. Production deployment on Vercel + GitHub Actions
1. Push `main` to GitHub and enable Actions. Trigger **Daily Air & Weather ELT** once (or wait for the `22:00 UTC` / `05:00 WIB` daily cron) to publish the squashed orphan `data` branch.
2. Import the repository into Vercel with Root Directory set to `web`.
3. Add one optional environment variable in Vercel:
   ```text
   DATA_BRANCH_BASE_URL=https://raw.githubusercontent.com/MTaufiqulhakim/indo-air-intelligence/data/marts
   ```
   Next.js revalidates live JSON marts every hour (ISR `revalidate = 3600`) and automatically falls back to the verified bundled snapshot in `web/public/data/` if GitHub raw CDN is unreachable.

---

## Engineering Trade-offs & Data Quality Decisions

1. **Hybrid ERA5 + Forecast Weather Stitching (`stg_weather_stitched.sql`):**
   ECMWF ERA5 reanalysis is consistent across multi-month trends but carries a ~5-day publication delay. Rather than leaving the dashboard 5 days stale or mixing models blindly, ingestion fetches both `archive-api` (ERA5) and `forecast` (`past_days=10`), and Silver resolves overlaps deterministically via `ROW_NUMBER() OVER (PARTITION BY city_id, timestamp_utc ORDER BY source_priority ASC, _ingested_at_utc DESC)`. Each fact row records `weather_source` (`era5_archive` vs `forecast_recent`), and daily incremental runs automatically overwrite recent forecast rows once ERA5 publishes.
2. **Per-City Local Wall-Clock Timezones (WIB UTC+7 vs WITA UTC+8):**
   All Bronze and Silver records use canonical `timestamp_utc` (`timezone=GMT`), avoiding host-OS timezone bugs. `int_hourly_air_weather` joins `dim_city` to derive `local_timestamp`, `local_date`, `local_hour`, and `day_period` per city so Denpasar, Makassar, Balikpapan, and Manado are never shifted by 1 hour during night-trapping or rush-hour analysis.
3. **Preserving Raw `NULL`s Instead of Silent Imputation:**
   Missing readings remain `NULL` in `fact_hourly_air_weather` (never silently zero-filled or linearly fabricated), while physically negative sensor/model anomalies are nullified with `had_negative_pollutant_flag`. Explicit per-city completeness percentages are surfaced in the Pipeline Health drawer.
4. **CAMS 40 km Spatial Resolution Artifact (Jakarta vs Bekasi Audit Finding):**
   Inspecting live Gold outputs revealed identical CAMS pollutant distributions for Central Jakarta (`-6.2088, 106.8456`) and Bekasi (`-6.2383, 106.9756`). Because the two urban centers lie ~14.5 km apart, both resolve to the same ~40 km CAMS global atmospheric grid cell. Rather than hiding or manually perturbing values, this limitation is surfaced transparently in the dashboard caveats and engineering notes.
5. **3-Dry-Hour Rain Onset Isolation (`mart_rain_washout.sql`):**
   Evaluating every rainy hour naively double-counts multi-hour storms and compares rain hours against already-washed baselines. Requiring `>= 0.5 mm/h` preceded by 3 consecutive dry hours (`< 0.2 mm/h`) with strict 1-hour timestamp continuity checks isolates genuine onset washout and flags buckets with `< 5` events as `is_low_sample`.
6. **Orphan `data` Branch vs Committing Daily Refreshes to `main`:**
   Daily GitHub Actions runs force-push a single squashed commit to an orphan `data` branch containing both Bronze Parquet (`~2 MB`) and Gold JSON marts. This keeps `main` 100% free of automated bot commits and binary Parquet bloat while keeping the entire stack zero-cost and reproducible.

---

## Repository Structure

```text
indo-air-intelligence/
├── .github/workflows/       # ci.yml (PR checks) and daily-elt.yml (daily cron -> orphan data branch)
├── DESIGN.md                # WCAG AA verified Light/Dark visual system & antislop direction
├── docs/superpowers/        # Design specification and implementation plan
├── pipeline/                # Python 3.12 (uv) ELT + DuckDB + dbt-duckdb + pytest
│   ├── src/indo_air/        # config, resilient Open-Meteo ingest, Bronze Parquet store, JSON export & CLI
│   ├── dbt/                 # seeds, Silver stitching, Gold Star Schema, 7 analytical marts, 3 singular tests
│   └── tests/               # unit, idempotency, dbt integration, and Pydantic contract tests
└── web/                     # Next.js 15 App Router + TypeScript + Tailwind CSS + Vitest
    ├── public/data/         # Initial verified Gold JSON snapshot (zero-config local dev & fallback)
    └── src/                 # ISR loader with fallback, editorial broadsheet sections, SVG map & charts
```
