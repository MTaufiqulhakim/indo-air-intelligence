import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import path from "node:path";
import { loadDashboardBundle } from "@/lib/data";
import { DashboardClient } from "../DashboardClient";

const LOCAL_DATA_DIR = path.resolve(process.cwd(), "public", "data");

describe("Bilingual EN / ID switcher and theme labels", () => {
  it("switches UI, dynamic Executive Brief, Pipeline Drawer, and theme button labels cleanly", async () => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    const bundle = await loadDashboardBundle({ localDir: LOCAL_DATA_DIR });
    const { container } = render(<DashboardClient bundle={bundle} />);

    const enRadio = screen.getByRole("radio", { name: /English/i });
    const idRadio = screen.getByRole("radio", { name: /Bahasa Indonesia/i });

    expect(enRadio).toHaveAttribute("aria-checked", "true");
    expect(idRadio).toHaveAttribute("aria-checked", "false");

    // English theme toggle reads exact "Dark" in light mode and "Light" in dark mode
    const themeBtn = screen.getByRole("button", { name: /Switch to dark theme/i });
    expect(themeBtn.textContent).toBe("Dark");
    fireEvent.click(themeBtn);
    expect(themeBtn.textContent).toBe("Light");
    fireEvent.click(themeBtn);
    expect(themeBtn.textContent).toBe("Dark");

    // Switch to Bahasa Indonesia
    fireEvent.click(idRadio);

    expect(idRadio).toHaveAttribute("aria-checked", "true");
    expect(enRadio).toHaveAttribute("aria-checked", "false");
    expect(document.documentElement.lang).toBe("id");
    expect(localStorage.getItem("iai-locale")).toBe("id");

    // Indonesian theme toggle reads exact "Gelap" in light mode and "Terang" in dark mode
    expect(themeBtn.textContent).toBe("Gelap");
    fireEvent.click(themeBtn);
    expect(themeBtn.textContent).toBe("Terang");
    fireEvent.click(themeBtn);
    expect(themeBtn.textContent).toBe("Gelap");

    // Natural Indonesian navigation, H1 lead headline, Executive Brief, and Pipeline Drawer
    expect(screen.getByRole("link", { name: "Daftar Kota" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Polusi Malam Hari" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dampak Hujan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sumber Emisi" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Jam Aman & Kebijakan" })).toBeInTheDocument();

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toContain(bundle.overview.cities[0].city_name);
    expect(h1.textContent).toContain("batas harian WHO");

    expect(
      screen.getByRole("heading", { name: /Ringkasan Eksekutif & Rekomendasi Aksi/i }),
    ).toBeInTheDocument();

    // Zero em dashes anywhere in Bahasa Indonesia rendered DOM (antislop R-02)
    expect(container.textContent).not.toContain("—");

    // Pipeline drawer renders in natural Bahasa Indonesia
    fireEvent.click(screen.getByRole("button", { name: /Buka panel status pipeline/i }));
    expect(screen.getByRole("dialog")).toHaveTextContent(/Status Pipeline & Kualitas Data/i);
    fireEvent.keyDown(window, { key: "Escape" });

    // Keyboard ArrowLeft switches back to English
    fireEvent.keyDown(idRadio, { key: "ArrowLeft" });
    expect(enRadio).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("iai-locale")).toBe("en");
  });
});
