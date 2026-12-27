"use client";

import { useCallback, useRef, useState } from "react";
import type { DashboardBundle } from "@/lib/types";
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
  const statusTriggerRef = useRef<HTMLButtonElement | null>(null);

  const handleOpenStatus = useCallback((triggerEl: HTMLButtonElement | null) => {
    statusTriggerRef.current = triggerEl;
    setStatusOpen(true);
  }, []);

  const handleCloseStatus = useCallback(() => {
    setStatusOpen(false);
    statusTriggerRef.current?.focus();
  }, []);

  const cityOptions = bundle.overview.cities.map((c) => ({
    city_id: c.city_id,
    city_name: c.city_name,
  }));

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Header
        pipelineStatus={bundle.pipelineStatus}
        servingMeta={bundle.servingMeta}
        onOpenStatus={handleOpenStatus}
      />

      <main id="main-content">
        <LeadDispatch
          brief={bundle.executiveBrief}
          overview={bundle.overview}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
        />

        <CityLedgerAndDrilldown
          overview={bundle.overview}
          dailyTrends={bundle.dailyTrends}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
        />

        <NightTrappingSection
          nightTrapping={bundle.nightTrapping}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
        />

        <RainWashoutSection
          rainWashout={bundle.rainWashout}
          cities={cityOptions}
          selectedCityId={selectedCityId}
        />

        <CitySignaturesSection
          citySignatures={bundle.citySignatures}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
        />

        <SafeWindowsAndBriefSection
          safeWindows={bundle.safeWindows}
          executiveBrief={bundle.executiveBrief}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
        />
      </main>

      <PipelineDrawer
        open={statusOpen}
        pipelineStatus={bundle.pipelineStatus}
        servingMeta={bundle.servingMeta}
        onClose={handleCloseStatus}
      />
    </div>
  );
}
