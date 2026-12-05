import React, { useState } from 'react';
import {
  COUNTER_MAX_GUESTS,
  COUNTER_SEATS,
  SEATING_WAVES,
  TATAMI_MIN_GUESTS,
  TATAMI_ROOM_SEAT,
  TATAMI_SEAT_ID,
  computeChefProximitySummary,
  getSeatById,
  getWaveAvailabilityCount,
  type BookedSlotReference,
  type SeatDefinition,
  type SeatValidationResult,
  type SeatingWaveId,
} from '../engines/seating';
import {
  getSeatAcousticProfile,
} from '../engines/omakaseWorkbenchEngine';
import type { HinokiSeatId } from '../engines/hinoki3dEngine';
import type { Lang, Translations } from '../i18n/translations';
import { AlertIcon, ArrowRightIcon, CalendarIcon, CheckIcon, EyePovIcon, SparkIcon } from './Icons';

interface FloorplanSectionProps {
  t: Translations;
  lang: Lang;
  upcomingDates: string[];
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  selectedWave: SeatingWaveId;
  onSelectWave: (waveId: SeatingWaveId) => void;
  partySize: number;
  onPartySizeChange: (size: number) => void;
  selectedSeatIds: string[];
  occupiedSeatIds: string[];
  validation: SeatValidationResult;
  savedReservations: readonly BookedSlotReference[];
  onToggleSeat: (seatId: string) => void;
  onAutoPick: () => void;
  onClearSeats: () => void;
  onQuickAdjustPartyForTatami: () => void;
  active3dSeatId?: HinokiSeatId;
  onJumpTo3dSeatPov?: (seatId: HinokiSeatId) => void;
}

function formatDateChip(
  dateStr: string,
  lang: Lang
): { weekday: string; dayNum: string; month: string } {
  const parts = dateStr.split('-').map(Number);
  const dt = new Date(parts[0] ?? 2026, (parts[1] ?? 1) - 1, parts[2] ?? 1);
  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  return {
    weekday: dt.toLocaleDateString(locale, { weekday: 'short' }),
    dayNum: String(dt.getDate()).padStart(2, '0'),
    month: dt.toLocaleDateString(locale, { month: 'short' }),
  };
}

