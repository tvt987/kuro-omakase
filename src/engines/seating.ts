export type SeatingWaveId = 'wave-1800' | 'wave-2030';
export type SeatZone = 'counter' | 'tatami';

export interface SeatingWave {
  id: SeatingWaveId;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  labelEn: string;
  labelVi: string;
  atmosphereEn: string;
  atmosphereVi: string;
}

export interface SeatDefinition {
  id: string;
  code: string;
  zone: SeatZone;
  order: number;
  chefProximityScore: number;
  wingEn: string;
  wingVi: string;
  vantageEn: string;
  vantageVi: string;
  svgPos: { x: number; y: number };
  adjacentIds: string[];
}

export type SeatValidationCode =
  | 'VALID'
  | 'NO_SEAT_SELECTED'
  | 'SEAT_OCCUPIED'
  | 'MIXED_ZONES'
  | 'PARTY_SEAT_MISMATCH'
  | 'NON_CONTIGUOUS'
  | 'TATAMI_MIN_GUESTS'
  | 'TATAMI_MAX_GUESTS';

export interface SeatValidationResult {
  valid: boolean;
  code: SeatValidationCode;
  orphanWarning: boolean;
  conflictingSeatIds: string[];
}

export interface ChefProximitySummary {
  averageScore: number;
  tierKey: 'prime-itamae' | 'hearth-craft' | 'sommelier-wing' | 'tatami-sanctuary' | 'unassigned';
  sightlineEn: string;
  sightlineVi: string;
}

export const TOTAL_SANCTUARY_SEATS = 14;
export const TATAMI_SEAT_ID = 'TATAMI';
export const TATAMI_MIN_GUESTS = 4;
export const TATAMI_MAX_GUESTS = 6;
export const COUNTER_MAX_GUESTS = 6;

export const SEATING_WAVES: readonly SeatingWave[] = [
  {
    id: 'wave-1800',
    startTime: '18:00',
    endTime: '20:15',
    durationMinutes: 135,
    labelEn: '18:00 — First Seating',
    labelVi: '18:00 — Ca Đầu (Hoàng Hôn)',
    atmosphereEn: 'Twilight Cedar Service · Freshly steamed akazu shari first batch',
    atmosphereVi: 'Ánh đèn hoàng hôn trên mặt gỗ Hinoki · Mẻ cơm giấm đỏ akazu đầu tiên',
  },
  {
    id: 'wave-2030',
    startTime: '20:30',
    endTime: '22:45',
    durationMinutes: 135,
    labelEn: '20:30 — Second Seating',
    labelVi: '20:30 — Ca Hai (Đêm Tĩnh)',
    atmosphereEn: 'Late Sanctuary Service · Unhurried sake cellar pacing',
    atmosphereVi: 'Không gian tĩnh lặng về đêm · Nhịp thưởng thức Sake thư thái',
  },
] as const;

