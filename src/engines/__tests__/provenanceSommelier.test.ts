import { describe, expect, it } from 'vitest';
import {
  BUYOUT_DEPOSIT_RATE,
  BUYOUT_MAX_GUESTS,
  BUYOUT_MENU_TIERS,
  BUYOUT_MIN_GUESTS,
  BUYOUT_SERVICE_CHARGE_RATE,
  BUYOUT_VAT_RATE,
  COLD_CHAIN_MAX_OPTIMAL_C,
  COLD_CHAIN_MIN_OPTIMAL_C,
  RARE_CELLAR_BOTTLES,
  SEASONAL_NETA_CATALOG,
  SOMMELIER_CATALOG,
  calculatePrivateBuyout,
  classifyServingTemperature,
  computeDynamicServingTempC,
  evaluateChemicalPairing,
  evaluateColdChainTemperature,
  evaluateJukuseiCurve,
  getSeasonalNetaById,
} from '../provenanceSommelierEngine';

describe('Toyosu Cold-Chain Provenance & Jukusei Wet-Aging Engine', () => {
  it('exposes exactly 6 seasonal Japanese neta catches with verified cold-chain core temps', () => {
    expect(SEASONAL_NETA_CATALOG).toHaveLength(6);
    for (const neta of SEASONAL_NETA_CATALOG) {
      expect(neta.coreTempC).toBeGreaterThanOrEqual(COLD_CHAIN_MIN_OPTIMAL_C);
      expect(neta.coreTempC).toBeLessThanOrEqual(COLD_CHAIN_MAX_OPTIMAL_C);
      expect(neta.hoursSinceAuction).toBeGreaterThanOrEqual(12);
      expect(neta.hoursSinceAuction).toBeLessThanOrEqual(24);
      expect(evaluateColdChainTemperature(neta.coreTempC)).toBe('OPTIMAL_COLD_CHAIN');
    }
  });

  it('classifies cold-chain temperature thresholds accurately across all 4 bands', () => {
    expect(evaluateColdChainTemperature(0.4)).toBe('OPTIMAL_COLD_CHAIN');
    expect(evaluateColdChainTemperature(1.1)).toBe('OPTIMAL_COLD_CHAIN');
    expect(evaluateColdChainTemperature(1.8)).toBe('OPTIMAL_COLD_CHAIN');
    expect(evaluateColdChainTemperature(0.39)).toBe('ICE_CRYSTAL_RISK');
    expect(evaluateColdChainTemperature(0.0)).toBe('ICE_CRYSTAL_RISK');
    expect(evaluateColdChainTemperature(1.81)).toBe('ELEVATED_WATCH');
    expect(evaluateColdChainTemperature(3.0)).toBe('ELEVATED_WATCH');
    expect(evaluateColdChainTemperature(-0.2)).toBe('COLD_CHAIN_BREACH');
    expect(evaluateColdChainTemperature(3.5)).toBe('COLD_CHAIN_BREACH');
  });

  it('generates a complete 14-day Jukusei curve for Oma Hon-Maguro Otoro peaking at Day 11', () => {
    const evalDay11 = evaluateJukuseiCurve('oma_hon_maguro_otoro', 11);
    expect(evalDay11.points).toHaveLength(14);
    expect(evalDay11.peakUmamiDay).toBe(11);
    expect(evalDay11.activePoint.day).toBe(11);
    expect(evalDay11.activePoint.inosinateUmami).toBe(99);
    expect(evalDay11.activePoint.windowStatus).toBe('PEAK_SHUN_WINDOW');

    const maxPoint = evalDay11.points.reduce((best, p) =>
      p.inosinateUmami > best.inosinateUmami ? p : best
    );
    expect(maxPoint.day).toBe(11);
  });

  it('shows Oma Otoro umami rising from Day 1 to Day 11 and declining afterward', () => {
    const curve = evaluateJukuseiCurve('oma_hon_maguro_otoro', 1).points;
    expect(curve[0]!.inosinateUmami).toBeLessThan(curve[6]!.inosinateUmami);
    expect(curve[6]!.inosinateUmami).toBeLessThan(curve[10]!.inosinateUmami);
    expect(curve[13]!.inosinateUmami).toBeLessThan(curve[10]!.inosinateUmami);
  });

  it('enforces monotonically non-increasing texture firmness across Day 1 to Day 14 for every species', () => {
    for (const neta of SEASONAL_NETA_CATALOG) {
      const curve = evaluateJukuseiCurve(neta.id, 1);
      for (let i = 1; i < curve.points.length; i += 1) {
        expect(curve.points[i]!.textureFirmness).toBeLessThanOrEqual(
          curve.points[i - 1]!.textureFirmness
        );
      }
      expect(curve.points[0]!.textureFirmness).toBeGreaterThan(curve.points[13]!.textureFirmness);
    }
  });

  it('marks early maturation, peak shun window, and past peak windows accurately on Awaji Nodoguro', () => {
    const day2 = evaluateJukuseiCurve('awaji_nodoguro', 2);
    const day6 = evaluateJukuseiCurve('awaji_nodoguro', 6);
    const day12 = evaluateJukuseiCurve('awaji_nodoguro', 12);

    expect(day2.activePoint.windowStatus).toBe('EARLY_MATURATION');
    expect(day6.activePoint.windowStatus).toBe('PEAK_SHUN_WINDOW');
    expect(day12.activePoint.windowStatus).toBe('PAST_PEAK');
  });

  it('captures rapid post-peak softening and umami decay on delicate Hokkaido Bafun Uni', () => {
    const uniDay2 = evaluateJukuseiCurve('hokkaido_bafun_uni', 2);
    const uniDay10 = evaluateJukuseiCurve('hokkaido_bafun_uni', 10);

    expect(uniDay2.activePoint.windowStatus).toBe('PEAK_SHUN_WINDOW');
    expect(uniDay10.activePoint.windowStatus).toBe('PAST_PEAK');
    expect(uniDay2.activePoint.inosinateUmami).toBeGreaterThan(uniDay10.activePoint.inosinateUmami + 20);
    expect(uniDay10.activePoint.textureFirmness).toBeLessThan(25);
  });

  it('peaks immediately on Day 1 for live-poached Kyushu Kuruma Ebi', () => {
    const kuruma = evaluateJukuseiCurve('kyushu_kuruma_ebi', 1);
    expect(kuruma.peakUmamiDay).toBe(1);
    expect(kuruma.activePoint.windowStatus).toBe('PEAK_SHUN_WINDOW');
    expect(kuruma.points[0]!.inosinateUmami).toBeGreaterThan(kuruma.points[5]!.inosinateUmami);
  });

  it('clamps out-of-range Jukusei days cleanly into [1, 14] and supports override temp inspection', () => {
    const low = evaluateJukuseiCurve('shizuoka_kinmedai', -5, 0.2);
    const high = evaluateJukuseiCurve('shizuoka_kinmedai', 99, 4.2);

    expect(low.selectedDay).toBe(1);
    expect(low.coldChainStatus).toBe('ICE_CRYSTAL_RISK');
    expect(high.selectedDay).toBe(14);
    expect(high.coldChainStatus).toBe('COLD_CHAIN_BREACH');
  });

  it('resolves valid neta lookup and falls back safely for default catalog access', () => {
    const shiro = getSeasonalNetaById('toyama_shiro_ebi');
    expect(shiro.harvestRegionEn).toBe('Toyama Bay');
    expect(shiro.coreTempC).toBe(0.5);
  });
});

