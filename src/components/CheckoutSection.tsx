import React, { useMemo, useState } from 'react';
import {
  DIETARY_FILTER_META,
  getCourseById,
  getPairingById,
  type CourseId,
  type DietaryTag,
  type PairingId,
} from '../engines/menu';
import { formatMoney, type CurrencyCode, type PricingBreakdown } from '../engines/pricing';
import type { GuestDetails, OccasionId } from '../engines/reservation';
import {
  SEATING_WAVES,
  TATAMI_SEAT_ID,
  type SeatValidationResult,
  type SeatingWaveId,
} from '../engines/seating';
import {
  VIETQR_BANK_INFO,
  buildVietQrEmvPayload,
  formatTransferMemo,
} from '../engines/vietqr';
import type { Lang, Translations } from '../i18n/translations';
import { AlertIcon, CheckIcon, CopyIcon } from './Icons';
import { QrCodeSvg } from './QrCodeSvg';

interface CheckoutSectionProps {
  t: Translations;
  lang: Lang;
  currency: CurrencyCode;
  selectedDate: string;
  selectedWave: SeatingWaveId;
  selectedSeatIds: string[];
  partySize: number;
  seatValidation: SeatValidationResult;
  courseId: CourseId;
  pairingId: PairingId;
  dietaryFilters: DietaryTag[];
  pricing: PricingBreakdown;
  draftBookingCode: string;
  guest: GuestDetails;
  onGuestChange: (next: GuestDetails) => void;
  onSubmitBooking: () => void;
}

const OCCASION_IDS: readonly OccasionId[] = [
  'quiet_evening',
  'anniversary',
  'business_hosting',
  'birthday',
];

