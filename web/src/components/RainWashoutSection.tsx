"use client";

import { useMemo, useState } from "react";
import type { RainIntensity, RainWashoutPayload } from "@/lib/types";
import { formatNumber, formatSigned } from "@/lib/format";

interface RainWashoutSectionProps {
  rainWashout: RainWashoutPayload;
  cities: Array<{ city_id: string; city_name: string }>;
  selectedCityId: string;
}

const INTENSITY_OPTIONS: Array<{ value: RainIntensity; label: string; range: string }> = [
  { value: "light", label: "Light", range: "0.5-2.5 mm/h" },
  { value: "moderate", label: "Moderate", range: "2.5-7.5 mm/h" },
  { value: "heavy", label: "Heavy", range: ">=7.5 mm/h" },
];

const W = 860;
const H = 260;
const PL = 54;
const PR = 24;
const PT = 24;
const PB = 38;

export function RainWashoutSection({
  rainWashout,
  cities,
  selectedCityId,
}: RainWashoutSectionProps) {
  const [intensity, setIntensity] = useState<RainIntensity>("heavy");
  const [cityScope, setCityScope] = useState<string>("all_cities");

  const points = useMemo(() => {
    return rainWashout.events
      .filter((e) => e.city_id === cityScope && e.intensity_tier === intensity)
      .sort((a, b) => a.lag_hour - b.lag_hour);
  }, [rainWashout.events, cityScope, intensity]);

  const maxAbs = useMemo(() => {
    if (points.length === 0) return 20;
    const rawMax = Math.max(
      10,
      ...points.map((p) => Math.max(Math.abs(p.median_pct_change), Math.abs(p.mean_pct_change))),
    );
    return Math.ceil(rawMax / 5) * 5;
  }, [points]);

  const plotW = W - PL - PR;
  const plotH = H - PT - PB;
  const yFor = (pct: number) => PT + ((maxAbs - pct) / (2 * maxAbs)) * plotH;
  const zeroY = yFor(0);

  const cityName =
    cityScope === "all_cities"
      ? "All 15 Cities (National Rollup)"
      : (cities.find((c) => c.city_id === cityScope)?.city_name ?? cityScope);

  const minSampleCount =
    points.length > 0 ? Math.min(...points.map((p) => p.event_count)) : 0;
  const maxSampleCount =
    points.length > 0 ? Math.max(...points.map((p) => p.event_count)) : 0;
  const sampleLabel =
    minSampleCount === maxSampleCount
      ? `n = ${minSampleCount}`
      : `n = ${minSampleCount} to ${maxSampleCount}`;
  const isLowSample = points.some((p) => p.is_low_sample);

  return (
    <section
      id="washout"
      className="mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-editorial text-2xl font-semibold sm:text-3xl">
            How much does PM2.5 drop 1 to 6 hours after rain begins?
          </h2>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Event study isolating dry-preceded rain onsets (&gt;=0.5 mm/h after 3 consecutive dry
            hours &lt;0.2 mm/h). Negative percentages mark washout below the 3-hour pre-rain
            baseline.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="rain-city-select"
              className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Rain washout city scope
            </label>
            <select
              id="rain-city-select"
              value={cityScope}
              onChange={(e) => setCityScope(e.target.value)}
              className="control-outline min-h-[44px] rounded-sm bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)]"
            >
              <option value="all_cities">All 15 Cities (National Rollup)</option>
              {cities.map((c) => (
                <option key={c.city_id} value={c.city_id}>
                  {c.city_name}
                  {c.city_id === selectedCityId ? " (focused)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Rainfall intensity tier">
            {INTENSITY_OPTIONS.map((opt) => {
              const active = intensity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setIntensity(opt.value)}
                  className={`min-h-[44px] rounded-sm px-3 py-1.5 text-xs font-medium ${
                    active ? "btn-accent" : "control-outline text-[var(--ink-primary)]"
                  }`}
                >
                  {opt.label}
                  <span className="ml-1 hidden opacity-80 sm:inline">({opt.range})</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="plot-panel rounded-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 text-xs">
          <span className="font-semibold text-[var(--ink-primary)]">
            {cityName}, {intensity} rain onset
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-telemetry text-[var(--ink-secondary)]">
              Qualifying events: {sampleLabel}
            </span>
            {points.length > 0 && isLowSample && (
              <span
                className="font-telemetry rounded-sm border px-2 py-0.5 font-medium"
                style={{
                  borderColor: "var(--data-elevated)",
                  color: "var(--data-elevated)",
                }}
              >
                min n = {minSampleCount} events, low sample (&lt;5)
              </span>
            )}
          </div>
        </div>

        {points.length === 0 ? (
          <div className="surface-panel mt-4 rounded-sm p-6 text-sm">
            <p className="font-semibold text-[var(--ink-primary)]">
              No qualifying {intensity} rain onset events recorded for {cityName}.
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Events require at least 3 consecutive dry hours (&lt;0.2 mm/h) prior to rainfall so
              pre-rain PM2.5 baselines are uncontaminated.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {cityScope !== "all_cities" && (
                <button
                  type="button"
                  onClick={() => setCityScope("all_cities")}
                  className="btn-accent min-h-[44px] rounded-sm px-4 py-2 text-xs font-medium"
                >
                  View All 15 Cities Rollup
                </button>
              )}
              {intensity !== "light" && (
                <button
                  type="button"
                  onClick={() => setIntensity("light")}
                  className="control-outline min-h-[44px] rounded-sm px-4 py-2 text-xs font-medium text-[var(--ink-primary)]"
                >
                  Switch to Light rain
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`Post-rain PM2.5 percentage change from t+1h to t+6h for ${cityName} under ${intensity} rain`}
              className="mt-3 h-auto w-full"
            >
              {[-maxAbs, -maxAbs / 2, 0, maxAbs / 2, maxAbs].map((tick) => {
                const y = yFor(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={PL}
                      y1={y}
                      x2={W - PR}
                      y2={y}
                      stroke={tick === 0 ? "var(--ink-primary)" : "var(--border-subtle)"}
                      strokeWidth={tick === 0 ? "1.5" : "1"}
                    />
                    <text
                      x={PL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="var(--ink-secondary)"
                      fontSize="11"
                      className="font-telemetry"
                    >
                      {tick > 0 ? `+${tick}%` : `${tick}%`}
                    </text>
                  </g>
                );
              })}

              {points.map((pt, idx) => {
                const colW = plotW / 6;
                const cx = PL + colW * idx + colW / 2;
                const barW = Math.min(64, colW * 0.45);
                const val = pt.median_pct_change;
                const barTop = val < 0 ? zeroY : yFor(val);
                const barH = Math.max(2, Math.abs(yFor(val) - zeroY));
                const fill = val <= 0 ? "var(--data-rain)" : "var(--data-severe)";
                const labelY = val < 0 ? barTop + barH + 15 : barTop - 7;

                return (
                  <g key={pt.lag_hour}>
                    <rect
                      x={cx - barW / 2}
                      y={barTop}
                      width={barW}
                      height={barH}
                      fill={fill}
                      rx="2"
                    >
                      <title>
                        {`t+${pt.lag_hour}h: median ${formatSigned(pt.median_pct_change, 1, "%")}, mean ${formatSigned(pt.mean_pct_change, 1, "%")} (n=${pt.event_count})`}
                      </title>
                    </rect>
                    <text
                      x={cx}
                      y={labelY}
                      textAnchor="middle"
                      fill="var(--ink-primary)"
                      fontSize="12"
                      fontWeight="600"
                      className="font-telemetry"
                    >
                      {formatSigned(val, 1, "%")}
                    </text>
                    <text
                      x={cx}
                      y={H - 12}
                      textAnchor="middle"
                      fill="var(--ink-secondary)"
                      fontSize="12"
                      className="font-telemetry"
                    >
                      t+{pt.lag_hour}h
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
              {points.map((pt) => (
                <div key={pt.lag_hour} className="surface-panel rounded-sm p-2.5">
                  <p className="font-telemetry font-semibold">t+{pt.lag_hour}h</p>
                  <p className="font-telemetry mt-0.5 text-[var(--ink-primary)]">
                    Med: {formatSigned(pt.median_pct_change, 1, "%")}
                  </p>
                  <p className="font-telemetry text-[11px] text-[var(--ink-secondary)]">
                    {formatNumber(pt.baseline_pm25_mean, 1)} to {formatNumber(pt.post_pm25_mean, 1)}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
