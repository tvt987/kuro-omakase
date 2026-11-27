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
      fgColor: '#15120f',
      bgColor: '#fdfbf6',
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
      style={{ backgroundColor: 'rgba(11, 10, 9, 0.84)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="my-auto w-full max-w-3xl space-y-4">
        {/* Top Action Ribbon (hidden on print) */}
        <div
          className="no-print flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 backdrop-blur-md"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
              style={{ backgroundColor: 'var(--accent-gold)', color: 'var(--text-on-accent)' }}
            >
              <PrinterIcon className="h-3.5 w-3.5" />
              <span>{t.invitation.printPdfBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              <span>{t.invitation.downloadIcsBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadQrSvg}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-elevated)',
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
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-2 text-xs font-medium"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            <CloseIcon className="h-3.5 w-3.5" />
            <span>{t.invitation.closeBtn}</span>
          </button>
        </div>

        {/* Printable A4 Formal Invitation Card */}
        <article
          className="print-only-invitation rounded-2xl border-2 p-6 sm:p-8"
          style={{
            backgroundColor: '#fdfbf6',
            color: '#15120f',
            borderColor: '#9a7132',
            boxShadow: '0 24px 70px rgba(0, 0, 0, 0.55)',
          }}
        >
          {/* Formal Washi Header */}
          <div
            className="flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-center"
            style={{ borderColor: 'rgba(154, 113, 50, 0.35)' }}
          >
            <div className="flex items-center gap-3.5">
              <HankoSealIcon className="h-12 w-12 shrink-0" />
              <div>
                <div
                  className="font-mono-num text-[10px] font-semibold tracking-[0.22em] uppercase"
                  style={{ color: '#9a7132' }}
                >
                  {t.invitation.eyebrow}
                </div>
                <h2 className="font-serif-display text-3xl font-semibold tracking-tight text-[#15120f]">
                  {t.invitation.formalTitle}
                </h2>
              </div>
            </div>

            <div className="sm:text-right">
              <div
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold tracking-[0.14em] uppercase"
                style={{
                  backgroundColor: 'rgba(47, 110, 73, 0.14)',
                  color: '#2f6e49',
                }}
              >
                <CheckIcon className="h-3 w-3" />
                <span>{t.invitation.confirmedBadge}</span>
              </div>
              <div className="mt-1.5 text-[11px] text-[#6d6356]">{t.invitation.bookingRef}</div>
              <div className="font-mono-num text-lg font-bold text-[#15120f]">
                {reservation.bookingCode}
              </div>
            </div>
          </div>

          {/* Core Details Grid */}
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-12">
            <div className="space-y-4 sm:col-span-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="text-[10px] font-semibold tracking-[0.16em] text-[#7b7164] uppercase">
                    {t.invitation.issuedTo}
                  </div>
                  <div className="font-serif-display mt-1 text-xl font-semibold text-[#15120f]">
                    {reservation.guest.fullName}
                  </div>
                  <div className="text-xs text-[#534a40]">{reservation.guest.email}</div>
                  <div className="font-mono-num text-xs text-[#534a40]">
                    {reservation.guest.phone}
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-[#9a7132]">
                    {t.checkout.occasions[reservation.guest.occasion]}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-semibold tracking-[0.16em] text-[#7b7164] uppercase">
                    {t.invitation.dateAndWave}
                  </div>
                  <div className="font-mono-num mt-1 text-lg font-bold text-[#15120f]">
                    {reservation.dateStr}
                  </div>
                  <div className="text-xs font-semibold text-[#15120f]">
                    {lang === 'vi' ? wave.labelVi : wave.labelEn}
                  </div>
                  <div className="font-mono-num text-xs text-[#534a40]">
                    {wave.startTime} – {wave.endTime}
                  </div>
                </div>
              </div>

              <div
                className="rounded-xl border p-4"
                style={{
                  borderColor: 'rgba(154, 113, 50, 0.35)',
                  backgroundColor: '#f7f2e7',
                }}
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="text-[10px] font-semibold tracking-[0.16em] text-[#7b7164] uppercase">
                      {t.invitation.seatingAssignment}
                    </div>
                    <div className="font-mono-num mt-1 text-sm font-bold text-[#15120f]">
                      {seatLabel}
                    </div>
                    <div className="mt-1 text-[11px] text-[#534a40]">
                      {lang === 'vi' ? proximity.sightlineVi : proximity.sightlineEn}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold tracking-[0.16em] text-[#7b7164] uppercase">
                      {t.invitation.culinarySelection}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#15120f]">
                      {lang === 'vi' ? course.nameVi : course.nameEn}
                    </div>
                    <div className="text-xs text-[#534a40]">
                      {lang === 'vi' ? pairing.nameVi : pairing.nameEn}
                    </div>
                  </div>
                </div>
              </div>

              {/* Dietary Notes */}
              <div className="text-xs">
                <div className="text-[10px] font-semibold tracking-[0.16em] text-[#7b7164] uppercase">
                  {t.invitation.dietaryNotes}
                </div>
                <div className="mt-1 text-[#15120f]">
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
                  <p className="mt-1.5 italic text-[#534a40]">“{reservation.guest.notes}”</p>
                )}
              </div>

              {/* Settlement Ledger */}
              <div
                className="rounded-xl border p-4"
                style={{
                  borderColor: 'rgba(154, 113, 50, 0.35)',
                  backgroundColor: '#ffffff',
                }}
              >
                <div className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#7b7164] uppercase">
                  {t.invitation.financialSummary}
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#534a40]">{t.checkout.grandTotal}</span>
                    <span className="font-mono-num font-semibold text-[#15120f]">
                      {formatMoney(reservation.pricing.grandTotalVnd, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-[#2f6e49]">
                      {t.invitation.depositPaidLabel}
                    </span>
                    <span className="font-mono-num font-bold text-[#2f6e49]">
                      {formatMoney(reservation.pricing.depositVnd, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#534a40]">{t.invitation.balanceLabel}</span>
                    <span className="font-mono-num font-semibold text-[#15120f]">
                      {formatMoney(reservation.pricing.balanceAtTableVnd, currency)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right QR Pass Column */}
            <div className="flex flex-col items-center justify-between rounded-xl border p-4 text-center sm:col-span-4" style={{ borderColor: 'rgba(154, 113, 50, 0.35)', backgroundColor: '#ffffff' }}>
              <div className="text-[10px] font-semibold tracking-[0.16em] text-[#9a7132] uppercase">
                {t.invitation.checkInPassLabel}
              </div>

              <div className="my-3 rounded-xl border p-2" style={{ borderColor: 'rgba(21, 18, 15, 0.14)' }}>
                <QrCodeSvg
                  value={checkInPayload}
                  size={164}
                  margin={2}
                  fgColor="#15120f"
                  bgColor="#ffffff"
                  ariaLabel={`Check-in QR Pass ${reservation.bookingCode}`}
                />
              </div>

              <div className="space-y-1">
                <div className="font-mono-num text-xs font-bold text-[#15120f]">
                  {reservation.bookingCode}
                </div>
                <p className="text-[11px] leading-snug text-[#534a40]">
                  {t.invitation.checkInPassHint}
                </p>
              </div>
            </div>
          </div>

          {/* Sanctuary Etiquette & Address Footer */}
          <div
            className="mt-6 border-t pt-4 text-xs"
            style={{ borderColor: 'rgba(154, 113, 50, 0.35)' }}
          >
            <div className="font-semibold text-[#15120f]">{t.invitation.etiquetteTitle}</div>
            <p className="mt-1 leading-relaxed text-[#534a40]">{t.invitation.etiquetteBody}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#9a7132]">
              <span>{t.invitation.addressLabel}</span>
              <span className="font-mono-num">KURO OMAKASE · SAIGON</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