export const CheckoutSection: React.FC<CheckoutSectionProps> = ({
  t,
  lang,
  currency,
  selectedDate,
  selectedWave,
  selectedSeatIds,
  partySize,
  seatValidation,
  courseId,
  pairingId,
  dietaryFilters,
  pricing,
  draftBookingCode,
  guest,
  onGuestChange,
  onSubmitBooking,
}) => {
  const [copiedKey, setCopiedKey] = useState<'account' | 'memo' | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const course = getCourseById(courseId);
  const pairing = getPairingById(pairingId);
  const wave = SEATING_WAVES.find((w) => w.id === selectedWave) ?? SEATING_WAVES[0]!;
  const isTatami = selectedSeatIds.includes(TATAMI_SEAT_ID);

  const transferMemo = useMemo(() => formatTransferMemo(draftBookingCode), [draftBookingCode]);
  const vietQrPayload = useMemo(
    () => buildVietQrEmvPayload(pricing.depositVnd, draftBookingCode),
    [pricing.depositVnd, draftBookingCode]
  );

  const handleCopy = async (text: string, key: 'account' | 'memo') => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
    } catch {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!seatValidation.valid) {
      setFormError(t.checkout.fixSeatFirst);
      return;
    }
    if (
      guest.fullName.trim().length < 2 ||
      !guest.email.includes('@') ||
      guest.phone.trim().length < 7
    ) {
      setFormError(t.checkout.missingGuestFields);
      return;
    }
    setFormError(null);
    onSubmitBooking();
  };

  const seatsDisplay =
    selectedSeatIds.length === 0
      ? t.floorplan.noneSelected
      : isTatami
        ? lang === 'vi'
          ? `Phòng Tatami Riêng Tư (${partySize} khách)`
          : `Private Tatami Sanctuary (${partySize} pax)`
        : `${selectedSeatIds.join(', ')} (${partySize} ${t.floorplan.guestsSuffix})`;

  return (
    <section
      id="checkout"
      className="no-print tatami-rule py-16 sm:py-22"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Chapter Heading */}
        <div className="mb-10 flex items-start gap-4">
          <div
            aria-hidden="true"
            className="hanko-stamp font-jp-serif mt-1 hidden h-10 w-10 shrink-0 items-center justify-center text-base font-semibold sm:flex"
          >
            参
          </div>
          <div className="max-w-3xl space-y-2">
            <div
              className="font-mono-num text-[10px] font-semibold tracking-[0.22em] uppercase"
              style={{ color: 'var(--accent-hinoki-deep)' }}
            >
              {t.checkout.eyebrow}
            </div>
            <h2
              className="font-serif-display text-3xl font-medium tracking-tight sm:text-4xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.checkout.title}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t.checkout.subtitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleFormSubmit} noValidate className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Guest Concierge Details + Live Techcombank VietQR */}
          <div className="space-y-6 lg:col-span-7">
            {/* Guest Concierge Folio */}
            <div className="washi-card p-5 sm:p-7">
              <div
                className="flex items-center justify-between border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h3
                  className="font-serif-display text-2xl font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.checkout.guestSectionTitle}
                </h3>
                <span
                  className="font-jp-serif text-xs"
                  style={{ color: 'var(--accent-hinoki-deep)' }}
                  aria-hidden="true"
                >
                  御芳名
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="guest-full-name"
                    className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.checkout.fullName} *
                  </label>
                  <input
                    id="guest-full-name"
                    type="text"
                    required
                    value={guest.fullName}
                    onChange={(e) => onGuestChange({ ...guest, fullName: e.target.value })}
                    placeholder={t.checkout.fullNamePlaceholder}
                    className="w-full border px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent-hinoki)]"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="guest-email"
                    className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.checkout.email} *
                  </label>
                  <input
                    id="guest-email"
                    type="email"
                    required
                    value={guest.email}
                    onChange={(e) => onGuestChange({ ...guest, email: e.target.value })}
                    placeholder={t.checkout.emailPlaceholder}
                    className="w-full border px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent-hinoki)]"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="guest-phone"
                    className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.checkout.phone} *
                  </label>
                  <input
                    id="guest-phone"
                    type="tel"
                    required
                    value={guest.phone}
                    onChange={(e) => onGuestChange({ ...guest, phone: e.target.value })}
                    placeholder={t.checkout.phonePlaceholder}
                    className="font-mono-num w-full border px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent-hinoki)]"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="guest-occasion"
                    className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.checkout.occasion}
                  </label>
                  <select
                    id="guest-occasion"
                    value={guest.occasion}
                    onChange={(e) =>
                      onGuestChange({ ...guest, occasion: e.target.value as OccasionId })
                    }
                    className="w-full border px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent-hinoki)]"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {OCCASION_IDS.map((occ) => (
                      <option key={occ} value={occ}>
                        {t.checkout.occasions[occ]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="guest-notes"
                    className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.checkout.notes}
                  </label>
                  <textarea
                    id="guest-notes"
                    rows={3}
                    value={guest.notes}
                    onChange={(e) => onGuestChange({ ...guest, notes: e.target.value })}
                    placeholder={t.checkout.notesPlaceholder}
                    className="w-full border px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent-hinoki)]"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Instant VietQR Settlement Slip */}
            <div className="washi-card p-5 sm:p-7">
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div>
                  <h3
                    className="font-serif-display text-2xl font-medium"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {t.checkout.vietQrTitle}
                  </h3>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {t.checkout.vietQrSubtitle}
                  </p>
                </div>
                <span className="hanko-stamp font-mono-num px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em]">
                  BIN {VIETQR_BANK_INFO.bankBin}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
                {/* Scannable VietQR Frame */}
                <div className="flex flex-col items-center sm:col-span-5">
                  <div
                    className="border bg-white p-3"
                    style={{ borderColor: 'var(--border-strong)' }}
                  >
                    <QrCodeSvg
                      value={vietQrPayload}
                      size={180}
                      margin={2}
                      fgColor="#1C1917"
                      bgColor="#ffffff"
                      ariaLabel={`VietQR Techcombank ${VIETQR_BANK_INFO.accountNumber}`}
                    />
                  </div>
                  <div
                    className="font-mono-num mt-2.5 text-xs font-bold"
                    style={{ color: 'var(--accent-vermilion)' }}
                  >
                    {formatMoney(pricing.depositVnd, 'VND')}
                  </div>
                </div>

                {/* Banking Credentials + Copy Controls */}
                <div className="space-y-3 text-xs sm:col-span-7">
                  <div
                    className="flex items-center justify-between gap-2 border-b pb-2.5"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <span style={{ color: 'var(--text-muted)' }}>{t.checkout.bankLabel}</span>
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {VIETQR_BANK_INFO.bankName} ({VIETQR_BANK_INFO.bankBin})
                    </span>
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 border-b pb-2.5"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <span style={{ color: 'var(--text-muted)' }}>{t.checkout.accountLabel}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono-num font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {VIETQR_BANK_INFO.accountNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(VIETQR_BANK_INFO.accountNumber, 'account')}
                        className="inline-flex cursor-pointer items-center gap-1 border px-2 py-1 text-[10px] font-semibold uppercase"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--bg-canvas)',
                          color: 'var(--accent-hinoki-deep)',
                        }}
                      >
                        {copiedKey === 'account' ? (
                          <CheckIcon className="h-3 w-3" />
                        ) : (
                          <CopyIcon className="h-3 w-3" />
                        )}
                        <span>{copiedKey === 'account' ? t.checkout.copiedBtn : t.checkout.copyBtn}</span>
                      </button>
                    </div>
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 border-b pb-2.5"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <span style={{ color: 'var(--text-muted)' }}>{t.checkout.holderLabel}</span>
                    <span
                      className="font-mono-num font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {VIETQR_BANK_INFO.accountName}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span style={{ color: 'var(--text-muted)' }}>{t.checkout.memoLabel}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono-num whitespace-nowrap text-[11px] font-semibold"
                        style={{ color: 'var(--accent-vermilion)' }}
                      >
                        {transferMemo}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(transferMemo, 'memo')}
                        className="inline-flex cursor-pointer items-center gap-1 border px-2 py-1 text-[10px] font-semibold uppercase"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--bg-canvas)',
                          color: 'var(--accent-hinoki-deep)',
                        }}
                      >
                        {copiedKey === 'memo' ? (
                          <CheckIcon className="h-3 w-3" />
                        ) : (
                          <CopyIcon className="h-3 w-3" />
                        )}
                        <span>{copiedKey === 'memo' ? t.checkout.copiedBtn : t.checkout.copyBtn}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Ryotei Reservation Folio Ledger */}
          <div className="lg:col-span-5">
            <div className="gallery-frame sticky top-16 p-5 sm:p-7">
              <div
                className="flex items-center justify-between gap-2 border-b pb-4"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <h3
                  className="font-serif-display text-2xl font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.checkout.summaryTitle}
                </h3>
                <span className="hanko-stamp font-mono-num px-2.5 py-0.5 text-[11px] font-bold">
                  {draftBookingCode}
                </span>
              </div>

              {/* Itinerary Summary */}
              <dl
                className="mt-4 space-y-2.5 border-b pb-4 text-xs"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--text-muted)' }}>{t.checkout.diningDate}</dt>
                  <dd className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {selectedDate}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--text-muted)' }}>{t.checkout.seatingWave}</dt>
                  <dd
                    className="font-mono-num text-right font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {wave.startTime} – {wave.endTime}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--text-muted)' }}>{t.checkout.assignedSeats}</dt>
                  <dd
                    className="font-mono-num text-right font-bold"
                    style={{ color: 'var(--accent-vermilion)' }}
                  >
                    {seatsDisplay}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--text-muted)' }}>{t.checkout.tastingTier}</dt>
                  <dd className="text-right font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {lang === 'vi' ? course.nameVi : course.nameEn}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--text-muted)' }}>{t.checkout.beveragePairing}</dt>
                  <dd className="text-right font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {lang === 'vi' ? pairing.nameVi : pairing.nameEn}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--text-muted)' }}>{t.checkout.dietaryProtocol}</dt>
                  <dd className="text-right font-medium" style={{ color: 'var(--text-secondary)' }}>
                    {dietaryFilters.length === 0
                      ? t.checkout.noneDietary
                      : dietaryFilters
                          .map((tag) => {
                            const meta = DIETARY_FILTER_META.find((m) => m.id === tag);
                            return meta ? (lang === 'vi' ? meta.labelVi : meta.labelEn) : tag;
                          })
                          .join(', ')}
                  </dd>
                </div>
              </dl>

              {/* Financial Breakdown */}
              <dl
                className="mt-4 space-y-2.5 border-b pb-4 text-xs"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--text-secondary)' }}>
                    {t.checkout.courseSubtotal} ({pricing.guestCount}×)
                  </dt>
                  <dd className="font-mono-num font-medium" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(pricing.courseSubtotalVnd, currency)}
                  </dd>
                </div>

                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--text-secondary)' }}>
                    {t.checkout.pairingSubtotal} ({pricing.guestCount}×)
                  </dt>
                  <dd className="font-mono-num font-medium" style={{ color: 'var(--text-primary)' }}>
                    {pricing.pairingSubtotalVnd === 0
                      ? t.menus.complimentary
                      : formatMoney(pricing.pairingSubtotalVnd, currency)}
                  </dd>
                </div>

                {isTatami && (
                  <div className="flex justify-between gap-3">
                    <dt style={{ color: 'var(--text-secondary)' }}>{t.checkout.tatamiFee}</dt>
                    <dd
                      className="font-mono-num font-medium"
                      style={{
                        color: pricing.tatamiFeeWaived ? 'var(--accent-moss)' : 'var(--text-primary)',
                      }}
                    >
                      {pricing.tatamiFeeWaived
                        ? t.checkout.tatamiWaived
                        : formatMoney(pricing.tatamiFeeVnd, currency)}
                    </dd>
                  </div>
                )}

                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--text-secondary)' }}>{t.checkout.serviceCharge}</dt>
                  <dd className="font-mono-num font-medium" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(pricing.serviceChargeVnd, currency)}
                  </dd>
                </div>

                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--text-secondary)' }}>{t.checkout.vat}</dt>
                  <dd className="font-mono-num font-medium" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(pricing.vatVnd, currency)}
                  </dd>
                </div>

                <div
                  className="flex justify-between gap-3 border-t pt-3 text-sm font-semibold"
                  style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <dt>{t.checkout.grandTotal}</dt>
                  <dd className="font-mono-num">{formatMoney(pricing.grandTotalVnd, currency)}</dd>
                </div>
              </dl>

              {/* 30% Deposit Highlight Box */}
              <div
                className="mt-4 space-y-2 border p-4"
                style={{
                  borderColor: 'var(--accent-hinoki)',
                  backgroundColor: 'var(--accent-hinoki-soft)',
                }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {t.checkout.depositDueNow}
                  </span>
                  <span
                    className="font-mono-num text-lg font-bold"
                    style={{ color: 'var(--accent-vermilion)' }}
                  >
                    {formatMoney(pricing.depositVnd, currency)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>{t.checkout.balanceAtTable}</span>
                  <span className="font-mono-num font-medium" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(pricing.balanceAtTableVnd, currency)}
                  </span>
                </div>
              </div>

              {/* Error banner if needed */}
              {formError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 border p-3 text-xs"
                  style={{
                    borderColor: 'var(--accent-vermilion)',
                    backgroundColor: 'var(--accent-vermilion-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span style={{ color: 'var(--accent-vermilion)' }}>
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  </span>
                  <span>{formError}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 border px-5 py-3.5 text-xs font-semibold tracking-[0.12em] uppercase transition-opacity hover:opacity-90"
                style={{
                  borderColor: 'var(--accent-sumi)',
                  backgroundColor: 'var(--accent-sumi)',
                  color: 'var(--text-on-sumi)',
                }}
              >
                <CheckIcon className="h-4 w-4" />
                <span>{t.checkout.confirmBtn}</span>
              </button>

              <p className="mt-3.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t.checkout.policyNote}
              </p>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
};
