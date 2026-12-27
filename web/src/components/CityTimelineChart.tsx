"use client";

import { useMemo, useState } from "react";
import type { CityOverviewItem, DailyTrendPoint } from "@/lib/types";
import { formatNumber, formatShortDate, pm25SeverityBand } from "@/lib/format";

interface CityTimelineChartProps {
  city: CityOverviewItem;
  series: DailyTrendPoint[];
}

type RangeDays = 30 | 90 | 180;

const CHART_W = 820;
const CHART_H = 260;
const PAD_L = 48;
const PAD_R = 44;
const PAD_T = 20;
const PAD_B = 34;

export function CityTimelineChart({ city, series }: CityTimelineChartProps) {
  const [rangeDays, setRangeDays] = useState<RangeDays>(90);
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);

  const sliced = useMemo(() => {
    if (series.length <= rangeDays) return series;
    return series.slice(series.length - rangeDays);
  }, [series, rangeDays]);

  const metrics = useMemo(() => {
    const pmVals = sliced
      .flatMap((d) => [d.pm25_mean, d.pm25_rolling_7d])
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const maxPm = Math.max(25, ...pmVals, 15);
    const yMax = Math.ceil(maxPm / 10) * 10;

    const rainVals = sliced.map((d) => d.precipitation_sum ?? 0);
    const maxRain = Math.max(10, ...rainVals);
    return { yMax, maxRain };
  }, [sliced]);

  const plotW = CHART_W - PAD_L - PAD_R;
  const plotH = CHART_H - PAD_T - PAD_B;

  const xFor = (idx: number): number => {
    if (sliced.length <= 1) return PAD_L;
    return PAD_L + (idx / (sliced.length - 1)) * plotW;
  };
  const yPm = (val: number): number => PAD_T + (1 - val / metrics.yMax) * plotH;
  const yRainH = (mm: number): number => (mm / metrics.maxRain) * (plotH * 0.42);

  const buildPath = (getter: (d: DailyTrendPoint) => number | null): string => {
    const parts: string[] = [];
    let drawing = false;
    sliced.forEach((d, idx) => {
      const v = getter(d);
      if (v === null || !Number.isFinite(v)) {
        drawing = false;
        return;
      }
      const cmd = drawing ? "L" : "M";
      parts.push(`${cmd}${xFor(idx).toFixed(1)},${yPm(v).toFixed(1)}`);
      drawing = true;
    });
    return parts.join(" ");
  };

  const dailyPath = buildPath((d) => d.pm25_mean);
  const rollingPath = buildPath((d) => d.pm25_rolling_7d);
  const whoY = yPm(15);

  const activePoint =
    focusedIdx !== null && sliced[focusedIdx] ? sliced[focusedIdx] : sliced[sliced.length - 1];

  const tickIndices =
    sliced.length > 0
      ? Array.from(
          new Set([
            0,
            Math.floor(sliced.length * 0.25),
            Math.floor(sliced.length * 0.5),
            Math.floor(sliced.length * 0.75),
            sliced.length - 1,
          ]),
        )
      : [];

  return (
    <div className="plot-panel rounded-sm p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h3 className="font-editorial text-lg font-semibold sm:text-xl">
            How has daily PM2.5 moved against rainfall in {city.city_name}?
          </h3>
          <p className="text-xs text-[var(--ink-secondary)]">
            Solid line: 7-day rolling PM2.5. Thin trace: daily mean. Vertical bars: daily rainfall
            (mm). Tap or click along the series to inspect any day.
          </p>
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Timeline window">
          {([30, 90, 180] as const).map((days) => {
            const active = rangeDays === days;
            return (
              <button
                key={days}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setRangeDays(days);
                  setFocusedIdx(null);
                }}
                className={`font-telemetry min-h-[44px] min-w-[48px] rounded-sm px-3 py-1.5 text-xs font-medium ${
                  active ? "btn-accent" : "control-outline text-[var(--ink-primary)]"
                }`}
              >
                {days}D
              </button>
            );
          })}
        </div>
      </div>

      {sliced.length === 0 ? (
        <p className="py-8 text-sm text-[var(--ink-secondary)]">
          No daily trend observations available for {city.city_name}.
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            role="img"
            aria-label={`Daily PM2.5 and rainfall timeline for ${city.city_name} over the last ${rangeDays} days`}
            className="mt-3 h-auto w-full"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const val = Math.round(metrics.yMax * frac);
              const y = yPm(val);
              return (
                <g key={frac}>
                  <line
                    x1={PAD_L}
                    y1={y}
                    x2={CHART_W - PAD_R}
                    y2={y}
                    stroke="var(--border-subtle)"
                    strokeWidth="1"
                  />
                  <text
                    x={PAD_L - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="var(--ink-secondary)"
                    fontSize="11"
                    className="font-telemetry"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* WHO 15 ug/m3 guideline */}
            <line
              x1={PAD_L}
              y1={whoY}
              x2={CHART_W - PAD_R}
              y2={whoY}
              stroke="var(--data-clean)"
              strokeDasharray="5 4"
              strokeWidth="1.5"
            />
            <text
              x={CHART_W - PAD_R - 4}
              y={whoY - 5}
              textAnchor="end"
              fill="var(--data-clean)"
              fontSize="11"
              className="font-telemetry"
            >
              WHO 15 ug/m3
            </text>

            {/* Daily rainfall bars */}
            {sliced.map((d, idx) => {
              if (!d.precipitation_sum || d.precipitation_sum <= 0) return null;
              const barH = yRainH(d.precipitation_sum);
              const barW = Math.max(2, plotW / sliced.length - 1);
              return (
                <rect
                  key={`rain-${d.local_date}`}
                  x={xFor(idx) - barW / 2}
                  y={PAD_T + plotH - barH}
                  width={barW}
                  height={barH}
                  fill="var(--data-rain)"
                  opacity="0.35"
                />
              );
            })}

            {dailyPath && (
              <path
                d={dailyPath}
                fill="none"
                stroke="var(--ink-secondary)"
                strokeWidth="1.2"
                opacity="0.55"
              />
            )}
            {rollingPath && (
              <path d={rollingPath} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
            )}

            {/* Interactive hit targets for click/tap */}
            {sliced.map((d, idx) => {
              const sliceW = Math.max(4, plotW / sliced.length);
              const isFocused = activePoint?.local_date === d.local_date;
              return (
                <g key={d.local_date}>
                  {isFocused && d.pm25_mean !== null && (
                    <>
                      <line
                        x1={xFor(idx)}
                        y1={PAD_T}
                        x2={xFor(idx)}
                        y2={PAD_T + plotH}
                        stroke="var(--ink-primary)"
                        strokeDasharray="2 2"
                        strokeWidth="1"
                      />
                      <circle
                        cx={xFor(idx)}
                        cy={yPm(d.pm25_mean)}
                        r="4.5"
                        fill="var(--accent)"
                        stroke="var(--bg-plot)"
                        strokeWidth="1.5"
                      />
                    </>
                  )}
                  <rect
                    x={xFor(idx) - sliceW / 2}
                    y={PAD_T}
                    width={sliceW}
                    height={plotH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setFocusedIdx(idx)}
                    onClick={() => setFocusedIdx(idx)}
                  />
                </g>
              );
            })}

            {tickIndices.map((idx) => (
              <text
                key={`tick-${idx}`}
                x={xFor(idx)}
                y={CHART_H - 10}
                textAnchor="middle"
                fill="var(--ink-secondary)"
                fontSize="11"
                className="font-telemetry"
              >
                {formatShortDate(sliced[idx].local_date)}
              </text>
            ))}
          </svg>

          {activePoint && (
            <div className="surface-panel mt-3 flex flex-wrap items-center justify-between gap-3 rounded-sm px-3.5 py-2.5 text-xs">
              <span className="font-telemetry font-semibold text-[var(--ink-primary)]">
                {activePoint.local_date}
              </span>
              <span
                className="font-telemetry font-medium"
                style={{ color: pm25SeverityBand(activePoint.pm25_mean).token }}
              >
                Daily PM2.5: {formatNumber(activePoint.pm25_mean, 1)} ug/m3
              </span>
              <span className="font-telemetry text-[var(--ink-secondary)]">
                7d rolling: {formatNumber(activePoint.pm25_rolling_7d, 1)} ug/m3
              </span>
              <span className="font-telemetry" style={{ color: "var(--data-rain)" }}>
                Rain: {formatNumber(activePoint.precipitation_sum, 1)} mm
              </span>
              <span className="font-telemetry text-[var(--ink-secondary)]">
                Wind: {formatNumber(activePoint.wind_speed_mean, 1)} km/h
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
