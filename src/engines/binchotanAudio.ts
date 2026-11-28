/**
 * Subtle procedural Web Audio synthesizer for Kishu Binchōtan white-charcoal sear crackle.
 * Zero external media assets, 100% CSP-safe, muted by default unless explicitly triggered.
 */
export function playBinchotanSearCrackle(durationSec = 1.45): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.floor(sampleRate * durationSec);

    // 1. High-frequency fat sizzle bed (bandpass-filtered white noise with smooth fade)
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i += 1) {
      const t = i / frameCount;
      const env = Math.sin(Math.min(1, t * 7) * (Math.PI / 2)) * Math.pow(1 - t, 1.35);
      // Mix fine sizzle with sparse sharp micro-crackles
      const pop = Math.random() > 0.9965 ? (Math.random() * 2 - 1) * 1.9 : 0;
      data[i] = ((Math.random() * 2 - 1) * 0.28 + pop) * env;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(3400, now);
    bandpass.frequency.exponentialRampToValueAtTime(5200, now + durationSec * 0.35);
    bandpass.frequency.exponentialRampToValueAtTime(2400, now + durationSec);
    bandpass.Q.value = 1.4;

    const highshelf = ctx.createBiquadFilter();
    highshelf.type = 'highshelf';
    highshelf.frequency.value = 5000;
    highshelf.gain.value = 3.5;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.14, now + 0.08);
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    noiseSrc.connect(bandpass);
    bandpass.connect(highshelf);
    highshelf.connect(masterGain);
    masterGain.connect(ctx.destination);

    noiseSrc.start(now);
    noiseSrc.stop(now + durationSec + 0.05);

    window.setTimeout(() => {
      void ctx.close().catch(() => {
        // Ignore close errors
      });
    }, Math.ceil((durationSec + 0.2) * 1000));
  } catch {
    // Gracefully ignore audio errors in restricted contexts
  }
}
