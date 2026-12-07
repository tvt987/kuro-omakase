import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  clampShadowMapSize,
  detectRenderTier,
  resolveShadowMapType,
  shouldLoadLazyBloom,
} from '../../graphics/studioStageRuntime';
import {
  createGinzaOmakaseAudioEngine,
  playBinchotanSearCrackle,
  type AudioContextLike,
} from '../binchotanAudio';
import {
  OMAKASE_TOUR_STOPS,
  advanceOmakaseTourState,
  c2Smoothstep,
  createInitialOmakaseTourState,
  createTourCameraSample,
  getOmakaseTourStop,
  jumpToOmakaseTourStop,
  sampleOmakaseTourCamera,
  startOmakaseTour,
  stopOmakaseTour,
  wrapAngleRad,
} from '../omakaseGuidedTour';

const FORBIDDEN_EMOJI_OR_DINGBAT = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (entry === '__tests__' || entry === 'node_modules') continue;
      out.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

function createMockGl(rendererStr: string, vendorStr = 'MockVendor'): WebGLRenderingContext {
  const ext = {
    UNMASKED_RENDERER_WEBGL: 0x9246,
    UNMASKED_VENDOR_WEBGL: 0x9245,
  };
  return {
    RENDERER: 0x1f01,
    VENDOR: 0x1f00,
    getExtension: (name: string) => (name === 'WEBGL_debug_renderer_info' ? ext : null),
    getParameter: (param: number) => {
      if (param === ext.UNMASKED_RENDERER_WEBGL || param === 0x1f01) return rendererStr;
      if (param === ext.UNMASKED_VENDOR_WEBGL || param === 0x1f00) return vendorStr;
      return 'unknown';
    },
  } as unknown as WebGLRenderingContext;
}

function createMockAudioContext() {
  let state: AudioContextState = 'running';
  const calls = {
    createBuffer: 0,
    createBufferSource: 0,
    createOscillator: 0,
    createBiquadFilter: 0,
    createGain: 0,
    suspend: 0,
    resume: 0,
    close: 0,
    targetGainValues: [] as number[],
  };

  const makeParam = (trackTarget = false) =>
    ({
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
      cancelScheduledValues: vi.fn(),
      setTargetAtTime: vi.fn((val: number) => {
        if (trackTarget) calls.targetGainValues.push(val);
      }),
    }) as unknown as AudioParam;

  const ctx: AudioContextLike = {
    get currentTime() {
      return 1.25;
    },
    sampleRate: 44100,
    get state() {
      return state;
    },
    destination: {} as AudioNode,
    createBuffer: (_ch: number, len: number, _sr: number) => {
      calls.createBuffer += 1;
      const buf = new Float32Array(len);
      return {
        getChannelData: () => buf,
      } as unknown as AudioBuffer;
    },
    createBufferSource: () => {
      calls.createBufferSource += 1;
      return {
        buffer: null,
        loop: false,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      } as unknown as AudioBufferSourceNode;
    },
    createBiquadFilter: () => {
      calls.createBiquadFilter += 1;
      return {
        type: 'lowpass',
        frequency: makeParam(),
        Q: makeParam(),
        gain: makeParam(),
        connect: vi.fn(),
      } as unknown as BiquadFilterNode;
    },
    createGain: () => {
      calls.createGain += 1;
      return {
        gain: makeParam(true),
        connect: vi.fn(),
      } as unknown as GainNode;
    },
    createOscillator: () => {
      calls.createOscillator += 1;
      return {
        type: 'sine',
        frequency: makeParam(),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      } as unknown as OscillatorNode;
    },
    resume: async () => {
      calls.resume += 1;
      state = 'running';
    },
    suspend: async () => {
      calls.suspend += 1;
      state = 'suspended';
    },
    close: async () => {
      calls.close += 1;
      state = 'closed';
    },
  };

  return { ctx, calls };
}

