import { describe, expect, it } from 'vitest';
import {
  COUNTER_SEATS,
  TATAMI_SEAT_ID,
  TOTAL_SANCTUARY_SEATS,
  areCounterSeatsContiguous,
  computeChefProximitySummary,
  getBaselineOccupiedSeatIds,
  getOccupiedSeatIds,
  getUpcomingDates,
  getWaveAvailabilityCount,
  hasOrphanSeatGap,
  suggestOptimalSeats,
  validateSeatSelection,
} from '../seating';
import {
  PAIRING_OPTIONS,
  TASTING_COURSES,
  evaluateCourseForDietary,
} from '../menu';
import {
  TATAMI_ROOM_FEE_VND,
  calculateReservationPricing,
  convertVndToUsd,
  formatMoney,
} from '../pricing';
import {
  VIETQR_BANK_INFO,
  buildVietQrEmvPayload,
  crc16CcittFalse,
  formatTransferMemo,
} from '../vietqr';
import {
  buildCheckInQrPayload,
  deleteReservation,
  generateBookingCode,
  generateReservationIcs,
  loadReservations,
  saveReservation,
  type ReservationRecord,
  type StorageAdapter,
} from '../reservation';
import { buildQrPathData, buildQrSvgDocument } from '../qrSvg';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('Seating Engine — 14-Seat Hinoki Counter & Private Tatami', () => {
  it('defines exactly 10 Hinoki counter seats + 4 core Tatami seats = 14 total seats', () => {
    expect(COUNTER_SEATS).toHaveLength(10);
    expect(TOTAL_SANCTUARY_SEATS).toBe(14);
    expect(COUNTER_SEATS.map((s) => s.id)).toEqual([
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
      'C6',
      'C7',
      'C8',
      'C9',
      'C10',
    ]);
  });

  it('generates 14 upcoming dining ISO dates sequentially', () => {
    const dates = getUpcomingDates(14, new Date(2026, 10, 27));
    expect(dates).toHaveLength(14);
    expect(dates[0]).toBe('2026-11-27');
    expect(dates[13]).toBe('2026-12-10');
  });

  it('produces deterministic baseline occupancy per date & wave and merges saved bookings', () => {
    const first = getBaselineOccupiedSeatIds('2026-12-01', 'wave-1800');
    const repeat = getBaselineOccupiedSeatIds('2026-12-01', 'wave-1800');
    expect(first).toEqual(repeat);

    const merged = getOccupiedSeatIds('2026-12-01', 'wave-1800', [
      { dateStr: '2026-12-01', waveId: 'wave-1800', seatIds: ['C5', 'C6'] },
      { dateStr: '2026-12-01', waveId: 'wave-2030', seatIds: ['C4'] },
    ]);
    expect(merged).toContain('C5');
    expect(merged).toContain('C6');
    expect(merged).not.toContain('C4');
  });

  it('enforces counter seat contiguity for groups of 2+ guests', () => {
    expect(areCounterSeatsContiguous(['C5'])).toBe(true);
    expect(areCounterSeatsContiguous(['C4', 'C5', 'C6'])).toBe(true);
    expect(areCounterSeatsContiguous(['C6', 'C4', 'C5'])).toBe(true);
    expect(areCounterSeatsContiguous(['C4', 'C6'])).toBe(false);
    expect(areCounterSeatsContiguous(['C1', 'C2', 'C4'])).toBe(false);
  });

  it('detects isolated single-seat orphan gaps created by a selection', () => {
    // C1, C2 occupied. Selecting C4, C5 traps C3 as a 1-seat orphan between C2 and C4.
    expect(hasOrphanSeatGap(['C4', 'C5'], ['C1', 'C2'])).toBe(true);
    // Selecting C3, C4 leaves no orphan between C2 and C3.
    expect(hasOrphanSeatGap(['C3', 'C4'], ['C1', 'C2'])).toBe(false);
    // Tatami selection never triggers counter orphan warning.
    expect(hasOrphanSeatGap([TATAMI_SEAT_ID], ['C1', 'C2'])).toBe(false);
  });

  it('validates occupied seat conflicts, mixed zones, party-count mismatches, and non-contiguous picks', () => {
    expect(validateSeatSelection([], 2, []).code).toBe('NO_SEAT_SELECTED');
    expect(validateSeatSelection(['C2', 'C3'], 2, ['C2']).code).toBe('SEAT_OCCUPIED');
    expect(validateSeatSelection(['C5', TATAMI_SEAT_ID], 4, []).code).toBe('MIXED_ZONES');
    expect(validateSeatSelection(['C5'], 2, []).code).toBe('PARTY_SEAT_MISMATCH');
    expect(validateSeatSelection(['C4', 'C6'], 2, []).code).toBe('NON_CONTIGUOUS');

    const ok = validateSeatSelection(['C5', 'C6'], 2, ['C1', 'C2']);
    expect(ok.valid).toBe(true);
    expect(ok.code).toBe('VALID');
  });

  it('enforces Private Tatami room party size bounds (4 to 6 guests)', () => {
    expect(validateSeatSelection([TATAMI_SEAT_ID], 3, []).code).toBe('TATAMI_MIN_GUESTS');
    expect(validateSeatSelection([TATAMI_SEAT_ID], 7, []).code).toBe('TATAMI_MAX_GUESTS');
    expect(validateSeatSelection([TATAMI_SEAT_ID], 4, []).valid).toBe(true);
    expect(validateSeatSelection([TATAMI_SEAT_ID], 6, []).valid).toBe(true);
  });

  it('computes chef proximity score and sightline tier accurately', () => {
    const prime = computeChefProximitySummary(['C5', 'C6']);
    expect(prime.averageScore).toBe(100);
    expect(prime.tierKey).toBe('prime-itamae');

    const hearth = computeChefProximitySummary(['C1', 'C2']);
    expect(hearth.averageScore).toBe(84);
    expect(hearth.tierKey).toBe('hearth-craft');

    const sommelier = computeChefProximitySummary(['C9', 'C10']);
    expect(sommelier.tierKey).toBe('sommelier-wing');

    const tatami = computeChefProximitySummary([TATAMI_SEAT_ID]);
    expect(tatami.tierKey).toBe('tatami-sanctuary');
  });

  it('suggests highest-proximity contiguous seats and falls back to Tatami when counter is tight', () => {
    const primePair = suggestOptimalSeats(2, ['C1', 'C2', 'C9', 'C10']);
    expect(primePair).toEqual(['C5', 'C6']);

    const tatamiFallback = suggestOptimalSeats(
      5,
      ['C1', 'C2', 'C5', 'C6', 'C9', 'C10']
    );
    expect(tatamiFallback).toEqual([TATAMI_SEAT_ID]);
  });

  it('calculates remaining wave seat availability accurately', () => {
    const avail = getWaveAvailabilityCount('2026-12-03', 'wave-1800', []);
    expect(avail.counterAvailable).toBeGreaterThanOrEqual(4);
    expect(avail.totalSeatsAvailable).toBe(
      avail.counterAvailable + (avail.tatamiAvailable ? 4 : 0)
    );
  });
});

