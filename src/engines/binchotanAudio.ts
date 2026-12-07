import type { OmakaseActivityPhaseId } from './omakaseActivityDirector';

/**
 * Procedural Web Audio Ginza Hinoki Omakase Foley Engine (Wave 19F).
 * - Strictly opt-in: muted by default, allocates ZERO AudioContext until user explicitly enables sound.
 * - 100% Web Audio API synthesis (0 external audio files, $0, CSP-safe).
 * - Domain-authentic Ginza counter soundscape:
 *   1. Warm Kishu Binchotan charcoal ambient crackle bed
 *   2. Bamboo shishi-odoshi hollow wood clack & water-drop resonance
 *   3. Delicate Yanagiba knife-slice whoosh & metallic sheen
 *   4. Ceramic tokkuri-to-ochoko sake pour shimmer
 *   5. Warm Japanese pentatonic koto / Buddhist rin-bell chime on course & phase transitions
 * - Auto-silences immediately on `tvt:pause-bg-webgl`, `document.hidden`, Docs drawer open, or `dispose()`.
 */

export interface AudioContextLike {
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly state: AudioContextState;
  readonly destination: AudioNode;
  createBuffer(numberOfChannels: number, length: number, sampleRate: number): AudioBuffer;
  createBufferSource(): AudioBufferSourceNode;
  createBiquadFilter(): BiquadFilterNode;
  createGain(): GainNode;
  createOscillator(): OscillatorNode;
  resume(): Promise<void>;
  suspend(): Promise<void>;
  close(): Promise<void>;
}

export interface GinzaAudioEngineOptions {
  readonly audioContextFactory?: () => AudioContextLike | null;
  readonly shishiIntervalMs?: number;
  readonly attachLifecycleListeners?: boolean;
}

export interface GinzaAudioSnapshot {
  readonly enabled: boolean;
  readonly paused: boolean;
  readonly disposed: boolean;
  readonly contextCreated: boolean;
  readonly supported: boolean;
}

// D-Yo / Hirajoshi warm Japanese pentatonic scale (Hz) for koto / rin-bell chimes
const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25] as const;

function defaultAudioContextFactory(): AudioContextLike | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function isWebAudioSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  );
}

export class GinzaOmakaseAudioEngine {
  private readonly factory: () => AudioContextLike | null;
  private readonly shishiIntervalMs: number;
  private readonly attachListeners: boolean;

  private ctx: AudioContextLike | null = null;
  private masterGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private shishiTimerId: ReturnType<typeof setInterval> | null = null;

  private enabled = false;
  private externalPaused = false;
  private docHidden = false;
  private disposed = false;
  private shishiTick = 0;

  public constructor(options: GinzaAudioEngineOptions = {}) {
    this.factory = options.audioContextFactory ?? defaultAudioContextFactory;
    this.shishiIntervalMs = options.shishiIntervalMs ?? 5400;
    this.attachListeners = options.attachLifecycleListeners ?? true;

    if (this.attachListeners) {
      this.bindLifecycleListeners();
    }
  }

  public getSnapshot(): GinzaAudioSnapshot {
    return {
      enabled: this.enabled,
      paused: this.externalPaused || this.docHidden,
      disposed: this.disposed,
      contextCreated: this.ctx !== null,
      supported: this.factory !== defaultAudioContextFactory || isWebAudioSupported(),
    };
  }

  public isActive(): boolean {
    return !this.disposed && this.enabled && !this.externalPaused && !this.docHidden;
  }

  /**
   * Explicitly turns procedural Ginza foley ON or OFF.
   * Zero AudioContext is ever created while `enabled` remains `false`.
   */
  public setEnabled(nextEnabled: boolean): boolean {
    if (this.disposed) return false;
    if (nextEnabled === this.enabled) return this.enabled;

    this.enabled = nextEnabled;
    if (!nextEnabled) {
      this.silenceImmediate();
      return false;
    }

    const ready = this.ensureAudioGraph();
    if (!ready) {
      this.enabled = false;
      return false;
    }

    if (this.isActive()) {
      this.resumeGraph();
      this.playPentatonicChime(2);
    } else {
      this.silenceImmediate();
    }
    return this.enabled;
  }

  public toggle(): boolean {
    return this.setEnabled(!this.enabled);
  }

  /**
   * Auto-silences immediately when Docs drawer, comparator, print dossier, or bg-webgl pause triggers.
   */
  public setExternalPaused(paused: boolean): void {
    if (this.disposed || this.externalPaused === paused) return;
    this.externalPaused = paused;
    if (paused) {
      this.silenceImmediate();
    } else if (this.isActive()) {
      this.resumeGraph();
    }
  }

