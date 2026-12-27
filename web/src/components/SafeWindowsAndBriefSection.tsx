"use client";

import { useMemo, useState } from "react";
import type { DayType, ExecutiveBriefPayload, SafeWindowsPayload } from "@/lib/types";
import { formatNumber } from "@/lib/format";

interface SafeWindowsAndBriefProps {
  safeWindows: SafeWindowsPayload;
  executiveBrief: ExecutiveBriefPayload;
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
}

function heatColor(pm25: number | null): string {
  if (pm25 === null) return "var(--bg-surface)";
  if (pm25 <= 15) return "var(--heat-0)";
  if (pm25 <= 25) return "var(--heat-1)";
  if (pm25 <= 40) return "var(--heat-2)";
  if (pm25 <= 60) return "var(--heat-3)";
  return "var(--heat-4)";
}

function heatInk(pm25: number | null): string {
  if (pm25 !== null && pm25 > 60) return "#ffffff";
  return "var(--ink-primary)";
}

export function SafeWindowsAndBriefSection({
  safeWindows,
  executiveBrief,
  selectedCityId,
  onSelectCity,
}: SafeWindowsAndBriefProps) {
  const [dayType, setDayType] = useState<DayType>("all");
  const [inspectedTarget, setInspectedTarget] = useState<{
    cityId: string;
    hour: number;
  } | null>(null);

  const summaries = useMemo(() => {
    return safeWindows.city_summaries
      .filter((s) => s.day_type === dayType)
      .sort((a, b) => (b.best_window_pm25_mean ?? 0) - (a.best_window_pm25_mean ?? 0));
  }, [safeWindows.city_summaries, dayType]);

  const cellsByCity = useMemo(() => {
    const map = new Map<string, SafeWindowsPayload["hourly_matrix"]>();
    for (const cell of safeWindows.hourly_matrix) {
      if (cell.day_type !== dayType) continue;
      const list = map.get(cell.city_id) ?? [];
      list.push(cell);
      map.set(cell.city_id, list);
    }
    return map;
  }, [safeWindows.hourly_matrix, dayType]);

  const inspectedCell = useMemo(() => {
    if (!inspectedTarget) return null;
    const match = (cellsByCity.get(inspectedTarget.cityId) ?? []).find(
      (c) => c.local_hour === inspectedTarget.hour,
    );
    if (!match) return null;
    return {
      cityName: match.city_name,
      hour: match.local_hour,
      pm25: match.pm25_mean,
      withinWho: match.pct_hours_within_who_15,
      temp: match.temp_mean_c,
      precipProb: match.precip_prob_pct,
    };
  }, [cellsByCity, inspectedTarget]);

  return (
    <section
      id="brief"
      className="mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-editorial text-2xl font-semibold sm:text-3xl">
            When are the cleanest 3 outdoor hours in each city?
          </h2>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            24-hour local-time PM2.5 heatstrip across all 15 cities (ug/m3). Bold outlined bands
            highlight each city&apos;s cleanest 3-hour daytime window (05:00 to 22:00 local).
          </p>
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Day type filter">
          {(
            [
              { id: "all", label: "All Days" },
              { id: "weekday", label: "Weekday" },
              { id: "weekend", label: "Weekend" },
            ] as const
          ).map((opt) => {
            const active = dayType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDayType(opt.id)}
                className={`min-h-[44px] rounded-sm px-3 py-1.5 text-xs font-medium ${
                  active ? "btn-accent" : "control-outline text-[var(--ink-primary)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="plot-panel rounded-sm p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
          <span>Scroll horizontally inside the matrix on small screens; tap any hour to inspect.</span>
          <div className="flex flex-wrap items-center gap-2 font-telemetry">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-xs" style={{ backgroundColor: "var(--heat-0)" }} />
              &lt;=15
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-xs" style={{ backgroundColor: "var(--heat-1)" }} />
              15-25
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-xs" style={{ backgroundColor: "var(--heat-2)" }} />
              25-40
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-xs" style={{ backgroundColor: "var(--heat-3)" }} />
              40-60
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-xs" style={{ backgroundColor: "var(--heat-4)" }} />
              &gt;60
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <table className="w-full min-w-[760px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] text-[var(--ink-secondary)]">
                <th className="py-1.5 pr-3 text-left font-semibold">City</th>
                <th className="px-2 py-1.5 text-left font-semibold">Best 3h Window</th>
                {Array.from({ length: 24 }, (_, hr) => (
                  <th key={hr} className="font-telemetry px-0.5 py-1.5 text-center font-normal">
                    {String(hr).padStart(2, "0")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {summaries.map((sum) => {
                const cells = (cellsByCity.get(sum.city_id) ?? []).sort(
                  (a, b) => a.local_hour - b.local_hour,
                );
                const isSelected = sum.city_id === selectedCityId;
                return (
                  <tr
                    key={sum.city_id}
                    className={isSelected ? "bg-[var(--bg-surface)]" : undefined}
                  >
                    <td className="py-1.5 pr-3">
                      <button
                        type="button"
                        onClick={() => onSelectCity(sum.city_id)}
                        className="font-medium text-[var(--ink-primary)] hover:underline"
                      >
                        {sum.city_name}
                      </button>
                    </td>
                    <td className="font-telemetry px-2 py-1.5 text-[11px] whitespace-nowrap">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {sum.best_outdoor_window_label ?? "N/A"}
                      </span>{" "}
                      <span className="text-[var(--ink-secondary)]">
                        ({formatNumber(sum.best_window_pm25_mean, 0)})
                      </span>
                    </td>
                    {cells.map((cell) => {
                      const inBest =
                        sum.best_start_hour !== null &&
                        cell.local_hour >= sum.best_start_hour &&
                        cell.local_hour < sum.best_start_hour + 3;
                      return (
                        <td key={cell.local_hour} className="p-0.5 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setInspectedTarget({
                                cityId: cell.city_id,
                                hour: cell.local_hour,
                              })
                            }
                            aria-label={`${cell.city_name} ${String(cell.local_hour).padStart(2, "0")}:00 local: ${formatNumber(cell.pm25_mean, 1)} ug/m3`}
                            className="font-telemetry block h-7 w-full min-w-[24px] rounded-xs text-[10px]"
                            style={{
                              backgroundColor: heatColor(cell.pm25_mean),
                              color: heatInk(cell.pm25_mean),
                              outline: inBest ? "2px solid var(--ink-primary)" : undefined,
                              outlineOffset: inBest ? "-1px" : undefined,
                            }}
                          >
                            {cell.pm25_mean !== null ? Math.round(cell.pm25_mean) : "."}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {inspectedCell && (
          <div className="surface-panel mt-3 flex flex-wrap items-center justify-between gap-3 rounded-sm px-3.5 py-2.5 text-xs">
            <span className="font-semibold">
              {inspectedCell.cityName} at {String(inspectedCell.hour).padStart(2, "0")}:00 local
            </span>
            <span className="font-telemetry">
              Mean PM2.5: {formatNumber(inspectedCell.pm25, 1)} ug/m3
            </span>
            <span className="font-telemetry">
              Hours within WHO (&lt;=15): {formatNumber(inspectedCell.withinWho, 0)}%
            </span>
            <span className="font-telemetry text-[var(--ink-secondary)]">
              Temp: {formatNumber(inspectedCell.temp, 1)} C, Rain prob:{" "}
              {formatNumber(inspectedCell.precipProb, 0)}%
            </span>
          </div>
        )}
      </div>

      {/* Executive Brief */}
      <div className="mt-12">
        <div className="editorial-rule mb-6" />
        <div className="max-w-3xl">
          <h2 className="font-editorial text-2xl font-semibold sm:text-3xl">
            Executive Brief: Operational &amp; Policy Actions
          </h2>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Every recommendation below is computed automatically from the published Gold marts (
            {executiveBrief.window_start_date} to {executiveBrief.window_end_date}) with zero
            hardcoded figures.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {executiveBrief.recommendations.map((rec) => (
            <article
              key={rec.audience}
              className="surface-panel flex flex-col justify-between rounded-sm p-5"
            >
              <div>
                <p className="font-telemetry text-xs font-semibold text-[var(--accent)]">
                  {rec.audience}
                </p>
                <h3 className="font-editorial mt-2 text-xl leading-snug font-semibold">
                  {rec.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-primary)]">
                  {rec.action}
                </p>
              </div>
              <p className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--ink-secondary)]">
                Measured evidence: {rec.evidence}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* Methodology & Data Caveats Footer */}
      <footer className="mt-12 border-t-2 border-[var(--ink-primary)] pt-6 text-xs text-[var(--ink-secondary)]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h3 className="font-editorial text-base font-semibold text-[var(--ink-primary)]">
              Methodology &amp; Data Caveats
            </h3>
            <ul className="mt-2.5 space-y-2">
              {executiveBrief.caveats.map((caveat) => (
                <li key={caveat} className="leading-relaxed">
                  {caveat}
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <p className="font-editorial text-base font-semibold text-[var(--ink-primary)]">
              Indonesia Air Intelligence
            </p>
            <p className="mt-1 leading-relaxed">
              Built with Python (uv + httpx), DuckDB, dbt-duckdb, GitHub Actions, and Next.js. Open
              atmospheric and meteorological data provided by Open-Meteo (CAMS &amp; ECMWF ERA5).
            </p>
          </div>
        </div>
      </footer>
    </section>
  );
}
