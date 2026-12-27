# Indonesia Urban Air Quality & Extreme Weather Intelligence Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and verify an automated, zero-cost multi-source Data Engineering (Python/`uv` + DuckDB + `dbt-duckdb` + GitHub Actions) and editorial Data Analytics platform (Next.js App Router on Vercel) tracking hourly air quality and extreme weather across 15 Indonesian cities over a rolling 180-day window.

**Architecture:** Approach A (Decoupled Orphan `data` Branch + Next.js ISR). The Python pipeline ingests Open-Meteo Air Quality (CAMS) plus hybrid Weather (ERA5 Archive prioritized over recent Forecast `past_days`) into idempotent monthly Bronze Parquet files, transforms Bronze -> Silver -> Gold Star Schema and 6 analytical marts in DuckDB via `dbt-duckdb`, enforces `dbt test` + `pytest` quality gates, and exports Pydantic-validated Gold JSON marts. GitHub Actions runs daily and force-pushes Bronze + JSON marts to a single-commit orphan `data` branch while `main` keeps one verified local snapshot for zero-config dev and automatic ISR fallback.

**Tech Stack:** Python 3.12, `uv`, `ruff`, `httpx`, `pyarrow`, `duckdb`, `dbt-duckdb`, `pydantic` v2, `pytest`, GitHub Actions, Node 24, Next.js (App Router, TypeScript), Tailwind CSS, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-28-indo-air-intelligence-design.md`

## Global Constraints

- Zero paid services and zero API keys required; full local reproduction must work from `main` in under 3 minutes (`uv` + `dbt` + `npm`).
- Track exactly 15 Indonesian cities across WIB (`Asia/Jakarta`, UTC+7) and WITA (`Asia/Makassar`, UTC+8); store canonical `timestamp_utc` in Silver/Gold and derive `local_timestamp`, `local_date`, `local_hour` from each city's `utc_offset_hours`.
- Fetch 187-day Bronze horizon (180 active analysis days + 7-day leading buffer for rolling 24h/7d windows); trim all ingested data strictly to completed UTC hours (`<= floor_to_hour(now_utc) - 1h`).
- Preserve raw `NULL` readings in `fact_hourly_air_weather` (never silently zero-fill or impute); expose explicit completeness percentages.
- Prioritize `era5_archive` (priority 1) over `forecast_recent` (priority 2) in Silver weather stitching and record `weather_source` on every fact row.
- Language: Full English across UI copy, Executive Brief, code identifiers, and `README.md`.
- Antislop (`during` mode, `ENERGY 2 / RHYTHM 3 / MOTION 1`): zero em dashes (`—`) anywhere in UI strings, Executive Brief, or prose; zero fabricated statistics or buzzwords; WCAG AA verified Warm Newsprint light default + Nocturnal Inversion dark toggle (`DESIGN.md`); native accessible controls with `cursor: pointer`, visible focus rings, `prefers-reduced-motion` support, and 3-state responsive reflow with >= 44x44px mobile touch targets.
- Keep `main` git history clean: never commit `.duckdb` or Bronze `.parquet` files to `main`; commit only the single initial verified JSON snapshot to `web/public/data/`.

## Review Focus

1. **Open-Meteo HTTP 429 / transient 5xx / null elements inside hourly arrays:** Must retry with exponential backoff + jitter on 429/5xx, fail fast on 400 schema errors, and preserve `None` pollutant values as nullable Arrow floats instead of crashing or coercing to `0.0`. *(Pinned in Task 2)*
2. **UTC-to-WITA (+8) midnight & month-boundary rollover:** An observation at `2026-06-30T17:00:00Z` resides in the June UTC Bronze file yet maps to `local_date = 2026-07-01`, `local_hour = 1` in Makassar/Denpasar/Balikpapan/Manado; Silver/Gold day-period and daily aggregations must group strictly by derived local time, never UTC date. *(Pinned in Task 4)*
3. **Non-finite floats (`NaN`/`Infinity`) from DuckDB `CORR()` or empty rain-intensity buckets:** JSON publisher must normalize non-finite floats to `null` (strict RFC 8259 JSON, `allow_nan=False`), Pydantic contracts must reject `NaN`/`Infinity`, and the Rain Washout UI must render an explicit empty/low-sample explanation rather than crashing or hiding sample size. *(Pinned in Task 6 & Task 10)*
4. **Remote orphan `data` branch unreachable, 404, or returning invalid JSON at Next.js ISR runtime:** `loadDashboardBundle()` must catch network/HTTP/parse errors and automatically fall back to `web/public/data/*.json`, surfacing `servingMode: "bundled_snapshot"` and the fallback reason inside the Pipeline Status drawer. *(Pinned in Task 8)*
5. **Dense analytical views on 375px mobile, 200% zoom, Dark/Light toggle, and keyboard-only use:** Zero document-level horizontal overflow, card-list table reflow on phone, Escape closing both mobile menu sheet and Pipeline Status drawer with focus restored to trigger, and WCAG AA contrast across both themes. *(Pinned in Task 8, Task 9, Task 10, Task 11)*

---

## File Map

- Root: `.gitignore`, `DESIGN.md`, `README.md`
- Workflows: `.github/workflows/ci.yml`, `.github/workflows/daily-elt.yml`
- Pipeline (`pipeline/`):
  - `pyproject.toml`, `uv.lock`
  - `src/indo_air/config.py` (15 cities, endpoints, constants, physical bounds)
  - `src/indo_air/ingest/client.py` (resilient `httpx` client with retry/backoff/jitter)
  - `src/indo_air/ingest/open_meteo.py` (AQ, ERA5, Forecast fetchers & UTC cutoff trimmer)
  - `src/indo_air/ingest/bronze_store.py` (idempotent monthly Parquet upsert + atomic swap + 187d prune)
  - `src/indo_air/export/contracts.py` (Pydantic v2 JSON contracts + finite-float/no-em-dash validators)
  - `src/indo_air/export/brief_builder.py` (evidence-only Executive Brief builder from Gold marts)
  - `src/indo_air/export/publisher.py` (DuckDB Gold -> deterministic JSON exporter + pipeline status builder)
  - `src/indo_air/cli.py` (CLI: `backfill`, `incremental`, `export`, `run`)
  - `dbt/` (`dbt_project.yml`, `profiles.yml`, `seeds/dim_city.csv`, `models/silver/*`, `models/gold/core/*`, `models/gold/marts/*`, `tests/*`)
  - `tests/` (`test_config.py`, `test_open_meteo.py`, `test_bronze_store.py`, `test_dbt_silver_gold.py`, `test_dbt_marts_quality.py`, `test_export_cli.py`)
- Web (`web/`):
  - `package.json`, `next.config.ts`, `vitest.config.ts`, `public/data/*.json`
  - `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/app/loading.tsx`, `src/app/error.tsx`
  - `src/lib/types.ts`, `src/lib/data.ts`, `src/lib/format.ts`, `src/lib/__tests__/data.test.ts`
  - `src/components/Header.tsx`, `src/components/PipelineDrawer.tsx`, `src/components/ThemeToggle.tsx`, `src/components/IndonesiaMap.tsx`, `src/components/LeadDispatch.tsx`, `src/components/CityLedgerAndDrilldown.tsx`, `src/components/CityTimelineChart.tsx`, `src/components/NightTrappingSection.tsx`, `src/components/RainWashoutSection.tsx`, `src/components/CitySignaturesSection.tsx`, `src/components/SafeWindowsAndBriefSection.tsx`, `src/components/DashboardClient.tsx`

---

### Task 1: Repository Bootstrap, Toolchain (`uv` + `ruff`), `DESIGN.md`, and City Registry

**Files:**
- Create: `.gitignore`
- Create: `DESIGN.md`
- Create: `pipeline/pyproject.toml`
- Create: `pipeline/src/indo_air/__init__.py`
- Create: `pipeline/src/indo_air/config.py`
- Test: `pipeline/tests/test_config.py`

**Interfaces:**
- Produces:
  - `CitySpec` (frozen dataclass: `city_id`, `city_name`, `province`, `island_region`, `corridor_type`, `latitude`, `longitude`, `iana_timezone`, `utc_offset_hours`)
  - `CITIES: tuple[CitySpec, ...]` (exact 15 cities from Spec Section 5)
  - `CITY_BY_ID: dict[str, CitySpec]`
  - `AIR_QUALITY_VARS: tuple[str, ...]` (7 fields) and `WEATHER_VARS: tuple[str, ...]` (7 fields)
  - `BRONZE_RETENTION_DAYS = 187`, `ACTIVE_ANALYSIS_DAYS = 180`, `ERA5_LAG_DAYS = 6`, `WHO_PM25_24H_GUIDELINE = 15.0`
  - `PHYSICAL_BOUNDS: dict[str, tuple[float, float]]` (exact ranges from Spec Section 6.6)
  - `DESIGN.md` with WCAG-verified Light/Dark palette tokens, typography, dials `ENERGY 2 / RHYTHM 3 / MOTION 1`, identity motif, and antislop constraints.

- [ ] **Step 1: Initialize Git repository, `.gitignore`, and `DESIGN.md`**

Initialize git (`git init -b main`), create `.gitignore` ignoring `pipeline/data/`, `pipeline/.venv/`, `pipeline/dbt/target/`, `pipeline/dbt/logs/`, `*.duckdb*`, `web/node_modules/`, `web/.next/`, `.env*`. Write standalone `DESIGN.md` directly from Spec Section 7 (all 12 color tokens with WCAG AA contrast ratios, font roles, dials `ENERGY 2 / RHYTHM 3 / MOTION 1`, double-rule identity motif, zero em dashes rule).

- [ ] **Step 2: Ensure `uv` is available and scaffold `pipeline/pyproject.toml`**

Check `uv --version`; if missing, install via official installer or `python -m pip install --user uv` and confirm `uv --version` succeeds. Create `pipeline/pyproject.toml` (`requires-python = ">=3.12"`, runtime deps: `httpx`, `duckdb`, `dbt-duckdb`, `pyarrow`, `pydantic>=2.7`, `typer`; dev deps: `pytest`, `respx`, `ruff`; `[project.scripts] indo-air = "indo_air.cli:app"`; `[tool.ruff]` config with line-length 100 and py312 target). Run `uv sync` inside `pipeline/`.

- [ ] **Step 3: Write failing unit tests in `pipeline/tests/test_config.py`**

```python
from indo_air.config import (
    ACTIVE_ANALYSIS_DAYS,
    AIR_QUALITY_VARS,
    BRONZE_RETENTION_DAYS,
    CITIES,
    CITY_BY_ID,
    WEATHER_VARS,
)

def test_city_registry_matches_spec():
    assert len(CITIES) == 15
    assert len(CITY_BY_ID) == 15
    wita_ids = {c.city_id for c in CITIES if c.utc_offset_hours == 8}
    assert wita_ids == {"denpasar", "makassar", "balikpapan", "manado"}
    for c in CITIES:
        assert -11.0 <= c.latitude <= 6.0
        assert 95.0 <= c.longitude <= 141.0
        assert (c.iana_timezone, c.utc_offset_hours) in {
            ("Asia/Jakarta", 7),
            ("Asia/Makassar", 8),
        }

def test_api_variable_and_window_constants():
    assert len(AIR_QUALITY_VARS) == 7
    assert len(WEATHER_VARS) == 7
    assert BRONZE_RETENTION_DAYS == 187
    assert ACTIVE_ANALYSIS_DAYS == 180
```

- [ ] **Step 4: Run test to verify it fails**

Run: `cd pipeline; uv run pytest tests/test_config.py -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'indo_air'`

- [ ] **Step 5: Implement `pipeline/src/indo_air/config.py`**

Define `CitySpec`, `CITIES`, `CITY_BY_ID`, Open-Meteo endpoint URLs, `AIR_QUALITY_VARS`, `WEATHER_VARS`, window constants, and `PHYSICAL_BOUNDS` matching Spec Sections 3, 5, 6.2, and 6.6 verbatim.

- [ ] **Step 6: Verify tests and ruff pass, then commit**

Run: `cd pipeline; uv run pytest tests/test_config.py -v; uv run ruff check src tests`
Expected: PASS (2 passed, 0 ruff errors)

```bash
git add .gitignore DESIGN.md docs/superpowers/ pipeline/pyproject.toml pipeline/uv.lock pipeline/src/ pipeline/tests/
git commit -m "chore: bootstrap repo, design spec, DESIGN.md, and 15-city config"
```

---

### Task 2: Resilient Open-Meteo Ingestion Client (`client.py` & `open_meteo.py`)

**Files:**
- Create: `pipeline/src/indo_air/ingest/__init__.py`
- Create: `pipeline/src/indo_air/ingest/client.py`
- Create: `pipeline/src/indo_air/ingest/open_meteo.py`
- Test: `pipeline/tests/test_open_meteo.py`

**Interfaces:**
- Consumes: `CitySpec`, `AIR_QUALITY_VARS`, `WEATHER_VARS`, endpoint URLs from `indo_air.config`
- Produces:
  - `OpenMeteoClient(timeout: float = 30.0, max_retries: int = 5, base_backoff: float = 1.0, min_delay_s: float = 0.15, transport: httpx.BaseTransport | None = None)` with `.get_json(url: str, params: dict[str, Any]) -> dict[str, Any]`
  - `latest_completed_utc_hour(now_utc: datetime | None = None) -> datetime`
  - `fetch_air_quality(client: OpenMeteoClient, city: CitySpec, start_date: date, end_date: date, *, now_utc: datetime | None = None) -> list[dict[str, Any]]`
  - `fetch_weather_era5(client: OpenMeteoClient, city: CitySpec, start_date: date, end_date: date, *, now_utc: datetime | None = None) -> list[dict[str, Any]]`
  - `fetch_weather_forecast(client: OpenMeteoClient, city: CitySpec, past_days: int = 10, *, now_utc: datetime | None = None) -> list[dict[str, Any]]`

- [ ] **Step 1: Write failing tests in `pipeline/tests/test_open_meteo.py` (including Review Focus #1)**

Cover:
1. `test_client_retries_on_429_and_503_then_succeeds` (mocked via `respx` returning 429, 503, then 200; sleep patched to no-op).
2. `test_client_fails_fast_on_400_without_retry` (asserts 1 call and raises `httpx.HTTPStatusError`).
3. `test_fetch_air_quality_trims_future_hours_and_preserves_nulls` (Review Focus #1: hourly payload contains a `None` `pm2_5` entry and hours after `latest_completed_utc_hour(now_utc)`; asserts future hours excluded, `None` stays `None` not `0.0`, `timezone=GMT` passed, `_source_api == "open_meteo_air_quality"`, `_ingested_at_utc` timezone-aware UTC).
4. `test_fetch_weather_era5_and_forecast_attach_source_metadata` (asserts `era5` sets `_source_api == "open_meteo_era5"`, `forecast` passes `past_days=10&forecast_days=1&timezone=GMT` and sets `_source_api == "open_meteo_forecast"`).

- [ ] **Step 2: Run test to verify it fails**

Run: `cd pipeline; uv run pytest tests/test_open_meteo.py -v`
Expected: FAIL with `ModuleNotFoundError`

- [ ] **Step 3: Implement `client.py` and `open_meteo.py`**

Implement `OpenMeteoClient` with bounded retry on HTTP 429/500/502/503/504 and `httpx.TransportError`, respecting `Retry-After` header when present or `base_backoff * (2 ** attempt) + uniform(0, 0.5)`, and non-retryable 4xx raising immediately. Implement `latest_completed_utc_hour()` returning `(now_utc.replace(minute=0, second=0, microsecond=0) - timedelta(hours=1))`, and row normalization converting ISO `"YYYY-MM-DDTHH:MM"` strings from Open-Meteo `timezone=GMT` into UTC `datetime` objects while preserving `None` readings cleanly.

- [ ] **Step 4: Run tests and ruff, then commit**

Run: `cd pipeline; uv run pytest tests/test_open_meteo.py -v; uv run ruff check src tests`
Expected: PASS (4 passed, 0 ruff errors)

```bash
git add pipeline/src/indo_air/ingest/ pipeline/tests/test_open_meteo.py
git commit -m "feat(ingest): add resilient Open-Meteo client and UTC hourly fetchers"
```

---

### Task 3: Idempotent Bronze Parquet Store & Retention Pruning (`bronze_store.py`)

**Files:**
- Create: `pipeline/src/indo_air/ingest/bronze_store.py`
- Test: `pipeline/tests/test_bronze_store.py`

**Interfaces:**
- Consumes: row dicts produced by `indo_air.ingest.open_meteo` (containing `city_id`, `timestamp_utc`, `_ingested_at_utc`, `_source_api`, and source columns)
- Produces:
  - `BRONZE_SCHEMAS: dict[str, pa.Schema]` for `"air_quality"`, `"weather_era5"`, `"weather_forecast"`
  - `upsert_bronze_records(bronze_root: Path, dataset: Literal["air_quality", "weather_era5", "weather_forecast"], records: Sequence[dict[str, Any]]) -> dict[str, int]` (returns `{partition_ym: total_rows}`)
  - `prune_bronze_retention(bronze_root: Path, dataset: str, cutoff_utc: datetime) -> int` (drops rows `< cutoff_utc`, deletes empty partition files, returns removed row count)
  - `has_bronze_data(bronze_root: Path) -> bool`

- [ ] **Step 1: Write failing tests in `pipeline/tests/test_bronze_store.py`**

Cover:
1. `test_upsert_creates_monthly_parquet_partitions_and_is_idempotent` (inserts records spanning two months, runs same upsert twice; asserts identical row count, zero duplicate `(city_id, timestamp_utc)`, deterministic sort order).
2. `test_upsert_replaces_older_ingested_row_for_same_key` (upserts updated `pm2_5` with newer `_ingested_at_utc` for existing `(city_id, timestamp_utc)`; asserts newer value wins and total row count unchanged).
3. `test_upsert_preserves_null_floats_in_arrow_schema` (inserts row with `pm2_5=None`; reads back via PyArrow and asserts `None`, not `0.0` or `NaN`).
4. `test_prune_bronze_retention_removes_expired_rows_and_empty_files` (rows older than `cutoff_utc` removed; partition with zero remaining rows unlinked).

- [ ] **Step 2: Run test to verify it fails**

Run: `cd pipeline; uv run pytest tests/test_bronze_store.py -v`
Expected: FAIL with `ModuleNotFoundError`

- [ ] **Step 3: Implement `bronze_store.py`**

Define explicit Arrow schemas (`pa.timestamp("us", tz="UTC")` for `timestamp_utc` and `_ingested_at_utc`, `pa.float64()` for measurements, `pa.string()` for ids/source). Group incoming records by `timestamp_utc.strftime("%Y-%m")`, read existing partition if present, deduplicate by `(city_id, timestamp_utc)` keeping max `_ingested_at_utc`, sort by `(city_id, timestamp_utc)`, write `zstd`-compressed Parquet to `YYYY-MM.tmp.parquet`, and `os.replace()` atomically.

- [ ] **Step 4: Run tests and ruff, then commit**

Run: `cd pipeline; uv run pytest tests/test_bronze_store.py -v; uv run ruff check src tests`
Expected: PASS (4 passed, 0 ruff errors)

```bash
git add pipeline/src/indo_air/ingest/bronze_store.py pipeline/tests/test_bronze_store.py
git commit -m "feat(ingest): implement idempotent monthly Bronze Parquet store with retention pruning"
```

---

### Task 4: dbt-duckdb Project, Seeds, Silver Layer & Gold Star Schema Core

**Files:**
- Create: `pipeline/dbt/dbt_project.yml`
- Create: `pipeline/dbt/profiles.yml`
- Create: `pipeline/dbt/seeds/dim_city.csv`
- Create: `pipeline/dbt/seeds/schema.yml`
- Create: `pipeline/dbt/models/silver/stg_air_quality.sql`
- Create: `pipeline/dbt/models/silver/stg_weather_stitched.sql`
- Create: `pipeline/dbt/models/silver/int_hourly_air_weather.sql`
- Create: `pipeline/dbt/models/silver/schema.yml`
- Create: `pipeline/dbt/models/gold/core/dim_city.sql`
- Create: `pipeline/dbt/models/gold/core/dim_date.sql`
- Create: `pipeline/dbt/models/gold/core/fact_hourly_air_weather.sql`
- Create: `pipeline/dbt/models/gold/core/schema.yml`
- Test: `pipeline/tests/test_dbt_silver_gold.py`

**Interfaces:**
- Consumes: Bronze Parquet directories configured via dbt env vars `INDO_AIR_BRONZE_DIR` and `INDO_AIR_DUCKDB_PATH`
- Produces:
  - DuckDB tables in schemas `silver` and `gold`: `dim_city`, `dim_date`, `fact_hourly_air_weather`
  - `fact_hourly_air_weather` columns: `hourly_obs_sk`, `city_id`, `timestamp_utc`, `local_timestamp`, `local_date`, `local_date_key`, `local_hour`, `day_period`, `weather_source`, `is_in_active_180d_window`, 7 pollutants, 7 weather fields, `pm25_rolling_24h`, `pm25_above_who_15_flag`, `is_pm25_missing`, `is_weather_missing`.

- [ ] **Step 1: Write failing integration test `pipeline/tests/test_dbt_silver_gold.py` (including Review Focus #2)**

Build a temporary fixture Bronze dataset (using `upsert_bronze_records` from Task 3) containing:
- Overlapping `weather_era5` and `weather_forecast` rows for the same `(city_id, timestamp_utc)` with distinct `temperature_2m` values -> assert `fact_hourly_air_weather` chooses `era5_archive` (priority 1) and keeps `forecast_recent` only where ERA5 is absent.
- Review Focus #2 (UTC-to-WITA rollover): insert `makassar` (`utc_offset_hours = +8`) and `jakarta` (`+7`) at `2026-06-30T17:00:00Z` -> assert Makassar maps to `local_date = 2026-07-01`, `local_hour = 1`, `day_period = "night_trapping"`, while Jakarta maps to `local_date = 2026-07-01`, `local_hour = 0`, `day_period = "night_trapping"`; and at `2026-06-30T16:30 -> 16:00Z`, Jakarta is `2026-06-30 23:00` while Makassar is `2026-07-01 00:00`.
- Raw `NULL` `pm2_5` row -> assert `pm2_5 IS NULL` and `is_pm25_missing = true` (never zero-filled).
- Runs `dbt seed` and `dbt build --select silver gold.core` via subprocess against temp DuckDB path and verifies exit code 0 + exact DuckDB assertions.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd pipeline; uv run pytest tests/test_dbt_silver_gold.py -v`
Expected: FAIL (missing `dbt_project.yml` / models)

- [ ] **Step 3: Create `dbt_project.yml`, `profiles.yml`, `seeds/dim_city.csv`, Silver models, and Gold Core models**

Key implementation pins:
- `profiles.yml` reads `{{ env_var('INDO_AIR_DUCKDB_PATH', '../data/warehouse.duckdb') }}` and sets `threads: 4`.
- `stg_air_quality` and `stg_weather_stitched` read `{{ env_var('INDO_AIR_BRONZE_DIR', '../data/bronze') }}/<dataset>/*.parquet` via `read_parquet(..., union_by_name=true)` (using a small DuckDB macro or handling missing `weather_forecast`/`weather_era5` gracefully when only one exists in minimal tests).
- `stg_air_quality` converts physically negative pollutants (`< 0`) to `NULL` with `had_negative_pollutant_flag`.
- `stg_weather_stitched` assigns `source_priority = 1` for `era5_archive`, `2` for `forecast_recent`, and deduplicates with `ROW_NUMBER() OVER (PARTITION BY city_id, timestamp_utc ORDER BY source_priority ASC, _ingested_at_utc DESC)`.
- `int_hourly_air_weather` computes `local_timestamp = (timestamp_utc AT TIME ZONE 'UTC') + to_hours(c.utc_offset_hours)` (or DuckDB `timestamp_utc::TIMESTAMP + c.utc_offset_hours * INTERVAL 1 HOUR` after explicit UTC normalization) so `local_date` and `local_hour` are independent of host OS timezone!
- `fact_hourly_air_weather` computes `pm25_rolling_24h = AVG(pm2_5) OVER (PARTITION BY city_id ORDER BY timestamp_utc ROWS BETWEEN 23 PRECEDING AND CURRENT ROW)` and marks `is_in_active_180d_window = local_date >= (max_local_date - INTERVAL 179 DAY)`.
- Add `schema.yml` tests (`unique`, `not_null`, `relationships`, `accepted_values`).

- [ ] **Step 4: Run integration test and ruff, then commit**

Run: `cd pipeline; uv run pytest tests/test_dbt_silver_gold.py -v; uv run ruff check src tests`
Expected: PASS

```bash
git add pipeline/dbt/ pipeline/tests/test_dbt_silver_gold.py
git commit -m "feat(dbt): build Medallion Silver stitching and Gold Star Schema core models"
```

---

### Task 5: Gold Analytical Marts & Singular Data Quality Gate Tests

**Files:**
- Create: `pipeline/dbt/models/gold/marts/mart_diurnal_profiles.sql`
- Create: `pipeline/dbt/models/gold/marts/mart_night_trapping.sql`
- Create: `pipeline/dbt/models/gold/marts/mart_rain_washout.sql`
- Create: `pipeline/dbt/models/gold/marts/mart_city_signatures.sql`
- Create: `pipeline/dbt/models/gold/marts/mart_safe_outdoor_windows.sql`
- Create: `pipeline/dbt/models/gold/marts/mart_daily_city_trends.sql`
- Create: `pipeline/dbt/models/gold/marts/mart_city_overview.sql`
- Create: `pipeline/dbt/models/gold/marts/schema.yml`
- Create: `pipeline/dbt/tests/assert_physical_bounds_air_weather.sql`
- Create: `pipeline/dbt/tests/assert_freshness_within_36h.sql`
- Create: `pipeline/dbt/tests/assert_city_completeness_and_rowcount.sql`
- Test: `pipeline/tests/test_dbt_marts_quality.py`

**Interfaces:**
- Consumes: `dim_city`, `dim_date`, `fact_hourly_air_weather` from Task 4
- Produces: 7 Gold mart tables (`mart_diurnal_profiles`, `mart_night_trapping`, `mart_rain_washout`, `mart_city_signatures`, `mart_safe_outdoor_windows`, `mart_daily_city_trends`, `mart_city_overview`) and 3 singular SQL quality gates.

- [ ] **Step 1: Write failing integration tests in `pipeline/tests/test_dbt_marts_quality.py`**

Create a deterministic multi-day synthetic Bronze fixture across all 15 cities (e.g., 14 days so every city passes completeness checks, with configurable `var('min_window_days', 14)` or clean 15-city synthetic series) verifying:
1. `test_night_trapping_and_gaps_and_islands_streak`: city A engineered with night PM2.5 = 40, day PM2.5 = 20, and a 5-day consecutive daily-mean > 15 streak followed by 1 clean day and 2 exceedance days -> asserts `night_to_day_ratio == pytest.approx(2.0, rel=1e-2)` and `longest_who_exceedance_streak_days == 5`.
2. `test_rain_washout_requires_3_dry_hours_and_computes_lag_drop`: inject a 2-hour rain storm after 3 dry hours (`baseline PM2.5 = 50`, `t+1 = 40`, `t+2 = 30`, `precipitation = 5.0` moderate) -> asserts `event_count == 1` (second consecutive rain hour NOT double-counted as a new onset!), `t+1 mean_pct_change == pytest.approx(-20.0, abs=0.5)`, `t+2 mean_pct_change == pytest.approx(-40.0, abs=0.5)`, and `is_low_sample is True`.
3. `test_city_signatures_and_safe_outdoor_windows`: asserts all 15 cities appear in `mart_city_signatures` with valid archetypes, and `mart_safe_outdoor_windows` selects the lowest-PM2.5 contiguous 3-hour window inside `05:00-21:00` local time.
4. `test_physical_bounds_quality_gate_fails_on_impossible_value`: inject `relative_humidity_2m = 140.0` into temp fixture and assert `dbt test --select assert_physical_bounds_air_weather` returns non-zero exit code!

- [ ] **Step 2: Run test to verify it fails**

Run: `cd pipeline; uv run pytest tests/test_dbt_marts_quality.py -v`
Expected: FAIL (missing mart models and singular tests)

- [ ] **Step 3: Implement the 7 analytical mart SQL models and 3 singular quality tests**

Key SQL design pins from Spec Sections 6.5 & 6.6:
- `mart_rain_washout`: uses `LAG(precipitation, 1..3)` and `LEAD(pm2_5, 1..6)` partitioned by `city_id` ordered by `timestamp_utc`, validating exact 1-hour spacing (`LEAD(timestamp_utc, k) = timestamp_utc + k * INTERVAL 1 HOUR`) so missing timestamp gaps never misalign lags; outputs both per-city rows and `city_id = 'all_cities'` national rollup across `light`, `moderate`, `heavy` and lags `1..6`.
- `mart_city_overview`: uses gaps-and-islands (`local_date - CAST(ROW_NUMBER() OVER (PARTITION BY city_id ORDER BY local_date) AS INT)`) on daily WHO exceedance days (`daily_pm25_mean > 15.0`) to compute `longest_who_exceedance_streak_days`; computes WoW (last 7d vs prior 7d) and MoM (last 30d vs prior 30d) deltas returning `NULL` cleanly when prior window has zero observations.
- `mart_city_signatures`: exposes `no2_rush_mean`, `no2_midday_mean`, `no2_rush_to_midday_ratio`, `so2_median`, `so2_p90`, `so2_night_to_day_ratio`, `so2_to_no2_ratio`, `pm25_to_pm10_ratio`, cohort z-scores, and transparent `signature_archetype`.
- `mart_safe_outdoor_windows`: computes hourly stats for `day_type IN ('all', 'weekday', 'weekend')` plus best/worst contiguous 3-hour window within `local_hour BETWEEN 5 AND 19` (representing `05:00-08:00` through `19:00-22:00`).
- Singular test `assert_freshness_within_36h.sql`: tagged `{{ config(tags=['live_freshness']) }}`, checks `MAX(timestamp_utc) < CURRENT_TIMESTAMP - INTERVAL 36 HOUR` per city.
- Singular test `assert_city_completeness_and_rowcount.sql`: asserts all 15 `dim_city` rows exist in `fact_hourly_air_weather` and each city has `>= 90%` hourly coverage across its active window span with no complete local day below 70% hourly row count.

- [ ] **Step 4: Run tests and ruff, then commit**

Run: `cd pipeline; uv run pytest tests/test_dbt_marts_quality.py -v; uv run ruff check src tests`
Expected: PASS (4 passed, 0 ruff errors)

```bash
git add pipeline/dbt/models/gold/marts/ pipeline/dbt/tests/ pipeline/tests/test_dbt_marts_quality.py
git commit -m "feat(dbt): add 6 Gold analytical marts and singular data quality gates"
```

---

### Task 6: Pydantic JSON Contracts, Evidence-Based Executive Brief, Publisher & CLI

**Files:**
- Create: `pipeline/src/indo_air/export/__init__.py`
- Create: `pipeline/src/indo_air/export/contracts.py`
- Create: `pipeline/src/indo_air/export/brief_builder.py`
- Create: `pipeline/src/indo_air/export/publisher.py`
- Create: `pipeline/src/indo_air/cli.py`
- Test: `pipeline/tests/test_export_cli.py`

**Interfaces:**
- Consumes: DuckDB Gold tables from Tasks 4-5; ingestion & Bronze store from Tasks 2-3
- Produces:
  - 8 deterministic JSON artifacts in `<output_dir>`:
    1. `overview.json` (`OverviewPayload`: `generated_at_utc`, `window_start_date`, `window_end_date`, `national_summary`, `cities`)
    2. `night_trapping.json` (`NightTrappingPayload`: `cities`, `diurnal_profiles`)
    3. `rain_washout.json` (`RainWashoutPayload`: `events`)
    4. `city_signatures.json` (`CitySignaturesPayload`: `cities`, `archetype_counts`)
    5. `safe_windows.json` (`SafeWindowsPayload`: `city_summaries`, `hourly_matrix`)
    6. `daily_trends.json` (`DailyTrendsPayload`: `series_by_city`)
    7. `executive_brief.json` (`ExecutiveBriefPayload`: `lead_headline`, `lead_summary`, `anchored_metrics`, `recommendations` [commuters, outdoor_workers, municipal_policy], `caveats`)
    8. `pipeline_status.json` (`PipelineStatusPayload`: `last_run_utc`, `git_sha`, `pipeline_mode`, `dbt_tests_passed`, `dbt_tests_total`, `fact_row_count`, `city_count`, `era5_coverage_pct`, `forecast_coverage_pct`, `overall_completeness_pct`, `city_completeness`)
  - CLI commands via `uv run indo-air`: `backfill`, `incremental`, `export`, `run` (end-to-end ingest -> dbt seed/build -> export + contract validation).

- [ ] **Step 1: Write failing tests in `pipeline/tests/test_export_cli.py` (including Review Focus #3)**

Cover:
1. `test_sanitize_non_finite_floats_and_strict_json_serialization` (Review Focus #3: passes `float("nan")` and `float("inf")` into exporter helper; asserts sanitized to `None`, validated by Pydantic, and serialized with `json.dumps(..., allow_nan=False)` cleanly).
2. `test_brief_builder_uses_real_mart_numbers_and_forbids_em_dashes` (builds Executive Brief from fixture marts; asserts top polluted city name & exact rounded PM2.5 match `overview`, zero `"—"` characters anywhere in `executive_brief.json`, zero empty buzzwords from antislop R-16).
3. `test_publish_gold_marts_produces_all_8_valid_json_files` (runs `export_all_marts()` against the DuckDB warehouse created by fixture dbt build; validates every emitted JSON file parses back cleanly into its Pydantic contract model).

- [ ] **Step 2: Run test to verify it fails**

Run: `cd pipeline; uv run pytest tests/test_export_cli.py -v`
Expected: FAIL with `ModuleNotFoundError`

- [ ] **Step 3: Implement `contracts.py`, `brief_builder.py`, `publisher.py`, and `cli.py`**

Key pins:
- All numeric fields in `contracts.py` use `allow_inf_nan=False` (Pydantic `ConfigDict(strict=False, allow_inf_nan=False)`) + pre-serialization sanitizer converting `NaN`/`Inf` -> `None`.
- `brief_builder.py` deterministically derives `lead_headline`, `lead_summary`, 3 `anchored_metrics` (each naming exact figure + real metric scope), and 3 concrete action tracks (`commuters`, `outdoor_workers`, `municipal_policy`) strictly referencing real mart values (e.g., worst city WHO exceedance %, strongest night-trapping delta, peak washout reduction under heavy/moderate rain, safest city window, industrial SO2 leader) — zero em dashes (`—`), zero buzzwords.
- `publisher.py` writes sorted-key UTF-8 JSON with `allow_nan=False` and reads `dbt/target/run_results.json` (when present) to populate exact `dbt_tests_passed` / `dbt_tests_total` in `pipeline_status.json`!
- `cli.py` wires `backfill`, `incremental` (auto-falling back to `backfill` when `not has_bronze_data()`), `export --export-dir <path> --git-sha <sha>`, and `run --mode [incremental|backfill] --export-dir <path> --git-sha <sha> [--skip-freshness-check]`. Every `export` and `run` validates all 8 written JSON files back through their Pydantic v2 contracts before exiting 0.

- [ ] **Step 4: Run full pipeline pytest suite and ruff, then commit**

Run: `cd pipeline; uv run pytest -v; uv run ruff check src tests; uv run ruff format --check src tests`
Expected: PASS (all pipeline unit + dbt integration tests green, 0 lint/format issues)

```bash
git add pipeline/src/indo_air/export/ pipeline/src/indo_air/cli.py pipeline/tests/test_export_cli.py
git commit -m "feat(export): add Pydantic JSON contracts, evidence-based brief builder, and CLI"
```

---

### Task 7: Live 187-Day Backfill Execution & Initial Verified Snapshot Generation

**Files:**
- Create: `web/public/data/overview.json`
- Create: `web/public/data/night_trapping.json`
- Create: `web/public/data/rain_washout.json`
- Create: `web/public/data/city_signatures.json`
- Create: `web/public/data/safe_windows.json`
- Create: `web/public/data/daily_trends.json`
- Create: `web/public/data/executive_brief.json`
- Create: `web/public/data/pipeline_status.json`

**Interfaces:**
- Consumes: `uv run indo-air run --mode backfill` from Task 6
- Produces: Live verified 180-day Gold JSON snapshot in `web/public/data/` built strictly from real Open-Meteo APIs (zero synthetic data).

- [ ] **Step 1: Execute live 187-day backfill + full `dbt build` (including `live_freshness`) + JSON export**

Run: `cd pipeline; uv run indo-air run --mode backfill --export-dir ../web/public/data`
Expected:
- All 15 cities fetched cleanly from Open-Meteo Air Quality, ERA5 Archive, and Weather Forecast APIs.
- `dbt seed` + `dbt build` exits 0 with 100% tests passing (including `assert_freshness_within_36h`, `assert_physical_bounds_air_weather`, `assert_city_completeness_and_rowcount`).
- All 8 JSON files written to `web/public/data/` and pass Pydantic contract verification.

- [ ] **Step 2: Verify live idempotency with a follow-up `incremental` run and inspect real findings**

Run: `cd pipeline; uv run indo-air run --mode incremental --export-dir ../web/public/data`
Expected:
- Second run succeeds with zero duplicate rows in `fact_hourly_air_weather` and `dbt build` 100% passing.
- Inspect `web/public/data/pipeline_status.json`, `web/public/data/overview.json`, and `web/public/data/executive_brief.json`: verify `city_count == 15`, `fact_row_count >= 60000`, `era5_coverage_pct > 90%`, zero `NaN`, zero em dashes, and confirm total JSON size is compact (< 1.5 MB).

- [ ] **Step 3: Commit initial verified JSON snapshot (confirming `pipeline/data/` stays gitignored)**

Run: `git status` -> confirm ONLY `web/public/data/*.json` appear as untracked (zero `.parquet` or `.duckdb` files!).

```bash
git add web/public/data/
git commit -m "data: add initial verified 180-day Gold JSON snapshot across 15 Indonesian cities"
```

---

### Task 8: Next.js Foundation, Design System Tokens, Theme Toggle & Resilient ISR Data Layer

**Files:**
- Create: `web/package.json`, `web/tsconfig.json`, `web/next.config.ts`, `web/postcss.config.mjs`, `web/vitest.config.ts`
- Create: `web/src/app/layout.tsx`, `web/src/app/globals.css`, `web/src/app/loading.tsx`, `web/src/app/error.tsx`
- Create: `web/src/lib/types.ts`, `web/src/lib/data.ts`, `web/src/lib/format.ts`
- Create: `web/src/components/ThemeToggle.tsx`, `web/src/components/Header.tsx`, `web/src/components/PipelineDrawer.tsx`
- Test: `web/src/lib/__tests__/data.test.ts`

**Interfaces:**
- Consumes: `web/public/data/*.json` schema from Task 6 & 7; `DESIGN.md` tokens from Task 1
- Produces:
  - `DashboardBundle` TypeScript interface (`overview`, `nightTrapping`, `rainWashout`, `citySignatures`, `safeWindows`, `dailyTrends`, `executiveBrief`, `pipelineStatus`, `servingMeta: { mode: "live_data_branch" | "bundled_snapshot"; baseUrl: string | null; fallbackReason: string | null }`)
  - `loadDashboardBundle(options?: { baseUrl?: string; fetcher?: typeof fetch; localDir?: string }) -> Promise<DashboardBundle>`
  - Shared editorial shell (`Header`, `PipelineDrawer`, `ThemeToggle`, `loading.tsx`, `error.tsx`).

- [ ] **Step 1: Scaffold Next.js App Router + TypeScript + Tailwind CSS + Vitest in `web/`**

Create `web/package.json` (Next.js 15, React 19, TypeScript 5, Tailwind CSS 4, Vitest, `jsdom`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/jest-dom`), run `npm install` inside `web/`, configure `next.config.ts` and `vitest.config.ts` (jsdom environment for component tests).

- [ ] **Step 2: Write failing tests in `web/src/lib/__tests__/data.test.ts` (including Review Focus #4)**

Cover:
1. `test_loads_live_data_branch_when_base_url_configured_and_valid`: mocked `fetcher` serves all 8 JSON endpoints with HTTP 200 -> returns `servingMeta.mode === "live_data_branch"`, `fallbackReason === null`.
2. `test_falls_back_to_bundled_snapshot_on_404_or_network_error` (Review Focus #4): mocked `fetcher` returns HTTP 503 or throws `TypeError("fetch failed")` -> returns valid `DashboardBundle` loaded from `web/public/data/` with `servingMeta.mode === "bundled_snapshot"` and non-empty `fallbackReason`.
3. `test_falls_back_on_malformed_remote_json` (Review Focus #4): mocked `fetcher` returns invalid/incomplete JSON `{}` -> falls back cleanly to bundled local snapshot without throwing.
4. `test_bundled_snapshot_has_zero_em_dashes_and_15_cities`: reads real `web/public/data/` via `loadDashboardBundle()` with no `baseUrl`, asserts 15 cities and zero `"—"` in `executiveBrief`.

- [ ] **Step 3: Run test to verify it fails**

Run: `cd web; npx vitest run src/lib/__tests__/data.test.ts`
Expected: FAIL (`Cannot find module '../data'`)

- [ ] **Step 4: Implement `types.ts`, `data.ts`, `format.ts`, `globals.css`, `layout.tsx`, `loading.tsx`, `error.tsx`, `ThemeToggle.tsx`, `Header.tsx`, and `PipelineDrawer.tsx`**

Key pins from `DESIGN.md` & `antislop`:
- `layout.tsx`: loads `Newsreader`, `IBM_Plex_Sans`, and `IBM_Plex_Mono` via `next/font/google`, sets `<html lang="en">`, unique `<title>`, skip-to-main-content link, and tiny inline pre-hydration theme script (reading `localStorage.getItem('iai-theme')` or `prefers-color-scheme`) so Dark/Light mode never flashes on load.
- `globals.css`: exact CSS custom properties from `DESIGN.md` for `:root` (Light) and `[data-theme="dark"]` (Dark), base-layer `cursor: pointer` on all enabled interactive controls and `cursor: not-allowed` on disabled controls (R-39), high-contrast `:focus-visible` ring (>= 3:1 in both modes, R-32), `@media (prefers-reduced-motion: reduce)` disabling transitions (R-39), double-rule editorial motif `.editorial-rule`, and zero em dashes anywhere.
- `Header.tsx`: typographic broadsheet masthead ("Indonesia Air Intelligence"), 5 real anchor links (`#ledger`, `#trapping`, `#washout`, `#signatures`, `#brief`) matching real page sections (R-24), Pipeline Freshness button (static non-pulsing status dot + real timestamp, opens `PipelineDrawer`), `ThemeToggle`, and on `< 768px` collapses nav into a labeled `Menu` button (`>= 44x44px`) opening an accessible mobile sheet closable by Escape with focus returned to trigger.
- `PipelineDrawer.tsx`: `role="dialog"`, `aria-modal="true"`, Escape closes & restores focus, displays live UTC/WIB run time, `servingMeta.mode` (and fallback reason if applicable), dbt tests passed/total, fact row count, ERA5 vs Forecast split, and per-city completeness bar.
- `loading.tsx` & `error.tsx`: state exact loading/error cause and recovery button ("Retry loading observatory data") per R-27.

- [ ] **Step 5: Run Vitest and TypeScript check, then commit**

Run: `cd web; npx vitest run; npx tsc --noEmit`
Expected: PASS (4 passed, 0 type errors)

```bash
git add web/
git commit -m "feat(web): add Next.js editorial shell, WCAG theme system, and ISR fallback loader"
```

---

### Task 9: Broadsheet Sections 1 & 2 — Lead Dispatch, Interactive 15-City Indonesia Map, City Ledger & Drilldown Timeline

**Files:**
- Create: `web/src/components/IndonesiaMap.tsx`
- Create: `web/src/components/LeadDispatch.tsx`
- Create: `web/src/components/CityTimelineChart.tsx`
- Create: `web/src/components/CityLedgerAndDrilldown.tsx`
- Test: `web/src/components/__tests__/sections12.test.tsx`

**Interfaces:**
- Consumes: `OverviewPayload`, `ExecutiveBriefPayload`, `DailyTrendsPayload` from Task 8 (`DashboardBundle`)
- Produces:
  - `LeadDispatch({ brief, overview, selectedCityId, onSelectCity })`
  - `CityLedgerAndDrilldown({ overview, dailyTrends, selectedCityId, onSelectCity })`

- [ ] **Step 1: Write failing component/behavior tests in `web/src/components/__tests__/sections12.test.tsx`**

Verify (using Vitest + React Testing Library against bundled snapshot fixtures):
1. `test_lead_dispatch_renders_real_brief_and_map_selects_city`: renders `LeadDispatch`, verifies real lead headline, corridor filter narrows visible city markers, clicking/activating a city marker calls `onSelectCity(cityId)`, and an empty filter combination renders a clear empty state with "Reset corridor filter".
2. `test_city_ledger_sorts_columns_and_switches_timeline_range`: renders `CityLedgerAndDrilldown`, clicks sort button for WHO Exceedance % and verifies row order changes, switches drilldown range `30D` / `90D` / `180D` and verifies timeline updates cleanly with zero NaN SVG coordinates.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web; npx vitest run src/components/__tests__/sections12.test.tsx`
Expected: FAIL (`Cannot find module`)

- [ ] **Step 3: Implement `IndonesiaMap.tsx`, `LeadDispatch.tsx`, `CityTimelineChart.tsx`, and `CityLedgerAndDrilldown.tsx`**

Key pins:
- `IndonesiaMap.tsx`: clean, simplified, geographically accurate SVG outlines of Sumatra, Java, Bali/Nusa Tenggara, Kalimantan, Sulawesi, Maluku, and Papua projected via linear equirectangular mapping (`lon 94.5..141.5`, `lat 6.5..-11.5`) so all 15 cities sit accurately on their islands! Each city marker is a native accessible button/interactive element (keyboard Tab + Enter/Space + click + tap) encoding WHO severity via both color AND ring/shape + accessible text readout strip (never color-only, never hover-only!).
- `LeadDispatch.tsx`: asymmetric 5/7 broadsheet grid on desktop, single column on phone, 2-state intermediate reflow on tablet; zero eyebrow pill badge above H1 (R-09); 3 grounded factual indicators pulled verbatim from `brief.anchored_metrics`.
- `CityLedgerAndDrilldown.tsx`: desktop sortable ledger table with deciding columns (`City`, `Corridor`, `180d Mean PM2.5`, `WHO Days >15`, `Night/Day Ratio`, `Best Safe Window`, `7d Delta`) + dedicated mobile card-list reflow below `768px` (zero horizontal page overflow!). Clicking any city highlights it and updates `CityTimelineChart.tsx` (`30D / 90D / 180D` toggleable daily PM2.5 line + 7-day rolling mean + daily rainfall bars + dashed WHO `15 µg/m³` threshold line, interactive tap/keyboard focus point inspector).

- [ ] **Step 4: Run Vitest and typecheck, then commit**

Run: `cd web; npx vitest run; npx tsc --noEmit`
Expected: PASS

```bash
git add web/src/components/
git commit -m "feat(web): build lead dispatch, 15-city Indonesia SVG map, sortable ledger, and drilldown timeline"
```

---

### Task 10: Broadsheet Sections 3, 4, 5, 6 — Four Analytical Investigations, Executive Brief & Main Page Wiring

**Files:**
- Create: `web/src/components/NightTrappingSection.tsx`
- Create: `web/src/components/RainWashoutSection.tsx`
- Create: `web/src/components/CitySignaturesSection.tsx`
- Create: `web/src/components/SafeWindowsAndBriefSection.tsx`
- Create: `web/src/components/DashboardClient.tsx`
- Modify: `web/src/app/page.tsx`
- Test: `web/src/components/__tests__/investigations.test.tsx`

**Interfaces:**
- Consumes: All 8 datasets in `DashboardBundle` + `Header`, `PipelineDrawer`, `LeadDispatch`, `CityLedgerAndDrilldown` from Tasks 8-9
- Produces: Complete live interactive dashboard at `/` (`web/src/app/page.tsx` Server Component with `export const revalidate = 3600;` rendering `<DashboardClient bundle={bundle} />`).

- [ ] **Step 1: Write failing tests in `web/src/components/__tests__/investigations.test.tsx` (including Review Focus #3)**

Cover:
1. `test_rain_washout_handles_empty_intensity_bucket_and_low_sample_badge` (Review Focus #3): passes a city with 0 heavy-rain events and another with `event_count = 3, is_low_sample = true`; asserts explicit empty-state message with one-click switch back to `All Cities` and visible low-sample notice (`n = 3 events, low sample`).
2. `test_night_trapping_toggles_city_vs_national_and_displays_correlations`: verifies 24h diurnal curve renders and toggles cleanly without NaN attributes.
3. `test_city_signatures_scatter_and_safe_windows_weekday_weekend_toggle`: verifies archetype counts match real fixture, clicking a scatter point selects that city, and toggling `Weekday` / `Weekend` updates the 24h heatstrip and recommended safe window labels.
4. `test_dashboard_client_has_no_dead_anchors_and_zero_em_dashes`: renders full `DashboardClient` with bundled snapshot, asserts every header `#anchor` resolves to an element ID in the DOM (R-24) and rendered text content contains zero `"—"` (R-02).

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web; npx vitest run src/components/__tests__/investigations.test.tsx`
Expected: FAIL (`Cannot find module`)

- [ ] **Step 3: Implement Sections 3-6, `DashboardClient.tsx`, and wire `web/src/app/page.tsx`**

Key pins (strict RHYTHM 3 composition variety + antislop rules):
- Every chart title states the exact question it answers (antislop-ui "Charts Without a Question"), e.g. `"Does PM2.5 build up overnight as wind drops?"`, `"How much does PM2.5 drop 1 to 6 hours after rain begins?"`, `"Which cities peak at commuter rush hour vs run elevated all day?"`, `"When are the cleanest 3 outdoor hours in each city?"`.
- `NightTrappingSection.tsx`: 4/8 asymmetric split — narrative + ranked trapping delta table + Pearson `r(PM2.5, Wind)` & `r(PM2.5, Humidity)` alongside a dual-metric 24h local-time SVG curve with subtle `22:00-06:00` nocturnal band and city-vs-national comparison toggle.
- `RainWashoutSection.tsx`: full-width horizontal event-study SVG bar/line chart (`t+1h` to `t+6h` % change from 3h dry baseline) with `Light` / `Moderate` / `Heavy` intensity buttons (`>= 44px` height on mobile) and city dropdown (`All 15 Cities` + each city), explicitly displaying `n` events and flagging `is_low_sample` or rendering an actionable empty state when `event_count == 0`.
- `CitySignaturesSection.tsx`: 7/5 split — interactive 2D SVG scatter plot (`NO2 Rush/Midday Ratio` vs `Median SO2 µg/m³`) with keyboard-focusable city points + archetype summary table exposing raw ratios.
- `SafeWindowsAndBriefSection.tsx`: `All Days` / `Weekday` / `Weekend` toggle + 15-city × 24h PM2.5 heatstrip matrix (wrapped in a contained scroll container with visible scroll cue on mobile so the page itself NEVER overflows horizontally!) + **Executive Brief** rendered strictly from `executive_brief.json` (3 policy/action columns on desktop, stacked on mobile) + Methodology & Provenance footer explaining CAMS 40km resolution, ERA5 5-day lag stitching, and Open-Meteo attribution.

- [ ] **Step 4: Run Vitest, lint, typecheck, and production build, then commit**

Run: `cd web; npx vitest run; npm run lint; npx tsc --noEmit; npm run build`
Expected: PASS (all tests, lint, typecheck, and `next build` succeed with 0 errors)

```bash
git add web/
git commit -m "feat(web): implement 4 analytical investigations, executive brief, and full dashboard"
```

---

### Task 11: GitHub Actions Workflows, Recruiter-Grade `README.md`, and Full Antislop + Verification Delivery Gate

**Files:**
- Create: `.github/workflows/ci.yml`
- Create: `.github/workflows/daily-elt.yml`
- Create: `README.md`

**Interfaces:**
- Consumes: Complete `pipeline/` and `web/` verified in Tasks 1-10 + real live figures from `web/public/data/*.json`
- Produces: Production CI & daily scheduled ELT workflows, recruiter-ready `README.md` with verified live data insights, and full evidence-backed Verification + Antislop Delivery Gate report.

- [ ] **Step 1: Author `.github/workflows/ci.yml` and `.github/workflows/daily-elt.yml`**

- `ci.yml` (on push/PR to `main`):
  - `pipeline` job: sets up Python 3.12 + `astral-sh/setup-uv`, runs `uv sync`, `uv run ruff check src tests`, `uv run ruff format --check src tests`, `uv run pytest -v`.
  - `web` job: sets up Node 24, runs `npm ci`, `npx vitest run`, `npm run lint`, `npx tsc --noEmit`, `npm run build`.
- `daily-elt.yml` (cron `0 22 * * *` + `workflow_dispatch` with `mode` input `incremental | backfill`, `permissions: contents: write`):
  1. Checks out `main`.
  2. Attempts shallow fetch of `origin data` into `pipeline/data/bronze/` (continues cleanly if `data` branch doesn't exist yet so first run auto-backfills 187 days).
  3. Runs `uv run indo-air run --mode "${{ inputs.mode || 'incremental' }}" --export-dir /tmp/indo-air-marts --git-sha "${{ github.sha }}"` (which executes ingest -> `dbt seed` -> full `dbt build` including `live_freshness` -> deterministic JSON export -> Pydantic contract verification on all 8 live JSON files).
  4. Runs `uv run pytest -v` as a secondary unit/contract guard.
  5. Only if Steps 3-4 exit 0: creates a clean single-commit orphan `data` branch containing `bronze/` and `marts/` (all 8 JSON files) and force-pushes `origin data`.

- [ ] **Step 2: Author `README.md` grounded strictly in real 180-day backfill findings**

Include:
1. Executive summary & live-ready value proposition (DE + DA focus, zero em dashes, zero buzzwords).
2. Mermaid architecture diagram (`Open-Meteo APIs -> Python Resilient Ingest -> Bronze Parquet -> DuckDB + dbt-duckdb Silver/Gold Star Schema -> Quality Gates -> Orphan data Branch -> Next.js ISR on Vercel`).
3. **3-Minute Local Reproduction** (exact copy-paste commands for `pipeline/` and `web/`, plus Vercel `DATA_BRANCH_BASE_URL` env var setup).
4. **Key Findings From Real 180-Day Data** (exact numbers read directly from `web/public/data/overview.json`, `night_trapping.json`, `rain_washout.json`, `city_signatures.json`, `safe_windows.json` — zero rounded guesses or invented figures!).
5. **Engineering Trade-offs & Data Quality Decisions** (ERA5 ~5-day lag hybrid stitching; WIB/WITA IANA local time; preserving raw `NULL`s vs silent imputation; 3-dry-hour rain onset isolation; orphan `data` branch vs polluting `main` git history; CAMS 40km spatial resolution caveats).

- [ ] **Step 3: Run Full Verification Gate (Pipeline + Web + Live Browser Click-Through & Antislop Delivery Gate)**

1. Pipeline gate: `cd pipeline; uv run ruff check src tests; uv run ruff format --check src tests; uv run pytest -v; uv run indo-air export --export-dir ../web/public/data` (or full `dbt build` check).
2. Web gate: `cd web; npx vitest run; npm run lint; npx tsc --noEmit; npm run build`.
3. Live visual & interactive verification (Review Focus #5 & Antislop R-35): start `npm run start` locally and dispatch the `browser` subagent to open `http://localhost:3000`, verify zero console errors, test every interactive control (corridor filter, map city buttons, sortable ledger columns, 30D/90D/180D timeline toggle, night-trapping city vs national toggle, rain washout intensity + city selector, scatter plot points, weekday/weekend safe window toggle, Pipeline Status drawer open + Escape close, Light/Dark theme toggle in both modes), verify mobile 375px + tablet 768px + desktop 1440px viewports have zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`), verify mobile `Menu` sheet opens/closes with Escape, and inspect screenshots visually against `DESIGN.md` & `antislop` Delivery Gate!
4. Run `antislop` Delivery Gate Blocks 1-4 + UI/Human/Layoutmobile/Copywriting checklists and fix any FAIL before committing.

- [ ] **Step 4: Final commit**

```bash
git add .github/ README.md
git commit -m "ci,docs: add CI/daily ELT workflows and evidence-backed recruiter README"
```