describe('Menu & Dietary Filter Engine — Kaiseki Courses & Sommelier Pairing', () => {
  it('provides exactly 3 tasting courses with exact 12, 16, and 20 dish progressions', () => {
    expect(TASTING_COURSES).toHaveLength(3);
    expect(TASTING_COURSES.find((c) => c.id === 'tsuki')?.dishes).toHaveLength(12);
    expect(TASTING_COURSES.find((c) => c.id === 'kaze')?.dishes).toHaveLength(16);
    expect(TASTING_COURSES.find((c) => c.id === 'kuro')?.dishes).toHaveLength(20);
  });

  it('returns 100% original dishes safe when no dietary filters are selected', () => {
    const res = evaluateCourseForDietary('kaze', [], 'sake-curated');
    expect(res.totalCount).toBe(16);
    expect(res.safeCount).toBe(16);
    expect(res.substitutedCount).toBe(0);
    expect(res.pairingAlcoholConflict).toBe(false);
    expect(res.recommendedPairingId).toBeNull();
  });

  it('substitutes shellfish dishes automatically with authentic chef replacements', () => {
    const res = evaluateCourseForDietary('kuro', ['shellfish'], 'sake-curated');
    expect(res.substitutedCount).toBeGreaterThanOrEqual(6);
    const uniDish = res.dishes.find((d) => d.dish.id === 'uni_caviar');
    expect(uniDish?.status).toBe('substituted');
    expect(uniDish?.activeSubstitution?.nameEn).toContain('Wagyu');
  });

  it('substitutes raw fish dishes with cooked binchotan/steared preparations', () => {
    const res = evaluateCourseForDietary('tsuki', ['raw_fish'], 'none');
    expect(res.substitutedCount).toBeGreaterThanOrEqual(5);
    const safeDashi = res.dishes.find((d) => d.dish.id === 'dashi_welcome');
    expect(safeDashi?.status).toBe('safe');
    const tai = res.dishes.find((d) => d.dish.id === 'tai_sashimi');
    expect(tai?.status).toBe('substituted');
    expect(tai?.activeSubstitution?.nameEn).toContain('Seared');
  });

  it('flags alcoholic pairing conflict under Alcohol-Free filter and recommends Kyoto Tea Pairing', () => {
    const conflict = evaluateCourseForDietary('kaze', ['alcohol_free'], 'sake-curated');
    expect(conflict.pairingAlcoholConflict).toBe(true);
    expect(conflict.recommendedPairingId).toBe('artisan-tea');

    const safeTea = evaluateCourseForDietary('kaze', ['alcohol_free'], 'artisan-tea');
    expect(safeTea.pairingAlcoholConflict).toBe(false);
    expect(safeTea.recommendedPairingId).toBeNull();
  });

  it('supports combined multi-allergen filtering without leaving any dish unaccommodated', () => {
    const res = evaluateCourseForDietary(
      'kuro',
      ['shellfish', 'raw_fish', 'gluten', 'alcohol_free'],
      'grand-cru'
    );
    expect(res.totalCount).toBe(20);
    expect(res.safeCount + res.substitutedCount).toBe(20);
    for (const item of res.dishes) {
      if (item.status === 'substituted') {
        expect(item.activeSubstitution).not.toBeNull();
        expect(item.activeSubstitution!.nameEn.length).toBeGreaterThan(5);
        expect(item.activeSubstitution!.nameVi.length).toBeGreaterThan(5);
      }
    }
    expect(PAIRING_OPTIONS.find((p) => p.id === 'artisan-tea')?.containsAlcohol).toBe(false);
  });
});

