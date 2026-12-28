"use client";

import type { CitySignaturesPayload, SignatureArchetype } from "@/lib/types";
import { formatNumber } from "@/lib/format";
import { MESSAGES, type Locale } from "@/lib/i18n";

interface CitySignaturesSectionProps {
  citySignatures: CitySignaturesPayload;
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  locale?: Locale;
}

const ARCHETYPE_COLORS: Record<SignatureArchetype, string> = {
  "Industrial-Persistent": "var(--data-severe)",
  "Transport-Dominated": "var(--data-elevated)",
  "Mixed Urban-Industrial": "var(--data-rain)",
  "Coastal Clean Baseline": "var(--data-clean)",
};

const W = 660;
const H = 350;
const PL = 56;
const PR = 72;
const PT = 24;
const PB = 44;

export function CitySignaturesSection({
  citySignatures,
  selectedCityId,
  onSelectCity,
  locale = "en",
}: CitySignaturesSectionProps) {
  const t = MESSAGES[locale].signatures;
  const archLabels = MESSAGES[locale].archetypes;
  const cities = citySignatures.cities;
  const xVals = cities
    .map((c) => c.no2_rush_to_midday_ratio)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const yVals = cities
    .map((c) => c.so2_median)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  const xMin = Math.max(0.5, Math.floor((Math.min(...xVals, 1.0) - 0.1) * 10) / 10);
  const xMax = Math.ceil((Math.max(...xVals, 2.0) + 0.15) * 10) / 10;
  const yMax = Math.ceil((Math.max(...yVals, 10) + 4) / 5) * 5;

  const plotW = W - PL - PR;
  const plotH = H - PT - PB;
  const xFor = (v: number) => PL + ((v - xMin) / Math.max(0.1, xMax - xMin)) * plotW;
  const yFor = (v: number) => PT + (1 - v / Math.max(1, yMax)) * plotH;

  return (
    <section
      id="signatures"
      className="mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="editorial-rule mb-6" />
      <div className="mb-6 max-w-3xl">
        <h2 className="font-editorial text-2xl font-semibold sm:text-3xl">{t.title}</h2>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">{t.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="plot-panel rounded-sm p-4 sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border-subtle)] pb-3 text-xs">
            {(Object.keys(ARCHETYPE_COLORS) as SignatureArchetype[]).map((arch) => (
              <span
                key={arch}
                className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]"
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: ARCHETYPE_COLORS[arch] }}
                />
                {archLabels[arch]} ({citySignatures.archetype_counts[arch] ?? 0})
              </span>
            ))}
          </div>

          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={t.title}
            className="mt-3 h-auto w-full"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const yVal = Math.round(yMax * frac);
              const y = yFor(yVal);
              const xVal = Number((xMin + (xMax - xMin) * frac).toFixed(1));
              const x = xFor(xVal);
              return (
                <g key={frac}>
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
                    fill="var(--ink-secondary)"
                    fontSize="11"
                    className="font-telemetry"
                  >
                    {yVal}
                  </text>
                  <line
                    x1={x}
                    y1={PT}
                    x2={x}
                    y2={H - PB}
                    stroke="var(--border-subtle)"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={H - PB + 16}
                    textAnchor="middle"
                    fill="var(--ink-secondary)"
                    fontSize="11"
                    className="font-telemetry"
                  >
                    {xVal.toFixed(1)}x
                  </text>
                </g>
              );
            })}

            <text
              x={PL + plotW / 2}
              y={H - 6}
              textAnchor="middle"
              fill="var(--ink-secondary)"
              fontSize="11"
            >
              {t.xAxisLabel}
            </text>
            <text
              x="14"
              y={PT + plotH / 2}
              textAnchor="middle"
              fill="var(--ink-secondary)"
              fontSize="11"
              transform={`rotate(-90 14 ${PT + plotH / 2})`}
            >
              {t.yAxisLabel}
            </text>

            {(() => {
              const placed: Array<{ x: number; y: number }> = [];
              return cities.map((c) => {
                if (c.no2_rush_to_midday_ratio === null || c.so2_median === null) return null;
                const cx = xFor(c.no2_rush_to_midday_ratio);
                const cy = yFor(c.so2_median);
                const color = ARCHETYPE_COLORS[c.signature_archetype];
                const isSelected = c.city_id === selectedCityId;
                const alignEnd = cx > W - 135;
                let labelY = cy + 3;
                for (const prev of placed) {
                  if (Math.abs(prev.x - cx) < 62 && Math.abs(prev.y - labelY) < 13) {
                    labelY = labelY < cy + 12 ? prev.y + 13 : prev.y - 13;
                  }
                }
                placed.push({ x: cx, y: labelY });

                return (
                  <g key={c.city_id}>
                    {isSelected && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r="11"
                        fill="none"
                        stroke="var(--ink-primary)"
                        strokeWidth="2"
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r="6.5"
                      fill={color}
                      stroke="var(--bg-plot)"
                      strokeWidth="1.5"
                      className="cursor-pointer"
                      onClick={() => onSelectCity(c.city_id)}
                    >
                      <title>
                        {`${c.city_name} (${archLabels[c.signature_archetype]}): NO2 ${formatNumber(c.no2_rush_to_midday_ratio, 2)}x, SO2 ${formatNumber(c.so2_median, 1)} ug/m3`}
                      </title>
                    </circle>
                    <text
                      x={alignEnd ? cx - 9 : cx + 9}
                      y={labelY}
                      textAnchor={alignEnd ? "end" : "start"}
                      fill="var(--ink-primary)"
                      fontSize="10.5"
                      fontWeight={isSelected ? "700" : "500"}
                    >
                      {c.city_name}
                    </text>
                  </g>
                );
              });
            })()}
          </svg>
        </div>

        <div className="lg:col-span-5">
          <div className="surface-panel rounded-sm p-4">
            <h3 className="font-editorial text-lg font-semibold">{t.breakdownTitle}</h3>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">{t.breakdownSubtitle}</p>

            <div className="mt-3 max-h-[380px] divide-y divide-[var(--border-subtle)] overflow-y-auto border-t border-[var(--border-subtle)]">
              {cities.map((c) => {
                const active = c.city_id === selectedCityId;
                const archLabel = archLabels[c.signature_archetype];
                const btnAria = t.inspectSuffix
                  ? `${t.inspectPrefix} ${c.city_name} ${t.inspectSuffix}, ${archLabel}`
                  : `${t.inspectPrefix} ${c.city_name}, ${archLabel}`;
                return (
                  <button
                    key={c.city_id}
                    type="button"
                    aria-label={btnAria}
                    aria-pressed={active}
                    onClick={() => onSelectCity(c.city_id)}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 px-2 py-2 text-left text-xs ${
                      active
                        ? "bg-[var(--bg-canvas)] font-semibold"
                        : "hover:bg-[var(--bg-canvas)]/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="block text-[var(--ink-primary)]">{c.city_name}</span>
                      <span
                        className="block text-[11px] font-medium"
                        style={{ color: ARCHETYPE_COLORS[c.signature_archetype] }}
                      >
                        {archLabel}
                      </span>
                    </div>
                    <div className="font-telemetry shrink-0 text-right text-[11px] text-[var(--ink-secondary)]">
                      <span className="block text-[var(--ink-primary)]">
                        NO2 {formatNumber(c.no2_rush_to_midday_ratio, 2)}x | SO2{" "}
                        {formatNumber(c.so2_median, 1)}
                      </span>
                      <span>PM2.5/10: {formatNumber(c.pm25_to_pm10_ratio, 2)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
