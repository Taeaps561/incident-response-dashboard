---
name: soc-ir-dashboard
description: >-
  Design, build, refactor, and audit Enterprise SOC / CSIRT Incident Response (IR)
  Dashboards on Next.js + Tailwind CSS without generic "AI slop" aesthetics. Activate
  whenever creating or modifying security dashboards, alert triage queues, incident
  case views, KPI strips, SIEM/IDS visualizations, flyout drawers, or Wazuh/Suricata
  data integrations.
---

# Enterprise SOC & Incident Response Dashboard Skill

Follow these strict production standards when building or updating any UI, chart, table, or API in this Incident Response Dashboard project so the result matches real enterprise platforms (**Elastic Security**, **Splunk ES**, **CrowdStrike Falcon**, **Netflix Dispatch**) rather than generic AI-generated templates.

---

## 1. Visual Surface & Anti-"AI Slop" Rules

Choose ONE cohesive surface profile per view and never mix decorative consumer SaaS tropes:

### Profile A: Command Center Dark (Dark Slate / Zinc)
- **Canvas & Surfaces**: Base `#09090b` (`zinc-950`) or `#020617` (`slate-950`); elevated panels `#0f172a` (`slate-900`) or `#18181b` (`zinc-900`).
- **Borders**: Crisp `1px` hairline borders (`border-slate-800` / `border-zinc-800`).
- **Zero Glow / Zero Blur Slop**: Never use neon drop-shadows (`shadow-cyan-500/20`), purple-to-blue hero gradients, glassmorphic rainbow blobs, or `rounded-3xl` cards. Stick to `rounded-md` or `rounded-lg` (`6px–8px`).

### Profile B: Elastic Security EUI Light (Enterprise Analyst Light)
- **Canvas & Surfaces**: Canvas `#f7f8fc`, cards `#ffffff`, subtle header fill `#fbfcfe`.
- **Borders**: `1px solid #e3e8f0` (card border) and `#d3dae6` (control/table header border), max shadow `0 1px 2px rgba(16,24,40,0.04)`.
- **Interactive Links & Actions**: Actionable identifiers use `#006bb4` hover-underline; utility buttons use soft `#e6f1fa` fill with `#006bb4` text.

### Compact High-Density Spacing (`shadcn/ui` + Tailwind Discipline)
- Keep card padding compact (`p-4` or `px-5 py-4`), table row padding tight (`py-2` to `py-2.5`), and grid gaps restrained (`gap-3` or `gap-4`).
- Never nest thick padded cards inside padded cards ("card-in-card bloat"). Use hairline dividers (`divide-y`) inside panels instead.
- Never place emojis in headings, KPI labels, severity badges, or table headers. Use crisp `14px–16px` `lucide-react` stroke icons only where they aid scanning.

---

## 2. Strict Semantic Color Discipline

Vivid color is **exclusively reserved for operational signal** — never for decoration:

| Signal Category | Critical | High | Medium | Low | Neutral / Closed |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Elastic / Light Hex** | `#bd271e` | `#d6601e` | `#d6bf57` | `#209280` | `#69707d` / `#d6dce8` |
| **Dark Command Hex** | `#ef4444` | `#f97316` | `#eab308` | `#10b981` | `#71717a` / `#27272a` |

- **Incident Lifecycle Statuses** must always represent the 4 real CSIRT stages:
  1. `Open` / `New` (Unassigned / Alert Triage)
  2. `In progress` / `Investigating` (Active Analysis)
  3. `Contained` (Host Isolated / IOC Blocked — awaiting eradication)
  4. `Closed` (Resolved + Post-Incident Review / PIR)
- **Accessibility & Contrast (WCAG AA)**:
  - Body text must maintain `>= 4.5:1` contrast against its surface; muted metadata labels must maintain `>= 3.5:1`.
  - Never put yellow/amber text directly on white (`#ffffff`) or bright text on pale yellow; pair severity dots (`h-2 w-2 rounded-full`) with dark/light high-contrast text labels, or use tinted badge backgrounds with dark/saturated text.

---

## 3. Typography & Technical Telemetry Formatting

All technical values MUST use **Monospace (`font-mono`)** and **`tabular-nums`** (`tabular-nums` utility class) so columns and live counters never jitter horizontally:

- **Apply `font-mono tabular-nums` to**:
  - IPv4 / IPv6 addresses, CIDR blocks, Ports (`185.220.101.42:4443`)
  - File hashes (`SHA256`, `MD5`, `JA3`), CVEs, Wazuh Rule IDs (`WZ-5712`), Suricata SIDs (`SID-2028401`)
  - MITRE ATT&CK IDs (`T1110.001`, `T1059.001`)
  - Hostnames (`prod-web-gw-01`), usernames (`deploy_admin`), file paths (`/etc/sudoers`), CLI commands
  - Timestamps, SLA countdowns (`14m`), MTTA / MTTR, Risk Scores (`94/100`), and Alert counts

---

## 4. Mandatory Information Architecture & Component Stack

1. **Top KPI / Summary Strip**:
   - Surface actionable SOC metrics (`Active Critical`, `Open / Acknowledged / Closed Alerts`, `Case Lifecycle Distribution`, `MTTA / MTTR`, `SLA Compliance`) + Time-range selector (`24h / 7d / 30d / 90d`) + Data Source health indicator (`Live Wazuh/Suricata` vs. `Simulation Fallback`).
2. **Center Analytical Charts (`recharts` / Custom Crisp SVG) & Triage Tables (`@tanstack/react-table`)**:
   - Choose charts strictly matching data semantics: Time-series area/bar for alert spikes, multi-segment donut or horizontal bar for severity/stage distribution, and MITRE tactic breakdowns. Hide noisy chart chrome (no 3D, no heavy gridlines).
   - Use `@tanstack/react-table` for multi-column Alert Triage / Case Queues supporting sorting, column filtering (`Severity`, `Status`, `Source Engine`), search, and compact row actions (`Ack`, `Contain`, `Escalate to Case`).
3. **Right-Hand Slide-Over Flyout Drawer (Zero Page Reload)**:
   - Clicking any Case, Rule, Host, or User opens a right-side Flyout (`max-w-xl` or `max-w-2xl`) containing:
     - Lifecycle stage transition controls
     - MITRE ATT&CK tactic/technique context & Entity Risk Score (`0–100`)
     - Copyable IOC chips + Raw Wazuh/Suricata JSON telemetry preview
     - Interactive **Response Playbook Checklist** & live **Incident Audit Timeline**
4. **Resilient SIEM/IDS Backend Route (`/api/incidents`)**:
   - Always support live environment connectors (`WAZUH_INDEXER_URL`, `SURICATA_EVE_PATH`) with short timeouts (`AbortSignal.timeout`) and automatic, zero-crash fallback to realistic correlated enterprise datasets.

---

## 5. Pre-Delivery Audit

Before finishing any UI task, run through the checklist in [anti-ai-slop-checklist.md](./references/anti-ai-slop-checklist.md) and verify `npm run build` passes cleanly.
