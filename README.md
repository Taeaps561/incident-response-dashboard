<div align="center">
  <img src="./public/logo.png" alt="Cyber Security Suan Dusit University" width="90" />
  <h1>Incident Response Dashboard</h1>
  <p>
    <strong>Security Detection, Alert Triage &amp; Incident Case Management Platform</strong>
  </p>
  <p>
    Built with Next.js (App Router), TypeScript, Tailwind CSS, TanStack Table v9, and Recharts — supporting <strong>Wazuh SIEM/EDR</strong> and <strong>Suricata IDS</strong> telemetry with bilingual (<strong>TH / EN</strong>) support.
  </p>
</div>

---

## Overview

**Incident Response Dashboard** is a web-based Security Operations &amp; Incident Response (IR) platform designed around the **NIST / CSIRT Incident Lifecycle** (`Open` → `In progress` → `Contained` → `Closed / PIR`). It separates real-time detection triage from structured case management and entity risk analysis.

### Key Capabilities

- **Detection &amp; Case Overview**
  - **Alerts Summary:** Interactive status distribution (`Open`, `Acknowledged`, `Closed`) broken down by severity (`Critical`, `High`, `Medium`, `Low`) with hover inspection and click-to-filter drilldowns.
  - **Cases Summary:** Incident lifecycle distribution across active triage, investigation, containment, and post-incident review.
  - **Detection Source Breakdown:** Aggregated open alerts across `Wazuh`, `Suricata`, and correlated `Wazuh + Suricata` detections.
  - **Host &amp; User Risk Profiling:** Entity-level severity breakdown and accumulated risk scoring (`0–100`) with endpoint isolation and account suspension controls.

- **Interactive Investigation Flyouts (`<dialog>`)**
  - **Case Detail Panel:** Transition incident lifecycle stages, track interactive **Response Playbook** checklists, copy **IOCs**, trigger simulated **SOAR Active Response** containment, and log entries to the **Incident Timeline**.
  - **Alert Detail Panel:** Inspect **MITRE ATT&amp;CK** tactic/technique mappings, view raw **Wazuh / Suricata JSON** event payloads, acknowledge/close alerts, or escalate directly into a new incident case.

- **High-Density Triage Queue**
  - Powered by **TanStack Table v9** with multi-column sorting (`Severity`, `Events`), real-time search, engine/severity filtering, and a **Recharts** hourly alert volume histogram.

- **Wazuh &amp; Suricata Backend Connector (`/api/incidents`)**
  - Supports live ingestion from **Wazuh Indexer (OpenSearch API)** and **Suricata `eve.json`** logs via environment variables, with automatic fallback to realistic correlated telemetry when offline.

---

## Screenshots

### Detection &amp; Response Overview
![Incident Response Dashboard Overview](./docs/screenshots/dashboard-overview.png)

<details>
<summary>View Full-Page Dashboard Screenshot</summary>

![Incident Response Dashboard Full Page](./docs/screenshots/dashboard-full.png)

</details>

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router) + React 19 + TypeScript |
| **Styling** | Tailwind CSS v4 (`IBM Plex Sans Thai`, `Inter`, `Geist Mono`) |
| **Data Grid** | TanStack Table v9 (`@tanstack/react-table`) |
| **Visualization** | Recharts &amp; Custom Accessible SVG |
| **SIEM / IDS Integration** | Wazuh Indexer API + Suricata EVE JSON (`/api/incidents`) |

---

## Project Structure

```text
src/
├── app/
│   ├── api/incidents/route.ts    # Wazuh Indexer & Suricata EVE JSON connector + fallback
│   ├── globals.css               # Design tokens, focus rings & tabular-nums utilities
│   ├── layout.tsx                # Root layout, fonts (TH/EN) & metadata
│   └── page.tsx                  # Main Dashboard & state orchestration
├── components/
│   ├── AlertsSummaryCard.tsx     # Interactive alert status donut rings
│   ├── CasesSummaryCard.tsx      # Case lifecycle distribution bar chart
│   ├── OverviewTables.tsx        # Detection source, Cases SLA & Host/User risk tables
│   ├── AlertAndEntityFlyout.tsx  # Alert raw JSON & Entity risk context drawers
│   ├── CaseDetailFlyout.tsx      # Incident lifecycle, Playbook & Timeline drawer
│   ├── SubViews.tsx              # TanStack Table triage queue & Create Case modal
│   └── EuiPrimitives.tsx         # Accessible native <dialog>, tooltips & UI primitives
├── data/
│   └── enterpriseMock.ts         # Correlated Wazuh + Suricata dataset (TH/EN)
├── lib/
│   ├── i18n.tsx                  # Bilingual dictionary & context (TH default / EN)
│   └── utils.ts                  # Classname merge helper
└── types/
    └── ir.ts                     # TypeScript interfaces for Alerts, Cases & Entities
```

---

## Getting Started

### 1. Install Dependencies &amp; Run Development Server

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 2. Optional: Connect Live Wazuh / Suricata Feed

Copy `.env.example` to `.env.local` and configure your lab endpoints:

```env
# Wazuh Indexer (OpenSearch API)
WAZUH_INDEXER_URL=https://192.168.56.10:9200
WAZUH_INDEXER_USER=admin
WAZUH_INDEXER_PASSWORD=your_password

# Local or mounted Suricata EVE JSON log
SURICATA_EVE_PATH=./sample-logs/eve.json
```

---

<div align="center">
  <sub>Developed by <strong>Cyber Security, Suan Dusit University</strong> (คณะความมั่นคงปลอดภัยไซเบอร์ ม.สวนดุสิต)</sub>
</div>
