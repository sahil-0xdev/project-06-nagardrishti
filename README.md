# NagarDrishti (नगरदृष्टि) — Smart Civic Infrastructure OS for Uttar Pradesh

> **Hack Uttar Pradesh Submission — Track:** *Spatial Web & Smart Civic Infrastructure*

NagarDrishti is a bilingual (**English + हिन्दी**) civic-services demonstration for four Uttar Pradesh cities (**Lucknow, Varanasi, Kanpur, Prayagraj**). It combines locally stored citizen reports, **DBSCAN hotspot clustering**, **capacity-aware 2-opt waste route optimization**, simulated fleet and drone telemetry, and a **Web Crypto SHA-256 tamper-evident civic audit ledger** in a zero-backend web app deployable on **GitHub Pages**.

**Deployment and data scope:** This is a browser-only demo, not an official government service. It has no connected municipal backend, authentication, live city feed, verified public support contact, citizen rating collection, or cross-device sync. Seeded reports, wards, bins, fleet and forecasts are demonstration data. Reports entered by a visitor remain in that browser's local storage; do not use the site for real emergency or government submissions.

---

## What's New (Hackathon v2 features)

### 1) Civic Risk Score (rule-based demo estimate)
- Demonstration rainfall, stored complaints, drainage condition indicators, and hotspot history combine karke **next 24–72h risk score** nikalta hai; this is a deterministic heuristic, not a trained model or live weather forecast.
- Map par **risk zones** (color-coded) dikhata hai with probability + estimated complaints.
- Suggested preventive action (Hindi/English), e.g. *"Rainfall risk is elevated. Review the Charbagh drainage reports and consider a crew check."*
- **Pre-deploy** action ko SHA-256 audit ledger me log kiya jata hai.

### 2) Photo Check (before/after comparison)
- Worker resolve karne ke liye **after-repair photo** upload karta hai.
- In-browser image-signal comparison (luma, edge/texture, colorfulness) returns a **visual similarity check** and reason; it does not establish that a repair is genuine.
- Missing before photos, near-identical images, or low-change comparisons cause the ticket to reopen for manual inspection (ledger: `TICKET_REOPENED`).
- Citizen ko **"Citizen confirm fix"** option milta hai; confirmation bhi ledger me seal hoti hai.
- Sab actions (`PROOF_VERIFIED` / `TICKET_REOPENED` / `RISK_PREDICTED`) tamper-evident SHA-256 chain me recorded.

## Key Capabilities

1. **Multi-City Interactive GIS Command Center** (`Leaflet` + `OpenStreetMap` tiles with CSS dark-mode styling)
   - Live city switching across **Lucknow**, **Varanasi**, **Kanpur**, and **Prayagraj** with authentic wards, fleet depots, waste-processing plants, IoT smart bins, and geo-referenced civic grievances.
   - Toggleable spatial layers: DBSCAN hotspot rings, severity-pulsing grievance markers, IoT smart bins (fill %, temp, battery), 2-opt optimized truck routes, and aerial telemetry drone patrol.
2. **DBSCAN Spatial Hotspot Clustering** (`src/algorithms/clustering.ts`)
   - Clusters active grievances using great-circle Haversine distance (`eps = 680m`, `minPts = 2`).
   - Computes a composite **0–100 Priority Score** from report density, severity, crowd upvotes, and SLA breach pressure.
3. **Capacity-Aware Waste Route Optimizer (VRP + 2-Opt)** (`src/algorithms/vrpSolver.ts`)
   - Assigns high-fill smart bins and DBSCAN waste/drainage hotspots across CNG/EV trucks using polar sector sweep with capacity spillover handling.
   - Builds Nearest-Neighbor routes and optimizes them via exhaustive **2-opt edge swaps**, benchmarking exact distance saved (`km`, `%`), estimated **CO₂ avoided (`kg`)**, **fuel cost saved (`₹`)**, swap count, and solver runtime (`ms`).
4. **Bilingual Voice-First Citizen Grievance Portal** (`src/components/ReportModal.tsx`)
   - Supports **Hindi (`hi-IN`) & English (`en-IN`) speech-to-text** via Web Speech API, browser GPS or click-on-map pinning, and photo evidence preview.
   - **Live AI Triage:** Built-in offline English/Hindi/Hinglish NLP classifier with optional **BYO-Key Gemini 2.0 Flash** live multimodal upgrade (`sessionStorage` only — never committed or persisted to disk).
   - **Duplicate Detection:** Spatial (Haversine) + lexical (Jaccard) similarity engine prevents fragmented tickets and encourages one-click upvoting.
