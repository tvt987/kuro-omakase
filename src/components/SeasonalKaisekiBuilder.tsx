import React, { startTransition, useDeferredValue, useMemo, useState } from 'react';
import type { DietaryTag } from '../engines/menu';
import {
  COURSE_18_TELEMETRY,
  COURSE_SUPPLEMENTS,
  SEASONAL_MENUS,
  computeSupplementsPerGuestVnd,
  getSeasonalMenuById,
  type CourseSupplementId,
  type SeasonalMenuId,
} from '../engines/omakaseWorkbenchEngine';
import {
  LAB_CONSTRAINT_OPTIONS,
  evaluatePairingAndAllergens,
  type PairingFlightTierId,
} from '../engines/pairingAllergenEngine';
import {
  calculateReservationPricing,
  formatMoney,
  type CurrencyCode,
} from '../engines/pricing';
import type { Lang } from '../i18n/translations';
import { AlertIcon, CheckIcon, KnifeCraftIcon, ShieldLeafIcon } from './Icons';

export interface SeasonalKaisekiBuilderProps {
  readonly lang: Lang;
  readonly currency: CurrencyCode;
  readonly partySize: number;
  readonly seasonalMenuId: SeasonalMenuId;
  readonly onSelectSeasonalMenu: (id: SeasonalMenuId) => void;
  readonly activeCourseOrder: number;
  readonly onSelectCourseOrder: (order: number) => void;
  readonly dietaryFilters: readonly DietaryTag[];
  readonly onToggleDietary: (tag: DietaryTag) => void;
  readonly onClearDietary: () => void;
  readonly supplementIds: readonly CourseSupplementId[];
  readonly onToggleSupplement: (id: CourseSupplementId) => void;
  readonly pairingTierId: PairingFlightTierId;
  readonly isPrivateTatami: boolean;
  readonly onInspectCourseIn3D: (order: number) => void;
}

