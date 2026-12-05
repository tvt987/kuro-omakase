import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SEAT_HOLD_DURATION_MS,
  evaluateDeterministicSeatHold,
  resolveInitialApiMode,
  type ActiveSeatHold,
  type HoldIdempotencyRecord,
} from '../apiClient';
import {
  evaluateAntiOrphanSeatRule,
  type HinokiSeatId,
} from '../hinoki3dEngine';
import type { DietaryTag } from '../menu';
import {
  COURSE_18_TELEMETRY,
  COURSE_SUPPLEMENTS,
  GINZA_CAMERA_PRESETS,
  MAIN_COUNTER_SEAT_IDS,
  SEASONAL_MENUS,
  buildKuroDossierJson,
  buildKuroDossierMarkdown,
  buildMenuComparisonMatrix,
  buildPairingComparisonMatrix,
  computeSupplementsPerGuestVnd,
  evaluateCourseSommelierRadar,
  getCameraPresetForState,
  getSeatAcousticProfile,
} from '../omakaseWorkbenchEngine';
import {
  evaluatePairingAndAllergens,
  type PairingFlightTierId,
} from '../pairingAllergenEngine';
import {
  EXCHANGE_RATES_VND,
  calculateReservationPricing,
  convertVndToCurrency,
  formatMoney,
} from '../pricing';
import {
  calculatePrivateBuyout,
  evaluateChemicalPairing,
  evaluateJukuseiCurve,
  type BeveragePairingMode,
  type BuyoutMenuTierId,
  type BuyoutPairingTierId,
  type CellarBottleId,
  type SeasonalNetaId,
} from '../provenanceSommelierEngine';

interface GoldenVectors {
  schema: string;
  currencyRatesVnd: Record<'VND' | 'USD' | 'JPY' | 'SGD', number>;
  pricingVectors: Array<{
    id: string;
    guestCount: number;
    courseUnitVnd: number;
    pairingTier: PairingFlightTierId;
    pairingUnitVnd: number;
    expectedCourseSubtotalVnd: number;
    expectedPairingSubtotalVnd: number;
    expectedNetSubtotalVnd: number;
    expectedServiceChargeVnd: number;
    expectedVatVnd: number;
    expectedGrandTotalVnd: number;
    expectedDepositVnd: number;
    expectedBalanceVnd: number;
    expectedGrandTotalUsd: number;
    expectedGrandTotalJpy: number;
    expectedGrandTotalSgd: number;
  }>;
  antiOrphanSeatVectors: Array<{
    id: string;
    occupiedSeatIds: HinokiSeatId[];
    candidateSeatIds: HinokiSeatId[];
    expectedAllowed: boolean;
    expectedHttpStatus: 200 | 409;
    expectedOrphanGap: boolean;
  }>;
  allergenAndPairingVectors: Array<{
    id: string;
    guestCount: number;
    allergens: DietaryTag[];
    requestedPairingTier: PairingFlightTierId;
    expectedEffectivePairingTier: PairingFlightTierId;
    expectedSafetyOverride: boolean;
    expectedIsZeroProof: boolean;
    expectedAverageAbv: number;
    expectedTotalCourses: number;
    expectedSubstitutedCount: number;
  }>;
  sommelierChemicalVectors: Array<{
    id: string;
    beverageMode: BeveragePairingMode;
    profile: {
      fatRichness: number;
      umamiIntensity: number;
      brineDelicacy: number;
      smokeChar: number;
    };
    expectedTopBottleId: string;
    expectedServingTempC: number;
    expectedTempGradeRomaji: string;
    expectedMinCompatibility: number;
  }>;
  jukuseiWetAgingVectors: Array<{
    id: string;
    netaId: SeasonalNetaId;
    day: number;
    expectedUmami: number;
    expectedWindowStatus: string;
    expectedColdChainStatus: string;
  }>;
  privateBuyoutVectors: Array<{
    id: string;
    guestCount: number;
    menuTier: BuyoutMenuTierId;
    pairingTier: BuyoutPairingTierId;
    cellarBottleQuantities: Partial<Record<CellarBottleId, number>>;
    expectedNetSubtotalVnd: number;
    expectedServiceChargeVnd: number;
    expectedVatVnd: number;
    expectedGrandTotalVnd: number;
    expectedDepositVnd: number;
  }>;
}

