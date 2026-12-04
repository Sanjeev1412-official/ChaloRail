# ChaloRail

**See every coach before you board.**

ChaloRail is an Indian Railways train explorer and synced 2D/3D coach workspace built with Next.js, React Three Fiber, and live Indian Railways telemetry. Inspect real train rake formations, explore interior berth layouts in 2D and 3D (including First-Person POV), check prepared IRCTC chart vacancies (`Vacant`, `Split-Leg Vacant`, and `Occupied`), inspect PNRs in 3D, and track live train running status.

---

## Key Features

- **4-Section Studio Workspace (`/`)**
  - **Search Trains:** Origin/destination live station autocomplete (`StationAutocomplete`), custom 3D-elevated calendar (`ModernDatePicker` with IST `Today`/`Tomorrow` shortcuts), quota selector (`GN`, `TQ`, `PT`, `LD`, `SS`), and smooth bidirectional FLIP transitions between `/` and all destination pages.
  - **3D Coach Position:** Live train number and train name autocomplete (`TrainAutocompleteInput`) jumping straight into full-train rake order and interactive 3D coach interiors.
  - **PNR 3D Walkthrough:** Direct 10-digit PNR inspection that highlights allotted berths in 2D rake context and drops the camera into First-Person 3D POV.
  - **Live Running Status:** Real-time train position, delay telemetry, expected platforms, and station-by-station scheduled vs. actual progress in standard 12-hour `AM`/`PM` time.

- **Synced 2D & 3D Coach Studio (`/book/[trainNo]/[coachId]`)**
  - **Supported Coach Schematics:** LHB/ICF/Vande Bharat layouts across `1A`, `2A`, `3A`, `3E`, `SL`, `CC`, `EC`, and `2S`, plus non-reservable/service coach schematics (`ServiceCoachSchematic2D` for `GEN`, `EOG`, `PANTRY`, `BRAKE`).
  - **Interactive 3D Camera Modes:** `Dollhouse`, `Focus Seat`, `First-Person POV`, and `Aisle Walk` driven by `CameraRig`, `FullTrainScene`, and `ModularCoachBuilder`.
  - **Live IRCTC Chart Vacancy Inspector:** On-demand chart lookup (`Check Vacant Berths`) distinguishing **Chart Vacant** (full journey coverage), **Split-Leg Vacant** (with exact vacant station segments), and **Occupied** berths, with instant coach-to-coach switching once loaded.
  - **Continuous Route & Boarding Platforms:** Bottom horizontal/vertical transit timeline (`TrainRoutePanel`) showing directional arrows, halt distances, standard 12-hour times, and platform numbers.
  - **Booking Handoff (`ConfirmTktHandoffModal`):** Displays the inspected seat's live chart status and opens **ConfirmTkt** or **IRCTC** directly for ticket checkout.

- **Quota-Aware Train Search (`/trains`)**
  - Balanced 7-day rolling date strip, class filter bar (`1A`, `2A`, `3A`, `3E`, `SL`, `CC`, `EC`, `2S`), and per-train quota toggles (`GN`, `TQ`, `PT`, `LD`, `SS`) that dynamically filter eligible classes based on each train's quota rules and per-class availability flags.
  - On-demand per-class live availability & fare checks (`Check` → `AVAILABLE / RAC / WL` chip → click to inspect in 3D).

---

## Architecture Overview