describe('Wave 19F — Zero-Lag Bundle, Preload & WebGL Hardening', () => {
  it('enforces vite.config.ts modulePreload.resolveDependencies exclusions & vite/preload-helper pinning', () => {
    const viteCfg = readFileSync(resolve(process.cwd(), 'vite.config.ts'), 'utf8');
    expect(viteCfg).toContain('resolveDependencies');
    expect(viteCfg).toContain('ProjectDocsDrawer');
    expect(viteCfg).toContain('workbench-deep');
    expect(viteCfg).toContain('postprocessing');
    expect(viteCfg).toContain('three-postprocessing');
    expect(viteCfg).toContain('vite/preload-helper');
    const reactBlock = viteCfg.slice(
      viteCfg.indexOf('vite/preload-helper'),
      viteCfg.indexOf("return 'react'") + 20
    );
    expect(reactBlock).toContain("return 'react'");
  });

  it('removes static postprocessing imports from studioStageRuntime.ts and enforces lazy dynamic import()', () => {
    const runtimeSrc = readFileSync(
      resolve(process.cwd(), 'src/graphics/studioStageRuntime.ts'),
      'utf8'
    );
    expect(runtimeSrc).not.toMatch(/^\s*import\s+.*EffectComposer/m);
    expect(runtimeSrc).not.toMatch(/^\s*import\s+.*UnrealBloomPass/m);
    expect(runtimeSrc).not.toMatch(/^\s*import\s+.*OutputPass/m);
    expect(runtimeSrc).toContain("import('three/examples/jsm/postprocessing/EffectComposer.js')");
    expect(runtimeSrc).toContain("import('three/examples/jsm/postprocessing/UnrealBloomPass.js')");
    expect(runtimeSrc).toContain("import('three/examples/jsm/postprocessing/OutputPass.js')");
  });

  it('clamps shadow maps (<= 512 BasicShadowMap on SwiftShader, <= 1024 on GPU) and bypasses bloom on SwiftShader & integrated GPU', () => {
    const swProfile = detectRenderTier(createMockGl('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))'));
    expect(swProfile.tier).toBe('balanced-swiftshader');
    expect(swProfile.shadowMapSize).toBe(512);
    expect(swProfile.enableBloom).toBe(false);
    expect(shouldLoadLazyBloom(swProfile, true)).toBe(false);
    expect(clampShadowMapSize(2048, swProfile.tier)).toBe(512);
    expect(resolveShadowMapType(swProfile.tier)).toBe(THREE.BasicShadowMap);

    const igpuProfile = detectRenderTier(createMockGl('Intel(R) Iris(R) Xe Graphics', 'Intel'));
    expect(igpuProfile.tier).toBe('high-gpu');
    expect(igpuProfile.shadowMapSize).toBeLessThanOrEqual(1024);
    expect(igpuProfile.enableBloom).toBe(false);
    expect(shouldLoadLazyBloom(igpuProfile, true)).toBe(false);

    const dgpuProfile = detectRenderTier(createMockGl('NVIDIA GeForce RTX 4080', 'NVIDIA'));
    expect(dgpuProfile.tier).toBe('high-gpu');
    expect(dgpuProfile.shadowMapSize).toBeLessThanOrEqual(1024);
    expect(dgpuProfile.enableBloom).toBe(true);
    expect(shouldLoadLazyBloom(dgpuProfile, true)).toBe(true);
    expect(shouldLoadLazyBloom(dgpuProfile, false)).toBe(false);
    expect(clampShadowMapSize(4096, dgpuProfile.tier)).toBe(1024);
    expect(resolveShadowMapType(dgpuProfile.tier)).toBe(THREE.PCFSoftShadowMap);
  });

  it('guarantees zero THREE.PointLight, zero backdrop-filter, and zero UI emojis across production source files', () => {
    const srcDir = resolve(process.cwd(), 'src');
    const files = collectSourceFiles(srcDir);
    expect(files.length).toBeGreaterThan(15);

    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      expect(content, `PointLight constructor found in ${file}`).not.toMatch(/new\s+THREE\.PointLight\b/);
      expect(content, `backdrop-filter found in ${file}`).not.toMatch(/backdrop-filter|backdrop-blur/i);
      expect(FORBIDDEN_EMOJI_OR_DINGBAT.test(content), `Forbidden emoji found in ${file}`).toBe(false);
    }
  });

  it('wraps non-urgent React course/pairing/slider computations in useDeferredValue & startTransition', () => {
    const appSrc = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    const builderSrc = readFileSync(
      resolve(process.cwd(), 'src/components/SeasonalKaisekiBuilder.tsx'),
      'utf8'
    );
    const sommelierSrc = readFileSync(
      resolve(process.cwd(), 'src/components/KikisakeSommelierStudio.tsx'),
      'utf8'
    );

    expect(appSrc).toContain('useDeferredValue(');
    expect(appSrc).toContain('startTransition(');
    expect(builderSrc).toContain('useDeferredValue(');
    expect(builderSrc).toContain('startTransition(');
    expect(sommelierSrc).toContain('useDeferredValue(');
    expect(sommelierSrc).toContain('startTransition(');
  });
});

