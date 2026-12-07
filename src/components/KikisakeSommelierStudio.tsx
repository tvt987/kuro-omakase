import React, { memo, startTransition, useDeferredValue, useMemo, useState } from 'react';
import {
  COURSE_18_TELEMETRY,
  evaluateCourseSommelierRadar,
} from '../engines/omakaseWorkbenchEngine';
import {
  PAIRING_FLIGHT_TIERS,
  type PairingFlightTierId,
} from '../engines/pairingAllergenEngine';
import {
  SEASONAL_NETA_CATALOG,
  evaluateJukuseiCurve,
  type BeveragePairingMode,
  type CourseChemicalProfile,
  type SeasonalNetaId,
} from '../engines/provenanceSommelierEngine';
import { formatMoney, type CurrencyCode } from '../engines/pricing';
import type { Lang } from '../i18n/translations';
import { TeaLeafIcon, ThermometerIcon, WineSakeIcon } from './Icons';

export interface KikisakeSommelierStudioProps {
  readonly lang: Lang;
  readonly currency: CurrencyCode;
  readonly activeCourseOrder: number;
  readonly onSelectCourseOrder: (order: number) => void;
  readonly beverageMode: BeveragePairingMode;
  readonly onChangeBeverageMode: (mode: BeveragePairingMode) => void;
  readonly pairingTierId: PairingFlightTierId;
  readonly onSelectPairingTier: (tier: PairingFlightTierId) => void;
  readonly agingDay: number;
  readonly onChangeAgingDay: (day: number) => void;
  readonly onSyncSakeTempTo3D: (tempC: number) => void;
}

function buildRadarPolygon(
  values: readonly [number, number, number, number],
  cx: number,
  cy: number,
  maxR: number
): string {
  // 4 cardinal axes: Top (Umami), Right (Fat/Lipid), Bottom (Brine/Acid), Left (Smoke/Aroma)
  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
  return values
    .map((val, idx) => {
      const r = (Math.max(5, Math.min(100, val)) / 100) * maxR;
      const a = angles[idx] ?? 0;
      return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
    })
    .join(' ');
}

