import React, { useMemo } from 'react';
import type { DietaryTag } from '../engines/menu';
import {
  SEASONAL_MENUS,
  buildMenuComparisonMatrix,
  buildPairingComparisonMatrix,
  type SeasonalMenuId,
} from '../engines/omakaseWorkbenchEngine';
import type { PairingFlightTierId } from '../engines/pairingAllergenEngine';
import { formatMoney, type CurrencyCode } from '../engines/pricing';
import type { Lang } from '../i18n/translations';
import { CheckIcon, CloseIcon } from './Icons';

export interface OmakaseComparatorProps {
  readonly lang: Lang;
  readonly currency: CurrencyCode;
  readonly partySize: number;
  readonly dietaryFilters: readonly DietaryTag[];
  readonly supplementsPerGuestVnd: number;
  readonly activeMenuId: SeasonalMenuId;
  readonly activePairingTierId: PairingFlightTierId;
  readonly comparedMenuIds: readonly SeasonalMenuId[];
  readonly onToggleComparedMenu: (id: SeasonalMenuId) => void;
  readonly onApplyMenu: (id: SeasonalMenuId) => void;
  readonly onApplyPairingTier: (tierId: PairingFlightTierId) => void;
  readonly mode: 'band' | 'drawer';
  readonly onClose?: () => void;
}