describe('Wave 19F — 4-Stop Guided Cinematic Camera Tour (omakaseGuidedTour.ts)', () => {
  it('defines 4 bilingual Ginza viewpoints with valid framing & zero UI emojis', () => {
    expect(OMAKASE_TOUR_STOPS).toHaveLength(4);
    expect(OMAKASE_TOUR_STOPS.map((s) => s.id)).toEqual([
      'itamae-counter',
      'otoro-ceramic',
      'sake-hearth',
      'sanctuary-overview',
    ]);
    for (const stop of OMAKASE_TOUR_STOPS) {
      expect(stop.fov).toBeGreaterThanOrEqual(30);
      expect(stop.fov).toBeLessThanOrEqual(52);
      expect(stop.transitionSec).toBeGreaterThan(0);
      expect(stop.dwellSec).toBeGreaterThan(0);
      expect(FORBIDDEN_EMOJI_OR_DINGBAT.test(stop.labelEn)).toBe(false);
      expect(FORBIDDEN_EMOJI_OR_DINGBAT.test(stop.labelVi)).toBe(false);
    }
  });

  it('satisfies exact C2 smoothstep boundary conditions (zero velocity & zero acceleration at t=0,1)', () => {
    expect(c2Smoothstep(-0.5)).toBe(0);
    expect(c2Smoothstep(0)).toBe(0);
    expect(c2Smoothstep(0.5)).toBeCloseTo(0.5, 6);
    expect(c2Smoothstep(1)).toBe(1);
    expect(c2Smoothstep(1.5)).toBe(1);

    const eps = 1e-3;
    const d1Start = (c2Smoothstep(eps) - c2Smoothstep(0)) / eps;
    const d1End = (c2Smoothstep(1) - c2Smoothstep(1 - eps)) / eps;
    expect(Math.abs(d1Start)).toBeLessThan(1e-4);
    expect(Math.abs(d1End)).toBeLessThan(1e-4);

    const d2Start = (c2Smoothstep(2 * eps) - 2 * c2Smoothstep(eps) + c2Smoothstep(0)) / (eps * eps);
    const d2End = (c2Smoothstep(1) - 2 * c2Smoothstep(1 - eps) + c2Smoothstep(1 - 2 * eps)) / (eps * eps);
    expect(Math.abs(d2Start)).toBeLessThan(0.1);
    expect(Math.abs(d2End)).toBeLessThan(0.1);

    expect(wrapAngleRad(Math.PI * 1.9)).toBeCloseTo(-Math.PI * 0.1, 5);
    expect(wrapAngleRad(-Math.PI * 1.8)).toBeCloseTo(Math.PI * 0.2, 5);
  });

  it('glides smoothly across all 4 stops, supports direct stop jump, and cancels cleanly on manual drag/wheel', () => {
    const startPose = {
      position: { x: -1.75, y: 2.38, z: 4.55 },
      target: { x: 0.25, y: 1.05, z: -0.55 },
      fov: 45,
    };
    const idle = createInitialOmakaseTourState();
    expect(idle.active).toBe(false);
    expect(advanceOmakaseTourState(idle, 0.05).stopChanged).toBe(false);

    let state = startOmakaseTour(startPose, 0, 1.0);
    const out = createTourCameraSample();
    sampleOmakaseTourCamera(state, out);
    expect(out.posX).toBeCloseTo(startPose.position.x, 3);
    expect(out.targetZ).toBeCloseTo(startPose.target.z, 3);

    const visitedStops = new Set<number>([state.stopIndex]);
    for (let i = 0; i < 800; i += 1) {
      const step = advanceOmakaseTourState(state, 0.05, 0.05);
      state = step.state;
      if (step.stopChanged) {
        visitedStops.add(state.stopIndex);
      }
      sampleOmakaseTourCamera(state, out);
      expect(Number.isFinite(out.posX)).toBe(true);
      expect(Number.isFinite(out.posY)).toBe(true);
      expect(Number.isFinite(out.posZ)).toBe(true);
      expect(out.posY).toBeGreaterThanOrEqual(0.52);
    }

    expect(Array.from(visitedStops).sort()).toEqual([0, 1, 2, 3]);
    expect(state.completedCycles).toBeGreaterThanOrEqual(1);

    const jumped = jumpToOmakaseTourStop(state, 2, startPose, 0.8);
    expect(jumped.active).toBe(true);
    expect(jumped.stopIndex).toBe(2);
    expect(getOmakaseTourStop(jumped.stopIndex).id).toBe('sake-hearth');

    const cancelled = stopOmakaseTour(jumped);
    expect(cancelled.active).toBe(false);
    expect(advanceOmakaseTourState(cancelled, 0.05).state).toBe(cancelled);
  });
});

