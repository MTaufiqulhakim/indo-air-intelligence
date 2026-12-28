import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import path from "node:path";
import { loadDashboardBundle } from "@/lib/data";
import { DashboardClient } from "../DashboardClient";

const LOCAL_DATA_DIR = path.resolve(process.cwd(), "public", "data");

describe("Bilingual EN / ID switcher", () => {
  it("switches UI, dynamic Executive Brief, and Pipeline Drawer cleanly between EN and ID with zero em dashes", async () => {
    localStorage.clear();
    const bundle = await loadDashboardBundle({ localDir: LOCAL_DATA_DIR });
    const { container } = render(<DashboardClient bundle={bundle} />);

    const enRadio = screen.getByRole("radio", { name: /English/i });
    const idRadio = screen.getByRole("radio", { name: /Bahasa Indonesia/i });

    expect(enRadio).toHaveAttribute("aria-checked", "true");
    expect(idRadio).toHaveAttribute("aria-checked", "false");

    // Switch to Bahasa Indonesia
    fireEvent.click(idRadio);

    expect(idRadio).toHaveAttribute("aria-checked", "true");
    expect(enRadio).toHaveAttribute("aria-checked", "false");
    expect(document.documentElement.lang).toBe("id");
    expect(localStorage.getItem("iai-locale")).toBe("id");

    // Nav, H1 lead headline (real Gold numbers), and section headings translate cleanly
    expect(screen.getByRole("link", { name: "Daftar Kota" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Jebakan Malam" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Bilasan Hujan" })).toBeInTheDocument();

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toContain(bundle.overview.cities[0].city_name);
    expect(h1.textContent).toContain("ambang harian WHO");

    expect(
      screen.getByRole("heading", { name: /Ringkasan Eksekutif: Aksi Operasional & Kebijakan/i }),
    ).toBeInTheDocument();

    // Zero em dashes anywhere in Bahasa Indonesia rendered DOM (antislop R-02)
    expect(container.textContent).not.toContain("—");

    // Pipeline drawer also renders in Bahasa Indonesia
    fireEvent.click(screen.getByRole("button", { name: /Buka panel kesegaran pipeline/i }));
    expect(screen.getByRole("dialog")).toHaveTextContent(/Kesehatan Pipeline & Lineage Data/i);
    fireEvent.keyDown(window, { key: "Escape" });

    // Keyboard ArrowLeft switches back to English
    fireEvent.keyDown(idRadio, { key: "ArrowLeft" });
    expect(enRadio).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("iai-locale")).toBe("en");
  });
});
