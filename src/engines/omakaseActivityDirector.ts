export type OmakaseActivityPhaseId =
  | 'welcome-tea'
  | 'otoro-slice'
  | 'binchotan-aburi'
  | 'sake-toast';

export interface OmakaseActivityPhaseSpec {
  readonly id: OmakaseActivityPhaseId;
  readonly order: number;
  readonly durationSec: number;
  readonly kanji: string;
  readonly labelEn: string;
  readonly labelVi: string;
  readonly shortEn: string;
  readonly shortVi: string;
  readonly chefActionEn: string;
  readonly chefActionVi: string;
  readonly guestActionEn: string;
  readonly guestActionVi: string;
  readonly accentHex: string;
}

export interface OmakaseDirectorState {
  readonly activePhase: OmakaseActivityPhaseId;
  readonly autoCycle: boolean;
  readonly phaseElapsedSec: number;
  readonly cycleCount: number;
}

export interface OmakaseChoreographyWeights {
  readonly activePhase: OmakaseActivityPhaseId;
  readonly normalizedProgress: number; // 0..1 within current phase
  readonly teaSteamLevel: number; // 0..1 tetsubin rising steam intensity
  readonly chefBowIntensity: number; // 0..1 warm welcome bow / respectful nod
  readonly knifeGlideIntensity: number; // 0..1 yanagiba precision slicing stroke
  readonly nigiriPresentProgress: number; // 0..1 plating ruby otoro onto black slate geta
  readonly aburiSearGlow: number; // 0..1 warm amber binchotan sear halo over dish
  readonly guestLeanIn: number; // 0..1 VIP guests leaning forward in appreciation
  readonly guestToastLift: number; // 0..1 VIP guests raising ceramic sake ochoko cups
  readonly guestChopstickPoise: number; // 0..1 delicate chopsticks readiness
  readonly guestTeaCradle: number; // 0..1 settling & cradling warm welcome tea
}

export const OMAKASE_ACTIVITY_PHASES: readonly OmakaseActivityPhaseSpec[] = [
  {
    id: 'welcome-tea',
    order: 1,
    durationSec: 9.0,
    kanji: '茶',
    labelEn: 'Welcome Tea',
    labelVi: 'Chào Trà Sencha',
    shortEn: 'Welcome Tea',
    shortVi: 'Chào Trà Sencha',
    chefActionEn: 'Itamae Kenji bows warmly behind the Kiso Hinoki slab as Uji sencha steams.',
    chefActionVi: 'Bếp trưởng Kenji cúi chào nồng hậu sau quầy Hinoki khi trà Sencha tỏa khói ấm.',
    guestActionEn: 'VIP guests settle onto the walnut stools and greet the counter.',
    guestActionVi: 'Thực khách VIP an tọa tại ghế gỗ óc chó và đáp lễ thân tình.',
    accentHex: '#7AB896',
  },
  {
    id: 'otoro-slice',
    order: 2,
    durationSec: 9.0,
    kanji: '鮨',
    labelEn: 'Otoro Slice',
    labelVi: 'Cắt Lát Otoro',
    shortEn: 'Otoro Slice',
    shortVi: 'Cắt Lát Otoro',
    chefActionEn: 'Itamae Kenji glides his forged Yanagiba blade and plates ruby Otoro nigiri onto slate.',
    chefActionVi: 'Bếp trưởng Kenji đưa lưỡi dao Yanagiba mượt mà đặt nigiri Otoro lên khay đá phiến.',
    guestActionEn: 'Guests lean in admiring the knife craft with lacquered chopsticks poised.',
    guestActionVi: 'Thực khách nghiêng mình thưởng lãm đường dao tinh tế cùng đũa sơn mài.',
    accentHex: '#D14330',
  },
  {
    id: 'binchotan-aburi',
    order: 3,
    durationSec: 9.0,
    kanji: '炙',
    labelEn: 'Binchotan Aburi',
    labelVi: 'Khò Than Binchotan',
    shortEn: 'Binchotan Aburi',
    shortVi: 'Khò Than Binchotan',
    chefActionEn: 'White-hot Kishu binchotan kisses the marbled cut in a warm amber sear halo.',
    chefActionVi: 'Than trắng Kishu binchotan áp nhẹ lớp vân mỡ tỏa vầng sáng hổ phách ấm áp.',
    guestActionEn: 'Guests lean forward savoring the delicate smoky cypress and toro aroma.',
    guestActionVi: 'Thực khách nghiêng người cảm nhận hương khói than trắng quyện mỡ cá ngừ.',
    accentHex: '#E5943C',
  },
  {
    id: 'sake-toast',
    order: 4,
    durationSec: 9.0,
    kanji: '酒',
    labelEn: 'Sake Toast',
    labelVi: 'Nâng Chén Sake',
    shortEn: 'Sake Toast',
    shortVi: 'Nâng Chén Sake',
    chefActionEn: 'Itamae Kenji nods proudly as chilled Junmai Daiginjo crowns the course.',
    chefActionVi: 'Bếp trưởng Kenji gật đầu hãnh diện khi chén Junmai Daiginjo nâng trọn mỹ vị.',
    guestActionEn: 'VIP guests raise ceramic ochoko cups in a warm Ginza counter toast.',
    guestActionVi: 'Thực khách VIP nâng chén gốm ochoko chúc mừng trong không gian Ginza ấm cúng.',
    accentHex: '#D4B483',
  },
] as const;

