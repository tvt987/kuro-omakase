import React, { useEffect, useMemo } from 'react';
import type { ActiveSeatHold, ApiConnectionMode } from '../engines/apiClient';
import type { HinokiSeatId } from '../engines/hinoki3dEngine';
import type { DietaryTag } from '../engines/menu';
import {
  buildKuroDossierJson,
  buildKuroDossierMarkdown,
  getSeasonalMenuById,
  getSeatAcousticProfile,
  type CourseSupplementId,
  type SeasonalMenuId,
} from '../engines/omakaseWorkbenchEngine';
import {
  evaluatePairingAndAllergens,
  type PairingFlightTierId,
} from '../engines/pairingAllergenEngine';
import {
  SUPPORTED_CURRENCIES,
  formatMoney,
  type CurrencyCode,
  type PricingBreakdown,
} from '../engines/pricing';
import type { Lang } from '../i18n/translations';
import {
  CloseIcon,
  DownloadIcon,
  HankoSealIcon,
  PrinterIcon,
} from './Icons';
import { QrCodeSvg } from './QrCodeSvg';

export interface PrintableCalligraphyDossierProps {
  readonly lang: Lang;
  readonly currency: CurrencyCode;
  readonly apiMode: ApiConnectionMode;
  readonly bookingCode: string;
  readonly dateStr: string;
  readonly waveLabel: string;
  readonly seatIds: readonly string[];
  readonly activeSeatId: HinokiSeatId;
  readonly partySize: number;
  readonly seasonalMenuId: SeasonalMenuId;
  readonly pairingTierId: PairingFlightTierId;
  readonly supplementIds: readonly CourseSupplementId[];
  readonly dietaryFilters: readonly DietaryTag[];
  readonly pricing: PricingBreakdown;
  readonly guestName: string;
  readonly guestEmail: string;
  readonly activeHold: ActiveSeatHold | null;
  readonly onClose: () => void;
}