export const FloorplanSection: React.FC<FloorplanSectionProps> = ({
  t,
  lang,
  upcomingDates,
  selectedDate,
  onSelectDate,
  selectedWave,
  onSelectWave,
  partySize,
  onPartySizeChange,
  selectedSeatIds,
  occupiedSeatIds,
  validation,
  savedReservations,
  onToggleSeat,
  onAutoPick,
  onClearSeats,
  onQuickAdjustPartyForTatami,
  active3dSeatId = 'S07',
  onJumpTo3dSeatPov,
}) => {
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);
  const [showAllDates, setShowAllDates] = useState(false);
  const acousticTelemetry = getSeatAcousticProfile(active3dSeatId);

  const occupiedSet = new Set(occupiedSeatIds);
  const selectedSet = new Set(selectedSeatIds);

  const visibleDates = showAllDates ? upcomingDates : upcomingDates.slice(0, 7);
  const proximity = computeChefProximitySummary(selectedSeatIds);
  const hoveredSeat: SeatDefinition | undefined = hoveredSeatId
    ? getSeatById(hoveredSeatId)
    : undefined;

  const isTatamiOccupied = occupiedSet.has(TATAMI_SEAT_ID);
  const isTatamiSelected = selectedSet.has(TATAMI_SEAT_ID);

  const handleSvgKeyDown = (e: React.KeyboardEvent, seatId: string, disabled: boolean) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggleSeat(seatId);
    }
  };

  return (
    <section
      id="floorplan"
      className="no-print tatami-rule py-16 sm:py-22"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Chapter Heading */}
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex items-start gap-4">
            {/* Traditional Japanese Chapter Stamp */}
            <div
              aria-hidden="true"
              className="hanko-stamp font-jp-serif mt-1 hidden h-10 w-10 shrink-0 items-center justify-center text-base font-semibold sm:flex"
            >
              壱
            </div>
            <div className="max-w-2xl space-y-2">
              <div
                className="font-mono-num text-[10px] font-semibold tracking-[0.22em] uppercase"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                {t.floorplan.eyebrow}
              </div>
              <h2
                className="font-serif-display text-3xl font-medium tracking-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.floorplan.title}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {t.floorplan.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onAutoPick}
              className="inline-flex cursor-pointer items-center gap-2 border px-4 py-2.5 text-[11px] font-semibold tracking-[0.1em] uppercase transition-colors"
              style={{
                borderColor: 'var(--accent-hinoki)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--accent-hinoki-deep)',
              }}
            >
              <SparkIcon className="h-3.5 w-3.5" />
              <span>{t.floorplan.autoSelectBtn}</span>
            </button>
            <button
              type="button"
              onClick={onClearSeats}
              disabled={selectedSeatIds.length === 0}
              className="cursor-pointer border px-3.5 py-2.5 text-[11px] font-medium tracking-[0.1em] uppercase transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-secondary)',
              }}
            >
              {t.floorplan.clearBtn}
            </button>
          </div>
        </div>

        {/* Architectural Controls Ledger: Date, Wave, Party Size */}
        <div
          className="washi-card mb-8 grid grid-cols-1 divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {/* Date Selector */}
          <div className="p-5 lg:col-span-5" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase"
                style={{ color: 'var(--text-secondary)' }}
              >
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>{t.floorplan.selectDate}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAllDates((prev) => !prev)}
                className="cursor-pointer text-[11px] font-medium underline decoration-1 underline-offset-4"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                {showAllDates
                  ? lang === 'vi'
                    ? 'Thu gọn 7 ngày'
                    : 'Show 7 evenings'
                  : lang === 'vi'
                    ? 'Xem đủ 14 ngày'
                    : 'All 14 evenings'}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {visibleDates.map((dateStr) => {
                const chip = formatDateChip(dateStr, lang);
                const active = dateStr === selectedDate;
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => onSelectDate(dateStr)}
                    aria-pressed={active}
                    className="flex cursor-pointer flex-col items-center border px-1.5 py-2 text-center transition-colors"
                    style={
                      active
                        ? {
                            borderColor: 'var(--accent-sumi)',
                            backgroundColor: 'var(--accent-sumi)',
                            color: 'var(--text-on-sumi)',
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-canvas)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    <span
                      className="text-[9px] font-medium uppercase"
                      style={
                        active
                          ? { color: 'var(--text-on-sumi)', opacity: 0.78 }
                          : { color: 'var(--text-muted)' }
                      }
                    >
                      {chip.weekday}
                    </span>
                    <span className="font-mono-num mt-0.5 text-sm font-semibold">{chip.dayNum}</span>
                    <span
                      className="text-[9px] uppercase"
                      style={
                        active
                          ? { color: 'var(--text-on-sumi)', opacity: 0.78 }
                          : { color: 'var(--text-muted)' }
                      }
                    >
                      {chip.month}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Wave Selector */}
          <div className="p-5 lg:col-span-4" style={{ borderColor: 'var(--border-hairline)' }}>
            <div
              className="mb-3.5 text-[11px] font-semibold tracking-[0.16em] uppercase"
              style={{ color: 'var(--text-secondary)' }}
            >
              {t.floorplan.selectWave}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {SEATING_WAVES.map((wave) => {
                const active = wave.id === selectedWave;
                const avail = getWaveAvailabilityCount(selectedDate, wave.id, savedReservations);
                return (
                  <button
                    key={wave.id}
                    type="button"
                    onClick={() => onSelectWave(wave.id)}
                    aria-pressed={active}
                    className="flex cursor-pointer flex-col items-start border px-3.5 py-2.5 text-left transition-colors"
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
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className="font-mono-num inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {active && (
                          <span
                            className="h-1.5 w-1.5 shrink-0"
                            style={{ backgroundColor: 'var(--accent-vermilion)' }}
                          />
                        )}
                        {wave.startTime} – {wave.endTime}
                      </span>
                      <span
                        className="font-mono-num whitespace-nowrap border px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          borderColor: 'var(--accent-moss)',
                          backgroundColor: 'var(--accent-moss-soft)',
                          color: 'var(--accent-moss)',
                        }}
                      >
                        {avail.counterAvailable} {t.floorplan.seatsOpen}
                      </span>
                    </div>
                    <div className="mt-1 flex w-full items-center justify-between gap-2">
                      <span
                        className="truncate text-xs font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {lang === 'vi' ? wave.labelVi : wave.labelEn}
                      </span>
                      <span className="shrink-0 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {avail.tatamiAvailable ? t.floorplan.tatamiOpen : t.floorplan.tatamiBooked}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Party Size Selector */}
          <div className="p-5 lg:col-span-3" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="mb-3.5 flex items-center justify-between">
              <span
                className="text-[11px] font-semibold tracking-[0.16em] uppercase"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t.floorplan.partySize}
              </span>
              <span
                className="font-mono-num text-xs font-semibold"
                style={{ color: 'var(--accent-vermilion)' }}
              >
                {partySize} {t.floorplan.guestsSuffix}
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: COUNTER_MAX_GUESTS }, (_, idx) => idx + 1).map((size) => {
                const active = size === partySize;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => onPartySizeChange(size)}
                    aria-pressed={active}
                    className="font-mono-num flex h-11 cursor-pointer items-center justify-center border text-sm font-semibold transition-colors"
                    style={
                      active
                        ? {
                            borderColor: 'var(--accent-sumi)',
                            backgroundColor: 'var(--accent-sumi)',
                            color: 'var(--text-on-sumi)',
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-canvas)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            <p className="mt-3.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {lang === 'vi'
                ? '1–6 khách: Quầy Hinoki liền kề · 4–6 khách: Mở khóa Phòng Tatami.'
                : '1–6 guests: Contiguous Hinoki seats · 4–6 guests: Private Tatami unlocked.'}
            </p>
          </div>
        </div>

        {/* Architectural Floorplan SVG + Telemetry Folio */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive High-Contrast Hinoki SVG Blueprint */}
          <div className="gallery-frame p-4 sm:p-6 lg:col-span-8">
            {/* Architectural Legend Strip */}
            <div
              className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3.5 text-[11px]"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span
                  className="inline-flex items-center gap-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <span
                    className="h-3 w-3 rounded-full border-[1.5px]"
                    style={{
                      backgroundColor: 'var(--seat-available-fill)',
                      borderColor: 'var(--seat-available-stroke)',
                    }}
                  />
                  {t.floorplan.legendAvailable}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span
                    className="h-3 w-3 rounded-full border"
                    style={{
                      backgroundColor: 'var(--seat-selected-fill)',
                      borderColor: 'var(--seat-selected-stroke)',
                    }}
                  />
                  {t.floorplan.legendSelected}
                </span>
                <span
                  className="inline-flex items-center gap-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <span
                    className="h-3 w-3 rounded-full border"
                    style={{
                      backgroundColor: 'var(--seat-occupied-fill)',
                      borderColor: 'var(--seat-occupied-stroke)',
                    }}
                  />
                  {t.floorplan.legendOccupied}
                </span>
                <span
                  className="inline-flex items-center gap-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <span
                    className="h-0.5 w-4 border-t border-dashed"
                    style={{ borderColor: 'var(--accent-vermilion)' }}
                  />
                  {t.floorplan.legendItamae}
                </span>
              </div>
              <span
                className="font-mono-num text-[11px] font-medium"
                style={{ color: 'var(--accent-hinoki-deep)' }}
              >
                {selectedDate} · {selectedWave === 'wave-1800' ? '18:00' : '20:30'}
              </span>
            </div>

            {/* Crisp Washi Architectural Floorplan Canvas */}
            <div
              className="w-full overflow-hidden border"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <svg
                viewBox="0 0 880 420"
                className="block h-auto w-full select-none"
                role="group"
                aria-label={t.floorplan.title}
              >
                <defs>
                  <linearGradient id="hinokiWoodGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--hinoki-wood-start)" />
                    <stop offset="52%" stopColor="var(--hinoki-wood-mid)" />
                    <stop offset="100%" stopColor="var(--hinoki-wood-end)" />
                  </linearGradient>
                  <radialGradient id="hearthGlow" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="#b22222" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#b22222" stopOpacity="0" />
                  </radialGradient>
                  <pattern
                    id="tatamiGrid"
                    width="16"
                    height="16"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 16 0 L 0 0 0 16"
                      fill="none"
                      stroke="var(--border-hairline)"
                      strokeWidth="0.75"
                    />
                  </pattern>
                  <pattern
                    id="washiFloorGrid"
                    width="32"
                    height="32"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 32 0 L 0 0 0 32"
                      fill="none"
                      stroke="var(--border-ink)"
                      strokeOpacity="0.35"
                      strokeWidth="0.5"
                    />
                  </pattern>
                </defs>

                {/* Outer Architectural Sanctuary Drawing Frame */}
                <rect
                  x="16"
                  y="16"
                  width="848"
                  height="388"
                  fill="var(--bg-card)"
                  stroke="var(--border-strong)"
                  strokeWidth="1.5"
                />
                <rect
                  x="22"
                  y="22"
                  width="836"
                  height="376"
                  fill="url(#washiFloorGrid)"
                  stroke="var(--border-hairline)"
                  strokeWidth="0.8"
                />

                {/* Subtle interior service line */}
                <line
                  x1="36"
                  y1="114"
                  x2="630"
                  y2="114"
                  stroke="var(--border-hairline)"
                  strokeWidth="0.9"
                  strokeDasharray="3 5"
                />

                {/* Binchotan Hearth (Upper Left) */}
                <g>
                  <rect
                    x="56"
                    y="40"
                    width="154"
                    height="56"
                    rx="2"
                    fill="var(--bg-canvas)"
                    stroke="var(--border-strong)"
                    strokeWidth="1.1"
                  />
                  <ellipse cx="133" cy="68" rx="64" ry="22" fill="url(#hearthGlow)" />
                  <path
                    d="M94 75h78M102 81h62"
                    stroke="var(--accent-vermilion)"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    opacity="0.75"
                  />
                  <text
                    x="133"
                    y="61"
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="9.5"
                    fontWeight="600"
                    letterSpacing="1.5"
                  >
                    {t.floorplan.svgLabels.hearth}
                  </text>
                </g>

                {/* Pine Tokonoma Alcove (Top Center) */}
                <g>
                  <rect
                    x="246"
                    y="36"
                    width="210"
                    height="44"
                    rx="2"
                    fill="var(--bg-canvas)"
                    stroke="var(--border-hairline)"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M276 62c14-10 28-11 40-3m-18-5c6-7 15-9 24-6"
                    fill="none"
                    stroke="var(--accent-moss)"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <text
                    x="372"
                    y="62"
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    fontSize="9"
                    fontWeight="600"
                    letterSpacing="1.8"
                  >
                    {t.floorplan.svgLabels.tokonoma}
                  </text>
                </g>

                {/* Sake Cellar (Upper Right) */}
                <g>
                  <rect
                    x="490"
                    y="40"
                    width="132"
                    height="56"
                    rx="2"
                    fill="var(--bg-canvas)"
                    stroke="var(--border-strong)"
                    strokeWidth="1.1"
                  />
                  <circle
                    cx="514"
                    cy="68"
                    r="7"
                    fill="none"
                    stroke="var(--accent-hinoki)"
                    strokeWidth="1.3"
                  />
                  <circle cx="514" cy="68" r="2.2" fill="var(--accent-hinoki)" />
                  <text
                    x="564"
                    y="71"
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="9.5"
                    fontWeight="600"
                    letterSpacing="1.5"
                  >
                    {t.floorplan.svgLabels.sommelier}
                  </text>
                </g>

                {/* Head Itamae Stage inside U-Counter */}
                <g>
                  <rect
                    x="333"
                    y="120"
                    width="36"
                    height="36"
                    rx="2"
                    fill="var(--accent-vermilion-soft)"
                    stroke="var(--accent-vermilion)"
                    strokeWidth="1.6"
                  />
                  <rect
                    x="337"
                    y="124"
                    width="28"
                    height="28"
                    rx="1"
                    fill="none"
                    stroke="var(--accent-vermilion)"
                    strokeWidth="0.7"
                    strokeOpacity="0.55"
                  />
                  <text
                    x="351"
                    y="144"
                    textAnchor="middle"
                    fill="var(--accent-vermilion)"
                    fontSize="15"
                    fontFamily="'Shippori Mincho', 'Noto Serif', Georgia, serif"
                    fontWeight="600"
                  >
                    板
                  </text>
                  <text
                    x="351"
                    y="172"
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="8.5"
                    fontWeight="600"
                    letterSpacing="1.8"
                  >
                    {t.floorplan.svgLabels.itamae}
                  </text>
                  <text
                    x="351"
                    y="187"
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="12"
                    fontWeight="600"
                    fontFamily="'Cormorant Garamond', Georgia, serif"
                  >
                    {t.floorplan.svgLabels.itamaeName}
                  </text>
                  {/* Hinoki Cutting Board */}
                  <rect
                    x="292"
                    y="196"
                    width="118"
                    height="22"
                    rx="2"
                    fill="url(#hinokiWoodGrad)"
                    stroke="var(--accent-hinoki)"
                    strokeWidth="1"
                  />
                  {/* Subtle Yanagiba knife silhouette on board */}
                  <path d="M322 207h56l8-3h-64z" fill="var(--hinoki-slab-text)" opacity="0.78" />
                </g>

                {/* Dynamic Sightline Rays from Head Itamae Cutting Board to Selected / Hovered Seats */}
                {COUNTER_SEATS.map((seat) => {
                  const isSel = selectedSet.has(seat.id);
                  const isHov = hoveredSeatId === seat.id && !occupiedSet.has(seat.id);
                  if (!isSel && !isHov) return null;
                  return (
                    <line
                      key={`ray-${seat.id}`}
                      x1="351"
                      y1="218"
                      x2={seat.svgPos.x}
                      y2={seat.svgPos.y}
                      stroke={isSel ? 'var(--accent-vermilion)' : 'var(--accent-hinoki)'}
                      strokeWidth={isSel ? '1.8' : '1.3'}
                      strokeDasharray="4 4"
                      opacity={isSel ? 0.85 : 0.55}
                    />
                  );
                })}

                {/* Single-Slab Kiso Hinoki U-Counter */}
                <g>
                  <path
                    d="M 148 136 Q 148 130 154 130 L 190 130 Q 196 130 196 136 L 196 226 Q 196 230 200 230 L 502 230 Q 506 230 506 226 L 506 136 Q 506 130 512 130 L 548 130 Q 554 130 554 136 L 554 264 Q 554 278 540 278 L 162 278 Q 148 278 148 264 Z"
                    fill="url(#hinokiWoodGrad)"
                    stroke="var(--accent-hinoki)"
                    strokeWidth="1.7"
                  />
                  {/* Natural cedar woodgrain lines */}
                  <path
                    d="M168 246h366M176 266h350M168 148v104M534 148v104"
                    stroke="var(--hinoki-slab-text)"
                    strokeOpacity="0.16"
                    strokeWidth="0.9"
                  />
                  <text
                    x="351"
                    y="259"
                    textAnchor="middle"
                    fill="var(--hinoki-slab-text)"
                    fontSize="10"
                    fontWeight="700"
                    letterSpacing="2.4"
                  >
                    {t.floorplan.svgLabels.hinokiSlab}
                  </text>
                </g>

                {/* Cedar Shoji Sliding Screen Divider */}
                <g>
                  <rect
                    x="644"
                    y="40"
                    width="10"
                    height="336"
                    rx="1"
                    fill="var(--bg-canvas)"
                    stroke="var(--accent-hinoki)"
                    strokeWidth="1.2"
                  />
                  {[78, 126, 174, 222, 270, 318].map((yPos) => (
                    <line
                      key={yPos}
                      x1="644"
                      y1={yPos}
                      x2="654"
                      y2={yPos}
                      stroke="var(--accent-hinoki)"
                      strokeWidth="1"
                    />
                  ))}
                  <text
                    x="635"
                    y="212"
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="8.5"
                    fontWeight="600"
                    letterSpacing="2"
                    transform="rotate(-90 635 212)"
                  >
                    {t.floorplan.svgLabels.shojiScreen}
                  </text>
                </g>

                {/* Private Tatami Sanctuary (Right Room — Clickable) */}
                <g
                  role="button"
                  tabIndex={isTatamiOccupied ? -1 : 0}
                  aria-label={`${TATAMI_ROOM_SEAT.wingEn} (${
                    isTatamiOccupied
                      ? t.floorplan.legendOccupied
                      : isTatamiSelected
                        ? t.floorplan.legendSelected
                        : t.floorplan.legendAvailable
                  })`}
                  aria-pressed={isTatamiSelected}
                  aria-disabled={isTatamiOccupied}
                  onClick={() => {
                    if (!isTatamiOccupied) onToggleSeat(TATAMI_SEAT_ID);
                  }}
                  onKeyDown={(e) => handleSvgKeyDown(e, TATAMI_SEAT_ID, isTatamiOccupied)}
                  onMouseEnter={() => setHoveredSeatId(TATAMI_SEAT_ID)}
                  onMouseLeave={() => setHoveredSeatId(null)}
                  style={{ cursor: isTatamiOccupied ? 'not-allowed' : 'pointer' }}
                >
                  <rect
                    x="670"
                    y="66"
                    width="172"
                    height="292"
                    rx="3"
                    fill={
                      isTatamiSelected
                        ? 'var(--accent-vermilion-soft)'
                        : isTatamiOccupied
                          ? 'var(--seat-occupied-fill)'
                          : 'var(--bg-canvas)'
                    }
                    stroke={
                      isTatamiSelected
                        ? 'var(--accent-vermilion)'
                        : hoveredSeatId === TATAMI_SEAT_ID && !isTatamiOccupied
                          ? 'var(--accent-hinoki)'
                          : isTatamiOccupied
                            ? 'var(--seat-occupied-stroke)'
                            : 'var(--border-strong)'
                    }
                    strokeWidth={isTatamiSelected ? '2.4' : '1.5'}
                  />
                  <rect
                    x="678"
                    y="74"
                    width="156"
                    height="276"
                    rx="1"
                    fill="url(#tatamiGrid)"
                    opacity={isTatamiOccupied ? 0.45 : 0.95}
                  />
                  {/* Sunken Horigotatsu Low Table */}
                  <rect
                    x="722"
                    y="156"
                    width="68"
                    height="112"
                    rx="2"
                    fill="url(#hinokiWoodGrad)"
                    opacity={isTatamiOccupied ? 0.35 : 0.96}
                    stroke="var(--accent-hinoki)"
                    strokeWidth="1.2"
                  />
                  {/* 4 Zabuton Cushions (T1–T4) */}
                  {[
                    { code: 'T1', x: 702, y: 184 },
                    { code: 'T2', x: 702, y: 240 },
                    { code: 'T3', x: 810, y: 184 },
                    { code: 'T4', x: 810, y: 240 },
                  ].map((cushion) => (
                    <g key={cushion.code}>
                      <rect
                        x={cushion.x - 13}
                        y={cushion.y - 13}
                        width="26"
                        height="26"
                        rx="2"
                        fill={
                          isTatamiSelected
                            ? 'var(--seat-selected-fill)'
                            : isTatamiOccupied
                              ? 'var(--seat-occupied-fill)'
                              : 'var(--seat-available-fill)'
                        }
                        stroke={
                          isTatamiSelected
                            ? 'var(--seat-selected-stroke)'
                            : isTatamiOccupied
                              ? 'var(--seat-occupied-stroke)'
                              : 'var(--seat-available-stroke)'
                        }
                        strokeWidth="1.5"
                      />
                      <text
                        x={cushion.x}
                        y={cushion.y + 3.5}
                        textAnchor="middle"
                        fill={
                          isTatamiSelected
                            ? 'var(--seat-selected-text)'
                            : isTatamiOccupied
                              ? 'var(--text-muted)'
                              : 'var(--text-primary)'
                        }
                        fontSize="9"
                        fontWeight="700"
                        fontFamily="'JetBrains Mono', monospace"
                      >
                        {cushion.code}
                      </text>
                    </g>
                  ))}

                  <text
                    x="756"
                    y="102"
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="11"
                    fontWeight="700"
                    letterSpacing="1.6"
                  >
                    {t.floorplan.svgLabels.tatamiTitle}
                  </text>
                  <text
                    x="756"
                    y="120"
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="9.5"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {t.floorplan.svgLabels.tatamiCap}
                  </text>

                  {/* Status Stamp inside Tatami */}
                  <rect
                    x="704"
                    y="306"
                    width="104"
                    height="24"
                    rx="2"
                    fill={
                      isTatamiSelected
                        ? 'var(--seat-selected-fill)'
                        : isTatamiOccupied
                          ? 'var(--seat-occupied-fill)'
                          : 'var(--accent-moss-soft)'
                    }
                    stroke={
                      isTatamiSelected
                        ? 'var(--seat-selected-fill)'
                        : isTatamiOccupied
                          ? 'var(--seat-occupied-stroke)'
                          : 'var(--accent-moss)'
                    }
                    strokeWidth="1.1"
                  />
                  <text
                    x="756"
                    y="321.5"
                    textAnchor="middle"
                    fill={
                      isTatamiSelected
                        ? 'var(--seat-selected-text)'
                        : isTatamiOccupied
                          ? 'var(--text-muted)'
                          : 'var(--accent-moss)'
                    }
                    fontSize="9.5"
                    fontWeight="700"
                  >
                    {isTatamiSelected
                      ? t.floorplan.legendSelected
                      : isTatamiOccupied
                        ? t.floorplan.legendOccupied
                        : t.floorplan.legendAvailable}
                  </text>
                </g>

                {/* 10 Interactive Counter Seats (C1–C10) */}
                {COUNTER_SEATS.map((seat) => {
                  const isOccupied = occupiedSet.has(seat.id);
                  const isSelected = selectedSet.has(seat.id);
                  const isHovered = hoveredSeatId === seat.id;
                  const isPrime = seat.chefProximityScore === 100;

                  return (
                    <g
                      key={seat.id}
                      role="button"
                      tabIndex={isOccupied ? -1 : 0}
                      aria-label={`Seat ${seat.code} — ${lang === 'vi' ? seat.wingVi : seat.wingEn} (${
                        isOccupied
                          ? t.floorplan.legendOccupied
                          : isSelected
                            ? t.floorplan.legendSelected
                            : t.floorplan.legendAvailable
                      })`}
                      aria-pressed={isSelected}
                      aria-disabled={isOccupied}
                      onClick={() => {
                        if (!isOccupied) onToggleSeat(seat.id);
                      }}
                      onKeyDown={(e) => handleSvgKeyDown(e, seat.id, isOccupied)}
                      onMouseEnter={() => setHoveredSeatId(seat.id)}
                      onMouseLeave={() => setHoveredSeatId(null)}
                      style={{ cursor: isOccupied ? 'not-allowed' : 'pointer' }}
                    >
                      {/* Outer Hanko Selection Ring or Prime Center Halo */}
                      {isSelected && (
                        <circle
                          cx={seat.svgPos.x}
                          cy={seat.svgPos.y}
                          r="25.5"
                          fill="var(--accent-vermilion-soft)"
                          stroke="var(--accent-vermilion)"
                          strokeWidth="1.3"
                        />
                      )}
                      {isPrime && !isSelected && !isOccupied && (
                        <circle
                          cx={seat.svgPos.x}
                          cy={seat.svgPos.y}
                          r="25"
                          fill="none"
                          stroke="var(--accent-hinoki)"
                          strokeWidth="1.1"
                          strokeDasharray="2.5 3"
                          opacity="0.85"
                        />
                      )}

                      {/* Main Hinoki Stool Circle */}
                      <circle
                        cx={seat.svgPos.x}
                        cy={seat.svgPos.y}
                        r="20"
                        fill={
                          isSelected
                            ? 'var(--seat-selected-fill)'
                            : isOccupied
                              ? 'var(--seat-occupied-fill)'
                              : 'var(--seat-available-fill)'
                        }
                        stroke={
                          isSelected
                            ? 'var(--seat-selected-stroke)'
                            : isHovered && !isOccupied
                              ? 'var(--accent-vermilion)'
                              : isOccupied
                                ? 'var(--seat-occupied-stroke)'
                                : 'var(--seat-available-stroke)'
                        }
                        strokeWidth={isSelected || isHovered ? '2.4' : '1.8'}
                      />

                      {/* Occupied Architectural Hatch Slash */}
                      {isOccupied && (
                        <line
                          x1={seat.svgPos.x - 12}
                          y1={seat.svgPos.y - 12}
                          x2={seat.svgPos.x + 12}
                          y2={seat.svgPos.y + 12}
                          stroke="var(--seat-occupied-stroke)"
                          strokeWidth="1.5"
                          opacity="0.75"
                        />
                      )}

                      {/* Crisp Seat Code */}
                      <text
                        x={seat.svgPos.x}
                        y={seat.svgPos.y + 4}
                        textAnchor="middle"
                        fill={
                          isSelected
                            ? 'var(--seat-selected-text)'
                            : isOccupied
                              ? 'var(--text-muted)'
                              : 'var(--text-primary)'
                        }
                        fontSize="11.5"
                        fontWeight="700"
                        fontFamily="'JetBrains Mono', monospace"
                      >
                        {seat.code}
                      </text>
                    </g>
                  );
                })}

                {/* Noren Entrance (Bottom Center) */}
                <g>
                  <rect
                    x="284"
                    y="381"
                    width="134"
                    height="20"
                    rx="1"
                    fill="var(--bg-canvas)"
                    stroke="var(--accent-hinoki)"
                    strokeWidth="1.2"
                  />
                  <line
                    x1="328"
                    y1="381"
                    x2="328"
                    y2="393"
                    stroke="var(--accent-hinoki)"
                    strokeWidth="1"
                  />
                  <line
                    x1="374"
                    y1="381"
                    x2="374"
                    y2="393"
                    stroke="var(--accent-hinoki)"
                    strokeWidth="1"
                  />
                  <text
                    x="351"
                    y="394.5"
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    fontSize="8.5"
                    fontWeight="600"
                    letterSpacing="2"
                  >
                    {t.floorplan.svgLabels.entrance}
                  </text>
                </g>
              </svg>
            </div>

            {/* Live Hovered Seat Inspection Ribbon */}
            <div
              className="mt-3.5 flex min-h-11 flex-wrap items-center justify-between gap-2 border px-3.5 py-2.5 text-xs"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-canvas)',
              }}
            >
              {hoveredSeat ? (
                <>
                  <div className="flex items-center gap-2">
                    <span
                      className="hanko-stamp font-mono-num px-2 py-0.5 text-[11px] font-semibold"
                    >
                      {hoveredSeat.code}
                    </span>
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {lang === 'vi' ? hoveredSeat.wingVi : hoveredSeat.wingEn}
                    </span>
                  </div>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {lang === 'vi' ? hoveredSeat.vantageVi : hoveredSeat.vantageEn}
                  </span>
                </>
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>
                  {lang === 'vi'
                    ? 'Di chuột hoặc chạm vào từng ghế (C1–C10) hoặc Phòng Tatami để xem góc nhìn và độ gần Bếp Trưởng.'
                    : 'Hover or click any counter seat (C1–C10) or the Private Tatami room to inspect sightlines and chef proximity.'}
                </span>
              )}
            </div>
          </div>

          {/* Right Telemetry Folio Sidebar */}
          <div className="washi-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-4">
            <div className="space-y-5">
              <div
                className="border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div
                  className="font-mono-num text-[10px] font-semibold tracking-[0.2em] uppercase"
                  style={{ color: 'var(--accent-hinoki-deep)' }}
                >
                  {t.floorplan.telemetryTitle}
                </div>

                {/* Selected Seat Stamps */}
                <div className="mt-3">
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {t.floorplan.selectedSeatsLabel}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedSeatIds.length === 0 ? (
                      <span className="text-sm italic" style={{ color: 'var(--text-muted)' }}>
                        {t.floorplan.noneSelected}
                      </span>
                    ) : (
                      selectedSeatIds.map((id) => (
                        <span
                          key={id}
                          className="hanko-stamp font-mono-num inline-flex items-center px-2.5 py-1 text-xs font-bold"
                        >
                          {id === TATAMI_SEAT_ID
                            ? lang === 'vi'
                              ? 'Tatami (T1–T4)'
                              : 'Private Tatami (T1–T4)'
                            : id}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Chef Proximity Meter */}
              <div
                className="border p-4"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {t.floorplan.chefProximityLabel}
                  </span>
                  <span
                    className="font-mono-num text-sm font-bold"
                    style={{ color: 'var(--accent-vermilion)' }}
                  >
                    {proximity.averageScore}%
                  </span>
                </div>
                <div
                  className="mt-2.5 h-1.5 w-full overflow-hidden"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                >
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${proximity.averageScore}%`,
                      backgroundColor:
                        proximity.averageScore >= 95
                          ? 'var(--accent-vermilion)'
                          : proximity.averageScore >= 80
                            ? 'var(--accent-hinoki)'
                            : 'var(--accent-moss)',
                    }}
                  />
                </div>
                <div className="mt-3.5">
                  <div
                    className="font-mono-num text-[10px] font-semibold tracking-[0.16em] uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t.floorplan.sightlineLabel}
                  </div>
                  <p
                    className="mt-1 text-xs leading-relaxed"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {lang === 'vi' ? proximity.sightlineVi : proximity.sightlineEn}
                  </p>
                </div>
              </div>

              {/* Validation Status Banner */}
              {validation.valid ? (
                <div
                  className="flex items-start gap-2.5 border p-3.5 text-xs"
                  style={{
                    borderColor: 'var(--accent-moss)',
                    backgroundColor: 'var(--accent-moss-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{t.floorplan.statusReady}</span>
                </div>
              ) : (
                <div
                  className="space-y-2.5 border p-3.5 text-xs"
                  style={{
                    borderColor: 'var(--accent-vermilion)',
                    backgroundColor: 'var(--accent-vermilion-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="flex items-start gap-2">
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{t.floorplan.validation[validation.code]}</span>
                  </div>
                  {validation.code === 'TATAMI_MIN_GUESTS' && (
                    <button
                      type="button"
                      onClick={onQuickAdjustPartyForTatami}
                      className="cursor-pointer border px-3 py-1.5 text-[11px] font-semibold"
                      style={{
                        borderColor: 'var(--accent-sumi)',
                        backgroundColor: 'var(--accent-sumi)',
                        color: 'var(--text-on-sumi)',
                      }}
                    >
                      {lang === 'vi'
                        ? `Đổi số khách lên ${TATAMI_MIN_GUESTS} người`
                        : `Adjust Party to ${TATAMI_MIN_GUESTS} Guests`}
                    </button>
                  )}
                </div>
              )}

              {/* Orphan Gap Advisory */}
              {validation.valid && validation.orphanWarning && (
                <div
                  className="flex items-start gap-2 border p-3 text-xs"
                  style={{
                    borderColor: 'var(--accent-hinoki)',
                    backgroundColor: 'var(--accent-hinoki-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{t.floorplan.orphanAdvisory}</span>
                </div>
              )}
            </div>

            {/* Live 2D <-> 3D Sightline & Acoustic Intimacy Telemetry */}
            <div
              className="mt-4 border p-3.5"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-canvas)',
              }}
            >
              <div className="mb-2 flex items-center justify-between font-mono-num text-[10px] font-semibold text-[var(--accent-hinoki-deep)] uppercase">
                <span>
                  {lang === 'vi'
                    ? `ĐỒNG BỘ 3D · GHẾ ${acousticTelemetry.seatId}`
                    : `3D SYNCED · SEAT ${acousticTelemetry.seatId}`}
                </span>
                <span style={{ color: 'var(--accent-moss)' }}>
                  {acousticTelemetry.ambientDb} dB
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-xs">
                <div className="washi-surface p-2">
                  <div className="text-[9px] text-[var(--text-muted)] uppercase">
                    {lang === 'vi' ? 'Cự Ly Bếp' : 'Chef Dist'}
                  </div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {acousticTelemetry.chefDistanceM}m
                  </div>
                </div>
                <div className="washi-surface p-2">
                  <div className="text-[9px] text-[var(--text-muted)] uppercase">
                    {lang === 'vi' ? 'Ấm Cúng' : 'Intimacy'}
                  </div>
                  <div className="font-bold text-[var(--accent-hinoki-deep)]">
                    {acousticTelemetry.intimacyRating}%
                  </div>
                </div>
                <div className="washi-surface p-2">
                  <div className="text-[9px] text-[var(--text-muted)] uppercase">
                    {lang === 'vi' ? 'Riêng Tư' : 'Privacy'}
                  </div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {acousticTelemetry.conversationPrivacy}%
                  </div>
                </div>
              </div>
              <div className="mt-2 text-[11px] text-[var(--text-secondary)]">
                {lang === 'vi' ? acousticTelemetry.acousticZoneVi : acousticTelemetry.acousticZoneEn}
              </div>
              {onJumpTo3dSeatPov && (
                <button
                  type="button"
                  onClick={() => onJumpTo3dSeatPov(active3dSeatId)}
                  className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 border py-2 text-[10px] font-semibold tracking-[0.1em] uppercase"
                  style={{
                    borderColor: 'var(--accent-hinoki)',
                    color: 'var(--accent-hinoki-deep)',
                  }}
                >
                  <EyePovIcon className="h-3.5 w-3.5" />
                  <span>
                    {lang === 'vi'
                      ? `Xem Góc Ngồi 3D Thực Tế (${active3dSeatId})`
                      : `Preview ${active3dSeatId} in 3D Seat POV`}
                  </span>
                </button>
              )}
            </div>

            {/* Step CTA */}
            <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <a
                href="#kaiseki-builder"
                className="inline-flex w-full items-center justify-center gap-2 border px-5 py-3 text-xs font-semibold tracking-[0.14em] uppercase transition-opacity hover:opacity-90"
                style={{
                  borderColor: 'var(--accent-sumi)',
                  backgroundColor: 'var(--accent-sumi)',
                  color: 'var(--text-on-sumi)',
                }}
              >
                <span>{t.floorplan.proceedToMenu}</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
