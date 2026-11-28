# KURO OMAKASE v3.0 — Kyoto Kaiseki, Toyosu Cold-Chain Provenance & `.NET 10` Full-Stack Monorepo

> **Live Interactive Sanctuary**: [https://tvt987.github.io/kuro-omakase/](https://tvt987.github.io/kuro-omakase/)
> **Repository**: [https://github.com/tvt987/kuro-omakase](https://github.com/tvt987/kuro-omakase)

Kuro Omakase **v3.0 Masterwork** is a production-grade full-stack Michelin culinary & cold-chain provenance monorepo combining a **Kyoto Wabi-Sabi dual-theme editorial frontend** (**Evening Sumi Charcoal `#0D0C0B` / Hinoki Wood `#D4B483` / Vermilion Seal `#B83B2A`** + **Warm Washi Paper Daylight Mode `#F6F1E7` / Sumi Ink `#1C1917`**) in React 19 + TypeScript with a **`.NET 10` Minimal API** delivering exact domain parity across:
- **Toyosu → Saigon Cold-Chain Provenance Map & Wet-Aging (`Jukusei`) Biochemistry Engine**
- **Master Sake & Rare Japanese Tea Chemical Pairing Engine (`POST /api/v1/provenance/sake-pairing`)**
- **Private Hinoki Counter Buyout & Cellar Allocation Calculator (`6–12` seats, `10%` SC, `8%` VAT, `30%` Deposit)**
- **14-Seat L-Shaped Hinoki Anti-Orphan Reservation Allocator (`SemaphoreSlim` + `Idempotency-Key` SHA-256)**
- **Deterministic 18-Course Compound Allergen Substitution & Flavor Arc Lab**

---

## System Architecture (v3.0)

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (React 19 + Vite 6 + Tailwind v4)"]
        Hero["Eager Shell: Navbar (Sumi/Washi Toggle) + Hero + Footer\n(Entry JS: 59.54 kB / 18.61 kB gzip)"]
        Floor["Lazy: FloorplanSection\n(14-Seat Hinoki SVG + Tatami)"]
        Menu["Lazy: MenuSection\n(Tsuki / Kaze / Kuro Courses)"]
        Prov["Lazy: ProvenanceSommelierLab (v3.0)\n(Toyosu SVG Map + Jukusei Curve + Chemical Sommelier + Buyout)"]
        Lab["Lazy: PairingAllergenLab\n(18-Course SVG Flavor Arc + 0.0% ABV Lock)"]
        Checkout["Lazy: CheckoutSection + InvitationModal\n(EMVCo VietQR + A4 PDF + .ics)"]
        Engines["Split Engine Chunks: engines + provenance-engine"]
    end

    subgraph Edge["Nginx 1.27 Reverse Proxy (Docker :8080)"]
        Proxy["Strict CSP + Referrer-Policy\nGzip + Static Immutable Cache\n/api/* -> api:8080"]
    end

    subgraph Backend[".NET 10 Minimal API (backend/ :5080)"]
        Health["GET /health (v3.0.0)"]
        Layout["GET /api/v1/counter/layout\n14 Seats S01-S14 · 2 Waves"]
        Customize["POST /api/v1/menu/customize\n18-Course Compound Allergen Engine"]
        ProvCat["GET /api/v1/provenance/catalog\n6 Seasonal Toyosu Neta"]
        ProvPair["POST /api/v1/provenance/sake-pairing\nChemical Sommelier + Jukusei + Private Buyout"]
        Book["POST /api/v1/reservations/book\nAnti-Orphan Allocator + SemaphoreSlim Lock"]
        Lookup["GET /api/v1/reservations/{code}"]
    end

    subgraph Data["Production Persistence Topology (docker-compose.yml)"]
        PG[("PostgreSQL 16\nReservations & Idempotency Ledger")]
        Redis[("Redis 7\nCounter Availability Cache")]
    end

    Client -->|HTTPS / REST| Edge
    Edge -->|/api/v1/*| Backend
    Backend --> PG
    Backend --> Redis
```

---

## Key Engineering Highlights (v3.0)

### 1. Toyosu Cold-Chain Provenance, Jukusei Aging & Master Sommelier Lab (`ProvenanceSommelierLab.tsx` + `provenanceSommelierEngine.ts` + `.NET 10` Parity)
- **Interactive Toyosu → Saigon Cold-Chain Catch Provenance Map (SVG)**: Architectural cartographic route linking 6 Japanese harvest ports (`Oma Strait Aomori`, `Rishiri Hokkaido`, `Toyama Bay`, `Awaji Island`, `Amakusa Kyushu`, `Suruga Bay Shizuoka`) → `Toyosu Auction Tokyo` → `Tan Son Nhat Cold-Cargo` → `Kuro Hinoki Counter Saigon` with live auction hours and cold-chain core temperature verification (`0.4°C–1.8°C`).
- **Interactive Wet-Aging (`Jukusei 熟成`) Day Slider (`Day 1` → `Day 14`)**: Plots real-time **Inosinate Umami (IMP) Peak Curves** against monotonic **Texture Firmness** with shaded **Peak Shun Serving Windows** (`Oma Otoro` peaking at Day 11 vs `Hokkaido Bafun Uni` at Day 2 vs `Awaji Nodoguro` at Day 6).
- **Master Sake & Rare Japanese Tea Chemical Pairing Engine (`POST /api/v1/provenance/sake-pairing`)**: Adjust `Fat Richness`, `Umami Intensity`, `Brine / Delicacy`, and `Smoke / Binchotan Char` across `Artisanal Sake Flight` vs `Rare Japanese Tea (0.0% ABV)` to compute compatibility scores (`0–100`), dynamic serving temperature (`5°C Yukibie` → `50°C Atsukan`), **Nihonshu-do (SMV)**, Acidity, Rice Polishing Ratio (`Seimaibuai %`), and sommelier tasting rationale.
- **Private Hinoki Counter Buyout & Cellar Allocation Calculator**: Configure `6–12` private seats across `Tsuki / Kaiseki / Imperial Oma`, pairing flight tiers, rare vault bottles (`Juyondai Ryusen`, `Krug Clos du Mesnil 2008`, `Aramasa Mizunara`, `1999 Aged Uji Tencha`), `10%` private service charge, `8%` VAT, and instant `30%` private deposit.

### 2. Kyoto Wabi-Sabi Dual-Theme Editorial Experience
- **Evening Sumi Counter Mode (`#0D0C0B`)**: Intimate charcoal sumi canvas accented with warm Kiso Hinoki wood (`#D4B483`) and Vermilion Hanko seal (`#B83B2A`).
- **Warm Washi Paper Daylight Mode (`#F6F1E7`)**: Tactile rice paper & sumi ink (`#1C1917`) monograph aesthetic toggleable instantly from the masthead.

### 3. Interactive 18-Course Pairing & Allergen Substitution Lab + `.NET 10` Anti-Orphan Allocator
- **Exhaustive Compound Allergen Safety**: Deterministically resolves all $2^4 = 16$ dietary combinations across 18 seasonal courses with proven zero residual unsafe allergens and strict `0.0% ABV` safety lock.
- **`.NET 10` Anti-Orphan Contiguous Seating Allocator**: Enforces mandatory `Idempotency-Key` with SHA-256 payload fingerprinting inside a linearizable `SemaphoreSlim(1, 1)` gate, verified via dual 10-way concurrent `Task.WhenAll` booking races (`1× 201 Created` + `9× 409 Conflict`).

---

## REST API Surface (`docs/openapi.yaml` — OpenAPI 3.1.0, v3.0.0)

| Method | Endpoint | Description | Key Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service health (`v3.0.0`), 14-seat counter & 6-neta provenance metadata | `200` |
| `GET` | `/api/v1/counter/layout` | Live 14-seat (`S01`–`S14`) availability across `18:00 First Seating` & `20:45 Second Seating` | `200`, `400` |
| `POST` | `/api/v1/menu/customize` | Resolve 18-course seasonal substitutions, flavor arc, ABV/caffeine & VND/USD pricing | `200`, `400` |
| `GET` | `/api/v1/provenance/catalog` | Toyosu cold-chain neta catalog (`0.4°C–1.8°C`) & private buyout tiers | `200` |
| `POST` | `/api/v1/provenance/sake-pairing` | Master Sake/Tea chemical pairing scorer (`0–100`), Jukusei curve & Private Buyout ledger | `200`, `400` |
| `POST` | `/api/v1/reservations/book` | Atomic anti-orphan contiguous seat allocation (requires `Idempotency-Key` header) | `201`, `200` (replay), `400`, `409` |
| `GET` | `/api/v1/reservations/{confirmationCode}` | Retrieve confirmed Hinoki reservation folio by reference code | `200`, `404` |

---

## Architecture Decision Records & OpenAPI Spec

- **OpenAPI 3.1.0 Contract (`v3.0.0`)**: [`docs/openapi.yaml`](docs/openapi.yaml)
- **ADR-001**: [`docs/ADR-001-14Seat-Hinoki-AntiOrphan-Seating-Algorithm.md`](docs/ADR-001-14Seat-Hinoki-AntiOrphan-Seating-Algorithm.md)
- **ADR-002**: [`docs/ADR-002-Deterministic-Allergen-Substitution-And-Pairing-Curve.md`](docs/ADR-002-Deterministic-Allergen-Substitution-And-Pairing-Curve.md)

---

## Local Development & Docker Compose Quickstart

### Full-Stack via Docker Compose (`web` + `api` + `postgres` + `redis`)
```bash
docker compose up --build -d
# Web SPA + Nginx Proxy: http://localhost:8080
# .NET 10 API directly:  http://localhost:5080/health
```

### Run Frontend Locally
```bash
npm ci
npm test          # 82 Vitest unit tests
npm run build     # TypeScript check + Vite code-split production bundle
npm run dev       # Local Vite dev server (:5173)
```

### Run `.NET 10` Backend Locally
```bash
dotnet test backend/KuroOmakase.sln --configuration Release
dotnet run --project backend/src/KuroOmakase.Api/KuroOmakase.Api.csproj
```

---

## 4-Gate Production Verification Benchmarks (v3.0)

| Gate | Command / Tool | Result | Key Verified Metrics |
| :--- | :--- | :--- | :--- |
| **Gate 1 — Frontend Unit Tests** | `npm test` (Vitest 3.2) | **82 / 82 PASSED** | `28` core seating/menu/pricing/VietQR tests + `26` Pairing & Allergen Lab tests + `28` v3.0 Provenance, Jukusei, Chemical Sommelier & Private Buyout tests |
| **Gate 2 — Code-Split Bundle** | `npm run build` (tsc + Vite 6) | **0 errors** | Lean Entry JS **`59.54 kB`** (`18.61 kB` gzip, `< 100 kB` target); lazy chunks: `ProvenanceSommelierLab` (`37.51 kB`), `provenance-engine` (`21.24 kB`), `PairingAllergenLab` (`24.73 kB`), `FloorplanSection` (`24.37 kB`), `engines` (`74.79 kB`), `react` (`223.23 kB`) |
| **Gate 3 — `.NET 10` Backend Tests** | `dotnet test backend/KuroOmakase.sln -c Release` | **41 / 41 PASSED** | `0 warnings`, `0 errors` (`TreatWarningsAsErrors=true`); `27` anti-orphan/race/menu tests + `14` v3.0 Provenance, Jukusei, `POST /api/v1/provenance/sake-pairing` & Private Buyout tests |
| **Gate 4 — Headless Playwright E2E** | Chromium `1440×900` (Sumi + Washi) & `390×844` | **100% PASS** | `0` console errors, `0` page errors, `0` failed requests, `0px` horizontal overflow across both Evening Sumi (`#0D0C0B`) & Warm Washi Daylight (`#F6F1E7`), live SVG map, Jukusei slider, Sake/Tea chemical pairing & Private Buyout verified |