export const COUNTER_SEATS: readonly SeatDefinition[] = [
  {
    id: 'C1',
    code: 'C1',
    zone: 'counter',
    order: 1,
    chefProximityScore: 82,
    wingEn: 'Binchotan Hearth Wing',
    wingVi: 'Cánh Bếp Than Binchotan',
    vantageEn: 'Direct aroma of Kishu binchotan charcoal searing & yakimono',
    vantageVi: 'Ngắm trực tiếp bếp than trắng Kishu Binchotan nướng cá và hương khói nhẹ',
    svgPos: { x: 108, y: 174 },
    adjacentIds: ['C2'],
  },
  {
    id: 'C2',
    code: 'C2',
    zone: 'counter',
    order: 2,
    chefProximityScore: 86,
    wingEn: 'Binchotan Hearth Wing',
    wingVi: 'Cánh Bếp Than Binchotan',
    vantageEn: 'Warm hearth glow with clear angle toward sashimi slicing station',
    vantageVi: 'Góc nhìn ấm áp gần bếp than và khu thái sashimi theo mùa',
    svgPos: { x: 108, y: 244 },
    adjacentIds: ['C1', 'C3'],
  },
  {
    id: 'C3',
    code: 'C3',
    zone: 'counter',
    order: 3,
    chefProximityScore: 91,
    wingEn: 'Corner Angle · Hearth & Knife',
    wingVi: 'Góc Quầy · Bếp Than & Nghệ Thuật Dao',
    vantageEn: 'Panoramic corner view spanning charcoal hearth and Head Itamae board',
    vantageVi: 'Tầm nhìn góc rộng bao quát bếp than trắng lẫn thớt gỗ Hinoki của Bếp Trưởng',
    svgPos: { x: 158, y: 312 },
    adjacentIds: ['C2', 'C4'],
  },
  {
    id: 'C4',
    code: 'C4',
    zone: 'counter',
    order: 4,
    chefProximityScore: 96,
    wingEn: 'Center-Left · Itamae Stage',
    wingVi: 'Trung Tâm Trái · Trước Mặt Bếp Trưởng',
    vantageEn: 'Close-range view of Yanagiba blade craft and fresh Shizuoka wasabi grating',
    vantageVi: 'Cận cảnh kỹ thuật dao Yanagiba và mài củ wasabi tươi Shizuoka trên da cá mập',
    svgPos: { x: 234, y: 322 },
    adjacentIds: ['C3', 'C5'],
  },
  {
    id: 'C5',
    code: 'C5',
    zone: 'counter',
    order: 5,
    chefProximityScore: 100,
    wingEn: 'Prime Center · Head Itamae',
    wingVi: 'Vị Trí Vàng · Chính Diện Bếp Trưởng',
    vantageEn: 'Dead-center facing Head Itamae Kenji Takahashi; hand-to-hand nigiri pass',
    vantageVi: 'Chính diện Bếp Trưởng Kenji Takahashi; nhận nigiri trực tiếp từ tay nghệ nhân',
    svgPos: { x: 312, y: 322 },
    adjacentIds: ['C4', 'C6'],
  },
  {
    id: 'C6',
    code: 'C6',
    zone: 'counter',
    order: 6,
    chefProximityScore: 100,
    wingEn: 'Prime Center · Head Itamae',
    wingVi: 'Vị Trí Vàng · Chính Diện Bếp Trưởng',
    vantageEn: 'Dead-center facing Head Itamae; unobstructed sightline to aged maguro neta box',
    vantageVi: 'Chính diện trung tâm quầy Hinoki; quan sát trọn vẹn tủ ủ cá ngừ đại dương',
    svgPos: { x: 390, y: 322 },
    adjacentIds: ['C5', 'C7'],
  },
  {
    id: 'C7',
    code: 'C7',
    zone: 'counter',
    order: 7,
    chefProximityScore: 96,
    wingEn: 'Center-Right · Itamae Stage',
    wingVi: 'Trung Tâm Phải · Trước Mặt Bếp Trưởng',
    vantageEn: 'Front-row sightline to nigiri shaping & brushed nikiri soy glaze',
    vantageVi: 'Hàng đầu ngắm nhịp nắm cơm akazu và phết nước tương nikiri ủ 3 năm',
    svgPos: { x: 468, y: 322 },
    adjacentIds: ['C6', 'C8'],
  },
  {
    id: 'C8',
    code: 'C8',
    zone: 'counter',
    order: 8,
    chefProximityScore: 90,
    wingEn: 'Sake Gallery Corner',
    wingVi: 'Góc Quầy · Phòng Sake',
    vantageEn: 'Balanced view of the Itamae stage and Edo Kiriko sake service counter',
    vantageVi: 'Góc nhìn cân bằng giữa quầy sushi chính và bàn rót Sake pha lê Edo Kiriko',
    svgPos: { x: 544, y: 312 },
    adjacentIds: ['C7', 'C9'],
  },
  {
    id: 'C9',
    code: 'C9',
    zone: 'counter',
    order: 9,
    chefProximityScore: 85,
    wingEn: 'Sommelier Cellar Wing',
    wingVi: 'Cánh Hầm Sake & Trà Đạo',
    vantageEn: 'Intimate corner next to the chilled Junmai Daiginjo cellar & sommelier station',
    vantageVi: 'Vị trí riêng tư cạnh tủ ủ Junmai Daiginjo và bàn phục vụ của Sommelier',
    svgPos: { x: 594, y: 244 },
    adjacentIds: ['C8', 'C10'],
  },
  {
    id: 'C10',
    code: 'C10',
    zone: 'counter',
    order: 10,
    chefProximityScore: 80,
    wingEn: 'Quiet Alcove · Ikebana',
    wingVi: 'Góc Tĩnh Lặng · Tokonoma',
    vantageEn: 'Most tranquil counter seat facing the seasonal pine ikebana alcove',
    vantageVi: 'Vị trí yên tĩnh nhất quầy Hinoki, hướng nhìn ra tiểu cảnh thông bonsai Tokonoma',
    svgPos: { x: 594, y: 174 },
    adjacentIds: ['C9'],
  },
] as const;

