import React, { useMemo, useState } from 'react';
import {
  BUYOUT_MAX_GUESTS,
  BUYOUT_MENU_TIERS,
  BUYOUT_MIN_GUESTS,
  BUYOUT_PAIRING_TIERS,
  COLD_CHAIN_TRANSIT_HUBS,
  JUKUSEI_MAX_DAY,
  JUKUSEI_MIN_DAY,
  RARE_CELLAR_BOTTLES,
  SEASONAL_NETA_CATALOG,
  calculatePrivateBuyout,
  evaluateChemicalPairing,
  evaluateJukuseiCurve,
  type BeveragePairingMode,
  type BuyoutMenuTierId,
  type BuyoutPairingTierId,
  type CellarBottleId,
  type CourseChemicalProfile,
  type JukuseiCurvePoint,
  type SeasonalNetaId,
} from '../engines/provenanceSommelierEngine';
import { formatMoney, type CurrencyCode } from '../engines/pricing';
import type { Lang, Translations } from '../i18n/translations';
import {
  ArrowRightIcon,
  CheckIcon,
  CompassMapIcon,
  CounterBuyoutIcon,
  TeaLeafIcon,
  ThermometerIcon,
  WineSakeIcon,
} from './Icons';

export interface ProvenanceSommelierLabProps {
  t: Translations;
  lang: Lang;
  currency: CurrencyCode;
}

const CHART_W = 460;
const CHART_H = 212;
const CHART_PAD_L = 36;
const CHART_PAD_R = 16;
const CHART_PAD_T = 18;
const CHART_PAD_B = 34;

