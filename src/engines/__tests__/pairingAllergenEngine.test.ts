import { describe, expect, it } from 'vitest';
import type { DietaryTag } from '../menu';
import {
  LAB_CONSTRAINT_OPTIONS,
  PAIRING_FLIGHT_TIERS,
  SEASONAL_18_COURSES,
  buildReservationAttachmentNote,
  clampScore,
  evaluatePairingAndAllergens,
  getPairingFlightTier,
  getPourForCourseOrder,
  mergeLabNoteIntoGuestNotes,
  type PairingFlightTierId,
} from '../pairingAllergenEngine';

const ALL_CONSTRAINTS: readonly DietaryTag[] = ['shellfish', 'raw_fish', 'gluten', 'alcohol_free'];

describe('Pairing & Allergen Lab Engine — 18-Course Seasonal Progression', () => {
  it('defines exactly 18 sequential seasonal omakase courses with unique IDs and valid provenance', () => {
    expect(SEASONAL_18_COURSES).toHaveLength(18);
    const ids = new Set(SEASONAL_18_COURSES.map((c) => c.id));
    expect(ids.size).toBe(18);
    expect(SEASONAL_18_COURSES.map((c) => c.order)).toEqual(
      Array.from({ length: 18 }, (_, i) => i + 1)
    );
    for (const course of SEASONAL_18_COURSES) {
      expect(course.provenance.length).toBeGreaterThan(2);
      expect(course.marketParityVnd).toBeGreaterThanOrEqual(200_000);
    }
  });

  it('defines all 4 dietary/allergen protocol options and 3 signature pairing flight tiers', () => {
    expect(LAB_CONSTRAINT_OPTIONS.map((o) => o.id)).toEqual([
      'shellfish',
      'raw_fish',
      'gluten',
      'alcohol_free',
    ]);
    expect(PAIRING_FLIGHT_TIERS.map((t) => t.id)).toEqual([
      'junmai_daiginjo',
      'vintage_burgundy_hybrid',
      'kyoto_tea_flight',
    ]);
  });

  it('throws on unknown pairing flight tier IDs', () => {
    expect(() => getPairingFlightTier('unknown_tier' as PairingFlightTierId)).toThrow();
  });

  it('maps every course order 1..18 cleanly to an assigned sommelier pour across all 3 tiers', () => {
    for (const tier of PAIRING_FLIGHT_TIERS) {
      for (let order = 1; order <= 18; order += 1) {
        const pour = getPourForCourseOrder(tier, order);
        expect(pour.id.length).toBeGreaterThan(2);
        expect(pour.volumeMl).toBeGreaterThan(0);
      }
    }
  });

  it('returns 18/18 original courses and 100.0 harmonic balance when no constraints are active', () => {
    const res = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: 'junmai_daiginjo',
      guestCount: 2,
    });
    expect(res.totalCourses).toBe(18);
    expect(res.originalCoursesCount).toBe(18);
    expect(res.substitutedCoursesCount).toBe(0);
    expect(res.flavorArc.harmonicBalanceScore).toBe(100);
    expect(res.alcoholSafetyOverride).toBe(false);
    expect(res.isZeroProof).toBe(false);
  });

  it('substitutes every Shellfish / Uni course deterministically with equivalent-value chef cuts', () => {
    const res = evaluatePairingAndAllergens({
      constraints: ['shellfish'],
      pairingTierId: 'junmai_daiginjo',
      guestCount: 2,
    });
    expect(res.substitutedCoursesCount).toBe(6);
    const uni = res.courses.find((c) => c.course.id === 'c15_bafun_uni_nori');
    expect(uni?.isSubstituted).toBe(true);
    expect(uni?.servedNameEn).toContain('Wagyu');
    expect(uni?.residualAllergens).not.toContain('shellfish');

    const abalone = res.courses.find((c) => c.course.id === 'c07_chiba_abalone');
    expect(abalone?.isSubstituted).toBe(true);
    expect(abalone?.servedNameEn).toContain('Maitake');
  });

  it('substitutes every Raw Fish / Pregnancy-Safe course with fully cooked binchotan or steamed dishes', () => {
    const res = evaluatePairingAndAllergens({
      constraints: ['raw_fish'],
      pairingTierId: 'junmai_daiginjo',
      guestCount: 2,
    });
    expect(res.substitutedCoursesCount).toBe(8);
    const otoro = res.courses.find((c) => c.course.id === 'c11_otoro_binchotan');
    expect(otoro?.isSubstituted).toBe(true);
    expect(otoro?.servedNameEn).toContain('Miyazaki Wagyu');

    const dashi = res.courses.find((c) => c.course.id === 'c01_ichiban_dashi');
    expect(dashi?.isSubstituted).toBe(false);

    for (const item of res.courses) {
      expect(item.residualAllergens).not.toContain('raw_fish');
    }
  });

  it('substitutes every Gluten course with 3-year Tamari or Awaji sea salt protocol', () => {
    const res = evaluatePairingAndAllergens({
      constraints: ['gluten'],
      pairingTierId: 'vintage_burgundy_hybrid',
      guestCount: 4,
    });
    expect(res.substitutedCoursesCount).toBe(7);
    const anago = res.courses.find((c) => c.course.id === 'c17_tokyo_anago');
    expect(anago?.isSubstituted).toBe(true);
    expect(anago?.servedNameEn).toContain('Yuzu Salt');
    for (const item of res.courses) {
      expect(item.residualAllergens).not.toContain('gluten');
    }
  });

  it('removes mirin/sake reductions and enforces strict 0.0% ABV under Alcohol-Free constraint', () => {
    const res = evaluatePairingAndAllergens({
      constraints: ['alcohol_free'],
      pairingTierId: 'junmai_daiginjo',
      guestCount: 2,
    });
    expect(res.substitutedCoursesCount).toBe(6);
    expect(res.alcoholSafetyOverride).toBe(true);
    expect(res.effectiveTier.id).toBe('kyoto_tea_flight');
    expect(res.isZeroProof).toBe(true);
    expect(res.averageAbvPercent).toBe(0);
    expect(res.peakAbvPercent).toBe(0);
    expect(res.standardDrinksPerGuest).toBe(0);
    expect(res.caffeineMgPerGuest).toBeGreaterThan(100);
  });

  it('also enforces strict 0.0% ABV override when Vintage & Burgundy Hybrid is requested with Alcohol-Free', () => {
    const res = evaluatePairingAndAllergens({
      constraints: ['alcohol_free'],
      pairingTierId: 'vintage_burgundy_hybrid',
      guestCount: 3,
    });
    expect(res.alcoholSafetyOverride).toBe(true);
    expect(res.effectiveTier.id).toBe('kyoto_tea_flight');
    expect(res.averageAbvPercent).toBe(0.0);
    expect(res.perGuestPriceVnd).toBe(1_100_000);
    expect(res.totalFlightPriceVnd).toBe(3_300_000);
  });

  it('does not flag safety override when Kyoto Tea Flight is explicitly chosen with Alcohol-Free', () => {
    const res = evaluatePairingAndAllergens({
      constraints: ['alcohol_free'],
      pairingTierId: 'kyoto_tea_flight',
      guestCount: 2,
    });
    expect(res.alcoholSafetyOverride).toBe(false);
    expect(res.effectiveTier.id).toBe('kyoto_tea_flight');
    expect(res.averageAbvPercent).toBe(0);
    expect(res.isZeroProof).toBe(true);
  });

  it('handles compound Shellfish + Raw Fish combination on Botan Ebi & Bafun Uni safely', () => {
    const res = evaluatePairingAndAllergens({
      constraints: ['shellfish', 'raw_fish'],
      pairingTierId: 'junmai_daiginjo',
      guestCount: 2,
    });
    const botan = res.courses.find((c) => c.course.id === 'c04_botan_ebi')!;
    expect(botan.isSubstituted).toBe(true);
    expect(botan.servedNameEn).toContain('Poached');
    expect(botan.residualAllergens).toEqual([]);

    const uni = res.courses.find((c) => c.course.id === 'c15_bafun_uni_nori')!;
    expect(uni.isSubstituted).toBe(true);
    expect(uni.servedNameEn).toContain('Seared A5 Wagyu');
    expect(uni.residualAllergens).toEqual([]);
  });

  it('handles compound Gluten + Alcohol-Free combination on Kegani, Akami, Wagyu & Anago', () => {
    const res = evaluatePairingAndAllergens({
      constraints: ['gluten', 'alcohol_free'],
      pairingTierId: 'kyoto_tea_flight',
      guestCount: 2,
    });
    for (const id of ['c05_kegani_tosazu', 'c09_akami_zuke', 'c16_miyazaki_wagyu', 'c17_tokyo_anago']) {
      const course = res.courses.find((c) => c.course.id === id)!;
      expect(course.isSubstituted).toBe(true);
      expect(course.residualAllergens).not.toContain('gluten');
      expect(course.residualAllergens).not.toContain('alcohol_free');
    }
  });

  it('exhaustively guarantees ZERO residual unsafe allergens across all 16 combinations of the 4 dietary tags', () => {
    for (let mask = 0; mask < 16; mask += 1) {
      const subset: DietaryTag[] = [];
      for (let bit = 0; bit < ALL_CONSTRAINTS.length; bit += 1) {
        if ((mask & (1 << bit)) !== 0) {
          subset.push(ALL_CONSTRAINTS[bit]!);
        }
      }
      const res = evaluatePairingAndAllergens({
        constraints: subset,
        pairingTierId: 'vintage_burgundy_hybrid',
        guestCount: 2,
      });
      expect(res.totalCourses).toBe(18);
      expect(res.originalCoursesCount + res.substitutedCoursesCount).toBe(18);

      for (const resolved of res.courses) {
        for (const forbidden of subset) {
          expect(resolved.residualAllergens).not.toContain(forbidden);
        }
        expect(resolved.parityRetainedPercent).toBe(100);
      }

      if (subset.includes('alcohol_free')) {
        expect(res.averageAbvPercent).toBe(0);
        expect(res.standardDrinksPerGuest).toBe(0);
        expect(res.isZeroProof).toBe(true);
      }
    }
  });

  it('normalizes and clamps all flavor-arc values strictly within 0..100', () => {
    expect(clampScore(-15)).toBe(0);
    expect(clampScore(142.8)).toBe(100);
    expect(clampScore(74.6)).toBe(75);

    const res = evaluatePairingAndAllergens({
      constraints: ['shellfish', 'raw_fish', 'gluten', 'alcohol_free'],
      pairingTierId: 'kyoto_tea_flight',
      guestCount: 2,
    });
    expect(res.flavorArc.points).toHaveLength(18);
    for (const point of res.flavorArc.points) {
      expect(point.umami).toBeGreaterThanOrEqual(0);
      expect(point.umami).toBeLessThanOrEqual(100);
      expect(point.acidity).toBeGreaterThanOrEqual(0);
      expect(point.acidity).toBeLessThanOrEqual(100);
      expect(point.richness).toBeGreaterThanOrEqual(0);
      expect(point.richness).toBeLessThanOrEqual(100);
    }
  });

  it('identifies flavor arc peaks and retains >= 95% harmonic balance under substitutions', () => {
    const baseline = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: 'junmai_daiginjo',
      guestCount: 2,
    });
    expect(baseline.flavorArc.peakUmamiOrder).toBe(15); // Bafun Uni
    expect(baseline.flavorArc.peakAcidityOrder).toBe(8); // Edomae Kohada
    expect(baseline.flavorArc.peakRichnessOrder).toBe(16); // A5 Miyazaki Wagyu

    const fullSubstituted = evaluatePairingAndAllergens({
      constraints: ['shellfish', 'raw_fish', 'gluten', 'alcohol_free'],
      pairingTierId: 'kyoto_tea_flight',
      guestCount: 2,
    });
    expect(fullSubstituted.flavorArc.harmonicBalanceScore).toBeGreaterThanOrEqual(95);
    expect(fullSubstituted.flavorArc.harmonicBalanceScore).toBeLessThanOrEqual(100);
  });

  it('computes accurate weighted ABV, peak ABV, pour volume, and standard drinks for Junmai Daiginjo', () => {
    const res = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: 'junmai_daiginjo',
      guestCount: 2,
    });
    expect(res.totalVolumeMlPerGuest).toBe(390);
    expect(res.averageAbvPercent).toBe(15.6);
    expect(res.peakAbvPercent).toBe(17.0);
    expect(res.standardDrinksPerGuest).toBeGreaterThan(3);
    expect(res.caffeineMgPerGuest).toBe(0);
  });

  it('computes accurate weighted ABV, pour volume, and zero caffeine for Vintage & Burgundy Hybrid', () => {
    const res = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: 'vintage_burgundy_hybrid',
      guestCount: 2,
    });
    expect(res.totalVolumeMlPerGuest).toBe(455);
    expect(res.averageAbvPercent).toBe(13.9);
    expect(res.peakAbvPercent).toBe(16.5);
    expect(res.standardDrinksPerGuest).toBeGreaterThan(3);
    expect(res.caffeineMgPerGuest).toBe(0);
  });

  it('computes accurate zero-proof ABV and exact caffeine mg for Kyoto Tea Flight', () => {
    const res = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: 'kyoto_tea_flight',
      guestCount: 2,
    });
    expect(res.isZeroProof).toBe(true);
    expect(res.averageAbvPercent).toBe(0);
    expect(res.peakAbvPercent).toBe(0);
    expect(res.standardDrinksPerGuest).toBe(0);
    expect(res.totalVolumeMlPerGuest).toBe(480);
    expect(res.caffeineMgPerGuest).toBe(162);
  });

  it('calculates per-guest and multi-guest pricing totals accurately in both VND and USD', () => {
    const sake4 = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: 'junmai_daiginjo',
      guestCount: 4,
    });
    expect(sake4.perGuestPriceVnd).toBe(2_400_000);
    expect(sake4.perGuestPriceUsd).toBe(96);
    expect(sake4.totalFlightPriceVnd).toBe(9_600_000);
    expect(sake4.totalFlightPriceUsd).toBe(384);

    const burgundy2 = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: 'vintage_burgundy_hybrid',
      guestCount: 2,
    });
    expect(burgundy2.perGuestPriceVnd).toBe(4_200_000);
    expect(burgundy2.perGuestPriceUsd).toBe(168);
    expect(burgundy2.totalFlightPriceVnd).toBe(8_400_000);
    expect(burgundy2.totalFlightPriceUsd).toBe(336);

    const tea6 = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: 'kyoto_tea_flight',
      guestCount: 6,
    });
    expect(tea6.perGuestPriceVnd).toBe(1_100_000);
    expect(tea6.perGuestPriceUsd).toBe(44);
    expect(tea6.totalFlightPriceVnd).toBe(6_600_000);
    expect(tea6.totalFlightPriceUsd).toBe(264);
  });

  it('clamps out-of-range guest counts safely to 1..14', () => {
    const low = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: 'kyoto_tea_flight',
      guestCount: 0,
    });
    expect(low.guestCount).toBe(1);
    expect(low.totalFlightPriceVnd).toBe(1_100_000);

    const high = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: 'kyoto_tea_flight',
      guestCount: 99,
    });
    expect(high.guestCount).toBe(14);
    expect(high.totalFlightPriceVnd).toBe(15_400_000);
  });

  it('deduplicates and canonicalizes constraint ordering for deterministic output', () => {
    const a = evaluatePairingAndAllergens({
      constraints: ['gluten', 'shellfish', 'gluten'],
      pairingTierId: 'junmai_daiginjo',
      guestCount: 2,
    });
    const b = evaluatePairingAndAllergens({
      constraints: ['shellfish', 'gluten'],
      pairingTierId: 'junmai_daiginjo',
      guestCount: 2,
    });
    expect(a.activeConstraints).toEqual(['shellfish', 'gluten']);
    expect(a.reservationAttachmentNote).toBe(b.reservationAttachmentNote);
    expect(a.substitutedCoursesCount).toBe(b.substitutedCoursesCount);
  });

  it('keeps the 4 inherently safe courses untouched even when all 4 constraints are toggled', () => {
    const res = evaluatePairingAndAllergens({
      constraints: ['shellfish', 'raw_fish', 'gluten', 'alcohol_free'],
      pairingTierId: 'kyoto_tea_flight',
      guestCount: 2,
    });
    expect(res.originalCoursesCount).toBe(4);
    expect(res.substitutedCoursesCount).toBe(14);
    const untouchedIds = res.courses.filter((c) => !c.isSubstituted).map((c) => c.course.id);
    expect(untouchedIds).toEqual([
      'c01_ichiban_dashi',
      'c06_matsutake_dobin',
      'c14_nodoguro_shioyaki',
      'c18_shizuoka_crown_melon',
    ]);
  });

  it('formats structured reservation attachment notes with alcohol safety seal when overridden', () => {
    const teaTier = getPairingFlightTier('kyoto_tea_flight');
    const note = buildReservationAttachmentNote({
      effectiveTier: teaTier,
      activeConstraints: ['shellfish', 'alcohol_free'],
      substitutedCount: 10,
      totalCourses: 18,
      averageAbvPercent: 0,
      alcoholSafetyOverride: true,
    });
    expect(note).toContain('[Pairing & Allergen Lab]');
    expect(note).toContain('Kyoto Single-Estate Cold-Brew Tea Flight');
    expect(note).toContain('0.0% ABV');
    expect(note).toContain('[0.0% ABV Safety Lock]');
    expect(note).toContain('10/18 Chef Substitutions Verified');
  });

  it('merges Lab attachment notes idempotently into guest.notes without duplicating previous Lab entries', () => {
    const first = mergeLabNoteIntoGuestNotes(
      'Left-handed seating requested.',
      '[Pairing & Allergen Lab] Flight: Junmai Daiginjo Grand Cru (15.6% ABV) | Dietary: Standard Shun (No Restrictions) | 0/18 Chef Substitutions Verified'
    );
    expect(first).toContain('Left-handed seating requested.');
    expect(first.split('\n')).toHaveLength(2);

    const second = mergeLabNoteIntoGuestNotes(
      first,
      '[Pairing & Allergen Lab] Flight: Kyoto Single-Estate Cold-Brew Tea Flight (0.0% ABV) | Dietary: Shellfish / Uni, Alcohol-Free Artisanal Tea | 10/18 Chef Substitutions Verified'
    );
    expect(second).toContain('Left-handed seating requested.');
    expect(second).not.toContain('Junmai Daiginjo');
    expect(second).toContain('Kyoto Single-Estate Cold-Brew Tea Flight');
    expect(second.split('\n')).toHaveLength(2);
  });

  it('preserves exact pairing tier checkout mapping for 1-click Hinoki reservation attachment', () => {
    expect(getPairingFlightTier('junmai_daiginjo').checkoutPairingId).toBe('sake-curated');
    expect(getPairingFlightTier('vintage_burgundy_hybrid').checkoutPairingId).toBe('grand-cru');
    expect(getPairingFlightTier('kyoto_tea_flight').checkoutPairingId).toBe('artisan-tea');
  });
});
