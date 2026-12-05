import type { CourseId, DietaryTag, PairingId } from './menu';
import {
  PAIRING_FLIGHT_TIERS,
  SEASONAL_18_COURSES,
  evaluatePairingAndAllergens,
  type PairingFlightTierId,
} from './pairingAllergenEngine';
import {
  calculateReservationPricing,
  convertVndToCurrency,
  formatMoney,
  type CurrencyCode,
} from './pricing';
import {
  SOMMELIER_CATALOG,
  evaluateChemicalPairing,
  type BeveragePairingMode,
  type CourseChemicalProfile,
  type SommelierPairingMatch,
} from './provenanceSommelierEngine';
import {
  HINOKI_14_SEATS,
  type EdomaeCourseId,
  type HinokiSeatId,
  type Vec3,
} from './hinoki3dEngine';

export type GinzaCameraMode =
  | 'master-wide'
  | 'macro-plate'
  | 'seat-pov'
  | 'sake-cellar'
  | 'candlelight'
  | 'room-cutaway';

export type GinzaLightingMood = 'ginza-service' | 'candlelight' | 'washi-daylight';

export type SeasonalMenuId =
  | 'autumn-matsutake'
  | 'winter-hon-maguro'
  | 'spring-sakura-dai'
  | 'executive-bespoke';

export type CourseSupplementId =
  | 'bafun_uni_box'
  | 'oma_kama_toro'
  | 'perigord_truffle'
  | 'miyazaki_a5_cut';

export type PlatingVisualStyle =
  | 'otoro_nigiri'
  | 'bafun_uni_gunkan'
  | 'nodoguro_aburi'
  | 'wagyu_truffle'
  | 'matsutake_dobin'
  | 'kohada_kaiseki';

export interface GinzaCameraPreset {
  readonly id: GinzaCameraMode;
  readonly labelEn: string;
  readonly labelVi: string;
  readonly shortEn: string;
  readonly shortVi: string;
  readonly position: Vec3;
  readonly target: Vec3;
  readonly fov: number;
}

export interface SeatAcousticProfile {
  readonly seatId: HinokiSeatId;
  readonly counterIndex: number; // 1..10 main counter, 11..14 private return/tatami
  readonly isMainCounter: boolean;
  readonly chefDistanceM: number; // exact distance in meters to Head Itamae cutting board
  readonly ambientDb: number; // intimate Ginza ambient acoustic level (34..42 dB)
  readonly intimacyRating: number; // 0..100
  readonly conversationPrivacy: number; // 0..100
  readonly bladeSightlinePct: number;
  readonly acousticZoneEn: string;
  readonly acousticZoneVi: string;
  readonly povCameraPos: Vec3;
  readonly povLookTarget: Vec3;
}

export interface SeasonalMenuSpec {
  readonly id: SeasonalMenuId;
  readonly kanji: string;
  readonly checkoutCourseId: CourseId;
  readonly nameEn: string;
  readonly nameVi: string;
  readonly seasonEn: string;
  readonly seasonVi: string;
  readonly taglineEn: string;
  readonly taglineVi: string;
  readonly courseCount: number;
  readonly pricePerGuestVnd: number;
  readonly signatureHighlightEn: string;
  readonly signatureHighlightVi: string;
  readonly courseOrders: readonly number[];
  readonly flavorBias: {
    readonly umami: number;
    readonly fat: number;
    readonly acid: number;
    readonly aroma: number;
  };
}

export interface CourseSupplementSpec {
  readonly id: CourseSupplementId;
  readonly nameEn: string;
  readonly nameVi: string;
  readonly nameJp: string;
  readonly origin: string;
  readonly pricePerGuestVnd: number;
  readonly pairingNoteEn: string;
  readonly pairingNoteVi: string;
}

export interface Course4AxisTelemetry {
  readonly order: number;
  readonly courseId: string;
  readonly shortLabel: string;
  readonly category: string;
  readonly nameJp: string;
  readonly nameEn: string;
  readonly nameVi: string;
  readonly provenance: string;
  readonly umami: number; // 0..100
  readonly fat: number; // 0..100
  readonly acid: number; // 0..100
  readonly aroma: number; // 0..100
  readonly platingStyle: PlatingVisualStyle;
  readonly linked3dCourseId: EdomaeCourseId;
  readonly optimalAgingDay: number;
  readonly chemicalProfile: CourseChemicalProfile;
  readonly steamIntensity: number; // 0..1 (for VolumetricFieldGLSL dashi/charcoal steam)
  readonly searAffinity: number; // 0..1
}

export interface CourseSommelierRadarResult {
  readonly course: Course4AxisTelemetry;
  readonly beverageMode: BeveragePairingMode;
  readonly topMatch: SommelierPairingMatch;
  readonly runnerUps: readonly SommelierPairingMatch[];
  readonly radarAxes: {
    readonly courseVector: readonly [number, number, number, number]; // Umami, Fat, Acid/Brine, Aroma/Smoke
    readonly bottleVector: readonly [number, number, number, number];
    readonly seimaibuaiScore: number; // 0..100 normalized polishing refinement
    readonly smvDrynessScore: number; // 0..100 normalized dryness
    readonly servingTempC: number;
    readonly tempGradeRomaji: string;
    readonly tempGradeKanji: string;
  };
}