function getChartPoint(day: number, value: number): { x: number; y: number } {
  const usableW = CHART_W - CHART_PAD_L - CHART_PAD_R;
  const usableH = CHART_H - CHART_PAD_T - CHART_PAD_B;
  const x = CHART_PAD_L + ((day - 1) / (JUKUSEI_MAX_DAY - 1)) * usableW;
  const clamped = Math.max(0, Math.min(100, value));
  const y = CHART_PAD_T + ((100 - clamped) / 100) * usableH;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

function buildCurvePath(
  points: readonly JukuseiCurvePoint[],
  accessor: (p: JukuseiCurvePoint) => number
): string {
  if (points.length === 0) return '';
  const coords = points.map((p) => getChartPoint(p.day, accessor(p)));
  let d = `M ${coords[0]!.x} ${coords[0]!.y}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const curr = coords[i]!;
    const next = coords[i + 1]!;
    const midX = Number(((curr.x + next.x) / 2).toFixed(1));
    d += ` C ${midX} ${curr.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
  }
  return d;
}

export const ProvenanceSommelierLab: React.FC<ProvenanceSommelierLabProps> = ({
  t,
  lang,
  currency,
}) => {
  // Module I: Provenance & Jukusei State
  const [selectedNetaId, setSelectedNetaId] = useState<SeasonalNetaId>('oma_hon_maguro_otoro');
  const [jukuseiDay, setJukuseiDay] = useState<number>(11);

  // Module II: Master Sake & Tea Chemical Pairing State
  const [beverageMode, setBeverageMode] = useState<BeveragePairingMode>('artisanal_sake');
  const [courseProfile, setCourseProfile] = useState<CourseChemicalProfile>({
    fatRichness: 94,
    umamiIntensity: 96,
    brineDelicacy: 34,
    smokeChar: 62,
  });

  // Module III: Private Hinoki Counter Buyout State
  const [buyoutGuests, setBuyoutGuests] = useState<number>(8);
  const [buyoutMenuTierId, setBuyoutMenuTierId] = useState<BuyoutMenuTierId>('kaiseki');
  const [buyoutPairingTierId, setBuyoutPairingTierId] =
    useState<BuyoutPairingTierId>('artisanal_sake_flight');
  const [cellarQuantities, setCellarQuantities] = useState<Partial<Record<CellarBottleId, number>>>({
    juyondai_ryusen: 1,
  });

  const jukuseiEval = useMemo(
    () => evaluateJukuseiCurve(selectedNetaId, jukuseiDay),
    [selectedNetaId, jukuseiDay]
  );

  const pairingResult = useMemo(
    () => evaluateChemicalPairing(courseProfile, beverageMode),
    [courseProfile, beverageMode]
  );

  const buyoutBreakdown = useMemo(
    () =>
      calculatePrivateBuyout({
        guestCount: buyoutGuests,
        menuTierId: buyoutMenuTierId,
        pairingTierId: buyoutPairingTierId,
        cellarQuantities,
      }),
    [buyoutGuests, buyoutMenuTierId, buyoutPairingTierId, cellarQuantities]
  );

  const umamiCurvePath = useMemo(
    () => buildCurvePath(jukuseiEval.points, (p) => p.inosinateUmami),
    [jukuseiEval.points]
  );
  const firmnessCurvePath = useMemo(
    () => buildCurvePath(jukuseiEval.points, (p) => p.textureFirmness),
    [jukuseiEval.points]
  );

  const handleSelectNeta = (id: SeasonalNetaId) => {
    setSelectedNetaId(id);
    const target = SEASONAL_NETA_CATALOG.find((item) => item.id === id);
    if (target) {
      setJukuseiDay(target.peakUmamiDay);
    }
  };

  const handleSyncNetaToSommelier = () => {
    setCourseProfile({ ...jukuseiEval.neta.defaultProfile });
  };

  const handleAdjustCellarQty = (bottleId: CellarBottleId, delta: number) => {
    setCellarQuantities((prev) => {
      const current = prev[bottleId] ?? 0;
      const next = Math.max(0, Math.min(6, current + delta));
      return { ...prev, [bottleId]: next };
    });
  };

  const secondaryCurrency: CurrencyCode = currency === 'VND' ? 'USD' : 'VND';
  const activeNeta = jukuseiEval.neta;
  const activePoint = jukuseiEval.activePoint;
  const activeCoord = getChartPoint(activePoint.day, activePoint.inosinateUmami);
  const peakBandStartX = getChartPoint(jukuseiEval.peakWindowStart, 100).x;
  const peakBandEndX = getChartPoint(jukuseiEval.peakWindowEnd, 100).x;

  const windowBadgeText =
    activePoint.windowStatus === 'PEAK_SHUN_WINDOW'
      ? t.provenanceLab.statusPeak
      : activePoint.windowStatus === 'EARLY_MATURATION'
        ? t.provenanceLab.statusEarly
        : t.provenanceLab.statusPastPeak;

  const windowBadgeColor =
    activePoint.windowStatus === 'PEAK_SHUN_WINDOW'
      ? 'var(--accent-moss)'
      : activePoint.windowStatus === 'EARLY_MATURATION'
        ? 'var(--accent-hinoki-deep)'
        : 'var(--accent-vermilion-ink)';

  const rec = pairingResult.recommended;

  // Curved flight route control points for Toyosu -> Saigon
  const harvestToToyosuPath = `M ${activeNeta.mapX} ${activeNeta.mapY} Q ${(activeNeta.mapX + COLD_CHAIN_TRANSIT_HUBS.toyosu.x) / 2 + 12} ${(activeNeta.mapY + COLD_CHAIN_TRANSIT_HUBS.toyosu.y) / 2 - 14} ${COLD_CHAIN_TRANSIT_HUBS.toyosu.x} ${COLD_CHAIN_TRANSIT_HUBS.toyosu.y}`;
  const toyosuToSgnPath = `M ${COLD_CHAIN_TRANSIT_HUBS.toyosu.x} ${COLD_CHAIN_TRANSIT_HUBS.toyosu.y} Q 465 305 ${COLD_CHAIN_TRANSIT_HUBS.tanSonNhat.x} ${COLD_CHAIN_TRANSIT_HUBS.tanSonNhat.y}`;
  const sgnToKuroPath = `M ${COLD_CHAIN_TRANSIT_HUBS.tanSonNhat.x} ${COLD_CHAIN_TRANSIT_HUBS.tanSonNhat.y} L ${COLD_CHAIN_TRANSIT_HUBS.kuroCounter.x} ${COLD_CHAIN_TRANSIT_HUBS.kuroCounter.y}`;

  return (
    <section
      id="provenance-lab"
      data-testid="provenance-sommelier-lab"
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
              旬
            </div>
            <div className="max-w-3xl space-y-2">
              <div
                className="font-mono-num text-[10px] font-semibold tracking-[0.22em] uppercase"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                {t.provenanceLab.eyebrow}
              </div>
              <h2
                className="font-serif-display text-3xl font-medium tracking-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.provenanceLab.title}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {t.provenanceLab.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="font-mono-num inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] font-semibold"
              style={{
                borderColor: 'var(--accent-moss)',
                backgroundColor: 'var(--accent-moss-soft)',
                color: 'var(--accent-moss)',
              }}
            >
              <ThermometerIcon className="h-3.5 w-3.5" />
              <span>{t.provenanceLab.coldChainVerifiedLabel}</span>
            </span>
          </div>
        </div>

        {/* MODULE I: Toyosu -> Saigon Cold-Chain Catch Provenance Map + Jukusei Wet-Aging Curve */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Architectural SVG Route Map + Neta Catalog */}
          <div className="gallery-frame p-4 sm:p-6 lg:col-span-7">
            <div
              className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2">
                <span style={{ color: 'var(--accent-hinoki)' }}>
                  <CompassMapIcon className="h-4 w-4" />
                </span>
                <div>
                  <h3
                    className="font-serif-display text-xl font-semibold sm:text-2xl"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {t.provenanceLab.mapTitle}
                  </h3>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {t.provenanceLab.mapSubtitle}
                  </p>
                </div>
              </div>
              <span
                className="font-mono-num border px-2 py-0.5 text-[10px] font-semibold"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--accent-hinoki-deep)',
                }}
              >
                {activeNeta.portCoordinates}
              </span>
            </div>

            {/* Architectural Cartography SVG */}
            <div
              className="w-full overflow-hidden border"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-canvas)',
              }}
            >
              <svg
                data-testid="cold-chain-map-svg"
                viewBox="0 0 840 410"
                className="block h-auto w-full select-none"
                role="img"
                aria-label={t.provenanceLab.mapTitle}
              >
                {/* Coordinate Hairline Grid */}
                {[80, 160, 240, 320].map((y) => (
                  <line
                    key={`lat-${y}`}
                    x1="18"
                    y1={y}
                    x2="822"
                    y2={y}
                    stroke="var(--border-hairline)"
                    strokeWidth="0.7"
                    strokeDasharray="3 5"
                  />
                ))}
                {[140, 280, 420, 560, 700].map((x) => (
                  <line
                    key={`lon-${x}`}
                    x1={x}
                    y1="18"
                    x2={x}
                    y2="392"
                    stroke="var(--border-hairline)"
                    strokeWidth="0.7"
                    strokeDasharray="3 5"
                  />
                ))}

                {/* Stylized Architectural Silhouettes: Hokkaido, Honshu, Shikoku, Kyushu & Southern Vietnam */}
                <g
                  fill="var(--accent-hinoki-soft)"
                  stroke="var(--border-strong)"
                  strokeWidth="1"
                >
                  {/* Hokkaido */}
                  <path d="M 688 44 L 748 52 L 774 84 L 732 104 L 680 96 L 672 68 Z" />
                  {/* Honshu */}
                  <path d="M 664 114 L 704 126 L 708 176 L 688 214 L 636 228 L 570 232 L 516 238 L 538 206 L 598 186 L 636 164 L 656 130 Z" />
                  {/* Shikoku */}
                  <path d="M 540 242 L 584 238 L 578 260 L 534 260 Z" />
                  {/* Kyushu */}
                  <path d="M 476 244 L 516 246 L 514 286 L 478 292 L 466 266 Z" />
                  {/* Southern Vietnam & Saigon Delta */}
                  <path d="M 52 292 L 154 276 L 274 304 L 284 342 L 222 378 L 116 388 L 62 360 Z" />
                </g>

                {/* Subtle Compass Rose (Top-Left) */}
                <g transform="translate(64 62)" opacity="0.75">
                  <circle cx="0" cy="0" r="22" fill="none" stroke="var(--border-strong)" strokeWidth="0.9" />
                  <path d="M 0 -18 L 4 0 L 0 18 L -4 0 Z" fill="var(--accent-hinoki)" opacity="0.55" />
                  <path d="M -18 0 L 0 -4 L 18 0 L 0 4 Z" fill="var(--border-strong)" opacity="0.45" />
                  <text
                    x="0"
                    y="-26"
                    textAnchor="middle"
                    fill="var(--accent-hinoki-deep)"
                    fontSize="9"
                    fontFamily="'JetBrains Mono', monospace"
                    fontWeight="600"
                  >
                    N
                  </text>
                </g>

                {/* Cold-Chain Air Freight Corridor Label */}
                <text
                  x="555"
                  y="366"
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="9.5"
                  fontFamily="'JetBrains Mono', monospace"
                  letterSpacing="1.4"
                >
                  ANA / JAL INSULATED AIR-CARGO · 0.4°C–1.8°C
                </text>

                {/* Active Cold-Chain Route Paths */}
                <path
                  d={harvestToToyosuPath}
                  fill="none"
                  stroke="var(--accent-hinoki)"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                />
                <path
                  data-testid="cold-chain-flight-arc"
                  d={toyosuToSgnPath}
                  fill="none"
                  stroke="var(--accent-vermilion)"
                  strokeWidth="2.6"
                  strokeDasharray="7 4"
                />
                <path
                  d={sgnToKuroPath}
                  fill="none"
                  stroke="var(--accent-moss)"
                  strokeWidth="2.6"
                />

                {/* Logistics Hubs */}
                {/* Toyosu Auction Tokyo */}
                <g>
                  <circle
                    cx={COLD_CHAIN_TRANSIT_HUBS.toyosu.x}
                    cy={COLD_CHAIN_TRANSIT_HUBS.toyosu.y}
                    r="8"
                    fill="var(--bg-card)"
                    stroke="var(--accent-vermilion)"
                    strokeWidth="2.2"
                  />
                  <circle
                    cx={COLD_CHAIN_TRANSIT_HUBS.toyosu.x}
                    cy={COLD_CHAIN_TRANSIT_HUBS.toyosu.y}
                    r="3.2"
                    fill="var(--accent-vermilion)"
                  />
                  <text
                    x={COLD_CHAIN_TRANSIT_HUBS.toyosu.x + 14}
                    y={COLD_CHAIN_TRANSIT_HUBS.toyosu.y + 3}
                    fill="var(--text-primary)"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    TOYOSU AUCTION
                  </text>
                  <text
                    x={COLD_CHAIN_TRANSIT_HUBS.toyosu.x + 14}
                    y={COLD_CHAIN_TRANSIT_HUBS.toyosu.y + 15}
                    fill="var(--text-muted)"
                    fontSize="9"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    TOKYO · 05:30 JST
                  </text>
                </g>

                {/* Tan Son Nhat Cold-Cargo */}
                <g>
                  <rect
                    x={COLD_CHAIN_TRANSIT_HUBS.tanSonNhat.x - 6}
                    y={COLD_CHAIN_TRANSIT_HUBS.tanSonNhat.y - 6}
                    width="12"
                    height="12"
                    fill="var(--bg-card)"
                    stroke="var(--accent-hinoki)"
                    strokeWidth="2"
                  />
                  <text
                    x={COLD_CHAIN_TRANSIT_HUBS.tanSonNhat.x + 12}
                    y={COLD_CHAIN_TRANSIT_HUBS.tanSonNhat.y + 3}
                    fill="var(--text-primary)"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    TAN SON NHAT CARGO
                  </text>
                  <text
                    x={COLD_CHAIN_TRANSIT_HUBS.tanSonNhat.x + 12}
                    y={COLD_CHAIN_TRANSIT_HUBS.tanSonNhat.y + 15}
                    fill="var(--text-muted)"
                    fontSize="8.5"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    SGN · CUSTOMS COLD LOCK
                  </text>
                </g>

                {/* Kuro Hinoki Counter Saigon */}
                <g>
                  <rect
                    x={COLD_CHAIN_TRANSIT_HUBS.kuroCounter.x - 8}
                    y={COLD_CHAIN_TRANSIT_HUBS.kuroCounter.y - 8}
                    width="16"
                    height="16"
                    fill="var(--accent-vermilion)"
                    stroke="var(--text-primary)"
                    strokeWidth="1.5"
                  />
                  <text
                    x={COLD_CHAIN_TRANSIT_HUBS.kuroCounter.x}
                    y={COLD_CHAIN_TRANSIT_HUBS.kuroCounter.y + 3.5}
                    textAnchor="middle"
                    fill="var(--text-on-vermilion)"
                    fontSize="9.5"
                    fontFamily="'Shippori Mincho', serif"
                    fontWeight="700"
                  >
                    黒
                  </text>
                  <text
                    x={COLD_CHAIN_TRANSIT_HUBS.kuroCounter.x}
                    y={COLD_CHAIN_TRANSIT_HUBS.kuroCounter.y - 16}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    KURO HINOKI COUNTER
                  </text>
                  <text
                    x={COLD_CHAIN_TRANSIT_HUBS.kuroCounter.x}
                    y={COLD_CHAIN_TRANSIT_HUBS.kuroCounter.y + 24}
                    textAnchor="middle"
                    fill="var(--accent-moss)"
                    fontSize="8.8"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    D1 SAIGON · {activeNeta.coreTempC.toFixed(1)}°C
                  </text>
                </g>

                {/* 6 Interactive Japanese Harvest Ports */}
                {SEASONAL_NETA_CATALOG.map((item) => {
                  const isSelected = item.id === selectedNetaId;
                  const isShizuoka = item.id === 'shizuoka_kinmedai';
                  const labelAlignRight = item.mapX < 620 || isShizuoka;
                  const labelX = isShizuoka
                    ? item.mapX - 10
                    : labelAlignRight
                      ? item.mapX - 13
                      : item.mapX + 13;
                  const labelY = isShizuoka ? item.mapY + 18 : item.mapY + 3.5;
                  const labelAnchor = labelAlignRight ? 'end' : 'start';
                  const shortPort =
                    item.id === 'oma_hon_maguro_otoro'
                      ? 'OMA STRAIT'
                      : item.id === 'hokkaido_bafun_uni'
                        ? 'RISHIRI'
                        : item.id === 'toyama_shiro_ebi'
                          ? 'TOYAMA BAY'
                          : item.id === 'awaji_nodoguro'
                            ? 'AWAJI ISLAND'
                            : item.id === 'kyushu_kuruma_ebi'
                              ? 'AMAKUSA'
                              : 'SHIZUOKA';

                  return (
                    <g
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      data-testid={`map-port-${item.id}`}
                      aria-label={`${item.nameEn} (${item.harvestRegionEn})`}
                      onClick={() => handleSelectNeta(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectNeta(item.id);
                        }
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <circle cx={item.mapX} cy={item.mapY} r="18" fill="transparent" />
                      {isSelected && (
                        <circle
                          cx={item.mapX}
                          cy={item.mapY}
                          r="13"
                          fill="var(--accent-vermilion-soft)"
                          stroke="var(--accent-vermilion)"
                          strokeWidth="1.2"
                        />
                      )}
                      <circle
                        cx={item.mapX}
                        cy={item.mapY}
                        r={isSelected ? 6.5 : 4.8}
                        fill={isSelected ? 'var(--accent-vermilion)' : 'var(--bg-card)'}
                        stroke={isSelected ? 'var(--text-primary)' : 'var(--accent-hinoki)'}
                        strokeWidth="1.8"
                      />
                      <text
                        x={labelX}
                        y={labelY}
                        textAnchor={labelAnchor}
                        fill={isSelected ? 'var(--accent-vermilion-ink)' : 'var(--text-secondary)'}
                        fontSize={isSelected ? '10' : '9'}
                        fontWeight={isSelected ? '700' : '500'}
                        fontFamily="'JetBrains Mono', monospace"
                      >
                        {shortPort}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Cold-Chain Telemetry Readout Strip */}
            <div
              className="mt-4 grid grid-cols-1 border sm:grid-cols-3"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              <div
                className="border-b p-3 sm:border-r sm:border-b-0"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div
                  className="font-mono-num text-[9.5px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t.provenanceLab.hoursSinceAuctionLabel}
                </div>
                <div
                  data-testid="neta-auction-hours"
                  className="font-mono-num mt-1 text-base font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {activeNeta.hoursSinceAuction}h · {lang === 'vi' ? activeNeta.harvestRegionVi : activeNeta.harvestRegionEn}
                </div>
              </div>
              <div
                className="border-b p-3 sm:border-r sm:border-b-0"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div
                  className="font-mono-num text-[9.5px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t.provenanceLab.coreTempLabel}
                </div>
                <div
                  data-testid="neta-core-temp"
                  className="font-mono-num mt-1 text-base font-bold"
                  style={{ color: 'var(--accent-moss)' }}
                >
                  {activeNeta.coreTempC.toFixed(1)}°C{' '}
                  <span className="text-[10px] font-semibold uppercase">
                    ({jukuseiEval.coldChainStatus === 'OPTIMAL_COLD_CHAIN' ? 'OPTIMAL' : 'CHECK'})
                  </span>
                </div>
              </div>
              <div className="p-3">
                <div
                  className="font-mono-num text-[9.5px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t.provenanceLab.vesselMethodLabel}
                </div>
                <div className="mt-1 text-xs leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {lang === 'vi' ? activeNeta.vesselMethodVi : activeNeta.vesselMethodEn}
                </div>
              </div>
            </div>

            {/* 6-Species Seasonal Neta Selector Cards */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {SEASONAL_NETA_CATALOG.map((item) => {
                const selected = item.id === selectedNetaId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`neta-card-${item.id}`}
                    onClick={() => handleSelectNeta(item.id)}
                    aria-pressed={selected}
                    className="cursor-pointer border p-3 text-left transition-colors"
                    style={
                      selected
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
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="font-jp-serif text-[11px]"
                        style={{ color: 'var(--accent-hinoki-deep)' }}
                      >
                        {item.nameJp}
                      </span>
                      <span
                        className="font-mono-num text-[10px] font-semibold"
                        style={{ color: 'var(--accent-moss)' }}
                      >
                        {item.coreTempC.toFixed(1)}°C
                      </span>
                    </div>
                    <div
                      className="font-serif-display mt-1 text-sm font-semibold leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {lang === 'vi' ? item.nameVi : item.nameEn}
                    </div>
                    <div
                      className="font-mono-num mt-1 text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {lang === 'vi' ? item.harvestRegionVi : item.harvestRegionEn} · {item.hoursSinceAuction}h
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Interactive Wet-Aging (Jukusei) Day 1-14 Slider & Umami Peak Curve */}
          <div className="washi-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
            <div className="space-y-4">
              <div
                className="border-b pb-3"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono-num text-[10px] font-semibold tracking-[0.16em] uppercase"
                    style={{ color: 'var(--accent-hinoki-deep)' }}
                  >
                    {t.provenanceLab.jukuseiTitle}
                  </span>
                  <span
                    className="font-mono-num text-[10px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    D{jukuseiEval.peakWindowStart}–D{jukuseiEval.peakWindowEnd}
                  </span>
                </div>
                <div
                  className="font-serif-display mt-1 text-2xl font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {lang === 'vi' ? activeNeta.nameVi : activeNeta.nameEn}
                </div>
              </div>

              {/* Day 1 -> Day 14 Slider */}
              <div
                className="border p-3.5"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor="jukusei-day-slider"
                    className="font-mono-num text-[11px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.provenanceLab.jukuseiDayLabel}:{' '}
                    <span
                      data-testid="jukusei-day-readout"
                      className="text-sm font-bold"
                      style={{ color: 'var(--accent-vermilion-ink)' }}
                    >
                      Day {jukuseiDay} / {JUKUSEI_MAX_DAY}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setJukuseiDay(jukuseiEval.peakUmamiDay)}
                    className="font-mono-num cursor-pointer border px-2 py-0.5 text-[10px] font-semibold uppercase"
                    style={{
                      borderColor: 'var(--accent-moss)',
                      color: 'var(--accent-moss)',
                    }}
                  >
                    Peak D{jukuseiEval.peakUmamiDay}
                  </button>
                </div>
                <input
                  id="jukusei-day-slider"
                  data-testid="jukusei-day-slider"
                  type="range"
                  min={JUKUSEI_MIN_DAY}
                  max={JUKUSEI_MAX_DAY}
                  step={1}
                  value={jukuseiDay}
                  onChange={(e) => setJukuseiDay(Number(e.target.value))}
                  className="kuro-slider"
                />
                <div
                  className="font-mono-num mt-1.5 flex justify-between text-[9.5px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span>Day 1</span>
                  <span>Day 7</span>
                  <span>Day 14</span>
                </div>
              </div>

              {/* Live Inosinate Umami vs Firmness Metrics */}
              <div className="grid grid-cols-2 gap-3">
                <div
                  className="border p-3"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div
                    className="font-mono-num text-[9.5px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.provenanceLab.jukuseiUmamiLabel}
                  </div>
                  <div
                    data-testid="jukusei-umami-value"
                    className="font-mono-num mt-1 text-2xl font-bold"
                    style={{ color: 'var(--accent-vermilion-ink)' }}
                  >
                    {activePoint.inosinateUmami}
                    <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                      /100
                    </span>
                  </div>
                </div>
                <div
                  className="border p-3"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div
                    className="font-mono-num text-[9.5px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.provenanceLab.jukuseiFirmnessLabel}
                  </div>
                  <div
                    data-testid="jukusei-firmness-value"
                    className="font-mono-num mt-1 text-2xl font-bold"
                    style={{ color: 'var(--accent-hinoki-deep)' }}
                  >
                    {activePoint.textureFirmness}
                    <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                      /100
                    </span>
                  </div>
                </div>
              </div>

              {/* Serving Window Status */}
              <div
                data-testid="jukusei-window-status"
                className="flex items-center justify-between gap-2 border px-3 py-2 text-xs font-semibold"
                style={{
                  borderColor: windowBadgeColor,
                  backgroundColor: 'var(--bg-canvas)',
                  color: windowBadgeColor,
                }}
              >
                <span>{windowBadgeText}</span>
                <span className="font-mono-num text-[10px]">
                  {t.provenanceLab.jukuseiPeakWindowLabel}: D{jukuseiEval.peakWindowStart}–D
                  {jukuseiEval.peakWindowEnd}
                </span>
              </div>

              {/* SVG Jukusei Umami vs Texture Firmness Curve */}
              <div
                className="overflow-hidden border"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <svg
                  data-testid="jukusei-curve-svg"
                  viewBox={`0 0 ${CHART_W} ${CHART_H}`}
                  className="block h-auto w-full select-none"
                  role="img"
                  aria-label={t.provenanceLab.jukuseiTitle}
                >
                  {/* Shaded Peak Serving Window */}
                  <rect
                    x={Math.max(CHART_PAD_L, peakBandStartX - 8)}
                    y={CHART_PAD_T}
                    width={Math.max(20, peakBandEndX - peakBandStartX + 16)}
                    height={CHART_H - CHART_PAD_T - CHART_PAD_B}
                    fill="var(--accent-moss-soft)"
                  />

                  {/* Horizontal Grid Lines */}
                  {[25, 50, 75, 100].map((lvl) => {
                    const y = getChartPoint(1, lvl).y;
                    return (
                      <g key={`jgrid-${lvl}`}>
                        <line
                          x1={CHART_PAD_L}
                          y1={y}
                          x2={CHART_W - CHART_PAD_R}
                          y2={y}
                          stroke="var(--border-hairline)"
                          strokeWidth="0.7"
                          strokeDasharray="3 4"
                        />
                        <text
                          x={CHART_PAD_L - 6}
                          y={y + 3}
                          textAnchor="end"
                          fill="var(--text-muted)"
                          fontSize="9"
                          fontFamily="'JetBrains Mono', monospace"
                        >
                          {lvl}
                        </text>
                      </g>
                    );
                  })}

                  {/* Active Day Vertical Cursor */}
                  <line
                    x1={activeCoord.x}
                    y1={CHART_PAD_T}
                    x2={activeCoord.x}
                    y2={CHART_H - CHART_PAD_B}
                    stroke="var(--accent-vermilion)"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />

                  {/* Curves */}
                  <path
                    d={firmnessCurvePath}
                    fill="none"
                    stroke="var(--accent-hinoki)"
                    strokeWidth="2"
                    strokeDasharray="5 3"
                  />
                  <path
                    d={umamiCurvePath}
                    fill="none"
                    stroke="var(--accent-vermilion)"
                    strokeWidth="2.6"
                  />

                  {/* Active Marker Dot */}
                  <circle
                    cx={activeCoord.x}
                    cy={activeCoord.y}
                    r="5.5"
                    fill="var(--accent-vermilion)"
                    stroke="var(--text-primary)"
                    strokeWidth="1.8"
                  />

                  {/* X-axis Day Ticks */}
                  {[1, 4, 7, 10, 14].map((d) => {
                    const x = getChartPoint(d, 0).x;
                    return (
                      <text
                        key={`day-tick-${d}`}
                        x={x}
                        y={CHART_H - 12}
                        textAnchor="middle"
                        fill={d === jukuseiDay ? 'var(--accent-vermilion-ink)' : 'var(--text-muted)'}
                        fontSize="9.5"
                        fontFamily="'JetBrains Mono', monospace"
                      >
                        D{d}
                      </text>
                    );
                  })}
                </svg>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {lang === 'vi' ? activeNeta.agingNoteVi : activeNeta.agingNoteEn}
              </p>
            </div>

            <button
              type="button"
              data-testid="sync-neta-profile-btn"
              onClick={handleSyncNetaToSommelier}
              className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 border px-4 py-2.5 text-[11px] font-semibold tracking-[0.12em] uppercase transition-opacity hover:opacity-90"
              style={{
                borderColor: 'var(--accent-sumi)',
                backgroundColor: 'var(--accent-sumi)',
                color: 'var(--text-on-sumi)',
              }}
            >
              <span>{t.provenanceLab.syncProfileBtn}</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* MODULE II: Master Sake & Tea Chemical Pairing Engine */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Controls: Mode Toggle + 4 Chemical Course Sliders */}
          <div className="washi-card p-5 sm:p-6 lg:col-span-5">
            <div
              className="mb-4 border-b pb-3"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2">
                <span style={{ color: 'var(--accent-vermilion-ink)' }}>
                  {beverageMode === 'artisanal_sake' ? (
                    <WineSakeIcon className="h-4 w-4" />
                  ) : (
                    <TeaLeafIcon className="h-4 w-4" />
                  )}
                </span>
                <h3
                  className="font-serif-display text-xl font-semibold sm:text-2xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.provenanceLab.sommelierTitle}
                </h3>
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {t.provenanceLab.sommelierSubtitle}
              </p>
            </div>

            {/* Beverage Mode Toggle */}
            <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                data-testid="beverage-mode-sake"
                aria-pressed={beverageMode === 'artisanal_sake'}
                onClick={() => setBeverageMode('artisanal_sake')}
                className="flex cursor-pointer items-center justify-center gap-1.5 border px-2.5 py-2.5 text-[10.5px] font-semibold tracking-[0.05em] uppercase transition-colors"
                style={
                  beverageMode === 'artisanal_sake'
                    ? {
                        borderColor: 'var(--accent-vermilion)',
                        backgroundColor: 'var(--accent-vermilion)',
                        color: 'var(--text-on-vermilion)',
                      }
                    : {
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-canvas)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <WineSakeIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{t.provenanceLab.modeSake}</span>
              </button>

              <button
                type="button"
                data-testid="beverage-mode-tea"
                aria-pressed={beverageMode === 'rare_japanese_tea'}
                onClick={() => setBeverageMode('rare_japanese_tea')}
                className="flex cursor-pointer items-center justify-center gap-1.5 border px-2.5 py-2.5 text-[10.5px] font-semibold tracking-[0.05em] uppercase transition-colors"
                style={
                  beverageMode === 'rare_japanese_tea'
                    ? {
                        borderColor: 'var(--accent-moss)',
                        backgroundColor: 'var(--accent-moss)',
                        color: 'var(--text-on-sumi)',
                      }
                    : {
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-canvas)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <TeaLeafIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{t.provenanceLab.modeTea}</span>
              </button>
            </div>

            {/* 4 Chemical Sliders */}
            <div className="space-y-4">
              {(
                [
                  { key: 'fatRichness', label: t.provenanceLab.axisFat, testId: 'slider-fat' },
                  { key: 'umamiIntensity', label: t.provenanceLab.axisUmami, testId: 'slider-umami' },
                  { key: 'brineDelicacy', label: t.provenanceLab.axisBrine, testId: 'slider-brine' },
                  { key: 'smokeChar', label: t.provenanceLab.axisSmoke, testId: 'slider-smoke' },
                ] as const
              ).map((axis) => (
                <div key={axis.key}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label
                      htmlFor={axis.testId}
                      className="font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {axis.label}
                    </label>
                    <span
                      className="font-mono-num text-xs font-bold"
                      style={{ color: 'var(--accent-hinoki-deep)' }}
                    >
                      {courseProfile[axis.key]} / 100
                    </span>
                  </div>
                  <input
                    id={axis.testId}
                    data-testid={axis.testId}
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={courseProfile[axis.key]}
                    onChange={(e) =>
                      setCourseProfile((prev) => ({
                        ...prev,
                        [axis.key]: Number(e.target.value),
                      }))
                    }
                    className="kuro-slider"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Right Output: Master Sommelier Recommendation + Ranked Alternatives */}
          <div className="gallery-frame flex flex-col justify-between p-5 sm:p-6 lg:col-span-7">
            <div className="space-y-5">
              <div
                className="flex flex-wrap items-start justify-between gap-4 border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="font-mono-num border px-2 py-0.5 text-[10px] font-semibold uppercase"
                      style={
                        rec.abvPercent === 0
                          ? {
                              borderColor: 'var(--accent-moss)',
                              backgroundColor: 'var(--accent-moss-soft)',
                              color: 'var(--accent-moss)',
                            }
                          : {
                              borderColor: 'var(--accent-vermilion)',
                              backgroundColor: 'var(--accent-vermilion-soft)',
                              color: 'var(--accent-vermilion-ink)',
                            }
                      }
                    >
                      {rec.abvPercent === 0 ? '0.0% ABV · ZERO-PROOF' : `${rec.abvPercent.toFixed(1)}% ABV`}
                    </span>
                    <span
                      className="font-mono-num text-[10px] uppercase"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {rec.bottle.breweryOrEstate} · {rec.bottle.region}
                    </span>
                  </div>
                  <h4
                    data-testid="sommelier-rec-name"
                    className="font-serif-display mt-2 text-2xl font-semibold sm:text-3xl"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {rec.bottle.name}
                  </h4>
                </div>

                {/* Compatibility Score Stamp */}
                <div
                  className="hanko-stamp flex flex-col items-center justify-center px-4 py-2 text-center"
                >
                  <span className="font-mono-num text-[9px] font-semibold tracking-[0.14em] uppercase">
                    {t.provenanceLab.compatibilityLabel}
                  </span>
                  <span
                    data-testid="sommelier-compat-score"
                    className="font-mono-num text-2xl font-bold leading-tight"
                  >
                    {rec.compatibilityScore}/100
                  </span>
                </div>
              </div>

              {/* 4 Precision Chemistry Telemetry Boxes */}
              <div
                className="grid grid-cols-2 border sm:grid-cols-4"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <div
                  className="border-r border-b p-3.5 sm:border-b-0"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div
                    className="font-mono-num text-[9.5px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.provenanceLab.servingTempLabel}
                  </div>
                  <div
                    data-testid="sommelier-serving-temp"
                    className="font-mono-num mt-1 text-base font-bold"
                    style={{ color: 'var(--accent-vermilion-ink)' }}
                  >
                    {rec.servingTempC}°C
                  </div>
                  <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {rec.tempGrade.romaji} ({rec.tempGrade.kanji})
                  </div>
                </div>

                <div
                  className="border-b p-3.5 sm:border-r sm:border-b-0"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div
                    className="font-mono-num text-[9.5px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.provenanceLab.smvLabel}
                  </div>
                  <div
                    data-testid="sommelier-smv"
                    className="font-mono-num mt-1 text-base font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {rec.nihonshuDo >= 0 ? `+${rec.nihonshuDo.toFixed(1)}` : rec.nihonshuDo.toFixed(1)}
                  </div>
                  <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {rec.nihonshuDo >= 3 ? 'Karakuchi (Dry)' : rec.nihonshuDo < 0 ? 'Amakuchi' : 'Balanced'}
                  </div>
                </div>

                <div
                  className="border-r p-3.5"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div
                    className="font-mono-num text-[9.5px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.provenanceLab.acidityLabel}
                  </div>
                  <div
                    className="font-mono-num mt-1 text-base font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {rec.acidity.toFixed(1)}
                  </div>
                  <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Titratable Index
                  </div>
                </div>

                <div className="p-3.5">
                  <div
                    className="font-mono-num text-[9.5px] font-semibold tracking-[0.12em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {rec.seimaibuaiPercent !== null
                      ? t.provenanceLab.seimaibuaiLabel
                      : t.provenanceLab.teaCraftLabel}
                  </div>
                  <div
                    className="font-mono-num mt-1 text-base font-bold"
                    style={{ color: 'var(--accent-hinoki-deep)' }}
                  >
                    {rec.seimaibuaiPercent !== null ? `${rec.seimaibuaiPercent}%` : '0.0% ABV'}
                  </div>
                  <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {rec.seimaibuaiPercent !== null
                      ? 'Rice Polish Ratio'
                      : rec.bottle.teaCraftMetric ?? 'Single-Estate'}
                  </div>
                </div>
              </div>

              {/* Sommelier Rationale */}
              <div
                className="border p-4"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <div
                  className="font-mono-num text-[10px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--accent-hinoki-deep)' }}
                >
                  {t.provenanceLab.rationaleLabel}
                </div>
                <p
                  data-testid="sommelier-rationale"
                  className="mt-1.5 text-xs leading-relaxed sm:text-sm"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {lang === 'vi' ? rec.rationaleVi : rec.rationaleEn}
                </p>
              </div>
            </div>

            {/* Runner-up Ranked Alternatives */}
            <div className="mt-5">
              <div
                className="font-mono-num mb-2 text-[10px] font-semibold tracking-[0.14em] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.provenanceLab.alternativesTitle}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {pairingResult.rankedMatches.slice(1, 4).map((alt) => (
                  <div
                    key={alt.bottle.id}
                    className="border p-3"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      backgroundColor: 'var(--bg-elevated)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono-num text-[10px] font-bold"
                        style={{ color: 'var(--accent-hinoki-deep)' }}
                      >
                        {alt.compatibilityScore}/100
                      </span>
                      <span
                        className="font-mono-num text-[10px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {alt.servingTempC}°C · {alt.tempGrade.romaji}
                      </span>
                    </div>
                    <div
                      className="mt-1 text-xs font-semibold leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {alt.bottle.name}
                    </div>
                    <div
                      className="font-mono-num mt-0.5 text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {alt.bottle.region} · SMV {alt.nihonshuDo >= 0 ? `+${alt.nihonshuDo.toFixed(1)}` : alt.nihonshuDo.toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* MODULE III: Private Hinoki Counter Buyout & Cellar Allocation Calculator */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="washi-card p-5 sm:p-6 lg:col-span-7">
            <div
              className="mb-5 border-b pb-3"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2">
                <span style={{ color: 'var(--accent-hinoki)' }}>
                  <CounterBuyoutIcon className="h-4 w-4" />
                </span>
                <h3
                  className="font-serif-display text-xl font-semibold sm:text-2xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.provenanceLab.buyoutTitle}
                </h3>
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {t.provenanceLab.buyoutSubtitle}
              </p>
            </div>

            {/* Guest Count 6-12 Seats */}
            <div
              className="mb-5 border p-4"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-canvas)',
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="buyout-guests-slider"
                  className="font-mono-num text-[11px] font-semibold tracking-[0.12em] uppercase"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t.provenanceLab.buyoutGuestsLabel}
                </label>
                <span
                  data-testid="buyout-guests-readout"
                  className="font-mono-num text-base font-bold"
                  style={{ color: 'var(--accent-vermilion-ink)' }}
                >
                  {buyoutGuests} {t.provenanceLab.buyoutSeatsUnit}
                </span>
              </div>
              <input
                id="buyout-guests-slider"
                data-testid="buyout-guests-slider"
                type="range"
                min={BUYOUT_MIN_GUESTS}
                max={BUYOUT_MAX_GUESTS}
                step={1}
                value={buyoutGuests}
                onChange={(e) => setBuyoutGuests(Number(e.target.value))}
                className="kuro-slider"
              />
              <div
                className="font-mono-num mt-1.5 flex justify-between text-[10px]"
                style={{ color: 'var(--text-muted)' }}
              >
                <span>6 Seats (Min)</span>
                <span>9 Seats</span>
                <span>12 Seats (Full Counter)</span>
              </div>
            </div>

            {/* Menu Tier Selector */}
            <div className="mb-5">
              <div
                className="font-mono-num mb-2 text-[10px] font-semibold tracking-[0.14em] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.provenanceLab.buyoutMenuLabel}
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {BUYOUT_MENU_TIERS.map((tier) => {
                  const active = tier.id === buyoutMenuTierId;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      data-testid={`buyout-menu-${tier.id}`}
                      aria-pressed={active}
                      onClick={() => setBuyoutMenuTierId(tier.id)}
                      className="cursor-pointer border p-3 text-left transition-colors"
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
                      <div className="flex items-center justify-between">
                        <span
                          className="font-jp-serif text-sm font-semibold"
                          style={{ color: 'var(--accent-vermilion-ink)' }}
                        >
                          {tier.kanji}
                        </span>
                        <span
                          className="font-mono-num text-[10px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {tier.courseCount} courses
                        </span>
                      </div>
                      <div
                        className="font-serif-display mt-1 text-base font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {lang === 'vi' ? tier.nameVi : tier.nameEn}
                      </div>
                      <div
                        className="font-mono-num mt-1 text-xs font-bold"
                        style={{ color: 'var(--accent-hinoki-deep)' }}
                      >
                        {formatMoney(tier.pricePerGuestVnd, currency)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pairing Tier Selector */}
            <div className="mb-5">
              <div
                className="font-mono-num mb-2 text-[10px] font-semibold tracking-[0.14em] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.provenanceLab.buyoutPairingLabel}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {BUYOUT_PAIRING_TIERS.map((tier) => {
                  const active = tier.id === buyoutPairingTierId;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      data-testid={`buyout-pairing-${tier.id}`}
                      aria-pressed={active}
                      onClick={() => setBuyoutPairingTierId(tier.id)}
                      className="flex cursor-pointer items-center justify-between gap-2 border px-3 py-2.5 text-left transition-colors"
                      style={
                        active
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
                      <div className="flex items-start gap-2 min-w-0">
                        {active && (
                          <span className="mt-0.5" style={{ color: 'var(--accent-vermilion-ink)' }}>
                            <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                          </span>
                        )}
                        <span
                          className="text-xs leading-snug font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {lang === 'vi' ? tier.nameVi : tier.nameEn}
                        </span>
                      </div>
                      <span
                        className="font-mono-num shrink-0 text-[11px] font-semibold"
                        style={{ color: 'var(--accent-hinoki-deep)' }}
                      >
                        {tier.pricePerGuestVnd === 0
                          ? '0 ₫'
                          : formatMoney(tier.pricePerGuestVnd, currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Rare Cellar Bottle Allocation */}
            <div>
              <div
                className="font-mono-num mb-2 text-[10px] font-semibold tracking-[0.14em] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.provenanceLab.buyoutCellarLabel}
              </div>
              <div className="space-y-2">
                {RARE_CELLAR_BOTTLES.map((bottle) => {
                  const qty = cellarQuantities[bottle.id] ?? 0;
                  return (
                    <div
                      key={bottle.id}
                      className="flex flex-wrap items-center justify-between gap-3 border px-3.5 py-2.5"
                      style={{
                        borderColor: qty > 0 ? 'var(--accent-hinoki)' : 'var(--border-hairline)',
                        backgroundColor: qty > 0 ? 'var(--accent-hinoki-soft)' : 'var(--bg-canvas)',
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {bottle.name}
                        </div>
                        <div className="font-mono-num text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {bottle.origin} · {bottle.vintageOrLot} · {formatMoney(bottle.priceVnd, currency)}
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          data-testid={`cellar-dec-${bottle.id}`}
                          aria-label={`Remove ${bottle.name}`}
                          onClick={() => handleAdjustCellarQty(bottle.id, -1)}
                          className="font-mono-num flex h-7 w-7 cursor-pointer items-center justify-center border text-xs font-bold"
                          style={{
                            borderColor: 'var(--border-strong)',
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          -
                        </button>
                        <span
                          data-testid={`cellar-qty-${bottle.id}`}
                          className="font-mono-num w-5 text-center text-xs font-bold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          data-testid={`cellar-inc-${bottle.id}`}
                          aria-label={`Add ${bottle.name}`}
                          onClick={() => handleAdjustCellarQty(bottle.id, 1)}
                          className="font-mono-num flex h-7 w-7 cursor-pointer items-center justify-center border text-xs font-bold"
                          style={{
                            borderColor: 'var(--border-strong)',
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Private Buyout Settlement Ledger */}
          <div className="gallery-frame flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
            <div className="space-y-4">
              <div
                className="flex items-center justify-between border-b pb-3"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <span
                  className="font-mono-num text-[10px] font-semibold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--accent-hinoki-deep)' }}
                >
                  EXCLUSIVE BUYOUT FOLIO
                </span>
                <span
                  className="font-mono-num text-[11px] font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {buyoutBreakdown.guestCount} {t.provenanceLab.buyoutSeatsUnit}
                </span>
              </div>

              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt style={{ color: 'var(--text-secondary)' }}>{t.provenanceLab.buyoutMenuSubtotal}</dt>
                  <dd className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(buyoutBreakdown.menuSubtotalVnd, currency)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt style={{ color: 'var(--text-secondary)' }}>{t.provenanceLab.buyoutPairingSubtotal}</dt>
                  <dd className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(buyoutBreakdown.pairingSubtotalVnd, currency)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt style={{ color: 'var(--text-secondary)' }}>{t.provenanceLab.buyoutCellarSubtotal}</dt>
                  <dd className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(buyoutBreakdown.cellarSubtotalVnd, currency)}
                  </dd>
                </div>

                <div
                  className="my-2 border-t pt-2.5"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <dt style={{ color: 'var(--text-secondary)' }}>{t.provenanceLab.buyoutServiceCharge}</dt>
                    <dd className="font-mono-num font-medium" style={{ color: 'var(--text-primary)' }}>
                      {formatMoney(buyoutBreakdown.serviceChargeVnd, currency)}
                    </dd>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <dt style={{ color: 'var(--text-secondary)' }}>{t.provenanceLab.buyoutVat}</dt>
                    <dd className="font-mono-num font-medium" style={{ color: 'var(--text-primary)' }}>
                      {formatMoney(buyoutBreakdown.vatVnd, currency)}
                    </dd>
                  </div>
                </div>
              </dl>

              <div
                className="border-t pt-4"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className="font-mono-num text-[10px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.provenanceLab.buyoutGrandTotal}
                  </span>
                  <div className="text-right">
                    <div
                      data-testid="buyout-grand-total"
                      className="font-mono-num text-xl font-bold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {formatMoney(buyoutBreakdown.grandTotalVnd, currency)}
                    </div>
                    <div className="font-mono-num text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {formatMoney(buyoutBreakdown.grandTotalVnd, secondaryCurrency)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Highlighted 30% Instant Private Deposit */}
              <div
                className="border p-4"
                style={{
                  borderColor: 'var(--accent-vermilion)',
                  backgroundColor: 'var(--accent-vermilion-soft)',
                }}
              >
                <div
                  className="font-mono-num text-[10px] font-semibold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--accent-vermilion-ink)' }}
                >
                  {t.provenanceLab.buyoutDeposit30}
                </div>
                <div
                  data-testid="buyout-deposit-30"
                  className="font-mono-num mt-1.5 text-2xl font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {formatMoney(buyoutBreakdown.deposit30PercentVnd, currency)}
                </div>
                <div className="font-mono-num mt-0.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {formatMoney(buyoutBreakdown.deposit30PercentVnd, secondaryCurrency)} ·{' '}
                  {t.provenanceLab.buyoutBalance70}: {formatMoney(buyoutBreakdown.balanceDueVnd, currency)}
                </div>
              </div>
            </div>

            <div
              className="mt-5 flex items-center justify-between border-t pt-4 text-xs"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <span style={{ color: 'var(--text-muted)' }}>{t.provenanceLab.buyoutPerGuest}</span>
              <span
                className="font-mono-num font-bold"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                {formatMoney(buyoutBreakdown.perGuestEffectiveVnd, currency)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProvenanceSommelierLab;
