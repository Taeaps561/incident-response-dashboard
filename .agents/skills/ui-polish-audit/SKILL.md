---
name: ui-polish-audit
description: >-
  Audit and polish frontend components to eliminate generic AI aesthetics ("AI slop"),
  enforce high-density Tailwind CSS + shadcn/ui patterns, calibrate spacing and
  typography, build crisp Recharts visualizations and TanStack Tables, and verify
  WCAG AA contrast. Activate when asked to polish UI, make a website look less
  AI-generated, add charts/tables, or audit UX/accessibility.
---

# High-Density UI Polish & Anti-"AI Slop" Skill

Use this workflow whenever building or refining data-heavy web interfaces so they look engineered by a senior product design team.

## Step 1: Establish Design Tokens Before Writing JSX
1. Lock a **4-level surface hierarchy**: `canvas` → `panel` → `subtle-header/hover` → `elevated-flyout`.
2. Lock a **strict neutral scale** + **semantic status palette** (never invent ad-hoc Tailwind colors mid-component).
3. Pair **1 clean geometric sans** (`Inter` / `Geist`) for prose/labels with **1 monospace** (`Geist Mono` / `JetBrains Mono`) + `tabular-nums` for metrics, IDs, and timestamps.

## Step 2: High-Density Component Rules (`Tailwind CSS` + `shadcn/ui` ethos)
- Use `cn()` (`src/lib/utils.ts` combining `clsx` + `tailwind-merge`) for composable component variants.
- Prefer **1px borders (`border`)** over heavy drop shadows to separate regions.
- Keep control heights consistent (`h-8` / `32px` for compact toolbar selects, inputs, and buttons in enterprise apps).
- Replace repetitive multi-button clutter in table rows with clean primary links + compact action triggers.

## Step 3: Data Visualization (`recharts`) & Data Grids (`@tanstack/react-table`)
- **Charts (`recharts`)**:
  - Remove chart junk: set `tickLine={false}`, `axisLine={false}`, subtle horizontal/vertical dashed gridlines (`strokeDasharray="3 3"`), and custom compact tooltips matching the app border/surface tokens.
  - Use intentional, domain-accurate chart types: stacked bar/area for alert volume over time, horizontal bar for ranked MITRE tactics or case stages, multi-segment ring for status/severity split.
- **Tables (`@tanstack/react-table` v9)**:
  - Use `tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel(), sortFns: { basic: sortFn_basic, alphanumeric: sortFn_alphanumeric } })`, `createColumnHelper`, and `useTable` for multi-column triage queues (sortable Timestamp, Severity, Risk Score, Alert Count).
  - Keep headers `11px–12px` semibold/bold with crisp bottom border and subtle row hover state.

## Step 4: Post-Build Polish Pass (Impeccable Audit)
1. **Scan & Strip**: Delete decorative gradients, unnecessary wrapper `<div>` borders, redundant subtitles, and marketing buzzwords.
2. **Alignment & Rhythm**: Verify consistent vertical rhythm (`space-y-4`, `gap-4`) and verify numbers use `tabular-nums`.
3. **Contrast Verification**: Check badge text/background pairs for `>= 4.5:1` WCAG AA readability in the active theme.
