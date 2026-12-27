import fs from "node:fs/promises";
import path from "node:path";
import type {
  CitySignaturesPayload,
  DailyTrendsPayload,
  DashboardBundle,
  ExecutiveBriefPayload,
  NightTrappingPayload,
  OverviewPayload,
  PipelineStatusPayload,
  RainWashoutPayload,
  SafeWindowsPayload,
} from "./types";

const REQUIRED_FILES = [
  "overview.json",
  "night_trapping.json",
  "rain_washout.json",
  "city_signatures.json",
  "safe_windows.json",
  "daily_trends.json",
  "executive_brief.json",
  "pipeline_status.json",
] as const;

type ArtifactName = (typeof REQUIRED_FILES)[number];

interface LoadOptions {
  baseUrl?: string | null;
  fetcher?: typeof fetch;
  localDir?: string;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validateBundleParts(parts: Record<ArtifactName, unknown>): boolean {
  const overview = parts["overview.json"];
  const nt = parts["night_trapping.json"];
  const rw = parts["rain_washout.json"];
  const sig = parts["city_signatures.json"];
  const sw = parts["safe_windows.json"];
  const dt = parts["daily_trends.json"];
  const brief = parts["executive_brief.json"];
  const status = parts["pipeline_status.json"];

  if (
    !isObject(overview) ||
    !Array.isArray(overview.cities) ||
    overview.cities.length === 0 ||
    !isObject(overview.national_summary) ||
    !isObject(nt) ||
    !Array.isArray(nt.cities) ||
    !Array.isArray(nt.diurnal_profiles) ||
    !isObject(rw) ||
    !Array.isArray(rw.events) ||
    !isObject(sig) ||
    !Array.isArray(sig.cities) ||
    !isObject(sw) ||
    !Array.isArray(sw.city_summaries) ||
    !Array.isArray(sw.hourly_matrix) ||
    !isObject(dt) ||
    !isObject(dt.series_by_city) ||
    !isObject(brief) ||
    typeof brief.lead_headline !== "string" ||
    !Array.isArray(brief.recommendations) ||
    !isObject(status) ||
    typeof status.last_run_utc !== "string" ||
    !Array.isArray(status.city_completeness)
  ) {
    return false;
  }

  const citiesValid = overview.cities.every(
    (c) =>
      isObject(c) &&
      typeof c.city_id === "string" &&
      typeof c.city_name === "string" &&
      isFiniteNumber(c.pm25_mean_180d) &&
      isFiniteNumber(c.latitude) &&
      isFiniteNumber(c.longitude),
  );
  const ntValid = nt.cities.every(
    (c) =>
      isObject(c) &&
      typeof c.city_id === "string" &&
      isFiniteNumber(c.night_pm25_mean) &&
      isFiniteNumber(c.daytime_pm25_mean),
  );
  const sigValid = sig.cities.every(
    (c) =>
      isObject(c) &&
      typeof c.city_id === "string" &&
      typeof c.signature_archetype === "string" &&
      isFiniteNumber(c.pm25_mean_180d),
  );
  const statusValid =
    isFiniteNumber(status.dbt_tests_passed) &&
    isFiniteNumber(status.dbt_tests_total) &&
    isFiniteNumber(status.active_fact_row_count);

  return citiesValid && ntValid && sigValid && statusValid;
}

async function readLocalBundle(localDir: string): Promise<Record<ArtifactName, unknown>> {
  const entries = await Promise.all(
    REQUIRED_FILES.map(async (filename) => {
      const content = await fs.readFile(path.join(localDir, filename), "utf-8");
      return [filename, JSON.parse(content)] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<ArtifactName, unknown>;
}

async function fetchRemoteBundle(
  baseUrl: string,
  fetcher: typeof fetch,
): Promise<Record<ArtifactName, unknown>> {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const entries = await Promise.all(
    REQUIRED_FILES.map(async (filename) => {
      const response = await fetcher(`${cleanBase}/${filename}`, {
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 3600 },
      } as RequestInit);
      if (!response.ok) {
        throw new Error(`Remote ${filename} returned HTTP ${response.status}`);
      }
      const parsed = (await response.json()) as unknown;
      return [filename, parsed] as const;
    }),
  );
  const parts = Object.fromEntries(entries) as Record<ArtifactName, unknown>;
  if (!validateBundleParts(parts)) {
    throw new Error("Remote data branch returned incomplete or malformed JSON schema");
  }
  return parts;
}

function assembleBundle(
  parts: Record<ArtifactName, unknown>,
  servingMeta: DashboardBundle["servingMeta"],
): DashboardBundle {
  return {
    overview: parts["overview.json"] as OverviewPayload,
    nightTrapping: parts["night_trapping.json"] as NightTrappingPayload,
    rainWashout: parts["rain_washout.json"] as RainWashoutPayload,
    citySignatures: parts["city_signatures.json"] as CitySignaturesPayload,
    safeWindows: parts["safe_windows.json"] as SafeWindowsPayload,
    dailyTrends: parts["daily_trends.json"] as DailyTrendsPayload,
    executiveBrief: parts["executive_brief.json"] as ExecutiveBriefPayload,
    pipelineStatus: parts["pipeline_status.json"] as PipelineStatusPayload,
    servingMeta,
  };
}

export async function loadDashboardBundle(options: LoadOptions = {}): Promise<DashboardBundle> {
  const baseUrl =
    options.baseUrl !== undefined ? options.baseUrl : (process.env.DATA_BRANCH_BASE_URL ?? null);
  const localDir = options.localDir ?? path.join(process.cwd(), "public", "data");
  const fetcher = options.fetcher ?? fetch;

  if (baseUrl && baseUrl.trim().length > 0) {
    try {
      const remoteParts = await fetchRemoteBundle(baseUrl.trim(), fetcher);
      return assembleBundle(remoteParts, {
        mode: "live_data_branch",
        baseUrl: baseUrl.trim(),
        fallbackReason: null,
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Unknown remote fetch error";
      const localParts = await readLocalBundle(localDir);
      return assembleBundle(localParts, {
        mode: "bundled_snapshot",
        baseUrl: baseUrl.trim(),
        fallbackReason: reason,
      });
    }
  }

  const localParts = await readLocalBundle(localDir);
  return assembleBundle(localParts, {
    mode: "bundled_snapshot",
    baseUrl: null,
    fallbackReason: null,
  });
}
