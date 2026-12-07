import * as THREE from 'three';
import {
  AtelierSoftboxPMREM,
  StudioStageRuntime,
  clampShadowMapSize,
  createArchitecturalConcretePbr,
  createArchitecturalWoodPbr,
  createBrushedMetalPbr,
  createInteriorParallaxMaterial,
  createItalianTravertinePbr,
  createSectionCutawayMaterial,
  createVolumetricFieldMaterial,
  dampValue,
  dampVector3,
  resolveShadowMapType,
  updateSectionCutawayUniforms,
  updateVolumetricFieldUniforms,
  type DisposableRegistry,
} from '../graphics';
import {
  HINOKI_14_SEATS,
  spawnBinchotanEmberBurst,
  stepEmberParticle,
  type EmberParticleState,
  type HinokiSeatId,
  type HinokiSeatSnapshot,
  type JukuseiCourseState,
} from './hinoki3dEngine';
import {
  getCameraPresetForState,
  type GinzaCameraMode,
  type GinzaLightingMood,
  type PlatingVisualStyle,
} from './omakaseWorkbenchEngine';
import { createLivingOmakaseActors } from './livingOmakaseActors';
import {
  advanceOmakaseDirectorState,
  createInitialOmakaseDirectorState,
  evaluateOmakaseChoreography,
  type OmakaseActivityPhaseId,
  type OmakaseDirectorState,
} from './omakaseActivityDirector';
import {
  advanceOmakaseTourState,
  createInitialOmakaseTourState,
  createTourCameraSample,
  getOmakaseTourStop,
  jumpToOmakaseTourStop,
  sampleOmakaseTourCamera,
  startOmakaseTour,
  stopOmakaseTour,
  type OmakaseTourState,
  type OmakaseTourStopId,
} from './omakaseGuidedTour';

export interface GinzaSanctuarySyncState {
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
  readonly isPaused: boolean;
  readonly activityPhase?: OmakaseActivityPhaseId;
  readonly activityAutoCycle?: boolean;
  readonly tourActive?: boolean;
  readonly tourStopIndex?: number;
  readonly tourCommandNonce?: number;
}

export interface GinzaSanctuaryCallbacks {
  readonly onSelectSeat: (seatId: HinokiSeatId) => void;
  readonly onHoverSeat: (seatId: HinokiSeatId | null) => void;
  readonly onClickHeroPlate: () => void;
  readonly onActivityPhaseChange?: (phase: OmakaseActivityPhaseId) => void;
  readonly onTourStopChange?: (stopIndex: number, stopId: OmakaseTourStopId) => void;
  readonly onTourCancel?: () => void;
}

export interface GinzaSanctuaryController {
  syncState(state: GinzaSanctuarySyncState): void;
  triggerEmberBurst(seed: number): void;
  resetOrbit(): void;
  dispose(): void;
}

const HERO_PLATE_POS = new THREE.Vector3(0.35, 0.925, 0.18);
const MAX_EMBERS = 96;

// ---------------------------------------------------------------------------
// Bespoke Custom GLSL Shaders for Ginza Sanctuary Atmosphere
// ---------------------------------------------------------------------------

function createShojiBacklitWashiMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWarmth: { value: 1.0 },
      uBrightness: { value: 0.8 },
      uCoreColor: { value: new THREE.Color('#ecc282') },
      uEdgeColor: { value: new THREE.Color('#7a481e') },
      uBambooShadowColor: { value: new THREE.Color('#422611') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWarmth;
      uniform float uBrightness;
      uniform vec3 uCoreColor;
      uniform vec3 uEdgeColor;
      uniform vec3 uBambooShadowColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.12);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        // Handmade kozo mulberry paper organic fiber weave
        float fiberA = noise(vUv * vec2(46.0, 9.0));
        float fiberB = noise(vUv * vec2(11.0, 52.0));
        float kozo = 0.90 + 0.10 * (fiberA * 0.55 + fiberB * 0.45);

        // Soft warm backlit lanterns behind each shoji bay
        float bayX = fract(vUv.x * 4.0) - 0.5;
        float bayY = vUv.y - 0.46;
        float lantern = exp(-(bayX * bayX * 4.2 + bayY * bayY * 3.1));

        // Gentle silhouetted Japanese bamboo fronds swaying behind backlit rice paper
        float sway = sin(uTime * 0.65 + vUv.y * 2.4) * 0.015;
        float stalk1 = smoothstep(0.022, 0.005, abs(vUv.x - (0.18 + sway + vUv.y * 0.03)));
        float stalk2 = smoothstep(0.018, 0.004, abs(vUv.x - (0.82 - sway * 0.8 - vUv.y * 0.025)));
        float leafWave = sin((vUv.x * 26.0 + vUv.y * 14.0) + sway * 18.0);
        float foliage = smoothstep(0.62, 0.92, leafWave) * smoothstep(0.25, 0.85, vUv.y) *
          (smoothstep(0.18, 0.02, abs(vUv.x - 0.19)) + smoothstep(0.16, 0.02, abs(vUv.x - 0.81)));
        float shadowMask = clamp((stalk1 + stalk2) * 0.24 + foliage * 0.18, 0.0, 0.34);

        // Subtle warm candlelight pulse
        float flicker = 0.97 + 0.03 * sin(uTime * 2.8 + vWorldPos.x * 1.4);

        vec3 base = mix(uEdgeColor, uCoreColor, clamp(lantern * 0.82 + 0.18, 0.0, 1.0));
        base *= kozo * flicker;
        base = mix(base, uBambooShadowColor, shadowMask);

        vec3 col = base * (0.72 + 0.58 * uWarmth) * uBrightness;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  mat.userData.tvtCustomShader = 'ShojiBacklitWashiGLSL';
  return mat;
}

function createPendantLightConeMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#ffcb82') },
      uOpacity: { value: 0.16 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        // Soft edge fade so spotlight cone never shows hard geometric boundaries
        float edgeSoft = pow(abs(dot(N, V)), 1.65);
        float verticalFade = smoothstep(0.0, 0.65, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float mote = 0.88 + 0.12 * sin(vWorldPos.y * 9.0 - uTime * 1.4 + vWorldPos.x * 3.0);
        float alpha = edgeSoft * verticalFade * uOpacity * mote;
        gl_FragColor = vec4(uColor * (1.15 + 0.35 * vUv.y), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  mat.userData.tvtCustomShader = 'PendantLightConeGLSL';
  return mat;
}

function createBinchotanEmberMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeatBoost: { value: 0.45 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeatBoost;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;

      void main() {
        float pulse = 0.5 + 0.5 * sin(uTime * 3.4 + vWorldPos.x * 16.0 + vWorldPos.z * 14.0);
        float crack = smoothstep(0.35, 0.92, sin(vUv.x * 22.0) * cos(vUv.y * 18.0 + uTime * 0.4) * 0.5 + 0.5);
        float heat = clamp(0.32 + uHeatBoost * 0.65 + pulse * 0.24 + crack * 0.35, 0.0, 1.4);

        vec3 ash = vec3(0.09, 0.07, 0.07);
        vec3 crimson = vec3(0.95, 0.22, 0.04);
        vec3 amber = vec3(1.45, 0.72, 0.16);
        vec3 whiteHot = vec3(2.1, 1.75, 1.15);

        vec3 col = mix(ash, crimson, smoothstep(0.15, 0.55, heat));
        col = mix(col, amber, smoothstep(0.55, 0.92, heat));
        col = mix(col, whiteHot, smoothstep(0.95, 1.32, heat));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  mat.userData.tvtCustomShader = 'BinchotanEmberGlowGLSL';
  return mat;
}

// ---------------------------------------------------------------------------
// Procedural Canvas Textures (Akazu Rice, Dynamic Fish Neta, Bizen Glaze, Scroll)
// ---------------------------------------------------------------------------

function createAkazuShariPbr(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = '#E6D4B4';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 420; i += 1) {
    const gx = rand() * size;
    const gy = rand() * size;
    const rx = 5.4 + rand() * 3.0;
    const ry = 2.7 + rand() * 1.4;
    const rot = (rand() - 0.5) * Math.PI;
    const light = 226 + Math.round(rand() * 24);

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(${light}, ${light - 14}, ${light - 34}, 0.95)`;
    ctx.strokeStyle = 'rgba(150, 120, 82, 0.36)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 252, 245, 0.6)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.24, -ry * 0.2, rx * 0.35, ry * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    bCtx.save();
    bCtx.translate(gx, gy);
    bCtx.rotate(rot);
    bCtx.fillStyle = '#E4E4E4';
    bCtx.beginPath();
    bCtx.ellipse(0, 0, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }

  const map = registry.track(new THREE.CanvasTexture(c));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(2.4, 2.4);

  const bumpMap = registry.track(new THREE.CanvasTexture(b));
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.4, 2.4);

  return { map, bumpMap };
}

function createBizenCeramicPbr(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rC = document.createElement('canvas');
  rC.width = size;
  rC.height = size;
  const rCtx = rC.getContext('2d')!;
  const bC = document.createElement('canvas');
  bC.width = size;
  bC.height = size;
  const bCtx = bC.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 130);
  grad.addColorStop(0, '#362d28');
  grad.addColorStop(0.55, '#241e1b');
  grad.addColorStop(1, '#191513');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#9c9c9c';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle kiln ash speckles & wheel-thrown concentric rings
  for (let ring = 12; ring < 126; ring += 7) {
    ctx.strokeStyle = 'rgba(182, 136, 94, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(128, 128, ring, 0, Math.PI * 2);
    ctx.stroke();

    bCtx.strokeStyle = ring % 14 === 0 ? 'rgba(165,165,165,0.4)' : 'rgba(95,95,95,0.4)';
    bCtx.beginPath();
    bCtx.arc(128, 128, ring, 0, Math.PI * 2);
    bCtx.stroke();
  }

  let seed = 8801;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 650; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 0.6 + rand() * 1.9;
    const warmAsh = rand() > 0.68;
    ctx.fillStyle = warmAsh ? 'rgba(168, 124, 84, 0.24)' : 'rgba(16, 13, 12, 0.36)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    rCtx.fillStyle = warmAsh ? '#585858' : '#c6c6c6';
    rCtx.fillRect(x, y, 2, 2);
    bCtx.fillStyle = warmAsh ? '#a6a6a6' : '#646464';
    bCtx.fillRect(x, y, 2, 2);
  }

  const map = registry.track(new THREE.CanvasTexture(c));
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = registry.track(new THREE.CanvasTexture(rC));
  const bumpMap = registry.track(new THREE.CanvasTexture(bC));

  return { map, roughnessMap, bumpMap };
}

function createKakejikuScrollTexture(registry: DisposableRegistry): THREE.CanvasTexture {
  const w = 192;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.75, 0.75);

  // Raw silk mounting border
  ctx.fillStyle = '#312a24';
  ctx.fillRect(0, 0, 256, 512);

  // Inner aged washi paper scroll canvas
  const innerGrad = ctx.createLinearGradient(0, 48, 0, 464);
  innerGrad.addColorStop(0, '#eadfcd');
  innerGrad.addColorStop(0.5, '#f2e8d6');
  innerGrad.addColorStop(1, '#dfd1ba');
  ctx.fillStyle = innerGrad;
  ctx.fillRect(24, 48, 208, 416);

  // Gold brocade hairline trim
  ctx.strokeStyle = '#b9935a';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 48, 208, 416);

  // Zen Enso ink brush circle
  ctx.strokeStyle = 'rgba(26, 22, 20, 0.85)';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 178, 52, 0.25, Math.PI * 1.92);
  ctx.stroke();

  // Vertical calligraphy kanji
  ctx.fillStyle = '#1b1714';
  ctx.font = '600 44px "Shippori Mincho", "Noto Serif", serif';
  ctx.textAlign = 'center';
  ctx.fillText('一', 128, 294);
  ctx.fillText('期', 128, 344);
  ctx.fillText('一', 128, 394);
  ctx.fillText('会', 128, 444);

  // Vermilion hanko artist seal
  ctx.fillStyle = '#b83b2a';
  ctx.fillRect(166, 404, 24, 24);
  ctx.fillStyle = '#f2e8d6';
  ctx.font = '700 15px serif';
  ctx.fillText('黒', 178, 421);

  const tex = registry.track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEmberSpriteTexture(registry: DisposableRegistry): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,254,235,1)');
  grad.addColorStop(0.28, 'rgba(255,196,76,0.95)');
  grad.addColorStop(0.62, 'rgba(235,88,22,0.72)');
  grad.addColorStop(1, 'rgba(140,22,8,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = registry.track(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function paintDynamicNetaCanvas(canvas: HTMLCanvasElement, state: JukuseiCourseState): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(canvas.width / 512, canvas.height / 256);
  const w = 512;
  const h = 256;
  const { course, visuals } = state;

  ctx.fillStyle = visuals.baseColorHex;
  ctx.fillRect(0, 0, w, h);

  const edgeGrad = ctx.createLinearGradient(0, 0, 0, h);
  edgeGrad.addColorStop(0, 'rgba(255, 245, 235, 0.16)');
  edgeGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  edgeGrad.addColorStop(1, 'rgba(32, 10, 8, 0.25)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, w, h);

  if (course.id === 'otoro_hon_maguro') {
    const alphaBase = 0.24 + visuals.marblingIntensity * 0.56;
    for (let i = -8; i < 24; i += 1) {
      const startX = i * 28;
      ctx.strokeStyle = `rgba(252, 238, 230, ${alphaBase * (0.68 + (i % 3) * 0.14)})`;
      ctx.lineWidth = 2.6 + visuals.marblingIntensity * 3.8 + (i % 2) * 1.4;
      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.bezierCurveTo(startX + 42, h * 0.35, startX + 76, h * 0.65, startX + 115, h);
      ctx.stroke();
    }
    // Kakushibocho precision knife score cuts
    ctx.strokeStyle = 'rgba(92, 18, 22, 0.35)';
    ctx.lineWidth = 1.6;
    for (let x = 40; x < w - 30; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.14);
      ctx.lineTo(x + 28, h * 0.86);
      ctx.stroke();
    }
  } else if (course.id === 'nodoguro_aburi') {
    const skinGrad = ctx.createLinearGradient(0, 0, 0, h);
    skinGrad.addColorStop(0, 'rgba(192, 58, 54, 0.86)');
    skinGrad.addColorStop(0.3, 'rgba(222, 132, 118, 0.44)');
    skinGrad.addColorStop(0.68, 'rgba(250, 238, 228, 0.18)');
    skinGrad.addColorStop(1, 'rgba(235, 214, 200, 0.28)');
    ctx.fillStyle = skinGrad;
    ctx.fillRect(0, 0, w, h);
  } else if (course.id === 'kohada_edomae') {
    const silverGrad = ctx.createLinearGradient(0, 0, 0, h);
    silverGrad.addColorStop(0, '#5C7688');
    silverGrad.addColorStop(0.34, '#C8D8E4');
    silverGrad.addColorStop(0.56, '#EEF4F8');
    silverGrad.addColorStop(1, '#9CB0BE');
    ctx.fillStyle = silverGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(248, 243, 232, 0.88)';
    ctx.lineWidth = 2.4;
    for (let x = 28; x < w; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x + 48, h - 12);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 320; i += 1) {
      const x = (i * 67) % w;
      const y = (i * 43) % h;
      const r = 4 + (i % 5);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 208, 110, 0.5)' : 'rgba(196, 86, 16, 0.36)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (visuals.searCharIntensity > 0.01) {
    const s = visuals.searCharIntensity;
    const caramel = ctx.createRadialGradient(w * 0.5, h * 0.46, 20, w * 0.5, h * 0.48, w * 0.52);
    caramel.addColorStop(0, `rgba(176, 86, 24, ${s * 0.58})`);
    caramel.addColorStop(0.55, `rgba(132, 58, 16, ${s * 0.36})`);
    caramel.addColorStop(1, 'rgba(60, 24, 8, 0)');
    ctx.fillStyle = caramel;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 6; i += 1) {
      const cx = w * (0.14 + i * 0.145);
      ctx.strokeStyle = `rgba(224, 134, 42, ${s * 0.72})`;
      ctx.lineWidth = 16 + s * 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 22, h * 0.14);
      ctx.lineTo(cx + 34, h * 0.86);
      ctx.stroke();

      ctx.strokeStyle = `rgba(48, 22, 10, ${s * 0.86})`;
      ctx.lineWidth = 6 + s * 6;
      ctx.beginPath();
      ctx.moveTo(cx - 18, h * 0.18);
      ctx.lineTo(cx + 30, h * 0.82);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Sculpted Procedural Geometries (Zero PS1 Primitives!)
// ---------------------------------------------------------------------------

function createSculptedNetaGeometry(): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(0.205, 0.028, 0.09, 26, 4, 14);
  const pos = geom.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / 0.1025;
    const nz = z / 0.045;
    const widthTaper = 1 - 0.28 * Math.pow(Math.abs(nx), 2.1);
    z *= widthTaper;
    const thicknessTaper = Math.max(0.28, 1 - 0.5 * (nx * nx * 0.72 + nz * nz * 0.55));
    y *= thicknessTaper;
    const archDrop = 0.022 * (nx * nx) + 0.011 * (nz * nz);
    y -= archDrop;
    const microRipple = Math.sin(nx * 3.4) * 0.0014;
    x *= 1 + 0.02 * (1 - nz * nz);
    pos.setXYZ(i, x, y + microRipple, z);
  }
  geom.computeVertexNormals();
  return geom;
}

function createChamferedCounterSlabGeometry(): THREE.ExtrudeGeometry {
  // L-shaped single-slab Kiso Hinoki counter in XZ plane (extruded vertically with bevel)
  const shape = new THREE.Shape();
  shape.moveTo(-3.72, -0.78);
  shape.lineTo(3.22, -0.78);
  shape.lineTo(3.22, 2.52);
  shape.lineTo(2.42, 2.52);
  shape.lineTo(2.42, 0.0);
  shape.lineTo(-3.72, 0.0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 8,
  });
  // Rotate so shape X stays X, shape Y becomes -Z, extrusion depth becomes +Y
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();

  // Tri-planar world-space UV normalization so vertical bevel/front apron faces match top slab texel scale 1:1
  const posAttr = geo.getAttribute('position');
  const normAttr = geo.getAttribute('normal');
  const uvAttr = geo.getAttribute('uv');
  if (posAttr && normAttr && uvAttr) {
    const scale = 0.28;
    for (let i = 0; i < posAttr.count; i += 1) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      const pz = posAttr.getZ(i);
      const nx = Math.abs(normAttr.getX(i));
      const ny = Math.abs(normAttr.getY(i));
      const nz = Math.abs(normAttr.getZ(i));
      if (ny >= nx && ny >= nz) {
        // Grain runs lengthwise along the Kiso Hinoki counter span (X)
        uvAttr.setXY(i, pz * scale, px * scale);
      } else if (nz >= nx) {
        // Front vertical live edge matches lengthwise grain scale 1:1
        uvAttr.setXY(i, py * scale, px * scale);
      } else {
        uvAttr.setXY(i, py * scale, pz * scale);
      }
    }
    uvAttr.needsUpdate = true;
  }
  return geo;
}

function createYanagibaBladeGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0.0, 0.0);
  shape.lineTo(0.32, 0.003);
  shape.quadraticCurveTo(0.37, 0.008, 0.4, 0.026);
  shape.lineTo(0.0, 0.028);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0035,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.0015,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createBizenPlateGeometry(radius: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(radius * 0.58, 0.0),
    new THREE.Vector2(radius * 0.64, 0.01),
    new THREE.Vector2(radius * 0.94, 0.016),
    new THREE.Vector2(radius, 0.028),
    new THREE.Vector2(radius * 0.96, 0.032),
    new THREE.Vector2(radius * 0.85, 0.019),
    new THREE.Vector2(radius * 0.45, 0.014),
    new THREE.Vector2(0.0, 0.013),
  ];
  return new THREE.LatheGeometry(pts, 32);
}

function createTokkuriCarafeGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.046, 0.038),
    new THREE.Vector2(0.044, 0.088),
    new THREE.Vector2(0.024, 0.132),
    new THREE.Vector2(0.016, 0.165),
    new THREE.Vector2(0.022, 0.192),
    new THREE.Vector2(0.019, 0.194),
    new THREE.Vector2(0.013, 0.162),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function createOchokoCupGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.026, 0.022),
    new THREE.Vector2(0.03, 0.044),
    new THREE.Vector2(0.027, 0.045),
    new THREE.Vector2(0.022, 0.022),
    new THREE.Vector2(0.014, 0.008),
    new THREE.Vector2(0.0, 0.008),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createBizenVaseGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.16, 0.12),
    new THREE.Vector2(0.18, 0.28),
    new THREE.Vector2(0.14, 0.42),
    new THREE.Vector2(0.075, 0.54),
    new THREE.Vector2(0.095, 0.62),
    new THREE.Vector2(0.082, 0.63),
    new THREE.Vector2(0.06, 0.52),
  ];
  return new THREE.LatheGeometry(pts, 32);
}

function createPendantShadeGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.018, 0.24),
    new THREE.Vector2(0.032, 0.21),
    new THREE.Vector2(0.068, 0.14),
    new THREE.Vector2(0.135, 0.04),
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.156, 0.0),
    new THREE.Vector2(0.126, 0.042),
    new THREE.Vector2(0.058, 0.138),
    new THREE.Vector2(0.024, 0.205),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function createSakeBottleGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.044, 0.18),
    new THREE.Vector2(0.034, 0.23),
    new THREE.Vector2(0.015, 0.27),
    new THREE.Vector2(0.015, 0.33),
    new THREE.Vector2(0.018, 0.34),
    new THREE.Vector2(0.0, 0.34),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

function createDobinTeapotGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.078, 0.035),
    new THREE.Vector2(0.082, 0.078),
    new THREE.Vector2(0.062, 0.112),
    new THREE.Vector2(0.042, 0.122),
    new THREE.Vector2(0.048, 0.128),
    new THREE.Vector2(0.038, 0.128),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function createChawanmushiVesselGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.048, 0.025),
    new THREE.Vector2(0.054, 0.068),
    new THREE.Vector2(0.052, 0.095),
    new THREE.Vector2(0.056, 0.102),
    new THREE.Vector2(0.042, 0.118),
    new THREE.Vector2(0.014, 0.124),
    new THREE.Vector2(0.014, 0.132),
    new THREE.Vector2(0.0, 0.132),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createSteamRibbonGeometry(height: number, radius: number, twist: number): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    const angle = t * Math.PI * 2 * twist;
    const r = radius * (0.28 + t * 0.95);
    pts.push(new THREE.Vector3(Math.cos(angle) * r, t * height, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 20, 0.0085, 7, false);
}

// ---------------------------------------------------------------------------
// Main Sanctuary Builder & Runtime Loop
// ---------------------------------------------------------------------------

export function createGinzaSanctuary3D(
  container: HTMLElement,
  initialState: GinzaSanctuarySyncState,
  callbacks: GinzaSanctuaryCallbacks
): GinzaSanctuaryController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#191410');
  scene.fog = new THREE.FogExp2('#191410', 0.022);

  const initialPreset = getCameraPresetForState(initialState.cameraMode, initialState.activeSeatId);
  const camera = new THREE.PerspectiveCamera(initialPreset.fov, 16 / 9, 0.05, 42);
  camera.position.set(initialPreset.position.x, initialPreset.position.y, initialPreset.position.z);

  const runtime = new StudioStageRuntime({
    container,
    scene,
    camera,
    hasRaycast: true,
    enablePostBloomOnHighGpu: true,
    bloomOptions: { strength: 0.24, radius: 0.42, threshold: 1.08 },
    swiftshaderMinFrameIntervalMs: 120,
    swiftshaderMaxDpr: 0.85,
  });

  const registry = runtime.registry;
  const renderer = runtime.renderer;
  const isSoftwareTier = runtime.renderTier === 'balanced-swiftshader';
  renderer.shadowMap.type = resolveShadowMapType(runtime.renderTier);

  // Single-lobe calibrated glossy MeshStandardMaterial (0 MeshPhysicalMaterial clearcoat shader bloat!)
  const makeGlossyMaterial = (
    params: THREE.MeshStandardMaterialParameters & {
      clearcoat?: number;
      clearcoatRoughness?: number;
      ior?: number;
      transmission?: number;
    }
  ): THREE.MeshStandardMaterial => {
    const {
      clearcoat: _cc,
      clearcoatRoughness: _ccr,
      ior: _ior,
      transmission: _tr,
      ...stdParams
    } = params;
    return registry.track(
      new THREE.MeshStandardMaterial({
        envMapIntensity: 1.42,
        ...stdParams,
      })
    );
  };

  // 1. Cached PMREM IBL Studio Environment (AtelierSoftboxPMREM — zero dull plastic!)
  const pmremRig = new AtelierSoftboxPMREM(renderer);
  registry.track(pmremRig);
  pmremRig.applyToScene(scene, 1.05);

  // 2. Procedural PBR Material Stacks (256x256 tileable maps -> 4x faster T=0 boot!)
  const hinokiPbr = createArchitecturalWoodPbr({
    preset: 'hinoki-cypress',
    size: 256,
    planks: 1,
    repeatX: 1.4,
    repeatY: 1.6,
    seed: 108,
    registry,
  });
  const shouSugiBanPbr = createArchitecturalWoodPbr({
    preset: 'smoked-oak',
    size: 256,
    planks: 10,
    repeatX: 3,
    repeatY: 2,
    seed: 211,
    registry,
  });
  const walnutSlatPbr = createArchitecturalWoodPbr({
    preset: 'walnut-slat',
    size: 256,
    planks: 8,
    repeatX: 2,
    repeatY: 2,
    seed: 317,
    registry,
  });
  const slateFloorPbr = createArchitecturalConcretePbr({
    size: 256,
    repeatX: 5,
    repeatY: 5,
    seed: 419,
    registry,
  });
  const travertinePbr = createItalianTravertinePbr({
    size: 256,
    repeatX: 2,
    repeatY: 2,
    seed: 523,
    registry,
  });
  const bronzePbr = createBrushedMetalPbr({
    preset: 'fluted-bronze',
    size: 256,
    flutedRibs: 16,
    seed: 613,
    registry,
  });
  const champagneGoldPbr = createBrushedMetalPbr({
    preset: 'champagne-gold',
    size: 256,
    flutedRibs: 0,
    seed: 631,
    registry,
  });
  const steelBladePbr = createBrushedMetalPbr({
    preset: 'brushed-titanium',
    size: 256,
    flutedRibs: 0,
    seed: 709,
    registry,
  });

  const shariPbr = createAkazuShariPbr(registry);
  const bizenPbr = createBizenCeramicPbr(registry);
  const scrollTex = createKakejikuScrollTexture(registry);
  const emberSpriteTex = createEmberSpriteTexture(registry);

  // Dynamic fish neta canvas texture (256x128 fast procedural canvas)
  const netaCanvas = document.createElement('canvas');
  netaCanvas.width = 256;
  netaCanvas.height = 128;
  paintDynamicNetaCanvas(netaCanvas, initialState.courseState);
  const netaTex = registry.track(new THREE.CanvasTexture(netaCanvas));
  netaTex.colorSpace = THREE.SRGBColorSpace;

  // 3. Active Custom GLSL Shaders (6 distinct active custom shaders!)
  const shojiBacklitMat = registry.track(createShojiBacklitWashiMaterial());
  const cellarParallaxMat = registry.track(
    createInteriorParallaxMaterial({
      gridCols: 4,
      gridRows: 3,
      roomDepth: 0.72,
      seed: 88,
      occupancyRatio: 0.92,
      mullionWidth: 0.04,
      transomWidth: 0.04,
      mullionColorHex: '#231b14',
    })
  );
  const cutawayWallMat = registry.track(
    createSectionCutawayMaterial({
      baseColorHex: '#27201b',
      pocheColorHex: '#181411',
      rimColorHex: '#d8ae68',
      rimWidth: 0.14,
      cutHeight: 6.0,
      cutEnabled: false,
    })
  );
  const steamVolumetricMat = registry.track(
    createVolumetricFieldMaterial({
      mode: 'streamline-ribbon',
      primaryColorHex: '#f6ebd6',
      accentColorHex: '#ffdfb0',
      opacity: 0.24,
      additive: true,
    })
  );
  const pendantConeMat = registry.track(createPendantLightConeMaterial());
  const emberBedMat = registry.track(createBinchotanEmberMaterial());

  // 4. Lighting Rig (Warm Michelin Ginza Counter Photometry)
  const hemiLight = new THREE.HemisphereLight('#ffe7c6', '#3c2e22', 0.95);
  scene.add(hemiLight);

  const keyDirLight = new THREE.DirectionalLight('#ffebd0', 2.25);
  keyDirLight.position.set(1.2, 4.6, 2.2);
  keyDirLight.castShadow = true;
  const shadowSz = clampShadowMapSize(runtime.tierProfile.shadowMapSize, runtime.renderTier);
  keyDirLight.shadow.mapSize.set(shadowSz, shadowSz);
  keyDirLight.shadow.camera.near = 0.5;
  keyDirLight.shadow.camera.far = 16;
  keyDirLight.shadow.camera.left = -6.2;
  keyDirLight.shadow.camera.right = 6.2;
  keyDirLight.shadow.camera.top = 5.2;
  keyDirLight.shadow.camera.bottom = -4.2;
  keyDirLight.shadow.bias = -0.0005;
  scene.add(keyDirLight);

  // Warm secondary directional counter/hearth fill + crisp additive emissive light fixtures (0 PointLights!)
  const warmAccentFillLight = new THREE.DirectionalLight('#ffd7a2', 1.15);
  warmAccentFillLight.position.set(-2.4, 2.8, 1.4);
  scene.add(warmAccentFillLight);

  const auraSphereGeo = registry.track(new THREE.SphereGeometry(0.16, 12, 8));
  const hearthAuraMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff6d28'),
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const hearthAuraMesh = new THREE.Mesh(auraSphereGeo, hearthAuraMat);
  hearthAuraMesh.position.set(-2.95, 1.08, -0.45);
  hearthAuraMesh.scale.set(2.4, 1.2, 2.4);
  scene.add(hearthAuraMesh);

  const sconceAuraMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffd89e'),
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const tokonomaAuraMesh = new THREE.Mesh(auraSphereGeo, sconceAuraMat);
  tokonomaAuraMesh.position.set(4.1, 2.48, -2.55);
  tokonomaAuraMesh.scale.set(1.8, 1.4, 1.8);
  scene.add(tokonomaAuraMesh);

  const cellarAuraMesh = new THREE.Mesh(auraSphereGeo, sconceAuraMat);
  cellarAuraMesh.position.set(4.65, 2.02, -0.35);
  cellarAuraMesh.scale.set(1.8, 1.8, 1.8);
  scene.add(cellarAuraMesh);

  // -------------------------------------------------------------------------
  // 5. Complete Enclosed Michelin Ginza Architectural Room (ZERO Black Void!)
  // -------------------------------------------------------------------------
  const roomGroup = new THREE.Group();
  scene.add(roomGroup);
  const innerTallWallsGroup = new THREE.Group();
  roomGroup.add(innerTallWallsGroup);
  const ceilingGroup = new THREE.Group();
  roomGroup.add(ceilingGroup);

  // 5A. Kyoto Matte Basalt Slate Floor (Y = 0)
  const slateFloorMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#34302c'),
      map: slateFloorPbr.map,
      normalMap: slateFloorPbr.normalMap,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughnessMap: slateFloorPbr.roughnessMap,
      roughness: 0.78,
      metalness: 0.08,
    })
  );
  const floorMesh = new THREE.Mesh(registry.track(new THREE.PlaneGeometry(13.2, 11.4)), slateFloorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0.15, 0, 1.25);
  floorMesh.receiveShadow = true;
  roomGroup.add(floorMesh);

  // Warm recessed stone border rug inset beneath the counter seating zone
  const travertineWallMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c8baa4'),
      map: travertinePbr.map,
      normalMap: travertinePbr.normalMap,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughnessMap: travertinePbr.roughnessMap,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const shouSugiBanMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#47392e'),
      map: shouSugiBanPbr.map,
      normalMap: shouSugiBanPbr.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: shouSugiBanPbr.roughnessMap,
      roughness: 0.68,
      metalness: 0.06,
    })
  );
  const walnutMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#7c563a'),
      map: walnutSlatPbr.map,
      normalMap: walnutSlatPbr.normalMap,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughnessMap: walnutSlatPbr.roughnessMap,
      roughness: 0.5,
      metalness: 0.06,
    })
  );
  const hinokiMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f2dfc0'),
      map: hinokiPbr.map,
      normalMap: hinokiPbr.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: hinokiPbr.roughnessMap,
      roughness: 0.36,
      metalness: 0.04,
    })
  );
  const bronzeMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: bronzePbr.map,
      normalMap: bronzePbr.normalMap,
      roughnessMap: bronzePbr.roughnessMap,
      metalnessMap: bronzePbr.metalnessMap,
      roughness: 0.32,
      metalness: 0.88,
    })
  );
  const brassMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: champagneGoldPbr.map,
      normalMap: champagneGoldPbr.normalMap,
      roughnessMap: champagneGoldPbr.roughnessMap,
      metalnessMap: champagneGoldPbr.metalnessMap,
      roughness: 0.24,
      metalness: 0.94,
    })
  );
  const steelMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: steelBladePbr.map,
      normalMap: steelBladePbr.normalMap,
      roughnessMap: steelBladePbr.roughnessMap,
      metalnessMap: steelBladePbr.metalnessMap,
      roughness: 0.16,
      metalness: 0.96,
    })
  );
  const bizenMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: bizenPbr.map,
      roughnessMap: bizenPbr.roughnessMap,
      bumpMap: bizenPbr.bumpMap,
      bumpScale: 0.008,
      roughness: 0.64,
      metalness: 0.14,
    })
  );
  const coveGlowMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffdca8'),
    })
  );

  // 5B. Cutaway Architectural Enclosure Shell (Back, Left, Right, Rear Walls)
  const cutawayShellGroup = new THREE.Group();
  roomGroup.add(cutawayShellGroup);

  // Back Structural Wall (X: -6.2..+6.4, Z: -3.65, H: 3.7)
  const backWall = new THREE.Mesh(registry.track(new THREE.BoxGeometry(12.8, 3.7, 0.24)), cutawayWallMat);
  backWall.position.set(0.1, 1.85, -3.72);
  cutawayShellGroup.add(backWall);

  // Left Structural Wall (X: -6.15, Z: -3.7..+6.6)
  const leftWall = new THREE.Mesh(registry.track(new THREE.BoxGeometry(0.24, 3.7, 10.6)), cutawayWallMat);
  leftWall.position.set(-6.18, 1.85, 1.5);
  cutawayShellGroup.add(leftWall);

  // Right Structural Wall (X: +6.35, Z: -3.7..+6.6)
  const rightWall = new THREE.Mesh(registry.track(new THREE.BoxGeometry(0.24, 3.7, 10.6)), cutawayWallMat);
  rightWall.position.set(6.35, 1.85, 1.5);
  cutawayShellGroup.add(rightWall);

  // Rear Wall behind audience (Z: +6.75) so orbiting never sees blank void
  const rearWall = new THREE.Mesh(registry.track(new THREE.BoxGeometry(12.8, 3.7, 0.24)), cutawayWallMat);
  rearWall.position.set(0.1, 1.85, 6.72);
  cutawayShellGroup.add(rearWall);

  // Inner architectural finishes mounted cleanly inside the structural shell:
  // Left Hearth Bay Charred Shou Sugi Ban paneling + vertical timber louvers (InstancedMesh)
  const leftHearthBackdrop = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(2.8, 3.55, 0.1)),
    shouSugiBanMat
  );
  leftHearthBackdrop.position.set(-4.6, 1.78, -3.52);
  leftHearthBackdrop.receiveShadow = true;
  innerTallWallsGroup.add(leftHearthBackdrop);

  // Instanced Shou Sugi Ban architectural wall ribs along Left Wall & Hearth Bay (44 slats, 1 draw call!)
  const wallRibGeo = registry.track(new THREE.BoxGeometry(0.06, 3.45, 0.08));
  const wallRibs = new THREE.InstancedMesh(wallRibGeo, walnutMat, 44);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 28; i += 1) {
    dummy.position.set(-5.98, 1.74, -3.3 + i * 0.34);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    wallRibs.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 16; i += 1) {
    dummy.position.set(-5.8 + i * 0.16, 1.74, -3.44);
    dummy.rotation.set(0, Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    wallRibs.setMatrixAt(28 + i, dummy.matrix);
  }
  wallRibs.instanceMatrix.needsUpdate = true;
  wallRibs.receiveShadow = true;
  innerTallWallsGroup.add(wallRibs);

  // Warm travertine plaster wall backing behind the left-wall vertical louvers
  const leftPlasterMesh = new THREE.Mesh(
    registry.track(new THREE.PlaneGeometry(10.2, 3.55)),
    travertineWallMat
  );
  leftPlasterMesh.rotation.y = Math.PI / 2;
  leftPlasterMesh.position.set(-6.04, 1.78, 1.45);
  innerTallWallsGroup.add(leftPlasterMesh);

  // 5C. Center Grand Backlit Shoji Rice-Paper Lattice Screen (Custom ShojiBacklitWashiGLSL!)
  const shojiBackPlane = new THREE.Mesh(
    registry.track(new THREE.PlaneGeometry(5.9, 3.15)),
    shojiBacklitMat
  );
  shojiBackPlane.position.set(-0.25, 1.66, -3.46);
  innerTallWallsGroup.add(shojiBackPlane);

  // Instanced Cedar Kumiko Lattice Grid Bars framing the glowing Shoji Screen (1 draw call!)
  const kumikoMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2c2017'),
      roughness: 0.62,
      metalness: 0.04,
    })
  );
  const kumikoCount = 17 + 9; // 17 verticals + 9 horizontals
  const kumikoBarGeo = registry.track(new THREE.BoxGeometry(1, 1, 1));
  const kumikoInst = new THREE.InstancedMesh(kumikoBarGeo, kumikoMat, kumikoCount);
  let kIdx = 0;
  for (let i = 0; i < 17; i += 1) {
    const x = -3.2 + i * (5.9 / 16);
    dummy.position.set(x, 1.66, -3.42);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(i % 4 === 0 ? 0.06 : 0.024, 3.18, 0.045);
    dummy.updateMatrix();
    kumikoInst.setMatrixAt(kIdx++, dummy.matrix);
  }
  for (let j = 0; j < 9; j += 1) {
    const y = 0.1 + j * (3.15 / 8);
    dummy.position.set(-0.25, y, -3.42);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(5.96, j === 0 || j === 8 ? 0.07 : 0.024, 0.045);
    dummy.updateMatrix();
    kumikoInst.setMatrixAt(kIdx++, dummy.matrix);
  }
  kumikoInst.instanceMatrix.needsUpdate = true;
  innerTallWallsGroup.add(kumikoInst);

  // Indigo Dyed Noren Curtain Panels suspended cleanly above the Shoji Transom (Instanced — 2 draw calls!)
  const norenMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1a2638'),
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const norenInst = new THREE.InstancedMesh(
    registry.track(new THREE.PlaneGeometry(0.96, 0.62)),
    norenMat,
    5
  );
  const norenCrestInst = new THREE.InstancedMesh(
    registry.track(new THREE.RingGeometry(0.055, 0.072, 4)),
    brassMat,
    5
  );
  for (let i = 0; i < 5; i += 1) {
    const nx = -2.45 + i * 1.1;
    dummy.position.set(nx, 2.94, -3.28);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    norenInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(nx, 2.92, -3.26);
    dummy.updateMatrix();
    norenCrestInst.setMatrixAt(i, dummy.matrix);
  }
  norenInst.instanceMatrix.needsUpdate = true;
  norenCrestInst.instanceMatrix.needsUpdate = true;
  ceilingGroup.add(norenInst);
  ceilingGroup.add(norenCrestInst);

  // 5D. Charred Shou Sugi Ban Tokonoma Alcove (Back-Right X: +2.75..+6.15, Z: -3.55..-1.9)
  const tokonomaFloor = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(3.3, 0.22, 1.55)),
    shouSugiBanMat
  );
  tokonomaFloor.position.set(4.45, 0.11, -2.75);
  tokonomaFloor.receiveShadow = true;
  roomGroup.add(tokonomaFloor);

  const tokonomaBackPlaster = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(3.25, 3.25, 0.08)),
    travertineWallMat
  );
  tokonomaBackPlaster.position.set(4.45, 1.82, -3.52);
  tokonomaBackPlaster.receiveShadow = true;
  innerTallWallsGroup.add(tokonomaBackPlaster);

  // Tokonoma Hinoki Framing Pillar (Tokobashira)
  const tokobashira = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.085, 0.095, 3.45, 20)),
    walnutMat
  );
  tokobashira.position.set(2.82, 1.72, -2.02);
  tokobashira.castShadow = true;
  innerTallWallsGroup.add(tokobashira);

  // Hanging Silk Kakejiku Scroll
  const scrollMesh = new THREE.Mesh(
    registry.track(new THREE.PlaneGeometry(0.88, 1.76)),
    registry.track(new THREE.MeshStandardMaterial({ map: scrollTex, roughness: 0.78 }))
  );
  scrollMesh.position.set(3.85, 1.92, -3.44);
  innerTallWallsGroup.add(scrollMesh);

  // Hand-Thrown Bizen Ceramic Vase + Sculpted Multi-Branch Pine/Plum Ikebana (ZERO PS1 Spheres!)
  const vaseMesh = new THREE.Mesh(registry.track(createBizenVaseGeometry()), bizenMat);
  vaseMesh.position.set(4.92, 0.22, -2.62);
  vaseMesh.castShadow = true;
  vaseMesh.receiveShadow = true;
  roomGroup.add(vaseMesh);

  const branchMat = registry.track(
    new THREE.MeshStandardMaterial({ color: '#3b281c', roughness: 0.82 })
  );
  const branchCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.92, 0.76, -2.62),
      new THREE.Vector3(4.78, 1.12, -2.55),
      new THREE.Vector3(4.48, 1.38, -2.42),
      new THREE.Vector3(4.15, 1.52, -2.35),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.92, 0.78, -2.62),
      new THREE.Vector3(5.12, 1.24, -2.68),
      new THREE.Vector3(5.32, 1.56, -2.58),
      new THREE.Vector3(5.52, 1.72, -2.45),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.78, 1.12, -2.55),
      new THREE.Vector3(4.86, 1.48, -2.45),
      new THREE.Vector3(4.72, 1.82, -2.48),
    ]),
  ];
  for (const curve of branchCurves) {
    const bMesh = new THREE.Mesh(
      registry.track(new THREE.TubeGeometry(curve, 18, 0.016, 8, false)),
      branchMat
    );
    bMesh.castShadow = true;
    roomGroup.add(bMesh);
  }

  // Instanced Pine Needle Fan Fronds & Ivory Plum Blossoms along Ikebana branches
  const foliageMat = registry.track(
    new THREE.MeshStandardMaterial({ color: '#2e4d36', roughness: 0.72, side: THREE.DoubleSide })
  );
  const blossomMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#f7e7d8',
      emissive: '#6e4a38',
      emissiveIntensity: 0.25,
      roughness: 0.48,
    })
  );
  const frondGeo = registry.track(new THREE.ConeGeometry(0.11, 0.03, 7));
  const frondInst = new THREE.InstancedMesh(frondGeo, foliageMat, 28);
  const blossomGeo = registry.track(new THREE.OctahedronGeometry(0.022, 1));
  const blossomInst = new THREE.InstancedMesh(blossomGeo, blossomMat, 18);

  const frondAnchors = [
    [4.48, 1.38, -2.42],
    [4.24, 1.49, -2.36],
    [4.12, 1.54, -2.34],
    [5.22, 1.46, -2.62],
    [5.44, 1.66, -2.5],
    [4.8, 1.64, -2.46],
    [4.7, 1.84, -2.48],
  ] as const;

  let fIdx = 0;
  for (const [fx, fy, fz] of frondAnchors) {
    for (let k = 0; k < 4; k += 1) {
      const ang = (k / 4) * Math.PI * 2 + fx;
      dummy.position.set(fx + Math.cos(ang) * 0.08, fy + (k - 1.5) * 0.025, fz + Math.sin(ang) * 0.08);
      dummy.rotation.set(0.25 * Math.sin(ang), ang, 0.18 * Math.cos(ang));
      dummy.scale.set(1.1, 0.7, 0.9);
      dummy.updateMatrix();
      frondInst.setMatrixAt(fIdx++, dummy.matrix);
    }
  }
  frondInst.instanceMatrix.needsUpdate = true;
  roomGroup.add(frondInst);

  for (let i = 0; i < 18; i += 1) {
    const anchor = frondAnchors[i % frondAnchors.length]!;
    const a = i * 1.9;
    dummy.position.set(
      anchor[0] + Math.cos(a) * 0.075,
      anchor[1] + 0.04 + (i % 3) * 0.02,
      anchor[2] + Math.sin(a) * 0.075
    );
    dummy.rotation.set(a, a * 0.5, 0);
    dummy.scale.set(1, 0.7, 1);
    dummy.updateMatrix();
    blossomInst.setMatrixAt(i, dummy.matrix);
  }
  blossomInst.instanceMatrix.needsUpdate = true;
  roomGroup.add(blossomInst);

  // 5E. Illuminated Sake Cellar Gallery Cabinet & Right Tatami Shoji Enclosure (X = +5.95)
  const cellarBack = new THREE.Mesh(
    registry.track(new THREE.PlaneGeometry(3.6, 2.95)),
    cellarParallaxMat
  );
  cellarBack.rotation.y = -Math.PI / 2;
  cellarBack.position.set(6.14, 1.58, -0.3);
  innerTallWallsGroup.add(cellarBack);

  // Hinoki Sake Cellar Frame + 4 Backlit Display Shelves
  const cellarCase = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(0.56, 3.1, 3.72)),
    shouSugiBanMat
  );
  cellarCase.position.set(6.05, 1.55, -0.3);
  innerTallWallsGroup.add(cellarCase);

  const cellarBacklightPanel = new THREE.Mesh(
    registry.track(new THREE.PlaneGeometry(3.45, 2.75)),
    shojiBacklitMat
  );
  cellarBacklightPanel.rotation.y = -Math.PI / 2;
  cellarBacklightPanel.position.set(5.76, 1.58, -0.3);
  innerTallWallsGroup.add(cellarBacklightPanel);

  for (let s = 0; s < 4; s += 1) {
    const shelf = new THREE.Mesh(
      registry.track(new THREE.BoxGeometry(0.46, 0.045, 3.48)),
      hinokiMat
    );
    shelf.position.set(5.55, 0.52 + s * 0.52, -0.3);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    roomGroup.add(shelf);
  }

  // 24 Instanced LatheGeometry Sake & Burgundy Bottles in the Illuminated Sake Cellar (1 draw call!)
  const bottleGeo = registry.track(createSakeBottleGeometry());
  const bottleMat = makeGlossyMaterial({
    color: new THREE.Color('#1d3a2c'),
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const cellarBottles = new THREE.InstancedMesh(bottleGeo, bottleMat, 24);
  const bottleColors = [
    new THREE.Color('#173b2a'),
    new THREE.Color('#2d1f14'),
    new THREE.Color('#15263d'),
    new THREE.Color('#3b2816'),
  ];
  let bIdx = 0;
  for (let s = 0; s < 4; s += 1) {
    for (let k = 0; k < 6; k += 1) {
      dummy.position.set(5.54, 0.545 + s * 0.52, -1.72 + k * 0.56);
      dummy.rotation.set(0, (k % 3) * 0.4, 0);
      dummy.scale.set(1, 0.92 + (k % 2) * 0.14, 1);
      dummy.updateMatrix();
      cellarBottles.setMatrixAt(bIdx, dummy.matrix);
      cellarBottles.setColorAt(bIdx, bottleColors[(s + k) % bottleColors.length]!);
      bIdx += 1;
    }
  }
  cellarBottles.instanceMatrix.needsUpdate = true;
  if (cellarBottles.instanceColor) cellarBottles.instanceColor.needsUpdate = true;
  roomGroup.add(cellarBottles);

  // Right-Side Shoji Private Tatami Wall Continuation (Z: +1.6..+6.5) — eliminates any right-side dark gap!
  const rightShojiPanel = new THREE.Mesh(
    registry.track(new THREE.PlaneGeometry(4.6, 3.0)),
    shojiBacklitMat
  );
  rightShojiPanel.rotation.y = -Math.PI / 2;
  rightShojiPanel.position.set(6.08, 1.56, 3.9);
  innerTallWallsGroup.add(rightShojiPanel);

  // 5F. Slatted Cedar Timber Ceiling Baffles (Retractable in Room Cutaway Mode!)
  // ceilingGroup already created above so Noren + ceiling retract together cleanly in Cutaway mode!

  const ceilingDeck = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(12.6, 0.14, 10.6)),
    registry.track(new THREE.MeshStandardMaterial({ color: '#1d1713', roughness: 0.88 }))
  );
  ceilingDeck.position.set(0.1, 3.64, 1.45);
  ceilingGroup.add(ceilingDeck);

  // 34 Instanced Slatted Cedar Acoustic Ceiling Baffles spanning full ceiling (1 draw call!)
  const baffleGeo = registry.track(new THREE.BoxGeometry(12.2, 0.16, 0.065));
  const baffleInst = new THREE.InstancedMesh(baffleGeo, walnutMat, 34);
  for (let i = 0; i < 34; i += 1) {
    dummy.position.set(0.1, 3.44, -3.45 + i * 0.295);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baffleInst.setMatrixAt(i, dummy.matrix);
  }
  baffleInst.instanceMatrix.needsUpdate = true;
  baffleInst.receiveShadow = true;
  ceilingGroup.add(baffleInst);

  // Warm Indirect Perimeter Ceiling Cove Strips (prevents ceiling from ever reading dark!)
  const backCove = new THREE.Mesh(registry.track(new THREE.BoxGeometry(11.6, 0.04, 0.08)), coveGlowMat);
  backCove.position.set(0.1, 3.32, -3.38);
  ceilingGroup.add(backCove);

  const leftCove = new THREE.Mesh(registry.track(new THREE.BoxGeometry(0.08, 0.04, 9.6)), coveGlowMat);
  leftCove.position.set(-5.82, 3.32, 1.3);
  ceilingGroup.add(leftCove);

  // 5G. 6 Turned-Brass Pendant Lamps + Custom GLSL Volumetric Spotlight Cones (Instanced — 4 draw calls!)
  const pendantPositions: ReadonlyArray<readonly [number, number]> = [
    [-2.75, 0.35],
    [-1.4, 0.35],
    [-0.05, 0.35],
    [1.3, 0.35],
    [2.65, 0.35],
    [2.82, -1.15],
  ];
  const shadeGeo = registry.track(createPendantShadeGeometry());
  const cordGeo = registry.track(new THREE.CylinderGeometry(0.008, 0.008, 1.1, 8));
  const bulbGeo = registry.track(new THREE.SphereGeometry(0.032, 12, 10));
  const coneGeo = registry.track(new THREE.CylinderGeometry(0.14, 0.88, 1.48, 24, 1, true));
  const bulbMat = registry.track(new THREE.MeshBasicMaterial({ color: '#ffecd0' }));
  const cordMat = registry.track(new THREE.MeshStandardMaterial({ color: '#1b1815', roughness: 0.7 }));

  const pendantConesGroup = new THREE.Group();
  roomGroup.add(pendantConesGroup);

  const cordInst = new THREE.InstancedMesh(cordGeo, cordMat, pendantPositions.length);
  const shadeInst = new THREE.InstancedMesh(shadeGeo, bronzeMat, pendantPositions.length);
  shadeInst.castShadow = true;
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, pendantPositions.length);
  const coneInst = new THREE.InstancedMesh(coneGeo, pendantConeMat, pendantPositions.length);

  pendantPositions.forEach(([px, pz], idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);

    dummy.position.set(px, 2.95, pz);
    dummy.updateMatrix();
    cordInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 2.28, pz);
    dummy.updateMatrix();
    shadeInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 2.34, pz);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 1.56, pz);
    dummy.updateMatrix();
    coneInst.setMatrixAt(idx, dummy.matrix);
  });
  cordInst.instanceMatrix.needsUpdate = true;
  shadeInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  coneInst.instanceMatrix.needsUpdate = true;
  ceilingGroup.add(cordInst, shadeInst, bulbInst);
  pendantConesGroup.add(coneInst);

  // -------------------------------------------------------------------------
  // 6. Hero Single-Slab Pale Kiso Hinoki L-Shaped Counter & Chef Station
  // -------------------------------------------------------------------------
  const counterGroup = new THREE.Group();
  scene.add(counterGroup);

  const hinokiSlabGeo = registry.track(createChamferedCounterSlabGeometry());
  const hinokiSlab = new THREE.Mesh(hinokiSlabGeo, hinokiMat);
  hinokiSlab.position.set(0, 0.82, 0.0);
  hinokiSlab.castShadow = true;
  hinokiSlab.receiveShadow = true;
  counterGroup.add(hinokiSlab);

  // Matte Basalt Counter Base Apron (front span + right return wing)
  const frontApron = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(6.62, 0.82, 0.56)),
    shouSugiBanMat
  );
  frontApron.position.set(-0.28, 0.41, 0.34);
  frontApron.castShadow = true;
  frontApron.receiveShadow = true;
  counterGroup.add(frontApron);

  const rightApron = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(0.56, 0.82, 2.38)),
    shouSugiBanMat
  );
  rightApron.position.set(2.8, 0.41, -1.16);
  rightApron.castShadow = true;
  rightApron.receiveShadow = true;
  counterGroup.add(rightApron);

  // Warm Under-Counter Toe-Kick LED Glow Strip + Brushed-Brass Footrest Rail
  const toeKickFront = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(6.5, 0.04, 0.04)),
    coveGlowMat
  );
  toeKickFront.position.set(-0.28, 0.04, 0.64);
  counterGroup.add(toeKickFront);

  const footrestFront = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.018, 0.018, 6.5, 16)),
    brassMat
  );
  footrestFront.rotation.z = Math.PI / 2;
  footrestFront.position.set(-0.28, 0.22, 0.72);
  counterGroup.add(footrestFront);

  const footrestReturn = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.018, 0.018, 2.35, 16)),
    brassMat
  );
  footrestReturn.rotation.x = Math.PI / 2;
  footrestReturn.position.set(3.16, 0.22, -1.16);
  counterGroup.add(footrestReturn);

  // 6A. Head Itamae Inner Workspace Counter + Hinoki Cutting Board (Manaita) + Reserve Blade
  // Positioned flush behind Hinoki slab (Z = -0.61..-0.07) so Itamae Kenji stands cleanly behind at Z = -0.84
  const chefWorkCounter = new THREE.Mesh(
    registry.track(new THREE.BoxGeometry(4.6, 0.88, 0.54)),
    walnutMat
  );
  chefWorkCounter.position.set(-0.35, 0.44, -0.34);
  chefWorkCounter.receiveShadow = true;
  counterGroup.add(chefWorkCounter);

  const manaitaGeo = registry.track(
    new THREE.BoxGeometry(0.88, 0.055, 0.44)
  );
  const manaita = new THREE.Mesh(manaitaGeo, hinokiMat);
  manaita.position.set(0.05, 0.908, -0.34);
  manaita.castShadow = true;
  manaita.receiveShadow = true;
  counterGroup.add(manaita);

  // Reserve forged Yanagiba Sushi Knife resting cleanly to the left of the cutting board
  const yanagibaGroup = new THREE.Group();
  yanagibaGroup.position.set(-0.64, 0.892, -0.26);
  yanagibaGroup.rotation.y = 0.24;
  const bladeMesh = new THREE.Mesh(registry.track(createYanagibaBladeGeometry()), steelMat);
  bladeMesh.castShadow = true;
  yanagibaGroup.add(bladeMesh);

  const ferrule = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.011, 0.012, 0.026, 8)),
    registry.track(new THREE.MeshStandardMaterial({ color: '#141210', roughness: 0.28 }))
  );
  ferrule.rotation.z = Math.PI / 2;
  ferrule.position.set(-0.013, 0.008, -0.013);
  yanagibaGroup.add(ferrule);

  const waHandle = new THREE.Mesh(
    registry.track(new THREE.CylinderGeometry(0.012, 0.011, 0.125, 8)),
    hinokiMat
  );
  waHandle.rotation.z = Math.PI / 2;
  waHandle.position.set(-0.088, 0.008, -0.013);
  yanagibaGroup.add(waHandle);
  counterGroup.add(yanagibaGroup);

  // 6B. Cedar & Glass Neta-Bako (Aged Fish Showcase Chest)
  const netaBoxGroup = new THREE.Group();
  netaBoxGroup.position.set(-1.12, 0.925, 0.14);
  const netaBase = new THREE.Mesh(registry.track(new THREE.BoxGeometry(1.18, 0.11, 0.34)), hinokiMat);
  netaBase.position.y = 0.055;
  netaBase.castShadow = true;
  netaBase.receiveShadow = true;
  netaBoxGroup.add(netaBase);

  const netaGlassMat = makeGlossyMaterial({
    color: '#f5efe2',
    roughness: 0.06,
    metalness: 0.16,
    transparent: true,
    opacity: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.0,
    depthWrite: false,
  });
  const netaGlass = new THREE.Mesh(registry.track(new THREE.BoxGeometry(1.14, 0.14, 0.3)), netaGlassMat);
  netaGlass.position.y = 0.165;
  netaBoxGroup.add(netaGlass);

  // Gleaming aged fish cuts inside the Neta-Bako showcase
  const sakuColors = ['#a82e36', '#e29688', '#e68c26', '#9ab2be'];
  for (let i = 0; i < 4; i += 1) {
    const saku = new THREE.Mesh(
      registry.track(new THREE.BoxGeometry(0.22, 0.042, 0.16)),
      makeGlossyMaterial({
        color: sakuColors[i],
        roughness: 0.22,
        clearcoat: 0.72,
        clearcoatRoughness: 0.16,
      })
    );
    saku.position.set(-0.39 + i * 0.26, 0.125, 0);
    netaBoxGroup.add(saku);
  }
  counterGroup.add(netaBoxGroup);

  // 6C. Kishu Binchotan Charcoal Hearth (Shichirin Brazier) on Left Wing
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(-2.95, 0.925, -0.45);
  const shichirinBody = new THREE.Mesh(registry.track(new THREE.BoxGeometry(0.86, 0.28, 0.56)), bizenMat);
  shichirinBody.position.y = 0.14;
  shichirinBody.castShadow = true;
  hearthGroup.add(shichirinBody);

  // Bed of glowing white-hot Binchotan charcoal logs powered by BinchotanEmberGlowGLSL! (Instanced — 1 draw call)
  const coalInst = new THREE.InstancedMesh(
    registry.track(new THREE.CylinderGeometry(0.036, 0.042, 0.36, 12)),
    emberBedMat,
    6
  );
  for (let i = 0; i < 6; i += 1) {
    dummy.position.set(-0.18 + (i % 3) * 0.18, 0.275, -0.09 + Math.floor(i / 3) * 0.18);
    dummy.rotation.set(0, ((i % 3) - 1) * 0.18, Math.PI / 2);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    coalInst.setMatrixAt(i, dummy.matrix);
  }
  coalInst.instanceMatrix.needsUpdate = true;
  hearthGroup.add(coalInst);

  // Iron Yakitori Grate Bars (Instanced — 1 draw call)
  const grateBarGeo = registry.track(new THREE.CylinderGeometry(0.006, 0.006, 0.76, 8));
  const grateMat = registry.track(new THREE.MeshStandardMaterial({ color: '#1b1a19', metalness: 0.85, roughness: 0.42 }));
  const grateInst = new THREE.InstancedMesh(grateBarGeo, grateMat, 6);
  for (let g = 0; g < 6; g += 1) {
    dummy.position.set(0, 0.31, -0.18 + g * 0.072);
    dummy.rotation.set(0, 0, Math.PI / 2);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    grateInst.setMatrixAt(g, dummy.matrix);
  }
  grateInst.instanceMatrix.needsUpdate = true;
  hearthGroup.add(grateInst);

  // Volumetric Hearth Steam/Smoke Ribbon (VolumetricFieldGLSL)
  const hearthSteam = new THREE.Mesh(
    registry.track(createSteamRibbonGeometry(0.75, 0.065, 1.35)),
    steamVolumetricMat
  );
  hearthSteam.position.set(0, 0.32, 0);
  hearthGroup.add(hearthSteam);
  counterGroup.add(hearthGroup);

  // -------------------------------------------------------------------------
  // 7. 10 Clickable Hinoki Counter Stools (S01..S10) + 4 Return Wing Stools (S11..S14)
  //    + Instanced Place Settings (Bizen Geta + Chopsticks + Crystal Ochoko)
  // -------------------------------------------------------------------------
  const stoolsGroup = new THREE.Group();
  scene.add(stoolsGroup);

  const seatCushionGeo = registry.track(new THREE.CylinderGeometry(0.21, 0.19, 0.068, 24));
  const backrestArcGeo = registry.track(
    new THREE.TorusGeometry(0.21, 0.022, 10, 20, Math.PI * 0.78)
  );
  const legGeo = registry.track(new THREE.CylinderGeometry(0.017, 0.013, 0.64, 10));
  const stretcherGeo = registry.track(new THREE.TorusGeometry(0.165, 0.009, 8, 20));
  const coasterGeo = registry.track(new THREE.RingGeometry(0.052, 0.066, 20));

  // Instanced Bizen Place-Setting Plates & Ochoko Cups along all 14 seats (2 draw calls!)
  const seatPlateGeo = registry.track(createBizenPlateGeometry(0.115));
  const seatCupGeo = registry.track(createOchokoCupGeometry());
  const crystalCupMat = makeGlossyMaterial({
    color: '#f5efe4',
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.1,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const seatPlatesInst = new THREE.InstancedMesh(seatPlateGeo, bizenMat, HINOKI_14_SEATS.length);
  const seatCupsInst = new THREE.InstancedMesh(seatCupGeo, crystalCupMat, HINOKI_14_SEATS.length);

  const raycastTargets: THREE.Object3D[] = [];

  // Instanced stool cushions, backrests, legs, stretchers & coasters across all 14 stools (5 draw calls total!)
  const stoolCushionMat = registry.track(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.56,
      metalness: 0.08,
    })
  );
  const stoolCoasterMat = registry.track(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  const stoolCushionsInst = new THREE.InstancedMesh(
    seatCushionGeo,
    stoolCushionMat,
    HINOKI_14_SEATS.length
  );
  stoolCushionsInst.castShadow = true;
  stoolCushionsInst.receiveShadow = true;
  stoolCushionsInst.userData.isStoolInstanced = true;

  const stoolBackrestsInst = new THREE.InstancedMesh(backrestArcGeo, walnutMat, HINOKI_14_SEATS.length);
  stoolBackrestsInst.castShadow = true;
  stoolBackrestsInst.userData.isStoolInstanced = true;

  const stoolLegsInst = new THREE.InstancedMesh(legGeo, walnutMat, HINOKI_14_SEATS.length * 4);
  stoolLegsInst.castShadow = true;
  const stoolStretchersInst = new THREE.InstancedMesh(stretcherGeo, brassMat, HINOKI_14_SEATS.length);
  const stoolCoastersInst = new THREE.InstancedMesh(
    coasterGeo,
    stoolCoasterMat,
    HINOKI_14_SEATS.length
  );

  const stoolTransform = new THREE.Object3D();
  const childTransform = new THREE.Object3D();
  const combinedMat = new THREE.Matrix4();
  let legIdx = 0;

  HINOKI_14_SEATS.forEach((seat, idx) => {
    stoolTransform.position.set(seat.position.x, 0, seat.position.z);
    stoolTransform.rotation.set(0, seat.facingYawRad, 0);
    stoolTransform.scale.set(1, 1, 1);
    stoolTransform.updateMatrix();

    // Instanced sculpted leather cushion (per-seat color via setColorAt)
    childTransform.position.set(0, 0.62, 0);
    childTransform.rotation.set(0, 0, 0);
    childTransform.scale.set(1, 1, 1);
    childTransform.updateMatrix();
    combinedMat.multiplyMatrices(stoolTransform.matrix, childTransform.matrix);
    stoolCushionsInst.setMatrixAt(idx, combinedMat);

    // Instanced sculpted curved walnut backrest rail
    childTransform.position.set(0, 0.78, -0.02);
    childTransform.rotation.set(Math.PI / 2, 0, Math.PI * 1.11);
    childTransform.scale.set(1, 1, 1);
    childTransform.updateMatrix();
    combinedMat.multiplyMatrices(stoolTransform.matrix, childTransform.matrix);
    stoolBackrestsInst.setMatrixAt(idx, combinedMat);

    // 4 instanced tapered angled timber legs
    const legOffsets: ReadonlyArray<readonly [number, number]> = [
      [-0.14, -0.14],
      [0.14, -0.14],
      [-0.14, 0.14],
      [0.14, 0.14],
    ];
    for (const [lx, lz] of legOffsets) {
      childTransform.position.set(lx, 0.31, lz);
      childTransform.rotation.set(lz > 0 ? -0.08 : 0.08, 0, lx > 0 ? 0.08 : -0.08);
      childTransform.scale.set(1, 1, 1);
      childTransform.updateMatrix();
      combinedMat.multiplyMatrices(stoolTransform.matrix, childTransform.matrix);
      stoolLegsInst.setMatrixAt(legIdx++, combinedMat);
    }

    // Instanced brushed brass circular foot stretcher ring
    childTransform.position.set(0, 0.22, 0);
    childTransform.rotation.set(Math.PI / 2, 0, 0);
    childTransform.scale.set(1, 1, 1);
    childTransform.updateMatrix();
    combinedMat.multiplyMatrices(stoolTransform.matrix, childTransform.matrix);
    stoolStretchersInst.setMatrixAt(idx, combinedMat);

    // Instanced status ring coaster on the counter directly before each seat
    const isMain = seat.seatNumber <= 10;
    const plateX = isMain ? seat.position.x : 2.86;
    const plateZ = isMain ? 0.54 : seat.position.z;

    dummy.position.set(plateX, 0.933, plateZ);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    stoolCoastersInst.setMatrixAt(idx, dummy.matrix);

    // Instanced Bizen plate & crystal ochoko cup on counter
    dummy.position.set(plateX, 0.928, plateZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    seatPlatesInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(plateX + (isMain ? 0.155 : -0.14), 0.928, plateZ - (isMain ? 0.08 : -0.15));
    dummy.updateMatrix();
    seatCupsInst.setMatrixAt(idx, dummy.matrix);
  });

  stoolCushionsInst.instanceMatrix.needsUpdate = true;
  stoolBackrestsInst.instanceMatrix.needsUpdate = true;
  stoolLegsInst.instanceMatrix.needsUpdate = true;
  stoolStretchersInst.instanceMatrix.needsUpdate = true;
  stoolCoastersInst.instanceMatrix.needsUpdate = true;
  stoolsGroup.add(
    stoolCushionsInst,
    stoolBackrestsInst,
    stoolLegsInst,
    stoolStretchersInst,
    stoolCoastersInst
  );
  raycastTargets.push(stoolCushionsInst, stoolBackrestsInst);

  seatPlatesInst.instanceMatrix.needsUpdate = true;
  seatPlatesInst.receiveShadow = true;
  seatCupsInst.instanceMatrix.needsUpdate = true;
  counterGroup.add(seatPlatesInst);
  counterGroup.add(seatCupsInst);

  // -------------------------------------------------------------------------
  // 8. Hero Sculpted Foreground Plating Stage (6 Swappable 3D Courses + Crystal Sake + Steam!)
  // -------------------------------------------------------------------------
  const heroStageGroup = new THREE.Group();
  heroStageGroup.position.copy(HERO_PLATE_POS);
  scene.add(heroStageGroup);

  // Artisanal Hand-Thrown Bizen Pedestal Plate + Gold Kintsugi Accent Rim
  const heroPlateMesh = new THREE.Mesh(registry.track(createBizenPlateGeometry(0.24)), bizenMat);
  heroPlateMesh.castShadow = true;
  heroPlateMesh.receiveShadow = true;
  heroPlateMesh.userData.isHeroPlate = true;
  heroStageGroup.add(heroPlateMesh);
  raycastTargets.push(heroPlateMesh);

  const kintsugiRim = new THREE.Mesh(
    registry.track(new THREE.TorusGeometry(0.236, 0.0032, 10, 48)),
    brassMat
  );
  kintsugiRim.rotation.x = Math.PI / 2;
  kintsugiRim.position.y = 0.031;
  heroStageGroup.add(kintsugiRim);

  // Crystal Tokkuri Sake Carafe & Faceted Ochoko Cup beside the hero dish
  const tokkuriMesh = new THREE.Mesh(registry.track(createTokkuriCarafeGeometry()), crystalCupMat);
  tokkuriMesh.position.set(0.31, 0.0, -0.08);
  tokkuriMesh.castShadow = true;
  heroStageGroup.add(tokkuriMesh);

  const heroOchoko = new THREE.Mesh(registry.track(createOchokoCupGeometry()), crystalCupMat);
  heroOchoko.position.set(0.24, 0.0, 0.09);
  heroStageGroup.add(heroOchoko);

  const sakeLiquidMat = makeGlossyMaterial({
    color: '#f2dfb0',
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  });
  const sakePool = new THREE.Mesh(registry.track(new THREE.CylinderGeometry(0.025, 0.021, 0.024, 20)), sakeLiquidMat);
  sakePool.position.set(0.24, 0.018, 0.09);
  heroStageGroup.add(sakePool);

  // Volumetric Steam Wisps over Hero Plate & Warm Sake Carafe (VolumetricFieldGLSL)
  const plateSteamRibbon = new THREE.Mesh(
    registry.track(createSteamRibbonGeometry(0.34, 0.038, 1.6)),
    steamVolumetricMat
  );
  plateSteamRibbon.position.set(0, 0.06, 0);
  heroStageGroup.add(plateSteamRibbon);

  const sakeSteamRibbon = new THREE.Mesh(
    registry.track(createSteamRibbonGeometry(0.22, 0.018, 1.4)),
    steamVolumetricMat
  );
  sakeSteamRibbon.position.set(0.31, 0.19, -0.08);
  heroStageGroup.add(sakeSteamRibbon);

  // Shared Dynamic Fish Neta & Akazu Shari Materials
  const shariMat = registry.track(
    new THREE.MeshStandardMaterial({
      map: shariPbr.map,
      bumpMap: shariPbr.bumpMap,
      bumpScale: 0.008,
      roughness: 0.62,
      metalness: 0.02,
    })
  );
  const netaMat = makeGlossyMaterial({
    map: netaTex,
    roughness: initialState.courseState.visuals.sheenRoughness,
    metalness: 0.04,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
  });
  const wasabiMat = registry.track(new THREE.MeshStandardMaterial({ color: '#6b9e42', roughness: 0.74 }));
  const gariMat = makeGlossyMaterial({
    color: '#f3d2be',
    roughness: 0.34,
    clearcoat: 0.4,
    side: THREE.DoubleSide,
  });
  const noriMat = registry.track(new THREE.MeshStandardMaterial({ color: '#141e17', roughness: 0.78, side: THREE.DoubleSide }));

  // Build 6 Distinct Sculpted 3D Course Compositions (toggled live via visibility!)
  const courseGroups: Record<PlatingVisualStyle, THREE.Group> = {
    otoro_nigiri: new THREE.Group(),
    bafun_uni_gunkan: new THREE.Group(),
    nodoguro_aburi: new THREE.Group(),
    wagyu_truffle: new THREE.Group(),
    matsutake_dobin: new THREE.Group(),
    kohada_kaiseki: new THREE.Group(),
  };

  // (1) Otoro Hon-Maguro Nigiri Composition
  {
    const g = courseGroups.otoro_nigiri;
    const shari = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.068, 24, 16)), shariMat);
    shari.scale.set(1.25, 0.56, 0.68);
    shari.position.set(0, 0.045, 0);
    shari.castShadow = true;
    g.add(shari);

    const neta = new THREE.Mesh(registry.track(createSculptedNetaGeometry()), netaMat);
    neta.position.set(0, 0.088, 0);
    neta.castShadow = true;
    g.add(neta);

    // Wasabi peak + 3 sculpted Gari ginger petals
    const wasabi = new THREE.Mesh(registry.track(new THREE.ConeGeometry(0.018, 0.022, 12)), wasabiMat);
    wasabi.position.set(0.12, 0.032, 0.065);
    g.add(wasabi);

    for (let i = 0; i < 3; i += 1) {
      const petal = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.026, 12, 8)), gariMat);
      petal.scale.set(1.3, 0.14, 0.85);
      petal.position.set(-0.115 + i * 0.015, 0.024 + i * 0.005, -0.055 + i * 0.016);
      petal.rotation.set(0.18, i * 0.55, 0.12);
      g.add(petal);
    }
  }

  // (2) Hokkaido Bafun Uni Gunkan + Oscietra Caviar Pearls
  {
    const g = courseGroups.bafun_uni_gunkan;
    const noriCollar = new THREE.Mesh(
      registry.track(new THREE.CylinderGeometry(0.062, 0.058, 0.088, 28, 1, true)),
      noriMat
    );
    noriCollar.scale.set(1.24, 1.0, 0.86);
    noriCollar.position.set(0, 0.058, 0);
    noriCollar.castShadow = true;
    g.add(noriCollar);

    const riceBase = new THREE.Mesh(registry.track(new THREE.CylinderGeometry(0.056, 0.054, 0.052, 20)), shariMat);
    riceBase.scale.set(1.2, 1.0, 0.82);
    riceBase.position.set(0, 0.044, 0);
    g.add(riceBase);

    const uniMat = registry.track(
      new THREE.MeshStandardMaterial({
        color: '#eb821e',
        roughness: 0.2,
        metalness: 0.08,
        envMapIntensity: 1.45,
      })
    );
    const uniTongueGeo = registry.track(new THREE.SphereGeometry(0.028, 16, 12));
    for (let i = 0; i < 5; i += 1) {
      const ang = (i / 5) * Math.PI * 2;
      const tongue = new THREE.Mesh(uniTongueGeo, uniMat);
      tongue.scale.set(1.45, 0.62, 0.78);
      tongue.position.set(Math.cos(ang) * 0.026, 0.084 + (i % 2) * 0.01, Math.sin(ang) * 0.018);
      tongue.rotation.y = ang;
      tongue.castShadow = true;
      g.add(tongue);
    }

    // Gleaming Oscietra Caviar pearls (InstancedMesh)
    const caviarGeo = registry.track(new THREE.SphereGeometry(0.0052, 10, 8));
    const caviarMat = registry.track(
      new THREE.MeshStandardMaterial({ color: '#141513', roughness: 0.08, metalness: 0.32, envMapIntensity: 1.6 })
    );
    const caviarInst = new THREE.InstancedMesh(caviarGeo, caviarMat, 22);
    for (let i = 0; i < 22; i += 1) {
      const a = i * 2.399;
      const r = 0.005 + Math.sqrt(i / 22) * 0.022;
      dummy.position.set(Math.cos(a) * r, 0.106 + (1 - r / 0.03) * 0.01, Math.sin(a) * r);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      caviarInst.setMatrixAt(i, dummy.matrix);
    }
    caviarInst.instanceMatrix.needsUpdate = true;
    g.add(caviarInst);
  }

  // (3) Binchotan Nodoguro Aburi Sashimi & Sudachi Citrus
  {
    const g = courseGroups.nodoguro_aburi;
    const filletGeo = registry.track(createSculptedNetaGeometry());
    for (let i = 0; i < 3; i += 1) {
      const slice = new THREE.Mesh(filletGeo, netaMat);
      slice.scale.set(0.84, 1.15, 0.88);
      slice.position.set(-0.045 + i * 0.048, 0.044 + i * 0.012, -0.015 + i * 0.018);
      slice.rotation.set(0.18, -0.25 + i * 0.16, -0.14);
      slice.castShadow = true;
      g.add(slice);
    }
    // Fresh Sudachi lime half-sphere
    const sudachiOuter = new THREE.Mesh(
      registry.track(new THREE.SphereGeometry(0.032, 18, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)),
      registry.track(new THREE.MeshStandardMaterial({ color: '#3b7330', roughness: 0.42 }))
    );
    sudachiOuter.position.set(0.115, 0.052, 0.055);
    g.add(sudachiOuter);

    const sudachiFace = new THREE.Mesh(
      registry.track(new THREE.CircleGeometry(0.031, 18)),
      registry.track(new THREE.MeshStandardMaterial({ color: '#c8df88', roughness: 0.25 }))
    );
    sudachiFace.rotation.x = -Math.PI / 2;
    sudachiFace.position.set(0.115, 0.052, 0.055);
    g.add(sudachiFace);
  }

  // (4) A5 Miyazaki Wagyu & Shaved Black Perigord Truffle on Hot Basalt Stone
  {
    const g = courseGroups.wagyu_truffle;
    const hotStone = new THREE.Mesh(
      registry.track(new THREE.CylinderGeometry(0.145, 0.155, 0.024, 24)),
      registry.track(new THREE.MeshStandardMaterial({ color: '#1b1918', roughness: 0.82 }))
    );
    hotStone.position.set(0, 0.026, 0);
    g.add(hotStone);

    const wagyuMat = registry.track(
      new THREE.MeshStandardMaterial({
        color: '#6b2722',
        roughness: 0.22,
        metalness: 0.08,
        envMapIntensity: 1.38,
      })
    );
    const truffleMat = registry.track(new THREE.MeshStandardMaterial({ color: '#1c1816', roughness: 0.74 }));

    for (let i = 0; i < 3; i += 1) {
      const cut = new THREE.Mesh(registry.track(new THREE.BoxGeometry(0.092, 0.032, 0.056)), wagyuMat);
      cut.position.set(-0.052 + i * 0.052, 0.056 + i * 0.004, -0.012 + i * 0.016);
      cut.rotation.y = 0.28 - i * 0.14;
      cut.castShadow = true;
      g.add(cut);

      const truffle = new THREE.Mesh(registry.track(new THREE.CylinderGeometry(0.024, 0.026, 0.004, 16)), truffleMat);
      truffle.position.set(-0.048 + i * 0.05, 0.074 + i * 0.005, -0.01 + i * 0.014);
      truffle.rotation.z = 0.14 * (i - 1);
      g.add(truffle);
    }

    // Cured golden egg yolk velvet sphere
    const yolk = new THREE.Mesh(
      registry.track(new THREE.SphereGeometry(0.024, 18, 14)),
      registry.track(new THREE.MeshStandardMaterial({ color: '#e58e1a', roughness: 0.1, metalness: 0.06, envMapIntensity: 1.5 }))
    );
    yolk.scale.set(1.1, 0.78, 1.1);
    yolk.position.set(0.095, 0.052, 0.065);
    g.add(yolk);
  }

  // (5) Autumn Matsutake Dobin-Mushi Earthen Teapot & Ichiban Dashi
  {
    const g = courseGroups.matsutake_dobin;
    const pot = new THREE.Mesh(registry.track(createDobinTeapotGeometry()), bizenMat);
    pot.position.set(-0.02, 0.016, -0.015);
    pot.castShadow = true;
    g.add(pot);

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.082, 0.105, -0.015),
      new THREE.Vector3(-0.06, 0.185, -0.015),
      new THREE.Vector3(0.02, 0.185, -0.015),
      new THREE.Vector3(0.042, 0.105, -0.015),
    ]);
    const handle = new THREE.Mesh(
      registry.track(new THREE.TubeGeometry(handleCurve, 16, 0.006, 8, false)),
      hinokiMat
    );
    g.add(handle);

    const dashiCup = new THREE.Mesh(registry.track(createOchokoCupGeometry()), bizenMat);
    dashiCup.position.set(0.11, 0.016, 0.052);
    g.add(dashiCup);

    const dashiBroth = new THREE.Mesh(
      registry.track(new THREE.CircleGeometry(0.026, 18)),
      registry.track(new THREE.MeshStandardMaterial({ color: '#d49a42', roughness: 0.08, metalness: 0.08, envMapIntensity: 1.45 }))
    );
    dashiBroth.rotation.x = -Math.PI / 2;
    dashiBroth.position.set(0.11, 0.048, 0.052);
    g.add(dashiBroth);
  }

  // (6) Kohada Edomae & Chawanmushi Lacquer Kaiseki Composition
  {
    const g = courseGroups.kohada_kaiseki;
    const vessel = new THREE.Mesh(
      registry.track(createChawanmushiVesselGeometry()),
      registry.track(
        new THREE.MeshStandardMaterial({
          color: '#781f1a',
          roughness: 0.12,
          metalness: 0.16,
          envMapIntensity: 1.55,
        })
      )
    );
    vessel.position.set(-0.08, 0.016, -0.025);
    vessel.castShadow = true;
    g.add(vessel);

    const shari = new THREE.Mesh(registry.track(new THREE.SphereGeometry(0.056, 20, 14)), shariMat);
    shari.scale.set(1.22, 0.56, 0.66);
    shari.position.set(0.075, 0.04, 0.032);
    g.add(shari);

    const kohada = new THREE.Mesh(registry.track(createSculptedNetaGeometry()), netaMat);
    kohada.scale.set(0.84, 0.9, 0.84);
    kohada.position.set(0.075, 0.074, 0.032);
    kohada.castShadow = true;
    g.add(kohada);
  }

  for (const [styleKey, group] of Object.entries(courseGroups)) {
    group.visible = styleKey === initialState.platingStyle;
    heroStageGroup.add(group);
  }

  // -------------------------------------------------------------------------
  // 9. Interactive Binchotan Ember Particle Burst System (Points, 1 draw call)
  // -------------------------------------------------------------------------
  const emberPositions = new Float32Array(MAX_EMBERS * 3);
  const emberColors = new Float32Array(MAX_EMBERS * 3);
  const emberGeo = registry.track(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberColors, 3));
  const emberPointsMat = registry.track(
    new THREE.PointsMaterial({
      size: 0.042,
      map: emberSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const emberPoints = new THREE.Points(emberGeo, emberPointsMat);
  emberPoints.frustumCulled = false;
  scene.add(emberPoints);

  let activeEmbers: EmberParticleState[] = [];
  let emberScratch: EmberParticleState[] = [];
  let tourState: OmakaseTourState = createInitialOmakaseTourState();
  const tourSample = createTourCameraSample();
  let lastTourCommandNonce = initialState.tourCommandNonce ?? 0;

  const cancelTourOnManualInput = () => {
    if (!tourState.active) return;
    tourState = stopOmakaseTour(tourState);
    callbacks.onTourCancel?.();
  };

  // -------------------------------------------------------------------------
  // 10. Camera Orbit, Exponential Damping & Direct 3D Raycasting
  // -------------------------------------------------------------------------
  let latestState = initialState;
  const currentTarget = new THREE.Vector3(
    initialPreset.target.x,
    initialPreset.target.y,
    initialPreset.target.z
  );
  const desiredPos = new THREE.Vector3(
    initialPreset.position.x,
    initialPreset.position.y,
    initialPreset.position.z
  );
  const desiredTarget = new THREE.Vector3(
    initialPreset.target.x,
    initialPreset.target.y,
    initialPreset.target.z
  );
  let desiredFov = initialPreset.fov;

  let orbitAzimuth = 0;
  let orbitPolar = 0;
  let orbitZoom = 1.0;
  let isDragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;

  const canvasEl = renderer.domElement;
  canvasEl.style.cursor = 'grab';

  const applyMoodLighting = (mood: GinzaLightingMood, isCutaway: boolean) => {
    const swBoost = isSoftwareTier ? 1.24 : 1.0;
    const bgCol =
      scene.background instanceof THREE.Color ? scene.background : (scene.background = new THREE.Color('#1c1612'));
    if (mood === 'candlelight') {
      bgCol.set('#0c0805');
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.set('#0c0805');
        scene.fog.density = 0.044;
      }
      scene.environmentIntensity = isSoftwareTier ? 0.42 : 0.34;
      renderer.toneMappingExposure = 0.9;
      hemiLight.color.set('#ffaa50');
      hemiLight.groundColor.set('#1f1008');
      hemiLight.intensity = isSoftwareTier ? 0.42 : 0.28;
      keyDirLight.color.set('#ff9e42');
      keyDirLight.intensity = isSoftwareTier ? 1.15 : 0.68;
      warmAccentFillLight.color.set('#ff9d47');
      warmAccentFillLight.intensity = 1.65;
      hearthAuraMat.opacity = 0.42;
      sconceAuraMat.opacity = 0.24;
      if (shojiBacklitMat.uniforms.uWarmth) shojiBacklitMat.uniforms.uWarmth.value = 1.38;
      if (shojiBacklitMat.uniforms.uBrightness) shojiBacklitMat.uniforms.uBrightness.value = 0.32;
      if (pendantConeMat.uniforms.uOpacity) pendantConeMat.uniforms.uOpacity.value = 0.28;
      if (pendantConeMat.uniforms.uColor) (pendantConeMat.uniforms.uColor.value as THREE.Color).set('#ff9e3d');
    } else if (mood === 'washi-daylight') {
      bgCol.set('#e6dccb');
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.set('#e6dccb');
        scene.fog.density = 0.012;
      }
      scene.environmentIntensity = 1.28;
      renderer.toneMappingExposure = 1.18;
      hemiLight.color.set('#fff9ef');
      hemiLight.groundColor.set('#8f7b65');
      hemiLight.intensity = 1.45 * swBoost;
      keyDirLight.color.set('#fff8ec');
      keyDirLight.intensity = 2.95 * swBoost;
      warmAccentFillLight.color.set('#fff2dc');
      warmAccentFillLight.intensity = 0.78;
      hearthAuraMat.opacity = 0.16;
      sconceAuraMat.opacity = 0.1;
      if (shojiBacklitMat.uniforms.uWarmth) shojiBacklitMat.uniforms.uWarmth.value = 0.8;
      if (shojiBacklitMat.uniforms.uBrightness) shojiBacklitMat.uniforms.uBrightness.value = 1.22;
      if (pendantConeMat.uniforms.uOpacity) pendantConeMat.uniforms.uOpacity.value = 0.08;
      if (pendantConeMat.uniforms.uColor) (pendantConeMat.uniforms.uColor.value as THREE.Color).set('#ffe8c4');
    } else {
      // Default: Michelin Ginza 18:00 Service Atmosphere
      bgCol.set('#1c1612');
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.set('#1c1612');
        scene.fog.density = 0.019;
      }
      scene.environmentIntensity = isSoftwareTier ? 1.18 : 1.02;
      renderer.toneMappingExposure = 1.1;
      hemiLight.color.set('#ffe7c6');
      hemiLight.groundColor.set('#4c3a2c');
      hemiLight.intensity = 1.02 * swBoost;
      keyDirLight.color.set('#ffebd0');
      keyDirLight.intensity = 2.35 * swBoost;
      warmAccentFillLight.color.set('#ffd7a2');
      warmAccentFillLight.intensity = 1.15;
      hearthAuraMat.opacity = 0.28;
      sconceAuraMat.opacity = 0.18;
      if (shojiBacklitMat.uniforms.uWarmth) shojiBacklitMat.uniforms.uWarmth.value = 1.0;
      if (shojiBacklitMat.uniforms.uBrightness) shojiBacklitMat.uniforms.uBrightness.value = 0.78;
      if (pendantConeMat.uniforms.uOpacity) pendantConeMat.uniforms.uOpacity.value = 0.16;
      if (pendantConeMat.uniforms.uColor) (pendantConeMat.uniforms.uColor.value as THREE.Color).set('#ffcb82');
    }

    // Architectural Cutaway mode cleanly slices upper ceiling & trims inner panels below the gold poché cut rim
    const cutawayChanged = ceilingGroup.visible === isCutaway;
    ceilingGroup.visible = !isCutaway;
    pendantConesGroup.visible = !isCutaway;
    innerTallWallsGroup.scale.y = isCutaway ? 0.72 : 1.0;
    updateSectionCutawayUniforms(cutawayWallMat, isCutaway ? 2.65 : 6.0, isCutaway);
    if (cutawayChanged) {
      runtime.invalidateShadows();
    }
  };

  const cushionTmpColor = new THREE.Color();
  const coasterTmpColor = new THREE.Color();
  let lastStoolsSig = '';
  let lastCourseSig = '';

  const applyStoolsAndCourse = (state: GinzaSanctuarySyncState) => {
    const stoolsSig =
      `${state.activeSeatId}|${state.hoveredSeatId ?? ''}|` +
      state.seatSnapshots.map((s) => `${s.seat.id}:${s.status}`).join(',');
    if (stoolsSig !== lastStoolsSig) {
      lastStoolsSig = stoolsSig;
      const snapMap = new Map(state.seatSnapshots.map((s) => [s.seat.id, s.status]));
      HINOKI_14_SEATS.forEach((seat, idx) => {
        const status = snapMap.get(seat.id) ?? 'Available';
        const isActive = seat.id === state.activeSeatId;
        const isHovered = seat.id === state.hoveredSeatId;

        if (status === 'Reserved') {
          cushionTmpColor.set('#1b1815');
          coasterTmpColor.set('#5c5248');
        } else if (status === 'Selected' || isActive) {
          cushionTmpColor.set(isActive ? '#d14330' : '#a83526');
          coasterTmpColor.set('#f06c55');
        } else {
          cushionTmpColor.set(isHovered ? '#6e523a' : '#352a22');
          coasterTmpColor.set(isHovered ? '#f0d29c' : '#c8a572');
        }
        stoolCushionsInst.setColorAt(idx, cushionTmpColor);
        stoolCoastersInst.setColorAt(idx, coasterTmpColor);
      });
      if (stoolCushionsInst.instanceColor) stoolCushionsInst.instanceColor.needsUpdate = true;
      if (stoolCoastersInst.instanceColor) stoolCoastersInst.instanceColor.needsUpdate = true;
    }

    // Swap sculpted 3D course plating composition
    for (const [styleKey, grp] of Object.entries(courseGroups)) {
      grp.visible = styleKey === state.platingStyle;
    }

    // Repaint dynamic neta marbling/sear texture ONLY when course/aging/sear actually changes!
    const courseSig = `${state.courseState.course.id}:${state.courseState.agingDay}:${state.courseState.searProgress.toFixed(3)}`;
    if (courseSig !== lastCourseSig) {
      lastCourseSig = courseSig;
      paintDynamicNetaCanvas(netaCanvas, state.courseState);
      netaTex.needsUpdate = true;
      netaMat.roughness = state.courseState.visuals.sheenRoughness;
    }

    // Update Sake / Kyoto Tea liquid tint & warm sake steam
    sakeLiquidMat.color.set(state.isZeroProofTea ? '#5b8a58' : '#f2dfb0');
    plateSteamRibbon.visible = state.steamIntensity > 0.15;
    sakeSteamRibbon.visible = state.sakeTempC >= 36;
  };

  applyMoodLighting(initialState.lightingMood, initialState.cameraMode === 'room-cutaway');
  applyStoolsAndCourse(initialState);

  let cachedRect: DOMRect | null = null;
  let cachedRectMs = 0;
  let lastRaycastMs = 0;
  let lastHoveredSeatEmit: HinokiSeatId | null = initialState.hoveredSeatId;

  const getCanvasRect = (nowMs: number): DOMRect => {
    if (!cachedRect || nowMs - cachedRectMs > 250) {
      cachedRect = canvasEl.getBoundingClientRect();
      cachedRectMs = nowMs;
    }
    return cachedRect;
  };

  const pickRaycast = (clientX: number, clientY: number, nowMs: number): { seatId?: HinokiSeatId; isHeroPlate?: boolean } => {
    const rect = getCanvasRect(nowMs);
    if (rect.width <= 0 || rect.height <= 0) return {};
    runtime.scratch.vec2A.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    runtime.scratch.raycaster.setFromCamera(runtime.scratch.vec2A, camera);
    const hits = runtime.scratch.raycaster.intersectObjects(raycastTargets, false);
    const topHit = hits[0];
    if (!topHit) return {};
    if (topHit.object.userData.isStoolInstanced && topHit.instanceId !== undefined) {
      const seat = HINOKI_14_SEATS[topHit.instanceId];
      if (seat) {
        return { seatId: seat.id };
      }
    }
    if (topHit.object.userData.isHeroPlate) {
      return { isHeroPlate: true };
    }
    return {};
  };

  const onPointerDown = (e: PointerEvent) => {
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    canvasEl.style.cursor = 'grabbing';
    try {
      canvasEl.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without active pointerId
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (isDragging) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 4) {
        dragMoved = true;
        cancelTourOnManualInput();
      }
      orbitAzimuth = Math.max(-0.85, Math.min(0.85, orbitAzimuth - dx * 0.0042));
      orbitPolar = Math.max(-0.22, Math.min(0.38, orbitPolar + dy * 0.0032));
      return;
    }

    const nowMs = performance.now();
    if (nowMs - lastRaycastMs < 45) {
      return;
    }
    lastRaycastMs = nowMs;

    const hit = pickRaycast(e.clientX, e.clientY, nowMs);
    canvasEl.style.cursor = hit.seatId || hit.isHeroPlate ? 'pointer' : 'grab';
    const nextSeat = hit.seatId ?? null;
    if (nextSeat !== lastHoveredSeatEmit) {
      lastHoveredSeatEmit = nextSeat;
      callbacks.onHoverSeat(nextSeat);
    }
  };

  const onPointerLeave = () => {
    if (!isDragging && lastHoveredSeatEmit !== null) {
      lastHoveredSeatEmit = null;
      canvasEl.style.cursor = 'grab';
      callbacks.onHoverSeat(null);
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!isDragging) return;
    isDragging = false;
    try {
      if (canvasEl.hasPointerCapture(e.pointerId)) {
        canvasEl.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    canvasEl.style.cursor = 'grab';
    if (!dragMoved) {
      const hit = pickRaycast(e.clientX, e.clientY, performance.now());
      if (hit.seatId) {
        callbacks.onSelectSeat(hit.seatId);
      } else if (hit.isHeroPlate) {
        callbacks.onClickHeroPlate();
      }
    }
  };

  const onWheel = (e: WheelEvent) => {
    if (!(e.ctrlKey || e.metaKey || e.altKey)) return;
    if (Math.abs(e.deltaY) < 1) return;
    e.preventDefault();
    cancelTourOnManualInput();
    orbitZoom = Math.max(0.76, Math.min(1.32, orbitZoom + e.deltaY * 0.00055));
  };

  canvasEl.addEventListener('pointerdown', onPointerDown);
  canvasEl.addEventListener('pointermove', onPointerMove);
  canvasEl.addEventListener('pointerleave', onPointerLeave);
  canvasEl.addEventListener('pointerup', onPointerUp);
  canvasEl.addEventListener('wheel', onWheel, { passive: false });

  // -------------------------------------------------------------------------
  // 10B. Living Omakase World: Itamae Kenji, 2 Seated VIP Guests, Steam & Aburi Glow
  // -------------------------------------------------------------------------
  const livingActors = createLivingOmakaseActors(scene, registry);
  let directorState: OmakaseDirectorState = createInitialOmakaseDirectorState(
    initialState.activityAutoCycle ?? true,
    initialState.activityPhase ?? 'welcome-tea'
  );
  let lastEmittedActivityPhase: OmakaseActivityPhaseId = directorState.activePhase;

  // -------------------------------------------------------------------------
  // 11. Zero-Allocation Frame Loop via StudioStageRuntime
  // -------------------------------------------------------------------------
  runtime.start((dt, elapsedSec, scratch) => {
    const stepDt = latestState.isPaused ? 0 : dt;

    // Step Living World Activity Director & animate Itamae Kenji, VIP Guests, Steam & Aburi Halo
    if (stepDt > 0) {
      const advanced = advanceOmakaseDirectorState(directorState, stepDt, 0.05);
      directorState = advanced.state;
      if (advanced.phaseChanged && directorState.activePhase !== lastEmittedActivityPhase) {
        lastEmittedActivityPhase = directorState.activePhase;
        callbacks.onActivityPhaseChange?.(directorState.activePhase);
      }
    }
    const choreography = evaluateOmakaseChoreography(
      directorState.activePhase,
      directorState.phaseElapsedSec
    );
    livingActors.update(stepDt, elapsedSec, choreography, {
      cameraMode: latestState.cameraMode,
      activeSeatId: latestState.activeSeatId,
      isPaused: latestState.isPaused,
    });

    // Update custom GLSL uniforms
    if (shojiBacklitMat.uniforms.uTime) shojiBacklitMat.uniforms.uTime.value = elapsedSec;
    if (pendantConeMat.uniforms.uTime) pendantConeMat.uniforms.uTime.value = elapsedSec;
    if (emberBedMat.uniforms.uTime) emberBedMat.uniforms.uTime.value = elapsedSec;
    if (emberBedMat.uniforms.uHeatBoost) {
      emberBedMat.uniforms.uHeatBoost.value =
        0.45 + Math.max(latestState.courseState.searProgress, choreography.aburiSearGlow) * 0.55;
    }
    updateVolumetricFieldUniforms(steamVolumetricMat, elapsedSec * 0.65);

    // Subtle organic hearth flicker & warm ambient life
    if (!latestState.isPaused) {
      const flicker = Math.sin(elapsedSec * 5.2) * 0.03 + Math.cos(elapsedSec * 8.7) * 0.015;
      const baseAura = latestState.lightingMood === 'candlelight' ? 0.42 : latestState.lightingMood === 'washi-daylight' ? 0.16 : 0.28;
      hearthAuraMat.opacity = Math.max(0.08, Math.min(0.65, baseAura + flicker + latestState.courseState.searProgress * 0.14));
      plateSteamRibbon.rotation.y = elapsedSec * 0.45;
      sakeSteamRibbon.rotation.y = -elapsedSec * 0.55;
      hearthSteam.rotation.y = elapsedSec * 0.3;
    }

    // Smoothly step Binchotan sear ember particles (zero per-frame array allocation)
    if (activeEmbers.length > 0 && stepDt > 0) {
      emberScratch.length = 0;
      for (let i = 0; i < activeEmbers.length; i += 1) {
        const stepped = stepEmberParticle(activeEmbers[i]!, stepDt);
        if (stepped.age < stepped.maxAge) {
          emberScratch.push(stepped);
        }
      }
      const swap = activeEmbers;
      activeEmbers = emberScratch;
      emberScratch = swap;
    }
    for (let i = 0; i < MAX_EMBERS; i += 1) {
      const p = activeEmbers[i];
      const idx = i * 3;
      if (p) {
        emberPositions[idx] = p.x;
        emberPositions[idx + 1] = p.y;
        emberPositions[idx + 2] = p.z;
        emberColors[idx] = 1.0;
        emberColors[idx + 1] = 0.35 + p.heat * 0.6;
        emberColors[idx + 2] = p.heat * 0.35;
      } else {
        emberPositions[idx] = 0;
        emberPositions[idx + 1] = -20;
        emberPositions[idx + 2] = 0;
        emberColors[idx] = 0;
        emberColors[idx + 1] = 0;
        emberColors[idx + 2] = 0;
      }
    }
    emberGeo.attributes.position!.needsUpdate = true;
    emberGeo.attributes.color!.needsUpdate = true;

    // 4-Stop Guided Cinematic Camera Tour (C2 smoothstep spherical glide) OR manual preset + orbit damping
    if (tourState.active) {
      if (stepDt > 0) {
        const tourStep = advanceOmakaseTourState(
          tourState,
          stepDt,
          isSoftwareTier ? 0.14 : 0.05
        );
        tourState = tourStep.state;
        if (tourStep.stopChanged) {
          const stopSpec = getOmakaseTourStop(tourState.stopIndex);
          callbacks.onTourStopChange?.(tourState.stopIndex, stopSpec.id);
        }
      }
      sampleOmakaseTourCamera(tourState, tourSample);
      // C2 quintic smoothstep already encodes exact zero-jerk velocity/acceleration; apply directly with 0 double-damping lag
      camera.position.set(tourSample.posX, tourSample.posY, tourSample.posZ);
      currentTarget.set(tourSample.targetX, tourSample.targetY, tourSample.targetZ);
      if (Math.abs(camera.fov - tourSample.fov) > 0.02) {
        camera.fov = tourSample.fov;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(currentTarget);
    } else {
      const preset = getCameraPresetForState(latestState.cameraMode, latestState.activeSeatId);
      desiredTarget.set(preset.target.x, preset.target.y, preset.target.z);

      scratch.vec3A.set(
        preset.position.x - preset.target.x,
        preset.position.y - preset.target.y,
        preset.position.z - preset.target.z
      );
      const radius = scratch.vec3A.length() * orbitZoom;
      const baseTheta = Math.atan2(scratch.vec3A.x, scratch.vec3A.z);
      const basePhi = Math.acos(Math.max(-0.98, Math.min(0.98, scratch.vec3A.y / Math.max(radius / orbitZoom, 0.01))));

      const theta = baseTheta + orbitAzimuth;
      const phi = Math.max(0.28, Math.min(1.48, basePhi + orbitPolar));

      desiredPos.set(
        desiredTarget.x + radius * Math.sin(phi) * Math.sin(theta),
        Math.max(0.45, desiredTarget.y + radius * Math.cos(phi)),
        desiredTarget.z + radius * Math.sin(phi) * Math.cos(theta)
      );
      desiredFov = preset.fov;

      const dampK = 9.2;
      dampVector3(camera.position, desiredPos, dampK, dt || 0.016);
      dampVector3(currentTarget, desiredTarget, dampK, dt || 0.016);
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = dampValue(camera.fov, desiredFov, dampK, dt || 0.016);
        camera.updateProjectionMatrix();
      }
      camera.lookAt(currentTarget);
    }
  });

  // Precompile shaders once & render an immediate crisp frame
  runtime.precompileShaders();
  runtime.renderSingleFrame(0.016);

  return {
    syncState(next: GinzaSanctuarySyncState): void {
      const moodChanged =
        next.lightingMood !== latestState.lightingMood ||
        (next.cameraMode === 'room-cutaway') !== (latestState.cameraMode === 'room-cutaway');
      const camChanged =
        next.cameraMode !== latestState.cameraMode || next.activeSeatId !== latestState.activeSeatId;
      const nextPhase = next.activityPhase ?? directorState.activePhase;
      const nextAuto = next.activityAutoCycle ?? directorState.autoCycle;
      const phaseChanged = nextPhase !== directorState.activePhase;
      if (phaseChanged || nextAuto !== directorState.autoCycle) {
        directorState = {
          ...directorState,
          activePhase: nextPhase,
          autoCycle: nextAuto,
          phaseElapsedSec: phaseChanged ? 0 : directorState.phaseElapsedSec,
        };
        lastEmittedActivityPhase = nextPhase;
        if (phaseChanged) {
          // Pre-warm pose damping slightly on software WebGL so phase clicks immediately show crisp action pose
          if (runtime.renderTier === 'balanced-swiftshader') {
            const snapWeights = evaluateOmakaseChoreography(nextPhase, 1.4);
            for (let i = 0; i < 12; i += 1) {
              livingActors.update(0.05, 1.4 + i * 0.05, snapWeights, {
                cameraMode: next.cameraMode,
                activeSeatId: next.activeSeatId,
                isPaused: false,
              });
            }
          }
          if (nextPhase === 'binchotan-aburi') {
            const burst = spawnBinchotanEmberBurst(
              4219,
              42,
              { x: -0.22, y: 1.0, z: 0.18 }
            );
            activeEmbers = [...activeEmbers.slice(-(MAX_EMBERS - 42)), ...burst];
          }
        }
      }
      latestState = next;
      const nextTourActive = Boolean(next.tourActive);
      const nextTourStop = next.tourStopIndex ?? 0;
      const nextTourNonce = next.tourCommandNonce ?? lastTourCommandNonce;
      const tourNonceChanged = nextTourNonce !== lastTourCommandNonce;
      if (tourNonceChanged) {
        lastTourCommandNonce = nextTourNonce;
      }

      if (nextTourActive) {
        const livePose = {
          position: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
          target: { x: currentTarget.x, y: currentTarget.y, z: currentTarget.z },
          fov: camera.fov,
        };
        if (!tourState.active) {
          orbitAzimuth = 0;
          orbitPolar = 0;
          orbitZoom = 1.0;
          tourState = startOmakaseTour(livePose, nextTourStop, isSoftwareTier ? 0.28 : 1.05);
          if (isSoftwareTier) {
            const settled = advanceOmakaseTourState(tourState, 0.28, 0.3);
            tourState = settled.state;
            sampleOmakaseTourCamera(tourState, tourSample);
            camera.position.set(tourSample.posX, tourSample.posY, tourSample.posZ);
            currentTarget.set(tourSample.targetX, tourSample.targetY, tourSample.targetZ);
            camera.fov = tourSample.fov;
            camera.updateProjectionMatrix();
            camera.lookAt(currentTarget);
          }
        } else if (tourNonceChanged || nextTourStop !== tourState.stopIndex) {
          orbitAzimuth = 0;
          orbitPolar = 0;
          orbitZoom = 1.0;
          tourState = jumpToOmakaseTourStop(
            tourState,
            nextTourStop,
            livePose,
            isSoftwareTier ? 0.28 : undefined
          );
          if (isSoftwareTier) {
            const settled = advanceOmakaseTourState(tourState, 0.28, 0.3);
            tourState = settled.state;
            sampleOmakaseTourCamera(tourState, tourSample);
            camera.position.set(tourSample.posX, tourSample.posY, tourSample.posZ);
            currentTarget.set(tourSample.targetX, tourSample.targetY, tourSample.targetZ);
            camera.fov = tourSample.fov;
            camera.updateProjectionMatrix();
            camera.lookAt(currentTarget);
          }
        }
      } else if (tourState.active) {
        tourState = stopOmakaseTour(tourState);
      }

      if (moodChanged) {
        applyMoodLighting(next.lightingMood, next.cameraMode === 'room-cutaway');
      }
      if (camChanged && !nextTourActive) {
        orbitAzimuth = 0;
        orbitPolar = 0;
        orbitZoom = 1.0;
        if (runtime.renderTier === 'balanced-swiftshader') {
          const snap = getCameraPresetForState(next.cameraMode, next.activeSeatId);
          camera.position.set(snap.position.x, snap.position.y, snap.position.z);
          currentTarget.set(snap.target.x, snap.target.y, snap.target.z);
          camera.fov = snap.fov;
          camera.updateProjectionMatrix();
          camera.lookAt(currentTarget);
        }
      }
      applyStoolsAndCourse(next);
      // Schedule next paced rAF frame non-blockingly (ZERO synchronous renderer.render() stall on clicks!)
      runtime.requestImmediateFrame();
    },
    triggerEmberBurst(seed: number): void {
      const burst = spawnBinchotanEmberBurst(
        seed,
        64,
        { x: HERO_PLATE_POS.x, y: HERO_PLATE_POS.y + 0.08, z: HERO_PLATE_POS.z }
      );
      activeEmbers = [...activeEmbers.slice(-(MAX_EMBERS - 64)), ...burst];
      runtime.requestImmediateFrame();
    },
    resetOrbit(): void {
      orbitAzimuth = 0;
      orbitPolar = 0;
      orbitZoom = 1.0;
      runtime.requestImmediateFrame();
    },
    dispose(): void {
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerleave', onPointerLeave);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('wheel', onWheel);
      runtime.dispose();
    },
  };
}
