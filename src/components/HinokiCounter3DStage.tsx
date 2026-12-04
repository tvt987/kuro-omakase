import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { playBinchotanSearCrackle } from '../engines/binchotanAudio';
import {
  EDOMAE_3D_COURSES,
  HINOKI_14_SEATS,
  HINOKI_CAMERA_PRESETS,
  JUKUSEI_3D_MAX_DAY,
  JUKUSEI_3D_MIN_DAY,
  attemptLockHinokiSeat,
  computeJukuseiCourseState,
  deriveReservedHinokiSeats,
  evaluateAntiOrphanSeatRule,
  getHinokiSeatById,
  getHinokiSeatStatuses,
  selectSeatPairForAnchor,
  spawnBinchotanEmberBurst,
  stepEmberParticle,
  type EdomaeCourseId,
  type EmberParticleState,
  type HinokiCameraMode,
  type HinokiSeatId,
  type JukuseiCourseState,
} from '../engines/hinoki3dEngine';
import {
  createFpsTelemetryMeter,
  getReducedMotionScale,
  shouldRunAnimationLoop,
  WAVE9_STAGE_CONTROL_EVENT,
  type Wave9StageControlDetail,
} from '../engines/wave9Studio';
import type { Lang } from '../i18n/translations';
import {
  AlertIcon,
  CameraTheaterIcon,
  CheckIcon,
  EyePovIcon,
  FlameSearIcon,
  LockSeatIcon,
  MacroLensIcon,
  ResetSparkIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons';

export interface HinokiCounter3DStageProps {
  lang: Lang;
  theme: 'dark' | 'light';
  occupiedLegacySeatIds: readonly string[];
  selectedLegacySeatIds: readonly string[];
  partySize: number;
  selectedWaveLabel: string;
  onSyncLockToReservation: (lockedSeatIds: HinokiSeatId[]) => void;
}

const GETA_ORIGIN = { x: 0.65, y: 0.92, z: 0.28 } as const;
const MAX_EMBERS = 140;
const MAX_SMOKE = 34;

function createHinokiWoodTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Warm hand-planed Kiso Hinoki cypress base gradient (rich satin Kyoto timber)
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#D4B07C');
  baseGrad.addColorStop(0.35, '#C79F69');
  baseGrad.addColorStop(0.7, '#D7B482');
  baseGrad.addColorStop(1, '#B98E59');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Straight fine masame cypress longitudinal wood grain lines
  for (let y = 0; y < h; y += 2) {
    const wave = Math.sin(y * 0.045) * 0.5 + Math.sin(y * 0.17) * 0.35 + Math.cos(y * 0.015) * 0.15;
    const alpha = 0.03 + Math.abs(wave) * 0.065;
    ctx.strokeStyle = wave > 0 ? `rgba(148, 102, 54, ${alpha})` : `rgba(252, 236, 206, ${alpha * 0.9})`;
    ctx.lineWidth = 1 + (y % 3 === 0 ? 0.6 : 0);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) {
      const drift = Math.sin(x * 0.008 + y * 0.04) * 1.4;
      ctx.lineTo(x, y + drift);
    }
    ctx.stroke();

    const bShade = Math.round(128 + wave * 24);
    bCtx.strokeStyle = `rgb(${bShade},${bShade},${bShade})`;
    bCtx.lineWidth = 1;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(w, y);
    bCtx.stroke();
  }

  // Subtle warm resinous silk highlight bands
  for (let i = 0; i < 6; i += 1) {
    const sy = (i + 0.5) * (h / 6);
    const band = ctx.createLinearGradient(0, sy - 24, 0, sy + 24);
    band.addColorStop(0, 'rgba(255, 240, 212, 0)');
    band.addColorStop(0.5, 'rgba(255, 240, 212, 0.08)');
    band.addColorStop(1, 'rgba(255, 240, 212, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, sy - 24, w, 48);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(3, 1);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);

  return { map, bumpMap };
}

function createShojiWashiTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 290, 22, 256, 256, 330);
  grad.addColorStop(0, '#FBE2AE');
  grad.addColorStop(0.45, '#E3B674');
  grad.addColorStop(1, '#B88446');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Handmade kozo fiber wisps
  for (let i = 0; i < 320; i += 1) {
    const x = (i * 73) % 512;
    const y = (i * 131) % 512;
    const len = 12 + (i % 24);
    const angle = ((i * 37) % 360) * (Math.PI / 180);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 250, 236, 0.18)' : 'rgba(176, 132, 78, 0.11)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAkazuShariTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#E5D3B3';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#555555';
  bCtx.fillRect(0, 0, size, size);

  // Deterministic individual plump akazu rice grains
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 420; i += 1) {
    const gx = nextRand() * size;
    const gy = nextRand() * size;
    const rx = 5.5 + nextRand() * 3.2;
    const ry = 2.8 + nextRand() * 1.4;
    const rot = (nextRand() - 0.5) * Math.PI;
    const light = 228 + Math.round(nextRand() * 22);

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(${light}, ${light - 14}, ${light - 34}, 0.94)`;
    ctx.strokeStyle = 'rgba(155, 126, 86, 0.35)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Specular pearl highlight on grain
    ctx.fillStyle = 'rgba(255, 252, 245, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.25, -ry * 0.22, rx * 0.35, ry * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    bCtx.save();
    bCtx.translate(gx, gy);
    bCtx.rotate(rot);
    bCtx.fillStyle = '#E0E0E0';
    bCtx.beginPath();
    bCtx.ellipse(0, 0, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(2.2, 2.2);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 2.2);

  return { map, bumpMap };
}

function createSlateFloorTexture(isDark: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#141210' : '#DED6C8';
  ctx.fillRect(0, 0, size, size);

  // Subtle Kyoto basalt / limestone tile joints
  ctx.strokeStyle = isDark ? 'rgba(212, 180, 131, 0.08)' : 'rgba(120, 96, 68, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i += 1) {
    const p = i * 128;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Fine mineral grain
  for (let i = 0; i < 600; i += 1) {
    const x = (i * 97) % size;
    const y = (i * 193) % size;
    ctx.fillStyle = isDark ? 'rgba(255, 240, 220, 0.025)' : 'rgba(70, 56, 40, 0.035)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowSpriteTexture(kind: 'ember' | 'smoke'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);

  if (kind === 'ember') {
    grad.addColorStop(0, 'rgba(255, 254, 240, 1)');
    grad.addColorStop(0.24, 'rgba(255, 198, 72, 1)');
    grad.addColorStop(0.55, 'rgba(242, 92, 22, 0.82)');
    grad.addColorStop(0.82, 'rgba(186, 36, 12, 0.32)');
    grad.addColorStop(1, 'rgba(140, 20, 8, 0)');
  } else {
    grad.addColorStop(0, 'rgba(248, 240, 228, 0.62)');
    grad.addColorStop(0.45, 'rgba(224, 208, 190, 0.32)');
    grad.addColorStop(1, 'rgba(200, 186, 172, 0)');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Redraws the live procedural PBR fish neta texture based on Course, Aging Day (1..14)
 * and Binchōtan Sear Progress (0..1).
 */
function paintDynamicNetaCanvas(canvas: HTMLCanvasElement, state: JukuseiCourseState): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const { course, visuals } = state;

  // Base aged fish flesh tone
  ctx.fillStyle = visuals.baseColorHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle depth shading along edges for sculpted 3D look
  const edgeGrad = ctx.createLinearGradient(0, 0, 0, h);
  edgeGrad.addColorStop(0, 'rgba(255, 245, 235, 0.14)');
  edgeGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  edgeGrad.addColorStop(1, 'rgba(32, 10, 8, 0.24)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, w, h);

  if (course.id === 'otoro_hon_maguro') {
    // Silky diagonal sashi fat marbling striations
    const alphaBase = 0.22 + visuals.marblingIntensity * 0.56;
    for (let i = -8; i < 24; i += 1) {
      const startX = i * 28;
      ctx.strokeStyle = `rgba(252, 236, 228, ${alphaBase * (0.65 + (i % 3) * 0.16)})`;
      ctx.lineWidth = 2.6 + visuals.marblingIntensity * 3.8 + (i % 2) * 1.4;
      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.bezierCurveTo(startX + 42, h * 0.35, startX + 76, h * 0.65, startX + 115, h);
      ctx.stroke();

      // Secondary delicate spider-web marbling filament
      ctx.strokeStyle = `rgba(255, 244, 238, ${alphaBase * 0.48})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(startX + 12, 0);
      ctx.bezierCurveTo(startX + 58, h * 0.4, startX + 82, h * 0.7, startX + 126, h);
      ctx.stroke();
    }

    // Kakushibōchō precision knife score hairlines
    ctx.strokeStyle = 'rgba(92, 18, 22, 0.32)';
    ctx.lineWidth = 1.5;
    for (let x = 40; x < w - 30; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.14);
      ctx.lineTo(x + 28, h * 0.86);
      ctx.stroke();
    }
  } else if (course.id === 'nodoguro_aburi') {
    // Pearlescent blush belly + crimson-rose dorsal skin band along top center
    const skinGrad = ctx.createLinearGradient(0, 0, 0, h);
    skinGrad.addColorStop(0, 'rgba(186, 56, 54, 0.82)');
    skinGrad.addColorStop(0.28, 'rgba(218, 128, 114, 0.42)');
    skinGrad.addColorStop(0.65, 'rgba(250, 238, 228, 0.15)');
    skinGrad.addColorStop(1, 'rgba(235, 214, 200, 0.25)');
    ctx.fillStyle = skinGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle rich oil sheen veins
    ctx.strokeStyle = `rgba(255, 248, 240, ${0.28 + visuals.marblingIntensity * 0.42})`;
    ctx.lineWidth = 2.2;
    for (let i = -4; i < 18; i += 1) {
      const sx = i * 34;
      ctx.beginPath();
      ctx.moveTo(sx, h * 0.2);
      ctx.lineTo(sx + 64, h * 0.92);
      ctx.stroke();
    }
  } else if (course.id === 'kohada_edomae') {
    // Iridescent silver-blue gizzard shad skin with metallic central sheen
    const silverGrad = ctx.createLinearGradient(0, 0, 0, h);
    silverGrad.addColorStop(0, '#5C7688');
    silverGrad.addColorStop(0.32, '#C8D8E4');
    silverGrad.addColorStop(0.55, '#EEF4F8');
    silverGrad.addColorStop(1, '#9CB0BE');
    ctx.fillStyle = silverGrad;
    ctx.fillRect(0, 0, w, h);

    // Authentic dark lateral spots along silver skin
    ctx.fillStyle = 'rgba(34, 48, 58, 0.52)';
    for (let x = 24; x < w - 20; x += 26) {
      ctx.beginPath();
      ctx.arc(x, h * 0.34 + Math.sin(x * 0.08) * 4, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 12, h * 0.44 + Math.cos(x * 0.08) * 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp Edomae diamond score cuts revealing translucent pearl flesh
    ctx.strokeStyle = 'rgba(248, 243, 232, 0.85)';
    ctx.lineWidth = 2.4;
    for (let x = 28; x < w; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x + 48, h - 12);
      ctx.stroke();
    }
  } else {
    // Hokkaido Bafun Uni golden roe grain
    for (let i = 0; i < 360; i += 1) {
      const x = (i * 67) % w;
      const y = (i * 43) % h;
      const r = 4 + (i % 5);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 206, 108, 0.48)' : 'rgba(196, 86, 16, 0.34)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Binchōtan Charcoal Sear Overlay: golden-amber Maillard caramelization + diagonal sear marks
  if (visuals.searCharIntensity > 0.01) {
    const s = visuals.searCharIntensity;

    // Warm caramelized golden-amber glaze across upper ridge
    const caramelGrad = ctx.createRadialGradient(w * 0.5, h * 0.46, 20, w * 0.5, h * 0.48, w * 0.52);
    caramelGrad.addColorStop(0, `rgba(176, 86, 24, ${s * 0.56})`);
    caramelGrad.addColorStop(0.55, `rgba(132, 58, 16, ${s * 0.34})`);
    caramelGrad.addColorStop(1, 'rgba(60, 24, 8, 0)');
    ctx.fillStyle = caramelGrad;
    ctx.fillRect(0, 0, w, h);

    // Distinct diagonal Kishu Binchōtan char bands + blistered amber rim
    const stripeCount = 6;
    for (let i = 0; i < stripeCount; i += 1) {
      const cx = w * (0.14 + i * 0.145);
      // Outer golden-amber Maillard halo
      ctx.strokeStyle = `rgba(224, 134, 42, ${s * 0.72})`;
      ctx.lineWidth = 18 + s * 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 22, h * 0.14);
      ctx.lineTo(cx + 34, h * 0.86);
      ctx.stroke();

      // Inner crisp dark toasted charcoal sear core
      ctx.strokeStyle = `rgba(48, 22, 10, ${s * 0.86})`;
      ctx.lineWidth = 7 + s * 6;
      ctx.beginPath();
      ctx.moveTo(cx - 18, h * 0.18);
      ctx.lineTo(cx + 30, h * 0.82);
      ctx.stroke();
    }

    // Glistening rendered fat micro-beads along seared crest
    ctx.fillStyle = `rgba(255, 228, 174, ${s * 0.65})`;
    for (let i = 0; i < 42; i += 1) {
      const bx = 54 + ((i * 89) % (w - 108));
      const by = 40 + ((i * 53) % (h - 80));
      ctx.beginPath();
      ctx.arc(bx, by, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Creates an organically curved fish neta geometry draped smoothly over the shari rice pillow.
 */
function createSculptedNetaGeometry(): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(0.198, 0.026, 0.088, 28, 4, 14);
  const pos = geom.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / 0.099; // -1 .. 1
    const nz = z / 0.044; // -1 .. 1

    // Taper smoothly toward both tips like an authentic hand-sliced neta fillet
    const widthTaper = 1 - 0.28 * Math.pow(Math.abs(nx), 2.2);
    z *= widthTaper;

    // Gentle organic thickness taper near outer perimeter
    const thicknessTaper = Math.max(0.28, 1 - 0.52 * (nx * nx * 0.72 + nz * nz * 0.55));
    y *= thicknessTaper;

    // Saddle arch hugging the rounded akazu shari pillow snugly with zero edge gap
    const archDrop = 0.022 * (nx * nx) + 0.011 * (nz * nz);
    y -= archDrop;

    // Slight natural asymmetry so it looks hand-formed by an itamae
    const microRipple = Math.sin(nx * 3.4) * 0.0014;
    x *= 1 + 0.02 * (1 - nz * nz);

    pos.setXYZ(i, x, y + microRipple, z);
  }

  geom.computeVertexNormals();
  return geom;
}

interface StoolRig {
  seatId: HinokiSeatId;
  group: THREE.Group;
  cushionMat: THREE.MeshStandardMaterial;
  woodAccentMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
  coasterMat: THREE.MeshStandardMaterial;
  baseY: number;
}

export const HinokiCounter3DStage: React.FC<HinokiCounter3DStageProps> = ({
  lang,
  theme,
  occupiedLegacySeatIds,
  selectedLegacySeatIds,
  partySize,
  selectedWaveLabel,
  onSyncLockToReservation,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [cameraMode, setCameraMode] = useState<HinokiCameraMode>('counter_theater');
  const [courseId, setCourseId] = useState<EdomaeCourseId>('otoro_hon_maguro');
  const [agingDay, setAgingDay] = useState<number>(10);
  const [searProgress, setSearProgress] = useState<number>(0);
  const [isSearing, setIsSearing] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [partyMode, setPartyMode] = useState<1 | 2>(() => (partySize >= 2 ? 2 : 1));
  const [activeSeatId, setActiveSeatId] = useState<HinokiSeatId>('S07');
  const [hoveredSeatId, setHoveredSeatId] = useState<HinokiSeatId | null>(null);
  const [extraLockedSeats, setExtraLockedSeats] = useState<HinokiSeatId[]>([]);
  const [lockBanner, setLockBanner] = useState<{
    status: 200 | 409;
    text: string;
    suggested?: HinokiSeatId[];
  } | null>(null);
  const [webglError, setWebglError] = useState<boolean>(false);
  const [isSimPaused, setIsSimPaused] = useState<boolean>(false);

  // Refs synced into the 60fps Three.js loop without recreating the WebGL context
  const cameraModeRef = useRef<HinokiCameraMode>(cameraMode);
  const themeRef = useRef<'dark' | 'light'>(theme);
  const langRef = useRef<Lang>(lang);
  const isSimPausedRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);
  const fpsTextRef = useRef<HTMLSpanElement | null>(null);
  const fpsDotRef = useRef<HTMLSpanElement | null>(null);
  const syncLoopStateRef = useRef<(() => void) | null>(null);
  const isSearingRef = useRef<boolean>(false);
  const searProgressRef = useRef<number>(searProgress);
  const searAnimStartRef = useRef<number>(0);
  const courseStateRef = useRef<JukuseiCourseState>(computeJukuseiCourseState('otoro_hon_maguro', 10, 0));

  const reservedSeatIds = useMemo(
    () => deriveReservedHinokiSeats(occupiedLegacySeatIds, extraLockedSeats),
    [occupiedLegacySeatIds, extraLockedSeats]
  );

  // Sync default selected seats cleanly from active clicked stool & partyMode
  const candidateSeatIds = useMemo(
    () => selectSeatPairForAnchor(activeSeatId, partyMode, reservedSeatIds),
    [activeSeatId, partyMode, reservedSeatIds]
  );

  const antiOrphanEval = useMemo(
    () => evaluateAntiOrphanSeatRule(candidateSeatIds, reservedSeatIds),
    [candidateSeatIds, reservedSeatIds]
  );

  const seatSnapshots = useMemo(
    () => getHinokiSeatStatuses(reservedSeatIds, candidateSeatIds),
    [reservedSeatIds, candidateSeatIds]
  );

  const activeSeat = useMemo(() => getHinokiSeatById(activeSeatId), [activeSeatId]);

  const jukuseiState = useMemo(
    () => computeJukuseiCourseState(courseId, agingDay, searProgress),
    [courseId, agingDay, searProgress]
  );

  // Keep refs updated
  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    isSimPausedRef.current = isSimPaused;
    syncLoopStateRef.current?.();
  }, [isSimPaused]);

  useEffect(() => {
    courseStateRef.current = jukuseiState;
    searProgressRef.current = searProgress;
  }, [jukuseiState, searProgress]);

  // Keep activeSeatId aligned if legacy selection changes externally (only when currently reserved)
  useEffect(() => {
    if (selectedLegacySeatIds.length === 1 && selectedLegacySeatIds[0]?.startsWith('C')) {
      const num = Number(selectedLegacySeatIds[0].slice(1));
      if (num >= 1 && num <= 10) {
        const mapped = `S${String(num).padStart(2, '0')}` as HinokiSeatId;
        if (!reservedSeatIds.includes(mapped)) {
          setActiveSeatId(mapped);
        }
      }
    }
  }, [selectedLegacySeatIds, reservedSeatIds]);

  // Scene refs for live updates from React state
  const sceneControllerRef = useRef<{
    updateStools: (
      snapshots: ReturnType<typeof getHinokiSeatStatuses>,
      hovered: HinokiSeatId | null,
      isDark: boolean
    ) => void;
    updateCourseVisuals: (state: JukuseiCourseState) => void;
    updateAtmosphere: (isDark: boolean) => void;
    triggerEmberBurst: (seed: number) => void;
    resetOrbit: () => void;
  } | null>(null);

  const handleSelectSeat = useCallback((seatId: HinokiSeatId) => {
    setActiveSeatId(seatId);
    setLockBanner(null);
  }, []);

  const handleSelectSeatRef = useRef(handleSelectSeat);
  useEffect(() => {
    handleSelectSeatRef.current = handleSelectSeat;
  }, [handleSelectSeat]);

  const handleCameraSwitch = useCallback((mode: HinokiCameraMode) => {
    setCameraMode(mode);
    if (mode === 'seat7_pov') {
      setActiveSeatId('S07');
    }
    sceneControllerRef.current?.resetOrbit();
  }, []);

  useEffect(() => {
    const onStudioControl = (event: Event) => {
      const detail = (event as CustomEvent<Wave9StageControlDetail>).detail;
      if (!detail) return;
      if (detail.action === 'toggle-pause') {
        setIsSimPaused((prev) => !prev);
      } else if (detail.action === 'reset-camera') {
        handleCameraSwitch('counter_theater');
      }
    };
    window.addEventListener(WAVE9_STAGE_CONTROL_EVENT, onStudioControl);
    return () => window.removeEventListener(WAVE9_STAGE_CONTROL_EVENT, onStudioControl);
  }, [handleCameraSwitch]);

  const handleTriggerBinchotanSear = useCallback(() => {
    if (soundEnabled) {
      playBinchotanSearCrackle(1.55);
    }
    isSearingRef.current = true;
    searAnimStartRef.current = performance.now();
    setIsSearing(true);
    setSearProgress((prev) => (prev >= 0.96 ? 0.12 : Math.max(prev, 0.14)));
    sceneControllerRef.current?.triggerEmberBurst(Math.floor(performance.now()) % 99991);
  }, [soundEnabled]);

  const handleResetSear = useCallback(() => {
    isSearingRef.current = false;
    setIsSearing(false);
    setSearProgress(0);
  }, []);

  const handleLockSeat409 = useCallback(() => {
    const attempt = attemptLockHinokiSeat(candidateSeatIds, reservedSeatIds);
    if (attempt.httpStatus === 200) {
      setExtraLockedSeats((prev) => Array.from(new Set([...prev, ...attempt.lockedSeatIds])));
      onSyncLockToReservation(attempt.lockedSeatIds);
      setLockBanner({
        status: 200,
        text:
          lang === 'vi'
            ? `200 OK · Đã khóa ${attempt.lockedSeatIds.join(' + ')} vào sơ đồ đặt chỗ 14 ghế.`
            : `200 OK · Locked ${attempt.lockedSeatIds.join(' + ')} into 14-seat reservation ledger.`,
      });
    } else {
      setLockBanner({
        status: 409,
        text: lang === 'vi' ? attempt.evaluation.messageVi : attempt.evaluation.messageEn,
        suggested:
          attempt.evaluation.suggestedAlternative.length > 0
            ? attempt.evaluation.suggestedAlternative
            : undefined,
      });
    }
  }, [candidateSeatIds, reservedSeatIds, onSyncLockToReservation, lang]);

  const handleApplySuggestion = useCallback((suggested: HinokiSeatId[]) => {
    if (suggested[0]) {
      setActiveSeatId(suggested[0]);
      setLockBanner(null);
    }
  }, []);

  // Main Three.js WebGL PBR Stage Setup (mounted once, 60fps requestAnimationFrame)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = themeRef.current === 'dark' ? 1.18 : 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initDark = themeRef.current === 'dark';
    scene.background = new THREE.Color(initDark ? 0x100e0c : 0xeae2d4);
    scene.fog = new THREE.FogExp2(initDark ? 0x100e0c : 0xeae2d4, initDark ? 0.048 : 0.028);

    const initialPreset = HINOKI_CAMERA_PRESETS[cameraModeRef.current];
    const camera = new THREE.PerspectiveCamera(initialPreset.fov, width / height, 0.05, 36);
    camera.position.set(initialPreset.position.x, initialPreset.position.y, initialPreset.position.z);
    const currentTarget = new THREE.Vector3(
      initialPreset.target.x,
      initialPreset.target.y,
      initialPreset.target.z
    );
    camera.lookAt(currentTarget);

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    // Procedural PBR Textures
    const hinokiTex = createHinokiWoodTextures();
    trackTex(hinokiTex.map);
    trackTex(hinokiTex.bumpMap);

    const shojiTex = trackTex(createShojiWashiTexture());
    const shariTex = createAkazuShariTextures();
    trackTex(shariTex.map);
    trackTex(shariTex.bumpMap);

    const darkFloorTex = trackTex(createSlateFloorTexture(true));
    const lightFloorTex = trackTex(createSlateFloorTexture(false));
    const emberTex = trackTex(createGlowSpriteTexture('ember'));
    const smokeTex = trackTex(createGlowSpriteTexture('smoke'));

    // Dynamic fish neta canvas texture
    const netaCanvas = document.createElement('canvas');
    netaCanvas.width = 512;
    netaCanvas.height = 256;
    paintDynamicNetaCanvas(netaCanvas, courseStateRef.current);
    const netaTex = trackTex(new THREE.CanvasTexture(netaCanvas));
    netaTex.colorSpace = THREE.SRGBColorSpace;

    // -------------------------------------------------------------------------
    // LIGHTING RIG — Kyoto Sumi Night & Warm Washi Daylight Dual Atmosphere
    // -------------------------------------------------------------------------
    const hemiLight = new THREE.HemisphereLight(
      initDark ? 0xffe4bc : 0xfffaf0,
      initDark ? 0x261d15 : 0xcabca6,
      initDark ? 0.68 : 1.18
    );
    scene.add(hemiLight);

    const keyDirLight = new THREE.DirectionalLight(initDark ? 0xffdfb0 : 0xfff5e4, initDark ? 0.68 : 1.32);
    keyDirLight.position.set(1.2, 4.8, 3.2);
    keyDirLight.castShadow = true;
    keyDirLight.shadow.mapSize.set(1024, 1024);
    keyDirLight.shadow.camera.near = 0.5;
    keyDirLight.shadow.camera.far = 14;
    keyDirLight.shadow.camera.left = -5.5;
    keyDirLight.shadow.camera.right = 5.5;
    keyDirLight.shadow.camera.top = 4.5;
    keyDirLight.shadow.camera.bottom = -4.5;
    keyDirLight.shadow.bias = -0.0005;
    scene.add(keyDirLight);

    // 3 Architectural Pendant Warm Pools over the Hinoki Counter
    const pendantLights: THREE.PointLight[] = [];
    const pendantCoords: readonly [number, number, number][] = [
      [-2.15, 2.38, 0.25],
      [0.45, 2.38, 0.28],
      [2.85, 2.38, -0.85],
    ];
    for (const [px, py, pz] of pendantCoords) {
      const pLight = new THREE.PointLight(0xffcb8a, initDark ? 2.15 : 1.35, 6.2, 1.5);
      pLight.position.set(px, py, pz);
      scene.add(pLight);
      pendantLights.push(pLight);

      // Minimalist matte-black & brushed brass cylinder pendant shade
      const cord = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7 }))
      );
      cord.position.set(px, py + 0.48, pz);
      scene.add(cord);

      const shade = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.085, 0.22, 18)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x241e19, metalness: 0.45, roughness: 0.42 }))
      );
      shade.position.set(px, py + 0.08, pz);
      scene.add(shade);

      const bulb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.036, 12, 12)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xffe4b3,
          })
        )
      );
      bulb.position.set(px, py - 0.02, pz);
      scene.add(bulb);
    }

    // Dedicated Macro Key SpotLight framing the Black Lacquer Geta Stage
    const getaSpot = new THREE.SpotLight(0xfff1dc, initDark ? 2.9 : 1.9, 4.5, Math.PI / 5.2, 0.65, 1.2);
    getaSpot.position.set(0.95, 2.18, 0.92);
    getaSpot.target.position.set(GETA_ORIGIN.x, GETA_ORIGIN.y + 0.04, GETA_ORIGIN.z);
    scene.add(getaSpot);
    scene.add(getaSpot.target);

    // Warm Shoji Backlight Lantern Glow + Right Return L-Wing Accent Light (S11..S14)
    const shojiLightLeft = new THREE.PointLight(0xffae52, initDark ? 2.6 : 1.3, 8.5, 1.5);
    shojiLightLeft.position.set(-1.8, 1.65, -2.05);
    scene.add(shojiLightLeft);

    const shojiLightRight = new THREE.PointLight(0xffae52, initDark ? 2.8 : 1.4, 8.5, 1.5);
    shojiLightRight.position.set(1.6, 1.65, -2.05);
    scene.add(shojiLightRight);

    const wingAccentLight = new THREE.PointLight(0xffc985, initDark ? 2.5 : 1.2, 5.8, 1.5);
    wingAccentLight.position.set(3.75, 2.05, -0.95);
    scene.add(wingAccentLight);

    // Flickering Binchōtan Hearth Glow on Left Wing
    const hearthLight = new THREE.PointLight(0xff5e1a, 2.2, 3.6, 1.6);
    hearthLight.position.set(-2.35, 1.15, -0.45);
    scene.add(hearthLight);

    // Dynamic Binchōtan Torch Sear Light directly above the 3D Nigiri
    const searFlashLight = new THREE.PointLight(0xff6b1c, 0, 2.4, 1.6);
    searFlashLight.position.set(GETA_ORIGIN.x, GETA_ORIGIN.y + 0.24, GETA_ORIGIN.z + 0.04);
    scene.add(searFlashLight);

    // -------------------------------------------------------------------------
    // ARCHITECTURAL SHELL — Kyoto Slate Floor, Backlit Shoji Screen & Indigo Noren
    // -------------------------------------------------------------------------
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: initDark ? darkFloorTex : lightFloorTex,
        roughness: initDark ? 0.56 : 0.72,
        metalness: initDark ? 0.14 : 0.04,
      })
    );
    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18, 14)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Dark warm cedar architectural back & side trim wall
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initDark ? 0x1a1511 : 0xd9cebc,
        roughness: 0.88,
      })
    );
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.5, 4.0, 0.16)), wallMat);
    backWall.position.set(0.3, 2.0, -2.85);
    scene.add(backWall);

    // Backlit Kyoto Shoji Lattice Screen (z = -2.62)
    const shojiGroup = new THREE.Group();
    shojiGroup.position.set(0.05, 1.58, -2.64);
    scene.add(shojiGroup);

    const shojiPanelMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: shojiTex,
        emissive: new THREE.Color(initDark ? 0xd99242 : 0xfff0d4),
        emissiveMap: shojiTex,
        emissiveIntensity: initDark ? 0.62 : 0.42,
        roughness: 0.92,
      })
    );
    const shojiPaper = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, 2.55)), shojiPanelMat);
    shojiGroup.add(shojiPaper);

    const cedarMullionMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2a1c,
        roughness: 0.65,
      })
    );
    // Horizontal & vertical Kumiko lattice bars
    for (let v = 0; v <= 16; v += 1) {
      const vx = -4.1 + (v / 16) * 8.2;
      const isMajor = v % 4 === 0;
      const bar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(isMajor ? 0.055 : 0.02, 2.6, isMajor ? 0.065 : 0.03)),
        cedarMullionMat
      );
      bar.position.set(vx, 0, 0.02);
      shojiGroup.add(bar);
    }
    for (let hIdx = 0; hIdx <= 6; hIdx += 1) {
      const hy = -1.275 + (hIdx / 6) * 2.55;
      const isMajor = hIdx === 0 || hIdx === 6;
      const hBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.26, isMajor ? 0.075 : 0.02, isMajor ? 0.07 : 0.03)),
        cedarMullionMat
      );
      hBar.position.set(0, hy, 0.02);
      shojiGroup.add(hBar);
    }

    // Traditional Indigo Aizome Noren Linen Curtain Panels (suspended above counter)
    const norenRod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 7.6, 12)),
      cedarMullionMat
    );
    norenRod.rotation.z = Math.PI / 2;
    norenRod.position.set(-0.05, 2.86, -1.62);
    scene.add(norenRod);

    const norenPanels: THREE.Mesh[] = [];
    const norenMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1c3556,
        emissive: 0x0a1628,
        emissiveIntensity: 0.35,
        roughness: 0.88,
        side: THREE.DoubleSide,
      })
    );
    const norenCrestMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd4b483,
        emissive: 0x5c4220,
        emissiveIntensity: 0.25,
        roughness: 0.7,
      })
    );
    for (let i = 0; i < 5; i += 1) {
      const panelGroup = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.18, 0.72)),
        norenMat
      );
      panelGroup.position.set(-2.55 + i * 1.26, 2.48, -1.62);
      const crest = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.08, 0.115, 4)), norenCrestMat);
      crest.position.set(0, -0.06, 0.008);
      panelGroup.add(crest);
      scene.add(panelGroup);
      norenPanels.push(panelGroup);
    }

    // -------------------------------------------------------------------------
    // MONOLITHIC L-SHAPED KISO HINOKI CYPRESS COUNTER
    // -------------------------------------------------------------------------
    const hinokiMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: hinokiTex.map,
        bumpMap: hinokiTex.bumpMap,
        bumpScale: 0.004,
        roughness: 0.34,
        metalness: 0.03,
      })
    );

    const apronWoodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2c1f,
        roughness: 0.76,
      })
    );

    const slatAccentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6e5134,
        roughness: 0.62,
      })
    );

    const coveGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf4ae59,
      })
    );

    // Main Front Hinoki Slab (spans S01..S10)
    const mainSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.25, 0.115, 0.94)), hinokiMat);
    mainSlab.position.set(-0.15, 0.86, 0.18);
    mainSlab.castShadow = true;
    mainSlab.receiveShadow = true;
    scene.add(mainSlab);

    // Right Return L-Wing Hinoki Slab (spans S11..S14)
    const returnSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.94, 0.115, 3.05)), hinokiMat);
    returnSlab.position.set(3.005, 0.86, -0.875);
    returnSlab.castShadow = true;
    returnSlab.receiveShadow = true;
    scene.add(returnSlab);

    // Counter Apron Base & Vertical Hinoki Slats (Koshi-ita)
    const mainApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.95, 0.76, 0.62)), apronWoodMat);
    mainApron.position.set(-0.22, 0.42, 0.08);
    mainApron.receiveShadow = true;
    scene.add(mainApron);

    const returnApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.76, 2.86)), apronWoodMat);
    returnApron.position.set(2.92, 0.42, -0.94);
    returnApron.receiveShadow = true;
    scene.add(returnApron);

    // Fine vertical Hinoki architectural ribs along front apron
    for (let x = -3.6; x <= 3.15; x += 0.22) {
      const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.72, 0.03)), slatAccentMat);
      rib.position.set(x, 0.44, 0.405);
      scene.add(rib);
    }
    for (let z = 0.25; z >= -2.25; z -= 0.22) {
      const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.72, 0.032)), slatAccentMat);
      rib.position.set(3.245, 0.44, z);
      scene.add(rib);
    }

    // Warm indirect under-counter Kyoto LED cove strip
    const mainCove = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.85, 0.025, 0.03)), coveGlowMat);
    mainCove.position.set(-0.22, 0.055, 0.39);
    scene.add(mainCove);

    const returnCove = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.025, 2.75)), coveGlowMat);
    returnCove.position.set(3.23, 0.055, -0.94);
    scene.add(returnCove);

    // Rear Itamae Worktop behind the counter
    const itamaeBench = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.6, 0.82, 0.72)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x221d18, roughness: 0.78 }))
    );
    itamaeBench.position.set(-0.35, 0.41, -0.78);
    scene.add(itamaeBench);

    // -------------------------------------------------------------------------
    // AUTHENTIC KYOTO PROPS — Manaita, Yanagiba, Neta-Bako, Sake Vessels, Hearth
    // -------------------------------------------------------------------------
    // Head Itamae Manaita Cutting Board & Mirror-Polished Yanagiba Blade
    const manaita = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.065, 0.42)), hinokiMat);
    manaita.position.set(0.32, 0.855, -0.62);
    manaita.castShadow = true;
    scene.add(manaita);

    const bladeSteelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe6ecf2, metalness: 0.92, roughness: 0.14 })
    );
    const bladeMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.004, 0.036)), bladeSteelMat);
    bladeMesh.position.set(0.24, 0.896, -0.58);
    bladeMesh.rotation.y = 0.14;
    scene.add(bladeMesh);

    const knifeHandle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.015, 0.017, 0.15, 8)),
      hinokiMat
    );
    knifeHandle.rotation.z = Math.PI / 2;
    knifeHandle.rotation.y = 0.14;
    knifeHandle.position.set(0.51, 0.898, -0.618);
    scene.add(knifeHandle);

    // Cedar Neta-Bako (Ice Fish Display Box)
    const netaBoxBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.18, 0.16, 0.34)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xb68a58, roughness: 0.48 }))
    );
    netaBoxBase.position.set(-0.98, 0.99, -0.06);
    netaBoxBase.castShadow = true;
    scene.add(netaBoxBase);

    const netaBoxGlass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.12, 0.14, 0.3)),
      trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.24,
          roughness: 0.08,
          metalness: 0.05,
        })
      )
    );
    netaBoxGlass.position.set(-0.98, 1.12, -0.06);
    scene.add(netaBoxGlass);

    // Miniature jewel fish fillets resting inside the cedar Neta-Bako
    const netaBoxColors = [0xb93c42, 0xe89a40, 0xead4c6, 0xa8bcc8];
    netaBoxColors.forEach((hex, idx) => {
      const fillet = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.2, 0.035, 0.12)),
        trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.25 }))
      );
      fillet.position.set(-1.35 + idx * 0.245, 1.09, -0.06);
      scene.add(fillet);
    });

    // Binchōtan Shichirin Charcoal Brazier (Hearth Wing Left)
    const brazierMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.86 })
    );
    const brazier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.22, 0.38)), brazierMat);
    brazier.position.set(-2.35, 0.93, -0.62);
    scene.add(brazier);

    const glowingCharcoalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b180c,
        emissive: 0xff4b14,
        emissiveIntensity: 1.9,
        roughness: 0.88,
      })
    );
    for (let c = 0; c < 6; c += 1) {
      const log = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.028, 0.026, 0.24, 10)),
        glowingCharcoalMat
      );
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (c % 2 === 0 ? 1 : -1) * 0.22;
      log.position.set(-2.55 + c * 0.08, 1.045, -0.62 + (c % 3 - 1) * 0.06);
      scene.add(log);
    }

    // Sculpted Ceramic Sake Tokkuri Flasks & Ochoko Cups via LatheGeometry
    const tokkuriPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.032, 0.0),
      new THREE.Vector2(0.044, 0.045),
      new THREE.Vector2(0.038, 0.095),
      new THREE.Vector2(0.015, 0.135),
      new THREE.Vector2(0.022, 0.165),
      new THREE.Vector2(0.018, 0.168),
    ];
    const tokkuriGeo = trackGeo(new THREE.LatheGeometry(tokkuriPoints, 20));
    const ochokoGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.016, 0.034, 18));

    const bizenCeramicMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x342822, roughness: 0.38, metalness: 0.12 })
    );
    const celadonCeramicMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x8ea396, roughness: 0.22, metalness: 0.08 })
    );

    const sakePlacements: readonly { x: number; z: number; celadon?: boolean }[] = [
      { x: 1.08, z: 0.14, celadon: false }, // Right beside Seat #7 Geta Stage
      { x: -1.72, z: 0.12, celadon: true },
      { x: 2.15, z: 0.08, celadon: false },
      { x: 2.86, z: -0.78, celadon: true },
    ];
    for (const sp of sakePlacements) {
      const mat = sp.celadon ? celadonCeramicMat : bizenCeramicMat;
      const flask = new THREE.Mesh(tokkuriGeo, mat);
      flask.position.set(sp.x, 0.918, sp.z);
      flask.castShadow = true;
      scene.add(flask);

      const cup = new THREE.Mesh(ochokoGeo, mat);
      cup.position.set(sp.x + 0.075, 0.935, sp.z + 0.045);
      cup.castShadow = true;
      scene.add(cup);
    }

    // Tokonoma Ceramic Vase & Pine Ikebana (Far Right Alcove)
    const vase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 0.28, 18)),
      bizenCeramicMat
    );
    vase.position.set(2.96, 1.055, -2.02);
    scene.add(vase);

    const pineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2d4a36, roughness: 0.85 }));
    const branch = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.008, 0.014, 0.56, 8)),
      cedarMullionMat
    );
    branch.position.set(2.92, 1.38, -2.0);
    branch.rotation.z = 0.28;
    scene.add(branch);

    const pineCanopyA = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.11, 1)), pineMat);
    pineCanopyA.scale.set(1.5, 0.55, 1.2);
    pineCanopyA.position.set(2.83, 1.62, -2.0);
    scene.add(pineCanopyA);

    const pineCanopyB = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.08, 1)), pineMat);
    pineCanopyB.scale.set(1.4, 0.5, 1.1);
    pineCanopyB.position.set(3.01, 1.48, -1.96);
    scene.add(pineCanopyB);

    // -------------------------------------------------------------------------
    // 14 SELECTABLE HANDCRAFTED HINOKI STOOLS (S01 - S14)
    // -------------------------------------------------------------------------
    const stoolRigs: StoolRig[] = [];
    const stoolHitTargets: THREE.Object3D[] = [];

    const legGeo = trackGeo(new THREE.CylinderGeometry(0.017, 0.013, 0.54, 10));
    const seatWoodGeo = trackGeo(new THREE.CylinderGeometry(0.205, 0.19, 0.04, 24));
    const cushionGeo = trackGeo(new THREE.CylinderGeometry(0.188, 0.194, 0.036, 24));
    const backrestGeo = trackGeo(
      new THREE.CylinderGeometry(0.215, 0.215, 0.082, 22, 1, true, Math.PI * 0.68, Math.PI * 0.64)
    );
    const stileGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.012, 0.24, 8));
    const footrestGeo = trackGeo(new THREE.TorusGeometry(0.165, 0.009, 8, 24));
    const haloRingGeo = trackGeo(new THREE.RingGeometry(0.225, 0.27, 32));
    const hitCylGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.88, 12));
    const coasterGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.012, 0.09));

    const stoolLegMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.62 }));
    const brassRingMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc29b58, metalness: 0.72, roughness: 0.34 })
    );
    const invisibleHitMat = trackMat(
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );

    for (const seat of HINOKI_14_SEATS) {
      const group = new THREE.Group();
      group.position.set(seat.position.x, seat.position.y, seat.position.z);
      group.rotation.y = seat.facingYawRad;

      const woodAccentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xd1ad7a,
          roughness: 0.42,
          emissive: 0x000000,
          emissiveIntensity: 0,
        })
      );

      const cushionMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x242a34,
          roughness: 0.78,
          emissive: 0x000000,
          emissiveIntensity: 0,
        })
      );

      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xd4b483,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
        })
      );

      // 4 Tapered splayed legs
      const legOffsets: readonly [number, number][] = [
        [-0.14, -0.14],
        [0.14, -0.14],
        [-0.14, 0.14],
        [0.14, 0.14],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = new THREE.Mesh(legGeo, stoolLegMat);
        leg.position.set(lx, 0.27, lz);
        leg.rotation.z = lx > 0 ? 0.08 : -0.08;
        leg.rotation.x = lz > 0 ? -0.08 : 0.08;
        leg.castShadow = true;
        group.add(leg);
      }

      // Antique brass footrest ring
      const footrest = new THREE.Mesh(footrestGeo, brassRingMat);
      footrest.rotation.x = Math.PI / 2;
      footrest.position.y = 0.21;
      group.add(footrest);

      // Solid Kiso Hinoki seat pan
      const seatPan = new THREE.Mesh(seatWoodGeo, woodAccentMat);
      seatPan.position.y = 0.54;
      seatPan.castShadow = true;
      seatPan.receiveShadow = true;
      group.add(seatPan);

      // Upholstered Nishijin fabric cushion
      const cushion = new THREE.Mesh(cushionGeo, cushionMat);
      cushion.position.y = 0.576;
      cushion.castShadow = true;
      group.add(cushion);

      // Curved low wood backrest + 2 vertical stiles (at local -Z, rear of seated guest facing +Z)
      const leftStile = new THREE.Mesh(stileGeo, stoolLegMat);
      leftStile.position.set(-0.135, 0.66, -0.155);
      leftStile.rotation.x = -0.12;
      group.add(leftStile);

      const rightStile = new THREE.Mesh(stileGeo, stoolLegMat);
      rightStile.position.set(0.135, 0.66, -0.155);
      rightStile.rotation.x = -0.12;
      group.add(rightStile);

      const backrest = new THREE.Mesh(backrestGeo, woodAccentMat);
      backrest.position.set(0, 0.755, -0.02);
      group.add(backrest);

      // Floor selection halo ring
      const halo = new THREE.Mesh(haloRingGeo, ringMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.008;
      group.add(halo);

      // Invisible generous raycast target
      const hitMesh = new THREE.Mesh(hitCylGeo, invisibleHitMat);
      hitMesh.position.y = 0.44;
      hitMesh.userData.seatId = seat.id;
      group.add(hitMesh);
      stoolHitTargets.push(hitMesh);

      scene.add(group);

      // Subtle ceramic lacquer placemat coaster on the Hinoki counter edge directly facing each stool
      const coasterMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x1e1b18,
          roughness: 0.35,
          emissive: 0x000000,
          emissiveIntensity: 0,
        })
      );
      if (seat.id !== 'S07') {
        const coaster = new THREE.Mesh(coasterGeo, coasterMat);
        if (seat.seatNumber <= 10) {
          coaster.position.set(seat.position.x, 0.922, 0.44);
        } else {
          coaster.position.set(3.22, 0.922, seat.position.z);
          coaster.rotation.y = Math.PI / 2;
        }
        scene.add(coaster);
      }

      stoolRigs.push({
        seatId: seat.id,
        group,
        cushionMat,
        woodAccentMat,
        ringMat,
        coasterMat,
        baseY: seat.position.y,
      });
    }

    // -------------------------------------------------------------------------
    // FOREGROUND HERO STAGE — BLACK LACQUER GETA & SCULPTURAL 3D EDOMAE NIGIRI
    // -------------------------------------------------------------------------
    const getaGroup = new THREE.Group();
    getaGroup.position.set(GETA_ORIGIN.x, GETA_ORIGIN.y, GETA_ORIGIN.z);
    scene.add(getaGroup);

    const urushiLacquerMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x11100f,
        roughness: 0.14,
        metalness: 0.08,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      })
    );
    const goldTrimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9b36c, metalness: 0.78, roughness: 0.25 })
    );

    // Lacquer geta plank + two sculpted feet + hairline gold rim
    const getaTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.022, 0.21)), urushiLacquerMat);
    getaTop.position.y = 0.026;
    getaTop.castShadow = true;
    getaTop.receiveShadow = true;
    getaGroup.add(getaTop);

    const getaRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.384, 0.005, 0.214)), goldTrimMat);
    getaRim.position.y = 0.016;
    getaGroup.add(getaRim);

    const footGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.018, 0.17));
    const footL = new THREE.Mesh(footGeo, urushiLacquerMat);
    footL.position.set(-0.135, 0.009, 0);
    getaGroup.add(footL);
    const footR = new THREE.Mesh(footGeo, urushiLacquerMat);
    footR.position.set(0.135, 0.009, 0);
    getaGroup.add(footR);

    // Nigiri Hero Sub-Group (slightly rotated at authentic 18-degree Edomae serving angle)
    const nigiriGroup = new THREE.Group();
    nigiriGroup.position.set(-0.02, 0.038, 0.005);
    nigiriGroup.rotation.y = 0.24;
    getaGroup.add(nigiriGroup);

    // 1) Sculpted Akazu Shari Rice Mound
    const shariMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: shariTex.map,
        bumpMap: shariTex.bumpMap,
        bumpScale: 0.006,
        roughness: 0.52,
      })
    );
    const shariMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 32, 20)), shariMat);
    shariMesh.scale.set(1.42, 0.66, 0.78);
    shariMesh.position.set(0, 0.028, 0);
    shariMesh.castShadow = true;
    shariMesh.receiveShadow = true;
    nigiriGroup.add(shariMesh);

    // 2) Sculpted Fish Neta Drape (for Ōtoro, Nodoguro, Kohada)
    const netaMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: netaTex,
        roughness: courseStateRef.current.visuals.sheenRoughness,
        metalness: 0.02,
        clearcoat: 0.58,
        clearcoatRoughness: 0.18,
      })
    );
    const netaMesh = new THREE.Mesh(trackGeo(createSculptedNetaGeometry()), netaMat);
    netaMesh.position.set(0, 0.052, 0);
    netaMesh.castShadow = true;
    netaMesh.receiveShadow = true;
    nigiriGroup.add(netaMesh);

    // 3) Crisp Toasted Ariake Nori Belt (for nigiri accent)
    const noriMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x131b14,
        roughness: 0.78,
        metalness: 0.04,
      })
    );
    const noriRibbon = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.04, 0.0038, 8, 24)),
      noriMat
    );
    noriRibbon.scale.set(0.32, 0.72, 1.04);
    noriRibbon.rotation.y = Math.PI / 2;
    noriRibbon.position.set(0, 0.031, 0);
    nigiriGroup.add(noriRibbon);

    // 4) Hokkaido Bafun Uni Gunkan Sub-Group (toggled seamlessly when Uni selected)
    const gunkanGroup = new THREE.Group();
    gunkanGroup.visible = false;
    nigiriGroup.add(gunkanGroup);

    const gunkanWall = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.056, 0.052, 0.078, 28, 1, true)),
      noriMat
    );
    gunkanWall.scale.set(1.25, 1, 0.84);
    gunkanWall.position.set(0, 0.042, 0);
    gunkanGroup.add(gunkanWall);

    const uniLobeMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: netaTex,
        color: 0xffb347,
        roughness: 0.24,
        clearcoat: 0.65,
        clearcoatRoughness: 0.16,
      })
    );
    const uniLobeGeo = trackGeo(new THREE.SphereGeometry(0.017, 16, 12));
    for (let u = 0; u < 14; u += 1) {
      const angle = (u / 14) * Math.PI * 2;
      const ringR = u < 5 ? 0.014 : 0.036;
      const lobe = new THREE.Mesh(uniLobeGeo, uniLobeMat);
      lobe.scale.set(1.38, 0.66, 0.88);
      lobe.position.set(
        Math.cos(angle) * ringR * 1.18,
        0.072 + (u < 5 ? 0.014 : 0.003),
        Math.sin(angle) * ringR * 0.78
      );
      lobe.rotation.y = angle;
      lobe.castShadow = true;
      gunkanGroup.add(lobe);
    }

    // 5) Fresh Grated Shizuoka Wasabi, Translucent Gari Ginger & Ceramic Shōyu Dish
    const wasabi = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.017, 0.021, 7)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x7ca658, roughness: 0.82 }))
    );
    wasabi.position.set(0.118, 0.047, 0.008);
    getaGroup.add(wasabi);

    const soyDishRim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.028, 0.014, 24)),
      bizenCeramicMat
    );
    soyDishRim.position.set(0.125, 0.043, -0.052);
    getaGroup.add(soyDishRim);

    const soyMirror = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.003, 24)),
      trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x1a0b05,
          roughness: 0.05,
          clearcoat: 1.0,
        })
      )
    );
    soyMirror.position.set(0.125, 0.05, -0.052);
    getaGroup.add(soyMirror);

    const gariMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xefb9ad,
        roughness: 0.3,
        transparent: true,
        opacity: 0.9,
      })
    );
    for (let g = 0; g < 3; g += 1) {
      const petal = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.021, 14, 10)), gariMat);
      petal.scale.set(1.22, 0.16, 0.85);
      petal.position.set(0.112 + g * 0.011, 0.041 + g * 0.0045, 0.052 - g * 0.007);
      petal.rotation.set(0.18, 0.4 + g * 0.45, -0.14);
      getaGroup.add(petal);
    }

    // Hinoki Chopsticks (Hashi) on Ceramic Hashioki beside the Geta
    const hashioki = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.055, 0.016, 0.022)),
      celadonCeramicMat
    );
    hashioki.position.set(0.02, 0.008, 0.155);
    getaGroup.add(hashioki);

    const hashiGeo = trackGeo(new THREE.CylinderGeometry(0.0028, 0.0046, 0.24, 8));
    for (let hIdx = 0; hIdx < 2; hIdx += 1) {
      const stick = new THREE.Mesh(hashiGeo, hinokiMat);
      stick.rotation.z = Math.PI / 2;
      stick.position.set(0.04, 0.018, 0.148 + hIdx * 0.014);
      getaGroup.add(stick);
    }

    // Glowing Binchōtan Charcoal Sear Wand (glides over nigiri during active sear burst!)
    const searCharcoalGroup = new THREE.Group();
    searCharcoalGroup.visible = false;
    getaGroup.add(searCharcoalGroup);

    const searCharcoalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1c1512,
        emissive: 0xc9380c,
        emissiveIntensity: 0.95,
        roughness: 0.92,
      })
    );
    const searTipMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2d1006,
        emissive: 0xff5a12,
        emissiveIntensity: 2.1,
        roughness: 0.85,
      })
    );
    const binchotanStick = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.015, 0.019, 0.135, 10)),
      searCharcoalMat
    );
    binchotanStick.rotation.z = Math.PI / 2.6;
    searCharcoalGroup.add(binchotanStick);

    const binchotanHotTip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0155, 0.0165, 0.042, 10)),
      searTipMat
    );
    binchotanHotTip.rotation.z = Math.PI / 2.6;
    binchotanHotTip.position.set(-0.048, -0.022, 0);
    searCharcoalGroup.add(binchotanHotTip);

    const tongMetal = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 8)),
      bladeSteelMat
    );
    tongMetal.rotation.z = Math.PI / 2.6;
    tongMetal.position.set(0.11, 0.085, 0);
    searCharcoalGroup.add(tongMetal);

    // -------------------------------------------------------------------------
    // 60FPS BINCHŌTAN CHARCOAL EMBER BURST + AROMATIC SMOKE WISP PARTICLES
    // -------------------------------------------------------------------------
    let emberParticles: EmberParticleState[] = [];
    const emberPositions = new Float32Array(MAX_EMBERS * 3);
    const emberColors = new Float32Array(MAX_EMBERS * 3);
    const emberGeo = trackGeo(new THREE.BufferGeometry());
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
    emberGeo.setAttribute('color', new THREE.BufferAttribute(emberColors, 3));

    const emberMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.088,
        map: emberTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.98,
        blending: THREE.NormalBlending,
        depthWrite: false,
      })
    );
    const emberPoints = new THREE.Points(emberGeo, emberMat);
    emberPoints.frustumCulled = false;
    scene.add(emberPoints);

    // 48 True 3D Glowing Molten Charcoal Spark Shards (crisp in every GPU & SwiftShader viewport!)
    const SPARK_SHARDS = 48;
    const sparkShardGeo = trackGeo(new THREE.OctahedronGeometry(0.0055, 0));
    const sparkShardMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffd27a,
      })
    );
    const sparkShardMesh = new THREE.InstancedMesh(sparkShardGeo, sparkShardMat, SPARK_SHARDS);
    sparkShardMesh.frustumCulled = false;
    const dummyMatrix = new THREE.Matrix4();
    const dummyPos = new THREE.Vector3();
    const dummyQuat = new THREE.Quaternion();
    const dummyScale = new THREE.Vector3();
    const sparkColor = new THREE.Color();
    for (let i = 0; i < SPARK_SHARDS; i += 1) {
      dummyMatrix.makeTranslation(0, -20, 0);
      sparkShardMesh.setMatrixAt(i, dummyMatrix);
      sparkShardMesh.setColorAt(i, sparkColor.setHex(0xff9b32));
    }
    sparkShardMesh.instanceMatrix.needsUpdate = true;
    scene.add(sparkShardMesh);

    // Aromatic Smoke Wisps rising smoothly over the seared nigiri
    interface SmokeWisp {
      x: number;
      y: number;
      z: number;
      vy: number;
      age: number;
      maxAge: number;
      phase: number;
    }
    const smokeWisps: SmokeWisp[] = [];
    const smokePositions = new Float32Array(MAX_SMOKE * 3);
    const smokeColors = new Float32Array(MAX_SMOKE * 3);
    const smokeGeo = trackGeo(new THREE.BufferGeometry());
    smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
    smokeGeo.setAttribute('color', new THREE.BufferAttribute(smokeColors, 3));

    const smokeMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.32,
        map: smokeTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      })
    );
    const smokePoints = new THREE.Points(smokeGeo, smokeMat);
    smokePoints.frustumCulled = false;
    scene.add(smokePoints);

    const triggerEmberBurst = (seed: number) => {
      const fresh = spawnBinchotanEmberBurst(seed, MAX_EMBERS, {
        x: GETA_ORIGIN.x - 0.02,
        y: GETA_ORIGIN.y + 0.06,
        z: GETA_ORIGIN.z,
      });
      emberParticles = fresh;

      // Seed rising aromatic smoke wisps
      smokeWisps.length = 0;
      for (let i = 0; i < MAX_SMOKE; i += 1) {
        smokeWisps.push({
          x: GETA_ORIGIN.x - 0.06 + (i % 7) * 0.018,
          y: GETA_ORIGIN.y + 0.09 + (i / MAX_SMOKE) * 0.14,
          z: GETA_ORIGIN.z + ((i % 5) - 2) * 0.018,
          vy: 0.14 + (i % 4) * 0.035,
          age: (i / MAX_SMOKE) * 1.4,
          maxAge: 1.9 + (i % 3) * 0.45,
          phase: i * 0.7,
        });
      }
    };

    // -------------------------------------------------------------------------
    // LIVE REACT -> THREE.JS SYNCHRONIZATION HELPERS
    // -------------------------------------------------------------------------
    const updateStools = (
      snapshots: ReturnType<typeof getHinokiSeatStatuses>,
      hovered: HinokiSeatId | null,
      isDark: boolean
    ) => {
      const byId = new Map(snapshots.map((s) => [s.seat.id, s.status]));
      for (const rig of stoolRigs) {
        const status = byId.get(rig.seatId) ?? 'Available';
        const isHovered = hovered === rig.seatId;

        if (status === 'Selected') {
          rig.cushionMat.color.setHex(0xe5b85c);
          rig.cushionMat.emissive.setHex(0xb87c24);
          rig.cushionMat.emissiveIntensity = 0.42;
          rig.woodAccentMat.color.setHex(0xf2cf8a);
          rig.woodAccentMat.emissive.setHex(0x8c6222);
          rig.woodAccentMat.emissiveIntensity = 0.28;
          rig.ringMat.color.setHex(0xf5c86b);
          rig.ringMat.opacity = 0.92;
          rig.coasterMat.color.setHex(0xd4a64a);
          rig.coasterMat.emissive.setHex(0x7a5418);
          rig.coasterMat.emissiveIntensity = 0.35;
        } else if (status === 'Reserved') {
          rig.cushionMat.color.setHex(isDark ? 0x1b1715 : 0x6b6158);
          rig.cushionMat.emissive.setHex(0x521711);
          rig.cushionMat.emissiveIntensity = 0.18;
          rig.woodAccentMat.color.setHex(isDark ? 0x5c4b3c : 0x998773);
          rig.woodAccentMat.emissive.setHex(0x000000);
          rig.woodAccentMat.emissiveIntensity = 0;
          rig.ringMat.color.setHex(0xb83b2a);
          rig.ringMat.opacity = 0.42;
          rig.coasterMat.color.setHex(0x6e271f);
          rig.coasterMat.emissive.setHex(0x000000);
          rig.coasterMat.emissiveIntensity = 0;
        } else {
          rig.cushionMat.color.setHex(isHovered ? 0x3f4e63 : 0x222c3a);
          rig.cushionMat.emissive.setHex(isHovered ? 0x8f6b32 : 0x000000);
          rig.cushionMat.emissiveIntensity = isHovered ? 0.35 : 0;
          rig.woodAccentMat.color.setHex(isHovered ? 0xebd09e : 0xcfa974);
          rig.woodAccentMat.emissive.setHex(isHovered ? 0x5c4218 : 0x000000);
          rig.woodAccentMat.emissiveIntensity = isHovered ? 0.2 : 0;
          rig.ringMat.color.setHex(0xd4b483);
          rig.ringMat.opacity = isHovered ? 0.72 : 0.2;
          rig.coasterMat.color.setHex(0x1f1b18);
          rig.coasterMat.emissive.setHex(0x000000);
          rig.coasterMat.emissiveIntensity = 0;
        }
      }
    };

    const updateCourseVisuals = (state: JukuseiCourseState) => {
      paintDynamicNetaCanvas(netaCanvas, state);
      netaTex.needsUpdate = true;

      const isGunkan = state.visuals.presentationStyle === 'gunkan';
      netaMesh.visible = !isGunkan;
      noriRibbon.visible = !isGunkan && state.course.id === 'kohada_edomae';
      gunkanGroup.visible = isGunkan;

      netaMat.roughness = state.visuals.sheenRoughness;
      netaMat.clearcoat = 0.62 - state.visuals.searCharIntensity * 0.28;
      uniLobeMat.roughness = state.visuals.sheenRoughness;
      uniLobeMat.color.set(state.visuals.baseColorHex);
    };

    const updateAtmosphere = (isDark: boolean) => {
      scene.background = new THREE.Color(isDark ? 0x100e0c : 0xeae2d4);
      scene.fog = new THREE.FogExp2(isDark ? 0x100e0c : 0xeae2d4, isDark ? 0.048 : 0.028);
      renderer.toneMappingExposure = isDark ? 1.18 : 1.1;

      hemiLight.color.setHex(isDark ? 0xffe4bc : 0xfffaf0);
      hemiLight.groundColor.setHex(isDark ? 0x261d15 : 0xcabca6);
      hemiLight.intensity = isDark ? 0.68 : 1.18;
      keyDirLight.intensity = isDark ? 0.68 : 1.32;

      for (const pl of pendantLights) {
        pl.intensity = isDark ? 2.15 : 1.35;
      }
      getaSpot.intensity = isDark ? 2.9 : 1.9;
      shojiLightLeft.intensity = isDark ? 2.6 : 1.3;
      shojiLightRight.intensity = isDark ? 2.8 : 1.4;
      wingAccentLight.intensity = isDark ? 2.5 : 1.2;
      shojiPanelMat.emissive.setHex(isDark ? 0xd99242 : 0xfff0d4);
      shojiPanelMat.emissiveIntensity = isDark ? 0.62 : 0.42;

      floorMat.map = isDark ? darkFloorTex : lightFloorTex;
      floorMat.roughness = isDark ? 0.56 : 0.72;
      floorMat.needsUpdate = true;
      wallMat.color.setHex(isDark ? 0x1a1511 : 0xd9cebc);
    };

    // -------------------------------------------------------------------------
    // POINTER RAYCASTING & SMOOTH BOUNDED ORBIT DRAG
    // -------------------------------------------------------------------------
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let isDragging = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let dragMoved = false;
    let targetAzimuthOffset = 0;
    let targetPolarOffset = 0;
    let currentAzimuthOffset = 0;
    let currentPolarOffset = 0;

    const resetOrbit = () => {
      targetAzimuthOffset = 0;
      targetPolarOffset = 0;
    };

    const hitTestSeat = (clientX: number, clientY: number): HinokiSeatId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(stoolHitTargets, false);
      const seatId = hits[0]?.object.userData.seatId as HinokiSeatId | undefined;
      return seatId ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragMoved = false;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - pointerDownX;
        const dy = e.clientY - pointerDownY;
        if (Math.hypot(dx, dy) > 4) {
          dragMoved = true;
        }
        const preset = HINOKI_CAMERA_PRESETS[cameraModeRef.current];
        targetAzimuthOffset = Math.max(
          -preset.maxAzimuthOffset,
          Math.min(preset.maxAzimuthOffset, targetAzimuthOffset - dx * 0.0042)
        );
        targetPolarOffset = Math.max(
          preset.minPolarOffset,
          Math.min(preset.maxPolarOffset, targetPolarOffset + dy * 0.0028)
        );
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
        return;
      }

      const hovered = hitTestSeat(e.clientX, e.clientY);
      setHoveredSeatId((prev) => (prev === hovered ? prev : hovered));
      renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (!dragMoved) {
        const clicked = hitTestSeat(e.clientX, e.clientY);
        if (clicked) {
          handleSelectSeatRef.current(clicked);
        }
      }
    };

    const onPointerLeave = () => {
      isDragging = false;
      setHoveredSeatId(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    sceneControllerRef.current = {
      updateStools,
      updateCourseVisuals,
      updateAtmosphere,
      triggerEmberBurst,
      resetOrbit,
    };

    // Initial sync
    updateStools(seatSnapshots, null, initDark);
    updateCourseVisuals(courseStateRef.current);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const rw = Math.max(Math.round(entry.contentRect.width), 300);
      const rh = Math.max(Math.round(entry.contentRect.height), 280);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    });
    resizeObserver.observe(container);

    // -------------------------------------------------------------------------
    // 60FPS / 120HZ LIFECYCLE-GATED ANIMATION LOOP
    // -------------------------------------------------------------------------
    let rafId = 0;
    let lastTime = performance.now();
    let elapsedSec = 0;
    let lastSearUiSync = 0;
    let isTabVisible = !document.hidden;
    let isInViewport = true;
    const fpsMeter = createFpsTelemetryMeter(500);
    fpsMeter.reset(lastTime);

    const reducedMotionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    reducedMotionRef.current = Boolean(reducedMotionQuery?.matches);
    const onReducedMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotionRef.current = ev.matches;
    };
    reducedMotionQuery?.addEventListener('change', onReducedMotionChange);

    // Pre-allocated scratch math objects for zero per-frame GC allocation
    const baseOffsetVec = new THREE.Vector3();
    const sphericalScratch = new THREE.Spherical();
    const presetTargetVec = new THREE.Vector3();
    const desiredPosVec = new THREE.Vector3();
    const sparkEulerScratch = new THREE.Euler();

    const pauseLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (fpsTextRef.current) {
        fpsTextRef.current.textContent = fpsMeter.formatPaused(langRef.current);
      }
      if (fpsDotRef.current) {
        fpsDotRef.current.style.backgroundColor = 'var(--accent-hinoki)';
      }
    };

    const resumeLoop = () => {
      if (
        rafId !== 0 ||
        !shouldRunAnimationLoop({
          tabVisible: isTabVisible,
          inViewport: isInViewport,
          userPaused: isSimPausedRef.current,
        })
      ) {
        return;
      }
      lastTime = performance.now();
      fpsMeter.reset(lastTime);
      if (fpsDotRef.current) {
        fpsDotRef.current.style.backgroundColor = 'var(--accent-moss)';
      }
      rafId = window.requestAnimationFrame(animate);
    };

    const syncLoopState = () => {
      if (
        shouldRunAnimationLoop({
          tabVisible: isTabVisible,
          inViewport: isInViewport,
          userPaused: isSimPausedRef.current,
        })
      ) {
        resumeLoop();
      } else {
        pauseLoop();
      }
    };
    syncLoopStateRef.current = syncLoopState;

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      syncLoopState();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              isInViewport = entry.isIntersecting;
              syncLoopState();
            },
            { threshold: 0.05 }
          )
        : null;
    intersectionObserver?.observe(container);

    const animate = (now: number) => {
      if (
        !shouldRunAnimationLoop({
          tabVisible: isTabVisible,
          inViewport: isInViewport,
          userPaused: isSimPausedRef.current,
        })
      ) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      const safeDt = Math.max(0.001, dt);
      lastTime = now;
      const motionScale = getReducedMotionScale(reducedMotionRef.current);
      elapsedSec += safeDt * motionScale;

      const fpsSample = fpsMeter.sample(now);
      if (fpsSample && fpsTextRef.current) {
        fpsTextRef.current.textContent = fpsSample.label;
      }

      // 1. Smooth damped camera transition + subtle user orbit
      const preset = HINOKI_CAMERA_PRESETS[cameraModeRef.current];
      const damp = 1 - Math.exp(-5.4 * safeDt);
      currentAzimuthOffset += (targetAzimuthOffset - currentAzimuthOffset) * damp;
      currentPolarOffset += (targetPolarOffset - currentPolarOffset) * damp;

      baseOffsetVec.set(
        preset.position.x - preset.target.x,
        preset.position.y - preset.target.y,
        preset.position.z - preset.target.z
      );
      sphericalScratch.setFromVector3(baseOffsetVec);
      sphericalScratch.theta += currentAzimuthOffset;
      sphericalScratch.phi = Math.max(0.28, Math.min(Math.PI * 0.48, sphericalScratch.phi + currentPolarOffset));
      presetTargetVec.set(preset.target.x, preset.target.y, preset.target.z);
      desiredPosVec.setFromSpherical(sphericalScratch).add(presetTargetVec);

      camera.position.lerp(desiredPosVec, damp);
      currentTarget.lerp(presetTargetVec, damp);
      if (Math.abs(camera.fov - preset.fov) > 0.05) {
        camera.fov += (preset.fov - camera.fov) * damp;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(currentTarget);

      // 2. Subtle Kyoto architectural ambiance (Indigo Noren sway & Hearth fire flicker)
      norenPanels.forEach((panel, idx) => {
        panel.rotation.x = Math.sin(elapsedSec * 0.85 + idx * 0.9) * 0.035 * motionScale;
      });
      hearthLight.intensity =
        1.9 + (Math.sin(elapsedSec * 9.5) * 0.35 + Math.cos(elapsedSec * 14) * 0.2) * motionScale;
      glowingCharcoalMat.emissiveIntensity = 1.7 + Math.sin(elapsedSec * 7.2) * 0.35 * motionScale;

      // 3. Active Binchōtan Torch Sear Progression + Ember Sweeping
      if (isSearingRef.current) {
        const searElapsed = (now - searAnimStartRef.current) / 1000;
        const duration = 2.2;
        const progress = Math.min(1, searElapsed / duration);

        // Glide glowing Binchōtan wand across the top of the 3D nigiri
        searCharcoalGroup.visible = true;
        const sweepX = -0.105 + progress * 0.21;
        searCharcoalGroup.position.set(sweepX, 0.138 + Math.sin(progress * Math.PI * 3) * 0.008, 0.006);
        searCharcoalGroup.rotation.y = Math.sin(elapsedSec * 5) * 0.12;
        searFlashLight.intensity = (3.4 + Math.sin(elapsedSec * 28) * 0.9) * (1 - progress * 0.2);

        // Throttle React HUD sync slightly (~20fps) while canvas texture updates smoothly
        if (now - lastSearUiSync > 50 || progress >= 1) {
          lastSearUiSync = now;
          setSearProgress(Number(progress.toFixed(2)));
        }

        // Continuously replenish glowing sparks right above the sear contact ridge
        if (emberParticles.length < MAX_EMBERS) {
          const batch = spawnBinchotanEmberBurst(Math.floor(now) & 0xffff, 18, {
            x: GETA_ORIGIN.x + sweepX * 0.65,
            y: GETA_ORIGIN.y + 0.068,
            z: GETA_ORIGIN.z,
          });
          emberParticles.push(...batch.slice(0, MAX_EMBERS - emberParticles.length));
        }

        if (progress >= 1) {
          isSearingRef.current = false;
          setIsSearing(false);
          setSearProgress(1);
        }
      } else {
        searCharcoalGroup.visible = false;
        const lingeringHeat = searProgressRef.current;
        searFlashLight.intensity =
          lingeringHeat > 0.15
            ? lingeringHeat * (0.75 + Math.sin(elapsedSec * 6) * 0.18)
            : 0;

        // Lively post-sear glowing ember sparks & sizzle when freshly seared
        if (lingeringHeat > 0.45 && emberParticles.length < 44) {
          const extra = spawnBinchotanEmberBurst((Math.floor(now) + 17) & 0xffff, 8, {
            x: GETA_ORIGIN.x - 0.02,
            y: GETA_ORIGIN.y + 0.062,
            z: GETA_ORIGIN.z,
          });
          emberParticles.push(...extra.slice(0, 44 - emberParticles.length));
        }
      }

      // 4. Integrate Ember Burst Particle Kinematics (Points + 48 True 3D Glowing Spark Shards)
      const nextEmbers: EmberParticleState[] = [];
      for (let i = 0; i < emberParticles.length; i += 1) {
        const stepped = stepEmberParticle(emberParticles[i]!, safeDt, 0.028);
        if (stepped.age < stepped.maxAge && stepped.heat > 0.04) {
          nextEmbers.push(stepped);
        }
      }
      emberParticles = nextEmbers;

      const posAttr = emberGeo.attributes.position as THREE.BufferAttribute;
      const colAttr = emberGeo.attributes.color as THREE.BufferAttribute;
      for (let i = 0; i < MAX_EMBERS; i += 1) {
        const p = emberParticles[i];
        if (p) {
          posAttr.setXYZ(i, p.x, p.y, p.z);
          // Vivid blackbody spark gradient: white-gold -> molten orange -> glowing vermilion
          const h = p.heat;
          colAttr.setXYZ(i, 1.0, 0.32 + h * 0.66, 0.04 + Math.pow(h, 2.0) * 0.65);
        } else {
          posAttr.setXYZ(i, 0, -20, 0);
          colAttr.setXYZ(i, 0, 0, 0);
        }
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      for (let i = 0; i < SPARK_SHARDS; i += 1) {
        const p = emberParticles[i * 2] ?? emberParticles[i];
        if (p) {
          dummyPos.set(p.x, p.y, p.z);
          const s = (0.55 + p.heat * 1.15) * (isSearingRef.current ? 1.25 : 0.9);
          dummyScale.set(s * 0.65, s * 1.85, s * 0.65);
          sparkEulerScratch.set(p.age * 5, p.age * 7, p.vx * 3);
          dummyQuat.setFromEuler(sparkEulerScratch);
          dummyMatrix.compose(dummyPos, dummyQuat, dummyScale);
          sparkShardMesh.setMatrixAt(i, dummyMatrix);
          sparkColor.setRGB(1.0, 0.35 + p.heat * 0.62, 0.06 + Math.pow(p.heat, 1.8) * 0.72);
          sparkShardMesh.setColorAt(i, sparkColor);
        } else {
          dummyMatrix.makeTranslation(0, -20, 0);
          sparkShardMesh.setMatrixAt(i, dummyMatrix);
        }
      }
      sparkShardMesh.instanceMatrix.needsUpdate = true;
      if (sparkShardMesh.instanceColor) {
        sparkShardMesh.instanceColor.needsUpdate = true;
      }

      // 5. Aromatic Rising Smoke Wisps
      const sPosAttr = smokeGeo.attributes.position as THREE.BufferAttribute;
      const sColAttr = smokeGeo.attributes.color as THREE.BufferAttribute;
      const smokeActive = isSearingRef.current || searProgressRef.current > 0.15;

      for (let i = 0; i < MAX_SMOKE; i += 1) {
        const wisp = smokeWisps[i];
        if (wisp && smokeActive) {
          wisp.age += safeDt;
          if (wisp.age >= wisp.maxAge) {
            wisp.age = 0;
            wisp.x = GETA_ORIGIN.x - 0.05 + ((i * 19) % 10) * 0.011;
            wisp.y = GETA_ORIGIN.y + 0.095;
            wisp.z = GETA_ORIGIN.z + (((i * 7) % 5) - 2) * 0.014;
          }
          const life = wisp.age / wisp.maxAge;
          wisp.y += wisp.vy * safeDt;
          const swayX = Math.sin(elapsedSec * 1.9 + wisp.phase) * 0.032 * life;
          const swayZ = Math.cos(elapsedSec * 1.5 + wisp.phase) * 0.024 * life;
          const fade = Math.sin(life * Math.PI) * (isSearingRef.current ? 0.95 : 0.45);
          sPosAttr.setXYZ(i, wisp.x + swayX, wisp.y, wisp.z + swayZ);
          sColAttr.setXYZ(i, 0.92 * fade, 0.84 * fade, 0.76 * fade);
        } else {
          sPosAttr.setXYZ(i, 0, -20, 0);
          sColAttr.setXYZ(i, 0, 0, 0);
        }
      }
      sPosAttr.needsUpdate = true;
      sColAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    syncLoopState();

    return () => {
      syncLoopStateRef.current = null;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      intersectionObserver?.disconnect();
      reducedMotionQuery?.removeEventListener('change', onReducedMotionChange);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      sceneControllerRef.current = null;

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Push React state updates to live 3D scene cleanly
  useEffect(() => {
    sceneControllerRef.current?.updateStools(seatSnapshots, hoveredSeatId, theme === 'dark');
  }, [seatSnapshots, hoveredSeatId, theme]);

  useEffect(() => {
    sceneControllerRef.current?.updateCourseVisuals(jukuseiState);
  }, [jukuseiState]);

  useEffect(() => {
    sceneControllerRef.current?.updateAtmosphere(theme === 'dark');
  }, [theme]);

  const openSeatsCount = useMemo(
    () => seatSnapshots.filter((s) => s.status !== 'Reserved').length,
    [seatSnapshots]
  );

  const isVi = lang === 'vi';
  const hudGlassStyle: React.CSSProperties = {
    backgroundColor: theme === 'dark' ? 'rgba(13, 12, 11, 0.84)' : 'rgba(251, 248, 242, 0.9)',
    borderColor: 'var(--border-strong)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="flex items-stretch gap-3 sm:gap-4">
      <div className="gallery-frame min-w-0 flex-1 overflow-hidden">
        {/* Clean Plate Top Header Strip */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2 sm:px-5"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <div className="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.16em] uppercase">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--accent-moss)' }}
            />
            <span style={{ color: 'var(--text-secondary)' }}>
              {isVi ? 'QUẦY GỖ HINOKI 3D · 60FPS PBR' : '3D HINOKI COUNTER · 60FPS PBR'}
            </span>
            <span
              className="font-mono-num font-bold"
              style={{ color: 'var(--accent-vermilion-ink)' }}
            >
              {openSeatsCount}/14 {isVi ? 'TRỐNG' : 'OPEN'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span
              className="hidden font-mono-num text-[10px] tracking-[0.08em] sm:inline"
              style={{ color: 'var(--text-muted)' }}
            >
              {isVi ? 'Chạm ghế 3D · Kéo để xoay góc nhìn' : 'Click 3D Stools · Drag to Orbit'}
            </span>
            <span
              className="font-mono-num text-[10px] tracking-[0.1em]"
              style={{ color: 'var(--accent-hinoki-deep)' }}
            >
              {selectedWaveLabel}
            </span>
            <button
              type="button"
              onClick={() => setIsSimPaused((prev) => !prev)}
              aria-pressed={isSimPaused}
              data-testid="hinoki-3d-pause-toggle"
              title={isVi ? 'Tạm dừng / Chạy 3D (Space)' : 'Play / Pause 3D (Space)'}
              className="font-mono-num cursor-pointer border px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors hover:opacity-80"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              {isSimPaused ? (isVi ? 'CHẠY' : 'PLAY') : (isVi ? 'DỪNG' : 'PAUSE')}
            </button>
            {/* Throttled 500ms Live FPS / Frame-Time Telemetry Pill */}
            <span
              data-testid="fps-telemetry-pill"
              aria-label={isVi ? 'Thông số khung hình 3D trực tiếp' : 'Live 3D FPS and Frame-Time telemetry'}
              className="font-mono-num inline-flex items-center gap-1.5 border px-2 py-0.5 text-[10px] font-semibold"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              <span
                ref={fpsDotRef}
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: isSimPaused ? 'var(--accent-hinoki)' : 'var(--accent-moss)',
                }}
              />
              <span ref={fpsTextRef}>60 FPS · 16.7ms</span>
            </span>
          </div>
        </div>

        {/* 60FPS THREE.JS PBR VIEWPORT */}
        <div className="relative h-[305px] w-full sm:h-[360px] lg:h-[395px]">
          {webglError ? (
            <div
              className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
            >
              <p className="font-serif-display text-xl" style={{ color: 'var(--text-primary)' }}>
                {isVi ? 'Không gian 3D Hinoki đang chờ WebGL' : '3D Kyoto Hinoki Stage Fallback'}
              </p>
              <p className="mt-2 max-w-md text-xs" style={{ color: 'var(--text-secondary)' }}>
                {isVi
                  ? 'Trình duyệt hiện chưa bật WebGL. Bạn vẫn có thể chọn ghế S01–S14, ủ Jukusei và khóa chỗ ở bảng điều khiển bên dưới.'
                  : 'WebGL acceleration is unavailable in this environment. Full S01–S14 lock & Jukusei chemistry controls remain active below.'}
              </p>
            </div>
          ) : (
            <div ref={mountRef} data-testid="hinoki-3d-canvas-host" className="h-full w-full" />
          )}

          {/* TOP-LEFT FLOATING CAMERA MODE SWITCHER */}
          <div
            role="group"
            aria-label="3D Camera Modes"
            className="absolute top-2.5 left-2.5 z-10 flex flex-wrap items-center gap-1 border p-1 backdrop-blur-md sm:top-3.5 sm:left-3.5"
            style={hudGlassStyle}
          >
            {(
              [
                {
                  id: 'counter_theater' as const,
                  label: isVi ? 'TOÀN QUẦY' : 'COUNTER THEATER',
                  Icon: CameraTheaterIcon,
                },
                {
                  id: 'seat7_pov' as const,
                  label: isVi ? 'GHẾ #7 POV' : 'SEAT #7 CHEF POV',
                  Icon: EyePovIcon,
                },
                {
                  id: 'macro_nigiri' as const,
                  label: isVi ? 'CẬN CẢNH NIGIRI' : 'MACRO NIGIRI',
                  Icon: MacroLensIcon,
                },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = cameraMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`cam-${id}`}
                  aria-pressed={active}
                  onClick={() => handleCameraSwitch(id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-[9px] font-semibold tracking-[0.1em] uppercase transition-colors sm:px-2.5 sm:py-1.5 sm:text-[10px]"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-vermilion)',
                          color: 'var(--text-on-vermilion)',
                        }
                      : {
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* TOP-RIGHT COURSE SELECTOR & BINCHŌTAN AUDIO TOGGLE */}
          <div
            className="absolute top-2.5 right-2.5 z-10 hidden items-center gap-1 border p-1 backdrop-blur-md md:flex sm:top-3.5 sm:right-3.5"
            style={hudGlassStyle}
          >
            {EDOMAE_3D_COURSES.map((course) => {
              const active = course.id === courseId;
              return (
                <button
                  key={course.id}
                  type="button"
                  data-testid={`course-${course.id}`}
                  aria-pressed={active}
                  onClick={() => setCourseId(course.id)}
                  className="cursor-pointer px-2 py-1 text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-sumi)',
                          color: 'var(--text-on-sumi)',
                        }
                      : {
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {course.shortLabel}
                </button>
              );
            })}
            <button
              type="button"
              data-testid="toggle-binchotan-audio"
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute Binchōtan sear crackle' : 'Enable Binchōtan sear crackle'}
              title={soundEnabled ? 'Binchōtan Audio ON' : 'Binchōtan Audio Muted'}
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="ml-0.5 inline-flex h-[26px] w-[26px] cursor-pointer items-center justify-center border transition-colors"
              style={{
                borderColor: 'var(--border-hairline)',
                color: soundEnabled ? 'var(--accent-vermilion-ink)' : 'var(--text-muted)',
              }}
            >
              {soundEnabled ? (
                <VolumeOnIcon className="h-3.5 w-3.5" />
              ) : (
                <VolumeOffIcon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* SUBTLE BOTTOM-LEFT HOVER/ACTIVE CALLOUT PILL INSIDE STAGE */}
          <div
            className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 flex items-center gap-2.5 border px-2.5 py-1.5 backdrop-blur-md sm:bottom-3.5 sm:left-3.5"
            style={hudGlassStyle}
          >
            <span
              className="font-mono-num px-1.5 py-0.5 text-[10px] font-bold tracking-[0.12em]"
              style={{
                backgroundColor: 'var(--accent-hinoki-soft)',
                color: 'var(--accent-hinoki-deep)',
              }}
            >
              {hoveredSeatId ?? activeSeat.id}
            </span>
            <div className="leading-tight">
              <div className="font-mono-num text-[10px] font-semibold tracking-[0.06em]">
                {hoveredSeatId
                  ? isVi
                    ? getHinokiSeatById(hoveredSeatId).sightlineBadgeVi
                    : getHinokiSeatById(hoveredSeatId).sightlineBadgeEn
                  : isVi
                    ? activeSeat.sightlineBadgeVi
                    : activeSeat.sightlineBadgeEn}
              </div>
              <div className="hidden text-[9px] sm:block" style={{ color: 'var(--text-muted)' }}>
                {hoveredSeatId
                  ? isVi
                    ? getHinokiSeatById(hoveredSeatId).wingLabelVi
                    : getHinokiSeatById(hoveredSeatId).wingLabelEn
                  : isVi
                    ? activeSeat.wingLabelVi
                    : activeSeat.wingLabelEn}
              </div>
            </div>
          </div>

          {/* SUBTLE BOTTOM-RIGHT LIVE JUKUSEI & SEAR READOUT BADGE */}
          <div
            className="pointer-events-none absolute right-2.5 bottom-2.5 z-10 hidden items-center gap-3 border px-3 py-1.5 backdrop-blur-md sm:right-3.5 sm:bottom-3.5 sm:flex"
            style={hudGlassStyle}
          >
            <div>
              <div className="font-jp-serif text-[11px] font-semibold leading-tight">
                {jukuseiState.course.nameEn}{' '}
                <span className="font-normal opacity-75">{jukuseiState.course.nameJp}</span>
              </div>
              <div className="font-mono-num mt-0.5 flex items-center gap-2 text-[9px]" style={{ color: 'var(--text-muted)' }}>
                <span>IMP {jukuseiState.impMgPer100g} mg/100g</span>
                <span>·</span>
                <span style={{ color: 'var(--accent-hinoki-deep)' }}>
                  {jukuseiState.optimalSakeTempC}°C {jukuseiState.sakeTempGradeJp}
                </span>
                {jukuseiState.visuals.crustCaramelizationPct > 0 && (
                  <>
                    <span>·</span>
                    <span style={{ color: 'var(--accent-vermilion-ink)' }}>
                      SEAR {jukuseiState.visuals.crustCaramelizationPct}% ({jukuseiState.visuals.surfaceTempC}°C)
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* MOBILE COURSE SELECTOR STRIP (< md) */}
        <div
          className="flex flex-wrap items-center justify-between gap-1.5 border-t px-3 py-2 md:hidden"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          <div className="flex flex-wrap items-center gap-1">
            {EDOMAE_3D_COURSES.map((course) => {
              const active = course.id === courseId;
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => setCourseId(course.id)}
                  className="cursor-pointer border px-2 py-1 text-[10px] font-semibold tracking-[0.06em] uppercase"
                  style={
                    active
                      ? {
                          borderColor: 'var(--accent-sumi)',
                          backgroundColor: 'var(--accent-sumi)',
                          color: 'var(--text-on-sumi)',
                        }
                      : {
                          borderColor: 'var(--border-hairline)',
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {course.shortLabel}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute sear sound' : 'Enable sear sound'}
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-card)',
              color: soundEnabled ? 'var(--accent-vermilion-ink)' : 'var(--text-muted)',
            }}
          >
            {soundEnabled ? <VolumeOnIcon className="h-3.5 w-3.5" /> : <VolumeOffIcon className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* INTEGRATED ARCHITECTURAL KYOTO STAGE CONSOLE DOCK (ZERO CANVAS OVERLAP!) */}
        <div
          className="grid grid-cols-1 divide-y border-t lg:grid-cols-12 lg:divide-x lg:divide-y-0"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          {/* LEFT DOCK: 14-SEAT RAYCAST & ANTI-ORPHAN LOCK (409) */}
          <div className="p-3 sm:px-4 sm:py-3 lg:col-span-6" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="font-mono-num text-[10px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--accent-hinoki-deep)' }}
                >
                  {isVi ? 'KHÓA GHẾ 3D · CHỐNG GHẾ LẺ' : '3D SEAT LOCK · ANTI-ORPHAN'}
                </span>
                <span
                  className="font-mono-num border px-1.5 py-0.5 text-[10px] font-bold"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {candidateSeatIds.join(' + ')}
                </span>
              </div>

              {/* 1 Pax / 2 Pax Pair Toggle */}
              <div
                role="group"
                aria-label="Seat lock party size"
                className="inline-flex border p-0.5 text-[10px] font-semibold"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                {([1, 2] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    data-testid={`party-mode-${sz}`}
                    aria-pressed={partyMode === sz}
                    onClick={() => {
                      setPartyMode(sz);
                      setLockBanner(null);
                    }}
                    className="cursor-pointer px-2 py-0.5 transition-colors"
                    style={
                      partyMode === sz
                        ? { backgroundColor: 'var(--accent-sumi)', color: 'var(--text-on-sumi)' }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    {sz} {isVi ? 'Khách' : sz === 1 ? 'Solo' : 'Pair'}
                  </button>
                ))}
              </div>
            </div>

            {/* Tactile S01–S14 Micro-Seat Selector Strip synced 1:1 with 3D Stools */}
            <div className="mt-2.5 grid grid-cols-7 gap-1 sm:grid-cols-14">
              {seatSnapshots.map(({ seat, status }) => {
                const isSelected = status === 'Selected';
                const isReserved = status === 'Reserved';
                return (
                  <button
                    key={seat.id}
                    type="button"
                    data-testid={`seat-pill-${seat.id}`}
                    onClick={() => handleSelectSeat(seat.id)}
                    aria-pressed={isSelected}
                    title={`${seat.id} · ${seat.sightlineBadgeEn} · ${status}`}
                    className="font-mono-num cursor-pointer border py-1 text-center text-[9px] font-semibold transition-all"
                    style={
                      isSelected
                        ? {
                            borderColor: 'var(--accent-hinoki)',
                            backgroundColor: 'var(--accent-hinoki)',
                            color: '#16110C',
                          }
                        : isReserved
                          ? {
                              borderColor: 'var(--seat-occupied-stroke)',
                              backgroundColor: 'var(--seat-occupied-fill)',
                              color: 'var(--text-muted)',
                              opacity: 0.72,
                            }
                          : {
                              borderColor: 'var(--border-hairline)',
                              backgroundColor: 'var(--bg-elevated)',
                              color: 'var(--text-primary)',
                            }
                    }
                  >
                    {seat.id}
                  </button>
                );
              })}
            </div>

            {/* Sightline + Acoustics + 1-Click LOCK SEAT (409) */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]">
                  <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {isVi ? activeSeat.sightlineBadgeVi : activeSeat.sightlineBadgeEn}
                  </span>
                  <span style={{ color: 'var(--border-strong)' }}>|</span>
                  <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                    {isVi ? 'Âm học' : 'Acoustics'} {activeSeat.acousticsProximity}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px]">
                  {antiOrphanEval.httpStatus === 200 ? (
                    <CheckIcon className="h-3 w-3 shrink-0 text-[var(--accent-moss)]" />
                  ) : (
                    <AlertIcon className="h-3 w-3 shrink-0 text-[var(--accent-vermilion-ink)]" />
                  )}
                  <span
                    className="truncate"
                    style={{
                      color:
                        antiOrphanEval.httpStatus === 200
                          ? 'var(--accent-moss)'
                          : 'var(--accent-vermilion-ink)',
                    }}
                  >
                    {lockBanner
                      ? lockBanner.text
                      : isVi
                        ? antiOrphanEval.messageVi
                        : antiOrphanEval.messageEn}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {antiOrphanEval.httpStatus === 409 && antiOrphanEval.suggestedAlternative.length > 0 && (
                  <button
                    type="button"
                    data-testid="btn-apply-orphan-fix"
                    onClick={() => handleApplySuggestion(antiOrphanEval.suggestedAlternative)}
                    className="cursor-pointer border px-2 py-2 text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors"
                    style={{
                      borderColor: 'var(--accent-hinoki)',
                      color: 'var(--accent-hinoki-deep)',
                    }}
                  >
                    {isVi ? 'Dời' : 'Shift'} {antiOrphanEval.suggestedAlternative.join('+')}
                  </button>
                )}
                <button
                  type="button"
                  data-testid="btn-lock-seat-409"
                  onClick={handleLockSeat409}
                  className="inline-flex cursor-pointer items-center gap-1.5 border px-3 py-2 text-[10px] font-semibold tracking-[0.12em] uppercase transition-opacity hover:opacity-90"
                  style={{
                    borderColor: 'var(--accent-vermilion)',
                    backgroundColor: 'var(--accent-vermilion)',
                    color: 'var(--text-on-vermilion)',
                  }}
                >
                  <LockSeatIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>{isVi ? 'KHÓA GHẾ (409)' : 'LOCK SEAT (409)'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT DOCK: JUKUSEI AGING SCRUBBER (DAY 1 -> 14) & BINCHŌTAN TORCH SEAR */}
          <div className="p-3 sm:px-4 sm:py-3 lg:col-span-6" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="font-mono-num text-[10px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--accent-hinoki-deep)' }}
                >
                  {isVi ? 'Ủ KHÔ JUKUSEI (熟成)' : 'JUKUSEI DRY-AGING (熟成)'}
                </span>
                <span
                  className="font-mono-num px-1.5 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor:
                      jukuseiState.maturationPhase === 'PEAK_UMAMI'
                        ? 'var(--accent-moss-soft)'
                        : 'var(--accent-hinoki-soft)',
                    color:
                      jukuseiState.maturationPhase === 'PEAK_UMAMI'
                        ? 'var(--accent-moss)'
                        : 'var(--accent-hinoki-deep)',
                  }}
                >
                  {isVi ? `Ngày ${agingDay}` : `Day ${agingDay}`} ·{' '}
                  {isVi ? jukuseiState.phaseLabelVi : jukuseiState.phaseLabelEn}
                </span>
              </div>

              <span className="font-mono-num text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                {jukuseiState.course.sakePairingName.split(' ').slice(0, 3).join(' ')}
              </span>
            </div>

            {/* Interactive Day 1..14 Scrubber */}
            <div className="mt-2.5 flex items-center gap-3">
              <span className="font-mono-num shrink-0 text-[9px] uppercase" style={{ color: 'var(--text-muted)' }}>
                D1 {isVi ? 'Tươi' : 'Fresh'}
              </span>
              <input
                type="range"
                data-testid="slider-jukusei-day"
                aria-label="Jukusei dry-aging day"
                min={JUKUSEI_3D_MIN_DAY}
                max={JUKUSEI_3D_MAX_DAY}
                step={1}
                value={agingDay}
                onChange={(e) => setAgingDay(Number(e.target.value))}
                className="kuro-slider flex-1"
              />
              <span className="font-mono-num shrink-0 text-[9px] uppercase" style={{ color: 'var(--text-muted)' }}>
                D14 {isVi ? 'Cô Đọng' : 'Aged'}
              </span>
            </div>

            {/* Chemistry Telemetry Strip + BINCHŌTAN TORCH SEAR Action */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="grid grid-cols-3 gap-2.5 text-left sm:gap-4">
                <div>
                  <div className="font-mono-num text-[9px] uppercase" style={{ color: 'var(--text-muted)' }}>
                    Umami IMP
                  </div>
                  <div className="font-mono-num text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    {jukuseiState.impMgPer100g}{' '}
                    <span className="text-[9px] font-normal opacity-75">mg</span>
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-[9px] uppercase" style={{ color: 'var(--text-muted)' }}>
                    {isVi ? 'Độ Mềm' : 'Tenderness'}
                  </div>
                  <div className="font-mono-num text-xs font-bold" style={{ color: 'var(--accent-moss)' }}>
                    {jukuseiState.tendernessScore}%
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-[9px] uppercase" style={{ color: 'var(--text-muted)' }}>
                    {isVi ? 'Nhiệt Sake' : 'Sake Temp'}
                  </div>
                  <div className="font-mono-num text-xs font-bold" style={{ color: 'var(--accent-hinoki-deep)' }}>
                    {jukuseiState.optimalSakeTempC}°C{' '}
                    <span className="font-jp-serif text-[10px] font-normal">
                      {jukuseiState.sakeTempGradeJp}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {searProgress > 0.05 && (
                  <button
                    type="button"
                    data-testid="btn-reset-sear"
                    onClick={handleResetSear}
                    aria-label={isVi ? 'Đặt lại lớp nướng' : 'Reset sear crust'}
                    title={isVi ? 'Trả về nguyên bản tươi' : 'Reset sear to raw cut'}
                    className="inline-flex h-[32px] w-[32px] cursor-pointer items-center justify-center border transition-colors"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <ResetSparkIcon className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  data-testid="btn-binchotan-sear"
                  onClick={handleTriggerBinchotanSear}
                  className="inline-flex cursor-pointer items-center gap-1.5 border px-3 py-2 text-[10px] font-semibold tracking-[0.12em] uppercase transition-all hover:opacity-90"
                  style={{
                    borderColor: isSearing ? '#F2994A' : 'var(--accent-hinoki)',
                    backgroundColor: isSearing ? '#C84B1C' : 'var(--accent-sumi)',
                    color: isSearing ? '#FFF8EE' : 'var(--text-on-sumi)',
                  }}
                >
                  <FlameSearIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {isSearing
                      ? isVi
                        ? 'ĐANG NƯỚNG THAN...'
                        : 'SEARING EMBER...'
                      : isVi
                        ? 'NƯỚNG THAN BINCHŌTAN'
                        : 'BINCHŌTAN TORCH SEAR'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Vertical Japanese Tanzaku Poetry Accent Slip (Desktop) */}
      <aside
        aria-hidden="true"
        className="hidden shrink-0 flex-col items-center justify-between border py-4 xl:flex"
        style={{
          width: '38px',
          borderColor: 'var(--border-hairline)',
          backgroundColor: 'var(--bg-card)',
        }}
      >
        <span
          className="h-1.5 w-1.5"
          style={{ backgroundColor: 'var(--accent-vermilion)' }}
        />
        <span
          className="writing-vertical-rl font-jp-serif text-xs tracking-[0.32em]"
          style={{ color: 'var(--text-secondary)' }}
        >
          木曽檜一木造り・十四席
        </span>
        <span
          className="font-mono-num text-[9px] tracking-widest"
          style={{ color: 'var(--accent-hinoki)' }}
        >
          XIV
        </span>
      </aside>
    </div>
  );
};