describe('Wave 19F — Opt-In Procedural Web Audio Ginza Foley (binchotanAudio.ts)', () => {
  it('starts strictly muted with ZERO AudioContext allocations until user opts in', () => {
    let factoryCount = 0;
    const mock = createMockAudioContext();
    const engine = createGinzaOmakaseAudioEngine({
      audioContextFactory: () => {
        factoryCount += 1;
        return mock.ctx;
      },
      shishiIntervalMs: 0,
      attachLifecycleListeners: false,
    });

    expect(engine.getSnapshot().enabled).toBe(false);
    expect(engine.getSnapshot().contextCreated).toBe(false);

    engine.playBinchotanSear(1.2);
    engine.playYanagibaSlice();
    engine.playSakePourShimmer();
    engine.playShishiOdoshiDrop();
    engine.playPentatonicChime(3);
    engine.playPhaseTransition('binchotan-aburi');
    engine.playCourseChange(11);
    expect(factoryCount).toBe(0);
    expect(engine.getSnapshot().contextCreated).toBe(false);

    expect(() => playBinchotanSearCrackle(1.0)).not.toThrow();

    expect(engine.setEnabled(true)).toBe(true);
    expect(factoryCount).toBe(1);
    expect(engine.getSnapshot().contextCreated).toBe(true);

    engine.playPhaseTransition('welcome-tea');
    engine.playPhaseTransition('otoro-slice');
    engine.playPhaseTransition('binchotan-aburi');
    engine.playPhaseTransition('sake-toast');
    engine.playCourseChange(14);
    expect(mock.calls.createOscillator).toBeGreaterThan(6);
    expect(mock.calls.createBufferSource).toBeGreaterThan(3);

    engine.setExternalPaused(true);
    expect(engine.isActive()).toBe(false);
    expect(mock.calls.suspend).toBeGreaterThanOrEqual(1);
    const oscBeforePaused = mock.calls.createOscillator;
    engine.playPentatonicChime(1);
    expect(mock.calls.createOscillator).toBe(oscBeforePaused);

    engine.setExternalPaused(false);
    expect(engine.isActive()).toBe(true);
    expect(mock.calls.resume).toBeGreaterThanOrEqual(1);

    engine.dispose();
    expect(engine.getSnapshot().disposed).toBe(true);
    expect(mock.calls.close).toBe(1);
  });

  it('falls back safely as a silent no-op when AudioContext is unavailable', () => {
    const engine = createGinzaOmakaseAudioEngine({
      audioContextFactory: () => null,
      shishiIntervalMs: 0,
      attachLifecycleListeners: false,
    });

    expect(engine.setEnabled(true)).toBe(false);
    expect(engine.getSnapshot().enabled).toBe(false);
    expect(() => {
      engine.playBinchotanSear();
      engine.playYanagibaSlice();
      engine.playSakePourShimmer();
      engine.playPentatonicChime(0);
      engine.setExternalPaused(true);
      engine.dispose();
    }).not.toThrow();
  });
});