describe('Pricing Engine — 5% Service Charge, 10% VAT, 30% Deposit & Currency', () => {
  it('computes exact counter dining total, 5% service, 10% VAT, 30% deposit and 70% balance', () => {
    // Kaze (4,800,000) + Sake (2,400,000) = 7,200,000 * 2 = 14,400,000 net
    // Service 5% = 720,000 -> 15,120,000
    // VAT 10% = 1,512,000 -> Grand Total = 16,632,000
    // Deposit 30% = 4,989,600 -> Balance = 11,642,400
    const pricing = calculateReservationPricing({
      courseId: 'kaze',
      pairingId: 'sake-curated',
      guestCount: 2,
      isPrivateTatami: false,
    });

    expect(pricing.courseSubtotalVnd).toBe(9_600_000);
    expect(pricing.pairingSubtotalVnd).toBe(4_800_000);
    expect(pricing.tatamiFeeVnd).toBe(0);
    expect(pricing.netSubtotalVnd).toBe(14_400_000);
    expect(pricing.serviceChargeVnd).toBe(720_000);
    expect(pricing.vatVnd).toBe(1_512_000);
    expect(pricing.grandTotalVnd).toBe(16_632_000);
    expect(pricing.depositVnd).toBe(4_989_600);
    expect(pricing.balanceAtTableVnd).toBe(11_642_400);
    expect(pricing.depositVnd + pricing.balanceAtTableVnd).toBe(pricing.grandTotalVnd);
  });

  it('applies Private Tatami hospitality fee for Tsuki/Kaze and waives it for Kuro Grand', () => {
    const kazeTatami = calculateReservationPricing({
      courseId: 'kaze',
      pairingId: 'none',
      guestCount: 4,
      isPrivateTatami: true,
    });
    expect(kazeTatami.tatamiFeeVnd).toBe(TATAMI_ROOM_FEE_VND);
    expect(kazeTatami.tatamiFeeWaived).toBe(false);

    const kuroTatami = calculateReservationPricing({
      courseId: 'kuro',
      pairingId: 'none',
      guestCount: 4,
      isPrivateTatami: true,
    });
    expect(kuroTatami.tatamiFeeVnd).toBe(0);
    expect(kuroTatami.tatamiFeeWaived).toBe(true);
  });

  it('formats VNĐ and USD currencies cleanly at fixed 25,000 exchange rate', () => {
    expect(convertVndToUsd(3_200_000)).toBe(128);
    expect(formatMoney(3_200_000, 'USD')).toBe('$128');
    expect(formatMoney(3_200_000, 'VND')).toContain('3.200.000');
  });
});

describe('VietQR EMVCo Engine — Techcombank 970407 Payload & CRC-16', () => {
  it('computes standard CRC-16/CCITT-FALSE checksum for known test vector 123456789', () => {
    expect(crc16CcittFalse('123456789')).toBe('29B1');
  });

  it('generates valid NAPAS 247 VietQR EMVCo string containing Techcombank BIN, account, amount & valid CRC', () => {
    const payload = buildVietQrEmvPayload(4_989_600, 'KURO-1201-AB12');
    expect(payload.startsWith('000201010212')).toBe(true);
    expect(payload).toContain('A000000727');
    expect(payload).toContain(VIETQR_BANK_INFO.bankBin);
    expect(payload).toContain(VIETQR_BANK_INFO.accountNumber);
    expect(payload).toContain('QRIBFTTA');
    expect(payload).toContain('5303704');
    expect(payload).toContain('54074989600');
    expect(payload).toContain(formatTransferMemo('KURO-1201-AB12'));

    const bodyWithoutCrc = payload.slice(0, -4);
    const trailingCrc = payload.slice(-4);
    expect(trailingCrc).toBe(crc16CcittFalse(bodyWithoutCrc));
  });
});

