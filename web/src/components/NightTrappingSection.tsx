"use client";

import { useMemo, useState } from "react";
import type { NightTrappingPayload } from "@/lib/types";
import { formatNumber, formatSigned } from "@/lib/format";

interface NightTrappingSectionProps {
  nightTrapping: NightTrappingPayload;
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
}

const W = 760;
const H = 270;
const PL = 48;
const PR = 48;
const PT = 20;
const PB = 36;

export function NightTrappingSection({
  nightTrapping,
  selectedCityId,
  onSelectCity,
}: NightTrappingSectionProps) {
  const [scope, setScope] = useState<"city" | "national">("city");
  const [focusedHour, setFocusedHour] = useState<number | null>(null);

  const selectedSummary =
    nightTrapping.cities.find((c) => c.city_id === selectedCityId) ?? nightTrapping.cities[0];

  const activeProfileId = scope === "national" ? "all_cities" : selectedSummary.city_id;
  const profile = useMemo(
    () =>
      nightTrapping.diurnal_profiles
        .filter((p) => p.city_id === activeProfileId)
        .sort((a, b) => a.local_hour - b.local_hour),
    [nightTrapping.diurnal_profiles, activeProfileId],
  );

  const scales = useMemo(() => {
    const pmVals = profile
      .map((p) => p.pm25_mean)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const windVals = profile
      .map((p) => p.wind_speed_mean)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const maxPm = Math.ceil(Math.max(25, ...pmVals) / 10) * 10;
    const maxWind = Math.ceil(Math.max(10, ...windVals) / 5) * 5;
    return { maxPm, maxWind };
  }, [profile]);

  const plotW = W - PL - PR;
  const plotH = H - PT - PB;
  const xFor = (hour: number) => PL + (hour / 23) * plotW;
  const yPm = (val: number) => PT + (1 - val / scales.maxPm) * plotH;
  const yWind = (val: number) => PT + (1 - val / scales.maxWind) * plotH;

  const pmPath = profile
    .filter((p) => p.pm25_mean !== null)
    .map((p, idx) => `${idx === 0 ? "M" : "L"}${xFor(p.local_hour).toFixed(1)},${yPm(p.pm25_mean!).toFixed(1)}`)
    .join(" ");

  const windPath = profile
    .filter((p) => p.wind_speed_mean !== null)
    .map(
      (p, idx) =>
        `${idx === 0 ? "M" : "L"}${xFor(p.local_hour).toFixed(1)},${yWind(p.wind_speed_mean!).toFixed(1)}`,
    )
    .join(" ");

  const activeHourPoint =
    focusedHour !== null ? profile.find((p) => p.local_hour === focusedHour) : profile[0];

  const positiveCount = nightTrapping.cities.filter((c) => c.night_minus_day_ugm3 > 0).length;

  return (
    <section
      id="trapping"
      className="mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="editorial-rule mb-6" />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="font-editorial text-2xl font-semibold sm:text-3xl">
            Does PM2.5 build up overnight as wind speeds fall?
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            In {positiveCount} of {nightTrapping.cities.length} tracked cities, average PM2.5
            between 22:00 and 06:00 local time exceeds daytime levels as calm nocturnal winds and
            rising humidity trap urban emissions near the ground.
          </p>

          <div className="surface-panel mt-5 rounded-sm p-3.5 text-xs">
            <p className="font-semibold text-[var(--ink-primary)]">
              {selectedSummary.city_name} nocturnal mechanics
            </p>
            <dl className="mt-2.5 grid grid-cols-2 gap-y-2">
              <div>
                <dt className="text-[var(--ink-secondary)]">Night vs Daytime</dt>
                <dd className="font-telemetry font-semibold text-[var(--ink-primary)]">
                  {formatNumber(selectedSummary.night_pm25_mean, 1)} vs{" "}
                  {formatNumber(selectedSummary.daytime_pm25_mean, 1)} ug/m3
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-secondary)]">Overnight delta</dt>
                <dd
                  className="font-telemetry font-semibold"
                  style={{
                    color:
                      selectedSummary.night_minus_day_ugm3 > 0
                        ? "var(--data-severe)"
                        : "var(--data-clean)",
                  }}
                >
                  {formatSigned(selectedSummary.night_minus_day_ugm3, 1, " ug/m3")}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-secondary)]">Pearson r (PM2.5, Wind)</dt>
                <dd className="font-telemetry font-medium">
                  {formatSigned(selectedSummary.corr_pm25_wind, 2)}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-secondary)]">Pearson r (PM2.5, Humidity)</dt>
                <dd className="font-telemetry font-medium">
                  {formatSigned(selectedSummary.corr_pm25_humidity, 2)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-5">
            <h3 className="text-xs font-semibold text-[var(--ink-secondary)]">
              Strongest overnight trapping deltas
            </h3>
            <ul className="mt-2 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {nightTrapping.cities.slice(0, 6).map((c) => {
                const active = c.city_id === selectedSummary.city_id;
                return (
                  <li key={c.city_id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCity(c.city_id);
                        setScope("city");
                      }}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2 px-2 text-left text-xs ${
                        active ? "bg-[var(--bg-surface)] font-semibold" : "hover:bg-[var(--bg-surface)]/50"
                      }`}
                    >
                      <span>{c.city_name}</span>
                      <span className="font-telemetry">
                        {formatSigned(c.night_minus_day_ugm3, 1, " ug/m3")} (
                        {formatNumber(c.night_to_day_ratio, 2)}x)
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="plot-panel rounded-sm p-4 sm:p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h3 className="font-editorial text-lg font-semibold">
                24-hour local-time PM2.5 vs wind speed (
                {scope === "national" ? "All 15 Cities" : selectedSummary.city_name})
              </h3>
              <p className="text-xs text-[var(--ink-secondary)]">
                Shaded bands mark 22:00-06:00 nocturnal trapping hours. Terracotta line: PM2.5
                (ug/m3). Blue dashed line: wind speed (km/h).
              </p>
            </div>

            <div className="flex items-center gap-1.5" role="group" aria-label="Diurnal profile scope">
              <button
                type="button"
                aria-pressed={scope === "city"}
                onClick={() => setScope("city")}
                className={`min-h-[44px] rounded-sm px-3 py-1.5 text-xs font-medium ${
                  scope === "city" ? "btn-accent" : "control-outline text-[var(--ink-primary)]"
                }`}
              >
                {selectedSummary.city_name}
              </button>
              <button
                type="button"
                aria-pressed={scope === "national"}
                onClick={() => setScope("national")}
                className={`min-h-[44px] rounded-sm px-3 py-1.5 text-xs font-medium ${
                  scope === "national" ? "btn-accent" : "control-outline text-[var(--ink-primary)]"
                }`}
              >
                National 15-city average
              </button>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`24-hour diurnal PM2.5 and wind speed curve for ${
              scope === "national" ? "national average" : selectedSummary.city_name
            }`}
            className="mt-3 h-auto w-full"
          >
            {/* Shaded nocturnal trapping bands: 00-06 and 22-23 */}
            <rect
              x={xFor(0)}
              y={PT}
              width={xFor(6) - xFor(0)}
              height={plotH}
              fill="var(--bg-surface)"
              opacity="0.85"
            />
            <rect
              x={xFor(22)}
              y={PT}
              width={xFor(23) - xFor(22)}
              height={plotH}
              fill="var(--bg-surface)"
              opacity="0.85"
            />

            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const pmVal = Math.round(scales.maxPm * f);
              const windVal = Math.round(scales.maxWind * f);
              const y = yPm(pmVal);
              return (
                <g key={f}>
                  <line
                    x1={PL}
                    y1={y}
                    x2={W - PR}
                    y2={y}
                    stroke="var(--border-subtle)"
                    strokeWidth="1"
                  />
                  <text
                    x={PL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="var(--accent)"
                    fontSize="11"
                    className="font-telemetry"
                  >
                    {pmVal}
                  </text>
                  <text
                    x={W - PR + 8}
                    y={y + 4}
                    textAnchor="start"
                    fill="var(--data-rain)"
                    fontSize="11"
                    className="font-telemetry"
                  >
                    {windVal}
                  </text>
                </g>
              );
            })}

            {windPath && (
              <path
                d={windPath}
                fill="none"
                stroke="var(--data-rain)"
                strokeDasharray="5 3"
                strokeWidth="2"
              />
            )}
            {pmPath && (
              <path d={pmPath} fill="none" stroke="var(--accent)" strokeWidth="2.8" />
            )}

            {profile.map((pt) => {
              const x = xFor(pt.local_hour);
              const sliceW = plotW / 23;
              const isActive = activeHourPoint?.local_hour === pt.local_hour;
              return (
                <g key={pt.local_hour}>
                  {isActive && pt.pm25_mean !== null && (
                    <circle
                      cx={x}
                      cy={yPm(pt.pm25_mean)}
                      r="5"
                      fill="var(--accent)"
                      stroke="var(--bg-plot)"
                      strokeWidth="1.5"
                    />
                  )}
                  <rect
                    x={x - sliceW / 2}
                    y={PT}
                    width={sliceW}
                    height={plotH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setFocusedHour(pt.local_hour)}
                    onClick={() => setFocusedHour(pt.local_hour)}
                  />
                </g>
              );
            })}

            {[0, 3, 6, 9, 12, 15, 18, 21, 23].map((hr) => (
              <text
                key={hr}
                x={xFor(hr)}
                y={H - 12}
                textAnchor="middle"
                fill="var(--ink-secondary)"
                fontSize="11"
                className="font-telemetry"
              >
                {String(hr).padStart(2, "0")}:00
              </text>
            ))}
          </svg>

          {activeHourPoint && (
            <div className="surface-panel mt-3 flex flex-wrap items-center justify-between gap-3 rounded-sm px-3.5 py-2.5 text-xs">
              <span className="font-telemetry font-semibold">
                {String(activeHourPoint.local_hour).padStart(2, "0")}:00 local time
              </span>
              <span className="font-telemetry font-medium" style={{ color: "var(--accent)" }}>
                PM2.5: {formatNumber(activeHourPoint.pm25_mean, 1)} ug/m3
              </span>
              <span className="font-telemetry" style={{ color: "var(--data-rain)" }}>
                Wind: {formatNumber(activeHourPoint.wind_speed_mean, 1)} km/h
              </span>
              <span className="font-telemetry text-[var(--ink-secondary)]">
                Humidity: {formatNumber(activeHourPoint.humidity_mean, 0)}%
              </span>
              <span className="font-telemetry text-[var(--ink-secondary)]">
                NO2: {formatNumber(activeHourPoint.no2_mean, 1)} ug/m3
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