export interface MenuComparisonRow {
  readonly menu: SeasonalMenuSpec;
  readonly perGuestVnd: number;
  readonly partyTotalWithTaxVnd: number;
  readonly avgUmami: number;
  readonly avgFat: number;
  readonly avgAcid: number;
  readonly avgAroma: number;
  readonly substitutedCount: number;
  readonly harmonicFidelity: number;
}

export interface PairingComparisonRow {
  readonly tierId: PairingFlightTierId;
  readonly kanji: string;
  readonly nameEn: string;
  readonly nameVi: string;
  readonly checkoutPairingId: PairingId;
  readonly poursCount: number;
  readonly perGuestVnd: number;
  readonly partyTotalVnd: number;
  readonly containsAlcohol: boolean;
  readonly avgAbv: number;
  readonly caffeineMg: number;
  readonly tempSpanC: string;
  readonly alcoholSafeForGuest: boolean;
}

export const GINZA_CAMERA_PRESETS: readonly GinzaCameraPreset[] = [
  {
    id: 'master-wide',
    labelEn: 'Master Counter Wide',
    labelVi: 'Toàn Cảnh Quầy Hinoki',
    shortEn: 'Master Wide',
    shortVi: 'Toàn Cảnh',
    position: { x: -1.75, y: 2.38, z: 4.55 },
    target: { x: 0.25, y: 1.05, z: -0.55 },
    fov: 45,
  },
  {
    id: 'macro-plate',
    labelEn: "Macro Chef's Plate",
    labelVi: 'Cận Cảnh Đĩa Gốm Bizen',
    shortEn: 'Macro Plate',
    shortVi: 'Cận Cảnh Đĩa',
    position: { x: 0.94, y: 1.24, z: 0.78 },
    target: { x: 0.35, y: 0.96, z: 0.16 },
    fov: 32,
  },
  {
    id: 'seat-pov',
    labelEn: 'Counter Seat POV',
    labelVi: 'Góc Nhìn Từ Ghế Chọn',
    shortEn: 'Seat POV',
    shortVi: 'Góc Ghế Ngồi',
    position: { x: 0.0, y: 1.38, z: 1.32 },
    target: { x: 0.05, y: 0.98, z: -0.75 },
    fov: 46,
  },
  {
    id: 'sake-cellar',
    labelEn: 'Sake Cellar Alcove',
    labelVi: 'Hầm Sake & Tokonoma',
    shortEn: 'Sake Cellar',
    shortVi: 'Hầm Sake',
    position: { x: 1.15, y: 1.72, z: 2.75 },
    target: { x: 3.15, y: 1.38, z: -1.65 },
    fov: 42,
  },
  {
    id: 'candlelight',
    labelEn: 'Late Candlelight 20:45',
    labelVi: 'Ánh Nến Ca Đêm 20:45',
    shortEn: 'Candlelight',
    shortVi: 'Đêm Ánh Nến',
    position: { x: -2.25, y: 1.62, z: 3.45 },
    target: { x: 0.45, y: 0.98, z: -0.25 },
    fov: 40,
  },
  {
    id: 'room-cutaway',
    labelEn: 'Architectural Room Cutaway',
    labelVi: 'Mặt Cắt Kiến Trúc Phòng',
    shortEn: 'Room Cutaway',
    shortVi: 'Mặt Cắt 3D',
    position: { x: -4.2, y: 4.85, z: 5.45 },
    target: { x: 0.35, y: 0.85, z: -0.35 },
    fov: 42,
  },
] as const;

export const MAIN_COUNTER_SEAT_IDS: readonly HinokiSeatId[] = [
  'S01',
  'S02',
  'S03',
  'S04',
  'S05',
  'S06',
  'S07',
  'S08',
  'S09',
  'S10',
] as const;

// Head Itamae cutting board reference point in world meters
const ITAMAE_BOARD_POS: Vec3 = { x: 0.12, y: 0.94, z: -0.35 };