describe('Reservation Persistence, Check-In QR Pass & .ics Calendar Export', () => {
  const samplePricing = calculateReservationPricing({
    courseId: 'kaze',
    pairingId: 'artisan-tea',
    guestCount: 2,
    isPrivateTatami: false,
  });

  const sampleRecord: ReservationRecord = {
    bookingCode: generateBookingCode('2026-12-05', 'K9Q2'),
    createdAtIso: '2026-11-26T17:30:00Z',
    dateStr: '2026-12-05',
    waveId: 'wave-2030',
    seatIds: ['C5', 'C6'],
    partySize: 2,
    courseId: 'kaze',
    pairingId: 'artisan-tea',
    dietaryFilters: ['shellfish', 'alcohol_free'],
    guest: {
      fullName: 'Nguyen Minh Anh',
      email: 'minhanh@example.com',
      phone: '0909123456',
      occasion: 'anniversary',
      notes: 'Window-side quiet pacing preferred',
    },
    pricing: samplePricing,
    currencyAtBooking: 'VND',
    status: 'confirmed',
  };

  it('generates structured booking codes', () => {
    expect(sampleRecord.bookingCode).toBe('KURO-1205-K9Q2');
  });

  it('saves, loads, updates, and deletes reservations via storage adapter', () => {
    const store = createMemoryStorage();
    expect(loadReservations(store)).toEqual([]);

    const afterSave = saveReservation(sampleRecord, store);
    expect(afterSave).toHaveLength(1);
    expect(loadReservations(store)[0]?.bookingCode).toBe('KURO-1205-K9Q2');

    const afterDelete = deleteReservation('KURO-1205-K9Q2', store);
    expect(afterDelete).toHaveLength(0);
    expect(loadReservations(store)).toHaveLength(0);
  });

  it('builds structured SVG QR check-in payload containing booking ref, wave, seats & guest', () => {
    const qrPayload = buildCheckInQrPayload(sampleRecord);
    expect(qrPayload).toContain('KURO-OMAKASE-PASS');
    expect(qrPayload).toContain('REF:KURO-1205-K9Q2');
    expect(qrPayload).toContain('WAVE:2030');
    expect(qrPayload).toContain('SEATS:C5,C6');
    expect(qrPayload).toContain('COURSE:KAZE');
  });

  it('exports valid RFC 5545 .ics calendar file for both EN and VI locales', () => {
    const icsEn = generateReservationIcs(sampleRecord, 'en');
    expect(icsEn).toContain('BEGIN:VCALENDAR');
    expect(icsEn).toContain('BEGIN:VEVENT');
    expect(icsEn).toContain('DTSTART;TZID=Asia/Ho_Chi_Minh:20261205T203000');
    expect(icsEn).toContain('DTEND;TZID=Asia/Ho_Chi_Minh:20261205T224500');
    expect(icsEn).toContain('UID:KURO-1205-K9Q2@kuro-omakase.jp');
    expect(icsEn).toContain('STATUS:CONFIRMED');
    expect(icsEn).toContain('END:VCALENDAR');

    const icsVi = generateReservationIcs(sampleRecord, 'vi');
    expect(icsVi).toContain('Kaze');
    expect(icsVi).toContain('Mã đặt chỗ: KURO-1205-K9Q2');
  });
});

describe('Pure Vector QR Engine — XSS-Free SVG Matrix & Export', () => {
  it('generates crisp vector path data for VietQR payloads with quiet-zone margin', () => {
    const payload = buildVietQrEmvPayload(4_989_600, 'KURO-1205-K9Q2');
    const matrix = buildQrPathData(payload, 2);
    expect(matrix.moduleCount).toBeGreaterThanOrEqual(29);
    expect(matrix.size).toBe(matrix.moduleCount + 4);
    expect(matrix.pathData.startsWith('M')).toBe(true);
    expect(matrix.pathData).toContain('h1v1h-1z');
  });

  it('produces a valid standalone SVG document without script or unsafe tags', () => {
    const svg = buildQrSvgDocument('KURO-OMAKASE-PASS|REF:KURO-1205-K9Q2', {
      fgColor: '#15120f',
      bgColor: '#fdfbf6',
      margin: 3,
      pixelSize: 360,
    });
    expect(svg).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('fill="#fdfbf6"');
    expect(svg).toContain('fill="#15120f"');
    expect(svg).not.toContain('<script');
  });

  it('gracefully falls back when given an empty payload string', () => {
    const matrix = buildQrPathData('   ', 2);
    expect(matrix.moduleCount).toBeGreaterThanOrEqual(21);
    expect(matrix.pathData.length).toBeGreaterThan(20);
  });
});