export const TATAMI_ROOM_SEAT: SeatDefinition = {
  id: TATAMI_SEAT_ID,
  code: 'T1–T4',
  zone: 'tatami',
  order: 11,
  chefProximityScore: 74,
  wingEn: 'Private Tatami Sanctuary (4–6 Pax)',
  wingVi: 'Phòng Tatami Riêng Tư (4–6 Khách)',
  vantageEn: 'Enclosed behind cedar shoji screens with sunken horigotatsu table & dedicated kaiseki host',
  vantageVi: 'Không gian khép kín sau cửa trượt shoji gỗ tuyết tùng, bàn horigotatsu và phục vụ riêng',
  svgPos: { x: 750, y: 215 },
  adjacentIds: [],
};

export const ALL_SEATS: readonly SeatDefinition[] = [...COUNTER_SEATS, TATAMI_ROOM_SEAT];

export function getSeatById(seatId: string): SeatDefinition | undefined {
  return ALL_SEATS.find((seat) => seat.id === seatId);
}

export function getUpcomingDates(count = 14, baseDate: Date = new Date()): string[] {
  const dates: string[] = [];
  const cursor = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  for (let i = 0; i < count; i += 1) {
    const d = new Date(cursor);
    d.setDate(cursor.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    dates.push(`${yyyy}-${mm}-${dd}`);
  }
  return dates;
}

function hashDateWave(dateStr: string, waveId: SeatingWaveId): number {
  const key = `${dateStr}::${waveId}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Generates realistic, deterministic baseline occupancy for a given date & wave.
 * Guarantees at least 5 contiguous or well-spaced counter seats remain available
 * so every date feels authentic while always remaining bookable.
 */
export function getBaselineOccupiedSeatIds(dateStr: string, waveId: SeatingWaveId): string[] {
  const seed = hashDateWave(dateStr, waveId);
  const patterns: readonly (readonly string[])[] = [
    ['C1', 'C2', 'C9', 'C10'],
    ['C1', 'C2', 'C8', 'C9'],
    ['C2', 'C3', 'C10'],
    ['C1', 'C9', 'C10', TATAMI_SEAT_ID],
    ['C1', 'C2', 'C3', 'C10'],
    ['C8', 'C9', 'C10'],
  ];
  const chosen = patterns[seed % patterns.length] ?? patterns[0]!;
  return [...chosen];
}

export interface BookedSlotReference {
  dateStr: string;
  waveId: SeatingWaveId;
  seatIds: string[];
}

export function getOccupiedSeatIds(
  dateStr: string,
  waveId: SeatingWaveId,
  savedReservations: readonly BookedSlotReference[] = []
): string[] {
  const occupied = new Set<string>(getBaselineOccupiedSeatIds(dateStr, waveId));
  for (const res of savedReservations) {
    if (res.dateStr === dateStr && res.waveId === waveId) {
      for (const seatId of res.seatIds) {
        occupied.add(seatId);
      }
    }
  }
  return Array.from(occupied);
}

export function areCounterSeatsContiguous(seatIds: readonly string[]): boolean {
  if (seatIds.length <= 1) return true;
  const orders: number[] = [];
  for (const id of seatIds) {
    const seat = COUNTER_SEATS.find((s) => s.id === id);
    if (!seat) return false;
    orders.push(seat.order);
  }
  orders.sort((a, b) => a - b);
  for (let i = 1; i < orders.length; i += 1) {
    if (orders[i]! - orders[i - 1]! !== 1) {
      return false;
    }
  }
  return true;
}

/**
 * Detects if a counter seat selection leaves an isolated single available seat
 * between the selection and either an occupied seat or the edge of the counter.
 */
export function hasOrphanSeatGap(
  selectedIds: readonly string[],
  occupiedIds: readonly string[]
): boolean {
  if (selectedIds.length === 0 || selectedIds.includes(TATAMI_SEAT_ID)) {
    return false;
  }
  const taken = new Set<string>([...occupiedIds, ...selectedIds]);
  const selectedSet = new Set<string>(selectedIds);

  for (let idx = 0; idx < COUNTER_SEATS.length; idx += 1) {
    const seat = COUNTER_SEATS[idx]!;
    if (taken.has(seat.id)) continue;

    const prevSeat = idx > 0 ? COUNTER_SEATS[idx - 1] : undefined;
    const nextSeat = idx < COUNTER_SEATS.length - 1 ? COUNTER_SEATS[idx + 1] : undefined;

    const prevBlocked = !prevSeat || taken.has(prevSeat.id);
    const nextBlocked = !nextSeat || taken.has(nextSeat.id);

    const touchesSelection =
      (prevSeat !== undefined && selectedSet.has(prevSeat.id)) ||
      (nextSeat !== undefined && selectedSet.has(nextSeat.id));

    if (prevBlocked && nextBlocked && touchesSelection) {
      return true;
    }
  }
  return false;
}

export function validateSeatSelection(
  selectedIds: readonly string[],
  partySize: number,
  occupiedIds: readonly string[]
): SeatValidationResult {
  if (selectedIds.length === 0) {
    return {
      valid: false,
      code: 'NO_SEAT_SELECTED',
      orphanWarning: false,
      conflictingSeatIds: [],
    };
  }

  const occupiedSet = new Set(occupiedIds);
  const conflicts = selectedIds.filter((id) => occupiedSet.has(id));
  if (conflicts.length > 0) {
    return {
      valid: false,
      code: 'SEAT_OCCUPIED',
      orphanWarning: false,
      conflictingSeatIds: conflicts,
    };
  }

  const hasTatami = selectedIds.includes(TATAMI_SEAT_ID);
  const hasCounter = selectedIds.some((id) => id !== TATAMI_SEAT_ID);

  if (hasTatami && hasCounter) {
    return {
      valid: false,
      code: 'MIXED_ZONES',
      orphanWarning: false,
      conflictingSeatIds: [],
    };
  }

  if (hasTatami) {
    if (partySize < TATAMI_MIN_GUESTS) {
      return {
        valid: false,
        code: 'TATAMI_MIN_GUESTS',
        orphanWarning: false,
        conflictingSeatIds: [],
      };
    }
    if (partySize > TATAMI_MAX_GUESTS) {
      return {
        valid: false,
        code: 'TATAMI_MAX_GUESTS',
        orphanWarning: false,
        conflictingSeatIds: [],
      };
    }
    return {
      valid: true,
      code: 'VALID',
      orphanWarning: false,
      conflictingSeatIds: [],
    };
  }

  if (selectedIds.length !== partySize) {
    return {
      valid: false,
      code: 'PARTY_SEAT_MISMATCH',
      orphanWarning: false,
      conflictingSeatIds: [],
    };
  }

  if (!areCounterSeatsContiguous(selectedIds)) {
    return {
      valid: false,
      code: 'NON_CONTIGUOUS',
      orphanWarning: false,
      conflictingSeatIds: [],
    };
  }

  return {
    valid: true,
    code: 'VALID',
    orphanWarning: hasOrphanSeatGap(selectedIds, occupiedIds),
    conflictingSeatIds: [],
  };
}

export function computeChefProximitySummary(selectedIds: readonly string[]): ChefProximitySummary {
  if (selectedIds.length === 0) {
    return {
      averageScore: 0,
      tierKey: 'unassigned',
      sightlineEn: 'Select seats on the Hinoki counter or Private Tatami room to inspect sightlines.',
      sightlineVi: 'Chọn ghế trên quầy gỗ Hinoki hoặc phòng Tatami để xem góc nhìn tới Bếp Trưởng.',
    };
  }

  if (selectedIds.includes(TATAMI_SEAT_ID)) {
    return {
      averageScore: TATAMI_ROOM_SEAT.chefProximityScore,
      tierKey: 'tatami-sanctuary',
      sightlineEn: TATAMI_ROOM_SEAT.vantageEn,
      sightlineVi: TATAMI_ROOM_SEAT.vantageVi,
    };
  }

  const seats = selectedIds
    .map((id) => getSeatById(id))
    .filter((s): s is SeatDefinition => s !== undefined);

  if (seats.length === 0) {
    return {
      averageScore: 0,
      tierKey: 'unassigned',
      sightlineEn: 'Select seats on the Hinoki counter.',
      sightlineVi: 'Chọn ghế trên quầy gỗ Hinoki.',
    };
  }

  const avg = Math.round(
    seats.reduce((acc, seat) => acc + seat.chefProximityScore, 0) / seats.length
  );
  const avgOrder = seats.reduce((acc, seat) => acc + seat.order, 0) / seats.length;

  if (avg >= 95) {
    return {
      averageScore: avg,
      tierKey: 'prime-itamae',
      sightlineEn: 'Front-Row Head Itamae Stage · Direct hand-to-hand nigiri presentation & knife craft',
      sightlineVi: 'Hàng Đầu Chính Diện Bếp Trưởng · Nhận nigiri trực tiếp từ tay nghệ nhân và ngắm kỹ nghệ dao',
    };
  }

  if (avgOrder <= 4) {
    return {
      averageScore: avg,
      tierKey: 'hearth-craft',
      sightlineEn: 'Binchotan Hearth & Sashimi Sightline · Aromatic white charcoal searing view',
      sightlineVi: 'Tầm Nhìn Bếp Than Binchotan & Sashimi · Ngắm kỹ nghệ nướng than trắng Kishu',
    };
  }

  return {
    averageScore: avg,
    tierKey: 'sommelier-wing',
    sightlineEn: 'Sommelier Gallery & Tokonoma Wing · Serene pacing beside the Junmai Daiginjo cellar',
    sightlineVi: 'Cánh Hầm Sake & Tokonoma · Nhịp phục vụ tĩnh tại bên bộ sưu tập Junmai Daiginjo',
  };
}

/**
 * Finds the best contiguous block of counter seats ranked by chef proximity
 * (and penalizing orphan gaps), or selects the Private Tatami room when appropriate.
 */
export function suggestOptimalSeats(
  partySize: number,
  occupiedIds: readonly string[],
  preferTatami = false
): string[] {
  const occupiedSet = new Set(occupiedIds);

  if (
    preferTatami &&
    partySize >= TATAMI_MIN_GUESTS &&
    partySize <= TATAMI_MAX_GUESTS &&
    !occupiedSet.has(TATAMI_SEAT_ID)
  ) {
    return [TATAMI_SEAT_ID];
  }

  let bestBlock: string[] = [];
  let bestScore = -1;

  for (let start = 0; start <= COUNTER_SEATS.length - partySize; start += 1) {
    const windowSeats = COUNTER_SEATS.slice(start, start + partySize);
    if (windowSeats.some((s) => occupiedSet.has(s.id))) {
      continue;
    }
    const candidateIds = windowSeats.map((s) => s.id);
    const avgProx =
      windowSeats.reduce((sum, s) => sum + s.chefProximityScore, 0) / windowSeats.length;
    const orphanPenalty = hasOrphanSeatGap(candidateIds, occupiedIds) ? 6 : 0;
    const compositeScore = avgProx - orphanPenalty;

    if (compositeScore > bestScore) {
      bestScore = compositeScore;
      bestBlock = candidateIds;
    }
  }

  if (bestBlock.length > 0) {
    return bestBlock;
  }

  if (
    partySize >= TATAMI_MIN_GUESTS &&
    partySize <= TATAMI_MAX_GUESTS &&
    !occupiedSet.has(TATAMI_SEAT_ID)
  ) {
    return [TATAMI_SEAT_ID];
  }

  return [];
}

export function getWaveAvailabilityCount(
  dateStr: string,
  waveId: SeatingWaveId,
  savedReservations: readonly BookedSlotReference[] = []
): { counterAvailable: number; tatamiAvailable: boolean; totalSeatsAvailable: number } {
  const occupied = new Set(getOccupiedSeatIds(dateStr, waveId, savedReservations));
  const counterAvailable = COUNTER_SEATS.filter((s) => !occupied.has(s.id)).length;
  const tatamiAvailable = !occupied.has(TATAMI_SEAT_ID);
  return {
    counterAvailable,
    tatamiAvailable,
    totalSeatsAvailable: counterAvailable + (tatamiAvailable ? 4 : 0),
  };
}
