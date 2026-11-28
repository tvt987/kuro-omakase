import { describe, expect, it } from 'vitest';
import {
  EDOMAE_3D_COURSES,
  HINOKI_14_SEATS,
  HINOKI_CAMERA_PRESETS,
  HINOKI_SEAT_IDS,
  HINOKI_TOTAL_SEATS,
  areHinokiSeatsContiguous,
  attemptLockHinokiSeat,
  classifySakeTemperature,
  computeJukuseiCourseState,
  deriveReservedHinokiSeats,
  evaluateAntiOrphanSeatRule,
  findOrphanGapSeats,
  getEdomaeCourseById,
  getHinokiSeatById,
  getHinokiSeatStatuses,
  selectSeatPairForAnchor,
  spawnBinchotanEmberBurst,
  stepEmberParticle,
  suggestOrphanFreeSeats,
  type EdomaeCourseId,
  type HinokiSeatId,
} from '../hinoki3dEngine';

describe('Kuro Omakase v4.0 — 3D Kyoto Hinoki 14-Seat Counter Engine', () => {
  it('1. defines exactly 14 unique Hinoki counter seats from S01 through S14', () => {
    expect(HINOKI_TOTAL_SEATS).toBe(14);
    expect(HINOKI_14_SEATS).toHaveLength(14);
    expect(new Set(HINOKI_SEAT_IDS).size).toBe(14);
    expect(HINOKI_SEAT_IDS[0]).toBe('S01');
    expect(HINOKI_SEAT_IDS[13]).toBe('S14');
  });

  it('2. models an authentic L-shaped counter geometry (S01..S10 main span + S11..S14 return wing)', () => {
    const mainSpan = HINOKI_14_SEATS.slice(0, 10);
    const returnWing = HINOKI_14_SEATS.slice(10, 14);

    // Main span lies along constant z = 1.18 with strictly increasing x
    for (let i = 0; i < mainSpan.length; i += 1) {
      expect(mainSpan[i]!.position.z).toBeCloseTo(1.18, 2);
      if (i > 0) {
        expect(mainSpan[i]!.position.x).toBeGreaterThan(mainSpan[i - 1]!.position.x);
      }
    }

    // Return L-wing lies along constant x = 3.85 with strictly decreasing z
    for (let i = 0; i < returnWing.length; i += 1) {
      expect(returnWing[i]!.position.x).toBeCloseTo(3.85, 2);
      if (i > 0) {
        expect(returnWing[i]!.position.z).toBeLessThan(returnWing[i - 1]!.position.z);
      }
    }
  });

  it('3. enforces Chef Blade Sightline scores spanning exactly 68% to 100% with S07 at 98% Front-Row', () => {
    const scores = HINOKI_14_SEATS.map((s) => s.chefBladeSightline);
    expect(Math.min(...scores)).toBe(68);
    expect(Math.max(...scores)).toBe(100);

    const seat6 = getHinokiSeatById('S06');
    const seat7 = getHinokiSeatById('S07');
    expect(seat6.chefBladeSightline).toBe(100);
    expect(seat7.chefBladeSightline).toBe(98);
    expect(seat7.sightlineBadgeEn).toContain('98%');
  });

  it('4. maps acoustics proximity cleanly within [68, 99] peaking at Head Itamae center', () => {
    for (const seat of HINOKI_14_SEATS) {
      expect(seat.acousticsProximity).toBeGreaterThanOrEqual(68);
      expect(seat.acousticsProximity).toBeLessThanOrEqual(99);
    }
    expect(getHinokiSeatById('S06').acousticsProximity).toBeGreaterThan(
      getHinokiSeatById('S14').acousticsProximity
    );
  });

  it('5. derives 3D reserved Hinoki seats from legacy counter & Tatami occupancy deterministically', () => {
    const reserved = deriveReservedHinokiSeats(['C1', 'C2', 'C10', 'TATAMI'], ['S04']);
    expect(reserved).toEqual(['S01', 'S02', 'S04', 'S10', 'S11', 'S12', 'S13', 'S14']);
  });

  it('6. classifies seat statuses accurately into Available, Reserved, and Selected', () => {
    const snapshots = getHinokiSeatStatuses(['S01', 'S02'], ['S07', 'S08']);
    const byId = new Map(snapshots.map((item) => [item.seat.id, item.status]));
    expect(byId.get('S01')).toBe('Reserved');
    expect(byId.get('S02')).toBe('Reserved');
    expect(byId.get('S07')).toBe('Selected');
    expect(byId.get('S08')).toBe('Selected');
    expect(byId.get('S06')).toBe('Available');
  });

  it('7. gives Reserved priority over Selected if an occupied seat is passed in both arrays', () => {
    const snapshots = getHinokiSeatStatuses(['S07'], ['S07']);
    const s7 = snapshots.find((item) => item.seat.id === 'S07');
    expect(s7?.status).toBe('Reserved');
  });

  it('8. detects contiguous vs non-contiguous seat selections accurately', () => {
    expect(areHinokiSeatsContiguous(['S06'])).toBe(true);
    expect(areHinokiSeatsContiguous(['S06', 'S07'])).toBe(true);
    expect(areHinokiSeatsContiguous(['S08', 'S07', 'S06'])).toBe(true);
    expect(areHinokiSeatsContiguous(['S05', 'S07'])).toBe(false);
    expect(areHinokiSeatsContiguous(['S01', 'S14'])).toBe(false);
  });

  it('9. detects isolated 1-seat orphan gaps wedged between selection and counter edge', () => {
    // Selecting S02 when S01 is open leaves S01 isolated at counter edge
    expect(findOrphanGapSeats(['S02', 'S03'], [])).toEqual(['S01']);
    // Selecting S01 + S02 leaves zero orphan gaps
    expect(findOrphanGapSeats(['S01', 'S02'], [])).toEqual([]);
  });

  it('10. detects isolated 1-seat orphan gaps wedged between selection and an already Reserved seat', () => {
    // Reserved S01, S02; selecting S04, S05 leaves S03 stranded alone
    expect(findOrphanGapSeats(['S04', 'S05'], ['S01', 'S02'])).toEqual(['S03']);
    // Shifting left to S03, S04 eliminates the orphan gap
    expect(findOrphanGapSeats(['S03', 'S04'], ['S01', 'S02'])).toEqual([]);
  });

  it('11. triggers HTTP 409 ORPHAN_GAP_BLOCKED with a valid orphan-free suggestion when pair leaves a 1-seat gap', () => {
    const reserved: HinokiSeatId[] = ['S01', 'S02', 'S09', 'S10'];
    const result = evaluateAntiOrphanSeatRule(['S04', 'S05'], reserved);

    expect(result.allowed).toBe(false);
    expect(result.httpStatus).toBe(409);
    expect(result.reasonCode).toBe('ORPHAN_GAP_BLOCKED');
    expect(result.createsOrphanGap).toBe(true);
    expect(result.orphanSeatIds).toEqual(['S03']);
    expect(result.suggestedAlternative).toHaveLength(2);
    expect(findOrphanGapSeats(result.suggestedAlternative, reserved)).toEqual([]);
  });

  it('12. returns HTTP 409 SEAT_ALREADY_RESERVED when attempting to lock an occupied seat', () => {
    const attempt = attemptLockHinokiSeat(['S02'], ['S01', 'S02']);
    expect(attempt.httpStatus).toBe(409);
    expect(attempt.lockedSeatIds).toEqual([]);
    expect(attempt.evaluation.reasonCode).toBe('SEAT_ALREADY_RESERVED');
    expect(attempt.evaluation.reservedConflicts).toEqual(['S02']);
  });

  it('13. returns HTTP 409 NON_CONTIGUOUS_PAIR when pair seats are separated', () => {
    const attempt = attemptLockHinokiSeat(['S05', 'S07'], ['S01', 'S02']);
    expect(attempt.httpStatus).toBe(409);
    expect(attempt.evaluation.nonContiguous).toBe(true);
    expect(attempt.evaluation.reasonCode).toBe('NON_CONTIGUOUS_PAIR');
  });

  it('14. returns HTTP 409 EMPTY_SELECTION when candidate seat list is empty', () => {
    const evaluation = evaluateAntiOrphanSeatRule([], ['S01']);
    expect(evaluation.httpStatus).toBe(409);
    expect(evaluation.reasonCode).toBe('EMPTY_SELECTION');
    expect(evaluation.suggestedAlternative.length).toBe(1);
  });

  it('15. approves HTTP 200 OK when prime front-row seats S06 + S07 leave zero orphan gaps', () => {
    const reserved: HinokiSeatId[] = ['S01', 'S02', 'S09', 'S10'];
    // S03..S08 open (6 seats); S06+S07 leaves S03,S04,S05 (3 left) and S08 (wait — S08 alone!)
    // Let's check: with S10 reserved and S09 open, S06+S07 leaves S08+S09 (2 open) -> ZERO orphan!
    const cleanReserved: HinokiSeatId[] = ['S01', 'S02', 'S10'];
    const attempt = attemptLockHinokiSeat(['S06', 'S07'], cleanReserved);

    expect(attempt.httpStatus).toBe(200);
    expect(attempt.lockedSeatIds).toEqual(['S06', 'S07']);
    expect(attempt.evaluation.allowed).toBe(true);
    expect(attempt.evaluation.createsOrphanGap).toBe(false);
    // Verify the strict case with S09 reserved actually flags S08 as orphan!
    expect(findOrphanGapSeats(['S06', 'S07'], reserved)).toEqual(['S08']);
  });

  it('16. permits booking when NO orphan-free alternative exists across the entire counter', () => {
    // Only S05, S06, S07 remain available -> any pair leaves either S05 or S07 alone
    const reserved = HINOKI_SEAT_IDS.filter((id) => !['S05', 'S06', 'S07'].includes(id));
    const evaluation = evaluateAntiOrphanSeatRule(['S06', 'S07'], reserved);
    expect(evaluation.httpStatus).toBe(200);
    expect(evaluation.allowed).toBe(true);
    expect(evaluation.createsOrphanGap).toBe(true);
  });

  it('17. selectSeatPairForAnchor picks the orphan-free higher-sightline neighbor automatically', () => {
    const reserved: HinokiSeatId[] = ['S01', 'S02', 'S10'];
    // Clicking S07 for party of 2: [S06, S07] has zero orphans and sightline 100+98 vs [S07, S08] leaving S09 orphan
    const pair = selectSeatPairForAnchor('S07', 2, reserved);
    expect(pair).toEqual(['S06', 'S07']);
    expect(findOrphanGapSeats(pair, reserved)).toEqual([]);
  });

  it('18. suggestOrphanFreeSeats picks highest sightline contiguous block without orphan gaps', () => {
    const reserved: HinokiSeatId[] = ['S01', 'S02', 'S09', 'S10'];
    const bestPair = suggestOrphanFreeSeats(2, reserved);
    expect(bestPair).toHaveLength(2);
    expect(areHinokiSeatsContiguous(bestPair)).toBe(true);
    expect(findOrphanGapSeats(bestPair, reserved)).toEqual([]);
    // With S03..S08 open, S05+S06 leaves S03,S04 (2) and S07,S08 (2) with avg sightline 98!
    expect(bestPair).toEqual(['S05', 'S06']);
  });
});