export const SEAT_ACOUSTIC_PROFILES: readonly SeatAcousticProfile[] = HINOKI_14_SEATS.map((seat) => {
  const dx = seat.position.x - ITAMAE_BOARD_POS.x;
  const dz = seat.position.z - ITAMAE_BOARD_POS.z;
  const rawDist = Math.hypot(dx, dz);
  // Normalize physical counter reach into authentic Ginza 0.82m..3.45m range
  const chefDistanceM = Math.round(Math.max(0.82, Math.min(3.45, rawDist * 0.72)) * 100) / 100;
  const isMainCounter = seat.seatNumber <= 10;

  // Acoustic ambient dB is whisper-quiet at alcove (34.5 dB) and gently richer near hearth/itamae (39.5 dB)
  const ambientDb =
    Math.round(
      (seat.wing === 'hearth'
        ? 39.2 - (seat.seatNumber - 1) * 0.35
        : seat.wing === 'itamae'
          ? 37.8 - Math.abs(seat.seatNumber - 6) * 0.22
          : seat.wing === 'corner'
            ? 36.4 - (seat.seatNumber - 9) * 0.4
            : 35.1 - (seat.seatNumber - 11) * 0.35) * 10
    ) / 10;

  const intimacyRating = Math.min(
    99,
    Math.max(76, Math.round(102 - Math.abs(seat.seatNumber - 6.5) * 2.6 + (isMainCounter ? 3 : -2)))
  );
  const conversationPrivacy = Math.min(
    98,
    Math.max(66, Math.round(68 + Math.abs(seat.seatNumber - 6) * 4.2))
  );

  const acousticZoneEn =
    seat.wing === 'hearth'
      ? 'Binchōtan Hearth Resonance · Soft Charcoal Crackle'
      : seat.wing === 'itamae'
        ? 'Primary Itamae Acoustic Sweet Spot · Direct Whisper Exchange'
        : seat.wing === 'corner'
          ? 'L-Corner Conversational Sanctuary · Balanced Clarity'
          : 'Shoji Tatami Private Wing · Hushed 34 dB Seclusion';

  const acousticZoneVi =
    seat.wing === 'hearth'
      ? 'Vùng Bếp Than Binchōtan · Âm Than Trắng Tĩnh Nhẹ'
      : seat.wing === 'itamae'
        ? 'Điểm Ngọt Âm Học Bếp Trưởng · Đối Thoại Trực Tiếp'
        : seat.wing === 'corner'
          ? 'Góc Chữ L Trò Chuyện Riêng Tư · Âm Sắc Cân Bằng'
          : 'Phòng Shoji Riêng Tư · Không Gian Tĩnh Lặng 34 dB';

  const povCameraPos: Vec3 = isMainCounter
    ? { x: seat.position.x, y: 1.38, z: seat.position.z + 0.08 }
    : { x: seat.position.x + 0.08, y: 1.38, z: seat.position.z };

  const povLookTarget: Vec3 = isMainCounter
    ? {
        x: seat.position.x * 0.38 + 0.18,
        y: 0.99,
        z: -0.58,
      }
    : {
        x: 0.45,
        y: 1.0,
        z: seat.position.z * 0.45 - 0.1,
      };

  return {
    seatId: seat.id,
    counterIndex: seat.seatNumber,
    isMainCounter,
    chefDistanceM,
    ambientDb,
    intimacyRating,
    conversationPrivacy,
    bladeSightlinePct: seat.chefBladeSightline,
    acousticZoneEn,
    acousticZoneVi,
    povCameraPos,
    povLookTarget,
  };
});

export function getSeatAcousticProfile(seatId: HinokiSeatId): SeatAcousticProfile {
  return (
    SEAT_ACOUSTIC_PROFILES.find((p) => p.seatId === seatId) ?? SEAT_ACOUSTIC_PROFILES[5]!
  );
}

export function getCameraPresetForState(
  mode: GinzaCameraMode,
  selectedSeatId: HinokiSeatId
): GinzaCameraPreset {
  if (mode === 'seat-pov') {
    const profile = getSeatAcousticProfile(selectedSeatId);
    const base = GINZA_CAMERA_PRESETS.find((c) => c.id === 'seat-pov')!;
    return {
      ...base,
      position: profile.povCameraPos,
      target: profile.povLookTarget,
    };
  }
  return GINZA_CAMERA_PRESETS.find((c) => c.id === mode) ?? GINZA_CAMERA_PRESETS[0]!;
}