export function getOmakasePhaseSpec(phaseId: OmakaseActivityPhaseId): OmakaseActivityPhaseSpec {
  return OMAKASE_ACTIVITY_PHASES.find((p) => p.id === phaseId) ?? OMAKASE_ACTIVITY_PHASES[0]!;
}

export function getNextOmakasePhaseId(phaseId: OmakaseActivityPhaseId): OmakaseActivityPhaseId {
  const idx = OMAKASE_ACTIVITY_PHASES.findIndex((p) => p.id === phaseId);
  const nextIdx = idx < 0 ? 0 : (idx + 1) % OMAKASE_ACTIVITY_PHASES.length;
  return OMAKASE_ACTIVITY_PHASES[nextIdx]!.id;
}

export function createInitialOmakaseDirectorState(
  autoCycle = true,
  initialPhase: OmakaseActivityPhaseId = 'welcome-tea'
): OmakaseDirectorState {
  return {
    activePhase: initialPhase,
    autoCycle,
    phaseElapsedSec: 0,
    cycleCount: 0,
  };
}

/**
 * Selects a specific choreography phase cleanly.
 * By default disables autoCycle on manual user selection so the chosen living phase stays focused.
 */
export function selectOmakasePhase(
  state: OmakaseDirectorState,
  phaseId: OmakaseActivityPhaseId,
  disableAutoCycle = true
): OmakaseDirectorState {
  return {
    ...state,
    activePhase: phaseId,
    autoCycle: disableAutoCycle ? false : state.autoCycle,
    phaseElapsedSec: 0,
  };
}

export function toggleOmakaseAutoCycle(state: OmakaseDirectorState): OmakaseDirectorState {
  return {
    ...state,
    autoCycle: !state.autoCycle,
  };
}

/**
 * Advances the living counter director clock with strict delta clamping.
 * Automatically transitions through the 4 Edomae choreography phases when autoCycle is active.
 */
