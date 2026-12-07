import type { Vec3 } from './hinoki3dEngine';
import type { OmakaseActivityPhaseId } from './omakaseActivityDirector';

export type OmakaseTourStopId =
  | 'itamae-counter'
  | 'otoro-ceramic'
  | 'sake-hearth'
  | 'sanctuary-overview';

export interface OmakaseTourStopSpec {
  readonly id: OmakaseTourStopId;
  readonly order: number;
  readonly indexTag: string;
  readonly labelEn: string;
  readonly labelVi: string;
  readonly shortEn: string;
  readonly shortVi: string;
  readonly linkedPhase: OmakaseActivityPhaseId;
  readonly position: Vec3;
  readonly target: Vec3;
  readonly fov: number;
  readonly transitionSec: number;
  readonly dwellSec: number;
}

export interface TourCameraPose {
  readonly position: Vec3;
  readonly target: Vec3;
  readonly fov: number;
}

export interface TourCameraSample {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  fov: number;
}

export interface OmakaseTourState {
  readonly active: boolean;
  readonly stopIndex: number;
  readonly mode: 'transition' | 'dwell';
  readonly phaseElapsedSec: number;
  readonly transitionDurationSec: number;
  readonly fromPose: TourCameraPose;
  readonly completedCycles: number;
}

/**
 * 4 bespoke Michelin Ginza Sanctuary viewpoints curated for unobstructed architectural framing:
 * 01 Itamae Kenji behind the Kiso Hinoki slab (centered cleanly between Lady Aoi & Mr. Haruto)
 * 02 Close-up Bizen pedestal Otoro Nigiri & Black Slate Geta presentation
 * 03 Crystal Tokkuri Sake Carafe & glowing Kishu Binchotan charcoal hearth diagonal
 * 04 Full 14-seat L-shaped Kiso Hinoki Sanctuary architectural panorama
 */
export const OMAKASE_TOUR_STOPS: readonly OmakaseTourStopSpec[] = [
  {
    id: 'itamae-counter',
    order: 1,
    indexTag: '01',
    labelEn: '01 Itamae Master Chef & Hinoki Counter',
    labelVi: '01 Bếp Trưởng Itamae & Quầy Hinoki',
    shortEn: 'Itamae & Counter',
    shortVi: 'Bếp Trưởng Itamae',
    linkedPhase: 'otoro-slice',
    position: { x: -0.52, y: 1.48, z: 2.02 },
    target: { x: 0.05, y: 1.18, z: -0.45 },
    fov: 40,
    transitionSec: 2.2,
    dwellSec: 6.4,
  },
  {
    id: 'otoro-ceramic',
    order: 2,
    indexTag: '02',
    labelEn: '02 Otoro Nigiri & Ceramic Presentation',
    labelVi: '02 Nigiri Otoro & Đĩa Gốm Bizen',
    shortEn: 'Otoro & Ceramic',
    shortVi: 'Otoro & Gốm Bizen',
    linkedPhase: 'binchotan-aburi',
    position: { x: 0.88, y: 1.32, z: 1.06 },
    target: { x: 0.12, y: 0.98, z: 0.12 },
    fov: 35,
    transitionSec: 2.2,
    dwellSec: 6.4,
  },
  {
    id: 'sake-hearth',
    order: 3,
    indexTag: '03',
    labelEn: '03 Sake Carafe & Binchotan Hearth',
    labelVi: '03 Bình Sake & Bếp Than Binchotan',
    shortEn: 'Sake & Hearth',
    shortVi: 'Sake & Bếp Than',
    linkedPhase: 'sake-toast',
    position: { x: -1.68, y: 1.64, z: 2.68 },
    target: { x: -1.12, y: 1.04, z: -0.24 },
    fov: 43,
    transitionSec: 2.3,
    dwellSec: 6.4,
  },
  {
    id: 'sanctuary-overview',
    order: 4,
    indexTag: '04',
    labelEn: '04 Full Ginza Sanctuary Overview',
    labelVi: '04 Toàn Cảnh Không Gian Ginza',
    shortEn: 'Ginza Overview',
    shortVi: 'Toàn Cảnh Ginza',
    linkedPhase: 'welcome-tea',
    position: { x: -1.92, y: 2.42, z: 4.62 },
    target: { x: 0.3, y: 1.08, z: -0.55 },
    fov: 45,
    transitionSec: 2.4,
    dwellSec: 6.4,
  },
] as const;

export function getOmakaseTourStop(index: number): OmakaseTourStopSpec {
  const len = OMAKASE_TOUR_STOPS.length;
  const wrapped = ((Math.trunc(index) % len) + len) % len;
  return OMAKASE_TOUR_STOPS[wrapped]!;
}

