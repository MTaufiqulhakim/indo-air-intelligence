# DESIGN.md — Indonesia Air Intelligence

## Identity & Design Read

> Reading this as: Editorial environmental intelligence broadsheet and interactive analytical report for technical recruiters, data teams, and urban policy readers, in a Warm Archival Field-Atlas editorial style, dial **ENERGY 2 / RHYTHM 3 / MOTION 1**.

- **Product Name:** Indonesia Air Intelligence
- **Subline:** Urban Air Quality & Extreme Weather Observatory
- **Wordmark:** Typographic broadsheet masthead in `Newsreader` display serif. No invented mascot, generic icon mark, or stock illustration.
- **Identity Motif:** Double horizontal broadsheet rules (`2px solid` primary ink rule over `1px solid` hairline rule, 3px gap) framing the masthead and major analytical dispatches, paired with tabular monospace telemetry.
- **Dials:**
  - `ENERGY 2`: Authoritative editorial contrast with one deliberate laterite terracotta accent.
  - `RHYTHM 3`: Distinct asymmetric section compositions driven by each analytical artifact (asymmetric 5/7 lead dispatch + archipelago map; sortable ledger + drilldown timeline; 4/8 diurnal trapping narrative + curve; full-width rain washout event study; 7/5 signature scatter + archetype table; 24-hour heatstrip matrix + 3-column executive brief).
  - `MOTION 1`: Subtle 150ms hover, active, and focus state transitions only. Zero endless loops, zero pulsing dots, zero scroll-jacking. All transitions disabled under `prefers-reduced-motion: reduce`.

## WCAG AA Verified Color System

All text pairings verified via `antislop-human/contrast-check.py` to exceed WCAG AA normal text (4.5:1) and non-text UI boundaries (3.0:1).

### Light Mode (Default: Warm Newsprint & Volcanic Slate)

| Role | Token | Hex | Verified Contrast |
|---|---|---|---|
| Canvas background | `--bg-canvas` | `#F7F4EE` | Base |
| Elevated surface | `--bg-surface` | `#EFEAE0` | Surface |
| Chart plot fill | `--bg-plot` | `#FFFFFF` | High-legibility data plot |
| Primary ink | `--ink-primary` | `#17191C` | 16.05:1 on canvas |
| Secondary ink | `--ink-secondary` | `#4A4F57` | 7.51:1 on canvas / 6.88:1 on surface |
| Hairline divider | `--border-subtle` | `#D6CFC2` | Structural rule |
| Control border | `--border-control` | `#6B655B` | 5.26:1 on canvas |
| Deliberate accent | `--accent` | `#B8421B` | 4.99:1 on canvas / 4.57:1 on surface |
| Accent button ink | `--accent-ink` | `#FFFFFF` | 5.48:1 on accent |
| Data: Within WHO (`<= 15 ug/m3`) | `--data-clean` | `#1B6B50` | 5.86:1 on canvas / 5.36:1 on surface |
| Data: Elevated (`15-35 ug/m3`) | `--data-elevated` | `#8A4F00` | 5.98:1 on canvas / 5.48:1 on surface |
| Data: Severe (`> 35 ug/m3`) | `--data-severe` | `#B8421B` | 4.99:1 on canvas / 4.57:1 on surface |
| Data: Monsoon rain | `--data-rain` | `#1D5B82` | 6.66:1 on canvas / 6.10:1 on surface |

### Dark Mode (Toggle: Nocturnal Inversion Slate)

| Role | Token | Hex | Verified Contrast |
|---|---|---|---|
| Canvas background | `--bg-canvas` | `#121518` | Base |
| Elevated surface | `--bg-surface` | `#1B2026` | Surface |
| Chart plot fill | `--bg-plot` | `#161A20` | High-legibility dark plot |
| Primary ink | `--ink-primary` | `#F0ECE4` | 15.55:1 on canvas |
| Secondary ink | `--ink-secondary` | `#B4B0A8` | 8.48:1 on canvas / 7.58:1 on surface |
| Hairline divider | `--border-subtle` | `#2E353E` | Structural rule |
| Control border | `--border-control` | `#8C949E` | 5.97:1 on canvas |
| Deliberate accent | `--accent` | `#E8764F` | 6.23:1 on canvas / 5.57:1 on surface |
| Accent button ink | `--accent-ink` | `#121518` | 6.23:1 on accent |
| Data: Within WHO (`<= 15 ug/m3`) | `--data-clean` | `#4CC298` | 8.27:1 on canvas / 7.40:1 on surface |
| Data: Elevated (`15-35 ug/m3`) | `--data-elevated` | `#E6A832` | 8.73:1 on canvas / 7.81:1 on surface |
| Data: Severe (`> 35 ug/m3`) | `--data-severe` | `#E8764F` | 6.23:1 on canvas / 5.57:1 on surface |
| Data: Monsoon rain | `--data-rain` | `#63AEE0` | 7.56:1 on canvas / 6.76:1 on surface |

## Typography

- **Display & Section Headlines:** `Newsreader` (serif) for authoritative broadsheet hierarchy. Fluid scale via `clamp()`.
- **Body, Navigation, Labels:** `IBM Plex Sans` (sans-serif) for analytical readability across long-form briefs and UI controls.
- **Tabular Telemetry:** `IBM Plex Mono` (`font-variant-numeric: tabular-nums`) strictly for aligned table values, coordinates, and UTC/WIB timestamps. Never used as large decorative headings.

## Hard Editorial & Accessibility Locks

- **Zero em dashes (`—`)** in UI copy, chart labels, Executive Brief prose, or README prose. Use periods, commas, colons, or parentheses.
- **Zero fabricated metrics or buzzwords:** Every figure on screen traces directly to DuckDB Gold marts exported from real Open-Meteo API data.
- **Zero decorative status dots:** The single static dot marks live Pipeline Freshness state with a concrete timestamp, with no pulse or glow.
- **No eyebrow pill above H1:** Lead headline speaks directly.
- **Responsive reflow (3 states):** Phone (`< 768px`, card-list ledger + labeled `Menu` sheet + >= 44x44px touch targets + zero page horizontal overflow), Tablet (`768px-1023px`, 2-column intermediate balance), Desktop (`>= 1024px`, full asymmetric broadsheet grids).
- **Full keyboard accessibility:** Visible `:focus-visible` outlines (`>= 3:1` contrast), native `<button>` and `<a href>`, `cursor: pointer` on enabled controls, Escape closes drawers/sheets and restores focus to trigger.
