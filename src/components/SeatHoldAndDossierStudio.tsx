import React, { useEffect, useState } from 'react';
import type {
  ActiveSeatHold,
  ApiConnectionMode,
  SeatHoldLockResponse,
} from '../engines/apiClient';
import type { DietaryTag } from '../engines/menu';
import {
  buildKuroDossierJson,
  buildKuroDossierMarkdown,
  getSeasonalMenuById,
  getSeatAcousticProfile,
  type CourseSupplementId,
  type SeasonalMenuId,
} from '../engines/omakaseWorkbenchEngine';
import type { PairingFlightTierId } from '../engines/pairingAllergenEngine';
import {
  SUPPORTED_CURRENCIES,
  formatMoney,
  type CurrencyCode,
  type PricingBreakdown,
} from '../engines/pricing';
import type { GuestDetails } from '../engines/reservation';
import type { HinokiSeatId } from '../engines/hinoki3dEngine';
import type { Lang } from '../i18n/translations';
import {
  AlertIcon,
  CheckIcon,
  DownloadIcon,
  LockSeatIcon,
  PrinterIcon,
} from './Icons';

export interface SeatHoldAndDossierStudioProps {
  readonly lang: Lang;
  readonly currency: CurrencyCode;
  readonly onCurrencyChange: (currency: CurrencyCode) => void;
  readonly apiMode: ApiConnectionMode;
  readonly selectedDate: string;
  readonly waveLabel: string;
  readonly selectedSeatIds: readonly string[];
  readonly activeSeatId: HinokiSeatId;
  readonly partySize: number;
  readonly seasonalMenuId: SeasonalMenuId;
  readonly pairingTierId: PairingFlightTierId;
  readonly supplementIds: readonly CourseSupplementId[];
  readonly dietaryFilters: readonly DietaryTag[];
  readonly pricing: PricingBreakdown;
  readonly guest: GuestDetails;
  readonly onGuestChange: (next: GuestDetails) => void;
  readonly draftBookingCode: string;
  readonly activeHold: ActiveSeatHold | null;
  readonly lastLockResponse: SeatHoldLockResponse | null;
  readonly onLockPrivateHold72h: () => void;
  readonly onSimulate409Conflict: () => void;
  readonly onOpenCalligraphyDossier: () => void;
}

function downloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatCountdown(expiresAtMs: number, nowMs: number): string {
  const sec = Math.max(0, Math.floor((expiresAtMs - nowMs) / 1000));
  const hh = Math.floor(sec / 3600);
  const mm = Math.floor((sec % 3600) / 60);
  const ss = sec % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export const SeatHoldAndDossierStudio: React.FC<SeatHoldAndDossierStudioProps> = ({
  lang,
  currency,
  onCurrencyChange,
  apiMode,
  selectedDate,
  waveLabel,
  selectedSeatIds,
  activeSeatId,
  partySize,
  seasonalMenuId,
  pairingTierId,
  supplementIds,
  dietaryFilters,
  pricing,
  guest,
  onGuestChange,
  draftBookingCode,
  activeHold,
  lastLockResponse,
  onLockPrivateHold72h,
  onSimulate409Conflict,
  onOpenCalligraphyDossier,
}) => {
  const isVi = lang === 'vi';
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [exportToast, setExportToast] = useState<string | null>(null);

  useEffect(() => {
    if (!activeHold) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeHold]);

  const activeMenu = getSeasonalMenuById(seasonalMenuId);
  const acoustics = getSeatAcousticProfile(activeSeatId);

  const dossierInput = {
    bookingCode: activeHold?.confirmationCode ?? draftBookingCode,
    dateStr: selectedDate,
    waveLabel,
    seatIds: selectedSeatIds.length > 0 ? selectedSeatIds : [activeSeatId],
    activeSeatId,
    partySize,
    seasonalMenuId,
    pairingTierId,
    supplementIds,
    dietaryFilters,
    currency,
    guestName: guest.fullName,
    guestEmail: guest.email,
    holdExpiresAtIso: activeHold ? new Date(activeHold.expiresAtMs).toISOString() : undefined,
    apiMode,
  };

  const handleExportJson = () => {
    const json = buildKuroDossierJson(dossierInput);
    downloadBlob(json, `${dossierInput.bookingCode}-dossier.json`, 'application/json;charset=utf-8');
    setExportToast(isVi ? 'Đã xuất hồ sơ JSON hoàn chỉnh.' : 'Exported structured JSON dossier.');
  };

  const handleExportMarkdown = () => {
    const md = buildKuroDossierMarkdown(dossierInput);
    downloadBlob(md, `${dossierInput.bookingCode}-tasting-menu.md`, 'text/markdown;charset=utf-8');
    setExportToast(
      isVi ? 'Đã xuất thực đơn Markdown thư pháp.' : 'Exported Markdown tasting menu dossier.'
    );
  };

  return (
    <section
      id="hold-dossier"
      className="no-print tatami-rule py-14 sm:py-18"
      style={{ backgroundColor: 'var(--bg-elevated)' }}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="flex items-start gap-4">
            <div
              aria-hidden="true"
              className="hanko-stamp font-jp-serif mt-1 hidden h-10 w-10 shrink-0 items-center justify-center text-base font-semibold sm:flex"
            >
              約
            </div>
            <div className="max-w-3xl space-y-1.5">
              <div
                className="font-mono-num text-[10px] font-semibold tracking-[0.2em] uppercase"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                {isVi
                  ? 'MODULE 06 · GIỮ GHẾ RIÊNG 72 GIỜ (409 CONFLICT) & HỒ SƠ THƯ PHÁP A4'
                  : 'MODULE 06 · 72H PRIVATE COUNTER HOLD (409 GUARD) & A4 CALLIGRAPHY DOSSIER'}
              </div>
              <h2
                className="font-serif-display text-3xl font-medium tracking-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {isVi
                  ? 'Khóa Ghế Đa Tiền Tệ (JPY/USD/VND/SGD) & Xuất Thực Đơn A4 PDF / JSON / MD'
                  : 'Multi-Currency 72h Seat Hold, 409 Double-Book Guard & Branded A4 Dossier'}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SUPPORTED_CURRENCIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onCurrencyChange(c)}
                className="font-mono-num cursor-pointer border px-2.5 py-1 text-[10.5px] font-bold"
                style={
                  c === currency
                    ? {
                        borderColor: 'var(--accent-hinoki)',
                        backgroundColor: 'var(--accent-hinoki)',
                        color: '#14100C',
                      }
                    : { borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }
                }
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 Cols: Guest Folio & 72h Hold + 409 Conflict Guard */}
          <div className="washi-card p-5 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-num text-[10px] font-semibold tracking-[0.16em] text-[var(--accent-hinoki-deep)] uppercase">
                {isVi ? 'THÔNG TIN THƯỢNG KHÁCH & KHÓA NGUYÊN TỬ 72 GIỜ' : 'GUEST FOLIO & ATOMIC 72H SEAT LOCK'}
              </span>
              <span className="font-mono-num border px-2 py-0.5 text-[9.5px] font-semibold text-[var(--accent-moss)]" style={{ borderColor: 'var(--accent-moss)' }}>
                {apiMode === 'live' ? 'LIVE .NET 10 API' : 'DETERMINISTIC TWIN'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="font-mono-num text-[10px] text-[var(--text-muted)] uppercase">
                  {isVi ? 'Họ và Tên' : 'Guest Name'}
                </span>
                <input
                  type="text"
                  value={guest.fullName}
                  onChange={(e) => onGuestChange({ ...guest, fullName: e.target.value })}
                  placeholder="Kenji Watanabe"
                  className="mt-1 w-full border px-3 py-2 text-xs"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>
              <label className="block">
                <span className="font-mono-num text-[10px] text-[var(--text-muted)] uppercase">
                  Email
                </span>
                <input
                  type="email"
                  value={guest.email}
                  onChange={(e) => onGuestChange({ ...guest, email: e.target.value })}
                  placeholder="guest@ginza-atelier.jp"
                  className="mt-1 w-full border px-3 py-2 text-xs"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>
              <label className="block">
                <span className="font-mono-num text-[10px] text-[var(--text-muted)] uppercase">
                  {isVi ? 'Điện Thoại' : 'Phone / Concierge'}
                </span>
                <input
                  type="tel"
                  value={guest.phone}
                  onChange={(e) => onGuestChange({ ...guest, phone: e.target.value })}
                  placeholder="+81 3-6264-8810"
                  className="mt-1 w-full border px-3 py-2 text-xs"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>
            </div>

            {/* Active 72h Hold Status or Conflict Telemetry Banner */}
            {activeHold && (
              <div
                data-testid="active-hold-banner"
                className="mt-4 flex flex-wrap items-center justify-between gap-3 border p-3.5"
                style={{
                  borderColor: 'var(--accent-moss)',
                  backgroundColor: 'var(--accent-moss-soft)',
                }}
              >
                <div>
                  <div className="flex items-center gap-1.5 font-mono-num text-xs font-bold text-[var(--accent-moss)]">
                    <CheckIcon className="h-4 w-4" />
                    <span>
                      72H PRIVATE COUNTER HOLD · {activeHold.confirmationCode} ({activeHold.seatIds.join(' + ')})
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {activeHold.diningDate} · {waveLabel} · Idempotency-Key: {activeHold.idempotencyKey}
                  </div>
                </div>
                <div className="font-mono-num text-right">
                  <div className="text-[9px] text-[var(--text-muted)] uppercase">
                    {isVi ? 'Đếm Ngược Giữ Chỗ' : 'Hold Expires In'}
                  </div>
                  <div className="text-lg font-bold text-[var(--text-primary)]">
                    {formatCountdown(activeHold.expiresAtMs, nowMs)}
                  </div>
                </div>
              </div>
            )}

            {lastLockResponse && lastLockResponse.httpStatus === 409 && (
              <div
                data-testid="conflict-409-banner"
                className="mt-4 flex items-start gap-2.5 border p-3.5 text-xs"
                style={{
                  borderColor: 'var(--accent-vermilion)',
                  backgroundColor: 'var(--accent-vermilion-soft)',
                  color: 'var(--text-primary)',
                }}
              >
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-vermilion-ink)]" />
                <div>
                  <div className="font-mono-num font-bold text-[var(--accent-vermilion-ink)]">
                    HTTP 409 CONFLICT · {lastLockResponse.conflictReasonCode ?? 'DOUBLE_BOOK_GUARD'}
                  </div>
                  <div className="mt-0.5">
                    {isVi ? lastLockResponse.messageVi : lastLockResponse.messageEn}
                  </div>
                </div>
              </div>
            )}

            {/* Primary Hold & 409 Verification Controls */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-testid="submit-72h-hold-btn"
                onClick={onLockPrivateHold72h}
                className="inline-flex cursor-pointer items-center gap-2 border px-4 py-2.5 text-xs font-bold tracking-[0.1em] uppercase transition-opacity hover:opacity-90"
                style={{
                  borderColor: 'var(--accent-vermilion)',
                  backgroundColor: 'var(--accent-vermilion)',
                  color: 'var(--text-on-vermilion)',
                }}
              >
                <LockSeatIcon className="h-4 w-4" />
                <span>
                  {isVi
                    ? `Khóa Giữ Ghế 72 Giờ (${formatMoney(pricing.depositVnd, currency)})`
                    : `Lock 72h Private Hold (${formatMoney(pricing.depositVnd, currency)})`}
                </span>
              </button>

              <button
                type="button"
                data-testid="test-409-conflict-btn"
                onClick={onSimulate409Conflict}
                className="font-mono-num inline-flex cursor-pointer items-center gap-1.5 border px-3.5 py-2.5 text-[11px] font-semibold tracking-[0.08em] uppercase"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-canvas)',
                  color: 'var(--text-primary)',
                }}
              >
                <AlertIcon className="h-3.5 w-3.5 text-[var(--accent-vermilion-ink)]" />
                <span>
                  {isVi ? 'Kiểm Thử Chặn Trùng 409' : 'Verify 409 Conflict Guard'}
                </span>
              </button>
            </div>
          </div>

          {/* Right 5 Cols: 1-Click Branded A4 Calligraphy Dossier PDF + JSON / MD Export */}
          <div className="gallery-frame flex flex-col justify-between p-5 lg:col-span-5">
            <div>
              <div className="font-mono-num text-[10px] font-semibold tracking-[0.16em] text-[var(--accent-hinoki-deep)] uppercase">
                {isVi ? 'XUẤT HỒ SƠ & THỰC ĐƠN THƯ PHÁP A4' : 'A4 CALLIGRAPHY MENU & DOSSIER EXPORTS'}
              </div>
              <h3 className="font-serif-display mt-1 text-2xl font-semibold text-[var(--text-primary)]">
                {isVi ? activeMenu.nameVi : activeMenu.nameEn}
              </h3>

              {/* Multi-Currency Conversion Matrix (All 4 Currencies Side-by-Side) */}
              <div className="mt-4 grid grid-cols-2 gap-2 font-mono-num text-xs">
                {SUPPORTED_CURRENCIES.map((cur) => (
                  <div
                    key={cur}
                    className="border p-2.5"
                    style={{
                      borderColor: cur === currency ? 'var(--accent-hinoki)' : 'var(--border-hairline)',
                      backgroundColor: cur === currency ? 'var(--accent-hinoki-soft)' : 'var(--bg-canvas)',
                    }}
                  >
                    <div className="text-[9px] text-[var(--text-muted)] uppercase">
                      {cur} {isVi ? 'Tổng Bàn' : 'Grand Total'}
                    </div>
                    <div className="mt-0.5 font-bold text-[var(--text-primary)]">
                      {formatMoney(pricing.grandTotalVnd, cur)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 font-mono-num text-[11px] text-[var(--text-secondary)]">
                {activeSeatId} · {acoustics.chefDistanceM}m to Itamae · {acoustics.ambientDb} dB ·{' '}
                {acoustics.bladeSightlinePct}% Sightline
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                data-testid="open-a4-calligraphy-btn"
                onClick={onOpenCalligraphyDossier}
                className="flex w-full cursor-pointer items-center justify-center gap-2 border py-2.5 text-xs font-bold tracking-[0.1em] uppercase"
                style={{
                  borderColor: 'var(--accent-sumi)',
                  backgroundColor: 'var(--accent-sumi)',
                  color: 'var(--text-on-sumi)',
                }}
              >
                <PrinterIcon className="h-4 w-4" />
                <span>
                  {isVi
                    ? 'Mở & In Thực Đơn Thư Pháp A4 PDF'
                    : 'Open Branded A4 Calligraphy Menu PDF'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="export-json-btn"
                  onClick={handleExportJson}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 border py-2 text-[10.5px] font-semibold tracking-[0.08em] uppercase"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <DownloadIcon className="h-3.5 w-3.5" />
                  <span>Export JSON</span>
                </button>
                <button
                  type="button"
                  data-testid="export-md-btn"
                  onClick={handleExportMarkdown}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 border py-2 text-[10.5px] font-semibold tracking-[0.08em] uppercase"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <DownloadIcon className="h-3.5 w-3.5" />
                  <span>Export MD</span>
                </button>
              </div>

              {exportToast && (
                <div className="font-mono-num text-[10.5px] font-semibold text-[var(--accent-moss)]">
                  {exportToast}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
