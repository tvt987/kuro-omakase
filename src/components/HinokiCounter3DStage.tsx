import React, { memo, useEffect, useRef, useState } from 'react';
import {
  createGinzaSanctuary3D,
  type GinzaSanctuaryController,
  type GinzaSanctuarySyncState,
} from '../engines/ginzaSanctuary3d';
import type { HinokiSeatId, HinokiSeatSnapshot, JukuseiCourseState } from '../engines/hinoki3dEngine';
import type {
  GinzaCameraMode,
  GinzaLightingMood,
  PlatingVisualStyle,
} from '../engines/omakaseWorkbenchEngine';
import type { OmakaseActivityPhaseId } from '../engines/omakaseActivityDirector';
import type { OmakaseTourStopId } from '../engines/omakaseGuidedTour';
import {
  WAVE9_STAGE_CONTROL_EVENT,
  type Wave9StageControlDetail,
} from '../engines/wave9Studio';
import type { Lang } from '../i18n/translations';

export interface HinokiCounter3DStageProps {
  readonly lang: Lang;
  readonly cameraMode: GinzaCameraMode;
  readonly lightingMood: GinzaLightingMood;
  readonly activeSeatId: HinokiSeatId;
  readonly hoveredSeatId: HinokiSeatId | null;
  readonly seatSnapshots: readonly HinokiSeatSnapshot[];
  readonly courseState: JukuseiCourseState;
  readonly platingStyle: PlatingVisualStyle;
  readonly steamIntensity: number;
  readonly sakeTempC: number;
  readonly isZeroProofTea: boolean;
  readonly emberBurstNonce: number;
  readonly activityPhase: OmakaseActivityPhaseId;
  readonly activityAutoCycle: boolean;
  readonly tourActive: boolean;
  readonly tourStopIndex: number;
  readonly tourCommandNonce: number;
  readonly onSelectSeat: (seatId: HinokiSeatId) => void;
  readonly onHoverSeat: (seatId: HinokiSeatId | null) => void;
  readonly onClickHeroPlate: () => void;
  readonly onResetCamera: () => void;
  readonly onActivityPhaseAutoChange?: (phase: OmakaseActivityPhaseId) => void;
  readonly onTourStopAutoChange?: (stopIndex: number, stopId: OmakaseTourStopId) => void;
  readonly onTourCancel?: () => void;
}