export const SEASONAL_MENUS: readonly SeasonalMenuSpec[] = [
  {
    id: 'autumn-matsutake',
    kanji: '秋',
    checkoutCourseId: 'kaze',
    nameEn: 'Autumn Matsutake Kaiseki',
    nameVi: 'Kaiseki Thu · Nấm Matsutake',
    seasonEn: 'Autumn Shun · Oct–Nov',
    seasonVi: 'Mùa Thu Shun · Tháng 10–11',
    taglineEn: 'Nagano pine mushroom dobin-mushi, Awaji nodoguro & aged bluefin nigiri.',
    taglineVi: 'Súp ấm nấm tùng nhung Nagano, cá nodoguro Awaji & nigiri cá ngừ ủ.',
    courseCount: 16,
    pricePerGuestVnd: 4_800_000,
    signatureHighlightEn: 'Nagano Matsutake Dobin-Mushi + 10-Day Akami Zuke',
    signatureHighlightVi: 'Súp Dobin-Mushi Matsutake Nagano + Akami Ủ 10 Ngày',
    courseOrders: [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18],
    flavorBias: { umami: 86, fat: 62, acid: 48, aroma: 92 },
  },
  {
    id: 'winter-hon-maguro',
    kanji: '冬',
    checkoutCourseId: 'kaze',
    nameEn: 'Winter Hon-Maguro Shun',
    nameVi: 'Đông Chí · Đại Bụng Hon-Maguro',
    seasonEn: 'Winter Peak · Dec–Feb',
    seasonVi: 'Đỉnh Mùa Đông · Tháng 12–2',
    taglineEn: 'Full 18-course Oma Strait 184kg winter bluefin trio, Rishiri uni & A5 Wagyu.',
    taglineVi: 'Trọn vẹn 18 món cá ngừ mùa đông Oma 184kg, cầu gai Rishiri & bò Wagyu A5.',
    courseCount: 18,
    pricePerGuestVnd: 5_400_000,
    signatureHighlightEn: '14-Day Dry-Aged Oma Ōtoro Binchōtan + Hokkaido Bafun Uni',
    signatureHighlightVi: 'Ōtoro Oma Ủ Khô 14 Ngày Áp Than + Cầu Gai Đỏ Hokkaido',
    courseOrders: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
    flavorBias: { umami: 93, fat: 84, acid: 50, aroma: 85 },
  },
  {
    id: 'spring-sakura-dai',
    kanji: '春',
    checkoutCourseId: 'tsuki',
    nameEn: 'Spring Sakura-Dai Edomae',
    nameVi: 'Xuân Phân · Cá Tráp Đỏ Sakura-Dai',
    seasonEn: 'Spring Blossom · Mar–May',
    seasonVi: 'Mùa Xuân · Tháng 3–5',
    taglineEn: 'Delicate 14-course Akashi sea bream kobujime, Kohada & crystalline shiro ebi.',
    taglineVi: '14 món tinh tế: cá tráp đỏ Akashi ủ kombu, cá mòi Kohada & tôm pha lê.',
    courseCount: 14,
    pricePerGuestVnd: 3_800_000,
    signatureHighlightEn: '48h Kombu-Cured Akashi Sakura-Dai + Amakusa Kohada',
    signatureHighlightVi: 'Cá Tráp Đỏ Akashi Ủ Kombu 48h + Cá Trích Bạc Kohada',
    courseOrders: [1, 2, 3, 4, 5, 8, 9, 10, 12, 13, 14, 15, 17, 18],
    flavorBias: { umami: 78, fat: 54, acid: 64, aroma: 80 },
  },
  {
    id: 'executive-bespoke',
    kanji: '極',
    checkoutCourseId: 'kuro',
    nameEn: 'Executive Bespoke Grand Table',
    nameVi: 'Thượng Đỉnh Đấu Giá · Bespoke',
    seasonEn: 'Year-Round Toyosu Commission',
    seasonVi: 'Đấu Giá Riêng Toyosu Quanh Năm',
    taglineEn: '20-course flagship commission with whole abalone kimo, kegani crab, uni & A5 Miyazaki.',
    taglineVi: '20 món đấu giá thượng đỉnh: bào ngư sốt gan, cua lông Kegani, uni & Wagyu A5.',
    courseCount: 20,
    pricePerGuestVnd: 7_500_000,
    signatureHighlightEn: 'Whole Oma Bluefin Progression + A5 Miyazaki + Black Truffle',
    signatureHighlightVi: 'Trọn Bộ Cá Ngừ Oma + Thăn Wagyu A5 + Nấm Truffle Đen',
    courseOrders: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
    flavorBias: { umami: 96, fat: 90, acid: 52, aroma: 94 },
  },
] as const;

export function getSeasonalMenuById(id: SeasonalMenuId): SeasonalMenuSpec {
  return SEASONAL_MENUS.find((m) => m.id === id) ?? SEASONAL_MENUS[1]!;
}

export const COURSE_SUPPLEMENTS: readonly CourseSupplementSpec[] = [
  {
    id: 'bafun_uni_box',
    nameEn: 'Rishiri Bafun Uni Half-Box Tasting',
    nameVi: 'Hộp Gỗ Cầu Gai Đỏ Rishiri (Thêm)',
    nameJp: '利尻馬糞雲丹・半箱',
    origin: 'Rishiri, Hokkaido',
    pricePerGuestVnd: 1_450_000,
    pairingNoteEn: 'Pairs with 6°C Aramasa No.6 X-Type or 5°C Ice-Drip Gyokuro.',
    pairingNoteVi: 'Tuyệt phối cùng Aramasa No.6 6°C hoặc Trà Ngọc Lộ ủ đá 5°C.',
  },
  {
    id: 'oma_kama_toro',
    nameEn: 'Oma Bluefin Kama-Toro Binchōtan Sear',
    nameVi: 'Lườn Cổ Cá Ngừ Oma Kama-Toro Áp Than',
    nameJp: '大間本鮪・カマトロ炙り',
    origin: 'Oma Strait, Aomori',
    pricePerGuestVnd: 1_800_000,
    pairingNoteEn: 'Highest-marbling collar cut; pair with Juyondai 10°C or Kenbishi 46°C.',
    pairingNoteVi: 'Phần thịt cổ hiếm nhất; nâng vị với Juyondai 10°C hoặc Kenbishi 46°C.',
  },
  {
    id: 'perigord_truffle',
    nameEn: 'Shaved Winter Périgord Black Truffle',
    nameVi: 'Nấm Truffle Đen Périgord Bào Tươi',
    nameJp: '黒トリュフ仕立て',
    origin: 'Dordogne, France',
    pricePerGuestVnd: 950_000,
    pairingNoteEn: 'Shaved tableside over Matsutake Dobin & A5 Miyazaki Wagyu.',
    pairingNoteVi: 'Bào trực tiếp tại quầy lên súp Matsutake và thăn bò Wagyu A5.',
  },
  {
    id: 'miyazaki_a5_cut',
    nameEn: 'Extra A5 Miyazaki Chateaubriand Cut',
    nameVi: 'Thăn Nội Bò Wagyu A5 Miyazaki (Thêm)',
    nameJp: '宮崎牛A5・シャトーブリアン',
    origin: 'Miyazaki Prefecture',
    pricePerGuestVnd: 1_650_000,
    pairingNoteEn: 'Seared over Kishu white charcoal; pairs with Gevrey-Chambertin 15°C.',
    pairingNoteVi: 'Áp than trắng Kishu; hòa quyện cùng Gevrey-Chambertin 15°C.',
  },
] as const;

