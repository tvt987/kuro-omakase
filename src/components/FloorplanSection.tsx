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
import type { Lang, Translations } from '../i18n/translations';
import { AlertIcon, ArrowRightIcon, CalendarIcon, CheckIcon, SparkIcon } from './Icons';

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
}

function formatDateChip(dateStr: string, lang: Lang): { weekday: string; dayNum: string; month: string } {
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
}) => {
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);
  const [showAllDates, setShowAllDates] = useState(false);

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
      className="no-print border-b py-14 sm:py-16"
      style={{ borderColor: 'var(--border-hairline)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-2">
            <div
              className="font-mono-num text-[11px] font-semibold tracking-[0.2em] uppercase"
              style={{ color: 'var(--accent-gold)' }}
            >
              {t.floorplan.eyebrow}
            </div>
            <h2
              className="font-serif-display text-3xl font-semibold tracking-tight sm:text-4xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.floorplan.title}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t.floorplan.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAutoPick}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold-bright)',
              }}
            >
              <SparkIcon className="h-3.5 w-3.5" />
              <span>{t.floorplan.autoSelectBtn}</span>
            </button>
            <button
              type="button"
              onClick={onClearSeats}
              disabled={selectedSeatIds.length === 0}
              className="cursor-pointer rounded-full border px-3.5 py-2 text-xs font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              {t.floorplan.clearBtn}
            </button>
          </div>
        </div>

        {/* Controls Grid: Date, Wave, Party Size */}
        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Date Selector */}
          <div className="kuro-surface rounded-2xl p-4 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div
                className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] uppercase"
                style={{ color: 'var(--text-secondary)' }}
              >
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>{t.floorplan.selectDate}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAllDates((prev) => !prev)}
                className="cursor-pointer text-[11px] font-medium underline underline-offset-4"
                style={{ color: 'var(--accent-gold)' }}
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
                    className="flex cursor-pointer flex-col items-center rounded-xl border px-1.5 py-2 text-center transition-colors"
                    style={
                      active
                        ? {
                            borderColor: 'var(--accent-gold)',
                            backgroundColor: 'var(--accent-gold)',
                            color: 'var(--text-on-accent)',
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    <span
                      className="text-[10px] font-medium uppercase"
                      style={
                        active
                          ? { color: 'var(--text-on-accent)', opacity: 0.85 }
                          : { color: 'var(--text-muted)' }
                      }
                    >
                      {chip.weekday}
                    </span>
                    <span className="font-mono-num text-sm font-semibold">{chip.dayNum}</span>
                    <span
                      className="text-[9px] uppercase"
                      style={
                        active
                          ? { color: 'var(--text-on-accent)', opacity: 0.85 }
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
          <div className="kuro-surface rounded-2xl p-4 lg:col-span-4">
            <div
              className="mb-3 text-xs font-semibold tracking-[0.12em] uppercase"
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
                    className="flex cursor-pointer flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-colors"
                    style={
                      active
                        ? {
                            borderColor: 'var(--accent-gold)',
                            backgroundColor: 'var(--accent-gold-soft)',
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-card)',
                          }
                    }
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className="font-mono-num whitespace-nowrap text-sm font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {wave.startTime} – {wave.endTime}
                      </span>
                      <span
                        className="font-mono-num whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: 'var(--accent-jade-soft)',
                          color: 'var(--accent-jade)',
                        }}
                      >
                        {avail.counterAvailable} {t.floorplan.seatsOpen}
                      </span>
                    </div>
                    <div className="mt-1 flex w-full items-center justify-between gap-2">
                      <span
                        className="truncate text-xs font-medium"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {lang === 'vi' ? wave.labelVi : wave.labelEn}
                      </span>
                      <span className="shrink-0 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {avail.tatamiAvailable ? t.floorplan.tatamiOpen : t.floorplan.tatamiBooked}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Party Size Selector */}
          <div className="kuro-surface rounded-2xl p-4 lg:col-span-3">
            <div className="mb-3 flex items-center justify-between">
              <span
                className="text-xs font-semibold tracking-[0.12em] uppercase"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t.floorplan.partySize}
              </span>
              <span
                className="font-mono-num text-xs font-semibold"
                style={{ color: 'var(--accent-gold-bright)' }}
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
                    className="font-mono-num flex h-11 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold transition-colors"
                    style={
                      active
                        ? {
                            borderColor: 'var(--accent-gold)',
                            backgroundColor: 'var(--accent-gold)',
                            color: 'var(--text-on-accent)',
                          }
                        : {
                            borderColor: 'var(--border-hairline)',
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {lang === 'vi'
                ? '1–6 khách: Quầy Hinoki liền kề · 4–6 khách: Mở khóa Phòng Tatami.'
                : '1–6 guests: Contiguous Hinoki seats · 4–6 guests: Private Tatami unlocked.'}
            </p>
          </div>
        </div>

        {/* Architectural Floorplan SVG + Telemetry Sidebar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive SVG Blueprint */}
          <div
            className="kuro-card rounded-2xl p-4 sm:p-5 lg:col-span-8"
            style={{ boxShadow: 'var(--shadow-elevated)' }}
          >
            {/* Legend strip */}
            <div
              className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3 text-[11px]"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <span
                    className="h-3 w-3 rounded-full border"
                    style={{
                      backgroundColor: 'var(--seat-available-fill)',
                      borderColor: 'var(--seat-available-stroke)',
                    }}
                  />
                  {t.floorplan.legendAvailable}
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <span
                    className="h-3 w-3 rounded-full border"
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      borderColor: 'var(--accent-vermilion)',
                    }}
                  />
                  {t.floorplan.legendSelected}
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <span
                    className="h-3 w-3 rounded-full border"
                    style={{
                      backgroundColor: 'var(--seat-occupied-fill)',
                      borderColor: 'var(--seat-occupied-stroke)',
                    }}
                  />
                  {t.floorplan.legendOccupied}
                </span>
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <span
                    className="h-0.5 w-4 border-t border-dashed"
                    style={{ borderColor: 'var(--accent-gold)' }}
                  />
                  {t.floorplan.legendItamae}
                </span>
              </div>
              <span
                className="font-mono-num text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                {selectedDate} · {selectedWave === 'wave-1800' ? '18:00' : '20:30'}
              </span>
            </div>

            {/* Responsive SVG Floorplan */}
            <div className="w-full overflow-hidden rounded-xl" style={{ backgroundColor: 'var(--bg-subtle)' }}>
              <svg
                viewBox="0 0 880 420"
                className="block h-auto w-full select-none"
                role="group"
                aria-label={t.floorplan.title}
              >
                <defs>
                  <linearGradient id="hinokiWoodGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--hinoki-wood-start)" />
                    <stop offset="55%" stopColor="var(--hinoki-wood-end)" />
                    <stop offset="100%" stopColor="var(--hinoki-wood-start)" />
                  </linearGradient>
                  <radialGradient id="hearthGlow" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="#b83227" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#b83227" stopOpacity="0" />
                  </radialGradient>
                  <pattern
                    id="tatamiGrid"
                    width="18"
                    height="18"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 18 0 L 0 0 0 18"
                      fill="none"
                      stroke="var(--border-hairline)"
                      strokeWidth="0.7"
                    />
                  </pattern>
                </defs>

                {/* Architectural Sanctuary Boundary */}
                <rect
                  x="18"
                  y="18"
                  width="844"
                  height="384"
                  rx="16"
                  fill="var(--bg-elevated)"
                  stroke="var(--border-hairline)"
                  strokeWidth="1.4"
                />

                {/* Subtle interior grid accents */}
                <line
                  x1="36"
                  y1="114"
                  x2="630"
                  y2="114"
                  stroke="var(--border-hairline)"
                  strokeWidth="0.8"
                  strokeDasharray="3 5"
                />

                {/* Binchotan Hearth (Upper Left) */}
                <g>
                  <rect
                    x="56"
                    y="40"
                    width="154"
                    height="56"
                    rx="8"
                    fill="var(--bg-card)"
                    stroke="var(--border-hairline)"
                    strokeWidth="1.2"
                  />
                  <ellipse cx="133" cy="68" rx="64" ry="24" fill="url(#hearthGlow)" />
                  <path
                    d="M94 74h78M102 80h62"
                    stroke="var(--accent-vermilion)"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  <text
                    x="133"
                    y="61"
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    fontSize="9.5"
                    fontWeight="600"
                    letterSpacing="1.6"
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
                    rx="6"
                    fill="var(--bg-card)"
                    stroke="var(--border-hairline)"
                    strokeWidth="1"
                  />
                  <path
                    d="M276 62c14-10 28-11 40-3m-18-5c6-7 15-9 24-6"
                    fill="none"
                    stroke="var(--accent-jade)"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  <text
                    x="372"
                    y="62"
                    textAnchor="middle"
                    fill="var(--text-muted)"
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
                    rx="8"
                    fill="var(--bg-card)"
                    stroke="var(--border-hairline)"
                    strokeWidth="1.2"
                  />
                  <circle cx="514" cy="68" r="7" fill="none" stroke="var(--accent-gold)" strokeWidth="1.2" />
                  <circle cx="514" cy="68" r="2.2" fill="var(--accent-gold)" />
                  <text
                    x="564"
                    y="71"
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    fontSize="9.5"
                    fontWeight="600"
                    letterSpacing="1.5"
                  >
                    {t.floorplan.svgLabels.sommelier}
                  </text>
                </g>

                {/* Head Itamae Stage inside U-Counter */}
                <g>
                  <circle
                    cx="351"
                    cy="138"
                    r="22"
                    fill="var(--accent-gold-soft)"
                    stroke="var(--border-strong)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  {/* Itamae Emblem */}
                  <circle
                    cx="351"
                    cy="138"
                    r="14"
                    fill="var(--accent-vermilion-soft)"
                    stroke="var(--accent-vermilion)"
                    strokeWidth="1.5"
                  />
                  <text
                    x="351"
                    y="143"
                    textAnchor="middle"
                    fill="var(--accent-vermilion)"
                    fontSize="12.5"
                    fontFamily="'Noto Serif', Georgia, serif"
                    fontWeight="700"
                  >
                    板
                  </text>
                  <text
                    x="351"
                    y="173"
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
                    fontSize="11.5"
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
                    rx="4"
                    fill="var(--hinoki-wood-end)"
                    opacity="0.95"
                  />
                  {/* Subtle Yanagiba knife icon on board */}
                  <path
                    d="M322 207h56l8-3h-64z"
                    fill="#1a1714"
                    opacity="0.72"
                  />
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
                      stroke={isSel ? 'var(--accent-gold)' : 'var(--accent-gold-bright)'}
                      strokeWidth={isSel ? '1.8' : '1.2'}
                      strokeDasharray="4 4"
                      opacity={isSel ? 0.85 : 0.45}
                    />
                  );
                })}

                {/* Single-Slab Kiso Hinoki U-Counter */}
                <g>
                  <path
                    d="M 148 136 Q 148 130 154 130 L 190 130 Q 196 130 196 136 L 196 226 Q 196 230 200 230 L 502 230 Q 506 230 506 226 L 506 136 Q 506 130 512 130 L 548 130 Q 554 130 554 136 L 554 264 Q 554 278 540 278 L 162 278 Q 148 278 148 264 Z"
                    fill="url(#hinokiWoodGrad)"
                    stroke="var(--border-strong)"
                    strokeWidth="1.4"
                  />
                  {/* Subtle cedar grain highlight lines */}
                  <path
                    d="M170 250h362M176 266h350"
                    stroke="#0b0a09"
                    strokeOpacity="0.14"
                    strokeWidth="1"
                  />
                  <text
                    x="351"
                    y="258"
                    textAnchor="middle"
                    fill="#18130d"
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
                    rx="3"
                    fill="var(--bg-card)"
                    stroke="var(--border-strong)"
                    strokeWidth="1.2"
                  />
                  {[78, 126, 174, 222, 270, 318].map((yPos) => (
                    <line
                      key={yPos}
                      x1="644"
                      y1={yPos}
                      x2="654"
                      y2={yPos}
                      stroke="var(--border-strong)"
                      strokeWidth="1"
                    />
                  ))}
                  <text
                    x="636"
                    y="212"
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="8.5"
                    fontWeight="600"
                    letterSpacing="2"
                    transform="rotate(-90 636 212)"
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
                    rx="14"
                    fill={
                      isTatamiSelected
                        ? 'var(--accent-gold-soft)'
                        : isTatamiOccupied
                          ? 'var(--seat-occupied-fill)'
                          : 'var(--bg-card)'
                    }
                    stroke={
                      isTatamiSelected
                        ? 'var(--accent-gold)'
                        : hoveredSeatId === TATAMI_SEAT_ID && !isTatamiOccupied
                          ? 'var(--accent-gold-bright)'
                          : isTatamiOccupied
                            ? 'var(--seat-occupied-stroke)'
                            : 'var(--border-strong)'
                    }
                    strokeWidth={isTatamiSelected ? '2.6' : '1.5'}
                  />
                  <rect
                    x="678"
                    y="74"
                    width="156"
                    height="276"
                    rx="10"
                    fill="url(#tatamiGrid)"
                    opacity={isTatamiOccupied ? 0.45 : 0.9}
                  />
                  {/* Sunken Horigotatsu Low Table */}
                  <rect
                    x="722"
                    y="156"
                    width="68"
                    height="112"
                    rx="8"
                    fill="url(#hinokiWoodGrad)"
                    opacity={isTatamiOccupied ? 0.35 : 0.92}
                    stroke="var(--border-strong)"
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
                        rx="6"
                        fill={
                          isTatamiSelected
                            ? 'var(--accent-gold)'
                            : isTatamiOccupied
                              ? 'var(--seat-occupied-fill)'
                              : 'var(--seat-available-fill)'
                        }
                        stroke={
                          isTatamiSelected
                            ? 'var(--accent-vermilion)'
                            : isTatamiOccupied
                              ? 'var(--seat-occupied-stroke)'
                              : 'var(--seat-available-stroke)'
                        }
                        strokeWidth="1.4"
                      />
                      <text
                        x={cushion.x}
                        y={cushion.y + 3.5}
                        textAnchor="middle"
                        fill={
                          isTatamiSelected
                            ? 'var(--text-on-accent)'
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

                  {/* Status Pill inside Tatami */}
                  <rect
                    x="706"
                    y="306"
                    width="100"
                    height="24"
                    rx="12"
                    fill={
                      isTatamiSelected
                        ? 'var(--accent-gold)'
                        : isTatamiOccupied
                          ? 'var(--seat-occupied-fill)'
                          : 'var(--accent-jade-soft)'
                    }
                    stroke={
                      isTatamiSelected
                        ? 'var(--accent-gold)'
                        : isTatamiOccupied
                          ? 'var(--seat-occupied-stroke)'
                          : 'var(--accent-jade)'
                    }
                    strokeWidth="1"
                  />
                  <text
                    x="756"
                    y="321.5"
                    textAnchor="middle"
                    fill={
                      isTatamiSelected
                        ? 'var(--text-on-accent)'
                        : isTatamiOccupied
                          ? 'var(--text-muted)'
                          : 'var(--accent-jade)'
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
                      {/* Outer selection / prime ring */}
                      {isSelected && (
                        <circle
                          cx={seat.svgPos.x}
                          cy={seat.svgPos.y}
                          r="26"
                          fill="var(--accent-gold-soft)"
                          stroke="var(--accent-vermilion)"
                          strokeWidth="1.5"
                        />
                      )}
                      {isPrime && !isSelected && !isOccupied && (
                        <circle
                          cx={seat.svgPos.x}
                          cy={seat.svgPos.y}
                          r="25"
                          fill="none"
                          stroke="var(--accent-gold)"
                          strokeWidth="0.9"
                          strokeDasharray="2 3"
                          opacity="0.7"
                        />
                      )}

                      {/* Main Hinoki Stool Circle */}
                      <circle
                        cx={seat.svgPos.x}
                        cy={seat.svgPos.y}
                        r="20"
                        fill={
                          isSelected
                            ? 'var(--accent-gold)'
                            : isOccupied
                              ? 'var(--seat-occupied-fill)'
                              : 'var(--seat-available-fill)'
                        }
                        stroke={
                          isSelected
                            ? 'var(--accent-vermilion)'
                            : isHovered && !isOccupied
                              ? 'var(--accent-gold-bright)'
                              : isOccupied
                                ? 'var(--seat-occupied-stroke)'
                                : 'var(--seat-available-stroke)'
                        }
                        strokeWidth={isSelected || isHovered ? '2.4' : '1.6'}
                      />

                      {/* Occupied slash mark */}
                      {isOccupied && (
                        <line
                          x1={seat.svgPos.x - 12}
                          y1={seat.svgPos.y - 12}
                          x2={seat.svgPos.x + 12}
                          y2={seat.svgPos.y + 12}
                          stroke="var(--seat-occupied-stroke)"
                          strokeWidth="1.5"
                          opacity="0.7"
                        />
                      )}

                      {/* Seat Code */}
                      <text
                        x={seat.svgPos.x}
                        y={seat.svgPos.y + 4}
                        textAnchor="middle"
                        fill={
                          isSelected
                            ? 'var(--text-on-accent)'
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
                    y="382"
                    width="134"
                    height="20"
                    rx="4"
                    fill="var(--bg-card)"
                    stroke="var(--border-strong)"
                    strokeWidth="1.2"
                  />
                  <line x1="328" y1="382" x2="328" y2="394" stroke="var(--border-strong)" strokeWidth="1" />
                  <line x1="374" y1="382" x2="374" y2="394" stroke="var(--border-strong)" strokeWidth="1" />
                  <text
                    x="351"
                    y="395.5"
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="8.5"
                    fontWeight="600"
                    letterSpacing="2"
                  >
                    {t.floorplan.svgLabels.entrance}
                  </text>
                </g>
              </svg>
            </div>

            {/* Live hovered seat inspection ribbon */}
            <div
              className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              {hoveredSeat ? (
                <>
                  <div className="flex items-center gap-2">
                    <span
                      className="font-mono-num rounded-md px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--accent-gold-soft)',
                        color: 'var(--accent-gold-bright)',
                      }}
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

          {/* Right Telemetry Sidebar */}
          <div className="kuro-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-4">
            <div className="space-y-5">
              <div>
                <div
                  className="font-mono-num text-[11px] font-semibold tracking-[0.16em] uppercase"
                  style={{ color: 'var(--accent-gold)' }}
                >
                  {t.floorplan.telemetryTitle}
                </div>

                {/* Selected seats chips */}
                <div className="mt-3">
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {t.floorplan.selectedSeatsLabel}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {selectedSeatIds.length === 0 ? (
                      <span className="text-sm italic" style={{ color: 'var(--text-muted)' }}>
                        {t.floorplan.noneSelected}
                      </span>
                    ) : (
                      selectedSeatIds.map((id) => (
                        <span
                          key={id}
                          className="font-mono-num inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold"
                          style={{
                            borderColor: 'var(--accent-gold)',
                            backgroundColor: 'var(--accent-gold-soft)',
                            color: 'var(--accent-gold-bright)',
                          }}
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
                className="rounded-xl border p-3.5"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {t.floorplan.chefProximityLabel}
                  </span>
                  <span
                    className="font-mono-num text-sm font-semibold"
                    style={{ color: 'var(--accent-gold-bright)' }}
                  >
                    {proximity.averageScore}%
                  </span>
                </div>
                <div
                  className="mt-2 h-2 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${proximity.averageScore}%`,
                      backgroundColor:
                        proximity.averageScore >= 95
                          ? 'var(--accent-gold)'
                          : proximity.averageScore >= 80
                            ? 'var(--accent-hinoki)'
                            : 'var(--accent-jade)',
                    }}
                  />
                </div>
                <div className="mt-3">
                  <div
                    className="text-[10px] font-semibold tracking-[0.14em] uppercase"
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
                  className="flex items-start gap-2.5 rounded-xl border p-3.5 text-xs"
                  style={{
                    borderColor: 'var(--accent-jade)',
                    backgroundColor: 'var(--accent-jade-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{t.floorplan.statusReady}</span>
                </div>
              ) : (
                <div
                  className="space-y-2.5 rounded-xl border p-3.5 text-xs"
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
                      className="cursor-pointer rounded-lg border px-3 py-1.5 text-[11px] font-semibold"
                      style={{
                        borderColor: 'var(--accent-gold)',
                        backgroundColor: 'var(--accent-gold)',
                        color: 'var(--text-on-accent)',
                      }}
                    >
                      {lang === 'vi'
                        ? `Đổi số khách lên ${TATAMI_MIN_GUESTS} người`
                        : `Adjust Party to ${TATAMI_MIN_GUESTS} Guests`}
                    </button>
                  )}
                </div>
              )}

              {/* Orphan gap advisory */}
              {validation.valid && validation.orphanWarning && (
                <div
                  className="flex items-start gap-2 rounded-xl border p-3 text-xs"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{t.floorplan.orphanAdvisory}</span>
                </div>
              )}
            </div>

            {/* Step CTA */}
            <div className="mt-6 border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <a
                href="#menus"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-semibold tracking-[0.06em] uppercase transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: 'var(--accent-gold)',
                  color: 'var(--text-on-accent)',
                }}
              >
                <span>{t.floorplan.proceedToMenu}</span>
                <ArrowRightIcon className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