export const HinokiCounter3DStage: React.FC<HinokiCounter3DStageProps> = memo(({
  lang,
  cameraMode,
  lightingMood,
  activeSeatId,
  hoveredSeatId,
  seatSnapshots,
  courseState,
  platingStyle,
  steamIntensity,
  sakeTempC,
  isZeroProofTea,
  emberBurstNonce,
  activityPhase,
  activityAutoCycle,
  tourActive,
  tourStopIndex,
  tourCommandNonce,
  onSelectSeat,
  onHoverSeat,
  onClickHeroPlate,
  onResetCamera,
  onActivityPhaseAutoChange,
  onTourStopAutoChange,
  onTourCancel,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<GinzaSanctuaryController | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const callbacksRef = useRef({
    onSelectSeat,
    onHoverSeat,
    onClickHeroPlate,
    onResetCamera,
    onActivityPhaseAutoChange,
    onTourStopAutoChange,
    onTourCancel,
  });
  callbacksRef.current = {
    onSelectSeat,
    onHoverSeat,
    onClickHeroPlate,
    onResetCamera,
    onActivityPhaseAutoChange,
    onTourStopAutoChange,
    onTourCancel,
  };

  const latestSyncRef = useRef<GinzaSanctuarySyncState>({
    cameraMode,
    lightingMood,
    activeSeatId,
    hoveredSeatId,
    seatSnapshots,
    courseState,
    platingStyle,
    steamIntensity,
    sakeTempC,
    isZeroProofTea,
    isPaused,
    activityPhase,
    activityAutoCycle,
    tourActive,
    tourStopIndex,
    tourCommandNonce,
  });
  latestSyncRef.current = {
    cameraMode,
    lightingMood,
    activeSeatId,
    hoveredSeatId,
    seatSnapshots,
    courseState,
    platingStyle,
    steamIntensity,
    sakeTempC,
    isZeroProofTea,
    isPaused,
    activityPhase,
    activityAutoCycle,
    tourActive,
    tourStopIndex,
    tourCommandNonce,
  };

  // Mount Three.js Ginza Sanctuary ONCE — NEVER unmounts across workbench/drawer switches!
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let controller: GinzaSanctuaryController | null = null;
    try {
      controller = createGinzaSanctuary3D(container, latestSyncRef.current, {
        onSelectSeat: (id) => callbacksRef.current.onSelectSeat(id),
        onHoverSeat: (id) => callbacksRef.current.onHoverSeat(id),
        onClickHeroPlate: () => callbacksRef.current.onClickHeroPlate(),
        onActivityPhaseChange: (phase) => callbacksRef.current.onActivityPhaseAutoChange?.(phase),
        onTourStopChange: (stopIdx, stopId) =>
          callbacksRef.current.onTourStopAutoChange?.(stopIdx, stopId),
        onTourCancel: () => callbacksRef.current.onTourCancel?.(),
      });
      controllerRef.current = controller;
    } catch {
      setWebglFallback(true);
    }

    return () => {
      controller?.dispose();
      controllerRef.current = null;
    };
  }, []);

  // Sync live state updates into the persistent WebGL stage cleanly
  useEffect(() => {
    controllerRef.current?.syncState({
      cameraMode,
      lightingMood,
      activeSeatId,
      hoveredSeatId,
      seatSnapshots,
      courseState,
      platingStyle,
      steamIntensity,
      sakeTempC,
      isZeroProofTea,
      isPaused,
      activityPhase,
      activityAutoCycle,
      tourActive,
      tourStopIndex,
      tourCommandNonce,
    });
  }, [
    cameraMode,
    lightingMood,
    activeSeatId,
    hoveredSeatId,
    seatSnapshots,
    courseState,
    platingStyle,
    steamIntensity,
    sakeTempC,
    isZeroProofTea,
    isPaused,
    activityPhase,
    activityAutoCycle,
    tourActive,
    tourStopIndex,
    tourCommandNonce,
  ]);

  // Trigger interactive Binchotan ember bursts whenever user triggers torch sear
  useEffect(() => {
    if (emberBurstNonce > 0) {
      controllerRef.current?.triggerEmberBurst(emberBurstNonce * 7919);
    }
  }, [emberBurstNonce]);

  // Keyboard studio shortcuts (Space = Pause/Play, R = Reset Camera)
  useEffect(() => {
    const onControl = (ev: Event) => {
      const detail = (ev as CustomEvent<Wave9StageControlDetail>).detail;
      if (!detail) return;
      if (detail.action === 'toggle-pause') {
        setIsPaused((prev) => !prev);
      } else if (detail.action === 'reset-camera') {
        controllerRef.current?.resetOrbit();
        callbacksRef.current.onResetCamera();
      }
    };
    window.addEventListener(WAVE9_STAGE_CONTROL_EVENT, onControl);
    return () => window.removeEventListener(WAVE9_STAGE_CONTROL_EVENT, onControl);
  }, []);

  if (webglFallback) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
        style={{ backgroundColor: '#171310', color: '#F6F1E7' }}
      >
        <div className="font-jp-serif text-lg tracking-[0.26em] text-[#D4B483]">
          木曽檜・銀座懐石
        </div>
        <div className="font-mono-num mt-2 text-xs tracking-[0.14em] text-[#CDC2B2] uppercase">
          {lang === 'vi'
            ? 'Khởi tạo chế độ dự phòng WebGL cho Quầy Hinoki 3D'
            : 'WebGL fallback active for 3D Ginza Hinoki Sanctuary'}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="ginza-3d-canvas-host"
      className="relative h-full w-full overflow-hidden select-none"
      style={{ backgroundColor: '#191410' }}
      aria-label={
        lang === 'vi'
          ? 'Không gian 3D Quầy Gỗ Kiso Hinoki Kuro Omakase'
          : 'Kuro Omakase 3D Ginza Kiso Hinoki Counter Sanctuary'
      }
    />
  );
});
