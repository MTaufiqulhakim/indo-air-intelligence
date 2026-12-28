"use client";

import type { ExecutiveBriefPayload, OverviewPayload } from "@/lib/types";
import { MESSAGES, type Locale } from "@/lib/i18n";
import { IndonesiaMap } from "./IndonesiaMap";

interface LeadDispatchProps {
  brief: ExecutiveBriefPayload;
  overview: OverviewPayload;
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  locale?: Locale;
}

export function LeadDispatch({
  brief,
  overview,
  selectedCityId,
  onSelectCity,
  locale = "en",
}: LeadDispatchProps) {
  const t = MESSAGES[locale].lead;

  return (
    <section id="top" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h1 className="font-editorial text-[clamp(1.75rem,3vw,2.65rem)] leading-[1.12] font-semibold tracking-tight text-[var(--ink-primary)]">
            {brief.lead_headline}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
            {brief.lead_summary}
          </p>

          <dl className="mt-6 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {brief.anchored_metrics.map((metric) => (
              <div
                key={metric.label}
                className="flex flex-wrap items-baseline justify-between gap-2 py-3"
              >
                <div className="min-w-0 flex-1">
                  <dt className="text-xs font-medium text-[var(--ink-secondary)]">
                    {metric.label}
                  </dt>
                  <dd className="mt-0.5 text-xs text-[var(--ink-secondary)]">{metric.context}</dd>
                </div>
                <dd className="font-telemetry text-xl font-semibold text-[var(--ink-primary)]">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="#ledger"
              className="btn-accent inline-flex min-h-[44px] items-center rounded-sm px-4 py-2.5 text-sm font-medium"
            >
              {t.ctaLedger}
            </a>
            <a
              href="#brief"
              className="control-outline inline-flex min-h-[44px] items-center rounded-sm px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)]"
            >
              {t.ctaBrief}
            </a>
          </div>
        </div>

        <div className="lg:col-span-7">
          <IndonesiaMap
            cities={overview.cities}
            selectedCityId={selectedCityId}
            onSelectCity={onSelectCity}
            locale={locale}
          />
        </div>
      </div>
    </section>
  );
}
