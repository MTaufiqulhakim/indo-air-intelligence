"use client";

import { useEffect, useRef } from "react";
import type { PipelineStatusPayload, ServingMeta } from "@/lib/types";
import { formatUtcToWib } from "@/lib/format";
import { MESSAGES, type Locale } from "@/lib/i18n";

interface PipelineDrawerProps {
  open: boolean;
  pipelineStatus: PipelineStatusPayload;
  servingMeta: ServingMeta;
  onClose: () => void;
  locale?: Locale;
}

export function PipelineDrawer({
  open,
  pipelineStatus,
  servingMeta,
  onClose,
  locale = "en",
}: PipelineDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const t = MESSAGES[locale].drawer;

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
              {t.title}
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">{t.subtitle}</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="control-outline min-h-[44px] min-w-[44px] rounded-sm px-3 py-2 text-xs font-medium"
          >
            {t.close}
          </button>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="surface-panel rounded-sm p-3">
            <dt className="text-xs text-[var(--ink-secondary)]">{t.lastRun}</dt>
            <dd className="font-telemetry mt-1 text-sm font-medium">
              {formatUtcToWib(pipelineStatus.last_run_utc)}
            </dd>
            <dd className="font-telemetry text-xs text-[var(--ink-secondary)]">
              {pipelineStatus.last_run_utc}
            </dd>
          </div>

          <div className="surface-panel rounded-sm p-3">
            <dt className="text-xs text-[var(--ink-secondary)]">{t.dbtGates}</dt>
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
              {pipelineStatus.dbt_tests_passed} / {pipelineStatus.dbt_tests_total} {t.testsPassed}
            </dd>
            <dd className="font-telemetry text-xs text-[var(--ink-secondary)]">
              {t.modePrefix}: {pipelineStatus.pipeline_mode} (sha{" "}
              {pipelineStatus.git_sha.slice(0, 7)})
            </dd>
          </div>

          <div className="surface-panel rounded-sm p-3">
            <dt className="text-xs text-[var(--ink-secondary)]">{t.factVolume}</dt>
            <dd className="font-telemetry mt-1 text-sm font-medium">
              {pipelineStatus.active_fact_row_count.toLocaleString("en-US")} {t.activeRows}
            </dd>
            <dd className="font-telemetry text-xs text-[var(--ink-secondary)]">
              {pipelineStatus.fact_row_count.toLocaleString("en-US")} {t.totalRowsSuffix}
            </dd>
          </div>

          <div className="surface-panel rounded-sm p-3">
            <dt className="text-xs text-[var(--ink-secondary)]">{t.weatherStitch}</dt>
            <dd className="font-telemetry mt-1 text-sm font-medium">
              {pipelineStatus.era5_coverage_pct.toFixed(1)}% ERA5 /{" "}
              {pipelineStatus.forecast_coverage_pct.toFixed(1)}% Forecast
            </dd>
            <dd className="font-telemetry text-xs text-[var(--ink-secondary)]">
              {t.completeness}: {pipelineStatus.overall_completeness_pct.toFixed(1)}%
            </dd>
          </div>
        </dl>

        <div className="surface-panel mt-4 rounded-sm p-3.5 text-xs">
          <p className="font-semibold text-[var(--ink-primary)]">
            {t.servingMode}:{" "}
            {servingMeta.mode === "live_data_branch" ? t.modeLive : t.modeBundled}
          </p>
          {servingMeta.fallbackReason && (
            <p className="mt-1 text-[var(--ink-secondary)]">
              {t.fallbackTriggered}: {servingMeta.fallbackReason}
            </p>
          )}
          <p className="mt-1 text-[var(--ink-secondary)]">{t.sourcesText}</p>
        </div>

        <section className="mt-6">
          <h3 className="font-editorial text-lg font-semibold">{t.perCityTitle}</h3>
          <div className="mt-3 space-y-2.5">
            {pipelineStatus.city_completeness.map((city) => (
              <div
                key={city.city_id}
                className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[var(--ink-primary)]">{city.city_name}</p>
                  <p className="font-telemetry text-[var(--ink-secondary)]">
                    {city.active_hourly_rows.toLocaleString("en-US")} {t.hrsLabel}, ERA5{" "}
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
