import { describe, expect, it } from 'vitest';
import {
  OMAKASE_ACTIVITY_PHASES,
  advanceOmakaseDirectorState,
  createInitialOmakaseDirectorState,
  evaluateOmakaseChoreography,
  getNextOmakasePhaseId,
  getOmakasePhaseSpec,
  selectOmakasePhase,
  toggleOmakaseAutoCycle,
  type OmakaseActivityPhaseId,
} from '../omakaseActivityDirector';

const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('Omakase Living World Activity Director (Wave 18)', () => {
  it('defines all 4 ordered bilingual counter phases with zero UI emojis', () => {
    expect(OMAKASE_ACTIVITY_PHASES).toHaveLength(4);
    expect(OMAKASE_ACTIVITY_PHASES.map((p) => p.id)).toEqual([
      'welcome-tea',
      'otoro-slice',
      'binchotan-aburi',
      'sake-toast',
    ]);
    expect(OMAKASE_ACTIVITY_PHASES.map((p) => p.labelEn)).toEqual([
      'Welcome Tea',
      'Otoro Slice',
      'Binchotan Aburi',
      'Sake Toast',
    ]);
    expect(OMAKASE_ACTIVITY_PHASES.map((p) => p.labelVi)).toEqual([
      'Chào Trà Sencha',
      'Cắt Lát Otoro',
      'Khò Than Binchotan',
      'Nâng Chén Sake',
    ]);

    for (const phase of OMAKASE_ACTIVITY_PHASES) {
      expect(phase.durationSec).toBeGreaterThan(0);
      expect(EMOJI_PATTERN.test(phase.labelEn)).toBe(false);
      expect(EMOJI_PATTERN.test(phase.labelVi)).toBe(false);
      expect(EMOJI_PATTERN.test(phase.chefActionEn)).toBe(false);
      expect(EMOJI_PATTERN.test(phase.guestActionVi)).toBe(false);
    }
  });

  it('cycles deterministically through all 4 phases and tracks cycleCount on wrap', () => {
    let state = createInitialOmakaseDirectorState(true, 'welcome-tea');
    expect(state.activePhase).toBe('welcome-tea');
    expect(state.autoCycle).toBe(true);
    expect(state.cycleCount).toBe(0);

    const visited: OmakaseActivityPhaseId[] = [state.activePhase];
    // Step with clamped 0.05s increments across a full 4-phase loop (~36s)
    for (let step = 0; step < 730; step += 1) {
      const res = advanceOmakaseDirectorState(state, 0.05);
      state = res.state;
      if (res.phaseChanged) {
        visited.push(state.activePhase);
      }
    }

    expect(visited).toEqual([
      'welcome-tea',
      'otoro-slice',
      'binchotan-aburi',
      'sake-toast',
      'welcome-tea',
    ]);
    expect(state.cycleCount).toBe(1);
    expect(getNextOmakasePhaseId('sake-toast')).toBe('welcome-tea');
    expect(getOmakasePhaseSpec('otoro-slice').order).toBe(2);
  });

  it('locks onto manually clicked phase by disabling autoCycle and resumes cleanly when toggled', () => {
    const initial = createInitialOmakaseDirectorState(true, 'welcome-tea');
    const selected = selectOmakasePhase(initial, 'otoro-slice');
    expect(selected.activePhase).toBe('otoro-slice');
    expect(selected.autoCycle).toBe(false);
    expect(selected.phaseElapsedSec).toBe(0);

    // Even after long elapsed time, manual selection does not auto-jump away
    const stepped = advanceOmakaseDirectorState(selected, 25, 30);
    expect(stepped.phaseChanged).toBe(false);
    expect(stepped.state.activePhase).toBe('otoro-slice');

    // Re-enabling Auto-Cycle lets director advance cleanly
    const resumed = toggleOmakaseAutoCycle(selected);
    expect(resumed.autoCycle).toBe(true);
    const nextStep = advanceOmakaseDirectorState(resumed, 10, 12);
    expect(nextStep.phaseChanged).toBe(true);
    expect(nextStep.state.activePhase).toBe('binchotan-aburi');
  });

  it('clamps oversized frame deltas and safely ignores invalid or non-positive dt', () => {
    const state = createInitialOmakaseDirectorState(true, 'welcome-tea');
    expect(advanceOmakaseDirectorState(state, -1).state).toBe(state);
    expect(advanceOmakaseDirectorState(state, Number.NaN).state).toBe(state);

    const clamped = advanceOmakaseDirectorState(state, 5.0);
    expect(clamped.state.phaseElapsedSec).toBeCloseTo(0.05, 5);
    expect(clamped.phaseChanged).toBe(false);
  });

  it('evaluates distinct choreography weights for Welcome Tea, Otoro Slice, Binchotan Aburi & Sake Toast', () => {
    const tea = evaluateOmakaseChoreography('welcome-tea', 1.2);
    expect(tea.teaSteamLevel).toBeGreaterThan(0.9);
    expect(tea.chefBowIntensity).toBeGreaterThan(0.6);
    expect(tea.guestTeaCradle).toBeGreaterThan(0.8);
    expect(tea.knifeGlideIntensity).toBe(0);
    expect(tea.aburiSearGlow).toBe(0);
    expect(tea.guestToastLift).toBe(0);

    const otoroEarly = evaluateOmakaseChoreography('otoro-slice', 0.2);
    const otoroLate = evaluateOmakaseChoreography('otoro-slice', 2.4);
    expect(otoroEarly.knifeGlideIntensity).toBe(1);
    expect(otoroLate.nigiriPresentProgress).toBeGreaterThan(otoroEarly.nigiriPresentProgress);
    expect(otoroLate.nigiriPresentProgress).toBe(1);
    expect(otoroLate.guestChopstickPoise).toBeGreaterThan(0.8);

    const aburi = evaluateOmakaseChoreography('binchotan-aburi', 1.5);
    expect(aburi.aburiSearGlow).toBeGreaterThan(0.8);
    expect(aburi.guestLeanIn).toBeGreaterThan(0.9);
    expect(aburi.knifeGlideIntensity).toBe(0);

    const toast = evaluateOmakaseChoreography('sake-toast', 1.5);
    expect(toast.guestToastLift).toBeGreaterThan(0.8);
    expect(toast.chefBowIntensity).toBeGreaterThan(0.2);
    expect(toast.aburiSearGlow).toBe(0);
  });
});
