"use client";

import { useEffect, useRef, useState } from "react";
import type { PipelineStatusPayload, ServingMeta } from "@/lib/types";
import { formatUtcToWib } from "@/lib/format";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  pipelineStatus: PipelineStatusPayload;
  servingMeta: ServingMeta;
  onOpenStatus: (triggerEl: HTMLButtonElement | null) => void;
}

const NAV_LINKS = [
  { href: "#ledger", label: "City Ledger" },
  { href: "#trapping", label: "Night Trapping" },
  { href: "#washout", label: "Rain Washout" },
  { href: "#signatures", label: "Signatures" },
  { href: "#brief", label: "Safe Windows & Brief" },
] as const;

export function Header({ pipelineStatus, servingMeta, onOpenStatus }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const statusTriggerRef = useRef<HTMLButtonElement | null>(null);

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
              <span className="block text-xs text-[var(--ink-secondary)]">
                Urban Air Quality &amp; Extreme Weather Observatory
              </span>
            </a>
          </div>

          <div className="flex items-center gap-2">
            <button
              ref={statusTriggerRef}
              type="button"
              onClick={() => onOpenStatus(statusTriggerRef.current)}
              className="control-outline flex min-h-[44px] items-center gap-2 rounded-sm px-3 py-2 text-left text-xs text-[var(--ink-primary)]"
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
              <span className="sm:hidden">Status</span>
              <span className="sr-only">
                Open pipeline freshness and data quality lineage drawer. Serving mode:{" "}
                {servingMeta.mode}.
              </span>
            </button>

            <ThemeToggle />

            <button
              ref={menuTriggerRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-sheet"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="control-outline min-h-[44px] min-w-[44px] rounded-sm px-3 py-2 text-xs font-medium text-[var(--ink-primary)] md:hidden"
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
          </div>
        </div>

        <nav
          aria-label="Primary report sections"
          className="mt-3 hidden items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 md:flex"
        >
          <ul className="flex flex-wrap items-center gap-5 text-sm font-medium">
            {NAV_LINKS.map((item) => (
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
            {pipelineStatus.window_start_date} to {pipelineStatus.window_end_date} (15 cities)
          </p>
        </nav>

        {menuOpen && (
          <nav
            id="mobile-nav-sheet"
            aria-label="Mobile report sections"
            className="surface-panel mt-3 rounded-sm p-3 md:hidden"
          >
            <ul className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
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
              Window: {pipelineStatus.window_start_date} to {pipelineStatus.window_end_date}
            </p>
          </nav>
        )}
      </div>
      <div className="editorial-rule" />
    </header>
  );
}
