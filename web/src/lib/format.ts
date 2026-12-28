import type { CorridorType } from "./types";
import { MESSAGES, type Locale } from "./i18n";

export const CORRIDOR_LABELS: Record<CorridorType, string> = MESSAGES.en.corridors;

export function getCorridorLabel(corridor: CorridorType, locale: Locale = "en"): string {
  return MESSAGES[locale].corridors[corridor];
}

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

export function formatShortDate(isoDate: string, locale: Locale = "en"): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) {
    return isoDate;
  }
  const months =
    locale === "id"
      ? ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
      : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return locale === "id"
    ? `${day} ${months[monthIdx] ?? parts[1]}`
    : `${months[monthIdx] ?? parts[1]} ${day}`;
}

export function pm25SeverityBand(
  pm25: number | null,
  locale: Locale = "en",
): {
  label: string;
  token: string;
  tier: "clean" | "elevated" | "severe";
} {
  const labels = MESSAGES[locale].severity;
  if (pm25 === null || pm25 <= 15) {
    return { label: labels.clean, token: "var(--data-clean)", tier: "clean" };
  }
  if (pm25 <= 35) {
    return { label: labels.elevated, token: "var(--data-elevated)", tier: "elevated" };
  }
  return { label: labels.severe, token: "var(--data-severe)", tier: "severe" };
}