const goldenPath = path.resolve(process.cwd(), 'tests/golden_vectors.json');
const GOLDEN: GoldenVectors = JSON.parse(fs.readFileSync(goldenPath, 'utf-8')) as GoldenVectors;

describe('Cross-Language Golden Vectors Parity (tests/golden_vectors.json)', () => {
  it('matches exact 4-currency FX rates (JPY, USD, VND, SGD)', () => {
    expect(EXCHANGE_RATES_VND).toEqual(GOLDEN.currencyRatesVnd);
    expect(formatMoney(18_018_000, 'JPY')).toBe('¥109,200');
    expect(formatMoney(18_018_000, 'SGD')).toBe('S$960.96');
    expect(formatMoney(18_018_000, 'USD')).toBe('$720.72');
  });

  it('verifies all multi-currency pricing vectors to exact integer/cent parity', () => {
    for (const vec of GOLDEN.pricingVectors) {
      const pairingId =
        vec.pairingTier === 'kyoto_tea_flight'
          ? 'artisan-tea'
          : vec.pairingTier === 'vintage_burgundy_hybrid'
            ? 'grand-cru'
            : 'sake-curated';

      const res = calculateReservationPricing({
        courseId: 'kaze',
        pairingId,
        guestCount: vec.guestCount,
        isPrivateTatami: false,
        overrideCourseUnitVnd: vec.courseUnitVnd,
      });

      expect(res.courseSubtotalVnd).toBe(vec.expectedCourseSubtotalVnd);
      expect(res.pairingSubtotalVnd).toBe(vec.expectedPairingSubtotalVnd);
      expect(res.netSubtotalVnd).toBe(vec.expectedNetSubtotalVnd);
      expect(res.serviceChargeVnd).toBe(vec.expectedServiceChargeVnd);
      expect(res.vatVnd).toBe(vec.expectedVatVnd);
      expect(res.grandTotalVnd).toBe(vec.expectedGrandTotalVnd);
      expect(res.depositVnd).toBe(vec.expectedDepositVnd);
      expect(res.balanceAtTableVnd).toBe(vec.expectedBalanceVnd);
      expect(convertVndToCurrency(res.grandTotalVnd, 'USD')).toBe(vec.expectedGrandTotalUsd);
      expect(convertVndToCurrency(res.grandTotalVnd, 'JPY')).toBe(vec.expectedGrandTotalJpy);
      expect(convertVndToCurrency(res.grandTotalVnd, 'SGD')).toBe(vec.expectedGrandTotalSgd);
    }
  });

  it('verifies all anti-orphan 14-seat HTTP 200 vs 409 Conflict vectors', () => {
    for (const vec of GOLDEN.antiOrphanSeatVectors) {
      const res = evaluateAntiOrphanSeatRule(vec.candidateSeatIds, vec.occupiedSeatIds);
      expect(res.allowed).toBe(vec.expectedAllowed);
      expect(res.httpStatus).toBe(vec.expectedHttpStatus);
      expect(res.createsOrphanGap).toBe(vec.expectedOrphanGap);
    }
  });

  it('verifies 18-course dietary substitutions and 0.0% ABV safety override vectors', () => {
    for (const vec of GOLDEN.allergenAndPairingVectors) {
      const res = evaluatePairingAndAllergens({
        constraints: vec.allergens,
        pairingTierId: vec.requestedPairingTier,
        guestCount: vec.guestCount,
      });
      expect(res.effectiveTier.id).toBe(vec.expectedEffectivePairingTier);
      expect(res.alcoholSafetyOverride).toBe(vec.expectedSafetyOverride);
      expect(res.isZeroProof).toBe(vec.expectedIsZeroProof);
      expect(res.averageAbvPercent).toBe(vec.expectedAverageAbv);
      expect(res.totalCourses).toBe(vec.expectedTotalCourses);
      expect(res.substitutedCoursesCount).toBe(vec.expectedSubstitutedCount);
    }
  });

  it('verifies Kikisake-shi Sake/Tea chemical pairing & 5C-50C serving temp vectors', () => {
    for (const vec of GOLDEN.sommelierChemicalVectors) {
      const res = evaluateChemicalPairing(vec.profile, vec.beverageMode);
      expect(res.recommended.bottle.id).toBe(vec.expectedTopBottleId);
      expect(res.recommended.servingTempC).toBe(vec.expectedServingTempC);
      expect(res.recommended.tempGrade.romaji).toBe(vec.expectedTempGradeRomaji);
      expect(res.recommended.compatibilityScore).toBeGreaterThanOrEqual(vec.expectedMinCompatibility);
    }
  });

  it('verifies Jukusei wet-aging peak umami & Toyosu cold-chain vectors', () => {
    for (const vec of GOLDEN.jukuseiWetAgingVectors) {
      const res = evaluateJukuseiCurve(vec.netaId, vec.day);
      expect(res.activePoint.inosinateUmami).toBe(vec.expectedUmami);
      expect(res.activePoint.windowStatus).toBe(vec.expectedWindowStatus);
      expect(res.coldChainStatus).toBe(vec.expectedColdChainStatus);
    }
  });

  it('verifies Private Counter Buyout pricing breakdown vectors', () => {
    for (const vec of GOLDEN.privateBuyoutVectors) {
      const res = calculatePrivateBuyout({
        guestCount: vec.guestCount,
        menuTierId: vec.menuTier,
        pairingTierId: vec.pairingTier,
        cellarQuantities: vec.cellarBottleQuantities,
      });
      expect(res.netSubtotalVnd).toBe(vec.expectedNetSubtotalVnd);
      expect(res.serviceChargeVnd).toBe(vec.expectedServiceChargeVnd);
      expect(res.vatVnd).toBe(vec.expectedVatVnd);
      expect(res.grandTotalVnd).toBe(vec.expectedGrandTotalVnd);
      expect(res.deposit30PercentVnd).toBe(vec.expectedDepositVnd);
    }
  });
});