describe('Master Sake & Rare Japanese Tea Chemical Pairing Engine', () => {
  it('maintains 6 artisanal sakes and 6 strictly 0.0% ABV rare Japanese teas in catalog', () => {
    const sakes = SOMMELIER_CATALOG.filter((b) => b.beverageMode === 'artisanal_sake');
    const teas = SOMMELIER_CATALOG.filter((b) => b.beverageMode === 'rare_japanese_tea');

    expect(sakes).toHaveLength(6);
    expect(teas).toHaveLength(6);
    for (const s of sakes) {
      expect(s.abvPercent).toBeGreaterThan(10);
      expect(s.seimaibuaiPercent).not.toBeNull();
    }
    for (const tea of teas) {
      expect(tea.abvPercent).toBe(0);
      expect(tea.seimaibuaiPercent).toBeNull();
      expect(tea.teaCraftMetric).toBeTruthy();
    }
  });

  it('recommends Juyondai Shichitare Junmai Daiginjo for velvety high-umami Oma Otoro profile', () => {
    const result = evaluateChemicalPairing(
      { fatRichness: 86, umamiIntensity: 94, brineDelicacy: 40, smokeChar: 45 },
      'artisanal_sake'
    );
    expect(result.recommended.bottle.id).toBe('juyondai_shichitare');
    expect(result.recommended.compatibilityScore).toBeGreaterThanOrEqual(92);
    expect(result.recommended.seimaibuaiPercent).toBe(35);
    expect(result.recommended.servingTempC).toBeGreaterThanOrEqual(5);
    expect(result.recommended.servingTempC).toBeLessThanOrEqual(12);
  });

  it('recommends warmed Kenbishi Kuromatsu Aged Yamahai for smoky high-fat binchotan courses', () => {
    const result = evaluateChemicalPairing(
      { fatRichness: 92, umamiIntensity: 94, brineDelicacy: 24, smokeChar: 90 },
      'artisanal_sake'
    );
    expect(result.recommended.bottle.id).toBe('kenbishi_kuromatsu_yamahai');
    expect(result.recommended.servingTempC).toBeGreaterThanOrEqual(45);
    expect(result.recommended.servingTempC).toBeLessThanOrEqual(50);
    expect(['Jo-kan', 'Atsukan']).toContain(result.recommended.tempGrade.romaji);
  });

  it('recommends dry chilled Isojiman Nakadori 35 for delicate high-brine Toyama Shiro Ebi', () => {
    const shiroProfile = getSeasonalNetaById('toyama_shiro_ebi').defaultProfile;
    const result = evaluateChemicalPairing(shiroProfile, 'artisanal_sake');
    expect(result.recommended.bottle.id).toBe('isojiman_nakadori_35');
    expect(result.recommended.nihonshuDo).toBe(4.5);
    expect(result.recommended.servingTempC).toBeLessThanOrEqual(10);
  });

  it('recommends 14-Hour Ice-Drip Uji Gokou Gyokuro at 0.0% ABV for Hokkaido Bafun Uni in zero-proof mode', () => {
    const uniProfile = getSeasonalNetaById('hokkaido_bafun_uni').defaultProfile;
    const result = evaluateChemicalPairing(uniProfile, 'rare_japanese_tea');
    expect(result.recommended.bottle.id).toBe('uji_gokou_gyokuro');
    expect(result.recommended.abvPercent).toBe(0);
    expect(result.recommended.seimaibuaiPercent).toBeNull();
    expect(result.recommended.servingTempC).toBeLessThanOrEqual(7);
    expect(result.recommended.tempGrade.romaji).toBe('Yukibie');
  });

  it('recommends warmed Kyoto Iribancha or Smoked Kaga Bocha for high-smoke zero-proof tea courses', () => {
    const result = evaluateChemicalPairing(
      { fatRichness: 90, umamiIntensity: 88, brineDelicacy: 25, smokeChar: 95 },
      'rare_japanese_tea'
    );
    expect(['kyobancha_iribancha_ember', 'kaga_bocha_smoked']).toContain(result.recommended.bottle.id);
    expect(result.recommended.servingTempC).toBeGreaterThanOrEqual(48);
    expect(result.recommended.tempGrade.romaji).toBe('Atsukan');
  });

  it('recommends crisp Wazuka Sencha Mizudashi for delicate briny low-fat tea pairing', () => {
    const result = evaluateChemicalPairing(
      { fatRichness: 24, umamiIntensity: 72, brineDelicacy: 94, smokeChar: 10 },
      'rare_japanese_tea'
    );
    expect(result.recommended.bottle.id).toBe('wazuka_sencha_mizudashi');
    expect(result.recommended.compatibilityScore).toBeGreaterThanOrEqual(90);
  });

  it('always returns all 6 candidates strictly sorted descending by score and bounded within [0, 100]', () => {
    const profiles = [
      { fatRichness: 0, umamiIntensity: 0, brineDelicacy: 0, smokeChar: 0 },
      { fatRichness: 100, umamiIntensity: 100, brineDelicacy: 100, smokeChar: 100 },
      { fatRichness: 50, umamiIntensity: 50, brineDelicacy: 50, smokeChar: 50 },
    ];
    for (const profile of profiles) {
      for (const mode of ['artisanal_sake', 'rare_japanese_tea'] as const) {
        const res = evaluateChemicalPairing(profile, mode);
        expect(res.rankedMatches).toHaveLength(6);
        expect(res.recommended).toBe(res.rankedMatches[0]);
        for (let i = 0; i < res.rankedMatches.length; i += 1) {
          const item = res.rankedMatches[i]!;
          expect(item.compatibilityScore).toBeGreaterThanOrEqual(0);
          expect(item.compatibilityScore).toBeLessThanOrEqual(100);
          if (i > 0) {
            expect(item.compatibilityScore).toBeLessThanOrEqual(
              res.rankedMatches[i - 1]!.compatibilityScore
            );
          }
        }
      }
    }
  });

  it('classifies classical Japanese serving temperatures from 5°C Yukibie through 50°C Atsukan', () => {
    expect(classifyServingTemperature(5).romaji).toBe('Yukibie');
    expect(classifyServingTemperature(9).romaji).toBe('Hana-bie');
    expect(classifyServingTemperature(14).romaji).toBe('Suzu-bie');
    expect(classifyServingTemperature(42).romaji).toBe('Nuru-kan');
    expect(classifyServingTemperature(46).romaji).toBe('Jo-kan');
    expect(classifyServingTemperature(50).romaji).toBe('Atsukan');
  });

  it('bounds dynamic serving temperatures safely within chilled [5, 18] and warmed [40, 50] ranges', () => {
    const chilledMin = computeDynamicServingTempC(5, {
      fatRichness: 0,
      umamiIntensity: 0,
      brineDelicacy: 100,
      smokeChar: 0,
    });
    const warmedMax = computeDynamicServingTempC(50, {
      fatRichness: 100,
      umamiIntensity: 100,
      brineDelicacy: 0,
      smokeChar: 100,
    });
    expect(chilledMin).toBe(5);
    expect(warmedMax).toBe(50);
  });

  it('includes SMV, acidity, and serving temperature grade in both EN and VI sommelier rationales', () => {
    const res = evaluateChemicalPairing(
      { fatRichness: 75, umamiIntensity: 88, brineDelicacy: 50, smokeChar: 35 },
      'artisanal_sake'
    );
    expect(res.recommended.rationaleEn).toContain('°C');
    expect(res.recommended.rationaleEn).toContain('SMV');
    expect(res.recommended.rationaleEn).toContain(res.recommended.tempGrade.romaji);
    expect(res.recommended.rationaleVi).toContain('°C');
    expect(res.recommended.rationaleVi).toContain('SMV');
  });

  it('clamps out-of-range course profile inputs gracefully into [0, 100]', () => {
    const res = evaluateChemicalPairing(
      { fatRichness: 150, umamiIntensity: -20, brineDelicacy: 101, smokeChar: -5 },
      'artisanal_sake'
    );
    expect(res.courseProfile).toEqual({
      fatRichness: 100,
      umamiIntensity: 0,
      brineDelicacy: 100,
      smokeChar: 0,
    });
  });
});