export const SeasonalKaisekiBuilder: React.FC<SeasonalKaisekiBuilderProps> = ({
  lang,
  currency,
  partySize,
  seasonalMenuId,
  onSelectSeasonalMenu,
  activeCourseOrder,
  onSelectCourseOrder,
  dietaryFilters,
  onToggleDietary,
  onClearDietary,
  supplementIds,
  onToggleSupplement,
  pairingTierId,
  isPrivateTatami,
  onInspectCourseIn3D,
}) => {
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'substituted'>('all');
  const isVi = lang === 'vi';

  const deferredDietary = useDeferredValue(dietaryFilters);
  const deferredSupplements = useDeferredValue(supplementIds);
  const deferredMenuId = useDeferredValue(seasonalMenuId);
  const deferredPairingTier = useDeferredValue(pairingTierId);

  const activeMenu = getSeasonalMenuById(deferredMenuId);
  const supplementsPerGuestVnd = useMemo(
    () => computeSupplementsPerGuestVnd(deferredSupplements),
    [deferredSupplements]
  );

  const labEval = useMemo(
    () =>
      evaluatePairingAndAllergens({
        constraints: deferredDietary,
        pairingTierId: deferredPairingTier,
        guestCount: partySize,
      }),
    [deferredDietary, deferredPairingTier, partySize]
  );

  const pricing = useMemo(
    () =>
      calculateReservationPricing({
        courseId: activeMenu.checkoutCourseId,
        pairingId: labEval.effectiveTier.checkoutPairingId,
        guestCount: partySize,
        isPrivateTatami,
        supplementsPerGuestVnd,
        overrideCourseUnitVnd: activeMenu.pricePerGuestVnd,
      }),
    [activeMenu, labEval.effectiveTier.checkoutPairingId, partySize, isPrivateTatami, supplementsPerGuestVnd]
  );

  const chartWidth = 820;
  const chartHeight = 230;
  const padL = 42;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = chartWidth - padL - padR;
  const plotH = chartHeight - padT - padB;

  const points4Axis = useMemo(() => {
    return COURSE_18_TELEMETRY.map((t, idx) => {
      const resolved = labEval.courses[idx];
      const x = padL + (idx / 17) * plotW;
      const umami = resolved ? resolved.servedFlavor.umami : t.umami;
      const fat = resolved ? resolved.servedFlavor.richness : t.fat;
      const acid = resolved ? resolved.servedFlavor.acidity : t.acid;
      const aroma = t.aroma;
      return {
        order: t.order,
        shortLabel: t.shortLabel,
        x,
        umamiY: padT + plotH * (1 - umami / 100),
        fatY: padT + plotH * (1 - fat / 100),
        acidY: padT + plotH * (1 - acid / 100),
        aromaY: padT + plotH * (1 - aroma / 100),
        umami,
        fat,
        acid,
        aroma,
        isSubstituted: resolved?.isSubstituted ?? false,
        inActiveMenu: activeMenu.courseOrders.includes(t.order),
      };
    });
  }, [labEval.courses, activeMenu.courseOrders, plotW, plotH]);

  const toPath = (key: 'umamiY' | 'fatY' | 'acidY' | 'aromaY'): string =>
    points4Axis
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p[key].toFixed(1)}`)
      .join(' ');

  const inspectedCourse =
    labEval.courses.find((c) => c.course.order === activeCourseOrder) ?? labEval.courses[10]!;
  const inspectedTelemetry =
    COURSE_18_TELEMETRY[activeCourseOrder - 1] ?? COURSE_18_TELEMETRY[10]!;

  const visibleLedger =
    ledgerFilter === 'substituted'
      ? labEval.courses.filter((c) => c.isSubstituted)
      : labEval.courses;

  return (
    <section
      id="kaiseki-builder"
      className="no-print tatami-rule py-14 sm:py-18"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Chapter Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="flex items-start gap-4">
            <div
              aria-hidden="true"
              className="hanko-stamp font-jp-serif mt-1 hidden h-10 w-10 shrink-0 items-center justify-center text-base font-semibold sm:flex"
            >
              旬
            </div>
            <div className="max-w-3xl space-y-1.5">
              <div
                className="font-mono-num text-[10px] font-semibold tracking-[0.2em] uppercase"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                {isVi
                  ? 'MODULE 03 · THỰC ĐƠN KAISEKI 4 MÙA & BỘ LỌC DỊ ỨNG'
                  : 'MODULE 03 · SEASONAL KAISEKI & ALLERGEN PROGRESSION BUILDER'}
              </div>
              <h2
                className="font-serif-display text-3xl font-medium tracking-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {isVi
                  ? 'Thực Đơn 4 Mùa, Đường Cong Hương Vị 4 Trục & Món Nâng Cấp'
                  : '4-Season Kaiseki Menus, Umami/Fat/Acid/Aroma Arc & Supplements'}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {isVi
                  ? 'Chọn thực đơn theo mùa, bật chế độ dị ứng để xem ngay món thay thế không tồn dư, và nhấn bất kỳ nút món nào trên biểu đồ để đổi đĩa 3D trực tiếp trên quầy Hinoki.'
                  : 'Switch seasonal menus, apply zero-residual allergen substitutions, add Toyosu auction supplements, and click any course node to swap the sculpted 3D plating live on the Hinoki counter.'}
              </p>
            </div>
          </div>

          <div className="font-mono-num flex shrink-0 items-center gap-2 border px-3 py-2 text-xs" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-card)' }}>
            <span style={{ color: 'var(--text-muted)' }}>
              {isVi ? 'Độ Hài Hòa 18 Món:' : 'Arc Fidelity:'}
            </span>
            <span className="font-bold" style={{ color: 'var(--accent-moss)' }}>
              {labEval.flavorArc.harmonicBalanceScore}%
            </span>
          </div>
        </div>

        {/* 4 Seasonal Kaiseki Menu Selector Cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SEASONAL_MENUS.map((menu) => {
            const active = menu.id === seasonalMenuId;
            return (
              <button
                key={menu.id}
                type="button"
                data-testid={`seasonal-menu-${menu.id}`}
                onClick={() => startTransition(() => onSelectSeasonalMenu(menu.id))}
                aria-pressed={active}
                className="washi-card flex cursor-pointer flex-col justify-between p-4 text-left transition-all"
                style={
                  active
                    ? {
                        borderColor: 'var(--accent-vermilion)',
                        boxShadow: '0 0 0 1px var(--accent-vermilion)',
                      }
                    : undefined
                }
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="hanko-stamp font-jp-serif flex h-8 w-8 items-center justify-center text-sm font-semibold">
                      {menu.kanji}
                    </span>
                    <span
                      className="font-mono-num text-[10px] font-semibold uppercase"
                      style={{ color: active ? 'var(--accent-vermilion-ink)' : 'var(--accent-hinoki-deep)' }}
                    >
                      {menu.courseCount} {isVi ? 'Món' : 'Courses'}
                    </span>
                  </div>
                  <div
                    className="font-serif-display mt-3 text-xl font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {isVi ? menu.nameVi : menu.nameEn}
                  </div>
                  <div
                    className="font-mono-num mt-0.5 text-[10px] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {isVi ? menu.seasonVi : menu.seasonEn}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {isVi ? menu.taglineVi : menu.taglineEn}
                  </p>
                </div>

                <div
                  className="mt-4 flex items-center justify-between border-t pt-3"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <span
                    className="font-mono-num text-sm font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {formatMoney(menu.pricePerGuestVnd, currency)}
                  </span>
                  <span
                    className="font-mono-num text-[10px] font-semibold uppercase"
                    style={{ color: active ? 'var(--accent-vermilion-ink)' : 'var(--text-muted)' }}
                  >
                    {active ? (isVi ? 'ĐANG CHỌN' : 'ACTIVE') : isVi ? 'CHỌN' : 'SELECT'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Main 12-Col Workbench: Left 8 Cols (4-Axis Flavor Arc + Allergen Matrix) | Right 4 Cols (Supplements + Live Price Ledger) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* Live 4-Axis Umami / Fat / Acid / Aroma Flavor-Arc Chart */}
            <div className="gallery-frame p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div
                    className="font-mono-num text-[10px] font-semibold tracking-[0.16em] uppercase"
                    style={{ color: 'var(--accent-hinoki-deep)' }}
                  >
                    {isVi
                      ? 'BIỂU ĐỒ 4 TRỤC HƯƠNG VỊ (UMAMI · FAT · ACID · AROMA)'
                      : 'LIVE 4-AXIS FLAVOR ARC (UMAMI · FAT · ACID · AROMA)'}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {isVi
                      ? 'Nhấp vào từng món (01–18) để đổi trực tiếp đĩa món ăn 3D trên quầy Hinoki'
                      : 'Click any course node (01–18) to swap the live 3D plating on the Hinoki counter'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 font-mono-num text-[10px]">
                  <span className="inline-flex items-center gap-1" style={{ color: '#D4B483' }}>
                    <span className="h-2 w-2 bg-[#D4B483]" /> Umami
                  </span>
                  <span className="inline-flex items-center gap-1" style={{ color: '#E25A48' }}>
                    <span className="h-2 w-2 bg-[#E25A48]" /> Fat
                  </span>
                  <span className="inline-flex items-center gap-1" style={{ color: '#7AB896' }}>
                    <span className="h-2 w-2 bg-[#7AB896]" /> Acid
                  </span>
                  <span className="inline-flex items-center gap-1" style={{ color: '#8BB8E8' }}>
                    <span className="h-2 w-2 bg-[#8BB8E8]" /> Aroma
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="block h-auto w-full min-w-[540px]"
                  role="img"
                  aria-label="18-course 4-axis Umami, Fat, Acid and Aroma progression chart"
                >
                  {[25, 50, 75, 100].map((v) => {
                    const y = padT + plotH * (1 - v / 100);
                    return (
                      <g key={v}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={chartWidth - padR}
                          y2={y}
                          stroke="var(--border-hairline)"
                          strokeDasharray="3 4"
                        />
                        <text
                          x={padL - 8}
                          y={y + 3}
                          textAnchor="end"
                          fill="var(--text-muted)"
                          fontSize="9"
                        >
                          {v}
                        </text>
                      </g>
                    );
                  })}

                  <path d={toPath('aromaY')} fill="none" stroke="#8BB8E8" strokeWidth="1.6" strokeDasharray="4 3" opacity="0.85" />
                  <path d={toPath('acidY')} fill="none" stroke="#7AB896" strokeWidth="1.8" opacity="0.9" />
                  <path d={toPath('fatY')} fill="none" stroke="#E25A48" strokeWidth="2.0" opacity="0.92" />
                  <path d={toPath('umamiY')} fill="none" stroke="#D4B483" strokeWidth="2.6" />

                  {points4Axis.map((pt) => {
                    const selected = pt.order === activeCourseOrder;
                    return (
                      <g
                        key={pt.order}
                        style={{ cursor: 'pointer' }}
                        onClick={() => onSelectCourseOrder(pt.order)}
                      >
                        {selected && (
                          <line
                            x1={pt.x}
                            y1={padT}
                            x2={pt.x}
                            y2={padT + plotH}
                            stroke="var(--accent-vermilion)"
                            strokeWidth="1.2"
                            strokeDasharray="2 2"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.umamiY}
                          r={selected ? 6.5 : 4.2}
                          fill={pt.isSubstituted ? '#E25A48' : selected ? '#F6F1E7' : '#D4B483'}
                          stroke="#14100C"
                          strokeWidth="1.4"
                        />
                        <text
                          x={pt.x}
                          y={chartHeight - 10}
                          textAnchor="middle"
                          fill={selected ? 'var(--accent-vermilion-ink)' : 'var(--text-muted)'}
                          fontSize="9"
                          fontWeight={selected ? '700' : '500'}
                        >
                          {String(pt.order).padStart(2, '0')}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Active Course 3D Sync Spotlight */}
              <div
                className="mt-4 flex flex-col justify-between gap-3 border p-3.5 sm:flex-row sm:items-center"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-[10px] font-bold text-[var(--accent-hinoki-deep)] uppercase">
                      C{String(inspectedCourse.course.order).padStart(2, '0')} · {inspectedCourse.course.category}
                    </span>
                    <span className="font-jp-serif text-xs text-[var(--text-muted)]">
                      {inspectedTelemetry.nameJp}
                    </span>
                    {inspectedCourse.isSubstituted && (
                      <span className="hanko-stamp font-mono-num px-1.5 py-0.5 text-[9px] font-bold uppercase">
                        {isVi ? 'MÓN THAY THẾ AN TOÀN' : 'CHEF SUBSTITUTION ACTIVE'}
                      </span>
                    )}
                  </div>
                  <div className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
                    {isVi ? inspectedCourse.servedNameVi : inspectedCourse.servedNameEn}
                  </div>
                  <div className="font-mono-num text-[10.5px] text-[var(--text-secondary)]">
                    Umami {inspectedCourse.servedFlavor.umami} · Fat {inspectedCourse.servedFlavor.richness} · Acid{' '}
                    {inspectedCourse.servedFlavor.acidity} · Aroma {inspectedTelemetry.aroma} ·{' '}
                    {inspectedCourse.assignedPour.nameEn} ({inspectedCourse.assignedPour.servingTempC}°C)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectCourseIn3D(inspectedCourse.course.order)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 border px-3 py-2 text-[10px] font-semibold tracking-[0.1em] uppercase"
                  style={{
                    borderColor: 'var(--accent-sumi)',
                    backgroundColor: 'var(--accent-sumi)',
                    color: 'var(--text-on-sumi)',
                  }}
                >
                  <KnifeCraftIcon className="h-3.5 w-3.5" />
                  <span>{isVi ? 'Xem Đĩa 3D Cận Cảnh' : 'Inspect Plate in 3D'}</span>
                </button>
              </div>
            </div>

            {/* Interactive Dietary & Allergen Protocol Matrix */}
            <div className="washi-card p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldLeafIcon className="h-4 w-4 text-[var(--accent-moss)]" />
                  <h3 className="font-serif-display text-xl font-semibold text-[var(--text-primary)]">
                    {isVi ? 'Bộ Lọc Dị Ứng & Thay Thế Đồng Giá Trị' : 'Dietary & Zero-Residual Allergen Protocols'}
                  </h3>
                </div>
                {dietaryFilters.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearDietary}
                    className="font-mono-num cursor-pointer text-[10px] font-semibold text-[var(--accent-vermilion-ink)] underline uppercase"
                  >
                    {isVi ? 'Xóa Bộ Lọc' : 'Clear All'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {LAB_CONSTRAINT_OPTIONS.map((opt) => {
                  const active = dietaryFilters.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`allergen-${opt.id}`}
                      onClick={() => onToggleDietary(opt.id)}
                      aria-pressed={active}
                      className="flex cursor-pointer items-start gap-2.5 border p-3 text-left transition-colors"
                      style={
                        active
                          ? {
                              borderColor: 'var(--accent-vermilion)',
                              backgroundColor: 'var(--accent-vermilion-soft)',
                            }
                          : {
                              borderColor: 'var(--border-hairline)',
                              backgroundColor: 'var(--bg-canvas)',
                            }
                      }
                    >
                      <span
                        className="font-mono-num mt-0.5 flex h-5 w-8 shrink-0 items-center justify-center border text-[9px] font-bold"
                        style={
                          active
                            ? {
                                borderColor: 'var(--accent-vermilion)',
                                backgroundColor: 'var(--accent-vermilion)',
                                color: 'var(--text-on-vermilion)',
                              }
                            : { borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }
                        }
                      >
                        {opt.code}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {isVi ? opt.labelVi : opt.labelEn}
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                          {isVi ? opt.protocolVi : opt.protocolEn}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {labEval.alcoholSafetyOverride && (
                <div
                  className="mt-3 flex items-start gap-2 border p-3 text-xs"
                  style={{
                    borderColor: 'var(--accent-moss)',
                    backgroundColor: 'var(--accent-moss-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-moss)]" />
                  <span>
                    {isVi
                      ? 'Khóa an toàn 0.0% ABV đang bật: hệ thống tự động chuyển gói đồ uống sang Hành Trình Trà Đơn Vườn Kyoto (0.0% ABV).'
                      : '0.0% ABV Safety Lock active: beverage pairing automatically routed to Kyoto Single-Estate Cold-Brew Tea Flight.'}
                  </span>
                </div>
              )}

              {/* Compact Course Progression Ledger */}
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[10px] font-semibold tracking-[0.12em] text-[var(--text-muted)] uppercase">
                    {isVi
                      ? `${labEval.originalCoursesCount} Nguyên Bản · ${labEval.substitutedCoursesCount} Thay Thế An Toàn`
                      : `${labEval.originalCoursesCount} Original · ${labEval.substitutedCoursesCount} Chef Substitutions`}
                  </span>
                  <div className="inline-flex border p-0.5 text-[10px]" style={{ borderColor: 'var(--border-hairline)' }}>
                    <button
                      type="button"
                      onClick={() => setLedgerFilter('all')}
                      className="cursor-pointer px-2 py-0.5 font-semibold"
                      style={
                        ledgerFilter === 'all'
                          ? { backgroundColor: 'var(--accent-sumi)', color: 'var(--text-on-sumi)' }
                          : { color: 'var(--text-muted)' }
                      }
                    >
                      {isVi ? 'Đủ 18 Món' : 'All 18'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLedgerFilter('substituted')}
                      className="cursor-pointer px-2 py-0.5 font-semibold"
                      style={
                        ledgerFilter === 'substituted'
                          ? { backgroundColor: 'var(--accent-vermilion)', color: 'var(--text-on-vermilion)' }
                          : { color: 'var(--text-muted)' }
                      }
                    >
                      {isVi ? 'Món Thay Thế' : 'Substituted'} ({labEval.substitutedCoursesCount})
                    </button>
                  </div>
                </div>

                <div className="grid max-h-[260px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {visibleLedger.map((item) => {
                    const isCur = item.course.order === activeCourseOrder;
                    return (
                      <button
                        key={item.course.id}
                        type="button"
                        onClick={() => onSelectCourseOrder(item.course.order)}
                        className="flex cursor-pointer items-start justify-between gap-2 border px-2.5 py-2 text-left transition-colors"
                        style={
                          isCur
                            ? {
                                borderColor: 'var(--accent-hinoki)',
                                backgroundColor: 'var(--accent-hinoki-soft)',
                              }
                            : {
                                borderColor: 'var(--border-hairline)',
                                backgroundColor: 'var(--bg-canvas)',
                              }
                        }
                      >
                        <div className="min-w-0">
                          <div className="font-mono-num text-[9.5px] font-semibold text-[var(--accent-hinoki-deep)]">
                            {String(item.course.order).padStart(2, '0')} · {item.course.category}
                          </div>
                          <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                            {isVi ? item.servedNameVi : item.servedNameEn}
                          </div>
                        </div>
                        {item.isSubstituted && (
                          <span className="hanko-stamp font-mono-num shrink-0 px-1 py-0.5 text-[8.5px] font-bold">
                            SUB
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Seasonal Supplements + Live Itemized Multi-Currency Pricing */}
          <div className="space-y-6 lg:col-span-4">
            <div className="washi-card p-5">
              <div className="font-mono-num text-[10px] font-semibold tracking-[0.16em] text-[var(--accent-hinoki-deep)] uppercase">
                {isVi ? 'NÂNG CẤP ĐẤU GIÁ TOYOSU (TÙY CHỌN)' : 'TOYOSU AUCTION SUPPLEMENTS'}
              </div>
              <h3 className="font-serif-display mt-1 text-xl font-semibold text-[var(--text-primary)]">
                {isVi ? 'Món Bổ Sung Theo Mùa' : 'Bespoke Counter Supplements'}
              </h3>

              <div className="mt-4 space-y-2.5">
                {COURSE_SUPPLEMENTS.map((sup) => {
                  const selected = supplementIds.includes(sup.id);
                  return (
                    <button
                      key={sup.id}
                      type="button"
                      data-testid={`supplement-${sup.id}`}
                      onClick={() => onToggleSupplement(sup.id)}
                      aria-pressed={selected}
                      className="flex w-full cursor-pointer items-start justify-between gap-2 border p-3 text-left transition-colors"
                      style={
                        selected
                          ? {
                              borderColor: 'var(--accent-hinoki)',
                              backgroundColor: 'var(--accent-hinoki-soft)',
                            }
                          : {
                              borderColor: 'var(--border-hairline)',
                              backgroundColor: 'var(--bg-canvas)',
                            }
                      }
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {isVi ? sup.nameVi : sup.nameEn}
                          </span>
                          {selected && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[var(--accent-moss)]" />}
                        </div>
                        <div className="font-jp-serif text-[10px] text-[var(--text-muted)]">
                          {sup.nameJp} · {sup.origin}
                        </div>
                        <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                          {isVi ? sup.pairingNoteVi : sup.pairingNoteEn}
                        </div>
                      </div>
                      <span className="font-mono-num shrink-0 text-xs font-bold text-[var(--accent-hinoki-deep)]">
                        +{formatMoney(sup.pricePerGuestVnd, currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Itemized Pricing Ledger */}
            <div className="gallery-frame p-5">
              <div className="font-mono-num text-[10px] font-semibold tracking-[0.16em] text-[var(--accent-vermilion-ink)] uppercase">
                {isVi ? `TẠM TÍNH ĐA TIỀN TỆ (${currency})` : `ITEMIZED LEDGER (${currency})`}
              </div>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">
                    {isVi ? activeMenu.nameVi : activeMenu.nameEn} × {partySize}
                  </span>
                  <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                    {formatMoney(pricing.courseSubtotalVnd, currency)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">
                    {isVi ? labEval.effectiveTier.nameVi : labEval.effectiveTier.nameEn} × {partySize}
                  </span>
                  <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                    {formatMoney(pricing.pairingSubtotalVnd, currency)}
                  </span>
                </div>
                {pricing.supplementsSubtotalVnd > 0 && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">
                      {isVi ? 'Món Nâng Cấp' : 'Supplements'} ({supplementIds.length}) × {partySize}
                    </span>
                    <span className="font-mono-num font-semibold text-[var(--accent-hinoki-deep)]">
                      {formatMoney(pricing.supplementsSubtotalVnd, currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--text-muted)]">
                    {isVi ? 'Phí Phục Vụ (5%) + VAT (10%)' : 'Service (5%) + VAT (10%)'}
                  </span>
                  <span className="font-mono-num text-[var(--text-secondary)]">
                    {formatMoney(pricing.serviceChargeVnd + pricing.vatVnd, currency)}
                  </span>
                </div>
                <div
                  className="flex justify-between border-t pt-2.5 text-sm font-bold"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
                  <span className="text-[var(--text-primary)]">
                    {isVi ? 'Tổng Cộng Bàn' : 'Evening Grand Total'}
                  </span>
                  <span className="font-mono-num text-[var(--accent-hinoki-deep)]">
                    {formatMoney(pricing.grandTotalVnd, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[var(--accent-vermilion-ink)]">
                    {isVi ? 'Đặt Cọc Giữ Chỗ 30%' : '30% Counter Deposit'}
                  </span>
                  <span className="font-mono-num font-bold text-[var(--accent-vermilion-ink)]">
                    {formatMoney(pricing.depositVnd, currency)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
