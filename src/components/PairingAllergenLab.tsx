import React, { useMemo, useState } from 'react';
import type { DietaryTag, PairingId } from '../engines/menu';
import {
  LAB_CONSTRAINT_OPTIONS,
  PAIRING_FLIGHT_TIERS,
  evaluatePairingAndAllergens,
  type FlavorArcPoint,
  type PairingFlightTierId,
} from '../engines/pairingAllergenEngine';
import { formatMoney, type CurrencyCode } from '../engines/pricing';
import type { Lang, Translations } from '../i18n/translations';
import { AlertIcon, ArrowRightIcon, CheckIcon, ShieldLeafIcon, WineSakeIcon } from './Icons';

export interface PairingAllergenLabProps {
  t: Translations;
  lang: Lang;
  currency: CurrencyCode;
  partySize: number;
  dietaryFilters: DietaryTag[];
  onToggleDietary: (tag: DietaryTag) => void;
  onClearDietary: () => void;
  onAttachToReservation: (payload: {
    constraints: DietaryTag[];
    checkoutPairingId: PairingId;
    attachmentNote: string;
  }) => void;
}

const SVG_WIDTH = 920;
const SVG_HEIGHT = 276;
const PAD_LEFT = 46;
const PAD_RIGHT = 24;
const PAD_TOP = 24;
const PAD_BOTTOM = 44;

