import { getCourseById, getPairingById, type CourseId, type PairingId } from './menu';

export type CurrencyCode = 'VND' | 'USD';

export const EXCHANGE_RATE_VND_PER_USD = 25_000;
export const SERVICE_CHARGE_RATE = 0.05;
export const VAT_RATE = 0.10;
export const DEPOSIT_RATE = 0.30;
export const TATAMI_ROOM_FEE_VND = 2_500_000;

export interface PricingInput {
  courseId: CourseId;
  pairingId: PairingId;
  guestCount: number;
  isPrivateTatami: boolean;
}

export interface PricingBreakdown {
  guestCount: number;
  courseUnitVnd: number;
  pairingUnitVnd: number;
  courseSubtotalVnd: number;
  pairingSubtotalVnd: number;
  tatamiFeeVnd: number;
  tatamiFeeWaived: boolean;
  netSubtotalVnd: number;
  serviceChargeVnd: number;
  vatVnd: number;
  grandTotalVnd: number;
  depositVnd: number;
  balanceAtTableVnd: number;
}

export function calculateReservationPricing(input: PricingInput): PricingBreakdown {
  const safeGuests = Math.max(1, Math.min(6, Math.round(input.guestCount)));
  const course = getCourseById(input.courseId);
  const pairing = getPairingById(input.pairingId);

  const courseSubtotalVnd = course.priceVnd * safeGuests;
  const pairingSubtotalVnd = pairing.priceVnd * safeGuests;

  const tatamiFeeWaived = input.isPrivateTatami && input.courseId === 'kuro';
  const tatamiFeeVnd = input.isPrivateTatami && !tatamiFeeWaived ? TATAMI_ROOM_FEE_VND : 0;

  const netSubtotalVnd = courseSubtotalVnd + pairingSubtotalVnd + tatamiFeeVnd;
  const serviceChargeVnd = Math.round(netSubtotalVnd * SERVICE_CHARGE_RATE);
  const vatVnd = Math.round((netSubtotalVnd + serviceChargeVnd) * VAT_RATE);
  const grandTotalVnd = netSubtotalVnd + serviceChargeVnd + vatVnd;
  const depositVnd = Math.round(grandTotalVnd * DEPOSIT_RATE);
  const balanceAtTableVnd = grandTotalVnd - depositVnd;

  return {
    guestCount: safeGuests,
    courseUnitVnd: course.priceVnd,
    pairingUnitVnd: pairing.priceVnd,
    courseSubtotalVnd,
    pairingSubtotalVnd,
    tatamiFeeVnd,
    tatamiFeeWaived,
    netSubtotalVnd,
    serviceChargeVnd,
    vatVnd,
    grandTotalVnd,
    depositVnd,
    balanceAtTableVnd,
  };
}

export function convertVndToUsd(amountVnd: number): number {
  return amountVnd / EXCHANGE_RATE_VND_PER_USD;
}

export function formatMoney(amountVnd: number, currency: CurrencyCode): string {
  if (currency === 'USD') {
    const usd = convertVndToUsd(amountVnd);
    const hasCents = Math.abs(usd - Math.round(usd)) > 0.001;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(usd);
  }
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(amountVnd)} ₫`;
}