export function computeSupplementsPerGuestVnd(selectedIds: readonly CourseSupplementId[]): number {
  const unique = new Set(selectedIds);
  let total = 0;
  for (const sup of COURSE_SUPPLEMENTS) {
    if (unique.has(sup.id)) {
      total += sup.pricePerGuestVnd;
    }
  }
  return total;
}

function mapCourseTo3DPlating(courseOrder: number): {
  platingStyle: PlatingVisualStyle;
  linked3dCourseId: EdomaeCourseId;
  optimalAgingDay: number;
  aroma: number;
  steamIntensity: number;
  searAffinity: number;
  brine: number;
  smoke: number;
} {
  switch (courseOrder) {
    case 1:
    case 6:
      return {
        platingStyle: 'matsutake_dobin',
        linked3dCourseId: 'nodoguro_aburi',
        optimalAgingDay: 2,
        aroma: 96,
        steamIntensity: 0.95,
        searAffinity: 0.25,
        brine: 64,
        smoke: 28,
      };
    case 2:
    case 5:
    case 7:
    case 18:
      return {
        platingStyle: 'kohada_kaiseki',
        linked3dCourseId: 'kohada_edomae',
        optimalAgingDay: 4,
        aroma: 78,
        steamIntensity: courseOrder === 2 || courseOrder === 7 ? 0.65 : 0.2,
        searAffinity: 0.4,
        brine: 76,
        smoke: 24,
      };
    case 3:
    case 8:
    case 12:
    case 14:
      return {
        platingStyle: 'nodoguro_aburi',
        linked3dCourseId: 'nodoguro_aburi',
        optimalAgingDay: 7,
        aroma: 88,
        steamIntensity: 0.58,
        searAffinity: 0.95,
        brine: 58,
        smoke: 82,
      };
    case 4:
    case 13:
    case 15:
      return {
        platingStyle: 'bafun_uni_gunkan',
        linked3dCourseId: 'hokkaido_bafun_uni',
        optimalAgingDay: 2,
        aroma: 84,
        steamIntensity: 0.25,
        searAffinity: 0.55,
        brine: 88,
        smoke: 20,
      };
    case 16:
    case 17:
      return {
        platingStyle: 'wagyu_truffle',
        linked3dCourseId: 'otoro_hon_maguro',
        optimalAgingDay: 11,
        aroma: 95,
        steamIntensity: 0.78,
        searAffinity: 1.0,
        brine: 28,
        smoke: 92,
      };
    case 9:
    case 10:
    case 11:
    default:
      return {
        platingStyle: 'otoro_nigiri',
        linked3dCourseId: 'otoro_hon_maguro',
        optimalAgingDay: courseOrder === 11 ? 10 : 12,
        aroma: 86,
        steamIntensity: courseOrder === 11 ? 0.52 : 0.3,
        searAffinity: 0.9,
        brine: 40,
        smoke: courseOrder === 11 ? 74 : 44,
      };
  }
}

export const COURSE_18_TELEMETRY: readonly Course4AxisTelemetry[] = SEASONAL_18_COURSES.map(
  (course) => {
    const mapped = mapCourseTo3DPlating(course.order);
    return {
      order: course.order,
      courseId: course.id,
      shortLabel: course.shortLabel,
      category: course.category,
      nameJp: course.nameJp,
      nameEn: course.nameEn,
      nameVi: course.nameVi,
      provenance: course.provenance,
      umami: course.flavor.umami,
      fat: course.flavor.richness,
      acid: course.flavor.acidity,
      aroma: mapped.aroma,
      platingStyle: mapped.platingStyle,
      linked3dCourseId: mapped.linked3dCourseId,
      optimalAgingDay: mapped.optimalAgingDay,
      chemicalProfile: {
        fatRichness: course.flavor.richness,
        umamiIntensity: course.flavor.umami,
        brineDelicacy: mapped.brine,
        smokeChar: mapped.smoke,
      },
      steamIntensity: mapped.steamIntensity,
      searAffinity: mapped.searAffinity,
    };
  }
);

export function getCourseTelemetryByOrder(order: number): Course4AxisTelemetry {
  const clamped = Math.max(1, Math.min(18, Math.round(order)));
  return COURSE_18_TELEMETRY[clamped - 1] ?? COURSE_18_TELEMETRY[10]!;
}