function getPointCoords(
  index: number,
  total: number,
  value: number
): { x: number; y: number } {
  const usableW = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
  const usableH = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;
  const x = PAD_LEFT + (total <= 1 ? 0 : (index / (total - 1)) * usableW);
  const clamped = Math.max(0, Math.min(100, value));
  const y = PAD_TOP + ((100 - clamped) / 100) * usableH;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

function buildSmoothCurvePath(
  points: readonly FlavorArcPoint[],
  accessor: (p: FlavorArcPoint) => number
): string {
  if (points.length === 0) return '';
  const coords = points.map((p, idx) => getPointCoords(idx, points.length, accessor(p)));
  let d = `M ${coords[0]!.x} ${coords[0]!.y}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const curr = coords[i]!;
    const next = coords[i + 1]!;
    const midX = Number(((curr.x + next.x) / 2).toFixed(1));
    d += ` C ${midX} ${curr.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
  }
  return d;
}

export const PairingAllergenLab: React.FC<PairingAllergenLabProps> = ({
  t,
  lang,
  currency,
  partySize,
  dietaryFilters,
  onToggleDietary,
  onClearDietary,
  onAttachToReservation,
}) => {
  const [selectedTierId, setSelectedTierId] = useState<PairingFlightTierId>('junmai_daiginjo');
  const [activeCourseOrder, setActiveCourseOrder] = useState<number>(15);
  const [ledgerMode, setLedgerMode] = useState<'all' | 'substituted'>('all');
  const [attachedDigest, setAttachedDigest] = useState<string | null>(null);

  const summary = useMemo(
    () =>
      evaluatePairingAndAllergens({
        constraints: dietaryFilters,
        pairingTierId: selectedTierId,
        guestCount: partySize,
      }),
    [dietaryFilters, selectedTierId, partySize]
  );

  const activeCourseEntry =
    summary.courses.find((entry) => entry.course.order === activeCourseOrder) ??
    summary.courses[0]!;

  const umamiPath = useMemo(
    () => buildSmoothCurvePath(summary.flavorArc.points, (p) => p.umami),
    [summary.flavorArc.points]
  );
  const acidityPath = useMemo(
    () => buildSmoothCurvePath(summary.flavorArc.points, (p) => p.acidity),
    [summary.flavorArc.points]
  );
  const richnessPath = useMemo(
    () => buildSmoothCurvePath(summary.flavorArc.points, (p) => p.richness),
    [summary.flavorArc.points]
  );

  const visibleLedgerCourses = useMemo(() => {
    if (ledgerMode === 'substituted') {
      return summary.courses.filter((c) => c.isSubstituted);
    }
    return summary.courses;
  }, [ledgerMode, summary.courses]);

  const secondaryCurrency: CurrencyCode = currency === 'VND' ? 'USD' : 'VND';
  const isCurrentProtocolAttached = attachedDigest === summary.reservationAttachmentNote;

  const handleAttach = () => {
    onAttachToReservation({
      constraints: [...summary.activeConstraints],
      checkoutPairingId: summary.effectiveTier.checkoutPairingId,
      attachmentNote: summary.reservationAttachmentNote,
    });
    setAttachedDigest(summary.reservationAttachmentNote);
  };

  return (
    <section
      id="pairing-lab"
      data-testid="pairing-allergen-lab"
      className="no-print tatami-rule py-16 sm:py-22"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Chapter Header */}
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="flex items-start gap-4">
            <div
              aria-hidden="true"
              className="hanko-stamp font-jp-serif mt-1 hidden h-10 w-10 shrink-0 items-center justify-center text-base font-semibold sm:flex"
            >
              調
            </div>
            <div className="max-w-3xl space-y-2">
              <div
                className="font-mono-num text-[10px] font-semibold tracking-[0.22em] uppercase"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                {t.pairingLab.eyebrow}
              </div>
              <h2
                className="font-serif-display text-3xl font-medium tracking-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.pairingLab.title}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {t.pairingLab.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="lab-substituted-badge"
              className="font-mono-num border px-3 py-1.5 text-[11px] font-semibold"
              style={{
                borderColor:
                  summary.substitutedCoursesCount > 0
                    ? 'var(--accent-vermilion)'
                    : 'var(--accent-moss)',
                backgroundColor:
                  summary.substitutedCoursesCount > 0
                    ? 'var(--accent-vermilion-soft)'
                    : 'var(--accent-moss-soft)',
                color:
                  summary.substitutedCoursesCount > 0
                    ? 'var(--accent-vermilion)'
                    : 'var(--accent-moss)',
              }}
            >
              {summary.substitutedCoursesCount}/{summary.totalCourses}{' '}
              {lang === 'vi' ? 'món chuyển đổi' : 'substituted'}
            </span>
            {dietaryFilters.length > 0 && (
              <button
                type="button"
                onClick={onClearDietary}
                className="cursor-pointer border px-3 py-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-secondary)',
                }}
              >
                {t.pairingLab.resetConstraints}
              </button>
            )}
          </div>
        </div>

        {/* Control Deck: Dietary Protocol Toggles + Pairing Tier Selection */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 4 Dietary/Allergen Constraints */}
          <div className="washi-card p-5 sm:p-6 lg:col-span-6">
            <div
              className="mb-4 flex items-center justify-between gap-2 border-b pb-3"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="inline-flex items-center gap-2">
                <span style={{ color: 'var(--accent-vermilion)' }}>
                  <ShieldLeafIcon className="h-4 w-4" />
                </span>
                <h3
                  className="font-mono-num text-[11px] font-semibold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.pairingLab.constraintsTitle}
                </h3>
              </div>
              <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
                18-COURSE MATRIX
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {LAB_CONSTRAINT_OPTIONS.map((option) => {
                const active = dietaryFilters.includes(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    data-testid={`lab-constraint-${option.id}`}
                    onClick={() => onToggleDietary(option.id)}
                    aria-pressed={active}
                    className="flex cursor-pointer flex-col items-start border p-3.5 text-left transition-colors"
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
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono-num border px-1.5 py-0.5 text-[9px] font-bold"
                          style={
                            active
                              ? {
                                  borderColor: 'var(--accent-vermilion)',
                                  color: 'var(--accent-vermilion)',
                                }
                              : {
                                  borderColor: 'var(--border-strong)',
                                  color: 'var(--accent-hinoki-deep)',
                                }
                          }
                        >
                          {option.code}
                        </span>
                        <span
                          className="text-xs font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {lang === 'vi' ? option.labelVi : option.labelEn}
                        </span>
                      </div>
                      <span
                        className="flex h-4 w-4 shrink-0 items-center justify-center border"
                        style={
                          active
                            ? {
                                borderColor: 'var(--accent-vermilion)',
                                backgroundColor: 'var(--accent-vermilion)',
                                color: 'var(--text-on-vermilion)',
                              }
                            : {
                                borderColor: 'var(--border-strong)',
                                color: 'transparent',
                              }
                        }
                      >
                        <CheckIcon className="h-3 w-3" />
                      </span>
                    </div>
                    <p
                      className="mt-2 text-[11px] leading-snug"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {lang === 'vi' ? option.protocolVi : option.protocolEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Pairing Flight Tiers */}
          <div className="washi-card p-5 sm:p-6 lg:col-span-6">
            <div
              className="mb-4 flex items-center justify-between gap-2 border-b pb-3"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="inline-flex items-center gap-2">
                <span style={{ color: 'var(--accent-hinoki-deep)' }}>
                  <WineSakeIcon className="h-4 w-4" />
                </span>
                <h3
                  className="font-mono-num text-[11px] font-semibold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.pairingLab.tiersTitle}
                </h3>
              </div>
              <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {partySize} {t.floorplan.guestsSuffix}
              </span>
            </div>

            <div className="space-y-2.5">
              {PAIRING_FLIGHT_TIERS.map((tier) => {
                const isSelected = selectedTierId === tier.id;
                const isEffective = summary.effectiveTier.id === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    data-testid={`lab-tier-${tier.id}`}
                    onClick={() => setSelectedTierId(tier.id)}
                    aria-pressed={isSelected}
                    className="flex w-full cursor-pointer items-start justify-between gap-3 border p-3.5 text-left transition-colors"
                    style={
                      isEffective
                        ? {
                            borderColor: 'var(--accent-hinoki)',
                            backgroundColor: 'var(--accent-hinoki-soft)',
                            boxShadow: '0 0 0 1px var(--accent-hinoki)',
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-canvas)',
                          }
                    }
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className="font-jp-serif flex h-9 min-w-9 shrink-0 items-center justify-center border px-1 text-xs font-semibold"
                        style={
                          isEffective
                            ? {
                                borderColor: 'var(--accent-vermilion)',
                                backgroundColor: 'var(--accent-vermilion-soft)',
                                color: 'var(--accent-vermilion)',
                              }
                            : {
                                borderColor: 'var(--border-strong)',
                                backgroundColor: 'var(--bg-card)',
                                color: 'var(--accent-hinoki-deep)',
                              }
                        }
                      >
                        {tier.kanji}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="font-serif-display text-lg font-semibold leading-tight"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {lang === 'vi' ? tier.nameVi : tier.nameEn}
                          </span>
                          <span
                            className="font-mono-num border px-1.5 py-0.5 text-[9px] font-semibold uppercase"
                            style={
                              tier.containsAlcohol
                                ? {
                                    borderColor: 'var(--border-hairline)',
                                    color: 'var(--text-muted)',
                                  }
                                : {
                                    borderColor: 'var(--accent-moss)',
                                    backgroundColor: 'var(--accent-moss-soft)',
                                    color: 'var(--accent-moss)',
                                  }
                            }
                          >
                            {tier.containsAlcohol ? `${tier.pours.length} Pours` : '0.0% ABV'}
                          </span>
                        </div>
                        <p
                          className="mt-1 text-[11px] leading-snug"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {lang === 'vi' ? tier.taglineVi : tier.taglineEn}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div
                        className="font-mono-num text-xs font-bold"
                        style={{ color: 'var(--accent-vermilion)' }}
                      >
                        {formatMoney(tier.pricePerGuestVnd, currency)}
                      </div>
                      <div
                        className="font-mono-num text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {formatMoney(tier.pricePerGuestVnd, secondaryCurrency)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {summary.alcoholSafetyOverride && (
              <div
                data-testid="lab-alcohol-safety-lock"
                className="mt-3 flex items-start gap-2.5 border p-3"
                style={{
                  borderColor: 'var(--accent-moss)',
                  backgroundColor: 'var(--accent-moss-soft)',
                }}
              >
                <span style={{ color: 'var(--accent-moss)' }}>
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                </span>
                <div className="text-xs">
                  <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {t.pairingLab.safetyLockTitle}
                  </div>
                  <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {t.pairingLab.safetyLockBody}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 4 Telemetry Metrics Strip */}
        <div
          className="mt-6 grid grid-cols-1 border sm:grid-cols-2 lg:grid-cols-4"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <div
            className="border-b p-4 sm:border-r lg:border-b-0"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div
              className="font-mono-num text-[10px] font-semibold tracking-[0.14em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.pairingLab.metricFlightTotal}
            </div>
            <div
              data-testid="lab-flight-price"
              className="font-mono-num mt-1.5 text-lg font-bold"
              style={{ color: 'var(--accent-vermilion)' }}
            >
              {formatMoney(summary.perGuestPriceVnd, currency)}
              <span className="ml-1 text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                {t.menus.perGuest}
              </span>
            </div>
            <div className="font-mono-num mt-0.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              {summary.guestCount}× = {formatMoney(summary.totalFlightPriceVnd, currency)} ·{' '}
              {formatMoney(summary.totalFlightPriceVnd, secondaryCurrency)}
            </div>
          </div>

          <div
            className="border-b p-4 lg:border-r lg:border-b-0"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div
              className="font-mono-num text-[10px] font-semibold tracking-[0.14em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.pairingLab.metricAbvProfile}
            </div>
            <div
              data-testid="lab-abv-value"
              className="font-mono-num mt-1.5 text-lg font-bold"
              style={{
                color: summary.isZeroProof ? 'var(--accent-moss)' : 'var(--text-primary)',
              }}
            >
              {summary.isZeroProof
                ? t.pairingLab.zeroProofLabel
                : `${summary.averageAbvPercent.toFixed(1)}% ABV`}
            </div>
            <div className="font-mono-num mt-0.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              {summary.totalVolumeMlPerGuest} ml · {summary.standardDrinksPerGuest.toFixed(1)}{' '}
              {t.pairingLab.standardDrinksUnit}
            </div>
          </div>

          <div
            className="border-b p-4 sm:border-r sm:border-b-0"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div
              className="font-mono-num text-[10px] font-semibold tracking-[0.14em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.pairingLab.metricCaffeineProfile}
            </div>
            <div
              data-testid="lab-caffeine-value"
              className="font-mono-num mt-1.5 text-lg font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              {summary.caffeineMgPerGuest > 0
                ? `${summary.caffeineMgPerGuest} mg`
                : '0 mg'}
            </div>
            <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              {summary.caffeineMgPerGuest > 0
                ? t.pairingLab.caffeineUnit
                : t.pairingLab.noCaffeineLabel}
            </div>
          </div>

          <div className="p-4">
            <div
              className="font-mono-num text-[10px] font-semibold tracking-[0.14em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.pairingLab.metricHarmonicBalance}
            </div>
            <div
              data-testid="lab-harmonic-score"
              className="font-mono-num mt-1.5 text-lg font-bold"
              style={{ color: 'var(--accent-hinoki-deep)' }}
            >
              {summary.flavorArc.harmonicBalanceScore.toFixed(1)}%
            </div>
            <div className="font-mono-num mt-0.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              U {summary.flavorArc.averageUmami} · A {summary.flavorArc.averageAcidity} · R{' '}
              {summary.flavorArc.averageRichness}
            </div>
          </div>
        </div>

        {/* Interactive SVG 18-Course Flavor Arc + Course Inspector */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="gallery-frame p-4 sm:p-6 lg:col-span-8">
            <div
              className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div>
                <h3
                  className="font-serif-display text-xl font-semibold sm:text-2xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.pairingLab.flavorArcTitle}
                </h3>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {t.pairingLab.flavorArcHint}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-vermilion)' }} />
                  {t.pairingLab.legendUmami}
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-moss)' }} />
                  {t.pairingLab.legendAcidity}
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-hinoki)' }} />
                  {t.pairingLab.legendRichness}
                </span>
              </div>
            </div>

            <div
              className="w-full overflow-hidden border"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-canvas)',
              }}
            >
              <svg
                data-testid="flavor-arc-svg"
                viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
                className="block h-auto w-full select-none"
                role="img"
                aria-label={t.pairingLab.flavorArcTitle}
              >
                {/* Horizontal Tatami Reference Rules */}
                {[20, 40, 60, 80, 100].map((level) => {
                  const y = getPointCoords(0, 18, level).y;
                  return (
                    <g key={`grid-${level}`}>
                      <line
                        x1={PAD_LEFT}
                        y1={y}
                        x2={SVG_WIDTH - PAD_RIGHT}
                        y2={y}
                        stroke="var(--border-hairline)"
                        strokeWidth="0.8"
                        strokeDasharray={level === 60 ? 'none' : '3 4'}
                      />
                      <text
                        x={PAD_LEFT - 10}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="var(--text-muted)"
                        fontSize="10"
                        fontFamily="'JetBrains Mono', monospace"
                      >
                        {level}
                      </text>
                    </g>
                  );
                })}

                {/* Active Course Vertical Highlight Column */}
                {(() => {
                  const pt = getPointCoords(activeCourseEntry.course.order - 1, 18, 100);
                  return (
                    <line
                      x1={pt.x}
                      y1={PAD_TOP - 4}
                      x2={pt.x}
                      y2={SVG_HEIGHT - PAD_BOTTOM + 4}
                      stroke="var(--accent-vermilion)"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                      opacity="0.55"
                    />
                  );
                })()}

                {/* Three Sensory Curves */}
                <path
                  data-testid="flavor-curve-richness"
                  d={richnessPath}
                  fill="none"
                  stroke="var(--accent-hinoki)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  data-testid="flavor-curve-acidity"
                  d={acidityPath}
                  fill="none"
                  stroke="var(--accent-moss)"
                  strokeWidth="2.1"
                  strokeDasharray="5 3"
                  strokeLinecap="round"
                />
                <path
                  data-testid="flavor-curve-umami"
                  d={umamiPath}
                  fill="none"
                  stroke="var(--accent-vermilion)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />

                {/* 18 Interactive Course Nodes */}
                {summary.flavorArc.points.map((pt, idx) => {
                  const uCoord = getPointCoords(idx, 18, pt.umami);
                  const aCoord = getPointCoords(idx, 18, pt.acidity);
                  const rCoord = getPointCoords(idx, 18, pt.richness);
                  const isActive = pt.order === activeCourseEntry.course.order;

                  return (
                    <g
                      key={pt.courseId}
                      role="button"
                      tabIndex={0}
                      data-testid={`flavor-node-${pt.order}`}
                      aria-label={`Course ${pt.order}: ${pt.shortLabel}`}
                      onClick={() => setActiveCourseOrder(pt.order)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveCourseOrder(pt.order);
                        }
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      {/* Invisible Hit Target Column */}
                      <rect
                        x={uCoord.x - 22}
                        y={PAD_TOP}
                        width="44"
                        height={SVG_HEIGHT - PAD_TOP - 8}
                        fill="transparent"
                      />

                      <circle
                        cx={rCoord.x}
                        cy={rCoord.y}
                        r={isActive ? 4.2 : 2.8}
                        fill="var(--accent-hinoki)"
                      />
                      <circle
                        cx={aCoord.x}
                        cy={aCoord.y}
                        r={isActive ? 4.2 : 2.8}
                        fill="var(--accent-moss)"
                      />

                      {/* Substituted Outer Seal Ring */}
                      {pt.isSubstituted && (
                        <circle
                          cx={uCoord.x}
                          cy={uCoord.y}
                          r={isActive ? 10 : 7.5}
                          fill="var(--accent-vermilion-soft)"
                          stroke="var(--accent-vermilion)"
                          strokeWidth="1.2"
                        />
                      )}

                      <circle
                        cx={uCoord.x}
                        cy={uCoord.y}
                        r={isActive ? 5.6 : 4}
                        fill={isActive ? 'var(--accent-vermilion)' : 'var(--bg-card)'}
                        stroke="var(--accent-vermilion)"
                        strokeWidth="2"
                      />

                      {/* Course Order & Short Label on X-axis */}
                      <text
                        x={uCoord.x}
                        y={SVG_HEIGHT - 22}
                        textAnchor="middle"
                        fill={isActive ? 'var(--accent-vermilion)' : 'var(--text-primary)'}
                        fontSize="10"
                        fontWeight={isActive ? '700' : '500'}
                        fontFamily="'JetBrains Mono', monospace"
                      >
                        {String(pt.order).padStart(2, '0')}
                      </text>
                      <text
                        x={uCoord.x}
                        y={SVG_HEIGHT - 8}
                        textAnchor="middle"
                        fill={isActive ? 'var(--text-primary)' : 'var(--text-muted)'}
                        fontSize="8.5"
                      >
                        {pt.shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Selected Course Detailed Inspector */}
          <div className="washi-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-4">
            <div className="space-y-4">
              <div
                className="flex items-center justify-between gap-2 border-b pb-3"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-2">
                  <span className="hanko-stamp font-mono-num px-2 py-0.5 text-xs font-bold">
                    {String(activeCourseEntry.course.order).padStart(2, '0')}
                  </span>
                  <span
                    className="text-[10px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {activeCourseEntry.course.category} · {activeCourseEntry.course.nameJp}
                  </span>
                </div>
                <span
                  className="font-mono-num text-[10px] font-semibold"
                  style={{ color: 'var(--accent-moss)' }}
                >
                  {activeCourseEntry.parityRetainedPercent}% {t.pairingLab.inspectorParityLabel}
                </span>
              </div>

              <div>
                <div
                  className="font-mono-num text-[10px] font-semibold tracking-[0.12em] uppercase"
                  style={{
                    color: activeCourseEntry.isSubstituted
                      ? 'var(--accent-vermilion)'
                      : 'var(--accent-moss)',
                  }}
                >
                  {activeCourseEntry.isSubstituted
                    ? t.pairingLab.inspectorChefSub
                    : t.pairingLab.inspectorOriginalSafe}
                </div>
                <h4
                  data-testid="lab-inspector-dish-title"
                  className="font-serif-display mt-1 text-xl font-semibold leading-snug"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {lang === 'vi'
                    ? activeCourseEntry.servedNameVi
                    : activeCourseEntry.servedNameEn}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {lang === 'vi'
                    ? activeCourseEntry.adaptationNoteVi
                    : activeCourseEntry.adaptationNoteEn}
                </p>

                {activeCourseEntry.isSubstituted && (
                  <div
                    className="mt-2.5 border p-2.5 text-[11px]"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      backgroundColor: 'var(--bg-canvas)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <div className="font-mono-num text-[9px] font-semibold uppercase">
                      {t.pairingLab.inspectorOriginalCatch} ({activeCourseEntry.course.provenance})
                    </div>
                    <div className="mt-0.5 line-through">
                      {lang === 'vi'
                        ? activeCourseEntry.course.nameVi
                        : activeCourseEntry.course.nameEn}
                    </div>
                  </div>
                )}
              </div>

              {/* Sensory Progress Meters */}
              <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--border-hairline)' }}>
                {[
                  {
                    label: t.pairingLab.legendUmami,
                    value: activeCourseEntry.servedFlavor.umami,
                    color: 'var(--accent-vermilion)',
                  },
                  {
                    label: t.pairingLab.legendAcidity,
                    value: activeCourseEntry.servedFlavor.acidity,
                    color: 'var(--accent-moss)',
                  },
                  {
                    label: t.pairingLab.legendRichness,
                    value: activeCourseEntry.servedFlavor.richness,
                    color: 'var(--accent-hinoki)',
                  },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span style={{ color: 'var(--text-secondary)' }}>{bar.label}</span>
                      <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {bar.value}/100
                      </span>
                    </div>
                    <div
                      className="h-1.5 w-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-subtle)' }}
                    >
                      <div
                        className="h-full transition-all"
                        style={{ width: `${bar.value}%`, backgroundColor: bar.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Assigned Sommelier Pour */}
              <div
                className="border p-3"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono-num text-[10px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--accent-hinoki-deep)' }}
                  >
                    {t.pairingLab.inspectorPairedPour}
                  </span>
                  <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {activeCourseEntry.assignedPour.servingTempC}°C ·{' '}
                    {activeCourseEntry.assignedPour.volumeMl}ml ·{' '}
                    {activeCourseEntry.assignedPour.abvPercent.toFixed(1)}%
                  </span>
                </div>
                <div
                  className="font-serif-display mt-1 text-base font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {lang === 'vi'
                    ? activeCourseEntry.assignedPour.nameVi
                    : activeCourseEntry.assignedPour.nameEn}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {lang === 'vi'
                    ? activeCourseEntry.assignedPour.tastingNoteVi
                    : activeCourseEntry.assignedPour.tastingNoteEn}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 18-Course Seasonal Progression Ledger */}
        <div className="washi-card mt-6 p-5 sm:p-6">
          <div
            className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="font-jp-serif text-sm"
                style={{ color: 'var(--accent-vermilion)' }}
                aria-hidden="true"
              >
                十八品
              </span>
              <span
                className="font-mono-num text-[11px] font-semibold tracking-[0.16em] uppercase"
                style={{ color: 'var(--text-primary)' }}
              >
                18-Course Toyosu &amp; Kyushu Substitution Ledger
              </span>
            </div>
            <div className="inline-flex border p-0.5 text-[10px] font-semibold uppercase" style={{ borderColor: 'var(--border-hairline)' }}>
              <button
                type="button"
                onClick={() => setLedgerMode('all')}
                className="cursor-pointer px-2.5 py-1"
                style={
                  ledgerMode === 'all'
                    ? { backgroundColor: 'var(--accent-sumi)', color: 'var(--text-on-sumi)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                {t.pairingLab.ledgerAllTab} (18)
              </button>
              <button
                type="button"
                onClick={() => setLedgerMode('substituted')}
                className="cursor-pointer px-2.5 py-1"
                style={
                  ledgerMode === 'substituted'
                    ? { backgroundColor: 'var(--accent-vermilion)', color: 'var(--text-on-vermilion)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                {t.pairingLab.ledgerSubOnlyTab} ({summary.substitutedCoursesCount})
              </button>
            </div>
          </div>

          {visibleLedgerCourses.length === 0 ? (
            <p className="py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              {lang === 'vi'
                ? 'Chưa có món thay thế nào — chọn một bộ lọc dị ứng ở trên để mô phỏng chuyển đổi.'
                : 'No substitutions triggered — toggle any dietary protocol above to preview chef adaptations.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {visibleLedgerCourses.map((entry) => {
                const isSelected = entry.course.order === activeCourseEntry.course.order;
                return (
                  <button
                    key={entry.course.id}
                    type="button"
                    onClick={() => setActiveCourseOrder(entry.course.order)}
                    className="flex cursor-pointer flex-col items-start border p-3.5 text-left transition-colors"
                    style={
                      entry.isSubstituted
                        ? {
                            borderColor: isSelected
                              ? 'var(--accent-vermilion)'
                              : 'var(--border-strong)',
                            borderLeftWidth: '3px',
                            borderLeftColor: 'var(--accent-vermilion)',
                            backgroundColor: 'var(--accent-vermilion-soft)',
                          }
                        : {
                            borderColor: isSelected
                              ? 'var(--accent-hinoki)'
                              : 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-canvas)',
                          }
                    }
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className="font-mono-num text-[10px] font-bold"
                        style={{ color: 'var(--accent-hinoki-deep)' }}
                      >
                        {String(entry.course.order).padStart(2, '0')} · {entry.course.category}
                      </span>
                      <span
                        className="font-mono-num text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        U{entry.servedFlavor.umami} A{entry.servedFlavor.acidity} R
                        {entry.servedFlavor.richness}
                      </span>
                    </div>
                    <div
                      className="font-serif-display mt-1 text-base font-semibold leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {lang === 'vi' ? entry.servedNameVi : entry.servedNameEn}
                    </div>
                    {entry.isSubstituted && (
                      <div
                        className="mt-1 text-[10px] line-through"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {lang === 'vi' ? entry.course.nameVi : entry.course.nameEn}
                      </div>
                    )}
                    <div
                      className="mt-2 w-full border-t pt-1.5 text-[10px]"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {entry.servedProvenance} ·{' '}
                      {lang === 'vi' ? entry.assignedPour.nameVi : entry.assignedPour.nameEn}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 1-Click Attach to Hinoki Reservation Bar */}
        <div
          className="mt-6 flex flex-col justify-between gap-4 border p-5 sm:flex-row sm:items-center"
          style={{
            borderColor: 'var(--accent-hinoki)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <div className="min-w-0 flex-1 space-y-1">
            <div
              className="font-mono-num text-[10px] font-semibold tracking-[0.14em] uppercase"
              style={{ color: 'var(--accent-hinoki-deep)' }}
            >
              {t.pairingLab.attachPreviewLabel}
            </div>
            <p
              data-testid="lab-attachment-preview"
              className="font-mono-num break-words text-xs"
              style={{ color: 'var(--text-primary)' }}
            >
              {summary.reservationAttachmentNote}
            </p>
            {isCurrentProtocolAttached && (
              <div
                data-testid="lab-attached-confirmation"
                className="inline-flex flex-wrap items-center gap-2 pt-1 text-xs font-medium"
                style={{ color: 'var(--accent-moss)' }}
              >
                <CheckIcon className="h-3.5 w-3.5" />
                <span>{t.pairingLab.attachedSuccess}</span>
                <a
                  href="#checkout"
                  className="underline underline-offset-4"
                  style={{ color: 'var(--accent-vermilion)' }}
                >
                  {t.pairingLab.jumpToCheckout}
                </a>
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="lab-attach-reservation-btn"
            onClick={handleAttach}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border px-5 py-3 text-[11px] font-semibold tracking-[0.1em] uppercase transition-opacity hover:opacity-90"
            style={{
              borderColor: 'var(--accent-sumi)',
              backgroundColor: 'var(--accent-sumi)',
              color: 'var(--text-on-sumi)',
            }}
          >
            <span>{t.pairingLab.attachButton}</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default PairingAllergenLab;