describe('Kuro Omakase v4.0 — Procedural Edomae Course & Jukusei Chemistry Engine', () => {
  it('19. exposes all 4 iconic Edomae courses with authentic Japanese titles & origins', () => {
    const ids = EDOMAE_3D_COURSES.map((c) => c.id);
    expect(ids).toEqual([
      'otoro_hon_maguro',
      'hokkaido_bafun_uni',
      'nodoguro_aburi',
      'kohada_edomae',
    ]);
    for (const course of EDOMAE_3D_COURSES) {
      expect(course.nameJp.length).toBeGreaterThan(2);
      expect(course.sakePairingName.length).toBeGreaterThan(5);
    }
  });

  it('20. peaks Ōtoro Hon-Maguro Inosinate Umami (IMP mg/100g) at Day 10 over Day 1 and Day 14', () => {
    const day1 = computeJukuseiCourseState('otoro_hon_maguro', 1, 0);
    const day10 = computeJukuseiCourseState('otoro_hon_maguro', 10, 0);
    const day14 = computeJukuseiCourseState('otoro_hon_maguro', 14, 0);

    expect(day10.impMgPer100g).toBeGreaterThan(day1.impMgPer100g + 100);
    expect(day10.impMgPer100g).toBeGreaterThan(day14.impMgPer100g);
    expect(day1.maturationPhase).toBe('FRESH_RIGOR');
    expect(day10.maturationPhase).toBe('PEAK_UMAMI');
    expect(day14.maturationPhase).toBe('CONCENTRATED');
  });

  it('21. increases Tenderness monotonically across Day 1 -> Day 14 for aged cuts', () => {
    const courses: EdomaeCourseId[] = ['otoro_hon_maguro', 'nodoguro_aburi', 'kohada_edomae'];
    for (const id of courses) {
      let prev = 0;
      for (let day = 1; day <= 14; day += 1) {
        const state = computeJukuseiCourseState(id, day, 0);
        expect(state.tendernessScore).toBeGreaterThanOrEqual(prev);
        prev = state.tendernessScore;
      }
    }
  });

  it('22. models Hokkaido Bafun Uni as gunkan presentation peaking fresh at Day 1–2', () => {
    const day2 = computeJukuseiCourseState('hokkaido_bafun_uni', 2, 0);
    const day12 = computeJukuseiCourseState('hokkaido_bafun_uni', 12, 0);

    expect(day2.visuals.presentationStyle).toBe('gunkan');
    expect(day2.maturationPhase).toBe('PEAK_UMAMI');
    expect(day2.impMgPer100g).toBeGreaterThan(day12.impMgPer100g);
    expect(day2.optimalSakeTempC).toBeLessThanOrEqual(14);
  });

  it('23. models Nodoguro Aburi with maximum Binchōtan sear affinity and warm Nurukan sake shift', () => {
    const raw = computeJukuseiCourseState('nodoguro_aburi', 7, 0);
    const seared = computeJukuseiCourseState('nodoguro_aburi', 7, 1);

    expect(raw.maturationPhase).toBe('PEAK_UMAMI');
    expect(seared.impMgPer100g).toBeGreaterThan(raw.impMgPer100g);
    expect(seared.optimalSakeTempC).toBeGreaterThanOrEqual(40);
    expect(seared.sakeTempLabelEn).toContain('Nurukan');
    expect(seared.visuals.crustCaramelizationPct).toBe(100);
    expect(seared.visuals.surfaceTempC).toBeGreaterThan(170);
  });

  it('24. models Kohada Edomae silver-skin shime cure peaking around Day 4', () => {
    const day1 = computeJukuseiCourseState('kohada_edomae', 1, 0);
    const day4 = computeJukuseiCourseState('kohada_edomae', 4, 0);
    const day14 = computeJukuseiCourseState('kohada_edomae', 14, 0);

    expect(day4.maturationPhase).toBe('PEAK_UMAMI');
    expect(day4.impMgPer100g).toBeGreaterThan(day1.impMgPer100g);
    expect(day4.impMgPer100g).toBeGreaterThan(day14.impMgPer100g);
    expect(getEdomaeCourseById('kohada_edomae').presentationStyle).toBe('nigiri');
  });

  it('25. shifts 3D neta color & marbling intensity organically from Day 1 -> Day 10 -> Day 14', () => {
    const d1 = computeJukuseiCourseState('otoro_hon_maguro', 1, 0);
    const d10 = computeJukuseiCourseState('otoro_hon_maguro', 10, 0);
    const d14 = computeJukuseiCourseState('otoro_hon_maguro', 14, 0);

    expect(d1.visuals.baseColorHex).not.toBe(d10.visuals.baseColorHex);
    expect(d10.visuals.baseColorHex).not.toBe(d14.visuals.baseColorHex);
    expect(d10.visuals.marblingIntensity).toBeGreaterThan(d1.visuals.marblingIntensity);
    expect(d1.visuals.baseColorHex).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('26. clamps out-of-range aging days and sear progress safely without NaN', () => {
    const low = computeJukuseiCourseState('otoro_hon_maguro', -5, -2);
    const high = computeJukuseiCourseState('otoro_hon_maguro', 99, 5);

    expect(low.agingDay).toBe(1);
    expect(low.searProgress).toBe(0);
    expect(low.visuals.emberBurstEnergy).toBe(0);

    expect(high.agingDay).toBe(14);
    expect(high.searProgress).toBe(1);
    expect(Number.isFinite(high.impMgPer100g)).toBe(true);
    expect(high.visuals.emberBurstEnergy).toBeGreaterThan(0.8);
  });

  it('27. classifies traditional Japanese Sake serving temperatures across Hana-bie to Jōkan', () => {
    expect(classifySakeTemperature(8).labelEn).toContain('Hana-bie');
    expect(classifySakeTemperature(13).labelEn).toContain('Suzu-bie');
    expect(classifySakeTemperature(20).labelEn).toContain('Hiya');
    expect(classifySakeTemperature(40).labelEn).toContain('Nurukan');
    expect(classifySakeTemperature(46).labelEn).toContain('Jōkan');
  });

  it('28. spawns deterministic seeded Binchōtan ember bursts with finite upward velocities', () => {
    const burstA = spawnBinchotanEmberBurst(42, 64, { x: 0.65, y: 0.94, z: 0.28 });
    const burstB = spawnBinchotanEmberBurst(42, 64, { x: 0.65, y: 0.94, z: 0.28 });
    const burstC = spawnBinchotanEmberBurst(99, 64, { x: 0.65, y: 0.94, z: 0.28 });

    expect(burstA).toHaveLength(64);
    expect(burstA).toEqual(burstB);
    expect(burstA[0]).not.toEqual(burstC[0]);

    for (const p of burstA) {
      expect(p.vy).toBeGreaterThan(0.25);
      expect(p.heat).toBeGreaterThanOrEqual(0.85);
      expect(p.heat).toBeLessThanOrEqual(1);
    }
  });

  it('29. integrates Binchōtan ember particle physics with rising buoyancy and thermal cooling', () => {
    const initial = spawnBinchotanEmberBurst(7, 1, { x: 0.65, y: 0.94, z: 0.28 })[0]!;
    let current = initial;
    for (let i = 0; i < 20; i += 1) {
      current = stepEmberParticle(current, 0.03);
    }
    expect(current.y).toBeGreaterThan(initial.y);
    expect(current.age).toBeCloseTo(0.6, 4);
    expect(current.heat).toBeLessThan(initial.heat);
    expect(current.heat).toBeGreaterThanOrEqual(0);
  });

  it('30. aligns camera presets accurately: Seat #7 POV at S07 and Macro Nigiri centered on lacquer geta', () => {
    const s7 = getHinokiSeatById('S07');
    const pov = HINOKI_CAMERA_PRESETS.seat7_pov;
    const macro = HINOKI_CAMERA_PRESETS.macro_nigiri;
    const theater = HINOKI_CAMERA_PRESETS.counter_theater;

    expect(pov.position.x).toBeCloseTo(s7.position.x, 2);
    expect(pov.target.z).toBeLessThan(pov.position.z);
    expect(macro.fov).toBeLessThan(theater.fov);
    expect(macro.target.x).toBeCloseTo(s7.position.x, 2);
  });
});