export const KikisakeSommelierStudio: React.FC<KikisakeSommelierStudioProps> = memo(({
  lang,
  currency,
  activeCourseOrder,
  onSelectCourseOrder,
  beverageMode,
  onChangeBeverageMode,
  pairingTierId,
  onSelectPairingTier,
  agingDay,
  onChangeAgingDay,
  onSyncSakeTempTo3D,
}) => {
  const isVi = lang === 'vi';
  const [customOverrides, setCustomOverrides] = useState<Partial<CourseChemicalProfile>>({});
  const deferredOverrides = useDeferredValue(customOverrides);
  const deferredAgingDay = useDeferredValue(agingDay);
  const [selectedNetaId, setSelectedNetaId] = useState<SeasonalNetaId>('oma_hon_maguro_otoro');

  const radar = useMemo(
    () => evaluateCourseSommelierRadar(activeCourseOrder, beverageMode, deferredOverrides),
    [activeCourseOrder, beverageMode, deferredOverrides]
  );

  const jukusei = useMemo(
    () => evaluateJukuseiCurve(selectedNetaId, deferredAgingDay),
    [selectedNetaId, deferredAgingDay]
  );

  const activeProfile: CourseChemicalProfile = {
    fatRichness: customOverrides.fatRichness ?? radar.course.chemicalProfile.fatRichness,
    umamiIntensity: customOverrides.umamiIntensity ?? radar.course.chemicalProfile.umamiIntensity,
    brineDelicacy: customOverrides.brineDelicacy ?? radar.course.chemicalProfile.brineDelicacy,
    smokeChar: customOverrides.smokeChar ?? radar.course.chemicalProfile.smokeChar,
  };

  const cx = 140;
  const cy = 140;
  const maxR = 96;

  return (
    <section
      id="sommelier-studio"
      className="no-print tatami-rule py-14 sm:py-18"
      style={{ backgroundColor: 'var(--bg-elevated)' }}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Chapter Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="flex items-start gap-4">
            <div
              aria-hidden="true"
              className="hanko-stamp font-jp-serif mt-1 hidden h-10 w-10 shrink-0 items-center justify-center text-base font-semibold sm:flex"
            >
              酒
            </div>
            <div className="max-w-3xl space-y-1.5">
              <div
                className="font-mono-num text-[10px] font-semibold tracking-[0.2em] uppercase"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                {isVi
                  ? 'MODULE 04 · MASTER KIKISAKE-SHI SAKE, BURGUNDY & TRÀ ĐẠO'
                  : 'MODULE 04 · MASTER KIKISAKE-SHI SAKE & BURGUNDY PAIRING STUDIO'}
              </div>
              <h2
                className="font-serif-display text-3xl font-medium tracking-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {isVi
                  ? 'Radar Vị Giác Sake (Seimaibuai · SMV · 5°C–50°C) & Chuỗi Lạnh Toyosu'
                  : 'Sake Taste Radar (Seimaibuai % · SMV · 5°C–50°C) & Jukusei Provenance'}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {isVi
                  ? 'Đối chiếu trực tiếp cấu trúc hóa học từng món ăn với tỷ lệ mài gạo Seimaibuai %, độ khô Nihonshu-do (SMV) và dải nhiệt phục vụ từ 5°C Yukibie tới 50°C Atsukan.'
                  : 'Match each course against Sake rice polishing ratio (Seimaibuai %), SMV dryness, acidity, and exact serving temperature (5°C Yukibie to 50°C Atsukan), synced directly to the 3D Tokkuri carafe.'}
              </p>
            </div>
          </div>

          {/* Sake vs Zero-Proof Tea Mode Switcher */}
          <div
            role="group"
            aria-label="Beverage pairing engine mode"
            className="inline-flex shrink-0 border p-1"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-card)' }}
          >
            <button
              type="button"
              data-testid="sommelier-mode-sake"
              onClick={() => {
                onChangeBeverageMode('artisanal_sake');
                onSyncSakeTempTo3D(radar.radarAxes.servingTempC);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[10.5px] font-semibold tracking-[0.08em] uppercase"
              style={
                beverageMode === 'artisanal_sake'
                  ? { backgroundColor: 'var(--accent-sumi)', color: 'var(--text-on-sumi)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <WineSakeIcon className="h-3.5 w-3.5" />
              <span>{isVi ? 'Sake & Burgundy' : 'Sake & Burgundy'}</span>
            </button>
            <button
              type="button"
              data-testid="sommelier-mode-tea"
              onClick={() => {
                onChangeBeverageMode('rare_japanese_tea');
                onSyncSakeTempTo3D(8);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[10.5px] font-semibold tracking-[0.08em] uppercase"
              style={
                beverageMode === 'rare_japanese_tea'
                  ? { backgroundColor: 'var(--accent-moss)', color: '#0D0C0B' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <TeaLeafIcon className="h-3.5 w-3.5" />
              <span>{isVi ? 'Trà Nhật 0.0%' : 'Kyoto Tea 0.0%'}</span>
            </button>
          </div>
        </div>

        {/* 12-Col Kikisake-shi Workbench */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 5 Cols: Interactive 4-Axis SVG Taste Radar + Course Chemistry Sliders */}
          <div className="gallery-frame p-5 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono-num text-[10px] font-semibold tracking-[0.14em] text-[var(--accent-hinoki-deep)] uppercase">
                {isVi ? 'RADAR TƯƠNG THÍCH MÓN ↔ RƯỢU' : 'COURSE ↔ BOTTLE TASTE RADAR'}
              </span>
              <select
                aria-label={isVi ? 'Chọn món để ghép rượu' : 'Select course to pair'}
                value={activeCourseOrder}
                onChange={(e) => {
                  setCustomOverrides({});
                  onSelectCourseOrder(Number(e.target.value));
                }}
                className="font-mono-num border px-2 py-1 text-[11px]"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-canvas)',
                  color: 'var(--text-primary)',
                }}
              >
                {COURSE_18_TELEMETRY.map((c) => (
                  <option key={c.order} value={c.order}>
                    C{String(c.order).padStart(2, '0')} · {c.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Crisp SVG Taste Radar */}
            <div className="flex justify-center">
              <svg
                viewBox="0 0 280 280"
                className="h-auto w-full max-w-[270px]"
                role="img"
                aria-label="4-axis Kikisake-shi taste compatibility radar"
              >
                {[0.25, 0.5, 0.75, 1.0].map((ring) => (
                  <polygon
                    key={ring}
                    points={buildRadarPolygon([ring * 100, ring * 100, ring * 100, ring * 100], cx, cy, maxR)}
                    fill="none"
                    stroke="var(--border-hairline)"
                    strokeWidth="1"
                  />
                ))}
                <line x1={cx} y1={cy - maxR} x2={cx} y2={cy + maxR} stroke="var(--border-hairline)" />
                <line x1={cx - maxR} y1={cy} x2={cx + maxR} y2={cy} stroke="var(--border-hairline)" />

                {/* Course Profile Polygon */}
                <polygon
                  points={buildRadarPolygon(radar.radarAxes.courseVector, cx, cy, maxR)}
                  fill="rgba(212, 180, 131, 0.24)"
                  stroke="#D4B483"
                  strokeWidth="2.2"
                />
                {/* Matched Bottle Polygon */}
                <polygon
                  points={buildRadarPolygon(radar.radarAxes.bottleVector, cx, cy, maxR)}
                  fill="rgba(184, 59, 42, 0.24)"
                  stroke="#E25A48"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                />

                <text x={cx} y={24} textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="600">
                  UMAMI ({activeProfile.umamiIntensity})
                </text>
                <text x={268} y={cy + 3} textAnchor="end" fill="var(--text-primary)" fontSize="10" fontWeight="600">
                  FAT ({activeProfile.fatRichness})
                </text>
                <text x={cx} y={266} textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="600">
                  BRINE ({activeProfile.brineDelicacy})
                </text>
                <text x={12} y={cy + 3} textAnchor="start" fill="var(--text-primary)" fontSize="10" fontWeight="600">
                  SMOKE ({activeProfile.smokeChar})
                </text>
              </svg>
            </div>

            <div className="mb-3 flex justify-center gap-4 font-mono-num text-[10px]">
              <span className="inline-flex items-center gap-1.5 text-[var(--accent-hinoki-deep)]">
                <span className="h-2.5 w-2.5 bg-[#D4B483]" />
                {isVi ? 'Món Đang Chọn' : 'Active Course'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--accent-vermilion-ink)]">
                <span className="h-2.5 w-2.5 bg-[#E25A48]" />
                {isVi ? 'Chai Phối Đề Xuất' : 'Matched Pour'}
              </span>
            </div>

            {/* 4 Live Course Chemistry Sliders */}
            <div className="space-y-2.5 border-t pt-3" style={{ borderColor: 'var(--border-hairline)' }}>
              {(
                [
                  { key: 'umamiIntensity', label: isVi ? 'Cường Độ Umami' : 'Umami Intensity', val: activeProfile.umamiIntensity },
                  { key: 'fatRichness', label: isVi ? 'Độ Béo Vân Mỡ' : 'Lipid / Fat Richness', val: activeProfile.fatRichness },
                  { key: 'brineDelicacy', label: isVi ? 'Độ Thanh / Vị Biển' : 'Brine & Delicacy', val: activeProfile.brineDelicacy },
                  { key: 'smokeChar', label: isVi ? 'Khói Than Binchōtan' : 'Binchōtan Smoke', val: activeProfile.smokeChar },
                ] as const
              ).map((slider) => (
                <div key={slider.key}>
                  <div className="mb-1 flex justify-between font-mono-num text-[10px]">
                    <span style={{ color: 'var(--text-secondary)' }}>{slider.label}</span>
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {slider.val}/100
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={2}
                    value={slider.val}
                    aria-label={slider.label}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      setCustomOverrides((prev) => ({ ...prev, [slider.key]: nextVal }));
                      startTransition(() => {
                        onSyncSakeTempTo3D(radar.radarAxes.servingTempC);
                      });
                    }}
                    className="kuro-slider"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Right 7 Cols: Top Kikisake-shi Match (Seimaibuai / SMV / Temp) + Jukusei Provenance + Flight Selector */}
          <div className="space-y-5 lg:col-span-7">
            {/* Recommended Bottle Telemetry Card */}
            <div className="washi-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-mono-num text-[10px] font-semibold tracking-[0.16em] text-[var(--accent-vermilion-ink)] uppercase">
                    {isVi ? 'ĐỀ XUẤT ĐỈNH CAO TỪ KIKISAKE-SHI' : 'TOP KIKISAKE-SHI MATCH'}
                  </div>
                  <h3 className="font-serif-display mt-1 text-2xl font-semibold text-[var(--text-primary)]">
                    {radar.topMatch.bottle.name}
                  </h3>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {radar.topMatch.bottle.breweryOrEstate} · {radar.topMatch.bottle.region}
                  </div>
                </div>

                <div className="border px-3 py-2 text-right" style={{ borderColor: 'var(--accent-moss)', backgroundColor: 'var(--accent-moss-soft)' }}>
                  <div className="font-mono-num text-[9px] font-semibold text-[var(--accent-moss)] uppercase">
                    {isVi ? 'Độ Tương Thích' : 'Harmony Match'}
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-[var(--text-primary)]">
                    {radar.topMatch.compatibilityScore}%
                  </div>
                </div>
              </div>

              {/* 4 Sake Technical Gauges: Seimaibuai %, SMV, Acidity, Serving Temperature (5°C–50°C) */}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="washi-surface p-3">
                  <div className="font-mono-num text-[9px] text-[var(--text-muted)] uppercase">
                    {radar.topMatch.seimaibuaiPercent !== null
                      ? 'Seimaibuai (Polish)'
                      : isVi
                        ? 'Phẩm Trà'
                        : 'Tea Craft'}
                  </div>
                  <div className="font-mono-num mt-1 text-lg font-bold text-[var(--accent-hinoki-deep)]">
                    {radar.topMatch.seimaibuaiPercent !== null
                      ? `${radar.topMatch.seimaibuaiPercent}%`
                      : '0.0% ABV'}
                  </div>
                </div>

                <div className="washi-surface p-3">
                  <div className="font-mono-num text-[9px] text-[var(--text-muted)] uppercase">
                    Nihonshu-do (SMV)
                  </div>
                  <div className="font-mono-num mt-1 text-lg font-bold text-[var(--text-primary)]">
                    {radar.topMatch.nihonshuDo >= 0 ? `+${radar.topMatch.nihonshuDo.toFixed(1)}` : radar.topMatch.nihonshuDo.toFixed(1)}
                  </div>
                </div>

                <div className="washi-surface p-3">
                  <div className="font-mono-num text-[9px] text-[var(--text-muted)] uppercase">
                    {isVi ? 'Độ Chua / ABV' : 'Acidity / ABV'}
                  </div>
                  <div className="font-mono-num mt-1 text-lg font-bold text-[var(--text-primary)]">
                    {radar.topMatch.acidity.toFixed(1)} · {radar.topMatch.abvPercent}%
                  </div>
                </div>

                <div className="washi-surface p-3">
                  <div className="flex items-center gap-1 font-mono-num text-[9px] text-[var(--accent-vermilion-ink)] uppercase">
                    <ThermometerIcon className="h-3 w-3" />
                    <span>{isVi ? 'Nhiệt Độ Rót' : 'Serve Temp'}</span>
                  </div>
                  <div className="font-mono-num mt-1 text-lg font-bold text-[var(--accent-vermilion-ink)]">
                    {radar.topMatch.servingTempC}°C{' '}
                    <span className="font-jp-serif text-xs">{radar.topMatch.tempGrade.kanji}</span>
                  </div>
                  <div className="font-mono-num text-[9.5px] text-[var(--text-muted)]">
                    {radar.topMatch.tempGrade.romaji}
                  </div>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {isVi ? radar.topMatch.rationaleVi : radar.topMatch.rationaleEn}
              </p>

              {/* Sync Temperature to 3D Tokkuri Carafe */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: 'var(--border-hairline)' }}>
                <div className="flex flex-wrap gap-1.5">
                  {radar.runnerUps.map((alt) => (
                    <span
                      key={alt.bottle.id}
                      className="font-mono-num border px-2 py-0.5 text-[10px]"
                      style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
                    >
                      {alt.bottle.name.split(' ').slice(0, 3).join(' ')} · {alt.compatibilityScore}% ({alt.servingTempC}°C)
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onSyncSakeTempTo3D(radar.topMatch.servingTempC)}
                  className="font-mono-num cursor-pointer border px-2.5 py-1 text-[10px] font-semibold uppercase"
                  style={{
                    borderColor: 'var(--accent-hinoki)',
                    color: 'var(--accent-hinoki-deep)',
                  }}
                >
                  {isVi
                    ? `Đồng Bộ Bình Tokkuri (${radar.topMatch.servingTempC}°C)`
                    : `Sync 3D Tokkuri (${radar.topMatch.servingTempC}°C)`}
                </button>
              </div>
            </div>

            {/* 3 Pairing Flight Tiers Selector (Synced to Checkout & Comparator) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PAIRING_FLIGHT_TIERS.map((tier) => {
                const active = tier.id === pairingTierId;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    data-testid={`pairing-tier-${tier.id}`}
                    onClick={() => onSelectPairingTier(tier.id)}
                    aria-pressed={active}
                    className="washi-card flex cursor-pointer flex-col justify-between p-3.5 text-left"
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
                      <div className="flex items-center justify-between">
                        <span className="font-jp-serif text-sm font-semibold text-[var(--accent-hinoki-deep)]">
                          {tier.kanji}
                        </span>
                        <span className="font-mono-num text-[9.5px] text-[var(--text-muted)]">
                          {tier.pours.length} {isVi ? 'Ly' : 'Pours'}
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs font-semibold text-[var(--text-primary)]">
                        {isVi ? tier.nameVi : tier.nameEn}
                      </div>
                    </div>
                    <div className="font-mono-num mt-2.5 flex items-center justify-between border-t pt-2 text-xs font-bold" style={{ borderColor: 'var(--border-hairline)' }}>
                      <span className="text-[var(--text-primary)]">
                        {formatMoney(tier.pricePerGuestVnd, currency)}
                      </span>
                      <span className="text-[9.5px] text-[var(--accent-hinoki-deep)] uppercase">
                        {tier.containsAlcohol ? 'Sake/Cru' : '0.0%'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Toyosu Cold-Chain & Jukusei Wet-Aging Provenance Telemetry Strip */}
            <div className="washi-card p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-num text-[10px] font-semibold tracking-[0.14em] text-[var(--accent-hinoki-deep)] uppercase">
                  {isVi
                    ? 'TRUY XUẤT CHUỖI LẠNH TOYOSU & ĐƯỜNG CONG Ủ JUKUSEI'
                    : 'TOYOSU COLD-CHAIN PROVENANCE & JUKUSEI AGING'}
                </span>
                <span className="font-mono-num text-[10px] font-semibold text-[var(--accent-moss)]">
                  {jukusei.neta.coreTempC}°C · {jukusei.coldChainStatus}
                </span>
              </div>

              <div className="mb-3 flex flex-wrap gap-1.5">
                {SEASONAL_NETA_CATALOG.map((neta) => (
                  <button
                    key={neta.id}
                    type="button"
                    onClick={() => {
                      setSelectedNetaId(neta.id);
                      onChangeAgingDay(neta.peakUmamiDay);
                    }}
                    className="font-mono-num cursor-pointer border px-2 py-1 text-[10px] font-semibold"
                    style={
                      neta.id === selectedNetaId
                        ? {
                            borderColor: 'var(--accent-sumi)',
                            backgroundColor: 'var(--accent-sumi)',
                            color: 'var(--text-on-sumi)',
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {isVi ? neta.nameVi : neta.nameEn}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-xs">
                <div className="washi-surface p-2">
                  <div className="text-[9px] text-[var(--text-muted)] uppercase">
                    {isVi ? 'Cảng Đánh Bắt' : 'Harvest Port'}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] font-semibold text-[var(--text-primary)]">
                    {isVi ? jukusei.neta.harvestRegionVi : jukusei.neta.harvestRegionEn}
                  </div>
                </div>
                <div className="washi-surface p-2">
                  <div className="text-[9px] text-[var(--text-muted)] uppercase">
                    Day {jukusei.selectedDay} Umami
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--accent-hinoki-deep)]">
                    {jukusei.activePoint.inosinateUmami}/100 ({jukusei.activePoint.windowStatus === 'PEAK_SHUN_WINDOW' ? 'PEAK' : 'AGING'})
                  </div>
                </div>
                <div className="washi-surface p-2">
                  <div className="text-[9px] text-[var(--text-muted)] uppercase">
                    {isVi ? 'Độ Săn Thịt' : 'Texture Firmness'}
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                    {jukusei.activePoint.textureFirmness}/100
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