  /** Subtle Kishu Binchotan charcoal sear sizzle & ember pops (opt-in gated). */
  public playBinchotanSear(durationSec = 1.35): void {
    if (!this.isActive() || !this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const clampedDur = Math.max(0.2, Math.min(2.4, durationSec));
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.max(1, Math.floor(sampleRate * clampedDur));

      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      let seed = 48271;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < frameCount; i += 1) {
        const t = i / frameCount;
        const env = Math.sin(Math.min(1, t * 7.5) * (Math.PI / 2)) * Math.pow(1 - t, 1.35);
        const pop = rand() > 0.9962 ? (rand() * 2 - 1) * 1.85 : 0;
        data[i] = ((rand() * 2 - 1) * 0.25 + pop) * env;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(3200, now);
      bandpass.frequency.exponentialRampToValueAtTime(5100, now + clampedDur * 0.35);
      bandpass.frequency.exponentialRampToValueAtTime(2200, now + clampedDur);
      bandpass.Q.value = 1.45;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + clampedDur);

      src.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this.masterGain);

      src.start(now);
      src.stop(now + clampedDur + 0.04);
    } catch {
      // Safe fallback on restricted audio contexts
    }
  }

  /** Delicate Yanagiba forged-steel blade slice whoosh & subtle harmonic sheen. */
  public playYanagibaSlice(): void {
    if (!this.isActive() || !this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const dur = 0.36;
      const frameCount = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      let seed = 9187;
      const rand = () => {
        seed = (seed * 48271) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < frameCount; i += 1) {
        const t = i / frameCount;
        const env = Math.sin(t * Math.PI) * Math.pow(1 - t, 0.55);
        data[i] = (rand() * 2 - 1) * 0.42 * env;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const sweep = ctx.createBiquadFilter();
      sweep.type = 'bandpass';
      sweep.frequency.setValueAtTime(1900, now);
      sweep.frequency.exponentialRampToValueAtTime(4900, now + dur * 0.48);
      sweep.frequency.exponentialRampToValueAtTime(1450, now + dur);
      sweep.Q.value = 2.8;

      const whooshGain = ctx.createGain();
      whooshGain.gain.setValueAtTime(0.0001, now);
      whooshGain.gain.linearRampToValueAtTime(0.11, now + 0.07);
      whooshGain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      noise.connect(sweep);
      sweep.connect(whooshGain);
      whooshGain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + dur + 0.03);

      // Whisper-soft high-carbon steel shimmer overtone
      const steelOsc = ctx.createOscillator();
      steelOsc.type = 'sine';
      steelOsc.frequency.setValueAtTime(3860, now + 0.03);
      steelOsc.frequency.exponentialRampToValueAtTime(3120, now + 0.24);

      const steelGain = ctx.createGain();
      steelGain.gain.setValueAtTime(0.0001, now + 0.03);
      steelGain.gain.linearRampToValueAtTime(0.016, now + 0.06);
      steelGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.26);

      steelOsc.connect(steelGain);
      steelGain.connect(this.masterGain);
      steelOsc.start(now + 0.03);
      steelOsc.stop(now + 0.28);
    } catch {
      // Ignore audio failures
    }
  }

  /** Ceramic tokkuri-to-ochoko sake pour shimmer (resonant rising droplets + soft liquid stream). */
  public playSakePourShimmer(): void {
    if (!this.isActive() || !this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;

      // 4 staggered ceramic resonance droplets rising gently as the ochoko cup fills
      const dropFreqs = [620, 740, 890, 1080] as const;
      dropFreqs.forEach((baseHz, idx) => {
        const start = now + idx * 0.11;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseHz, start);
        osc.frequency.exponentialRampToValueAtTime(baseHz * 1.38, start + 0.095);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.032, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0005, start + 0.14);

        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(start);
        osc.stop(start + 0.16);
      });

      // Soft filtered liquid trickle bed (0.52s)
      const dur = 0.52;
      const frameCount = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let seed = 2311;
      for (let i = 0; i < frameCount; i += 1) {
        seed = (seed * 16807) % 2147483647;
        const r = (seed - 1) / 2147483646;
        const t = i / frameCount;
        const env = Math.sin(t * Math.PI);
        data[i] = (r * 2 - 1) * 0.22 * env;
      }

      const trickle = ctx.createBufferSource();
      trickle.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(2550, now + dur);
      filter.Q.value = 3.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0006, now + dur);

      trickle.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      trickle.start(now);
      trickle.stop(now + dur + 0.03);
    } catch {
      // Ignore audio failures
    }
  }

  /** Bamboo shishi-odoshi hollow wood knock & single serene water-drop resonance. */
  public playShishiOdoshiDrop(): void {
    if (!this.isActive() || !this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;

      // Hollow bamboo knock (short resonant dual-mode tone)
      const woodOsc = ctx.createOscillator();
      woodOsc.type = 'triangle';
      woodOsc.frequency.setValueAtTime(520, now);
      woodOsc.frequency.exponentialRampToValueAtTime(340, now + 0.065);

      const woodFilter = ctx.createBiquadFilter();
      woodFilter.type = 'bandpass';
      woodFilter.frequency.setValueAtTime(640, now);
      woodFilter.Q.value = 4.2;

      const woodGain = ctx.createGain();
      woodGain.gain.setValueAtTime(0.0001, now);
      woodGain.gain.linearRampToValueAtTime(0.036, now + 0.006);
      woodGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.09);

      woodOsc.connect(woodFilter);
      woodFilter.connect(woodGain);
      woodGain.connect(this.masterGain);
      woodOsc.start(now);
      woodOsc.stop(now + 0.11);

      // Delayed tranquil water-drop plink
      const dropStart = now + 0.16;
      const dropOsc = ctx.createOscillator();
      dropOsc.type = 'sine';
      dropOsc.frequency.setValueAtTime(760, dropStart);
      dropOsc.frequency.exponentialRampToValueAtTime(1240, dropStart + 0.085);

      const dropGain = ctx.createGain();
      dropGain.gain.setValueAtTime(0.0001, dropStart);
      dropGain.gain.linearRampToValueAtTime(0.026, dropStart + 0.01);
      dropGain.gain.exponentialRampToValueAtTime(0.0004, dropStart + 0.14);

      dropOsc.connect(dropGain);
      dropGain.connect(this.masterGain);
      dropOsc.start(dropStart);
      dropOsc.stop(dropStart + 0.16);
    } catch {
      // Ignore audio failures
    }
  }

  /** Warm Japanese pentatonic koto pluck & Buddhist rin-bell overtone chime. */
  public playPentatonicChime(stepIndex = 0): void {
    if (!this.isActive() || !this.ctx || !this.masterGain) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const len = PENTATONIC_HZ.length;
      const idx = ((Math.trunc(stepIndex) % len) + len) % len;
      const fundamental = PENTATONIC_HZ[idx]!;

      // Koto warm plucked fundamental
      const kotoOsc = ctx.createOscillator();
      kotoOsc.type = 'triangle';
      kotoOsc.frequency.setValueAtTime(fundamental, now);

      const kotoFilter = ctx.createBiquadFilter();
      kotoFilter.type = 'lowpass';
      kotoFilter.frequency.setValueAtTime(fundamental * 4.5, now);
      kotoFilter.frequency.exponentialRampToValueAtTime(fundamental * 1.4, now + 0.72);

      const kotoGain = ctx.createGain();
      kotoGain.gain.setValueAtTime(0.0001, now);
      kotoGain.gain.linearRampToValueAtTime(0.068, now + 0.012);
      kotoGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.95);

      kotoOsc.connect(kotoFilter);
      kotoFilter.connect(kotoGain);
      kotoGain.connect(this.masterGain);
      kotoOsc.start(now);
      kotoOsc.stop(now + 1.0);

      // Delicate rin-bell bronze harmonic shimmer (2.756x partial)
      const bellOsc = ctx.createOscillator();
      bellOsc.type = 'sine';
      bellOsc.frequency.setValueAtTime(fundamental * 2.756, now);

      const bellGain = ctx.createGain();
      bellGain.gain.setValueAtTime(0.0001, now);
      bellGain.gain.linearRampToValueAtTime(0.018, now + 0.018);
      bellGain.gain.exponentialRampToValueAtTime(0.0004, now + 1.15);

      bellOsc.connect(bellGain);
      bellGain.connect(this.masterGain);
      bellOsc.start(now);
      bellOsc.stop(now + 1.2);
    } catch {
      // Ignore audio failures
    }
  }

  /** Plays synchronized Ginza counter foley + warm pentatonic chime for each choreography phase. */
  public playPhaseTransition(phase: OmakaseActivityPhaseId): void {
    if (!this.isActive()) return;
    switch (phase) {
      case 'welcome-tea':
        this.playPentatonicChime(0);
        this.playShishiOdoshiDrop();
        break;
      case 'otoro-slice':
        this.playPentatonicChime(2);
        this.playYanagibaSlice();
        break;
      case 'binchotan-aburi':
        this.playPentatonicChime(3);
        this.playBinchotanSear(1.1);
        break;
      case 'sake-toast':
        this.playPentatonicChime(5);
        this.playSakePourShimmer();
        break;
    }
  }

  public playCourseChange(courseOrder: number): void {
    if (!this.isActive()) return;
    this.playPentatonicChime(courseOrder);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.enabled = false;
    this.stopShishiTimer();
    this.unbindLifecycleListeners();

    try {
      this.ambientSource?.stop();
    } catch {
      // Ignore already-stopped source
    }
    this.ambientSource = null;
    this.masterGain = null;

    if (this.ctx) {
      const closing = this.ctx;
      this.ctx = null;
      void closing.close().catch(() => {
        // Ignore close failures
      });
    }
  }

  private ensureAudioGraph(): boolean {
    if (this.ctx && this.masterGain) return true;
    const created = this.factory();
    if (!created) return false;

    try {
      const master = created.createGain();
      master.gain.setValueAtTime(0.0001, created.currentTime);
      master.connect(created.destination);

      this.ctx = created;
      this.masterGain = master;
      this.startAmbientBinchotanBed(created, master);
      return true;
    } catch {
      return false;
    }
  }

  private startAmbientBinchotanBed(ctx: AudioContextLike, master: GainNode): void {
    if (this.ambientSource) return;
    const durSec = 2.5;
    const frameCount = Math.max(1, Math.floor(ctx.sampleRate * durSec));
    const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let seed = 7331;
    let brown = 0;
    for (let i = 0; i < frameCount; i += 1) {
      seed = (seed * 16807) % 2147483647;
      const white = ((seed - 1) / 2147483646) * 2 - 1;
      brown = (brown + 0.04 * white) / 1.04;
      const emberCrackle = Math.abs(white) > 0.994 ? white * 0.55 : 0;
      data[i] = brown * 0.45 + emberCrackle;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.setValueAtTime(1650, ctx.currentTime);
    warmFilter.Q.value = 0.7;

    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.045, ctx.currentTime);

    src.connect(warmFilter);
    warmFilter.connect(bedGain);
    bedGain.connect(master);
    src.start(ctx.currentTime);

    this.ambientSource = src;
  }

  private resumeGraph(): void {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {
          // Ignore autoplay resume rejection
        });
      }
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.85, now, 0.05);
      this.startShishiTimer();
    } catch {
      // Ignore resume errors
    }
  }

  private silenceImmediate(): void {
    this.stopShishiTimer();
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.02);
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {
          // Ignore suspend failures
        });
      }
    } catch {
      // Ignore silence errors
    }
  }

  private startShishiTimer(): void {
    if (this.shishiTimerId !== null || this.shishiIntervalMs <= 0) return;
    this.shishiTimerId = setInterval(() => {
      if (!this.isActive()) return;
      this.shishiTick += 1;
      this.playShishiOdoshiDrop();
      if (this.shishiTick % 2 === 0) {
        this.playBinchotanSear(0.42);
      }
    }, this.shishiIntervalMs);
  }

  private stopShishiTimer(): void {
    if (this.shishiTimerId !== null) {
      clearInterval(this.shishiTimerId);
      this.shishiTimerId = null;
    }
  }

  private readonly handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    this.docHidden = document.hidden;
    if (this.docHidden) {
      this.silenceImmediate();
    } else if (this.isActive()) {
      this.resumeGraph();
    }
  };

  private readonly handlePauseBgWebgl = (ev: Event): void => {
    const detail = (ev as CustomEvent<boolean | { paused?: boolean }>).detail;
    const paused =
      typeof detail === 'boolean'
        ? detail
        : typeof detail === 'object' && detail !== null && typeof detail.paused === 'boolean'
          ? detail.paused
          : Boolean(detail);
    this.setExternalPaused(paused);
  };

  private bindLifecycleListeners(): void {
    if (typeof document !== 'undefined') {
      this.docHidden = document.hidden;
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('tvt:pause-bg-webgl', this.handlePauseBgWebgl as EventListener);
    }
  }

  private unbindLifecycleListeners(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('tvt:pause-bg-webgl', this.handlePauseBgWebgl as EventListener);
    }
  }
}

export function createGinzaOmakaseAudioEngine(
  options?: GinzaAudioEngineOptions
): GinzaOmakaseAudioEngine {
  return new GinzaOmakaseAudioEngine(options);
}

/**
 * Opt-in guarded one-shot Binchotan sear crackle helper.
 * Strictly no-ops unless `enabled` is explicitly `true` (never creates AudioContext when muted).
 */
export function playBinchotanSearCrackle(durationSec = 1.45, enabled = false): void {
  if (!enabled) return;
  const engine = createGinzaOmakaseAudioEngine({
    attachLifecycleListeners: false,
    shishiIntervalMs: 0,
  });
  if (engine.setEnabled(true)) {
    engine.playBinchotanSear(durationSec);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => engine.dispose(), Math.ceil((durationSec + 0.25) * 1000));
    } else {
      engine.dispose();
    }
  }
}