export function advanceOmakaseDirectorState(
  state: OmakaseDirectorState,
  rawDtSec: number,
  maxDtSec = 0.05
): { readonly state: OmakaseDirectorState; readonly phaseChanged: boolean } {
  const dt = Number.isFinite(rawDtSec) && rawDtSec > 0 ? Math.min(maxDtSec, rawDtSec) : 0;
  if (dt === 0) {
    return { state, phaseChanged: false };
  }

  const spec = getOmakasePhaseSpec(state.activePhase);
  const nextElapsed = state.phaseElapsedSec + dt;

  if (!state.autoCycle) {
    return {
      state: {
        ...state,
        phaseElapsedSec: nextElapsed,
      },
      phaseChanged: false,
    };
  }

  if (nextElapsed >= spec.durationSec) {
    const nextPhase = getNextOmakasePhaseId(state.activePhase);
    const wrappedCycle = nextPhase === OMAKASE_ACTIVITY_PHASES[0]!.id ? state.cycleCount + 1 : state.cycleCount;
    return {
      state: {
        ...state,
        activePhase: nextPhase,
        phaseElapsedSec: nextElapsed - spec.durationSec,
        cycleCount: wrappedCycle,
      },
      phaseChanged: true,
    };
  }

  return {
    state: {
      ...state,
      phaseElapsedSec: nextElapsed,
    },
    phaseChanged: false,
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Evaluates smooth normalized animation weights [0..1] for Itamae Kenji, both seated VIP guests,
 * rising tetsubin steam, Yanagiba plating motion, and warm amber Binchotan aburi glow.
 */
export function evaluateOmakaseChoreography(
  activePhase: OmakaseActivityPhaseId,
  phaseElapsedSec: number
): OmakaseChoreographyWeights {
  const spec = getOmakasePhaseSpec(activePhase);
  const safeT = Number.isFinite(phaseElapsedSec) && phaseElapsedSec > 0 ? phaseElapsedSec : 0;
  const normalizedProgress = clamp01((safeT % spec.durationSec) / spec.durationSec);
  const pulse = 0.5 + 0.5 * Math.sin(safeT * 2.2);

  switch (activePhase) {
    case 'welcome-tea':
      return {
        activePhase,
        normalizedProgress,
        teaSteamLevel: 0.92 + 0.08 * pulse,
        chefBowIntensity: 0.72 + 0.24 * Math.sin(safeT * 1.15),
        knifeGlideIntensity: 0.0,
        nigiriPresentProgress: 0.2,
        aburiSearGlow: 0.0,
        guestLeanIn: 0.18 + 0.08 * pulse,
        guestToastLift: 0.0,
        guestChopstickPoise: 0.0,
        guestTeaCradle: 0.88,
      };
    case 'otoro-slice':
      return {
        activePhase,
        normalizedProgress,
        teaSteamLevel: 0.42,
        chefBowIntensity: 0.14,
        knifeGlideIntensity: 1.0,
        nigiriPresentProgress: clamp01(0.32 + 0.68 * Math.min(1, safeT / 2.2)),
        aburiSearGlow: 0.0,
        guestLeanIn: 0.52 + 0.1 * pulse,
        guestToastLift: 0.0,
        guestChopstickPoise: 0.9,
        guestTeaCradle: 0.0,
      };
    case 'binchotan-aburi':
      return {
        activePhase,
        normalizedProgress,
        teaSteamLevel: 0.55,
        chefBowIntensity: 0.18,
        knifeGlideIntensity: 0.0,
        nigiriPresentProgress: 1.0,
        aburiSearGlow: 0.84 + 0.16 * (0.5 + 0.5 * Math.sin(safeT * 4.4)),
        guestLeanIn: 0.92 + 0.08 * pulse,
        guestToastLift: 0.0,
        guestChopstickPoise: 0.32,
        guestTeaCradle: 0.0,
      };
    case 'sake-toast':
      return {
        activePhase,
        normalizedProgress,
        teaSteamLevel: 0.36,
        chefBowIntensity: 0.38 + 0.14 * Math.sin(safeT * 1.8),
        knifeGlideIntensity: 0.0,
        nigiriPresentProgress: 1.0,
        aburiSearGlow: 0.0,
        guestLeanIn: 0.36,
        guestToastLift: 0.92 + 0.08 * Math.sin(safeT * 2.0),
        guestChopstickPoise: 0.0,
        guestTeaCradle: 0.0,
      };
  }
}