/**
 * Evaluates Kikisake-shi Sake & Tea radar alignment for a specific course (1..18)
 * with optional user overrides on course chemistry or target sake polishing/temperature.
 */
export function evaluateCourseSommelierRadar(
  courseOrder: number,
  beverageMode: BeveragePairingMode,
  customProfile?: Partial<CourseChemicalProfile>
): CourseSommelierRadarResult {
  const course = getCourseTelemetryByOrder(courseOrder);
  const profile: CourseChemicalProfile = {
    fatRichness: customProfile?.fatRichness ?? course.chemicalProfile.fatRichness,
    umamiIntensity: customProfile?.umamiIntensity ?? course.chemicalProfile.umamiIntensity,
    brineDelicacy: customProfile?.brineDelicacy ?? course.chemicalProfile.brineDelicacy,
    smokeChar: customProfile?.smokeChar ?? course.chemicalProfile.smokeChar,
  };

  const result = evaluateChemicalPairing(profile, beverageMode);
  const top = result.recommended;
  const seimaibuaiScore =
    top.seimaibuaiPercent !== null
      ? Math.max(20, Math.min(100, Math.round(125 - top.seimaibuaiPercent)))
      : 88;
  // Normalize SMV (-3..+7) to 0..100 dryness index
  const smvDrynessScore = Math.max(
    10,
    Math.min(100, Math.round(((top.nihonshuDo + 3) / 10) * 100))
  );

  return {
    course,
    beverageMode,
    topMatch: top,
    runnerUps: result.rankedMatches.slice(1, 4),
    radarAxes: {
      courseVector: [
        profile.umamiIntensity,
        profile.fatRichness,
        profile.brineDelicacy,
        profile.smokeChar,
      ],
      bottleVector: [
        top.bottle.targetProfile.umamiIntensity,
        top.bottle.targetProfile.fatRichness,
        top.bottle.targetProfile.brineDelicacy,
        top.bottle.targetProfile.smokeChar,
      ],
      seimaibuaiScore,
      smvDrynessScore,
      servingTempC: top.servingTempC,
      tempGradeRomaji: top.tempGrade.romaji,
      tempGradeKanji: top.tempGrade.kanji,
    },
  };
}

/**
 * Builds the 3-Menu Side-by-Side Comparison Matrix synced to active dietary filters,
 * party size, and supplements.
 */
export function buildMenuComparisonMatrix(
  menuIds: readonly SeasonalMenuId[],
  partySize: number,
  pairingId: PairingId,
  dietaryFilters: readonly DietaryTag[],
  supplementsPerGuestVnd = 0
): MenuComparisonRow[] {
  const uniqueIds = Array.from(new Set(menuIds)).slice(0, 3);
  const effectiveIds: SeasonalMenuId[] =
    uniqueIds.length > 0
      ? uniqueIds
      : ['autumn-matsutake', 'winter-hon-maguro', 'executive-bespoke'];

  const allergenEval = evaluatePairingAndAllergens({
    constraints: dietaryFilters,
    pairingTierId: 'junmai_daiginjo',
    guestCount: partySize,
  });

  return effectiveIds.map((id) => {
    const menu = getSeasonalMenuById(id);
    const pricing = calculateReservationPricing({
      courseId: menu.checkoutCourseId,
      pairingId,
      guestCount: partySize,
      isPrivateTatami: false,
      supplementsPerGuestVnd,
      overrideCourseUnitVnd: menu.pricePerGuestVnd,
    });

    const includedCourses = menu.courseOrders
      .map((ord) => COURSE_18_TELEMETRY[ord - 1])
      .filter((c): c is Course4AxisTelemetry => c !== undefined);

    const n = Math.max(1, includedCourses.length);
    const avgUmami = Math.round(
      (includedCourses.reduce((s, c) => s + c.umami, 0) / n) * 0.65 + menu.flavorBias.umami * 0.35
    );
    const avgFat = Math.round(
      (includedCourses.reduce((s, c) => s + c.fat, 0) / n) * 0.65 + menu.flavorBias.fat * 0.35
    );
    const avgAcid = Math.round(
      (includedCourses.reduce((s, c) => s + c.acid, 0) / n) * 0.65 + menu.flavorBias.acid * 0.35
    );
    const avgAroma = Math.round(
      (includedCourses.reduce((s, c) => s + c.aroma, 0) / n) * 0.65 + menu.flavorBias.aroma * 0.35
    );

    const subCount = allergenEval.courses.filter(
      (c) => c.isSubstituted && menu.courseOrders.includes(c.course.order)
    ).length;

    return {
      menu,
      perGuestVnd: menu.pricePerGuestVnd + supplementsPerGuestVnd,
      partyTotalWithTaxVnd: pricing.grandTotalVnd,
      avgUmami,
      avgFat,
      avgAcid,
      avgAroma,
      substitutedCount: subCount,
      harmonicFidelity: allergenEval.flavorArc.harmonicBalanceScore,
    };
  });
}

/**
 * Builds the 3-Pairing Side-by-Side Comparison Matrix (Junmai Daiginjo vs
 * Vintage Burgundy Hybrid vs Kyoto Single-Estate Tea Flight).
 */
