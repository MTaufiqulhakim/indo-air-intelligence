"use client";

import { useEffect, useRef, useState } from "react";
import type { PipelineStatusPayload, ServingMeta } from "@/lib/types";
import { formatUtcToWib } from "@/lib/format";
import { MESSAGES, type Locale } from "@/lib/i18n";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageToggle } from "./LanguageToggle";

interface HeaderProps {
  pipelineStatus: PipelineStatusPayload;
  servingMeta: ServingMeta;
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  onOpenStatus: (triggerEl: HTMLButtonElement | null) => void;
}

export function Header({
  pipelineStatus,
  servingMeta,
  locale,
  onChangeLocale,
  onOpenStatus,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const statusTriggerRef = useRef<HTMLButtonElement | null>(null);
  const t = MESSAGES[locale];

  const navLinks = [
    { href: "#ledger", label: t.nav.ledger },
    { href: "#trapping", label: t.nav.trapping },
    { href: "#washout", label: t.nav.washout },
    { href: "#signatures", label: t.nav.signatures },
    { href: "#brief", label: t.nav.brief },
  ] as const;

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const testsClean =
    pipelineStatus.dbt_tests_total > 0 &&
    pipelineStatus.dbt_tests_passed === pipelineStatus.dbt_tests_total;

  return (
    <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <a href="#top" className="block">
              <span className="font-editorial block text-xl font-semibold tracking-tight sm:text-2xl">
                Indonesia Air Intelligence
              </span>
              <span className="block text-xs text-[var(--ink-secondary)]">{t.brandSubtitle}</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageToggle locale={locale} onChangeLocale={onChangeLocale} />

            <button
              ref={statusTriggerRef}
              type="button"
              onClick={() => onOpenStatus(statusTriggerRef.current)}
              className="control-outline flex min-h-[44px] items-center gap-2 rounded-sm px-2.5 py-2 text-left text-xs text-[var(--ink-primary)] sm:px-3"
            >
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: testsClean ? "var(--data-clean)" : "var(--data-elevated)",
                }}
              />
              <span className="font-telemetry hidden sm:inline">
                {formatUtcToWib(pipelineStatus.last_run_utc)}
              </span>
              <span className="sm:hidden">{t.statusShort}</span>
              <span className="sr-only">
                {t.statusAriaPrefix} {t.servingModeAria}: {servingMeta.mode}.
              </span>
            </button>

            <ThemeToggle locale={locale} />

            <button
              ref={menuTriggerRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-sheet"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="control-outline min-h-[44px] min-w-[44px] rounded-sm px-3 py-2 text-xs font-medium text-[var(--ink-primary)] md:hidden"
            >
              {menuOpen ? t.menuClose : t.menuOpen}
            </button>
          </div>
        </div>

        <nav
          aria-label={t.navAriaPrimary}
          className="mt-3 hidden items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 md:flex"
        >
          <ul className="flex flex-wrap items-center gap-5 text-sm font-medium">
            {navLinks.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="inline-block py-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="font-telemetry text-xs text-[var(--ink-secondary)]">
            {pipelineStatus.window_start_date} {t.toWord} {pipelineStatus.window_end_date} (
            {t.windowSuffixCities})
          </p>
        </nav>

        {menuOpen && (
          <nav
            id="mobile-nav-sheet"
            aria-label={t.navAriaMobile}
            className="surface-panel mt-3 rounded-sm p-3 md:hidden"
          >
            <ul className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-sm px-3 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-canvas)]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="font-telemetry mt-2 border-t border-[var(--border-subtle)] px-3 pt-2 text-xs text-[var(--ink-secondary)]">
              {t.windowLabelMobile}: {pipelineStatus.window_start_date} {t.toWord}{" "}
              {pipelineStatus.window_end_date}
            </p>
          </nav>
        )}
      </div>
      <div className="editorial-rule" />
    </header>
  );
}