describe('Wave 11 Archetype A1 Workbench Engines (6 Modules)', () => {
  it('exposes all 6 camera presets and computes distinct dynamic Seat POV for all 10 Hinoki counter seats', () => {
    expect(GINZA_CAMERA_PRESETS).toHaveLength(6);
    expect(MAIN_COUNTER_SEAT_IDS).toHaveLength(10);

    const povPositions = MAIN_COUNTER_SEAT_IDS.map((sid) => {
      const preset = getCameraPresetForState('seat-pov', sid);
      return `${preset.position.x.toFixed(2)},${preset.position.z.toFixed(2)}`;
    });
    expect(new Set(povPositions).size).toBe(10);

    // Center seat S06 is closer to Head Itamae than wing seat S01
    expect(getSeatAcousticProfile('S06').chefDistanceM).toBeLessThan(
      getSeatAcousticProfile('S01').chefDistanceM
    );
  });

  it('defines 4 seasonal menus, 4 supplements, 18-course 4-axis telemetry & Kikisake-shi radar', () => {
    expect(SEASONAL_MENUS).toHaveLength(4);
    expect(COURSE_SUPPLEMENTS).toHaveLength(4);
    expect(COURSE_18_TELEMETRY).toHaveLength(18);
    expect(computeSupplementsPerGuestVnd(['bafun_uni_box', 'perigord_truffle'])).toBe(2_400_000);

    const radar = evaluateCourseSommelierRadar(11, 'artisanal_sake');
    expect(radar.radarAxes.courseVector).toHaveLength(4);
    expect(radar.radarAxes.bottleVector).toHaveLength(4);
    expect(radar.radarAxes.servingTempC).toBeGreaterThanOrEqual(5);
    expect(radar.radarAxes.servingTempC).toBeLessThanOrEqual(50);
  });

  it('builds 3-Menu and 3-Pairing side-by-side comparator matrices accurately', () => {
    const menus = buildMenuComparisonMatrix(
      ['autumn-matsutake', 'winter-hon-maguro', 'executive-bespoke'],
      2,
      'sake-curated',
      ['shellfish']
    );
    expect(menus).toHaveLength(3);
    expect(menus[2]!.partyTotalWithTaxVnd).toBeGreaterThan(menus[0]!.partyTotalWithTaxVnd);

    const pairings = buildPairingComparisonMatrix(2, ['alcohol_free']);
    expect(pairings).toHaveLength(3);
    expect(pairings.filter((p) => p.alcoholSafeForGuest)).toHaveLength(1);
  });

  it('enforces 72h Private Counter Seat Hold idempotency and 409 Conflict double-book guard', () => {
    expect(resolveInitialApiMode()).toBe('deterministic-twin');
    const now = 1_765_000_000_000;
    const holds: Record<string, ActiveSeatHold> = {};
    const ledger: Record<string, HoldIdempotencyRecord> = {};

    const first = evaluateDeterministicSeatHold(
      {
        diningDate: '2026-12-10',
        seatingWindow: 'wave-1800',
        seatIds: ['S06', 'S07'],
        guestName: 'Kenji Watanabe',
        guestEmail: 'kenji@ginza.jp',
        guestPhone: '+81362648810',
        allergens: [],
        pairingTier: 'junmai_daiginjo',
        currency: 'JPY',
        depositVnd: 5_405_400,
        idempotencyKey: 'KEY-001',
      },
      ['S01', 'S02'],
      holds,
      ledger,
      now
    );
    expect(first.response.httpStatus).toBe(201);
    expect(first.response.hold).not.toBeNull();
    expect(first.response.hold!.expiresAtMs - first.response.hold!.createdAtMs).toBe(
      SEAT_HOLD_DURATION_MS
    );

    holds[first.response.hold!.holdId] = first.response.hold!;
    ledger['KEY-001'] = first.updatedLedgerEntry!;

    // Idempotent replay with same key & payload -> 200 OK
    const replay = evaluateDeterministicSeatHold(
      {
        diningDate: '2026-12-10',
        seatingWindow: 'wave-1800',
        seatIds: ['S06', 'S07'],
        guestName: 'Kenji Watanabe',
        guestEmail: 'kenji@ginza.jp',
        guestPhone: '+81362648810',
        allergens: [],
        pairingTier: 'junmai_daiginjo',
        currency: 'JPY',
        depositVnd: 5_405_400,
        idempotencyKey: 'KEY-001',
      },
      ['S01', 'S02'],
      holds,
      ledger,
      now + 1000
    );
    expect(replay.response.httpStatus).toBe(200);
    expect(replay.response.idempotentReplay).toBe(true);

    // Contending guest attempting same seat S06 -> HTTP 409 Conflict!
    const clash = evaluateDeterministicSeatHold(
      {
        diningDate: '2026-12-10',
        seatingWindow: 'wave-1800',
        seatIds: ['S05', 'S06'],
        guestName: 'Rival Guest',
        guestEmail: 'rival@example.com',
        guestPhone: '+81300001111',
        allergens: [],
        pairingTier: 'junmai_daiginjo',
        currency: 'USD',
        depositVnd: 5_405_400,
        idempotencyKey: 'KEY-002',
      },
      ['S01', 'S02'],
      holds,
      ledger,
      now + 2000
    );
    expect(clash.response.httpStatus).toBe(409);
    expect(clash.response.hold).toBeNull();
  });

  it('generates structured JSON and Markdown calligraphy tasting menu dossiers', () => {
    const input = {
      bookingCode: 'KURO-1210-W11A',
      dateStr: '2026-12-10',
      waveLabel: '18:00 – 20:15',
      seatIds: ['C6', 'C7'],
      activeSeatId: 'S06' as HinokiSeatId,
      partySize: 2,
      seasonalMenuId: 'winter-hon-maguro' as const,
      pairingTierId: 'junmai_daiginjo' as const,
      supplementIds: ['bafun_uni_box' as const],
      dietaryFilters: ['gluten' as const],
      currency: 'JPY' as const,
      guestName: 'Kenji Watanabe',
      guestEmail: 'kenji@ginza.jp',
      apiMode: 'deterministic-twin' as const,
    };

    const json = JSON.parse(buildKuroDossierJson(input)) as {
      schema: string;
      settlement: { multiCurrencyGrandTotal: { JPY: number; USD: number; SGD: number; VND: number } };
      culinaryProgression: { courses: unknown[] };
    };
    expect(json.schema).toBe('kuro-omakase.dossier.v5');
    expect(json.culinaryProgression.courses).toHaveLength(18);
    expect(json.settlement.multiCurrencyGrandTotal.JPY).toBeGreaterThan(0);
    expect(json.settlement.multiCurrencyGrandTotal.SGD).toBeGreaterThan(0);

    const md = buildKuroDossierMarkdown(input);
    expect(md).toContain('# KURO OMAKASE');
    expect(md).toContain('KURO-1210-W11A');
    expect(md).toContain('Multi-Currency Reference');
  });
});
