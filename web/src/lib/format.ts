import type { CorridorType } from "./types";

export const CORRIDOR_LABELS: Record<CorridorType, string> = {
  megacity_metro: "Megacity Metro",
  industrial_corridor: "Industrial Corridor",
  regional_urban: "Regional Urban",
  coastal_baseline: "Coastal Baseline",
};

export function formatNumber(val: number | null | undefined, digits = 1): string {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return "N/A";
  }
  return val.toFixed(digits);
}

export function formatSigned(val: number | null | undefined, digits = 1, suffix = ""): string {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return "N/A";
  }
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toFixed(digits)}${suffix}`;
}

export function formatUtcToWib(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return isoUtc;
  }
  const wibMs = date.getTime() + 7 * 60 * 60 * 1000;
  const wib = new Date(wibMs);
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const d = String(wib.getUTCDate()).padStart(2, "0");
  const hh = String(wib.getUTCHours()).padStart(2, "0");
  const mm = String(wib.getUTCMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm} WIB`;
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) {
    return isoDate;
  }
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return `${months[monthIdx] ?? parts[1]} ${day}`;
}

export function pm25SeverityBand(pm25: number | null): {
  label: string;
  token: string;
  tier: "clean" | "elevated" | "severe";
} {
  if (pm25 === null || pm25 <= 15) {
    return { label: "Within WHO", token: "var(--data-clean)", tier: "clean" };
  }
  if (pm25 <= 35) {
    return { label: "Above WHO", token: "var(--data-elevated)", tier: "elevated" };
  }
  return { label: "Severe", token: "var(--data-severe)", tier: "severe" };
}
