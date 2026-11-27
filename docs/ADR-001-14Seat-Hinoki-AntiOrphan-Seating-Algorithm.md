# ADR-001: 14-Seat Hinoki Anti-Orphan Contiguous Seating Allocator & Atomic Lock

- **Status**: Accepted
- **Date**: 2026-11-28
- **Author**: TVT Studio — Principal Solution Architect
- **Scope**: `KuroOmakase.Domain` (`AntiOrphanSeatAllocator`, `HinokiReservationStore`), `KuroOmakase.Api` (`POST /api/v1/reservations/book`)

---

## 1. Context & Business Economics

Kuro Omakase operates an ultra-intimate **14-seat single-slab L-shaped Kiso Hinoki counter** (`S01`–`S14`) across two nightly service waves (`18:00 First Seating` and `20:45 Second Seating`), with an average check size exceeding **7.8M–9.6M VND ($312–$384 USD) per guest**.

Because over 85% of Michelin omakase bookings arrive in parties of `2`, `4`, or `6`, **fragmenting the counter into isolated 1-seat orphan gaps directly destroys revenue**:
- Leaving a single isolated open seat (`S01` trapped beside `S02–S03`, or `S04` trapped between `S02–S03` and `S05`) reduces nightly sellable capacity by 7.1% per gap — up to **$1,500+ USD/week in stranded Toyosu fish allocation**.
- Concurrently, high-demand weekend waves experience bursty contention when multiple diners race for the final contiguous 2-seat block (`S13–S14`), risking **double-booking** or **non-idempotent double charges** upon client network retries.

---

## 2. Decision

We implement a **two-layer deterministic allocation and concurrency architecture** in `.NET 10`:

### 2.1 Lexicographic Anti-Orphan Contiguous Allocator (`AntiOrphanSeatAllocator`)

Given seat indices $I = \{0, 1, \dots, 13\}$ (`S01`–`S14`), occupied set $O \subseteq I$, and requested party size $k \in [1, 6]$:

1. Enumerate all contiguous windows $W_s = [s, s + k - 1]$ where $W_s \cap O = \emptyset$.
2. For each candidate window $W_s$, compute **Newly Created Isolated Orphans** $\text{Orphans}(W_s) \in \{0, 1, 2\}$:
   - Left neighbor $L = s - 1$: contributes $+1$ iff $L \ge 0$, $L \notin O$, and $(L - 1 < 0 \lor (L - 1) \in O)$.
   - Right neighbor $R = s + k$: contributes $+1$ iff $R < 14$, $R \notin O$, and $(R + 1 \ge 14 \lor (R + 1) \in O)$.
3. Compute **Boundary Touches** $\text{Touches}(W_s) \in \{0, 1, 2\}$ (contact with counter edges `S01`/`S14` or occupied segments) and **Average Chef Proximity** $\overline{P}(W_s)$ (peaking at `100` on Head Itamae seats `S07–S08`).
4. Rank candidates strictly in lexicographic order:
   $$(\min\ \text{Orphans}(W_s),\ \max\ \overline{P}(W_s),\ \max\ \text{Touches}(W_s),\ \min\ s)$$
5. **Hard Anti-Orphan Guard on Explicit Seat Requests**:
   - If a guest explicitly requests `preferredSeatIds` yielding $\text{Orphans}(W_{\text{req}}) > 0$, AND there exists at least one alternative contiguous window $W^*$ with $\text{Orphans}(W^*) = 0$, the API rejects the request with **`409 Conflict` (`RFC 9457 ProblemDetails`)** and returns `suggestedSeatIds` pointing to $W^*$.
   - If NO zero-orphan placement exists (e.g., only 3 contiguous seats remain and a party of 2 books), the guard gracefully permits booking so inventory never deadlocks.

### 2.2 Linearizable Atomic Lock & SHA-256 `Idempotency-Key` Protocol (`HinokiReservationStore`)

- Every booking mutation acquires a strict in-process `SemaphoreSlim(1, 1)` gate before checking idempotency, validating seat availability, committing occupancy, and registering the idempotency ledger entry.
- `Idempotency-Key` is mandatory on `POST /api/v1/reservations/book`:
  - **New key**: validates, locks seats atomically, returns **`201 Created`** + `Location`.
  - **Existing key + identical canonical SHA-256 payload hash**: returns **`200 OK`** + header `X-Idempotency-Replayed: true` with the original confirmation without double-consuming seats.
  - **Existing key + divergent payload hash**: returns **`409 Conflict`** (`ProblemDetails`).

---

## 3. Consequences & Production Scaling Path

- **Proven Concurrency Correctness**: Verified under xUnit + `WebApplicationFactory<Program>` with two independent **10-way `Task.WhenAll` parallel races** on the final contiguous 2-seat block (`S13–S14`), deterministically yielding strictly **`1× 201 Created` + `9× 409 Conflict`**.
- **Horizontal Multi-Replica Path (Docker Compose Ready)**: `docker-compose.yml` provisions `postgres:16-alpine` and `redis:7-alpine`. In multi-instance deployments, the in-memory `SemaphoreSlim` maps 1:1 to a PostgreSQL `SERIALIZABLE` transaction with `SELECT ... FROM counter_slots WHERE dining_date = $1 AND window_id = $2 FOR UPDATE` paired with a unique `(idempotency_key)` constraint and Redis read-through cache for `GET /api/v1/counter/layout`.