export function buildPairingComparisonMatrix(
  partySize: number,
  dietaryFilters: readonly DietaryTag[]
): PairingComparisonRow[] {
  const alcoholFreeActive = dietaryFilters.includes('alcohol_free');
  return PAIRING_FLIGHT_TIERS.map((tier) => {
    const evaluated = evaluatePairingAndAllergens({
      constraints: [],
      pairingTierId: tier.id,
      guestCount: partySize,
    });
    const temps = tier.pours.map((p) => p.servingTempC);
    const minT = Math.min(...temps);
    const maxT = Math.max(...temps);

    return {
      tierId: tier.id,
      kanji: tier.kanji,
      nameEn: tier.nameEn,
      nameVi: tier.nameVi,
      checkoutPairingId: tier.checkoutPairingId,
      poursCount: tier.pours.length,
      perGuestVnd: tier.pricePerGuestVnd,
      partyTotalVnd: tier.pricePerGuestVnd * Math.max(1, partySize),
      containsAlcohol: tier.containsAlcohol,
      avgAbv: evaluated.averageAbvPercent,
      caffeineMg: evaluated.caffeineMgPerGuest,
      tempSpanC: `${minT}°C – ${maxT}°C`,
      alcoholSafeForGuest: !alcoholFreeActive || !tier.containsAlcohol,
    };
  });
}

export interface DossierExportInput {
  readonly bookingCode: string;
  readonly dateStr: string;
  readonly waveLabel: string;
  readonly seatIds: readonly string[];
  readonly activeSeatId: HinokiSeatId;
  readonly partySize: number;
  readonly seasonalMenuId: SeasonalMenuId;
  readonly pairingTierId: PairingFlightTierId;
  readonly supplementIds: readonly CourseSupplementId[];
  readonly dietaryFilters: readonly DietaryTag[];
  readonly currency: CurrencyCode;
  readonly guestName: string;
  readonly guestEmail: string;
  readonly holdExpiresAtIso?: string;
  readonly apiMode: 'live' | 'deterministic-twin';
}

export function buildKuroDossierJson(input: DossierExportInput): string {
  const menu = getSeasonalMenuById(input.seasonalMenuId);
  const supplementsUnitVnd = computeSupplementsPerGuestVnd(input.supplementIds);
  const labEval = evaluatePairingAndAllergens({
    constraints: input.dietaryFilters,
    pairingTierId: input.pairingTierId,
    guestCount: input.partySize,
  });
  const pricing = calculateReservationPricing({
    courseId: menu.checkoutCourseId,
    pairingId: labEval.effectiveTier.checkoutPairingId,
    guestCount: input.partySize,
    isPrivateTatami: input.seatIds.includes('TATAMI'),
    supplementsPerGuestVnd: supplementsUnitVnd,
    overrideCourseUnitVnd: menu.pricePerGuestVnd,
  });
  const acoustics = getSeatAcousticProfile(input.activeSeatId);

  const payload = {
    schema: 'kuro-omakase.dossier.v5',
    generatedAtUtc: new Date().toISOString(),
    apiEngineMode: input.apiMode,
    sanctuary: {
      name: 'KURO OMAKASE · Ginza-Kyoto Hinoki Sanctuary',
      headItamae: 'Kenji Takahashi',
      headKikisakeShi: 'Haruka Sato',
      location: '18A Ngo Van Nam, District 1, Ho Chi Minh City',
    },
    reservation: {
      bookingCode: input.bookingCode,
      date: input.dateStr,
      seatingWave: input.waveLabel,
      assignedSeats: input.seatIds,
      primarySeatTelemetry: {
        seatId: acoustics.seatId,
        chefDistanceMeters: acoustics.chefDistanceM,
        bladeSightlinePct: acoustics.bladeSightlinePct,
        ambientAcousticsDb: acoustics.ambientDb,
        intimacyRating: acoustics.intimacyRating,
      },
      partySize: input.partySize,
      guestName: input.guestName || 'Distinguished Sanctuary Guest',
      guestEmail: input.guestEmail || 'concierge@kuro-omakase.jp',
      hold72hExpiresAtUtc: input.holdExpiresAtIso ?? null,
    },
    culinaryProgression: {
      seasonalMenuId: menu.id,
      seasonalMenuName: menu.nameEn,
      courseCount: menu.courseCount,
      effectivePairingTier: labEval.effectiveTier.nameEn,
      alcoholSafetyOverride: labEval.alcoholSafetyOverride,
      averageAbvPct: labEval.averageAbvPercent,
      harmonicFidelityScore: labEval.flavorArc.harmonicBalanceScore,
      dietaryFilters: input.dietaryFilters,
      supplements: COURSE_SUPPLEMENTS.filter((s) => input.supplementIds.includes(s.id)).map((s) => ({
        id: s.id,
        name: s.nameEn,
        pricePerGuestVnd: s.pricePerGuestVnd,
      })),
      courses: labEval.courses.map((c) => ({
        order: c.course.order,
        category: c.course.category,
        servedDish: c.servedNameEn,
        provenance: c.servedProvenance,
        isSubstituted: c.isSubstituted,
        pairedPour: c.assignedPour.nameEn,
        servingTempC: c.assignedPour.servingTempC,
      })),
    },
    settlement: {
      selectedCurrency: input.currency,
      grandTotalFormatted: formatMoney(pricing.grandTotalVnd, input.currency),
      deposit30Formatted: formatMoney(pricing.depositVnd, input.currency),
      balance70Formatted: formatMoney(pricing.balanceAtTableVnd, input.currency),
      multiCurrencyGrandTotal: {
        JPY: convertVndToCurrency(pricing.grandTotalVnd, 'JPY'),
        USD: convertVndToCurrency(pricing.grandTotalVnd, 'USD'),
        VND: pricing.grandTotalVnd,
        SGD: convertVndToCurrency(pricing.grandTotalVnd, 'SGD'),
      },
    },
    cellarReferenceCount: SOMMELIER_CATALOG.length,
  };

  return JSON.stringify(payload, null, 2);
}