export const OmakaseComparatorDrawer: React.FC<OmakaseComparatorProps> = ({
  lang,
  currency,
  partySize,
  dietaryFilters,
  supplementsPerGuestVnd,
  activeMenuId,
  activePairingTierId,
  comparedMenuIds,
  onToggleComparedMenu,
  onApplyMenu,
  onApplyPairingTier,
  mode,
  onClose,
}) => {
  const isVi = lang === 'vi';

  const menuRows = useMemo(
    () =>
      buildMenuComparisonMatrix(
        comparedMenuIds,
        partySize,
        activePairingTierId === 'vintage_burgundy_hybrid'
          ? 'grand-cru'
          : activePairingTierId === 'kyoto_tea_flight'
            ? 'artisan-tea'
            : 'sake-curated',
        dietaryFilters,
        supplementsPerGuestVnd
      ),
    [comparedMenuIds, partySize, activePairingTierId, dietaryFilters, supplementsPerGuestVnd]
  );

  const pairingRows = useMemo(
    () => buildPairingComparisonMatrix(partySize, dietaryFilters),
    [partySize, dietaryFilters]
  );

  const innerContent = (
    <div className="space-y-6">
      {/* Header & Menu Selector Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-num text-[10px] font-semibold tracking-[0.18em] text-[var(--accent-hinoki-deep)] uppercase">
            {isVi
              ? 'MODULE 05 · BẢNG SO SÁNH 3 THỰC ĐƠN × 3 HÀNH TRÌNH ĐỒ UỐNG'
              : 'MODULE 05 · 3-MENU / 3-PAIRING SIDE-BY-SIDE COMPARATOR'}
          </div>
          <h2 className="font-serif-display mt-1 text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            {isVi
              ? 'So Sánh Trực Quan Thực Đơn Kaiseki & Gói Sake / Burgundy / Trà'
              : 'Side-by-Side Seasonal Menu & Sommelier Flight Matrix'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SEASONAL_MENUS.map((m) => {
            const checked = comparedMenuIds.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onToggleComparedMenu(m.id)}
                className="font-mono-num cursor-pointer border px-2 py-1 text-[10px] font-semibold uppercase"
                style={
                  checked
                    ? {
                        borderColor: 'var(--accent-hinoki)',
                        backgroundColor: 'var(--accent-hinoki-soft)',
                        color: 'var(--accent-hinoki-deep)',
                      }
                    : { borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }
                }
              >
                {m.kanji} {m.nameEn.split(' ')[0]}
              </button>
            );
          })}
          {mode === 'drawer' && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparator"
              className="ml-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center border"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 3-Menu Comparison Table */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {menuRows.map((row) => {
          const isCurrent = row.menu.id === activeMenuId;
          return (
            <div
              key={row.menu.id}
              className="washi-card flex flex-col justify-between p-4"
              style={
                isCurrent
                  ? {
                      borderColor: 'var(--accent-vermilion)',
                      boxShadow: '0 0 0 1px var(--accent-vermilion)',
                    }
                  : undefined
              }
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="hanko-stamp font-jp-serif flex h-8 w-8 items-center justify-center text-sm font-semibold">
                    {row.menu.kanji}
                  </span>
                  <span className="font-mono-num text-[10px] font-bold text-[var(--accent-hinoki-deep)] uppercase">
                    {row.menu.courseCount} {isVi ? 'Món' : 'Courses'}
                  </span>
                </div>
                <h3 className="font-serif-display mt-2.5 text-xl font-semibold text-[var(--text-primary)]">
                  {isVi ? row.menu.nameVi : row.menu.nameEn}
                </h3>
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">
                      {isVi ? 'Giá / Khách' : 'Per Guest'}
                    </span>
                    <span className="font-mono-num font-bold text-[var(--text-primary)]">
                      {formatMoney(row.perGuestVnd, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">
                      {isVi ? `Tổng Bàn (${partySize} khách)` : `Party Total (${partySize} pax)`}
                    </span>
                    <span className="font-mono-num font-bold text-[var(--accent-hinoki-deep)]">
                      {formatMoney(row.partyTotalWithTaxVnd, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Umami / Fat / Acid / Aroma</span>
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {row.avgUmami} · {row.avgFat} · {row.avgAcid} · {row.avgAroma}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">
                      {isVi ? 'Món Thay Thế Dị Ứng' : 'Allergen Substitutions'}
                    </span>
                    <span className="font-mono-num font-semibold text-[var(--accent-moss)]">
                      {row.substitutedCount} ({row.harmonicFidelity}%)
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onApplyMenu(row.menu.id)}
                className="mt-4 flex w-full cursor-pointer items-center justify-center gap-1.5 border py-2 text-[10px] font-semibold tracking-[0.1em] uppercase"
                style={
                  isCurrent
                    ? {
                        borderColor: 'var(--accent-vermilion)',
                        backgroundColor: 'var(--accent-vermilion)',
                        color: 'var(--text-on-vermilion)',
                      }
                    : {
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg-canvas)',
                        color: 'var(--text-primary)',
                      }
                }
              >
                {isCurrent && <CheckIcon className="h-3.5 w-3.5" />}
                <span>{isCurrent ? (isVi ? 'Đang Áp Dụng' : 'Active Menu') : isVi ? 'Áp Dụng Thực Đơn' : 'Apply Menu'}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* 3-Pairing Flight Side-by-Side Comparison */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {pairingRows.map((p) => {
          const isCurrent = p.tierId === activePairingTierId;
          return (
            <div
              key={p.tierId}
              className="washi-surface flex flex-col justify-between p-4"
              style={
                isCurrent ? { borderColor: 'var(--accent-hinoki)' } : undefined
              }
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-jp-serif text-base font-semibold text-[var(--accent-hinoki-deep)]">
                    {p.kanji}
                  </span>
                  <span className="font-mono-num text-[10px] font-semibold text-[var(--text-muted)]">
                    {p.poursCount} {isVi ? 'Ly' : 'Pours'} · {p.tempSpanC}
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                  {isVi ? p.nameVi : p.nameEn}
                </div>
                <div className="mt-2.5 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">
                      {isVi ? 'Chi Phí / Khách' : 'Flight / Guest'}
                    </span>
                    <span className="font-mono-num font-bold text-[var(--text-primary)]">
                      {formatMoney(p.perGuestVnd, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">
                      {isVi ? 'Nồng Độ Cồn / Caffeine' : 'Avg ABV / Caffeine'}
                    </span>
                    <span className="font-mono-num text-[var(--text-secondary)]">
                      {p.containsAlcohol ? `${p.avgAbv}% ABV` : `0.0% · ${p.caffeineMg} mg`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">
                      {isVi ? 'Chế Độ Không Cồn' : 'Dietary Compatibility'}
                    </span>
                    <span
                      className="font-mono-num font-semibold"
                      style={{ color: p.alcoholSafeForGuest ? 'var(--accent-moss)' : 'var(--accent-vermilion-ink)' }}
                    >
                      {p.alcoholSafeForGuest ? 'VERIFIED' : 'OVERRIDE -> TEA'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onApplyPairingTier(p.tierId)}
                className="mt-3.5 w-full cursor-pointer border py-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase"
                style={
                  isCurrent
                    ? {
                        borderColor: 'var(--accent-sumi)',
                        backgroundColor: 'var(--accent-sumi)',
                        color: 'var(--text-on-sumi)',
                      }
                    : {
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }
                }
              >
                {isCurrent
                  ? isVi
                    ? 'Hành Trình Đang Chọn'
                    : 'Active Pairing Flight'
                  : isVi
                    ? 'Chọn Gói Đồ Uống Này'
                    : 'Apply Pairing Flight'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (mode === 'drawer') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="3-Menu and 3-Pairing Side-by-Side Comparator"
        className="no-print fixed inset-0 z-50 flex justify-end bg-black/78"
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        <div
          className="h-full w-full max-w-5xl overflow-y-auto border-l p-5 sm:p-7"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-strong)',
          }}
        >
          {innerContent}
        </div>
      </div>
    );
  }

  return (
    <section
      id="comparator-band"
      className="no-print tatami-rule py-14 sm:py-18"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">{innerContent}</div>
    </section>
  );
};
