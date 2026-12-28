"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DashboardBundle } from "@/lib/types";
import { buildLocalizedBrief, type Locale } from "@/lib/i18n";
import { Header } from "./Header";
import { PipelineDrawer } from "./PipelineDrawer";
import { LeadDispatch } from "./LeadDispatch";
import { CityLedgerAndDrilldown } from "./CityLedgerAndDrilldown";
import { NightTrappingSection } from "./NightTrappingSection";
import { RainWashoutSection } from "./RainWashoutSection";
import { CitySignaturesSection } from "./CitySignaturesSection";
import { SafeWindowsAndBriefSection } from "./SafeWindowsAndBriefSection";

interface DashboardClientProps {
  bundle: DashboardBundle;
}

export function DashboardClient({ bundle }: DashboardClientProps) {
  const defaultCityId = bundle.overview.cities[0]?.city_id ?? "jakarta";
  const [selectedCityId, setSelectedCityId] = useState<string>(defaultCityId);
  const [statusOpen, setStatusOpen] = useState<boolean>(false);
  const [locale, setLocale] = useState<Locale>("en");
  const statusTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("iai-locale");
      if (saved === "id" || saved === "en") {
        setLocale(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleChangeLocale = useCallback((next: Locale) => {
    setLocale(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem("iai-locale", next);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleOpenStatus = useCallback((triggerEl: HTMLButtonElement | null) => {
    statusTriggerRef.current = triggerEl;
    setStatusOpen(true);
  }, []);

  const handleCloseStatus = useCallback(() => {
    setStatusOpen(false);
    statusTriggerRef.current?.focus();
  }, []);

  const localizedBrief = useMemo(
    () => buildLocalizedBrief(bundle, locale),
    [bundle, locale],
  );

  const cityOptions = bundle.overview.cities.map((c) => ({
    city_id: c.city_id,
    city_name: c.city_name,
  }));

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Header
        pipelineStatus={bundle.pipelineStatus}
        servingMeta={bundle.servingMeta}
        locale={locale}
        onChangeLocale={handleChangeLocale}
        onOpenStatus={handleOpenStatus}
      />

      <main id="main-content">
        <LeadDispatch
          brief={localizedBrief}
          overview={bundle.overview}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
          locale={locale}
        />

        <CityLedgerAndDrilldown
          overview={bundle.overview}
          dailyTrends={bundle.dailyTrends}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
          locale={locale}
        />

        <NightTrappingSection
          nightTrapping={bundle.nightTrapping}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
          locale={locale}
        />

        <RainWashoutSection
          rainWashout={bundle.rainWashout}
          cities={cityOptions}
          selectedCityId={selectedCityId}
          locale={locale}
        />

        <CitySignaturesSection
          citySignatures={bundle.citySignatures}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
          locale={locale}
        />

        <SafeWindowsAndBriefSection
          safeWindows={bundle.safeWindows}
          executiveBrief={localizedBrief}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
          locale={locale}
        />
      </main>

      <PipelineDrawer
        open={statusOpen}
        pipelineStatus={bundle.pipelineStatus}
        servingMeta={bundle.servingMeta}
        onClose={handleCloseStatus}
        locale={locale}
      />
    </div>
  );
}
