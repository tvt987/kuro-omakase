import React, { useEffect, useMemo } from 'react';
import {
  DIETARY_FILTER_META,
  evaluateCourseForDietary,
  getCourseById,
  getPairingById,
} from '../engines/menu';
import { formatMoney, type CurrencyCode } from '../engines/pricing';
import {
  buildCheckInQrPayload,
  generateReservationIcs,
  type ReservationRecord,
} from '../engines/reservation';
import {
  SEATING_WAVES,
  TATAMI_SEAT_ID,
  computeChefProximitySummary,
} from '../engines/seating';
import type { Lang, Translations } from '../i18n/translations';
import {
  CalendarIcon,
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  HankoSealIcon,
  PrinterIcon,
} from './Icons';
import { QrCodeSvg } from './QrCodeSvg';
import { buildQrSvgDocument } from '../engines/qrSvg';

interface InvitationModalProps {
  reservation: ReservationRecord;
  t: Translations;
  lang: Lang;
  currency: CurrencyCode;
  onClose: () => void;
}

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const InvitationModal: React.FC<InvitationModalProps> = ({
  reservation,
  t,
  lang,
  currency,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const course = getCourseById(reservation.courseId);
  const pairing = getPairingById(reservation.pairingId);
  const wave = SEATING_WAVES.find((w) => w.id === reservation.waveId) ?? SEATING_WAVES[0]!;
  const isTatami = reservation.seatIds.includes(TATAMI_SEAT_ID);
  const proximity = computeChefProximitySummary(reservation.seatIds);

  const dietaryEval = useMemo(
    () =>
      evaluateCourseForDietary(
        reservation.courseId,
        reservation.dietaryFilters,
        reservation.pairingId
      ),
    [reservation.courseId, reservation.dietaryFilters, reservation.pairingId]
  );

  const checkInPayload = useMemo(() => buildCheckInQrPayload(reservation), [reservation]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadIcs = () => {
    const ics = generateReservationIcs(reservation, lang);
    triggerFileDownload(ics, `${reservation.bookingCode}.ics`, 'text/calendar;charset=utf-8');
  };

  const handleDownloadQrSvg = () => {
    const svg = buildQrSvgDocument(checkInPayload, {
      fgColor: '#1C1917',
      bgColor: '#FBF8F3',
      margin: 3,
      pixelSize: 360,
    });
    triggerFileDownload(
      svg,
      `${reservation.bookingCode}-checkin-qr.svg`,
      'image/svg+xml;charset=utf-8'
    );
  };

  const seatLabel = isTatami
    ? lang === 'vi'
      ? `Phòng Tatami Riêng Tư (T1–T4 · ${reservation.partySize} khách)`
      : `Private Tatami Sanctuary (T1–T4 · ${reservation.partySize} guests)`
    : `${reservation.seatIds.join(', ')} (${reservation.partySize} ${t.floorplan.guestsSuffix})`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.invitation.formalTitle}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(28, 25, 23, 0.78)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="my-auto w-full max-w-3xl space-y-4">
        {/* Top Action Ribbon (hidden on print) */}
        <div
          className="no-print flex flex-wrap items-center justify-between gap-2 border p-3 backdrop-blur-md"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border px-3.5 py-2 text-[10px] font-semibold tracking-[0.08em] uppercase"
              style={{
                borderColor: 'var(--accent-sumi)',
                backgroundColor: 'var(--accent-sumi)',
                color: 'var(--text-on-sumi)',
              }}
            >
              <PrinterIcon className="h-3.5 w-3.5" />
              <span>{t.invitation.printPdfBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border px-3 py-2 text-[10px] font-semibold tracking-[0.06em] uppercase"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-primary)',
              }}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              <span>{t.invitation.downloadIcsBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadQrSvg}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border px-3 py-2 text-[10px] font-semibold tracking-[0.06em] uppercase"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-primary)',
              }}
            >
              <DownloadIcon className="h-3.5 w-3.5" />
              <span>{t.invitation.downloadQrSvgBtn}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.invitation.closeBtn}
            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap border px-3 py-2 text-[10px] font-medium tracking-[0.06em] uppercase"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--text-secondary)',
            }}
          >
            <CloseIcon className="h-3.5 w-3.5" />
            <span>{t.invitation.closeBtn}</span>
          </button>
        </div>

        {/* Printable A4 Formal Kyoto Washi Invitation Card */}
        <article
          className="print-only-invitation border-2 p-4 sm:p-6"
          style={{
            backgroundColor: '#FBF8F3',
            color: '#1C1917',
            borderColor: '#9C7248',
            boxShadow: '0 24px 70px rgba(28, 25, 23, 0.35)',
          }}
        >
          {/* Inner Double Tatami Frame */}
          <div className="border p-5 sm:p-7" style={{ borderColor: 'rgba(156, 114, 72, 0.42)' }}>
            {/* Formal Washi Header */}
            <div
              className="flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-center"
              style={{ borderColor: 'rgba(156, 114, 72, 0.38)' }}
            >
              <div className="flex items-center gap-3.5">
                <HankoSealIcon className="h-12 w-12 shrink-0" />
                <div>
                  <div
                    className="font-mono-num text-[10px] font-semibold tracking-[0.22em] uppercase"
                    style={{ color: '#9C7248' }}
                  >
                    {t.invitation.eyebrow}
                  </div>
                  <h2 className="font-serif-display text-3xl font-semibold tracking-tight text-[#1C1917]">
                    {t.invitation.formalTitle}
                  </h2>
                </div>
              </div>

              <div className="shrink-0 sm:text-right">
                <div
                  className="inline-flex items-center gap-1.5 whitespace-nowrap border px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase"
                  style={{
                    borderColor: '#2E5D44',
                    backgroundColor: 'rgba(46, 93, 68, 0.1)',
                    color: '#2E5D44',
                  }}
                >
                  <CheckIcon className="h-3 w-3" />
                  <span>{t.invitation.confirmedBadge}</span>
                </div>
                <div className="mt-1.5 text-[11px] text-[#766C60]">{t.invitation.bookingRef}</div>
                <div className="font-mono-num text-lg font-bold text-[#B22222]">
                  {reservation.bookingCode}
                </div>
              </div>
            </div>

            {/* Core Details Grid */}
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-12">
              <div className="space-y-4 sm:col-span-8">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div className="text-[10px] font-semibold tracking-[0.16em] text-[#766C60] uppercase">
                      {t.invitation.issuedTo}
                    </div>
                    <div className="font-serif-display mt-1 text-2xl font-semibold text-[#1C1917]">
                      {reservation.guest.fullName}
                    </div>
                    <div className="text-xs text-[#4D453D]">{reservation.guest.email}</div>
                    <div className="font-mono-num text-xs text-[#4D453D]">
                      {reservation.guest.phone}
                    </div>
                    <div className="mt-1 text-[11px] font-semibold text-[#9C7248]">
                      {t.checkout.occasions[reservation.guest.occasion]}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-semibold tracking-[0.16em] text-[#766C60] uppercase">
                      {t.invitation.dateAndWave}
                    </div>
                    <div className="font-mono-num mt-1 text-lg font-bold text-[#1C1917]">
                      {reservation.dateStr}
                    </div>
                    <div className="text-xs font-semibold text-[#1C1917]">
                      {lang === 'vi' ? wave.labelVi : wave.labelEn}
                    </div>
                    <div className="font-mono-num text-xs text-[#4D453D]">
                      {wave.startTime} – {wave.endTime}
                    </div>
                  </div>
                </div>

                <div
                  className="border p-4"
                  style={{
                    borderColor: 'rgba(156, 114, 72, 0.38)',
                    backgroundColor: '#F4EFE6',
                  }}
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <div className="text-[10px] font-semibold tracking-[0.16em] text-[#766C60] uppercase">
                        {t.invitation.seatingAssignment}
                      </div>
                      <div className="font-mono-num mt-1 text-sm font-bold text-[#B22222]">
                        {seatLabel}
                      </div>
                      <div className="mt-1 text-[11px] text-[#4D453D]">
                        {lang === 'vi' ? proximity.sightlineVi : proximity.sightlineEn}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold tracking-[0.16em] text-[#766C60] uppercase">
                        {t.invitation.culinarySelection}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#1C1917]">
                        {lang === 'vi' ? course.nameVi : course.nameEn}
                      </div>
                      <div className="text-xs text-[#4D453D]">
                        {lang === 'vi' ? pairing.nameVi : pairing.nameEn}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dietary Notes */}
                <div className="text-xs">
                  <div className="text-[10px] font-semibold tracking-[0.16em] text-[#766C60] uppercase">
                    {t.invitation.dietaryNotes}
                  </div>
                  <div className="mt-1 text-[#1C1917]">
                    {reservation.dietaryFilters.length === 0 ? (
                      <span>{t.checkout.noneDietary}</span>
                    ) : (
                      <span>
                        {reservation.dietaryFilters
                          .map((tag) => {
                            const meta = DIETARY_FILTER_META.find((m) => m.id === tag);
                            return meta ? (lang === 'vi' ? meta.labelVi : meta.labelEn) : tag;
                          })
                          .join(' · ')}{' '}
                        —{' '}
                        <strong>
                          {t.menus.accommodatedSummary(
                            dietaryEval.safeCount,
                            dietaryEval.substitutedCount,
                            dietaryEval.totalCount
                          )}
                        </strong>
                      </span>
                    )}
                  </div>
                  {reservation.guest.notes.trim().length > 0 && (
                    <p className="mt-1.5 italic text-[#4D453D]">“{reservation.guest.notes}”</p>
                  )}
                </div>

                {/* Settlement Ledger */}
                <div
                  className="border p-4"
                  style={{
                    borderColor: 'rgba(156, 114, 72, 0.38)',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <div className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#766C60] uppercase">
                    {t.invitation.financialSummary}
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#4D453D]">{t.checkout.grandTotal}</span>
                      <span className="font-mono-num font-semibold text-[#1C1917]">
                        {formatMoney(reservation.pricing.grandTotalVnd, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold text-[#2E5D44]">
                        {t.invitation.depositPaidLabel}
                      </span>
                      <span className="font-mono-num font-bold text-[#2E5D44]">
                        {formatMoney(reservation.pricing.depositVnd, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#4D453D]">{t.invitation.balanceLabel}</span>
                      <span className="font-mono-num font-semibold text-[#1C1917]">
                        {formatMoney(reservation.pricing.balanceAtTableVnd, currency)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right QR Pass Column */}
              <div
                className="flex flex-col items-center justify-between border p-4 text-center sm:col-span-4"
                style={{ borderColor: 'rgba(156, 114, 72, 0.38)', backgroundColor: '#FFFFFF' }}
              >
                <div className="text-[10px] font-semibold tracking-[0.16em] text-[#9C7248] uppercase">
                  {t.invitation.checkInPassLabel}
                </div>

                <div className="my-3 border p-2" style={{ borderColor: 'rgba(28, 25, 23, 0.14)' }}>
                  <QrCodeSvg
                    value={checkInPayload}
                    size={164}
                    margin={2}
                    fgColor="#1C1917"
                    bgColor="#ffffff"
                    ariaLabel={`Check-in QR Pass ${reservation.bookingCode}`}
                  />
                </div>

                <div className="space-y-1">
                  <div className="font-mono-num text-xs font-bold text-[#1C1917]">
                    {reservation.bookingCode}
                  </div>
                  <p className="text-[11px] leading-snug text-[#4D453D]">
                    {t.invitation.checkInPassHint}
                  </p>
                </div>
              </div>
            </div>

            {/* Sanctuary Etiquette & Address Footer */}
            <div
              className="mt-6 border-t pt-4 text-xs"
              style={{ borderColor: 'rgba(156, 114, 72, 0.38)' }}
            >
              <div className="font-semibold text-[#1C1917]">{t.invitation.etiquetteTitle}</div>
              <p className="mt-1 leading-relaxed text-[#4D453D]">{t.invitation.etiquetteBody}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#9C7248]">
                <span>{t.invitation.addressLabel}</span>
                <span className="font-mono-num text-[#B22222]">KURO OMAKASE · SAIGON</span>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
