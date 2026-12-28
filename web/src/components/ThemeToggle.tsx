"use client";

import { useEffect, useState } from "react";
import { MESSAGES, type Locale } from "@/lib/i18n";

interface ThemeToggleProps {
  locale?: Locale;
}

export function ThemeToggle({ locale = "en" }: ThemeToggleProps) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);
  const t = MESSAGES[locale];

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(current === "dark" ? "dark" : "light");
    setMounted(true);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("iai-theme", next);
    } catch {
      // Ignore storage quota or privacy-mode exceptions
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={theme === "dark"}
      aria-label={
        mounted
          ? theme === "dark"
            ? t.themeAriaToLight
            : t.themeAriaToDark
          : t.themeFallback
      }
      className="control-outline min-h-[44px] min-w-[44px] rounded-sm px-2.5 py-2 text-xs font-medium text-[var(--ink-primary)] sm:px-3"
    >
      {mounted ? (theme === "dark" ? t.themeLight : t.themeDark) : t.themeFallback}
    </button>
  );
}
