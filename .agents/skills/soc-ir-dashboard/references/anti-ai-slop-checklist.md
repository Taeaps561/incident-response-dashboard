# Anti-"AI Slop" & SOC Accessibility Audit Checklist

Run every new or modified screen through these deterministic checks before presenting work:

## 1. Visual "AI Slop" Anti-Patterns (Must Be ZERO)
- [ ] **No gratuitous gradients**: No purple/indigo/teal decorative gradients on backgrounds, buttons, or text (`bg-gradient-to-r from-indigo-500...` is forbidden).
- [ ] **No glowing shadows**: No colored blur glows (`shadow-lg shadow-sky-500/20`) on cards. Use `1px` borders instead.
- [ ] **No oversized border radii**: Cards use `rounded-md` or `rounded-lg` (`6px–8px`), badges use `rounded` (`4px`). Never `rounded-2xl` or `rounded-3xl` for dashboard panels.
- [ ] **No card-in-card padding bloat**: Never wrap stat boxes inside 3 layers of padded bordered containers. Use clean `divide-x` / `divide-y` or compact table rows.
- [ ] **No emoji clutter**: Zero emojis (`🚨`, `🛡️`, `🔥`, `✅`) in UI chrome, headers, buttons, or table cells.
- [ ] **No fake inconsistent numbers**: Totals in KPI headers/donuts must mathematically equal the sum of the underlying filtered records.

## 2. Typography & Alignment Checks
- [ ] All numeric counters, percentages, SLA timers, alert counts, and risk scores include `tabular-nums`.
- [ ] All IPs, hashes, ports, rule IDs, MITRE technique IDs, hostnames, and CLI strings use `font-mono`.
- [ ] Numeric columns or action columns in tables align consistently; long rule/case titles truncate cleanly or wrap without breaking column widths.

## 3. Accessibility & Contrast Checks (WCAG AA)
- [ ] **Severity Medium (Yellow/Gold)**: Never render yellow text (`#eab308` / `#d6bf57`) on a white background. Use a colored dot indicator next to dark text (`#343741`) in light mode, or amber-300 on amber-950/60 in dark mode.
- [ ] **Interactive Targets**: Every clickable table cell, donut ring, bar segment, and icon-only button (`Close X`) has `cursor-pointer`, visible hover feedback, and `aria-label` or `title`.
- [ ] **Flyout Keyboard & Backdrop Usability**: Slide-over drawers clearly separate from the underlying table via border + subtle backdrop dim and provide an explicit close button.
