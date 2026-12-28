"use client";

import { useMemo, useState } from "react";
import type { DailyTrendsPayload, OverviewPayload } from "@/lib/types";
import { formatNumber, formatSigned, getCorridorLabel, pm25SeverityBand } from "@/lib/format";
import { MESSAGES, type Locale } from "@/lib/i18n";
import { CityTimelineChart } from "./CityTimelineChart";

interface CityLedgerProps {
  overview: OverviewPayload;
  dailyTrends: DailyTrendsPayload;
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  locale?: Locale;
}

type SortKey =
  | "pm25_mean_180d"
  | "who_daily_exceedance_pct"
  | "night_to_day_ratio"
  | "pm25_wow_delta_pct"
  | "longest_who_exceedance_streak_days";

export function CityLedgerAndDrilldown({
  overview,
  dailyTrends,
  selectedCityId,
  onSelectCity,
  locale = "en",
}: CityLedgerProps) {
  const [sortKey, setSortKey] = useState<SortKey>("pm25_mean_180d");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");
  const t = MESSAGES[locale].ledger;
  const archLabels = MESSAGES[locale].archetypes;
  const dayUnit = locale === "id" ? "h" : "d";

  const sortedCities = useMemo(() => {
    return [...overview.cities].sort((a, b) => {
      const av = a[sortKey] ?? -Infinity;
      const bv = b[sortKey] ?? -Infinity;
      return sortDir === "desc" ? Number(bv) - Number(av) : Number(av) - Number(bv);
    });
  }, [overview.cities, sortKey, sortDir]);

  const selectedCity =
    overview.cities.find((c) => c.city_id === selectedCityId) ?? sortedCities[0];
  const selectedSeries = dailyTrends.series_by_city[selectedCity.city_id] ?? [];

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  return (
    <section
      id="ledger"
      className="mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl font-semibold sm:text-3xl">{t.title}</h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:hidden">
          <label
            htmlFor="mobile-ledger-sort"
            className="text-xs font-medium text-[var(--ink-secondary)]"
          >
            {t.sortBy}
          </label>
          <select
            id="mobile-ledger-sort"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="control-outline min-h-[44px] rounded-sm bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)]"
          >
            <option value="pm25_mean_180d">{t.sortOptPm180}</option>
            <option value="who_daily_exceedance_pct">{t.sortOptWho}</option>
            <option value="longest_who_exceedance_streak_days">{t.sortOptStreak}</option>
            <option value="night_to_day_ratio">{t.sortOptNightDay}</option>
            <option value="pm25_wow_delta_pct">{t.sortOptDelta7d}</option>
          </select>
          <button
            type="button"
            aria-label={t.sortDirectionAria}
            aria-pressed={sortDir === "asc"}
            onClick={() => setSortDir((prev) => (prev === "desc" ? "asc" : "desc"))}
            className="control-outline font-telemetry min-h-[44px] min-w-[44px] rounded-sm px-3 py-2 text-xs font-medium text-[var(--ink-primary)]"
          >
            {sortDir === "desc" ? t.sortHigh : t.sortLow}
          </button>
        </div>
      </div>

      {/* Desktop & Tablet Editorial Ledger Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-y-2 border-[var(--ink-primary)] text-xs text-[var(--ink-secondary)]">
              <th className="py-2.5 pr-4 font-semibold">{t.colCity}</th>
              <th
                className="px-3 py-2.5 text-right font-semibold"
                aria-sort={
                  sortKey === "pm25_mean_180d"
                    ? sortDir === "desc"
                      ? "descending"
                      : "ascending"
                    : "none"
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort("pm25_mean_180d")}
                  className="inline-flex min-h-[36px] items-center gap-1 font-semibold hover:text-[var(--ink-primary)]"
                >
                  {t.colPm180} {sortKey === "pm25_mean_180d" ? (sortDir === "desc" ? "↓" : "↑") : ""}
                </button>
              </th>
              <th
                className="px-3 py-2.5 text-right font-semibold"
                aria-sort={
                  sortKey === "who_daily_exceedance_pct"
                    ? sortDir === "desc"
                      ? "descending"
                      : "ascending"
                    : "none"
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort("who_daily_exceedance_pct")}
                  className="inline-flex min-h-[36px] items-center gap-1 font-semibold hover:text-[var(--ink-primary)]"
                >
                  {t.colWhoDays}{" "}
                  {sortKey === "who_daily_exceedance_pct" ? (sortDir === "desc" ? "↓" : "↑") : ""}
                </button>
              </th>
              <th
                className="px-3 py-2.5 text-right font-semibold"
                aria-sort={
                  sortKey === "longest_who_exceedance_streak_days"
                    ? sortDir === "desc"
                      ? "descending"
                      : "ascending"
                    : "none"
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort("longest_who_exceedance_streak_days")}
                  className="inline-flex min-h-[36px] items-center gap-1 font-semibold hover:text-[var(--ink-primary)]"
                >
                  {t.colMaxStreak}{" "}
                  {sortKey === "longest_who_exceedance_streak_days"
                    ? sortDir === "desc"
                      ? "↓"
                      : "↑"
                    : ""}
                </button>
              </th>
              <th
                className="px-3 py-2.5 text-right font-semibold"
                aria-sort={
                  sortKey === "night_to_day_ratio"
                    ? sortDir === "desc"
                      ? "descending"
                      : "ascending"
                    : "none"
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort("night_to_day_ratio")}
                  className="inline-flex min-h-[36px] items-center gap-1 font-semibold hover:text-[var(--ink-primary)]"
                >
                  {t.colNightDay}{" "}
                  {sortKey === "night_to_day_ratio" ? (sortDir === "desc" ? "↓" : "↑") : ""}
                </button>
              </th>
              <th className="px-3 py-2.5 font-semibold">{t.colSafeWindow}</th>
              <th
                className="py-2.5 pl-3 text-right font-semibold"
                aria-sort={
                  sortKey === "pm25_wow_delta_pct"
                    ? sortDir === "desc"
                      ? "descending"
                      : "ascending"
                    : "none"
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort("pm25_wow_delta_pct")}
                  className="inline-flex min-h-[36px] items-center gap-1 font-semibold hover:text-[var(--ink-primary)]"
                >
                  {t.colDelta7d}{" "}
                  {sortKey === "pm25_wow_delta_pct" ? (sortDir === "desc" ? "↓" : "↑") : ""}
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {sortedCities.map((city) => {
              const isSelected = city.city_id === selectedCity.city_id;
              const band = pm25SeverityBand(city.pm25_mean_180d, locale);
              return (
                <tr
                  key={city.city_id}
                  className={isSelected ? "bg-[var(--bg-surface)]" : "hover:bg-[var(--bg-surface)]/60"}
                >
                  <td className="py-2.5 pr-4">
                    <button
                      type="button"
                      onClick={() => onSelectCity(city.city_id)}
                      className="flex min-h-[36px] w-full flex-col justify-center text-left"
                    >
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {city.city_name}
                        {isSelected ? ` ${t.selectedTag}` : ""}
                      </span>
                      <span className="text-xs text-[var(--ink-secondary)]">
                        {getCorridorLabel(city.corridor_type, locale)},{" "}
                        {archLabels[city.signature_archetype] ?? city.signature_archetype}
                      </span>
                    </button>
                  </td>
                  <td className="font-telemetry px-3 py-2.5 text-right">
                    <span className="font-semibold" style={{ color: band.token }}>
                      {formatNumber(city.pm25_mean_180d, 1)}
                    </span>
                    <span className="block text-[11px] text-[var(--ink-secondary)]">
                      {band.label}
                    </span>
                  </td>
                  <td className="font-telemetry px-3 py-2.5 text-right">
                    {formatNumber(city.who_daily_exceedance_pct, 0)}%
                  </td>
                  <td className="font-telemetry px-3 py-2.5 text-right">
                    {city.longest_who_exceedance_streak_days}
                    {dayUnit}
                  </td>
                  <td className="font-telemetry px-3 py-2.5 text-right">
                    {city.night_to_day_ratio !== null
                      ? `${formatNumber(city.night_to_day_ratio, 2)}x`
                      : "N/A"}
                  </td>
                  <td className="font-telemetry px-3 py-2.5 text-xs">
                    {city.best_outdoor_window_label ?? "N/A"}
                  </td>
                  <td className="font-telemetry py-2.5 pl-3 text-right">
                    {formatSigned(city.pm25_wow_delta_pct, 1, "%")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Reflow: Card List replacing wide table (zero horizontal overflow) */}
      <div className="space-y-2.5 md:hidden">
        {sortedCities.map((city) => {
          const isSelected = city.city_id === selectedCity.city_id;
          const band = pm25SeverityBand(city.pm25_mean_180d, locale);
          return (
            <button
              key={city.city_id}
              type="button"
              onClick={() => onSelectCity(city.city_id)}
              aria-pressed={isSelected}
              className={`block w-full rounded-sm p-3.5 text-left ${
                isSelected
                  ? "border-2 border-[var(--accent)] bg-[var(--bg-surface)]"
                  : "surface-panel"
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-editorial text-lg font-semibold">{city.city_name}</span>
                  <span className="block text-xs text-[var(--ink-secondary)]">
                    {getCorridorLabel(city.corridor_type, locale)}
                  </span>
                </div>
                <div className="text-right">
                  <span
                    className="font-telemetry text-lg font-semibold"
                    style={{ color: band.token }}
                  >
                    {formatNumber(city.pm25_mean_180d, 1)} ug/m3
                  </span>
                  <span className="block text-[11px] text-[var(--ink-secondary)]">
                    {band.label}
                  </span>
                </div>
              </div>
              <div className="font-telemetry mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-[var(--border-subtle)] pt-2 text-xs text-[var(--ink-secondary)]">
                <span>
                  {t.cardWho}: {formatNumber(city.who_daily_exceedance_pct, 0)}%
                </span>
                <span>
                  {t.cardStreak}: {city.longest_who_exceedance_streak_days}
                  {dayUnit}
                </span>
                <span>
                  {t.cardNight}:{" "}
                  {city.night_to_day_ratio !== null
                    ? `${formatNumber(city.night_to_day_ratio, 2)}x`
                    : "N/A"}
                </span>
                <span>
                  {t.cardDelta7d}: {formatSigned(city.pm25_wow_delta_pct, 1, "%")}
                </span>
                <span className="col-span-2">
                  {t.cardSafe}: {city.best_outdoor_window_label ?? "N/A"}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        <CityTimelineChart city={selectedCity} series={selectedSeries} locale={locale} />
      </div>
    </section>
  );
}