export function buildKuroDossierMarkdown(input: DossierExportInput): string {
  const menu = getSeasonalMenuById(input.seasonalMenuId);
  const supplementsUnitVnd = computeSupplementsPerGuestVnd(input.supplementIds);
  const labEval = evaluatePairingAndAllergens({
    constraints: input.dietaryFilters,
    pairingTierId: input.pairingTierId,
    guestCount: input.partySize,
  });
  const pricing = calculateReservationPricing({
    courseId: menu.checkoutCourseId,
    pairingId: labEval.effectiveTier.checkoutPairingId,
    guestCount: input.partySize,
    isPrivateTatami: input.seatIds.includes('TATAMI'),
    supplementsPerGuestVnd: supplementsUnitVnd,
    overrideCourseUnitVnd: menu.pricePerGuestVnd,
  });
  const acoustics = getSeatAcousticProfile(input.activeSeatId);

  const lines: string[] = [
    `# KURO OMAKASE — Private Calligraphy Tasting Menu & Reservation Dossier`,
    ``,
    `- **Reference Code:** \`${input.bookingCode}\``,
    `- **Guest:** ${input.guestName || 'Distinguished Sanctuary Guest'}`,
    `- **Evening & Wave:** ${input.dateStr} · ${input.waveLabel}`,
    `- **Hinoki Counter Seats:** ${input.seatIds.join(', ')} (${input.partySize} guests)`,
    `- **Primary Seat Telemetry (${acoustics.seatId}):** ${acoustics.chefDistanceM}m to Head Itamae · ${acoustics.bladeSightlinePct}% Blade Sightline · ${acoustics.ambientDb} dB Ambient`,
    `- **Seasonal Kaiseki Menu:** ${menu.nameEn} (${menu.courseCount} courses)`,
    `- **Kikisake-shi Pairing:** ${labEval.effectiveTier.nameEn} (${labEval.isZeroProof ? '0.0% ABV Zero-Proof' : `${labEval.averageAbvPercent}% Avg ABV`})`,
    `- **Dietary Protocol:** ${input.dietaryFilters.length > 0 ? input.dietaryFilters.join(', ') : 'Standard Seasonal Shun'}`,
    `- **72-Hour Hold Status:** ${input.holdExpiresAtIso ? `Active until ${input.holdExpiresAtIso}` : 'Ready to Lock'}`,
    ``,
    `## Settlement Summary (${input.currency})`,
    `- **Grand Total (incl. 5% Service & 10% VAT):** ${formatMoney(pricing.grandTotalVnd, input.currency)}`,
    `- **30% Reservation Deposit:** ${formatMoney(pricing.depositVnd, input.currency)}`,
    `- **70% Balance at Hinoki Counter:** ${formatMoney(pricing.balanceAtTableVnd, input.currency)}`,
    `- **Multi-Currency Reference:** ${formatMoney(pricing.grandTotalVnd, 'JPY')} | ${formatMoney(pricing.grandTotalVnd, 'USD')} | ${formatMoney(pricing.grandTotalVnd, 'SGD')} | ${formatMoney(pricing.grandTotalVnd, 'VND')}`,
    ``,
    `## Course-by-Course Progression (${labEval.courses.length} Courses · ${labEval.flavorArc.harmonicBalanceScore}% Arc Fidelity)`,
    ``,
    `| # | Category | Dish Served | Provenance | Kikisake-shi Pour |`,
    `|---:|---|---|---|---|`,
  ];

  for (const item of labEval.courses) {
    const tag = item.isSubstituted ? ' *(Chef Sub)*' : '';
    lines.push(
      `| ${String(item.course.order).padStart(2, '0')} | ${item.course.category} | ${item.servedNameEn}${tag} | ${item.servedProvenance} | ${item.assignedPour.nameEn} (${item.assignedPour.servingTempC}°C) |`
    );
  }

  lines.push(
    ``,
    `---`,
    `*Head Itamae Kenji Takahashi · Head Kikisake-shi Haruka Sato · Kuro Omakase Ginza-Kyoto Sanctuary*`
  );

  return lines.join('\n');
}
