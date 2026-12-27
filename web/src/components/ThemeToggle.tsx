"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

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
          ? `Switch to ${theme === "dark" ? "light" : "dark"} theme`
          : "Toggle light or dark theme"
      }
      className="control-outline min-h-[44px] min-w-[44px] rounded-sm px-3 py-2 text-xs font-medium text-[var(--ink-primary)]"
    >
      {mounted ? (theme === "dark" ? "Light paper" : "Dark slate") : "Theme"}
    </button>
  );
}