function downloadFile(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const PrintableCalligraphyDossier: React.FC<PrintableCalligraphyDossierProps> = ({
  lang,
  currency,
  apiMode,
  bookingCode,
  dateStr,
  waveLabel,
  seatIds,
  activeSeatId,
  partySize,
  seasonalMenuId,
  pairingTierId,
  supplementIds,
  dietaryFilters,
  pricing,
  guestName,
  guestEmail,
  activeHold,
  onClose,
}) => {
  const isVi = lang === 'vi';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeMenu = getSeasonalMenuById(seasonalMenuId);
  const acoustics = getSeatAcousticProfile(activeSeatId);
  const labEval = useMemo(
    () =>
      evaluatePairingAndAllergens({
        constraints: dietaryFilters,
        pairingTierId,
        guestCount: partySize,
      }),
    [dietaryFilters, pairingTierId, partySize]
  );

  const exportInput = {
    bookingCode,
    dateStr,
    waveLabel,
    seatIds,
    activeSeatId,
    partySize,
    seasonalMenuId,
    pairingTierId,
    supplementIds,
    dietaryFilters,
    currency,
    guestName,
    guestEmail,
    holdExpiresAtIso: activeHold ? new Date(activeHold.expiresAtMs).toISOString() : undefined,
    apiMode,
  };

  const qrPayload = `KURO-DOSSIER|REF:${bookingCode}|DATE:${dateStr}|SEATS:${seatIds.join(',')}|MENU:${seasonalMenuId}|CUR:${currency}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Branded A4 Calligraphy Tasting Menu and Reservation Dossier"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/84 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="my-auto w-full max-w-4xl space-y-4">
        {/* Top Export Bar */}
        <div
          className="no-print flex flex-wrap items-center justify-between gap-2 border p-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-1.5 border px-3.5 py-2 text-[10.5px] font-bold tracking-[0.1em] uppercase"
              style={{
                borderColor: 'var(--accent-vermilion)',
                backgroundColor: 'var(--accent-vermilion)',
                color: 'var(--text-on-vermilion)',
              }}
            >
              <PrinterIcon className="h-3.5 w-3.5" />
              <span>{isVi ? 'In / Lưu A4 PDF' : 'Print / Save A4 PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  buildKuroDossierJson(exportInput),
                  `${bookingCode}-dossier.json`,
                  'application/json;charset=utf-8'
                )
              }
              className="inline-flex cursor-pointer items-center gap-1.5 border px-3 py-2 text-[10.5px] font-semibold uppercase"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-primary)',
              }}
            >
              <DownloadIcon className="h-3.5 w-3.5" />
              <span>JSON</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  buildKuroDossierMarkdown(exportInput),
                  `${bookingCode}-menu.md`,
                  'text/markdown;charset=utf-8'
                )
              }
              className="inline-flex cursor-pointer items-center gap-1.5 border px-3 py-2 text-[10.5px] font-semibold uppercase"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-primary)',
              }}
            >
              <DownloadIcon className="h-3.5 w-3.5" />
              <span>Markdown</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close A4 dossier"
            className="inline-flex cursor-pointer items-center gap-1 border px-3 py-2 text-[10.5px] font-semibold uppercase"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <CloseIcon className="h-3.5 w-3.5" />
            <span>{isVi ? 'Đóng' : 'Close'}</span>
          </button>
        </div>

        {/* Printable Branded A4 Calligraphy Tasting Menu & Reservation Dossier */}
        <article
          className="print-only-invitation border-2 p-5 sm:p-8"
          style={{
            backgroundColor: '#FBF8F2',
            color: '#1C1917',
            borderColor: '#9E7548',
          }}
        >
          <div className="border p-5 sm:p-7" style={{ borderColor: 'rgba(158,117,72,0.45)' }}>
            {/* Calligraphy Masthead */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5" style={{ borderColor: 'rgba(158,117,72,0.38)' }}>
              <div className="flex items-center gap-3.5">
                <HankoSealIcon className="h-12 w-12 shrink-0" />
                <div>
                  <div className="font-mono-num text-[10px] font-semibold tracking-[0.22em] text-[#9E7548] uppercase">
                    KURO OMAKASE · GINZA–KYOTO SANCTUARY
                  </div>
                  <h2 className="font-serif-display text-3xl font-semibold text-[#1C1917]">
                    {isVi ? activeMenu.nameVi : activeMenu.nameEn}
                  </h2>
                  <div className="font-jp-serif mt-0.5 text-xs tracking-[0.22em] text-[#7A552E]">
                    一期一会 · 木曽檜カウンター · {activeMenu.kanji}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right font-mono-num text-xs">
                  <div className="text-[10px] text-[#73685C] uppercase">REF</div>
                  <div className="text-base font-bold text-[#B83B2A]">{bookingCode}</div>
                  <div className="text-[11px] text-[#4D453D]">
                    {dateStr} · {waveLabel}
                  </div>
                </div>
                <div className="border border-[#9E7548]/40 bg-white p-1.5">
                  <QrCodeSvg
                    value={qrPayload}
                    size={74}
                    margin={1}
                    fgColor="#1C1917"
                    bgColor="#FFFFFF"
                    ariaLabel={`Kuro Omakase reservation QR ${bookingCode}`}
                  />
                </div>
              </div>
            </div>

            {/* Guest, Seating Telemetry & Multi-Currency Settlement Strip */}
            <div className="mt-5 grid grid-cols-1 gap-4 border-b pb-5 text-xs sm:grid-cols-3" style={{ borderColor: 'rgba(158,117,72,0.35)' }}>
              <div>
                <div className="font-mono-num text-[9.5px] font-semibold text-[#73685C] uppercase">
                  {isVi ? 'Thượng Khách' : 'Prepared For'}
                </div>
                <div className="font-serif-display mt-1 text-xl font-semibold text-[#1C1917]">
                  {guestName || (isVi ? 'Thượng Khách Kuro' : 'Sanctuary Guest')}
                </div>
                <div className="text-[#4D453D]">{guestEmail || 'concierge@kuro-omakase.jp'}</div>
              </div>

              <div>
                <div className="font-mono-num text-[9.5px] font-semibold text-[#73685C] uppercase">
                  {isVi ? 'Vị Trí Quầy & Âm Học' : 'Hinoki Counter & Acoustics'}
                </div>
                <div className="font-mono-num mt-1 font-bold text-[#B83B2A]">
                  {seatIds.join(', ')} ({partySize} pax)
                </div>
                <div className="text-[#4D453D]">
                  {acoustics.chefDistanceM}m to Head Itamae · {acoustics.bladeSightlinePct}% Sightline · {acoustics.ambientDb} dB
                </div>
              </div>

              <div>
                <div className="font-mono-num text-[9.5px] font-semibold text-[#73685C] uppercase">
                  {isVi ? 'Tổng Chi Phí Đa Tiền Tệ' : 'Multi-Currency Settlement'}
                </div>
                <div className="font-mono-num mt-1 text-base font-bold text-[#1C1917]">
                  {formatMoney(pricing.grandTotalVnd, currency)}
                </div>
                <div className="font-mono-num text-[10px] text-[#4D453D]">
                  {SUPPORTED_CURRENCIES.map((c) => formatMoney(pricing.grandTotalVnd, c)).join(' · ')}
                </div>
              </div>
            </div>

            {/* Complete 18-Course Calligraphy Progression Table */}
            <div className="mt-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="font-mono-num text-[10px] font-semibold tracking-[0.18em] text-[#7A552E] uppercase">
                  {isVi
                    ? `TRÌNH TỰ ${labEval.courses.length} MÓN & KIKISAKE-SHI (${labEval.effectiveTier.nameVi})`
                    : `${labEval.courses.length}-COURSE PROGRESSION & KIKISAKE-SHI (${labEval.effectiveTier.nameEn})`}
                </div>
                <div className="font-mono-num text-[10px] font-semibold text-[#2E5D44]">
                  {labEval.isZeroProof ? '0.0% ABV ZERO-PROOF' : `${labEval.averageAbvPercent}% AVG ABV`}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                {labEval.courses.map((c) => (
                  <div
                    key={c.course.id}
                    className="flex items-baseline justify-between gap-2 border-b py-1.5 text-xs"
                    style={{ borderColor: 'rgba(158,117,72,0.22)' }}
                  >
                    <div className="min-w-0">
                      <span className="font-mono-num mr-1.5 text-[10px] font-bold text-[#9E7548]">
                        {String(c.course.order).padStart(2, '0')}
                      </span>
                      <span className="font-medium text-[#1C1917]">
                        {isVi ? c.servedNameVi : c.servedNameEn}
                      </span>
                      {c.isSubstituted && (
                        <span className="ml-1.5 font-mono-num text-[9px] font-bold text-[#B83B2A]">
                          [SUB]
                        </span>
                      )}
                    </div>
                    <span className="font-mono-num shrink-0 text-[9.5px] text-[#73685C]">
                      {c.assignedPour.servingTempC}°C
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Signature Colophon */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-[11px] text-[#7A552E]" style={{ borderColor: 'rgba(158,117,72,0.38)' }}>
              <span>Head Itamae Kenji Takahashi · Head Kikisake-shi Haruka Sato</span>
              <span className="font-mono-num font-semibold text-[#B83B2A]">
                18A NGO VAN NAM · DISTRICT 1 · SAIGON
              </span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
