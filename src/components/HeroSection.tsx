import React, { Suspense, lazy, memo, startTransition, useEffect, useState } from 'react';
import type { ActiveSeatHold } from '../engines/apiClient';
import {
  JUKUSEI_3D_MAX_DAY,
  JUKUSEI_3D_MIN_DAY,
  getHinokiSeatById,
  type HinokiSeatId,
  type HinokiSeatSnapshot,
  type JukuseiCourseState,
} from '../engines/hinoki3dEngine';
import {
  GINZA_CAMERA_PRESETS,
  MAIN_COUNTER_SEAT_IDS,
  getCourseTelemetryByOrder,
  getSeatAcousticProfile,
  type GinzaCameraMode,
  type GinzaLightingMood,
} from '../engines/omakaseWorkbenchEngine';
import {
  OMAKASE_ACTIVITY_PHASES,
  getOmakasePhaseSpec,
  type OmakaseActivityPhaseId,
} from '../engines/omakaseActivityDirector';
import {
  OMAKASE_TOUR_STOPS,
  getOmakaseTourStop,
  type OmakaseTourStopId,
} from '../engines/omakaseGuidedTour';
import { formatMoney, type CurrencyCode } from '../engines/pricing';
import type { Lang } from '../i18n/translations';
import {
  CloseIcon,
  CompassMapIcon,
  EyePovIcon,
  FlameSearIcon,
  LockSeatIcon,
  ResetSparkIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons';

const HinokiCounter3DStage = lazy(() =>
  import('./HinokiCounter3DStage').then((m) => ({ default: m.HinokiCounter3DStage }))
);

export interface HeroSectionProps {
  readonly lang: Lang;
  readonly currency: CurrencyCode;
  readonly cameraMode: GinzaCameraMode;
  readonly lightingMood: GinzaLightingMood;
  readonly activeSeatId: HinokiSeatId;
  readonly hoveredSeatId: HinokiSeatId | null;
  readonly seatSnapshots: readonly HinokiSeatSnapshot[];
  readonly activeCourseOrder: number;
  readonly agingDay: number;
  readonly searProgress: number;
  readonly courseState: JukuseiCourseState;
  readonly sakeTempC: number;
  readonly isZeroProofTea: boolean;
  readonly emberBurstNonce: number;
  readonly activityPhase: OmakaseActivityPhaseId;
  readonly activityAutoCycle: boolean;
  readonly tourActive: boolean;
  readonly tourStopIndex: number;
  readonly tourCommandNonce: number;
  readonly soundEnabled: boolean;
  readonly selectedWaveLabel: string;
  readonly liveSeatsAvailable: number;
  readonly partyTotalVnd: number;
  readonly activeHold: ActiveSeatHold | null;
  readonly onChangeCameraMode: (mode: GinzaCameraMode) => void;
  readonly onChangeLightingMood: (mood: GinzaLightingMood) => void;
  readonly onSelectActivityPhase: (phase: OmakaseActivityPhaseId) => void;
  readonly onToggleActivityAutoCycle: () => void;
  readonly onAutoAdvanceActivityPhase: (phase: OmakaseActivityPhaseId) => void;
  readonly onToggleTour: () => void;
  readonly onSelectTourStop: (stopIndex: number) => void;
  readonly onTourStopAutoChange: (stopIndex: number, stopId: OmakaseTourStopId) => void;
  readonly onTourCancel: () => void;
  readonly onToggleSound: () => void;
  readonly onSelectSeat: (seatId: HinokiSeatId) => void;
  readonly onHoverSeat: (seatId: HinokiSeatId | null) => void;
  readonly onSelectCourseOrder: (order: number) => void;
  readonly onChangeAgingDay: (day: number) => void;
  readonly onTriggerSear: () => void;
  readonly onResetSear: () => void;
  readonly onQuickLock72h: () => void;
  readonly onOpenComparator: () => void;
  readonly onOpenDossier: () => void;
  readonly onJumpSection: (id: string) => void;
}

function formatHoldRemaining(expiresAtMs: number, nowMs: number): string {
  const sec = Math.max(0, Math.floor((expiresAtMs - nowMs) / 1000));
  const hh = Math.floor(sec / 3600);
  const mm = Math.floor((sec % 3600) / 60);
  const ss = sec % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

const LIGHTING_BUTTONS: ReadonlyArray<{
  readonly id: GinzaLightingMood;
  readonly labelEn: string;
  readonly labelVi: string;
}> = [
  { id: 'ginza-service', labelEn: 'Ginza', labelVi: 'Ginza' },
  { id: 'candlelight', labelEn: 'Candle', labelVi: 'Nến' },
  { id: 'washi-daylight', labelEn: 'Washi', labelVi: 'Washi' },
];

export const HeroSection: React.FC<HeroSectionProps> = memo(({
  lang,
  currency,
  cameraMode,
  lightingMood,
  activeSeatId,
  hoveredSeatId,
  seatSnapshots,
  activeCourseOrder,
  agingDay,
  searProgress,
  courseState,
  sakeTempC,
  isZeroProofTea,
  emberBurstNonce,
  activityPhase,
  activityAutoCycle,
  tourActive,
  tourStopIndex,
  tourCommandNonce,
  soundEnabled,
  selectedWaveLabel,
  liveSeatsAvailable,
  partyTotalVnd,
  activeHold,
  onChangeCameraMode,
  onChangeLightingMood,
  onSelectActivityPhase,
  onToggleActivityAutoCycle,
  onAutoAdvanceActivityPhase,
  onToggleTour,
  onSelectTourStop,
  onTourStopAutoChange,
  onTourCancel,
  onToggleSound,
  onSelectSeat,
  onHoverSeat,
  onSelectCourseOrder,
  onChangeAgingDay,
  onTriggerSear,
  onResetSear,
  onQuickLock72h,
  onOpenComparator,
  onOpenDossier,
  onJumpSection,
}) => {
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const isVi = lang === 'vi';

  useEffect(() => {
    if (!activeHold) return undefined;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [activeHold]);

  const activeSeat = getHinokiSeatById(activeSeatId);
  const acoustics = getSeatAcousticProfile(activeSeatId);
  const activeCourse = getCourseTelemetryByOrder(activeCourseOrder);
  const activePhaseSpec = getOmakasePhaseSpec(activityPhase);
  const activeTourStop = getOmakaseTourStop(tourStopIndex);
  const seatStatusMap = new Map(seatSnapshots.map((s) => [s.seat.id, s.status]));

  const stepCourse = (delta: number) => {
    const next = ((activeCourseOrder - 1 + delta + 18) % 18) + 1;
    onSelectCourseOrder(next);
  };

  return (
    <section
      id="top"
      className="no-print relative w-full overflow-hidden border-b"
      style={{
        backgroundColor: '#14100C',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* PERSISTENT 3D GINZA HINOKI COUNTER SANCTUARY + DOCKED RIGHT INSPECTOR (>= 78% x 844px at 1440x900) */}
      <div
        className="flex w-full flex-col lg:h-[calc(100vh-56px)] lg:min-h-[660px] lg:max-h-[844px] lg:flex-row"
        data-testid="hero-workbench-row"
      >
        <div
          className="relative h-[440px] w-full sm:h-[560px] lg:h-full lg:min-w-0 lg:flex-1"
          data-testid="hero-3d-stage-shell"
        >
        <Suspense
          fallback={
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#14100C] text-[#D4B483]">
              <div className="font-jp-serif text-xl tracking-[0.28em]">木曽檜・銀座懐石</div>
              <div className="font-mono-num mt-2 text-xs tracking-[0.18em] text-[#EDE4D6] uppercase">
                {isVi
                  ? 'KHỞI TẠO KHÔNG GIAN 3D QUẦY HINOKI GINZA...'
                  : 'INITIALIZING 3D GINZA HINOKI COUNTER SANCTUARY...'}
              </div>
            </div>
          }
        >
          <HinokiCounter3DStage
            lang={lang}
            cameraMode={cameraMode}
            lightingMood={lightingMood}
            activeSeatId={activeSeatId}
            hoveredSeatId={hoveredSeatId}
            seatSnapshots={seatSnapshots}
            courseState={courseState}
            platingStyle={activeCourse.platingStyle}
            steamIntensity={activeCourse.steamIntensity}
            sakeTempC={sakeTempC}
            isZeroProofTea={isZeroProofTea}
            emberBurstNonce={emberBurstNonce}
            activityPhase={activityPhase}
            activityAutoCycle={activityAutoCycle}
            tourActive={tourActive}
            tourStopIndex={tourStopIndex}
            tourCommandNonce={tourCommandNonce}
            onSelectSeat={(seatId) => {
              onSelectSeat(seatId);
            }}
            onHoverSeat={onHoverSeat}
            onClickHeroPlate={() => onChangeCameraMode('macro-plate')}
            onResetCamera={() => onChangeCameraMode('master-wide')}
            onActivityPhaseAutoChange={onAutoAdvanceActivityPhase}
            onTourStopAutoChange={onTourStopAutoChange}
            onTourCancel={onTourCancel}
          />
        </Suspense>

        {/* Unified Top HUD Strip: Left Telemetry Pill + Right Omakase Counter Living Course Bar */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-start justify-between gap-2">
          <div className="flex max-w-full flex-col items-start gap-1.5 sm:max-w-[420px]">
            <div className="kuro-hud-glass pointer-events-auto inline-flex max-w-full items-center gap-2 border px-2.5 py-1">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#7AB896]" />
              <span className="font-mono-num truncate text-[9.5px] font-semibold tracking-[0.11em] text-[#F6F1E7] uppercase sm:whitespace-nowrap">
                {isVi
                  ? `QUẦY HINOKI · ${liveSeatsAvailable}/14 MỞ · ${
                      lightingMood === 'candlelight'
                        ? 'ÁNH NẾN'
                        : lightingMood === 'washi-daylight'
                          ? 'WASHI'
                          : 'GINZA 18:00'
                    } · ${tourActive ? `TOUR ${activeTourStop.indexTag}/04` : cameraMode.replace('-', ' ')}`
                  : `KISO HINOKI · ${liveSeatsAvailable}/14 OPEN · ${
                      lightingMood === 'candlelight'
                        ? 'CANDLELIGHT'
                        : lightingMood === 'washi-daylight'
                          ? 'WASHI DAY'
                          : 'GINZA 18:00'
                    } · ${tourActive ? `TOUR ${activeTourStop.indexTag}/04` : cameraMode.replace('-', ' ')}`}
              </span>
            </div>
            {tourActive ? (
              <div
                data-testid="guided-tour-banner"
                className="kuro-hud-glass pointer-events-auto inline-flex max-w-full flex-wrap items-center gap-1.5 border px-2.5 py-1"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4B483]" />
                <span className="font-mono-num truncate text-[9.5px] font-semibold tracking-[0.06em] text-[#F6F1E7]">
                  {isVi ? activeTourStop.labelVi : activeTourStop.labelEn}
                </span>
                <div className="hidden items-center gap-1 sm:inline-flex" role="group" aria-label="Tour stops">
                  {OMAKASE_TOUR_STOPS.map((stop, idx) => {
                    const isCurStop = idx === tourStopIndex;
                    return (
                      <button
                        key={stop.id}
                        type="button"
                        data-testid={`tour-stop-${stop.indexTag}`}
                        aria-pressed={isCurStop}
                        onClick={() => onSelectTourStop(idx)}
                        className="font-mono-num cursor-pointer border px-1.5 py-0.5 text-[9px] font-semibold transition-colors"
                        style={
                          isCurStop
                            ? { borderColor: '#F6F1E7', backgroundColor: '#B83B2A', color: '#F6F1E7' }
                            : { borderColor: 'rgba(212,180,131,0.34)', color: '#E6CCA2' }
                        }
                      >
                        {stop.indexTag}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={onTourCancel}
                  aria-label={isVi ? 'Dừng Tour 3D' : 'Exit Guided Tour'}
                  className="inline-flex h-4 w-4 cursor-pointer items-center justify-center text-[#CFC4B4] hover:text-[#F6F1E7]"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div className="kuro-hud-glass pointer-events-auto hidden items-center gap-2 border px-2.5 py-1 sm:inline-flex">
                <span className="font-jp-serif shrink-0 whitespace-nowrap text-xs text-[#D4B483]">
                  {activeCourse.nameJp}
                </span>
                <span className="whitespace-nowrap text-[10px] font-medium text-[#EFE6D8]">
                  {String(activeCourse.order).padStart(2, '0')}/18 ·{' '}
                  {isVi ? activeCourse.nameVi : activeCourse.nameEn}
                </span>
                <span className="font-mono-num hidden whitespace-nowrap text-[9px] text-[#C8BA9F] xl:inline">
                  · {selectedWaveLabel}
                </span>
              </div>
            )}
          </div>

          {/* Omakase Counter Living Course Bar (4 Interactive Phases + Auto-Cycle Toggle) */}
          <div
            data-testid="living-course-director-bar"
            className="kuro-hud-glass pointer-events-auto flex max-w-full flex-col gap-1 border px-2 py-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: activePhaseSpec.accentHex }}
                />
                <span className="font-jp-serif text-[11px] text-[#D4B483]">
                  {activePhaseSpec.kanji}
                </span>
                <span className="font-mono-num truncate text-[9px] font-semibold tracking-[0.12em] text-[#E6CCA2] uppercase">
                  {isVi ? 'ITAMAE KENJI · QUẦY SỐNG' : 'ITAMAE KENJI · LIVE COUNTER'}
                </span>
              </div>
              <span className="font-mono-num hidden text-[8.5px] tracking-[0.08em] text-[#C8BA9F] sm:inline">
                0{activePhaseSpec.order}/04 · {isVi ? activePhaseSpec.labelVi : activePhaseSpec.labelEn}
              </span>
            </div>
            <div
              className="flex flex-wrap items-center gap-1"
              role="group"
              aria-label={isVi ? 'Nhịp trình diễn quầy Omakase' : 'Omakase living counter course phases'}
            >
              {OMAKASE_ACTIVITY_PHASES.map((phase) => {
                const isActive = phase.id === activityPhase;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    data-testid={`living-phase-${phase.id}`}
                    aria-pressed={isActive}
                    onClick={() => onSelectActivityPhase(phase.id)}
                    className="font-mono-num cursor-pointer border px-2 py-0.5 text-[9.5px] font-semibold tracking-[0.05em] uppercase transition-colors"
                    style={
                      isActive
                        ? {
                            borderColor: '#F6F1E7',
                            backgroundColor: '#B83B2A',
                            color: '#F6F1E7',
                          }
                        : {
                            borderColor: 'rgba(212,180,131,0.3)',
                            backgroundColor: 'rgba(255,255,255,0.04)',
                            color: '#EDE4D6',
                          }
                    }
                  >
                    {isVi ? phase.shortVi : phase.shortEn}
                  </button>
                );
              })}
              <button
                type="button"
                data-testid="living-phase-auto-toggle"
                aria-pressed={activityAutoCycle}
                onClick={onToggleActivityAutoCycle}
                className="font-mono-num inline-flex cursor-pointer items-center gap-1 border px-2 py-0.5 text-[9.5px] font-semibold tracking-[0.06em] uppercase transition-colors"
                style={
                  activityAutoCycle
                    ? {
                        borderColor: '#7AB896',
                        backgroundColor: 'rgba(122,184,150,0.18)',
                        color: '#D9F5E5',
                      }
                    : {
                        borderColor: 'rgba(212,180,131,0.28)',
                        backgroundColor: 'rgba(255,255,255,0.03)',
                        color: '#B9AE9D',
                      }
                }
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: activityAutoCycle ? '#7AB896' : '#7D7469' }}
                />
                <span>{isVi ? 'Tự Động' : 'Auto'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* SLIM BOTTOM CAMERA / TOUR / SOUND / LIGHTING / COURSE PROGRESSION DOCK */}
        <div
          className="kuro-hud-glass absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center justify-between gap-1.5 border px-2.5 py-2"
          data-testid="hero-bottom-dock"
        >
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Camera modes">
            {GINZA_CAMERA_PRESETS.map((preset) => {
              const active = !tourActive && preset.id === cameraMode;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`cam-${preset.id}`}
                  onClick={() => {
                    onChangeCameraMode(preset.id);
                    if (preset.id === 'candlelight') {
                      onChangeLightingMood('candlelight');
                    } else if (lightingMood === 'candlelight' && preset.id === 'master-wide') {
                      onChangeLightingMood('ginza-service');
                    }
                  }}
                  aria-pressed={active}
                  className="font-mono-num cursor-pointer border px-1.5 py-1 text-[9.5px] font-semibold tracking-[0.05em] uppercase transition-colors"
                  style={
                    active
                      ? { borderColor: '#F6F1E7', backgroundColor: '#B83B2A', color: '#F6F1E7' }
                      : { borderColor: 'rgba(212,180,131,0.3)', backgroundColor: 'rgba(255,255,255,0.04)', color: '#EDE4D6' }
                  }
                >
                  {isVi ? preset.shortVi : preset.shortEn}
                </button>
              );
            })}
          </div>

          {/* Wave 19F Bilingual 4-Stop Guided Tour & Opt-In Web Audio Foley Pills */}
          <div
            className="flex flex-wrap items-center gap-1"
            role="group"
            aria-label={isVi ? 'Tour 3D và Âm Thanh Ginza' : 'Guided Tour and Ginza Sound'}
          >
            <button
              type="button"
              data-testid="guided-tour-toggle"
              aria-pressed={tourActive}
              onClick={onToggleTour}
              className="font-mono-num inline-flex cursor-pointer items-center gap-1 whitespace-nowrap border px-2 py-1 text-[9.5px] font-semibold tracking-[0.06em] uppercase transition-colors"
              style={
                tourActive
                  ? {
                      borderColor: '#D4B483',
                      backgroundColor: 'rgba(212,180,131,0.24)',
                      color: '#F6F1E7',
                    }
                  : {
                      borderColor: 'rgba(212,180,131,0.42)',
                      backgroundColor: 'rgba(255,255,255,0.05)',
                      color: '#E6CCA2',
                    }
              }
            >
              <CompassMapIcon className="h-3 w-3 shrink-0" />
              <span>
                {tourActive
                  ? `Tour ${activeTourStop.indexTag}/04`
                  : isVi
                    ? 'Tour 3D'
                    : 'Tour'}
              </span>
            </button>
            <button
              type="button"
              data-testid="sound-foley-toggle"
              aria-pressed={soundEnabled}
              onClick={onToggleSound}
              className="font-mono-num inline-flex cursor-pointer items-center gap-1 whitespace-nowrap border px-2 py-1 text-[9.5px] font-semibold tracking-[0.06em] uppercase transition-colors"
              style={
                soundEnabled
                  ? {
                      borderColor: '#7AB896',
                      backgroundColor: 'rgba(122,184,150,0.2)',
                      color: '#D9F5E5',
                    }
                  : {
                      borderColor: 'rgba(212,180,131,0.32)',
                      backgroundColor: 'rgba(255,255,255,0.04)',
                      color: '#CFC4B4',
                    }
              }
            >
              {soundEnabled ? (
                <VolumeOnIcon className="h-3 w-3 shrink-0" />
              ) : (
                <VolumeOffIcon className="h-3 w-3 shrink-0" />
              )}
              <span>
                {isVi
                  ? soundEnabled
                    ? 'Âm Thanh: BẬT'
                    : 'Âm Thanh: TẮT'
                  : soundEnabled
                    ? 'Sound: ON'
                    : 'Sound: OFF'}
              </span>
            </button>
          </div>

          <div className="hidden items-center gap-1 xl:flex" role="group" aria-label="Lighting mood">
            {LIGHTING_BUTTONS.map((btn) => {
              const active = btn.id === lightingMood;
              return (
                <button
                  key={btn.id}
                  type="button"
                  data-testid={`mood-${btn.id}`}
                  onClick={() => onChangeLightingMood(btn.id)}
                  aria-pressed={active}
                  className="font-mono-num cursor-pointer border px-1.5 py-1 text-[9.5px] font-semibold tracking-[0.05em] uppercase transition-colors"
                  style={
                    active
                      ? { borderColor: '#D4B483', backgroundColor: '#D4B483', color: '#14100C' }
                      : { borderColor: 'rgba(212,180,131,0.28)', color: '#DFD4C4' }
                  }
                >
                  {isVi ? btn.labelVi : btn.labelEn}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepCourse(-1)}
              aria-label="Previous course"
              className="font-mono-num flex h-7 w-7 cursor-pointer items-center justify-center border border-[#D4B483]/40 text-xs font-bold text-[#F6F1E7] hover:border-[#D4B483]"
            >
              &lt;
            </button>
            <button
              type="button"
              onClick={() => onJumpSection('kaiseki-builder')}
              className="font-mono-num cursor-pointer border border-[#D4B483]/35 bg-[#1B1713] px-2.5 py-1 text-[9.5px] font-semibold tracking-[0.08em] text-[#F6F1E7] uppercase hover:border-[#D4B483]"
            >
              C{String(activeCourse.order).padStart(2, '0')}/18 · {activeCourse.shortLabel}
            </button>
            <button
              type="button"
              onClick={() => stepCourse(1)}
              aria-label="Next course"
              className="font-mono-num flex h-7 w-7 cursor-pointer items-center justify-center border border-[#D4B483]/40 text-xs font-bold text-[#F6F1E7] hover:border-[#D4B483]"
            >
              &gt;
            </button>
          </div>
        </div>
        </div>

        {/* DOCKED COLLAPSIBLE RIGHT OBSIDIAN INSPECTOR RAIL (314px beside 3D stage, >= 10:1 Contrast) */}
        <aside
          aria-label={isVi ? 'Bảng điều khiển quầy Hinoki 3D' : '3D Hinoki Sanctuary Inspector'}
          className={`hidden shrink-0 flex-col overflow-hidden border-l bg-[#13100D] text-[#F6F1E7] transition-all duration-200 lg:flex ${
            railCollapsed ? 'w-11' : 'w-[314px]'
          }`}
          style={{ borderColor: 'rgba(212, 180, 131, 0.28)' }}
          data-testid="hero-inspector-rail"
        >
          {railCollapsed ? (
            <div className="flex flex-col items-center gap-3 py-2.5">
              <button
                type="button"
                onClick={() => setRailCollapsed(false)}
                aria-label="Expand Inspector"
                className="font-mono-num flex h-7 w-7 cursor-pointer items-center justify-center border border-[#D4B483]/50 text-xs font-bold text-[#D4B483]"
              >
                &lt;
              </button>
              <span
                className="font-mono-num text-[10px] font-bold tracking-[0.18em] text-[#F6F1E7]"
                style={{ writingMode: 'vertical-rl' }}
              >
                {activeSeatId} · C{String(activeCourse.order).padStart(2, '0')}
              </span>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-[#D4B483]/20 overflow-y-auto p-3 text-xs">
              {/* Inspector Header */}
              <div className="flex items-center justify-between gap-2 pb-2.5">
                <div>
                  <div className="font-mono-num text-[9px] font-semibold tracking-[0.16em] text-[#D4B483] uppercase">
                    {isVi ? 'TRẠM ĐIỀU KHIỂN QUẦY 3D' : '3D COUNTER INSPECTOR'}
                  </div>
                  <div className="font-serif-display text-lg font-semibold text-[#F6F1E7]">
                    {activeSeat.id} · {isVi ? activeSeat.wingLabelVi : activeSeat.wingLabelEn}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRailCollapsed(true)}
                  aria-label="Collapse Inspector"
                  className="font-mono-num flex h-7 w-7 cursor-pointer items-center justify-center border border-[#D4B483]/40 text-xs text-[#E6CCA2] hover:border-[#D4B483]"
                >
                  &gt;
                </button>
              </div>

              {/* 10-Seat Hinoki Counter Quick Raycast Matrix */}
              <div className="py-2.5">
                <div className="mb-1.5 flex items-center justify-between text-[9.5px] font-semibold tracking-[0.12em] text-[#E6CCA2] uppercase">
                  <span>{isVi ? '10 GHẾ QUẦY HINOKI (NHẤP ĐỂ ĐỔI POV)' : '10 HINOKI STOOLS (CLICK FOR POV)'}</span>
                  <span className="font-mono-num text-[#F6F1E7]">{acoustics.chefDistanceM}m</span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {MAIN_COUNTER_SEAT_IDS.map((sid) => {
                    const st = seatStatusMap.get(sid) ?? 'Available';
                    const isCur = sid === activeSeatId;
                    return (
                      <button
                        key={sid}
                        type="button"
                        data-testid={`hero-seat-${sid}`}
                        onClick={() => onSelectSeat(sid)}
                        className="font-mono-num cursor-pointer border py-1 text-[10px] font-semibold transition-colors"
                        style={
                          isCur
                            ? { borderColor: '#F6F1E7', backgroundColor: '#B83B2A', color: '#F6F1E7' }
                            : st === 'Reserved'
                              ? { borderColor: 'rgba(155,143,126,0.28)', backgroundColor: 'rgba(20,17,14,0.8)', color: '#7D7469' }
                              : st === 'Selected'
                                ? { borderColor: '#D4B483', backgroundColor: 'rgba(212,180,131,0.26)', color: '#F6F1E7' }
                                : { borderColor: 'rgba(212,180,131,0.28)', backgroundColor: 'rgba(255,255,255,0.04)', color: '#E8DFD1' }
                        }
                      >
                        {sid}
                      </button>
                    );
                  })}
                </div>

                {/* Live Seat Telemetry Strip */}
                <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                  <div className="border border-[#D4B483]/25 bg-[#1B1713]/90 px-1.5 py-1">
                    <div className="font-mono-num text-[8.5px] text-[#CFC3B2] uppercase">
                      {isVi ? 'Tầm Nhìn' : 'Sightline'}
                    </div>
                    <div className="font-mono-num text-xs font-bold text-[#F6F1E7]">
                      {acoustics.bladeSightlinePct}%
                    </div>
                  </div>
                  <div className="border border-[#D4B483]/25 bg-[#1B1713]/90 px-1.5 py-1">
                    <div className="font-mono-num text-[8.5px] text-[#CFC3B2] uppercase">
                      {isVi ? 'Âm Học' : 'Acoustics'}
                    </div>
                    <div className="font-mono-num text-xs font-bold text-[#7AB896]">
                      {acoustics.ambientDb} dB
                    </div>
                  </div>
                  <div className="border border-[#D4B483]/25 bg-[#1B1713]/90 px-1.5 py-1">
                    <div className="font-mono-num text-[8.5px] text-[#CFC3B2] uppercase">
                      {isVi ? 'Gần Bếp' : 'Chef Dist'}
                    </div>
                    <div className="font-mono-num text-xs font-bold text-[#E6CCA2]">
                      {acoustics.chefDistanceM}m
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onChangeCameraMode('seat-pov')}
                  className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 border border-[#D4B483]/45 bg-[#D4B483]/14 py-1.5 text-[10px] font-semibold tracking-[0.1em] text-[#F6F1E7] uppercase transition-colors hover:bg-[#D4B483]/24"
                >
                  <EyePovIcon className="h-3.5 w-3.5 text-[#D4B483]" />
                  <span>
                    {isVi ? `Vào Góc Ngồi Thực Tế ${activeSeatId}` : `Enter ${activeSeatId} Seat POV`}
                  </span>
                </button>
              </div>

              {/* Active 3D Sculpted Course & Jukusei / Binchotan Controls */}
              <div className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[9px] font-semibold tracking-[0.14em] text-[#D4B483] uppercase">
                    {isVi ? `MÓN ${activeCourse.order}/18 TRÊN ĐĨA 3D` : `COURSE ${activeCourse.order}/18 ON STAGE`}
                  </span>
                  <span className="font-mono-num text-[9.5px] text-[#9EE2BE]">
                    {courseState.impMgPer100g} mg IMP
                  </span>
                </div>
                <div className="mt-1 font-serif-display text-base font-semibold leading-tight text-[#F6F1E7]">
                  {isVi ? activeCourse.nameVi : activeCourse.nameEn}
                </div>

                {/* Jukusei Dry-Aging Slider */}
                <div className="mt-2">
                  <div className="mb-1 flex items-center justify-between font-mono-num text-[9.5px] text-[#DDD2C2]">
                    <span>{isVi ? 'Ủ Khô Jukusei' : 'Jukusei Aging'}</span>
                    <span className="font-semibold text-[#E6CCA2]">
                      Day {agingDay} · {isVi ? courseState.phaseLabelVi : courseState.phaseLabelEn}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={isVi ? 'Ngày ủ khô Jukusei' : 'Jukusei Dry-Aging Day'}
                    min={JUKUSEI_3D_MIN_DAY}
                    max={JUKUSEI_3D_MAX_DAY}
                    step={1}
                    value={agingDay}
                    onChange={(e) => {
                      const nextDay = Number(e.target.value);
                      startTransition(() => onChangeAgingDay(nextDay));
                    }}
                    className="kuro-slider"
                  />
                </div>

                {/* Interactive Binchotan Torch Sear Trigger */}
                <div className="mt-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="binchotan-sear-btn"
                    onClick={onTriggerSear}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 border border-[#B83B2A] bg-[#B83B2A]/90 px-2.5 py-1.5 text-[10px] font-semibold tracking-[0.1em] text-[#F6F1E7] uppercase transition-opacity hover:opacity-95"
                  >
                    <FlameSearIcon className="h-3.5 w-3.5" />
                    <span>
                      {isVi ? 'Khò Than Binchōtan' : 'Binchōtan Sear'} ({Math.round(searProgress * 100)}%)
                    </span>
                  </button>
                  {searProgress > 0 && (
                    <button
                      type="button"
                      onClick={onResetSear}
                      aria-label="Reset sear"
                      className="flex h-7 w-7 cursor-pointer items-center justify-center border border-[#D4B483]/40 text-[#E6CCA2]"
                    >
                      <ResetSparkIcon className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* 72-Hour Seat Hold & Action CTAs */}
              <div className="pt-2.5">
                <div className="mb-2 flex items-center justify-between text-[10px]">
                  <span className="text-[#D4C8B8]">
                    {isVi ? 'Ước Tính Bàn (Gồm Thuế)' : 'Est. Evening Total'}
                  </span>
                  <span className="font-mono-num font-bold text-[#F6F1E7]">
                    {formatMoney(partyTotalVnd, currency)}
                  </span>
                </div>

                {activeHold ? (
                  <div className="mb-2 border border-[#7AB896]/60 bg-[#7AB896]/15 px-2.5 py-1.5">
                    <div className="flex items-center justify-between font-mono-num text-[9.5px] font-semibold text-[#9EE2BE]">
                      <span>72H HOLD · {activeHold.seatIds.join('+')}</span>
                      <span>{formatHoldRemaining(activeHold.expiresAtMs, nowMs)}</span>
                    </div>
                    <div className="font-mono-num mt-0.5 text-[9px] text-[#EFE6D8]">
                      {activeHold.confirmationCode}
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    data-testid="hero-lock-72h-btn"
                    onClick={onQuickLock72h}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 border border-[#D4B483] bg-[#D4B483] py-1.5 text-[10px] font-bold tracking-[0.11em] text-[#14100C] uppercase transition-opacity hover:opacity-90"
                  >
                    <LockSeatIcon className="h-3.5 w-3.5" />
                    <span>
                      {isVi ? 'Khóa Giữ Ghế 72h (409 Guard)' : 'Lock 72h Seat Hold (409)'}
                    </span>
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={onOpenComparator}
                      className="cursor-pointer border border-[#D4B483]/40 bg-[#1B1713] py-1.5 text-[9.5px] font-semibold tracking-[0.08em] text-[#F6F1E7] uppercase hover:border-[#D4B483]"
                    >
                      {isVi ? 'So Sánh 3×3' : 'Compare 3×3'}
                    </button>
                    <button
                      type="button"
                      onClick={onOpenDossier}
                      className="cursor-pointer border border-[#D4B483]/40 bg-[#1B1713] py-1.5 text-[9.5px] font-semibold tracking-[0.08em] text-[#E6CCA2] uppercase hover:border-[#D4B483]"
                    >
                      {isVi ? 'In Thực Đơn A4' : 'A4 Calligraphy'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile-Only Compact Controls Drawer below 3D Hero (0px horizontal overflow at 390px) */}
      <div
        className="border-t px-4 py-3 lg:hidden"
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-num text-[10px] font-semibold tracking-[0.14em] text-[var(--accent-hinoki-deep)] uppercase">
              {activeSeatId} · {acoustics.chefDistanceM}m · {acoustics.ambientDb} dB
            </div>
            <div className="font-serif-display text-lg font-semibold text-[var(--text-primary)]">
              {isVi ? activeCourse.nameVi : activeCourse.nameEn}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTriggerSear}
              className="border border-[#B83B2A] bg-[#B83B2A] px-2.5 py-1.5 text-[10px] font-semibold text-[#F6F1E7] uppercase"
            >
              {isVi ? 'Khò Than' : 'Sear'}
            </button>
            <button
              type="button"
              onClick={onQuickLock72h}
              className="border border-[#D4B483] bg-[#D4B483] px-2.5 py-1.5 text-[10px] font-bold text-[#14100C] uppercase"
            >
              {isVi ? 'Giữ 72h' : '72h Hold'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
});