/**
 * C2-continuous quintic smoothstep (Ken Perlin smootherstep):
 * s(t) = 6t^5 - 15t^4 + 10t^3
 * Guarantees zero velocity (s' = 0) and zero acceleration (s'' = 0) at both t = 0 and t = 1.
 */
export function c2Smoothstep(t: number): number {
  if (!Number.isFinite(t) || t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Wraps an angle delta strictly into [-PI, PI] for shortest-arc spherical glides. */
export function wrapAngleRad(rad: number): number {
  if (!Number.isFinite(rad)) return 0;
  let wrapped = (rad + Math.PI) % (Math.PI * 2);
  if (wrapped < 0) wrapped += Math.PI * 2;
  return wrapped - Math.PI;
}

export function createTourCameraSample(): TourCameraSample {
  const first = OMAKASE_TOUR_STOPS[0]!;
  return {
    posX: first.position.x,
    posY: first.position.y,
    posZ: first.position.z,
    targetX: first.target.x,
    targetY: first.target.y,
    targetZ: first.target.z,
    fov: first.fov,
  };
}

export function createInitialOmakaseTourState(): OmakaseTourState {
  const first = OMAKASE_TOUR_STOPS[0]!;
  return {
    active: false,
    stopIndex: 0,
    mode: 'dwell',
    phaseElapsedSec: 0,
    transitionDurationSec: first.transitionSec,
    fromPose: {
      position: { ...first.position },
      target: { ...first.target },
      fov: first.fov,
    },
    completedCycles: 0,
  };
}

/**
 * Starts the 4-stop guided cinematic tour from any live camera pose into `startStopIndex`.
 * Uses a responsive entry glide (default 1.05s) so Stop 01 frames promptly while staying silky-smooth.
 */
export function startOmakaseTour(
  fromPose: TourCameraPose,
  startStopIndex = 0,
  entryTransitionSec = 1.05
): OmakaseTourState {
  const stop = getOmakaseTourStop(startStopIndex);
  return {
    active: true,
    stopIndex: stop.order - 1,
    mode: 'transition',
    phaseElapsedSec: 0,
    transitionDurationSec: Math.max(0.25, entryTransitionSec),
    fromPose: {
      position: { x: fromPose.position.x, y: fromPose.position.y, z: fromPose.position.z },
      target: { x: fromPose.target.x, y: fromPose.target.y, z: fromPose.target.z },
      fov: fromPose.fov,
    },
    completedCycles: 0,
  };
}

/** Gracefully cancels the active guided tour (e.g. on manual pointer drag, wheel zoom, or preset click). */
export function stopOmakaseTour(state: OmakaseTourState): OmakaseTourState {
  if (!state.active) return state;
  return {
    ...state,
    active: false,
  };
}

/** Jumps smoothly from the current live camera pose to a specific stop index (0..3). */
export function jumpToOmakaseTourStop(
  state: OmakaseTourState,
  targetStopIndex: number,
  currentPose: TourCameraPose,
  transitionSec?: number
): OmakaseTourState {
  const targetStop = getOmakaseTourStop(targetStopIndex);
  return {
    ...state,
    active: true,
    stopIndex: targetStop.order - 1,
    mode: 'transition',
    phaseElapsedSec: 0,
    transitionDurationSec: Math.max(0.25, transitionSec ?? targetStop.transitionSec * 0.72),
    fromPose: {
      position: {
        x: currentPose.position.x,
        y: currentPose.position.y,
        z: currentPose.position.z,
      },
      target: {
        x: currentPose.target.x,
        y: currentPose.target.y,
        z: currentPose.target.z,
      },
      fov: currentPose.fov,
    },
  };
}

/**
 * Advances the guided tour state machine with clamped delta time.
 * Smoothly transitions -> dwells -> advances to the next stop across all 4 viewpoints in a loop.
 */
export function advanceOmakaseTourState(
  state: OmakaseTourState,
  rawDtSec: number,
  maxDtSec = 0.05
): { readonly state: OmakaseTourState; readonly stopChanged: boolean } {
  if (!state.active) {
    return { state, stopChanged: false };
  }
  const dt = Number.isFinite(rawDtSec) && rawDtSec > 0 ? Math.min(maxDtSec, rawDtSec) : 0;
  if (dt === 0) {
    return { state, stopChanged: false };
  }

  const currentStop = getOmakaseTourStop(state.stopIndex);
  const nextElapsed = state.phaseElapsedSec + dt;

  if (state.mode === 'transition') {
    if (nextElapsed >= state.transitionDurationSec) {
      return {
        state: {
          ...state,
          mode: 'dwell',
          phaseElapsedSec: nextElapsed - state.transitionDurationSec,
        },
        stopChanged: false,
      };
    }
    return {
      state: {
        ...state,
        phaseElapsedSec: nextElapsed,
      },
      stopChanged: false,
    };
  }

  // Dwell mode: after dwellSec, begin C2 spherical glide to the next stop
  if (nextElapsed >= currentStop.dwellSec) {
    const nextIdx = (state.stopIndex + 1) % OMAKASE_TOUR_STOPS.length;
    const nextStop = getOmakaseTourStop(nextIdx);
    const wrappedCycle = nextIdx === 0 ? state.completedCycles + 1 : state.completedCycles;
    return {
      state: {
        active: true,
        stopIndex: nextIdx,
        mode: 'transition',
        phaseElapsedSec: nextElapsed - currentStop.dwellSec,
        transitionDurationSec: nextStop.transitionSec,
        fromPose: {
          position: { ...currentStop.position },
          target: { ...currentStop.target },
          fov: currentStop.fov,
        },
        completedCycles: wrappedCycle,
      },
      stopChanged: true,
    };
  }

  return {
    state: {
      ...state,
      phaseElapsedSec: nextElapsed,
    },
    stopChanged: false,
  };
}

/**
 * Zero-allocation C2 smoothstep spherical/target camera sampler.
 * Mutates `out` in-place so the 60 FPS WebGL loop allocates 0 objects per frame.
 */
export function sampleOmakaseTourCamera(
  state: OmakaseTourState,
  out: TourCameraSample
): TourCameraSample {
  const toStop = getOmakaseTourStop(state.stopIndex);

  if (state.mode === 'dwell') {
    // Gentle Steadicam azimuth breath around the settled viewpoint
    const dwellPhase = (state.phaseElapsedSec / Math.max(0.1, toStop.dwellSec)) * Math.PI * 2;
    const ox = toStop.position.x - toStop.target.x;
    const oy = toStop.position.y - toStop.target.y;
    const oz = toStop.position.z - toStop.target.z;
    const r = Math.hypot(ox, oy, oz);
    const baseTheta = Math.atan2(ox, oz);
    const basePhi = Math.acos(Math.max(-0.98, Math.min(0.98, oy / Math.max(r, 0.001))));
    const driftTheta = baseTheta + Math.sin(dwellPhase) * 0.032;
    const driftPhi = Math.max(0.28, Math.min(1.48, basePhi + Math.cos(dwellPhase * 0.5) * 0.012));

    out.targetX = toStop.target.x;
    out.targetY = toStop.target.y;
    out.targetZ = toStop.target.z;
    out.posX = out.targetX + r * Math.sin(driftPhi) * Math.sin(driftTheta);
    out.posY = Math.max(0.52, out.targetY + r * Math.cos(driftPhi));
    out.posZ = out.targetZ + r * Math.sin(driftPhi) * Math.cos(driftTheta);
    out.fov = toStop.fov;
    return out;
  }

  // C2 smoothstep spherical offset + target interpolation from fromPose -> toStop
  const rawU = state.phaseElapsedSec / Math.max(0.001, state.transitionDurationSec);
  const u = c2Smoothstep(rawU);

  const from = state.fromPose;
  out.targetX = from.target.x + (toStop.target.x - from.target.x) * u;
  out.targetY = from.target.y + (toStop.target.y - from.target.y) * u;
  out.targetZ = from.target.z + (toStop.target.z - from.target.z) * u;

  const fx = from.position.x - from.target.x;
  const fy = from.position.y - from.target.y;
  const fz = from.position.z - from.target.z;
  const rA = Math.max(0.05, Math.hypot(fx, fy, fz));
  const thetaA = Math.atan2(fx, fz);
  const phiA = Math.acos(Math.max(-0.98, Math.min(0.98, fy / rA)));

  const tx = toStop.position.x - toStop.target.x;
  const ty = toStop.position.y - toStop.target.y;
  const tz = toStop.position.z - toStop.target.z;
  const rB = Math.max(0.05, Math.hypot(tx, ty, tz));
  const thetaB = Math.atan2(tx, tz);
  const phiB = Math.acos(Math.max(-0.98, Math.min(0.98, ty / rB)));

  const r = rA + (rB - rA) * u;
  const theta = thetaA + wrapAngleRad(thetaB - thetaA) * u;
  const phi = Math.max(0.28, Math.min(1.48, phiA + (phiB - phiA) * u));

  out.posX = out.targetX + r * Math.sin(phi) * Math.sin(theta);
  out.posY = Math.max(0.52, out.targetY + r * Math.cos(phi));
  out.posZ = out.targetZ + r * Math.sin(phi) * Math.cos(theta);
  out.fov = from.fov + (toStop.fov - from.fov) * u;
  return out;
}
