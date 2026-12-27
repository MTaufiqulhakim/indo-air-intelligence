"use client";

import { useEffect, useRef } from "react";
import type { PipelineStatusPayload, ServingMeta } from "@/lib/types";
import { formatUtcToWib } from "@/lib/format";

interface PipelineDrawerProps {
  open: boolean;
  pipelineStatus: PipelineStatusPayload;
  servingMeta: ServingMeta;
  onClose: () => void;
}

export function PipelineDrawer({
  open,
  pipelineStatus,
  servingMeta,
  onClose,
}: PipelineDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pipeline-drawer-title"
        className="h-full w-full max-w-lg overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 text-[var(--ink-primary)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 id="pipeline-drawer-title" className="font-editorial text-2xl font-semibold">
              Pipeline Health &amp; Data Lineage
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Medallion DuckDB + dbt-duckdb verification telemetry
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="control-outline min-h-[44px] min-w-[44px] rounded-sm px-3 py-2 text-xs font-medium"
          >
            Close
          </button>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="surface-panel rounded-sm p-3">
            <dt className="text-xs text-[var(--ink-secondary)]">Last pipeline run</dt>
            <dd className="font-telemetry mt-1 text-sm font-medium">
              {formatUtcToWib(pipelineStatus.last_run_utc)}
            </dd>
            <dd className="font-telemetry text-xs text-[var(--ink-secondary)]">
              {pipelineStatus.last_run_utc}
            </dd>
          </div>

          <div className="surface-panel rounded-sm p-3">
            <dt className="text-xs text-[var(--ink-secondary)]">dbt quality gates</dt>
            <dd
              className="font-telemetry mt-1 text-sm font-semibold"
              style={{
                color:
                  pipelineStatus.dbt_tests_total === 0
                    ? "var(--data-elevated)"
                    : pipelineStatus.dbt_tests_passed === pipelineStatus.dbt_tests_total
                      ? "var(--data-clean)"
                      : "var(--data-severe)",
              }}
            >
              {pipelineStatus.dbt_tests_passed} / {pipelineStatus.dbt_tests_total} tests passed
            </dd>
            <dd className="font-telemetry text-xs text-[var(--ink-secondary)]">
              Mode: {pipelineStatus.pipeline_mode} (sha {pipelineStatus.git_sha.slice(0, 7)})
            </dd>
          </div>

          <div className="surface-panel rounded-sm p-3">
            <dt className="text-xs text-[var(--ink-secondary)]">Hourly fact volume</dt>
            <dd className="font-telemetry mt-1 text-sm font-medium">
              {pipelineStatus.active_fact_row_count.toLocaleString("en-US")} active rows
            </dd>
            <dd className="font-telemetry text-xs text-[var(--ink-secondary)]">
              {pipelineStatus.fact_row_count.toLocaleString("en-US")} total with 7d rolling buffer
            </dd>
          </div>

          <div className="surface-panel rounded-sm p-3">
            <dt className="text-xs text-[var(--ink-secondary)]">Weather source stitch</dt>
            <dd className="font-telemetry mt-1 text-sm font-medium">
              {pipelineStatus.era5_coverage_pct.toFixed(1)}% ERA5 /{" "}
              {pipelineStatus.forecast_coverage_pct.toFixed(1)}% Forecast
            </dd>
            <dd className="font-telemetry text-xs text-[var(--ink-secondary)]">
              Completeness: {pipelineStatus.overall_completeness_pct.toFixed(1)}%
            </dd>
          </div>
        </dl>

        <div className="surface-panel mt-4 rounded-sm p-3.5 text-xs">
          <p className="font-semibold text-[var(--ink-primary)]">
            Serving mode:{" "}
            {servingMeta.mode === "live_data_branch"
              ? "Live orphan data branch (ISR 1h)"
              : "Bundled verified snapshot"}
          </p>
          {servingMeta.fallbackReason && (
            <p className="mt-1 text-[var(--ink-secondary)]">
              Automatic fallback triggered: {servingMeta.fallbackReason}
            </p>
          )}
          <p className="mt-1 text-[var(--ink-secondary)]">
            Sources: Open-Meteo CAMS Air Quality API, ECMWF ERA5 Archive API, and Open-Meteo
            Forecast API (bridging the 5-day ERA5 publication lag).
          </p>
        </div>

        <section className="mt-6">
          <h3 className="font-editorial text-lg font-semibold">Per-city completeness</h3>
          <div className="mt-3 space-y-2.5">
            {pipelineStatus.city_completeness.map((city) => (
              <div
                key={city.city_id}
                className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[var(--ink-primary)]">{city.city_name}</p>
                  <p className="font-telemetry text-[var(--ink-secondary)]">
                    {city.active_hourly_rows.toLocaleString("en-US")} hrs, ERA5{" "}
                    {city.era5_coverage_pct.toFixed(1)}%
                  </p>
                </div>
                <span
                  className="font-telemetry shrink-0 font-semibold"
                  style={{
                    color:
                      city.data_completeness_pct >= 95
                        ? "var(--data-clean)"
                        : "var(--data-elevated)",
                  }}
                >
                  {city.data_completeness_pct.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