```mermaid
flowchart LR
    UI["Next.js App Router UI<br/>(React 19 · Tailwind CSS 4)"] --> API["Next.js Route Handlers<br/>(/api/*)"]
    UI --> R3F["3D Engine<br/>(Three.js · React Three Fiber · Drei)"]
    UI --> Store["Zustand Store + FLIP Transition Layer"]
    API --> Cache["Cache Layer<br/>(In-Memory + Optional ioredis)"]
    API --> Upstream["Upstream Rail Feeds<br/>(RailYatri · ConfirmTkt · RapidAPI)"]
    API --> PyChart["scripts/irctc_chart.py<br/>(Python curl_cffi)"]
    PyChart --> IRCTC["IRCTC Online Charts"]
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework** | Next.js `16.4.6` (App Router, Turbopack, Cache Components), React `19.3.0`, TypeScript `5` |
| **Styling & Motion** | Tailwind CSS `4.3.3`, Web Animations API (FLIP page transitions), GSAP `3.15.1`, Lucide Icons |
| **3D Visualization** | Three.js `0.187.0`, `@react-three/fiber`, `@react-three/drei` |
| **State Management** | Zustand `5.1.0`, `useSyncExternalStore` flight coordinator |
| **Caching & Data** | `ioredis` `6.1.0` (with automatic in-memory fallback), Python `curl_cffi` (`scripts/irctc_chart.py`) |

---

## Project Structure

```text
├── public/
│   └── images/                      # Hero locomotive cutout assets
├── scripts/
│   └── irctc_chart.py               # Python curl_cffi helper for IRCTC reservation chart requests
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── pnr/[pnr]/           # Live PNR status endpoint
│   │   │   ├── stations/            # Live station autocomplete endpoint
│   │   │   └── trains/
│   │   │       ├── search/          # Trains between stations endpoint
│   │   │       ├── suggest/         # Train number / name autocomplete endpoint
│   │   │       └── [trainNo]/       # availability, composition, image, monthly-availability, route, running-status, schedule
│   │   ├── book/[trainNo]/[coachId]/# 2D & 3D coach explorer workspace
│   │   ├── pnr/                     # PNR lookup & 3D inspection pages
│   │   ├── running-status/          # Live train running status tracker
│   │   ├── trains/                  # Train search results & class availability explorer
│   │   ├── globals.css              # Design tokens, 3D card utilities, kinetic rail animations
│   │   ├── layout.tsx               # Root layout, fonts, Navbar, and SearchTransitionLayer
│   │   └── page.tsx                 # Editorial hero & 4-tab workspace dock
│   ├── components/
│   │   ├── 3d/                      # CoachCanvas, FullTrainScene, LocomotiveMesh, ModularCoachBuilder, SeatMesh, CameraRig
│   │   ├── book/                    # BookWorkspaceClient
│   │   ├── booking/                 # ConfirmTktHandoffModal
│   │   ├── common/                  # ModernDatePicker, ModernSelect, RailLoader, SearchTransitionLayer, ApiStateBanner
│   │   ├── layout/                  # Minimal sticky header
│   │   ├── pnr/                     # PnrViewerClient
│   │   ├── running/                 # RunningStatusClient
│   │   ├── search/                  # TrainSearchWidget, StationAutocomplete, TrainAutocompleteInput
│   │   ├── seat/                    # CoachSchematic2D, ServiceCoachSchematic2D, RakePosition2D, SmartRecommenderPanel, TrainRoutePanel
│   │   └── trains/                  # TrainResultsClient
│   ├── hooks/
│   │   └── useDestinationTransition.ts
│   ├── lib/
│   │   ├── coachSchemas/            # Physical berth & window alignments (1A, 2A, 3A, 3E, SL, CC, EC, 2S)
│   │   ├── cache.ts                 # Redis + in-memory cache wrapper
│   │   ├── confirmtkt.ts            # Deep-link & berth preference utilities
│   │   ├── confirmtktApi.ts         # ConfirmTkt upstream integration
│   │   ├── railApi.ts               # Core Indian Railways API aggregator & chart vacancy mapper
│   │   ├── searchTransition.ts      # Bidirectional shared-element flight store
│   │   ├── timeFormat.ts            # Standard 12-hour AM/PM time formatting helper
│   │   └── trainSuggest.ts          # Standalone train number/name suggestion fetcher
│   ├── store/
│   │   └── useSeatStore.ts          # Zustand store for coach, berths, camera presets & vacancies
│   └── types/
│       └── railway.ts               # Shared TypeScript interfaces
├── .env.example
├── requirements.txt
└── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+ and `npm`
- **Python** 3.10+ with `curl_cffi` (used by [`scripts/irctc_chart.py`](scripts/irctc_chart.py) for IRCTC online chart requests)

### 1. Install Dependencies

```bash
npm install
pip install -r requirements.txt
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and configure any needed server-side keys:

```bash
cp .env.example .env.local
```

| Variable | Description |
| --- | --- |
| `RAPIDAPI_KEY` | RapidAPI key for Indian Railways fallback endpoints (server-side only) |
| `RAPIDAPI_HOST` | RapidAPI host (default: `irctc1.p.rapidapi.com`) |
| `RAILYATRI_USER_ID` | Optional RailYatri user ID override for station search and availability |
| `PYTHON_EXECUTABLE` | Python binary path for IRCTC chart lookups (default: `python`) |
| `CONFIRMTKT_API_KEY` | Optional ConfirmTkt server-side API key |
| `CONFIRMTKT_DEVICE_ID` | Optional ConfirmTkt device identifier |
| `NEXT_PUBLIC_AFFILIATE_WRAPPER_URL` | Optional URL wrapper prefix for ConfirmTkt handoff links |
| `REDIS_URL` | Optional Redis connection string (`redis://localhost:6379`); falls back to in-memory cache when omitted |

> Keep `.env.local` private and never commit API secrets.

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Next.js development server with Turbopack |
| `npm run build` | Builds the optimized production bundle (`next build`) |
| `npm run start` | Serves the built production app (`next start`) |
| `npm run lint` | Runs ESLint across the repository |
| `npx tsc --noEmit` | Runs TypeScript type checking without emitting files |

---

## Booking & Data Disclaimer

- ChaloRail displays live train schedules, coach positions, PNR status, running status, and IRCTC chart vacancies from upstream public feeds for planning and inspection.
- ChaloRail does **not** book tickets directly or guarantee specific coach/seat numbers; final coach and berth allotment is controlled exclusively by IRCTC / booking providers during checkout.
