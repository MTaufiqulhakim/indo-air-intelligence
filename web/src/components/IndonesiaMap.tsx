"use client";

import { useMemo, useState } from "react";
import type { CityOverviewItem, CorridorType } from "@/lib/types";
import { CORRIDOR_LABELS, formatNumber, pm25SeverityBand } from "@/lib/format";

interface IndonesiaMapProps {
  cities: CityOverviewItem[];
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
}

const LON_MIN = 94.5;
const LON_MAX = 141.5;
const LAT_MAX = 6.5;
const LAT_MIN = -11.5;
const WIDTH = 940;
const HEIGHT = 360;

function project(lon: number, lat: number): { x: number; y: number } {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * WIDTH;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * HEIGHT;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

function geoPoly(coords: Array<[number, number]>): string {
  return (
    coords
      .map(([lon, lat], idx) => {
        const pt = project(lon, lat);
        return `${idx === 0 ? "M" : "L"}${pt.x},${pt.y}`;
      })
      .join(" ") + " Z"
  );
}

// Simplified authentic archipelago outlines (lon, lat) for clean editorial field-atlas context
const ISLAND_PATHS: Array<{ name: string; d: string }> = [
  {
    name: "Sumatra",
    d: geoPoly([
      [95.3, 5.5],
      [97.8, 4.4],
      [99.6, 3.2],
      [101.6, 1.8],
      [103.5, 0.4],
      [104.9, -1.6],
      [106.0, -3.2],
      [105.7, -5.8],
      [104.2, -5.6],
      [102.3, -4.1],
      [100.3, -1.5],
      [98.7, 1.2],
      [96.6, 3.6],
    ]),
  },
  {
    name: "Java",
    d: geoPoly([
      [105.3, -6.5],
      [106.8, -6.0],
      [108.6, -6.7],
      [110.8, -6.6],
      [112.9, -7.1],
      [114.4, -7.8],
      [114.3, -8.6],
      [112.4, -8.3],
      [110.2, -8.1],
      [107.8, -7.7],
      [105.8, -7.0],
    ]),
  },
  {
    name: "Bali",
    d: geoPoly([
      [114.5, -8.1],
      [115.7, -8.3],
      [115.5, -8.8],
      [114.6, -8.5],
    ]),
  },
  {
    name: "Nusa Tenggara",
    d: geoPoly([
      [116.0, -8.3],
      [119.2, -8.4],
      [122.9, -8.4],
      [122.5, -9.0],
      [118.8, -9.0],
      [116.0, -8.9],
    ]),
  },
  {
    name: "Timor",
    d: geoPoly([
      [123.5, -10.2],
      [127.2, -8.4],
      [126.9, -9.1],
      [123.8, -10.5],
    ]),
  },
  {
    name: "Kalimantan",
    d: geoPoly([
      [109.0, 1.5],
      [111.5, 1.1],
      [114.8, 3.2],
      [117.8, 4.2],
      [118.9, 1.0],
      [117.5, -1.2],
      [116.2, -3.7],
      [114.5, -3.5],
      [111.5, -3.3],
      [109.9, -2.5],
      [109.1, -0.4],
    ]),
  },
  {
    name: "Sulawesi",
    d: geoPoly([
      [119.3, -5.5],
      [120.2, -4.4],
      [120.5, -2.5],
      [119.9, 0.6],
      [122.4, 0.9],
      [125.1, 1.6],
      [124.8, 0.5],
      [121.6, 0.1],
      [122.9, -1.2],
      [121.8, -2.4],
      [122.7, -4.5],
      [121.4, -4.8],
      [120.2, -5.5],
    ]),
  },
  {
    name: "Halmahera",
    d: geoPoly([
      [127.6, 2.0],
      [128.6, 1.3],
      [128.3, -0.7],
      [127.4, -0.4],
    ]),
  },
  {
    name: "Seram",
    d: geoPoly([
      [127.9, -2.9],
      [130.7, -3.2],
      [130.5, -3.8],
      [127.9, -3.4],
    ]),
  },
  {
    name: "Papua",
    d: geoPoly([
      [131.0, -1.2],
      [134.1, -0.9],
      [135.8, -2.5],
      [139.0, -2.1],
      [141.0, -2.6],
      [141.0, -9.0],
      [138.8, -8.3],
      [136.4, -5.2],
      [133.2, -3.8],
      [131.5, -2.6],
    ]),
  },
];

const CORRIDOR_FILTERS: Array<{ value: CorridorType | "all"; label: string }> = [
  { value: "all", label: "All 15 Cities" },
  { value: "industrial_corridor", label: "Industrial Corridor" },
  { value: "megacity_metro", label: "Megacity Metro" },
  { value: "regional_urban", label: "Regional Urban" },
  { value: "coastal_baseline", label: "Coastal Baseline" },
];

export function IndonesiaMap({ cities, selectedCityId, onSelectCity }: IndonesiaMapProps) {
  const [corridorFilter, setCorridorFilter] = useState<CorridorType | "all">("all");

  const filteredCities = useMemo(() => {
    if (corridorFilter === "all") return cities;
    return cities.filter((c) => c.corridor_type === corridorFilter);
  }, [cities, corridorFilter]);

  const selectedCity =
    cities.find((c) => c.city_id === selectedCityId) ?? filteredCities[0] ?? cities[0];

  return (
    <div className="plot-panel rounded-sm p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h2 className="font-editorial text-lg font-semibold sm:text-xl">
            Where is PM2.5 concentrated across Indonesia&apos;s urban corridors?
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            180-day mean PM2.5 across 15 tracked stations. Select a marker or city button to inspect.
          </p>
        </div>
        <div
          className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-secondary)]"
          aria-label="PM2.5 WHO severity legend"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: "var(--data-clean)" }}
            />
            &lt;=15 ug/m3
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: "var(--data-elevated)" }}
            />
            15-35
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: "var(--data-severe)" }}
            />
            &gt;35 Severe
          </span>
        </div>
      </div>

      <div
        className="mt-3 flex flex-wrap gap-2"
        role="group"
        aria-label="Filter map cities by urban corridor"
      >
        {CORRIDOR_FILTERS.map((f) => {
          const active = corridorFilter === f.value;
          return (
            <button
              key={f.value}
              type="button"
              aria-pressed={active}
              onClick={() => setCorridorFilter(f.value)}
              className={`min-h-[44px] rounded-sm px-3 py-1.5 text-xs font-medium ${
                active ? "btn-accent" : "control-outline text-[var(--ink-primary)]"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {filteredCities.length === 0 ? (
        <div className="surface-panel mt-4 rounded-sm p-5 text-sm">
          <p className="font-medium">No cities match this corridor filter.</p>
          <button
            type="button"
            onClick={() => setCorridorFilter("all")}
            className="btn-accent mt-3 min-h-[44px] rounded-sm px-4 py-2 text-xs font-medium"
          >
            Reset corridor filter
          </button>
        </div>
      ) : (
        <div className="mt-3">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="img"
            aria-label="Map of 15 Indonesian cities shaded by 180-day mean PM2.5 concentration"
            className="h-auto w-full"
          >
            <rect x="0" y="0" width={WIDTH} height={HEIGHT} fill="var(--bg-plot)" />
            {/* Equator line (0 deg) */}
            <line
              x1="0"
              y1={project(LON_MIN, 0).y}
              x2={WIDTH}
              y2={project(LON_MAX, 0).y}
              stroke="var(--border-subtle)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <text
              x={WIDTH - 68}
              y={project(LON_MAX, 0).y - 6}
              fill="var(--ink-secondary)"
              fontSize="11"
              className="font-telemetry"
            >
              0° Equator
            </text>

            {ISLAND_PATHS.map((island) => (
              <path
                key={island.name}
                d={island.d}
                fill="var(--bg-surface)"
                stroke="var(--border-control)"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            ))}

            {filteredCities.map((city) => {
              const { x, y } = project(city.longitude, city.latitude);
              const band = pm25SeverityBand(city.pm25_mean_180d);
              const isSelected = city.city_id === selectedCity?.city_id;
              const radius = Math.max(6, Math.min(13, 4.5 + city.pm25_mean_180d / 10));

              return (
                <g key={city.city_id}>
                  {isSelected && (
                    <circle
                      cx={x}
                      cy={y}
                      r={radius + 6}
                      fill="none"
                      stroke="var(--ink-primary)"
                      strokeWidth="2"
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={radius}
                    fill={band.token}
                    stroke="var(--bg-plot)"
                    strokeWidth="1.8"
                    className="cursor-pointer"
                    onClick={() => onSelectCity(city.city_id)}
                  >
                    <title>
                      {city.city_name}: {formatNumber(city.pm25_mean_180d, 1)} ug/m3 (
                      {band.label})
                    </title>
                  </circle>
                </g>
              );
            })}
          </svg>

          <div
            className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3"
            aria-label="City quick-select buttons"
          >
            {filteredCities.map((city) => {
              const active = city.city_id === selectedCity?.city_id;
              const band = pm25SeverityBand(city.pm25_mean_180d);
              return (
                <button
                  key={city.city_id}
                  type="button"
                  aria-label={`Select ${city.city_name}, ${formatNumber(city.pm25_mean_180d, 1)} ug/m3`}
                  aria-pressed={active}
                  onClick={() => onSelectCity(city.city_id)}
                  className={`flex min-h-[44px] items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium ${
                    active ? "btn-accent" : "control-outline text-[var(--ink-primary)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: active ? "var(--accent-ink)" : band.token,
                    }}
                  />
                  <span>{city.city_name}</span>
                  <span className="font-telemetry opacity-85">
                    {formatNumber(city.pm25_mean_180d, 0)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedCity && (
        <div className="surface-panel mt-4 grid grid-cols-2 gap-3 rounded-sm p-3.5 sm:grid-cols-4">
          <div>
            <p className="text-xs text-[var(--ink-secondary)]">Focused city</p>
            <p className="font-editorial text-base font-semibold">{selectedCity.city_name}</p>
            <p className="text-xs text-[var(--ink-secondary)]">
              {CORRIDOR_LABELS[selectedCity.corridor_type]} ({selectedCity.iana_timezone.replace("Asia/", "")})
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--ink-secondary)]">180d mean PM2.5</p>
            <p
              className="font-telemetry text-base font-semibold"
              style={{ color: pm25SeverityBand(selectedCity.pm25_mean_180d).token }}
            >
              {formatNumber(selectedCity.pm25_mean_180d, 1)} ug/m3
            </p>
            <p className="font-telemetry text-xs text-[var(--ink-secondary)]">
              24h avg: {formatNumber(selectedCity.pm25_mean_24h, 1)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--ink-secondary)]">WHO days &gt; 15 ug/m3</p>
            <p className="font-telemetry text-base font-semibold">
              {formatNumber(selectedCity.who_daily_exceedance_pct, 0)}%
            </p>
            <p className="font-telemetry text-xs text-[var(--ink-secondary)]">
              Max streak: {selectedCity.longest_who_exceedance_streak_days}d
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--ink-secondary)]">Cleanest outdoor window</p>
            <p className="font-telemetry text-base font-semibold">
              {selectedCity.best_outdoor_window_label ?? "N/A"}
            </p>
            <p className="font-telemetry text-xs text-[var(--ink-secondary)]">
              {formatNumber(selectedCity.best_window_pm25_mean, 1)} ug/m3 mean
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
