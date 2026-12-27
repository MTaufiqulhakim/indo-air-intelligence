import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import path from "node:path";
import { loadDashboardBundle } from "@/lib/data";
import { RainWashoutSection } from "../RainWashoutSection";
import { NightTrappingSection } from "../NightTrappingSection";
import { CitySignaturesSection } from "../CitySignaturesSection";
import { SafeWindowsAndBriefSection } from "../SafeWindowsAndBriefSection";
import { DashboardClient } from "../DashboardClient";
import { PipelineDrawer } from "../PipelineDrawer";

const LOCAL_DATA_DIR = path.resolve(process.cwd(), "public", "data");

describe("Sections 3-6: Analytical Investigations & DashboardClient", () => {
  it("handles empty rain-intensity bucket and displays low-sample notice honestly", () => {
    const mockRainWashout = {
      generated_at_utc: "2026-12-27T19:00:00Z",
      events: [
        {
          city_id: "all_cities",
          intensity_tier: "heavy" as const,
          lag_hour: 1,
          event_count: 12,
          baseline_pm25_mean: 40,
          post_pm25_mean: 34,
          mean_pct_change: -15.0,
          median_pct_change: -14.0,
          is_low_sample: false,
        },
        {
          city_id: "jakarta",
          intensity_tier: "light" as const,
          lag_hour: 1,
          event_count: 3,
          baseline_pm25_mean: 45,
          post_pm25_mean: 42,
          mean_pct_change: -6.7,
          median_pct_change: -5.2,
          is_low_sample: true,
        },
      ],
    };

    render(
      <RainWashoutSection
        rainWashout={mockRainWashout}
        cities={[{ city_id: "jakarta", city_name: "Jakarta" }]}
        selectedCityId="jakarta"
      />,
    );

    // Switch city dropdown to Jakarta and intensity to Heavy (0 events -> explicit empty state)
    fireEvent.change(screen.getByLabelText(/Rain washout city scope/i), {
      target: { value: "jakarta" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Heavy/i }));
    expect(screen.getByText(/No qualifying heavy rain onset events/i)).toBeInTheDocument();

    // Switch to Light -> low sample notice visible
    fireEvent.click(screen.getByRole("button", { name: /^Light/i }));
    expect(screen.getByText(/low sample/i)).toBeInTheDocument();
  });

  it("toggles city vs national diurnal trapping curve without NaN coordinates", async () => {
    const bundle = await loadDashboardBundle({ localDir: LOCAL_DATA_DIR });
    const { container } = render(
      <NightTrappingSection
        nightTrapping={bundle.nightTrapping}
        selectedCityId="karawang"
        onSelectCity={vi.fn()}
      />,
    );

    const natToggle = screen.getByRole("button", { name: /National 15-city average/i });
    fireEvent.click(natToggle);
    expect(natToggle).toHaveAttribute("aria-pressed", "true");
    expect(container.innerHTML).not.toContain("NaN");
  });

  it("renders signatures scatter and toggles safe windows weekday/weekend", async () => {
    const bundle = await loadDashboardBundle({ localDir: LOCAL_DATA_DIR });
    const onSelectCity = vi.fn();

    render(
      <>
        <CitySignaturesSection
          citySignatures={bundle.citySignatures}
          selectedCityId="bekasi"
          onSelectCity={onSelectCity}
        />
        <SafeWindowsAndBriefSection
          safeWindows={bundle.safeWindows}
          executiveBrief={bundle.executiveBrief}
          selectedCityId="bekasi"
          onSelectCity={onSelectCity}
        />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Inspect Jakarta signature/i }));
    expect(onSelectCity).toHaveBeenCalledWith("jakarta");

    const weekendBtn = screen.getByRole("button", { name: "Weekend" });
    fireEvent.click(weekendBtn);
    expect(weekendBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("renders full DashboardClient with valid anchor targets, zero em dashes, and Esc drawer close", async () => {
    const bundle = await loadDashboardBundle({ localDir: LOCAL_DATA_DIR });
    const { container } = render(<DashboardClient bundle={bundle} />);

    // Every header nav anchor resolves to an element ID in the DOM (R-24)
    for (const id of ["top", "ledger", "trapping", "washout", "signatures", "brief"]) {
      expect(container.querySelector(`#${id}`)).not.toBeNull();
    }

    // Zero em dashes anywhere in rendered dashboard copy (R-02)
    expect(container.textContent).not.toContain("—");

    // Pipeline status drawer opens and closes on Escape (R-26, R-32)
    fireEvent.click(screen.getByRole("button", { name: /Open pipeline freshness/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("uses severe color in PipelineDrawer when dbt tests fail", async () => {
    const bundle = await loadDashboardBundle({ localDir: LOCAL_DATA_DIR });
    render(
      <PipelineDrawer
        open={true}
        pipelineStatus={{ ...bundle.pipelineStatus, dbt_tests_passed: 65, dbt_tests_total: 67 }}
        servingMeta={bundle.servingMeta}
        onClose={vi.fn()}
      />,
    );
    const testCount = screen.getByText("65 / 67 tests passed");
    expect(testCount).toHaveStyle({ color: "var(--data-severe)" });
  });

  it("shows consistent event range when rain washout lags have uneven counts", () => {
    const mixedLagWashout = {
      generated_at_utc: "2026-12-27T19:00:00Z",
      events: [
        {
          city_id: "all_cities",
          intensity_tier: "heavy" as const,
          lag_hour: 1,
          event_count: 5,
          baseline_pm25_mean: 40,
          post_pm25_mean: 34,
          mean_pct_change: -15.0,
          median_pct_change: -14.0,
          is_low_sample: false,
        },
        {
          city_id: "all_cities",
          intensity_tier: "heavy" as const,
          lag_hour: 6,
          event_count: 4,
          baseline_pm25_mean: 40,
          post_pm25_mean: 35,
          mean_pct_change: -12.5,
          median_pct_change: -12.0,
          is_low_sample: true,
        },
      ],
    };

    render(
      <RainWashoutSection
        rainWashout={mixedLagWashout}
        cities={[{ city_id: "jakarta", city_name: "Jakarta" }]}
        selectedCityId="jakarta"
      />,
    );
    expect(screen.getByText(/Qualifying events: n = 4 to 5/i)).toBeInTheDocument();
    expect(screen.getByText(/min n = 4 events, low sample/i)).toBeInTheDocument();
  });

  it("syncs inspected heatstrip cell live when switching day type", async () => {
    const bundle = await loadDashboardBundle({ localDir: LOCAL_DATA_DIR });
    render(
      <SafeWindowsAndBriefSection
        safeWindows={bundle.safeWindows}
        executiveBrief={bundle.executiveBrief}
        selectedCityId="jakarta"
        onSelectCity={vi.fn()}
      />,
    );

    const weekdayCell = bundle.safeWindows.hourly_matrix.find(
      (c) => c.city_id === "jakarta" && c.day_type === "weekday" && c.local_hour === 12,
    );
    const weekendCell = bundle.safeWindows.hourly_matrix.find(
      (c) => c.city_id === "jakarta" && c.day_type === "weekend" && c.local_hour === 12,
    );

    fireEvent.click(screen.getByRole("button", { name: "Weekday" }));
    fireEvent.click(screen.getByRole("button", { name: /Jakarta 12:00 local/i }));
    expect(
      screen.getByText(`Mean PM2.5: ${weekdayCell!.pm25_mean!.toFixed(1)} ug/m3`),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Weekend" }));
    expect(
      screen.getByText(`Mean PM2.5: ${weekendCell!.pm25_mean!.toFixed(1)} ug/m3`),
    ).toBeInTheDocument();
  });
});
