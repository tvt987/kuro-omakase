# KURO OMAKASE v2.0 — Full-Stack `.NET 10` 14-Seat Hinoki Counter & Kaiseki Monorepo

> **Live Interactive Sanctuary**: [https://tvt987.github.io/kuro-omakase/](https://tvt987.github.io/kuro-omakase/)
> **Repository**: [https://github.com/tvt987/kuro-omakase](https://github.com/tvt987/kuro-omakase)

Kuro Omakase v2.0 is a production-grade full-stack fine-dining reservation and culinary customization monorepo combining a **Kyoto Washi Paper (`#F4EFE6`) + Sumi Ink & Hinoki Cedar/Vermilion Seal** React 19 + TypeScript editorial frontend with a **`.NET 10` Minimal API** implementing a **14-seat L-shaped Kiso Hinoki contiguous anti-orphan reservation allocator**, **atomic linearizable concurrency locking (`SemaphoreSlim`)**, **RFC-grade `Idempotency-Key` SHA-256 replay/conflict protection**, and a **deterministic 18-course allergen substitution & sake/tea pairing engine**.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (React 19 + Vite 6 + Tailwind v4)"]
        Hero["Eager Shell: Navbar + Hero + Footer\n(Entry JS: 50.72 kB / 16.13 kB gzip)"]
        Floor["Lazy: FloorplanSection\n(14-Seat Hinoki SVG + Tatami)"]
        Menu["Lazy: MenuSection\n(Tsuki / Kaze / Kuro Courses)"]
        Lab["Lazy: PairingAllergenLab\n(18-Course SVG Flavor Arc + 0.0% ABV Lock)"]
        Checkout["Lazy: CheckoutSection + InvitationModal\n(EMVCo VietQR + A4 PDF + .ics)"]
        Engines["Shared Split Chunk: src/engines/*\n(pairingAllergenEngine, seating, pricing, vietqr)"]
    end

    subgraph Edge["Nginx 1.27 Reverse Proxy (Docker :8080)"]
        Proxy["Strict CSP + Referrer-Policy\nGzip + Static Immutable Cache\n/api/* -> api:8080"]
    end

    subgraph Backend[".NET 10 Minimal API (backend/ :5080)"]
        Health["GET /health"]
        Layout["GET /api/v1/counter/layout\n14 Seats S01-S14 · 2 Waves"]
        Customize["POST /api/v1/menu/customize\n18-Course Compound Allergen Engine"]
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

## Key Engineering Highlights

### 1. Interactive 18-Course Pairing & Allergen Substitution Lab (`PairingAllergenLab.tsx` + `pairingAllergenEngine.ts`)
- **4 Dietary & Allergen Protocols**: `Shellfish / Uni`, `Raw Fish / Pregnancy-Safe`, `Gluten / Tamari-Only`, and `Alcohol-Free Artisanal Tea`.
- **Exhaustive Compound Safety**: Deterministically resolves all $2^4 = 16$ allergen subsets across the **18-Course Seasonal Omakase Progression** with proven zero residual unsafe allergens and 100% Toyosu/Kyushu equivalent-value parity.
- **Strict `0.0% ABV` Safety Lock**: Toggling `Alcohol-Free Artisanal Tea` automatically overrides alcoholic flights (`Junmai Daiginjo Grand Cru`, `Rare Vintage & Burgundy Hybrid`) to the `Kyoto Single-Estate Cold-Brew Tea Flight` (`0.0% ABV`, `162 mg` L-theanine-rich caffeine).
- **Interactive SVG 18-Course Flavor Arc**: Smooth cubic Bézier SVG curves charting **Umami**, **Acidity**, and **Richness** (`0–100`), clickable course inspection nodes (`01`–`18`), harmonic balance score, and **1-click "Attach Dietary & Pairing Notes to Hinoki Reservation"** syncing straight into Checkout.

### 2. `.NET 10` 14-Seat Hinoki Anti-Orphan Reservation API (`backend/`)
- Targets **`net10.0`** with **`TreatWarningsAsErrors=true`** and **`Nullable=enable`**.
- **Anti-Orphan Contiguous Seating Allocator**: Models the 14-seat L-shaped Hinoki counter (`S01`–`S14`) across `18:00 First Seating` and `20:45 Second Seating`. Strictly minimizes newly created isolated 1-seat gaps first, then maximizes Head Itamae sightline proximity (`S07`–`S08 = 100`), rejecting orphan-creating explicit picks with **`409 Conflict` (`ProblemDetails`)** + `suggestedSeatIds` whenever a zero-orphan block exists.
- **Atomic Race Protection & Idempotency**: Enforces mandatory `Idempotency-Key` with SHA-256 payload fingerprinting inside a linearizable `SemaphoreSlim(1, 1)` gate — verified via **10-way concurrent `Task.WhenAll` booking races** on the final 2-seat block returning strictly **`1× 201 Created` + `9× 409 Conflict`**, while identical retries replay **`200 OK`** (`X-Idempotency-Replayed: true`).

---

## REST API Surface (`docs/openapi.yaml` — OpenAPI 3.1.0)

| Method | Endpoint | Description | Key Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service health & 14-seat counter metadata | `200` |
| `GET` | `/api/v1/counter/layout` | Live 14-seat (`S01`–`S14`) availability across `18:00 First Seating` & `20:45 Second Seating` | `200`, `400` |
| `POST` | `/api/v1/menu/customize` | Resolve 18-course seasonal substitutions, flavor arc, ABV/caffeine & VND/USD pricing | `200`, `400` |
| `POST` | `/api/v1/reservations/book` | Atomic anti-orphan contiguous seat allocation (requires `Idempotency-Key` header) | `201`, `200` (replay), `400`, `409` |
| `GET` | `/api/v1/reservations/{confirmationCode}` | Retrieve confirmed Hinoki reservation folio by reference code | `200`, `404` |

---

## Architecture Decision Records & OpenAPI Spec

- **OpenAPI 3.1.0 Contract**: [`docs/openapi.yaml`](docs/openapi.yaml)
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
npm test          # 54 Vitest unit tests
npm run build     # TypeScript check + Vite code-split production bundle
npm run dev       # Local Vite dev server (:5173)
```

### Run `.NET 10` Backend Locally
```bash
dotnet test backend/KuroOmakase.sln --configuration Release
dotnet run --project backend/src/KuroOmakase.Api/KuroOmakase.Api.csproj
```

---

## 4-Gate Production Verification Benchmarks

| Gate | Command / Tool | Result | Key Verified Metrics |
| :--- | :--- | :--- | :--- |
| **Gate 1 — Frontend Unit Tests** | `npm test` (Vitest 3.2) | **54 / 54 PASSED** | `28` core seating/menu/pricing/VietQR/QR tests + `26` new Pairing & Allergen Lab tests (all 16 compound allergen combinations verified) |
| **Gate 2 — Code-Split Bundle** | `npm run build` (tsc + Vite 6) | **0 errors** | Entry JS reduced **399.59 kB -> 50.72 kB** (`16.13 kB` gzip); split chunks: `react` (`223.23 kB`), `engines` (`74.79 kB`), `qrcode` (`25.39 kB`), lazy `PairingAllergenLab` (`24.73 kB`), lazy `FloorplanSection` (`24.37 kB`), lazy `InvitationModal` (`10.45 kB`) |
| **Gate 3 — `.NET 10` Backend Tests** | `dotnet test backend/KuroOmakase.sln` | **27 / 27 PASSED** | `0 warnings`, `0 errors` (`TreatWarningsAsErrors=true`); includes anti-orphan rejection, idempotent replay/mismatch, window isolation & dual 10-way concurrent booking races (`1× 201` + `9× 409`) |
| **Gate 4 — Headless Playwright E2E** | Chromium `1440×900` & `390×844` | **100% PASS** | `0` console errors, `0` page errors, `0` failed requests, `0px` horizontal overflow, Kyoto Washi `#F4EFE6` intact, Strict CSP + `Referrer-Policy` intact, live SVG flavor arc updates & 1-click checkout note attachment verified |
