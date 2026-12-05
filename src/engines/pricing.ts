import { getCourseById, getPairingById, type CourseId, type PairingId } from './menu';

export type CurrencyCode = 'JPY' | 'USD' | 'VND' | 'SGD';

export const SUPPORTED_CURRENCIES: readonly CurrencyCode[] = ['JPY', 'USD', 'VND', 'SGD'];

export const EXCHANGE_RATE_VND_PER_USD = 25_000;
export const EXCHANGE_RATE_VND_PER_JPY = 165;
export const EXCHANGE_RATE_VND_PER_SGD = 18_750;

export const EXCHANGE_RATES_VND: Readonly<Record<CurrencyCode, number>> = {
  VND: 1,
  USD: EXCHANGE_RATE_VND_PER_USD,
  JPY: EXCHANGE_RATE_VND_PER_JPY,
  SGD: EXCHANGE_RATE_VND_PER_SGD,
};

export const SERVICE_CHARGE_RATE = 0.05;
export const VAT_RATE = 0.10;
export const DEPOSIT_RATE = 0.30;
export const TATAMI_ROOM_FEE_VND = 2_500_000;

export interface PricingInput {
  courseId: CourseId;
  pairingId: PairingId;
  guestCount: number;
  isPrivateTatami: boolean;
  supplementsPerGuestVnd?: number;
  overrideCourseUnitVnd?: number;
}

export interface PricingBreakdown {
  guestCount: number;
  courseUnitVnd: number;
  pairingUnitVnd: number;
  supplementsUnitVnd: number;
  courseSubtotalVnd: number;
  pairingSubtotalVnd: number;
  supplementsSubtotalVnd: number;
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

  const courseUnitVnd =
    typeof input.overrideCourseUnitVnd === 'number' && input.overrideCourseUnitVnd > 0
      ? Math.round(input.overrideCourseUnitVnd)
      : course.priceVnd;
  const supplementsUnitVnd = Math.max(0, Math.round(input.supplementsPerGuestVnd ?? 0));

  const courseSubtotalVnd = courseUnitVnd * safeGuests;
  const pairingSubtotalVnd = pairing.priceVnd * safeGuests;
  const supplementsSubtotalVnd = supplementsUnitVnd * safeGuests;

  const tatamiFeeWaived = input.isPrivateTatami && input.courseId === 'kuro';
  const tatamiFeeVnd = input.isPrivateTatami && !tatamiFeeWaived ? TATAMI_ROOM_FEE_VND : 0;

  const netSubtotalVnd =
    courseSubtotalVnd + pairingSubtotalVnd + supplementsSubtotalVnd + tatamiFeeVnd;
  const serviceChargeVnd = Math.round(netSubtotalVnd * SERVICE_CHARGE_RATE);
  const vatVnd = Math.round((netSubtotalVnd + serviceChargeVnd) * VAT_RATE);
  const grandTotalVnd = netSubtotalVnd + serviceChargeVnd + vatVnd;
  const depositVnd = Math.round(grandTotalVnd * DEPOSIT_RATE);
  const balanceAtTableVnd = grandTotalVnd - depositVnd;

  return {
    guestCount: safeGuests,
    courseUnitVnd,
    pairingUnitVnd: pairing.priceVnd,
    supplementsUnitVnd,
    courseSubtotalVnd,
    pairingSubtotalVnd,
    supplementsSubtotalVnd,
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

export function convertVndToCurrency(amountVnd: number, currency: CurrencyCode): number {
  const rate = EXCHANGE_RATES_VND[currency];
  const converted = amountVnd / rate;
  if (currency === 'VND' || currency === 'JPY') {
    return Math.round(converted);
  }
  return Math.round(converted * 100) / 100;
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
  if (currency === 'JPY') {
    const jpy = convertVndToCurrency(amountVnd, 'JPY');
    return `¥${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(jpy)}`;
  }
  if (currency === 'SGD') {
    const sgd = convertVndToCurrency(amountVnd, 'SGD');
    const hasCents = Math.abs(sgd - Math.round(sgd)) > 0.001;
    return `S$${new Intl.NumberFormat('en-US', {
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(sgd)}`;
  }
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(amountVnd)} ₫`;
}
