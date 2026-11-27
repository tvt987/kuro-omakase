# ADR-002: Deterministic 18-Course Allergen Substitution & Sensory Flavor Arc

- **Status**: Accepted
- **Date**: 2026-11-28
- **Author**: TVT Studio — Principal Solution Architect
- **Scope**: Frontend `src/engines/pairingAllergenEngine.ts` + `PairingAllergenLab.tsx`; Backend `KuroOmakase.Domain/Services/MenuCustomizationEngine.cs` (`POST /api/v1/menu/customize`)

---

## 1. Context & Culinary Safety Invariants

Fine-dining omakase menus rely heavily on crustacean/mollusk delicacies (Hokkaido Bafun Uni, Botan Ebi, Kegani Crab, Chiba Abalone), raw dry-aged sashimi/nigiri (Oma Hon-Maguro, Akashi Tai, Kohada), wheat-fermented Nikiri shoyu, and sake/mirin culinary reductions.

Naive single-tag substitution lists fail catastrophically under **compound dietary constraints**:
- Example: A guest selects **both** `shellfish` AND `raw_fish` (pregnancy-safe). A naive `shellfish` rule for Hokkaido Botan Ebi might substitute raw white fish sashimi (`raw_fish` violation!), while a naive `raw_fish` rule might grill the Botan Ebi (`shellfish` violation!).
- Similarly, toggling `alcohol_free` while a guest has previously selected `Junmai Daiginjo Grand Cru` or `Rare Vintage & Burgundy Hybrid` risks accidentally confirming an alcoholic flight or misreporting ABV.

---

## 2. Decision

### 2.1 Dual-Engine Parity Across TypeScript & `.NET 10`

Both the frontend `pairingAllergenEngine.ts` (for instant 0ms interactive SVG simulation & offline GitHub Pages usability) and the backend `MenuCustomizationEngine.cs` (authoritative server-side enforcement at booking time) implement the identical **18-Course Seasonal Omakase Progression** and deterministic compound-resolution pipeline:

1. **Canonical Constraint Set**: Normalize input tags into canonical order `['shellfish', 'raw_fish', 'gluten', 'alcohol_free']`.
2. **Compound-Safe Rule Hierarchy**:
   - Evaluate explicit compound rule (`shellfish_raw_fish`) first when both `shellfish` and `raw_fish` trigger on a course (e.g., Botan Ebi -> *Slow-Poached Hokkaido Kinmedai in Ginger-Kabosu Broth*; Bafun Uni -> *Seared A5 Wagyu, Périgord Black Truffle & Ariake Nori Handroll*).
   - Layer seasoning/glaze adaptations (`gluten` -> 3-year cedar-aged pure Tamari / smoked Awaji sea salt; `alcohol_free` -> zero mirin/sake, pure Rishiri kombu & cold-pressed kabosu reduction) whenever a primary replacement leaves a residual glaze allergen.
3. **Exhaustive Safety Invariant**:
   $$\forall S \subseteq \{\text{shellfish}, \text{raw\_fish}, \text{gluten}, \text{alcohol\_free}\},\ \forall c \in \{1..18\}:\quad \text{ResidualAllergens}(c, S) \cap S = \emptyset$$
   This invariant is exhaustively asserted across all $2^4 = 16$ subsets in Vitest (`pairingAllergenEngine.test.ts`) and xUnit (`KuroOmakaseApiTests.cs`).

### 2.2 Strict `0.0% ABV` Sommelier Safety Lock

Whenever `alcohol_free` is active:
- Any alcoholic pairing selection (`junmai_daiginjo` or `vintage_burgundy_hybrid`) is deterministically overridden to **`kyoto_tea_flight` (Kyoto Single-Estate Cold-Brew Tea Flight)** with `alcoholSafetyOverride = true`.
- `averageAbvPercent`, `peakAbvPercent`, and `standardDrinksPerGuest` are mathematically guaranteed to equal **`0.0`**, while `caffeineMgPerGuest` accurately sums all 6 Kyoto single-estate cold-brew infusions (`162 mg`).

### 2.3 Normalized 18-Course Flavor Arc & Harmonic Balance Score

Every original dish and substitution carries an explicit sensory vector $(U_i, A_i, R_i) \in [0, 100]^3$ (`Umami`, `Acidity`, `Richness`), rendered in `PairingAllergenLab.tsx` via zero-dependency smooth cubic Bézier SVG curves. To quantify how faithfully substitutions preserve Head Itamae Kenji Takahashi's seasonal pacing, we compute:
$$\text{HarmonicBalance} = \text{clamp}_{[80, 100]}\!\left(100 - \frac{\sum_{i=1}^{18} (|U_i - U_i^0| + |A_i - A_i^0| + |R_i - R_i^0|)}{18 \times 300} \times 100\right)$$
All 16 dietary combinations retain **≥ 95.0% harmonic flavor fidelity** and **100% equivalent-value Toyosu/Kyushu culinary parity**.

---

## 3. Consequences

- Guests experience zero-latency visual feedback as the SVG flavor arc and substitution ledger update live, then click **"Attach Dietary & Pairing Notes to Hinoki Reservation"** to idempotently sync dietary tags, checkout pairing tier, and kitchen notes into the reservation folio.
- Backend `POST /api/v1/reservations/book` re-runs `MenuCustomizationEngine` server-side before issuing confirmation codes, eliminating any risk of client-side tampering.
