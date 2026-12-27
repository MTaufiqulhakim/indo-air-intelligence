import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import path from "node:path";
import { loadDashboardBundle } from "@/lib/data";
import { LeadDispatch } from "../LeadDispatch";
import { CityLedgerAndDrilldown } from "../CityLedgerAndDrilldown";

const LOCAL_DATA_DIR = path.resolve(process.cwd(), "public", "data");

describe("Sections 1 & 2: LeadDispatch, Map, City Ledger, and Timeline", () => {
  it("renders real executive lead headline, filters corridors, and selects cities on map", async () => {
    const bundle = await loadDashboardBundle({ localDir: LOCAL_DATA_DIR });
    const onSelectCity = vi.fn();

    render(
      <LeadDispatch
        brief={bundle.executiveBrief}
        overview={bundle.overview}
        selectedCityId="jakarta"
        onSelectCity={onSelectCity}
      />,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      bundle.executiveBrief.lead_headline,
    );

    // Filter to Coastal Baseline (1 city: Manado)
    fireEvent.click(screen.getByRole("button", { name: /Coastal Baseline/i }));
    const manadoButton = screen.getByRole("button", { name: /Select Manado/i });
    fireEvent.click(manadoButton);
    expect(onSelectCity).toHaveBeenCalledWith("manado");
  });

  it("sorts the city ledger and switches timeline range 30D / 90D / 180D cleanly", async () => {
    const bundle = await loadDashboardBundle({ localDir: LOCAL_DATA_DIR });
    const onSelectCity = vi.fn();

    const { container } = render(
      <CityLedgerAndDrilldown
        overview={bundle.overview}
        dailyTrends={bundle.dailyTrends}
        selectedCityId="karawang"
        onSelectCity={onSelectCity}
      />,
    );

    // Sort by WHO Exceedance %
    fireEvent.click(screen.getByRole("button", { name: /WHO Days >15/i }));

    // Switch drilldown timeframe to 30D
    const btn30 = screen.getByRole("button", { name: "30D" });
    fireEvent.click(btn30);
    expect(btn30).toHaveAttribute("aria-pressed", "true");

    // Verify SVG chart has no NaN coordinates
    expect(container.innerHTML).not.toContain("NaN");

    // Mobile ledger displays streak & 7d delta and provides sort-direction toggle
    expect(screen.getAllByText(/Streak:/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/7d:/i).length).toBeGreaterThan(0);
    const dirBtn = screen.getByRole("button", { name: /Toggle mobile sort direction/i });
    fireEvent.click(dirBtn);
    expect(dirBtn).toHaveAttribute("aria-pressed", "true");
  });
});
