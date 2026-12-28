"use client";

import type { KeyboardEvent } from "react";
import type { Locale } from "@/lib/i18n";

interface LanguageToggleProps {
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
}

export function LanguageToggle({ locale, onChangeLocale }: LanguageToggleProps) {
  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      onChangeLocale(locale === "en" ? "id" : "en");
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      onChangeLocale(locale === "id" ? "en" : "id");
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={locale === "id" ? "Pilihan bahasa" : "Language switcher"}
      className="inline-flex overflow-hidden rounded-sm border border-[var(--border-control)]"
    >
      <button
        type="button"
        role="radio"
        aria-checked={locale === "en"}
        aria-label="English"
        onClick={() => onChangeLocale("en")}
        onKeyDown={handleKeyDown}
        className={`font-telemetry min-h-[44px] min-w-[44px] px-2.5 py-2 text-xs font-semibold transition-colors ${
          locale === "en"
            ? "bg-[var(--accent)] text-[var(--accent-ink)]"
            : "bg-transparent text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={locale === "id"}
        aria-label="Bahasa Indonesia"
        onClick={() => onChangeLocale("id")}
        onKeyDown={handleKeyDown}
        className={`font-telemetry min-h-[44px] min-w-[44px] border-l border-[var(--border-control)] px-2.5 py-2 text-xs font-semibold transition-colors ${
          locale === "id"
            ? "bg-[var(--accent)] text-[var(--accent-ink)]"
            : "bg-transparent text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
        }`}
      >
        ID
      </button>
    </div>
  );
}