describe('Private Hinoki Counter Buyout & Cellar Allocation Calculator', () => {
  it('computes exact 10% service charge, 8% VAT, and 30% instant deposit for a 10-seat Kaiseki buyout', () => {
    const res = calculatePrivateBuyout({
      guestCount: 10,
      menuTierId: 'kaiseki', // 5,400,000 * 10 = 54,000,000
      pairingTierId: 'artisanal_sake_flight', // 2,600,000 * 10 = 26,000,000
      cellarQuantities: {},
    });

    expect(res.guestCount).toBe(10);
    expect(res.menuSubtotalVnd).toBe(54_000_000);
    expect(res.pairingSubtotalVnd).toBe(26_000_000);
    expect(res.cellarSubtotalVnd).toBe(0);
    expect(res.netSubtotalVnd).toBe(80_000_000);
    expect(res.serviceChargeRate).toBe(BUYOUT_SERVICE_CHARGE_RATE);
    expect(res.serviceChargeVnd).toBe(8_000_000); // 10%
    expect(res.vatRate).toBe(BUYOUT_VAT_RATE);
    expect(res.vatVnd).toBe(7_040_000); // 8% of 88,000,000
    expect(res.grandTotalVnd).toBe(95_040_000);
    expect(res.depositRate).toBe(BUYOUT_DEPOSIT_RATE);
    expect(res.deposit30PercentVnd).toBe(28_512_000); // 30% of 95,040,000
    expect(res.balanceDueVnd).toBe(66_528_000);
    expect(res.deposit30PercentVnd + res.balanceDueVnd).toBe(res.grandTotalVnd);
  });

  it('adds rare cellar bottle allocations cleanly into net subtotal before service charge and VAT', () => {
    const res = calculatePrivateBuyout({
      guestCount: 8,
      menuTierId: 'imperial_oma', // 8,200,000 * 8 = 65,600,000
      pairingTierId: 'none', // 0
      cellarQuantities: {
        juyondai_ryusen: 2, // 18,500,000 * 2 = 37,000,000
        krug_clos_du_mesnil: 1, // 36,000,000
      },
    });

    expect(res.cellarSubtotalVnd).toBe(73_000_000);
    expect(res.selectedCellarBottles).toHaveLength(2);
    expect(res.netSubtotalVnd).toBe(138_600_000);
    expect(res.serviceChargeVnd).toBe(13_860_000);
    expect(res.vatVnd).toBe(12_196_800);
    expect(res.grandTotalVnd).toBe(164_656_800);
    expect(res.deposit30PercentVnd).toBe(49_397_040);
    expect(res.deposit30PercentVnd + res.balanceDueVnd).toBe(res.grandTotalVnd);
  });

  it('clamps buyout seats strictly into the 6–12 private Hinoki counter range', () => {
    const under = calculatePrivateBuyout({
      guestCount: 2,
      menuTierId: 'tsuki',
      pairingTierId: 'rare_tea_flight',
      cellarQuantities: {},
    });
    const over = calculatePrivateBuyout({
      guestCount: 20,
      menuTierId: 'tsuki',
      pairingTierId: 'rare_tea_flight',
      cellarQuantities: {},
    });

    expect(under.guestCount).toBe(BUYOUT_MIN_GUESTS);
    expect(over.guestCount).toBe(BUYOUT_MAX_GUESTS);
  });

  it('preserves strict price ordering across Tsuki < Kaiseki < Imperial Oma tiers', () => {
    const totals = BUYOUT_MENU_TIERS.map(
      (tier) =>
        calculatePrivateBuyout({
          guestCount: 8,
          menuTierId: tier.id,
          pairingTierId: 'artisanal_sake_flight',
          cellarQuantities: {},
        }).grandTotalVnd
    );

    expect(totals[0]!).toBeLessThan(totals[1]!);
    expect(totals[1]!).toBeLessThan(totals[2]!);
  });

  it('ignores negative cellar quantities and caps excessive quantities at 6 bottles per lot', () => {
    const res = calculatePrivateBuyout({
      guestCount: 6,
      menuTierId: 'tsuki',
      pairingTierId: 'none',
      cellarQuantities: {
        juyondai_ryusen: -3,
        uji_gyokuro_vintage_tin: 99,
      },
    });

    expect(res.selectedCellarBottles).toHaveLength(1);
    expect(res.selectedCellarBottles[0]!.quantity).toBe(6);
    const tin = RARE_CELLAR_BOTTLES.find((b) => b.id === 'uji_gyokuro_vintage_tin')!;
    expect(res.cellarSubtotalVnd).toBe(tin.priceVnd * 6);
  });

  it('maintains exact VND-to-USD conversion parity and positive per-guest effective rates', () => {
    const res = calculatePrivateBuyout({
      guestCount: 12,
      menuTierId: 'imperial_oma',
      pairingTierId: 'grand_cru_cellar_flight',
      cellarQuantities: { aramasa_ikoku_oak: 1 },
    });

    expect(res.grandTotalUsd).toBeCloseTo(res.grandTotalVnd / 25_000, 2);
    expect(res.deposit30PercentUsd).toBeCloseTo(res.deposit30PercentVnd / 25_000, 2);
    expect(res.perGuestEffectiveVnd).toBe(Math.round(res.grandTotalVnd / 12));
  });
});