5. **Tamper-Evident SHA-256 Civic Audit Ledger** (`src/algorithms/auditLedger.ts`)
   - Every grievance creation, dispatch order, and resolution is cryptographically hash-chained via the native **Web Crypto API (`SHA-256`)**.
   - Includes a live **"Verify Integrity"** audit runner and an interactive **"Demo: Tamper Block"** button for judges to test breach detection firsthand.
6. **Telemetry Analytics & Data Portability** (`src/components/AnalyticsView.tsx`, `src/services/storage.ts`)
   - Interactive `Recharts` visualizations: category breakdown, ward open-vs-resolved load, naive-vs-2-opt truck distance comparison, and 7-day SLA adherence trend.
   - One-click **JSON** and **CSV** export plus `localStorage` persistence.

---

## System Architecture

```mermaid
flowchart LR
  Citizen["Citizen Portal (Web / Hindi Voice / Photo / GPS)"] --> Triage["Bilingual Triage + Duplicate Check (Local NLP / Optional Gemini)"]
  Triage --> Ledger["Web Crypto SHA-256 Audit Ledger"]
  Triage --> Store["State + LocalStorage Persistence"]
  IoT["Smart Bin Telemetry & Drone Feed"] --> GIS["Leaflet GIS Command Center"]
  Store --> DBSCAN["DBSCAN Haversine Clustering"]
  DBSCAN --> VRP["Capacity-Aware Nearest-Neighbor + 2-Opt VRP"]
  VRP --> GIS
  VRP --> Sim["Live Fleet & Drone Simulation"]
  VRP --> Charts["Recharts Telemetry & SLA Analytics"]
  Ledger --> AuditUI["Integrity Verifier & Tamper Demo"]
```

### Project Structure

```text
├── .github/workflows/deploy.yml   # Zero-config GitHub Pages CI/CD pipeline
├── public/favicon.svg             # Vector logo mark
├── src/
│   ├── algorithms/
│   │   ├── auditLedger.ts         # SHA-256 hash chain builder & integrity verifier
│   │   ├── clustering.ts          # Haversine DBSCAN hotspot clustering
│   │   ├── geo.ts                 # Distance, centroids, polyline smoothing & sampling
│   │   ├── triage.ts              # Bilingual NLP classifier + Jaccard duplicate check
│   │   └── vrpSolver.ts           # Multi-truck VRP + 2-opt optimizer & CO₂ benchmarks
│   ├── components/
│   │   ├── AnalyticsView.tsx      # Recharts dashboards
│   │   ├── AuditLedgerView.tsx    # Hash-chain explorer & tamper demo
│   │   ├── Header.tsx             # City picker, nav, EN/HI & theme toggles
│   │   ├── MapCanvas.tsx          # Leaflet GIS map & animated fleet/drone layers
│   │   ├── OverviewSidebar.tsx    # KPIs, filters, layers, hotspot & ticket feed
│   │   ├── ReportModal.tsx        # Voice/photo/map citizen reporting + SHA-256 receipt
│   │   ├── RoutingView.tsx        # VRP controls, metrics & stop manifests
│   │   └── SettingsModal.tsx      # Optional Gemini key, JSON/CSV export, demo reset
│   ├── data/upCities.ts           # Geo-referenced UP city datasets
│   ├── i18n/translations.ts       # Complete English & Hindi dictionary
│   ├── services/
│   │   ├── geminiTriage.ts        # Optional BYO-key Gemini multimodal triage adapter
│   │   └── storage.ts             # localStorage / sessionStorage & CSV/JSON export
│   ├── types/civic.ts             # Strict TypeScript domain models
│   ├── App.tsx                    # Root orchestration & simulation loop
│   ├── index.css                  # Tailwind v4 + Leaflet styling
│   └── main.tsx                   # React entry point
├── .env.example                   # Optional env template (no real keys)
└── vite.config.ts                 # Relative base ('./') for GitHub Pages compatibility
```

---

## Local Development

```bash
npm install
npm run dev
```

Build & typecheck production bundle:

```bash
npm run typecheck
npm run build
npm run preview
```

---

