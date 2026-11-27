import type { CourseId, DietaryTag, PairingId } from './menu';
import { getCourseById, getPairingById } from './menu';
import type { CurrencyCode, PricingBreakdown } from './pricing';
import { SEATING_WAVES, TATAMI_SEAT_ID, type SeatingWaveId } from './seating';

export type OccasionId = 'quiet_evening' | 'anniversary' | 'business_hosting' | 'birthday';

export interface GuestDetails {
  fullName: string;
  email: string;
  phone: string;
  occasion: OccasionId;
  notes: string;
}

export interface ReservationRecord {
  bookingCode: string;
  createdAtIso: string;
  dateStr: string;
  waveId: SeatingWaveId;
  seatIds: string[];
  partySize: number;
  courseId: CourseId;
  pairingId: PairingId;
  dietaryFilters: DietaryTag[];
  guest: GuestDetails;
  pricing: PricingBreakdown;
  currencyAtBooking: CurrencyCode;
  status: 'confirmed';
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const RESERVATIONS_STORAGE_KEY = 'kuro_omakase_reservations_v1';

function getDefaultStorage(): StorageAdapter | null {
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

export function generateBookingCode(dateStr: string, nonce?: string): string {
  const parts = dateStr.split('-');
  const mmdd = parts.length === 3 ? `${parts[1]}${parts[2]}` : '0101';
  const suffix = (
    nonce ??
    Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'K')
  )
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, 'X');
  return `KURO-${mmdd}-${suffix}`;
}

export function loadReservations(storage?: StorageAdapter | null): ReservationRecord[] {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return [];
  try {
    const raw = store.getItem(RESERVATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ReservationRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ReservationRecord).bookingCode === 'string' &&
        Array.isArray((item as ReservationRecord).seatIds)
    );
  } catch {
    return [];
  }
}

export function saveReservation(
  record: ReservationRecord,
  storage?: StorageAdapter | null
): ReservationRecord[] {
  const store = storage === undefined ? getDefaultStorage() : storage;
  const existing = loadReservations(store);
  const filtered = existing.filter((r) => r.bookingCode !== record.bookingCode);
  const next = [record, ...filtered];
  if (store) {
    try {
      store.setItem(RESERVATIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors gracefully
    }
  }
  return next;
}

export function deleteReservation(
  bookingCode: string,
  storage?: StorageAdapter | null
): ReservationRecord[] {
  const store = storage === undefined ? getDefaultStorage() : storage;
  const existing = loadReservations(store);
  const next = existing.filter((r) => r.bookingCode !== bookingCode);
  if (store) {
    try {
      store.setItem(RESERVATIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  }
  return next;
}

export function buildCheckInQrPayload(reservation: ReservationRecord): string {
  const seatsLabel = reservation.seatIds.includes(TATAMI_SEAT_ID)
    ? 'TATAMI-PRIVATE'
    : reservation.seatIds.join(',');
  return [
    'KURO-OMAKASE-PASS',
    `REF:${reservation.bookingCode}`,
    `DATE:${reservation.dateStr}`,
    `WAVE:${reservation.waveId === 'wave-1800' ? '1800' : '2030'}`,
    `SEATS:${seatsLabel}`,
    `PAX:${reservation.partySize}`,
    `COURSE:${reservation.courseId.toUpperCase()}`,
    `GUEST:${reservation.guest.fullName.trim().slice(0, 28)}`,
  ].join('|');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/**
 * Generates an RFC 5545 .ics calendar invite for the guest's Omakase reservation.
 */
export function generateReservationIcs(
  reservation: ReservationRecord,
  lang: 'en' | 'vi' = 'en'
): string {
  const wave = SEATING_WAVES.find((w) => w.id === reservation.waveId) ?? SEATING_WAVES[0]!;
  const course = getCourseById(reservation.courseId);
  const pairing = getPairingById(reservation.pairingId);

  const dateCompact = reservation.dateStr.replace(/-/g, '');
  const startCompact = `${wave.startTime.replace(':', '')}00`;
  const endCompact = `${wave.endTime.replace(':', '')}00`;
  const stamp = reservation.createdAtIso.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

  const seatSummary = reservation.seatIds.includes(TATAMI_SEAT_ID)
    ? lang === 'vi'
      ? 'Phòng Tatami Riêng Tư'
      : 'Private Tatami Sanctuary'
    : `Hinoki Counter (${reservation.seatIds.join(', ')})`;

  const summary =
    lang === 'vi'
      ? `Kuro Omakase — ${course.nameVi} (${seatSummary})`
      : `Kuro Omakase — ${course.nameEn} (${seatSummary})`;

  const descriptionLines = [
    `${lang === 'vi' ? 'Mã đặt chỗ' : 'Booking Reference'}: ${reservation.bookingCode}`,
    `${lang === 'vi' ? 'Khách hàng' : 'Guest'}: ${reservation.guest.fullName} (${reservation.partySize} pax)`,
    `${lang === 'vi' ? 'Vị trí' : 'Seating'}: ${seatSummary}`,
    `${lang === 'vi' ? 'Thực đơn' : 'Course'}: ${lang === 'vi' ? course.nameVi : course.nameEn}`,
    `${lang === 'vi' ? 'Đồ uống' : 'Pairing'}: ${lang === 'vi' ? pairing.nameVi : pairing.nameEn}`,
    reservation.dietaryFilters.length > 0
      ? `${lang === 'vi' ? 'Lưu ý dị ứng' : 'Dietary Notes'}: ${reservation.dietaryFilters.join(', ')}`
      : `${lang === 'vi' ? 'Lưu ý dị ứng' : 'Dietary Notes'}: None`,
    `${lang === 'vi' ? 'Lưu ý' : 'Arrival'}: ${
      lang === 'vi'
        ? 'Vui lòng có mặt trước 10 phút. Tránh sử dụng nước hoa nồng để giữ trọn hương gỗ Hinoki.'
        : 'Please arrive 10 minutes prior. Kindly refrain from strong fragrances to preserve the Hinoki aroma.'
    }`,
  ].join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kuro Omakase//Hinoki Sanctuary Reservation//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${reservation.bookingCode}@kuro-omakase.jp`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Asia/Ho_Chi_Minh:${dateCompact}T${startCompact}`,
    `DTEND;TZID=Asia/Ho_Chi_Minh:${dateCompact}T${endCompact}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    'LOCATION:Kuro Omakase\\, 18A Ngo Van Nam\\, Ben Nghe\\, District 1\\, Ho Chi Minh City',
    `DESCRIPTION:${escapeIcsText(descriptionLines)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}