## Responsive UI (Android · Tablet · Desktop)

- **Phone (< 768px):** single-row compact top bar, thumb-friendly bottom tab bar with safe-area padding, map-first view with a slide-over filter sidebar and backdrop, and sticky action buttons in the reporting modal.
- **Tablet (768–1279px):** static collapsible sidebar alongside the map, two-column analytics and routing grids, and top navigation.
- **Desktop (≥ 1280px):** full command-center layout with expanded sidebar and up to six benchmark KPI columns.
- Uses dynamic viewport height (`100dvh`), coarse-pointer touch targets, and adaptive Leaflet popups/controls.

## Deploying Live via GitHub Pages

This project uses `base: './'` in `vite.config.ts` and ships with [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

1. Push the repository to your **public GitHub repository** on the `main` branch.
2. Open **Settings → Pages** in GitHub.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. GitHub Actions automatically runs `npm ci`, `npm run typecheck`, `npm run build`, and deploys `dist/` to your live `https://<username>.github.io/<repo>/` URL.

*(Works identically on Vercel, Netlify, or Cloudflare Pages with build command `npm run build` and output directory `dist`.)*

---

## 2–3 Minute Demo Script (For Jury Walkthrough)

1. **0:00–0:30 · Problem & GIS Overview:** Open **Lucknow**, highlight DBSCAN pulsing hotspots in Aminabad & Charbagh, toggle **Light/Dark** and **EN → हिन्दी** to show UP-native accessibility.
2. **0:30–1:15 · Voice Grievance + AI Triage + Duplicate Detection:** Click **Report Issue**, use Hindi/English voice (or type `"Kachra overflowing outside hospital"`), show instant AI severity/SLA card + duplicate detection warning, then click **Submit & Mint Receipt** to reveal the live **SHA-256 receipt**.
3. **1:15–2:00 · 2-Opt Waste Routing & Impact:** Switch to **Waste Routing**, drag the bin-fill threshold slider to show instant real-time re-optimization, point out **Naive vs 2-Opt distance/CO₂/₹ saved**, and click **Dispatch Fleet & Log SHA-256**.
4. **2:00–2:30 · Telemetry & Cryptographic Accountability:** Show **Telemetry** charts (city-specific), then open **Audit Ledger** and click **Demo: Tamper Block** to show the SHA-256 chain immediately catching an unauthorized edit in red, then click **Restore Original**.

---

## Open-Source Frameworks, Packages & Public APIs Citations

Per **Hack Uttar Pradesh** rules, all third-party frameworks, libraries, tile providers, fonts, and browser APIs used in this project are cited below:

| Component | Purpose | Source / License |
| --- | --- | --- |
| **React 19 & React DOM** | UI rendering and component architecture | https://react.dev (MIT) |
| **TypeScript** | Static typing across algorithms and UI | https://www.typescriptlang.org (Apache-2.0) |
| **Vite** | Fast dev server, bundling, and code-splitting | https://vite.dev (MIT) |
| **Tailwind CSS v4** | Responsive utility-first styling | https://tailwindcss.com (MIT) |
| **Leaflet** | Interactive GIS mapping engine | https://leafletjs.com (BSD-2-Clause) |
| **OpenStreetMap Standard Tiles** | Live street map basemap (with dark-mode CSS filter) | https://www.openstreetmap.org (ODbL) |
| **Recharts** | Responsive telemetry and SLA analytics charts | https://recharts.org (MIT) |
| **Lucide React** | Vector iconography | https://lucide.dev (ISC) |
| **Google Fonts** | `Inter`, `JetBrains Mono`, `Noto Sans Devanagari` | https://fonts.google.com (OFL) |
| **Web Crypto API** | Native browser `SHA-256` cryptographic hashing | W3C Standard Browser API |
| **Web Speech API** | Bilingual (`hi-IN` / `en-IN`) voice reporting | W3C Community Draft Browser API |
| **Geolocation API** | Optional browser GPS coordinate pinning | W3C Standard Browser API |
| **Google Gemini API *(Optional BYO-Key)*** | Optional live multimodal grievance triage | https://ai.google.dev |

---

## License & Originality

All application source code, clustering/VRP/triage/ledger algorithms, and UI components were authored specifically for **Hack Uttar Pradesh**. Seeded UP ward datasets, bin levels, and drone paths are representative simulation telemetry generated for live demonstration purposes.
