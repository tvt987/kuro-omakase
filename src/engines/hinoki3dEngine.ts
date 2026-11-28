export type HinokiSeatId =
  | 'S01'
  | 'S02'
  | 'S03'
  | 'S04'
  | 'S05'
  | 'S06'
  | 'S07'
  | 'S08'
  | 'S09'
  | 'S10'
  | 'S11'
  | 'S12'
  | 'S13'
  | 'S14';

export type HinokiSeatStatus = 'Available' | 'Reserved' | 'Selected';

export type HinokiSeatWing = 'hearth' | 'itamae' | 'corner' | 'sommelier';

export type HinokiCameraMode = 'counter_theater' | 'seat7_pov' | 'macro_nigiri';

export type EdomaeCourseId =
  | 'otoro_hon_maguro'
  | 'hokkaido_bafun_uni'
  | 'nodoguro_aburi'
  | 'kohada_edomae';

export type JukuseiMaturationPhase =
  | 'FRESH_RIGOR'
  | 'DEVELOPING'
  | 'PEAK_UMAMI'
  | 'CONCENTRATED';

export type HinokiLockReasonCode =
  | 'OK'
  | 'EMPTY_SELECTION'
  | 'SEAT_ALREADY_RESERVED'
  | 'NON_CONTIGUOUS_PAIR'
  | 'ORPHAN_GAP_BLOCKED';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface HinokiSeatSpec {
  id: HinokiSeatId;
  seatNumber: number;
  legacySeatId: string;
  wing: HinokiSeatWing;
  position: Vec3;
  facingYawRad: number;
  chefBladeSightline: number; // 68 - 100
  acousticsProximity: number; // 68 - 99
  sightlineBadgeEn: string;
  sightlineBadgeVi: string;
  wingLabelEn: string;
  wingLabelVi: string;
  acousticsLabelEn: string;
  acousticsLabelVi: string;
  vantageNoteEn: string;
  vantageNoteVi: string;
}

export interface HinokiSeatSnapshot {
  seat: HinokiSeatSpec;
  status: HinokiSeatStatus;
}

export interface AntiOrphanEvaluation {
  allowed: boolean;
  createsOrphanGap: boolean;
  orphanSeatIds: HinokiSeatId[];
  nonContiguous: boolean;
  reservedConflicts: HinokiSeatId[];
  suggestedAlternative: HinokiSeatId[];
  httpStatus: 200 | 409;
  reasonCode: HinokiLockReasonCode;
  messageEn: string;
  messageVi: string;
}

export interface SeatLockAttemptResult {
  httpStatus: 200 | 409;
  lockedSeatIds: HinokiSeatId[];
  attemptedSeatIds: HinokiSeatId[];
  evaluation: AntiOrphanEvaluation;
}

export interface EdomaeCourseSpec {
  id: EdomaeCourseId;
  nameEn: string;
  nameVi: string;
  nameJp: string;
  shortLabel: string;
  originEn: string;
  originVi: string;
  presentationStyle: 'nigiri' | 'gunkan';
  peakAgingDay: number;
  peakImpMgPer100g: number;
  baseImpMgPer100g: number;
  baseTenderness: number;
  maxTenderness: number;
  freshColorRgb: readonly [number, number, number];
  peakColorRgb: readonly [number, number, number];
  agedColorRgb: readonly [number, number, number];
  marblingColorHex: string;
  baseMarbling: number;
  peakMarbling: number;
  fatRichness: number; // 0-1
  searAffinity: number; // 0-1 (how dramatically binchotan sear transforms this cut)
  baseSakeTempC: number;
  searedSakeTempBoostC: number;
  sakePairingName: string;
  sakeStyleEn: string;
  sakeStyleVi: string;
  craftNoteEn: string;
  craftNoteVi: string;
}

export interface JukuseiCourseVisuals {
  baseColorHex: string;
  marblingColorHex: string;
  marblingIntensity: number; // 0-1
  sheenRoughness: number; // 0.12 - 0.72
  searCharIntensity: number; // 0-1
  crustCaramelizationPct: number; // 0-100
  surfaceTempC: number;
  emberBurstEnergy: number; // 0-1
  smokeEmissionRate: number; // 0-1
  presentationStyle: 'nigiri' | 'gunkan';
}

export interface JukuseiCourseState {
  course: EdomaeCourseSpec;
  agingDay: number;
  searProgress: number;
  impMgPer100g: number;
  umamiScore: number; // 0-100
  tendernessScore: number; // 0-100
  optimalSakeTempC: number;
  sakeTempGradeJp: string;
  sakeTempLabelEn: string;
  sakeTempLabelVi: string;
  maturationPhase: JukuseiMaturationPhase;
  phaseLabelEn: string;
  phaseLabelVi: string;
  visuals: JukuseiCourseVisuals;
}

export interface CameraPresetSpec {
  id: HinokiCameraMode;
  position: Vec3;
  target: Vec3;
  fov: number;
  minPolarOffset: number;
  maxPolarOffset: number;
  maxAzimuthOffset: number;
}

export interface EmberParticleState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  heat: number; // 1 = white-hot, 0 = cooled ash
  size: number;
}

export const HINOKI_TOTAL_SEATS = 14;
export const JUKUSEI_3D_MIN_DAY = 1;
export const JUKUSEI_3D_MAX_DAY = 14;

/**
 * Exact architectural L-shaped 14-seat Kiso Hinoki cypress counter (meters).
 * Main front span: S01..S10 facing Head Itamae & backlit Shoji screen (-Z).
 * Right return wing: S11..S14 turning along +X facing the counter & Tokonoma (-X).
 * Seat S07 sits directly before the foreground Black Lacquer Geta Stage (x = 0.65, z = 0.28).
 */
export const HINOKI_14_SEATS: readonly HinokiSeatSpec[] = [
  {
    id: 'S01',
    seatNumber: 1,
    legacySeatId: 'C1',
    wing: 'hearth',
    position: { x: -3.25, y: 0, z: 1.18 },
    facingYawRad: Math.PI,
    chefBladeSightline: 74,
    acousticsProximity: 72,
    sightlineBadgeEn: '74% Hearth Angle',
    sightlineBadgeVi: '74% Góc Bếp Than',
    wingLabelEn: 'Binchōtan Hearth Wing',
    wingLabelVi: 'Cánh Bếp Than Binchōtan',
    acousticsLabelEn: 'Warm Charcoal Crackle',
    acousticsLabelVi: 'Tiếng Than Binchōtan Nổ Nhẹ',
    vantageNoteEn: 'Direct aroma of white-hot Kishu binchōtan searing and seasonal yakimono.',
    vantageNoteVi: 'Cảm nhận trọn vẹn hương khói than trắng Kishu binchōtan và các món nướng.',
  },
  {
    id: 'S02',
    seatNumber: 2,
    legacySeatId: 'C2',
    wing: 'hearth',
    position: { x: -2.6, y: 0, z: 1.18 },
    facingYawRad: Math.PI,
    chefBladeSightline: 80,
    acousticsProximity: 77,
    sightlineBadgeEn: '80% Hearth Aroma',
    sightlineBadgeVi: '80% Hương Than Binchōtan',
    wingLabelEn: 'Binchōtan Hearth Wing',
    wingLabelVi: 'Cánh Bếp Than Binchōtan',
    acousticsLabelEn: 'Hearth & Slicing Stereo',
    acousticsLabelVi: 'Âm Thanh Bếp Than & Thái Cá',
    vantageNoteEn: 'Unobstructed angle to the glowing shichirin brazier and sashimi station.',
    vantageNoteVi: 'Góc nhìn thoáng tới bếp than trắng shichirin và khu thái sashimi.',
  },
  {
    id: 'S03',
    seatNumber: 3,
    legacySeatId: 'C3',
    wing: 'hearth',
    position: { x: -1.95, y: 0, z: 1.18 },
    facingYawRad: Math.PI,
    chefBladeSightline: 86,
    acousticsProximity: 83,
    sightlineBadgeEn: '86% Hearth-Knife',
    sightlineBadgeVi: '86% Bếp Than & Dao',
    wingLabelEn: 'Hearth & Knife Transition',
    wingLabelVi: 'Giao Điểm Than & Dao',
    acousticsLabelEn: 'Balanced Counter Acoustics',
    acousticsLabelVi: 'Âm Học Quầy Cân Bằng',
    vantageNoteEn: 'Sweeping diagonal view across the charcoal brazier and cedar neta chest.',
    vantageNoteVi: 'Tầm nhìn chéo bao quát bếp than trắng và hộp gỗ ủ cá neta-bako.',
  },
  {
    id: 'S04',
    seatNumber: 4,
    legacySeatId: 'C4',
    wing: 'itamae',
    position: { x: -1.3, y: 0, z: 1.18 },
    facingYawRad: Math.PI,
    chefBladeSightline: 92,
    acousticsProximity: 90,
    sightlineBadgeEn: '92% Itamae Left',
    sightlineBadgeVi: '92% Cánh Trái Bếp Trưởng',
    wingLabelEn: 'Itamae Stage Left',
    wingLabelVi: 'Sân Khấu Bếp Trưởng (Trái)',
    acousticsLabelEn: 'Clear Blade & Wasabi',
    acousticsLabelVi: 'Nghe Rõ Nhịp Dao & Mài Wasabi',
    vantageNoteEn: 'Close-range vantage on aged Hon-Maguro slicing and Shizuoka wasabi grating.',
    vantageNoteVi: 'Cận cảnh nghệ thuật thái cá ngừ ủ khô và mài wasabi tươi trên da cá mập.',
  },
  {
    id: 'S05',
    seatNumber: 5,
    legacySeatId: 'C5',
    wing: 'itamae',
    position: { x: -0.65, y: 0, z: 1.18 },
    facingYawRad: Math.PI,
    chefBladeSightline: 96,
    acousticsProximity: 96,
    sightlineBadgeEn: '96% Prime Center',
    sightlineBadgeVi: '96% Trung Tâm Hàng Đầu',
    wingLabelEn: 'Prime Itamae Center',
    wingLabelVi: 'Trung Tâm Chính Diện',
    acousticsLabelEn: 'Intimate Whisper Range',
    acousticsLabelVi: 'Cự Ly Trò Chuyện Trực Tiếp',
    vantageNoteEn: 'Front-row sightline to the cedar neta box and single-stroke Yanagiba craft.',
    vantageNoteVi: 'Hàng đầu ngắm hộp gỗ neta và đường dao Yanagiba dứt khoát.',
  },
  {
    id: 'S06',
    seatNumber: 6,
    legacySeatId: 'C6',
    wing: 'itamae',
    position: { x: 0.0, y: 0, z: 1.18 },
    facingYawRad: Math.PI,
    chefBladeSightline: 100,
    acousticsProximity: 99,
    sightlineBadgeEn: '100% Head Itamae',
    sightlineBadgeVi: '100% Chính Diện Bếp Trưởng',
    wingLabelEn: 'Head Itamae Dead-Center',
    wingLabelVi: 'Vị Trí Vàng Bếp Trưởng',
    acousticsLabelEn: 'Studio-Pure Knife & Shari',
    acousticsLabelVi: 'Âm Học Nguyên Bản Từng Nhịp Nắm Cơm',
    vantageNoteEn: 'Dead-center before Head Itamae Kenji Takahashi for hand-to-hand nigiri pass.',
    vantageNoteVi: 'Chính diện Bếp Trưởng Kenji Takahashi, đón nhận từng miếng nigiri ấm tay.',
  },
  {
    id: 'S07',
    seatNumber: 7,
    legacySeatId: 'C7',
    wing: 'itamae',
    position: { x: 0.65, y: 0, z: 1.18 },
    facingYawRad: Math.PI,
    chefBladeSightline: 98,
    acousticsProximity: 98,
    sightlineBadgeEn: '98% Front-Row',
    sightlineBadgeVi: '98% Hàng Đầu Chính Diện',
    wingLabelEn: 'Head Itamae Front-Row',
    wingLabelVi: 'Hàng Đầu Trước Thớt Hinoki',
    acousticsLabelEn: 'Direct Chef Conversation',
    acousticsLabelVi: 'Đối Thoại Trực Tiếp Cùng Nghệ Nhân',
    vantageNoteEn: 'Signature Chef POV aligned directly with the lacquer geta stage and backlit shoji.',
    vantageNoteVi: 'Góc nhìn biểu tượng thẳng hàng khay sơn mài đen và vách đèn Shoji ấm áp.',
  },
  {
    id: 'S08',
    seatNumber: 8,
    legacySeatId: 'C8',
    wing: 'itamae',
    position: { x: 1.3, y: 0, z: 1.18 },
    facingYawRad: Math.PI,
    chefBladeSightline: 94,
    acousticsProximity: 92,
    sightlineBadgeEn: '94% Itamae Right',
    sightlineBadgeVi: '94% Cánh Phải Bếp Trưởng',
    wingLabelEn: 'Itamae Stage Right',
    wingLabelVi: 'Sân Khấu Bếp Trưởng (Phải)',
    acousticsLabelEn: 'Crisp Counter Resonance',
    acousticsLabelVi: 'Độ Vang Gỗ Hinoki Êm Dịu',
    vantageNoteEn: 'Clear view of nikiri soy glazing, torch searing, and sake vessel service.',
    vantageNoteVi: 'Quan sát rõ nét công đoạn phết tương nikiri, nướng than và rót rượu Sake.',
  },
  {
    id: 'S09',
    seatNumber: 9,
    legacySeatId: 'C9',
    wing: 'corner',
    position: { x: 1.95, y: 0, z: 1.18 },
    facingYawRad: Math.PI,
    chefBladeSightline: 88,
    acousticsProximity: 85,
    sightlineBadgeEn: '88% Sake Pass',
    sightlineBadgeVi: '88% Góc Phục Vụ Sake',
    wingLabelEn: 'Sake Gallery Approach',
    wingLabelVi: 'Góc Quầy Rượu Sake',
    acousticsLabelEn: 'Calm Sommelier Pacing',
    acousticsLabelVi: 'Nhịp Phục Vụ Sommelier Tĩnh Tại',
    vantageNoteEn: 'Harmonious bridge between Head Itamae stage and Edo Kiriko sake station.',
    vantageNoteVi: 'Vị trí giao hòa giữa khu chế biến chính và trạm rót Sake thủ công.',
  },
  {
    id: 'S10',
    seatNumber: 10,
    legacySeatId: 'C10',
    wing: 'corner',
    position: { x: 2.6, y: 0, z: 1.18 },
    facingYawRad: Math.PI,
    chefBladeSightline: 84,
    acousticsProximity: 81,
    sightlineBadgeEn: '84% L-Corner',
    sightlineBadgeVi: '84% Góc Khúc L Hinoki',
    wingLabelEn: 'Hinoki L-Corner Junction',
    wingLabelVi: 'Góc Chuyển Tiếp Chữ L',
    acousticsLabelEn: 'Conversational Corner',
    acousticsLabelVi: 'Góc Đối Thoại Ấm Cúng',
    vantageNoteEn: 'Ideal corner vantage for pairs seeking eye contact while watching the counter.',
    vantageNoteVi: 'Góc chữ L lý tưởng cho cặp đôi vừa trò chuyện riêng tư vừa ngắm quầy.',
  },
  {
    id: 'S11',
    seatNumber: 11,
    legacySeatId: 'TATAMI',
    wing: 'sommelier',
    position: { x: 3.85, y: 0, z: 0.05 },
    facingYawRad: -Math.PI / 2,
    chefBladeSightline: 79,
    acousticsProximity: 78,
    sightlineBadgeEn: '79% L-Wing Front',
    sightlineBadgeVi: '79% Đầu Cánh Chữ L',
    wingLabelEn: 'Sommelier Return Wing',
    wingLabelVi: 'Cánh Chữ L · Hầm Sake',
    acousticsLabelEn: 'Intimate Cellar Quiet',
    acousticsLabelVi: 'Không Gian Hầm Sake Tĩnh Lặng',
    vantageNoteEn: 'First stool along the quiet return slab overlooking the full main Hinoki span.',
    vantageNoteVi: 'Vị trí đầu nhánh chữ L, bao quát trọn chiều dài phiến gỗ Kiso Hinoki.',
  },
  {
    id: 'S12',
    seatNumber: 12,
    legacySeatId: 'TATAMI',
    wing: 'sommelier',
    position: { x: 3.85, y: 0, z: -0.65 },
    facingYawRad: -Math.PI / 2,
    chefBladeSightline: 75,
    acousticsProximity: 74,
    sightlineBadgeEn: '75% Cellar Wing',
    sightlineBadgeVi: '75% Cánh Hầm Rượu',
    wingLabelEn: 'Sommelier Return Wing',
    wingLabelVi: 'Cánh Chữ L · Hầm Sake',
    acousticsLabelEn: 'Whisper Sanctuary',
    acousticsLabelVi: 'Khu Vực Riêng Tư Yên Tĩnh',
    vantageNoteEn: 'Serene side-profile view beside the chilled Junmai Daiginjo vessels.',
    vantageNoteVi: 'Góc nhìn nghiêng thanh tĩnh ngay cạnh bộ bình gốm Junmai Daiginjo.',
  },
  {
    id: 'S13',
    seatNumber: 13,
    legacySeatId: 'TATAMI',
    wing: 'sommelier',
    position: { x: 3.85, y: 0, z: -1.35 },
    facingYawRad: -Math.PI / 2,
    chefBladeSightline: 71,
    acousticsProximity: 71,
    sightlineBadgeEn: '71% Tokonoma View',
    sightlineBadgeVi: '71% Góc Tokonoma',
    wingLabelEn: 'Tokonoma Alcove Wing',
    wingLabelVi: 'Cánh Tiểu Cảnh Tokonoma',
    acousticsLabelEn: 'Hushed Kyoto Sanctuary',
    acousticsLabelVi: 'Độ Tĩnh Lặng Chuẩn Kyoto',
    vantageNoteEn: 'Discreet seating framed by seasonal pine ikebana and warm shoji radiance.',
    vantageNoteVi: 'Vị trí kín đáo bên bình thông ikebana theo mùa và ánh đèn Shoji dịu nhẹ.',
  },
  {
    id: 'S14',
    seatNumber: 14,
    legacySeatId: 'TATAMI',
    wing: 'sommelier',
    position: { x: 3.85, y: 0, z: -2.05 },
    facingYawRad: -Math.PI / 2,
    chefBladeSightline: 68,
    acousticsProximity: 68,
    sightlineBadgeEn: '68% Shoji Alcove',
    sightlineBadgeVi: '68% Hốc Đèn Shoji',
    wingLabelEn: 'Shoji Private Alcove',
    wingLabelVi: 'Góc Tĩnh Lặng Sau Shoji',
    acousticsLabelEn: 'Deepest Privacy Zone',
    acousticsLabelVi: 'Vùng Riêng Tư Sâu Lắng Nhất',
    vantageNoteEn: 'Most secluded counter seat nestled next to the glowing backlit cedar shoji.',
    vantageNoteVi: 'Chỗ ngồi riêng tư bậc nhất nép mình bên vách đèn giấy Shoji ấm áp.',
  },
] as const;

export const HINOKI_SEAT_IDS: readonly HinokiSeatId[] = HINOKI_14_SEATS.map((s) => s.id);

export const HINOKI_CAMERA_PRESETS: Record<HinokiCameraMode, CameraPresetSpec> = {
  counter_theater: {
    id: 'counter_theater',
    position: { x: -1.65, y: 2.68, z: 5.38 },
    target: { x: 0.35, y: 0.84, z: -0.32 },
    fov: 43,
    minPolarOffset: -0.25,
    maxPolarOffset: 0.35,
    maxAzimuthOffset: 0.65,
  },
  seat7_pov: {
    id: 'seat7_pov',
    position: { x: 0.65, y: 1.34, z: 1.22 },
    target: { x: 0.55, y: 0.95, z: -0.58 },
    fov: 41,
    minPolarOffset: -0.18,
    maxPolarOffset: 0.22,
    maxAzimuthOffset: 0.45,
  },
  macro_nigiri: {
    id: 'macro_nigiri',
    position: { x: 0.98, y: 1.15, z: 0.69 },
    target: { x: 0.65, y: 0.99, z: 0.28 },
    fov: 32,
    minPolarOffset: -0.14,
    maxPolarOffset: 0.28,
    maxAzimuthOffset: 0.85,
  },
};

export const EDOMAE_3D_COURSES: readonly EdomaeCourseSpec[] = [
  {
    id: 'otoro_hon_maguro',
    nameEn: 'Ōtoro Hon-Maguro',
    nameVi: 'Đại Bụng Cá Ngừ Ōtoro Hon-Maguro',
    nameJp: '大間本鮪・大トロ',
    shortLabel: 'Ōtoro',
    originEn: 'Oma Strait, Aomori · 184kg Winter Bluefin',
    originVi: 'Eo Biển Oma, Aomori · Cá Ngừ Vây Xanh 184kg',
    presentationStyle: 'nigiri',
    peakAgingDay: 10,
    peakImpMgPer100g: 344,
    baseImpMgPer100g: 162,
    baseTenderness: 64,
    maxTenderness: 98,
    freshColorRgb: [224, 114, 118],
    peakColorRgb: [192, 68, 76],
    agedColorRgb: [148, 46, 54],
    marblingColorHex: '#F9EAE2',
    baseMarbling: 0.56,
    peakMarbling: 0.92,
    fatRichness: 0.95,
    searAffinity: 0.92,
    baseSakeTempC: 14,
    searedSakeTempBoostC: 28,
    sakePairingName: 'Juyondai Black Label Junmai Daiginjo',
    sakeStyleEn: 'Velvety Yamada Nishiki · Cuts marbled toro richness cleanly',
    sakeStyleVi: 'Yamada Nishiki mượt mà · Cân bằng hoàn hảo lớp mỡ vân sashi',
    craftNoteEn: 'Micro-scored kakushibōchō cuts unlock silkier lipid melt at 37°C akazu shari.',
    craftNoteVi: 'Khía ẩn kakushibōchō giúp vân mỡ đại bụng tan mịn trên cơm akazu ấm 37°C.',
  },
  {
    id: 'hokkaido_bafun_uni',
    nameEn: 'Hokkaido Bafun Uni',
    nameVi: 'Cầu Gai Đỏ Hokkaido Bafun Uni',
    nameJp: '北海道馬糞雲丹',
    shortLabel: 'Bafun Uni',
    originEn: 'Rishiri Island, Hokkaido · Wild Kombu Fed',
    originVi: 'Đảo Rishiri, Hokkaido · Nuôi Dưỡng Tảo Bẹ Kombu',
    presentationStyle: 'gunkan',
    peakAgingDay: 2,
    peakImpMgPer100g: 318,
    baseImpMgPer100g: 296,
    baseTenderness: 92,
    maxTenderness: 99,
    freshColorRgb: [238, 134, 34],
    peakColorRgb: [232, 118, 26],
    agedColorRgb: [194, 88, 22],
    marblingColorHex: '#FFD27A',
    baseMarbling: 0.34,
    peakMarbling: 0.48,
    fatRichness: 0.74,
    searAffinity: 0.65,
    baseSakeTempC: 8,
    searedSakeTempBoostC: 12,
    sakePairingName: 'Aramasa No.6 X-Type Kimoto',
    sakeStyleEn: 'Crystalline Hanabie chill · Amplifies sweet kelp custard finish',
    sakeStyleVi: 'Ướp lạnh Hanabie tinh khiết · Nâng vị ngọt béo đại dương của cầu gai',
    craftNoteEn: 'Cradled in crisp Ariake first-harvest toasted nori with brushed nikiri mist.',
    craftNoteVi: 'Ôm trọn trong rong biển Ariake nướng giòn vụ đầu cùng chút sương tương nikiri.',
  },
  {
    id: 'nodoguro_aburi',
    nameEn: 'Nodoguro Aburi',
    nameVi: 'Cá Mắt Đen Nodoguro Nướng Than',
    nameJp: '対馬紅瞳・炙り',
    shortLabel: 'Nodoguro',
    originEn: 'Tsushima Strait, Nagasaki · Beni-Hitomi Line Caught',
    originVi: 'Eo Biển Tsushima, Nagasaki · Câu Dây Đơn Beni-Hitomi',
    presentationStyle: 'nigiri',
    peakAgingDay: 7,
    peakImpMgPer100g: 288,
    baseImpMgPer100g: 158,
    baseTenderness: 68,
    maxTenderness: 95,
    freshColorRgb: [238, 212, 202],
    peakColorRgb: [228, 192, 178],
    agedColorRgb: [204, 162, 146],
    marblingColorHex: '#FFF5EC',
    baseMarbling: 0.48,
    peakMarbling: 0.84,
    fatRichness: 0.9,
    searAffinity: 1.0,
    baseSakeTempC: 18,
    searedSakeTempBoostC: 19,
    sakePairingName: 'Kokuryu Ishidaya Aged Junmai Daiginjo',
    sakeStyleEn: 'Warm Nurukan lift · Harmonizes blistered skin oil & white charcoal smoke',
    sakeStyleVi: 'Nhiệt độ Nurukan ấm áp · Hòa quyện hương da cá nướng than trắng',
    craftNoteEn: 'Direct kiss of glowing Kishu binchōtan renders subcutaneous fat into smoky nectar.',
    craftNoteVi: 'Chạm trực tiếp than trắng Kishu binchōtan đánh thức lớp dầu dưới da thơm lừng.',
  },
  {
    id: 'kohada_edomae',
    nameEn: 'Kohada Edomae',
    nameVi: 'Cá Trích Bạc Kohada Edomae',
    nameJp: '天草小肌・江戸前',
    shortLabel: 'Kohada',
    originEn: 'Amakusa, Kumamoto · Sea-Salt & Akazu Shime Cure',
    originVi: 'Amakusa, Kumamoto · Muối Biển & Dầm Giấm Đỏ Akazu',
    presentationStyle: 'nigiri',
    peakAgingDay: 4,
    peakImpMgPer100g: 242,
    baseImpMgPer100g: 148,
    baseTenderness: 62,
    maxTenderness: 91,
    freshColorRgb: [164, 184, 196],
    peakColorRgb: [148, 170, 184],
    agedColorRgb: [126, 144, 158],
    marblingColorHex: '#E8F0F5',
    baseMarbling: 0.28,
    peakMarbling: 0.52,
    fatRichness: 0.46,
    searAffinity: 0.72,
    baseSakeTempC: 12,
    searedSakeTempBoostC: 22,
    sakePairingName: 'Tedorigawa Yamahai Daiginjo',
    sakeStyleEn: 'Crisp Suzubie mineral dryness · Mirrors silver-skin shime brightness',
    sakeStyleVi: 'Vị khô khoáng Suzubie sắc nét · Tôn vinh lớp da bạc ủ giấm Edomae',
    craftNoteEn: 'Benchmark of every Edomae master: precise salt-vinegar equilibrium & diamond score.',
    craftNoteVi: 'Thước đo bản lĩnh nghệ nhân Edomae: độ cân bằng muối giấm và đường khía kim cương.',
  },
] as const;

export function getHinokiSeatById(seatId: HinokiSeatId): HinokiSeatSpec {
  const found = HINOKI_14_SEATS.find((seat) => seat.id === seatId);
  return found ?? HINOKI_14_SEATS[6]!;
}

export function getEdomaeCourseById(courseId: EdomaeCourseId): EdomaeCourseSpec {
  const found = EDOMAE_3D_COURSES.find((c) => c.id === courseId);
  return found ?? EDOMAE_3D_COURSES[0]!;
}

export function mapLegacySeatToHinokiSeats(legacySeatId: string): HinokiSeatId[] {
  if (legacySeatId === 'TATAMI') {
    return ['S11', 'S12', 'S13', 'S14'];
  }
  const match = HINOKI_14_SEATS.find((s) => s.legacySeatId === legacySeatId);
  return match ? [match.id] : [];
}

/**
 * Derives reserved seats along S01..S14 from v3.0 wave occupancy + any live 3D counter locks.
 */
export function deriveReservedHinokiSeats(
  legacyOccupiedIds: readonly string[],
  extraLockedSeats: readonly HinokiSeatId[] = []
): HinokiSeatId[] {
  const reserved = new Set<HinokiSeatId>();
  for (const legacyId of legacyOccupiedIds) {
    for (const mapped of mapLegacySeatToHinokiSeats(legacyId)) {
      reserved.add(mapped);
    }
  }
  for (const extra of extraLockedSeats) {
    reserved.add(extra);
  }
  return HINOKI_SEAT_IDS.filter((id) => reserved.has(id));
}

export function getHinokiSeatStatuses(
  reservedSeatIds: readonly HinokiSeatId[],
  selectedSeatIds: readonly HinokiSeatId[]
): HinokiSeatSnapshot[] {
  const reservedSet = new Set(reservedSeatIds);
  const selectedSet = new Set(selectedSeatIds);

  return HINOKI_14_SEATS.map((seat) => {
    let status: HinokiSeatStatus = 'Available';
    if (reservedSet.has(seat.id)) {
      status = 'Reserved';
    } else if (selectedSet.has(seat.id)) {
      status = 'Selected';
    }
    return { seat, status };
  });
}

function seatIndex(seatId: HinokiSeatId): number {
  return HINOKI_SEAT_IDS.indexOf(seatId);
}

export function areHinokiSeatsContiguous(seatIds: readonly HinokiSeatId[]): boolean {
  if (seatIds.length <= 1) return true;
  const indices = seatIds.map(seatIndex).filter((i) => i >= 0);
  if (indices.length !== seatIds.length) return false;
  indices.sort((a, b) => a - b);
  for (let i = 1; i < indices.length; i += 1) {
    if (indices[i]! - indices[i - 1]! !== 1) {
      return false;
    }
  }
  return true;
}

/**
 * Anti-Orphan Gap detector for the 14-seat L-shaped Hinoki counter (S01..S14).
 * Returns any isolated 1-seat available gap touching the candidate seats.
 */
export function findOrphanGapSeats(
  candidateSeatIds: readonly HinokiSeatId[],
  reservedSeatIds: readonly HinokiSeatId[]
): HinokiSeatId[] {
  if (candidateSeatIds.length === 0) return [];
  const taken = new Set<HinokiSeatId>([...reservedSeatIds, ...candidateSeatIds]);
  const candidateSet = new Set<HinokiSeatId>(candidateSeatIds);
  const orphans: HinokiSeatId[] = [];

  for (let i = 0; i < HINOKI_SEAT_IDS.length; i += 1) {
    const id = HINOKI_SEAT_IDS[i]!;
    if (taken.has(id)) continue;

    const prevId = i > 0 ? HINOKI_SEAT_IDS[i - 1] : undefined;
    const nextId = i < HINOKI_SEAT_IDS.length - 1 ? HINOKI_SEAT_IDS[i + 1] : undefined;

    const prevBlocked = prevId === undefined || taken.has(prevId);
    const nextBlocked = nextId === undefined || taken.has(nextId);

    const touchesCandidate =
      (prevId !== undefined && candidateSet.has(prevId)) ||
      (nextId !== undefined && candidateSet.has(nextId));

    if (prevBlocked && nextBlocked && touchesCandidate) {
      orphans.push(id);
    }
  }

  return orphans;
}

/**
 * Finds the highest-sightline contiguous block of `size` seats that leaves ZERO orphan gaps.
 */
export function suggestOrphanFreeSeats(
  size: number,
  reservedSeatIds: readonly HinokiSeatId[]
): HinokiSeatId[] {
  const clampedSize = Math.max(1, Math.min(4, Math.round(size)));
  const reservedSet = new Set(reservedSeatIds);

  let bestNoOrphan: HinokiSeatId[] = [];
  let bestNoOrphanScore = -1;
  let fallbackBlock: HinokiSeatId[] = [];
  let fallbackScore = -1;

  for (let start = 0; start <= HINOKI_14_SEATS.length - clampedSize; start += 1) {
    const slice = HINOKI_14_SEATS.slice(start, start + clampedSize);
    if (slice.some((s) => reservedSet.has(s.id))) continue;

    const ids = slice.map((s) => s.id);
    const avgSightline =
      slice.reduce((sum, s) => sum + s.chefBladeSightline, 0) / slice.length;
    const orphans = findOrphanGapSeats(ids, reservedSeatIds);

    if (orphans.length === 0 && avgSightline > bestNoOrphanScore) {
      bestNoOrphanScore = avgSightline;
      bestNoOrphan = ids;
    }
    if (avgSightline > fallbackScore) {
      fallbackScore = avgSightline;
      fallbackBlock = ids;
    }
  }

  return bestNoOrphan.length > 0 ? bestNoOrphan : fallbackBlock;
}

/**
 * Evaluates the strict Anti-Orphan Seating & 14-Seat Lock rule (matching .NET 10 409 Conflict guard).
 * Reserving pairs or single seats that leave an isolated 1-seat orphan gap when an orphan-free
 * placement exists triggers HTTP 409 Conflict with an immediate suggested alternative.
 */
export function evaluateAntiOrphanSeatRule(
  candidateSeatIds: readonly HinokiSeatId[],
  reservedSeatIds: readonly HinokiSeatId[]
): AntiOrphanEvaluation {
  if (candidateSeatIds.length === 0) {
    return {
      allowed: false,
      createsOrphanGap: false,
      orphanSeatIds: [],
      nonContiguous: false,
      reservedConflicts: [],
      suggestedAlternative: suggestOrphanFreeSeats(1, reservedSeatIds),
      httpStatus: 409,
      reasonCode: 'EMPTY_SELECTION',
      messageEn: 'Select at least one Hinoki stool along S01–S14 before locking.',
      messageVi: 'Vui lòng chọn ít nhất một ghế gỗ Hinoki từ S01–S14 trước khi khóa chỗ.',
    };
  }

  const reservedSet = new Set(reservedSeatIds);
  const conflicts = candidateSeatIds.filter((id) => reservedSet.has(id));
  if (conflicts.length > 0) {
    return {
      allowed: false,
      createsOrphanGap: false,
      orphanSeatIds: [],
      nonContiguous: false,
      reservedConflicts: conflicts,
      suggestedAlternative: suggestOrphanFreeSeats(candidateSeatIds.length, reservedSeatIds),
      httpStatus: 409,
      reasonCode: 'SEAT_ALREADY_RESERVED',
      messageEn: `409 Conflict: ${conflicts.join(', ')} already locked for this wave.`,
      messageVi: `409 Xung đột: Ghế ${conflicts.join(', ')} đã được khóa trong ca này.`,
    };
  }

  if (!areHinokiSeatsContiguous(candidateSeatIds)) {
    return {
      allowed: false,
      createsOrphanGap: false,
      orphanSeatIds: [],
      nonContiguous: true,
      reservedConflicts: [],
      suggestedAlternative: suggestOrphanFreeSeats(candidateSeatIds.length, reservedSeatIds),
      httpStatus: 409,
      reasonCode: 'NON_CONTIGUOUS_PAIR',
      messageEn: '409 Conflict: Multi-seat counter locks must occupy contiguous stools.',
      messageVi: '409 Xung đột: Đặt từ 2 ghế quầy phải chọn các ghế liền kề nhau.',
    };
  }

  const orphanSeatIds = findOrphanGapSeats(candidateSeatIds, reservedSeatIds);
  if (orphanSeatIds.length > 0) {
    const suggested = suggestOrphanFreeSeats(candidateSeatIds.length, reservedSeatIds);
    const hasBetterZeroOrphan =
      suggested.length === candidateSeatIds.length &&
      findOrphanGapSeats(suggested, reservedSeatIds).length === 0;

    if (hasBetterZeroOrphan) {
      return {
        allowed: false,
        createsOrphanGap: true,
        orphanSeatIds,
        nonContiguous: false,
        reservedConflicts: [],
        suggestedAlternative: suggested,
        httpStatus: 409,
        reasonCode: 'ORPHAN_GAP_BLOCKED',
        messageEn: `409 Anti-Orphan Guard: Leaves isolated seat ${orphanSeatIds.join(', ')}. Shift to ${suggested.join(' + ')}.`,
        messageVi: `409 Chống Ghế Lẻ: Để trống lẻ ghế ${orphanSeatIds.join(', ')}. Gợi ý dời sang ${suggested.join(' + ')}.`,
      };
    }
  }

  return {
    allowed: true,
    createsOrphanGap: orphanSeatIds.length > 0,
    orphanSeatIds,
    nonContiguous: false,
    reservedConflicts: [],
    suggestedAlternative: [...candidateSeatIds],
    httpStatus: 200,
    reasonCode: 'OK',
    messageEn: `Anti-Orphan Verified · ${candidateSeatIds.join(' + ')} ready for 14-seat lock.`,
    messageVi: `Đạt chuẩn Chống Ghế Lẻ · ${candidateSeatIds.join(' + ')} sẵn sàng khóa chỗ.`,
  };
}

/**
 * Given a clicked 3D stool (`anchorSeatId`) and party size (1 or 2), returns the candidate
 * seat block. For pairs, chooses the adjacent open stool that avoids orphan gaps first.
 */
export function selectSeatPairForAnchor(
  anchorSeatId: HinokiSeatId,
  partyMode: 1 | 2,
  reservedSeatIds: readonly HinokiSeatId[]
): HinokiSeatId[] {
  const reservedSet = new Set(reservedSeatIds);
  if (partyMode === 1 || reservedSet.has(anchorSeatId)) {
    return [anchorSeatId];
  }

  const idx = seatIndex(anchorSeatId);
  const candidates: HinokiSeatId[][] = [];

  if (idx > 0) {
    const leftId = HINOKI_SEAT_IDS[idx - 1]!;
    if (!reservedSet.has(leftId)) {
      candidates.push([leftId, anchorSeatId]);
    }
  }
  if (idx < HINOKI_SEAT_IDS.length - 1) {
    const rightId = HINOKI_SEAT_IDS[idx + 1]!;
    if (!reservedSet.has(rightId)) {
      candidates.push([anchorSeatId, rightId]);
    }
  }

  if (candidates.length === 0) {
    return [anchorSeatId];
  }

  candidates.sort((a, b) => {
    const orphansA = findOrphanGapSeats(a, reservedSeatIds).length;
    const orphansB = findOrphanGapSeats(b, reservedSeatIds).length;
    if (orphansA !== orphansB) return orphansA - orphansB;

    const sightA = a.reduce((sum, id) => sum + getHinokiSeatById(id).chefBladeSightline, 0);
    const sightB = b.reduce((sum, id) => sum + getHinokiSeatById(id).chefBladeSightline, 0);
    return sightB - sightA;
  });

  return candidates[0]!;
}

/**
 * Attempts a deterministic 14-seat optimistic lock (HTTP 200 vs 409 Conflict).
 */
export function attemptLockHinokiSeat(
  candidateSeatIds: readonly HinokiSeatId[],
  reservedSeatIds: readonly HinokiSeatId[]
): SeatLockAttemptResult {
  const evaluation = evaluateAntiOrphanSeatRule(candidateSeatIds, reservedSeatIds);
  if (evaluation.httpStatus === 200) {
    return {
      httpStatus: 200,
      lockedSeatIds: [...candidateSeatIds],
      attemptedSeatIds: [...candidateSeatIds],
      evaluation,
    };
  }
  return {
    httpStatus: 409,
    lockedSeatIds: [],
    attemptedSeatIds: [...candidateSeatIds],
    evaluation,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function lerpRgbHex(
  c1: readonly [number, number, number],
  c2: readonly [number, number, number],
  t: number
): string {
  return rgbToHex(lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t));
}

export function classifySakeTemperature(tempC: number): {
  jp: string;
  labelEn: string;
  labelVi: string;
} {
  if (tempC <= 10) {
    return { jp: '花冷え', labelEn: 'Hana-bie · Crisp Chill', labelVi: 'Hana-bie · Lạnh Hoa Đào' };
  }
  if (tempC <= 15) {
    return { jp: '涼冷え', labelEn: 'Suzu-bie · Cool Cellar', labelVi: 'Suzu-bie · Mát Hầm Sake' };
  }
  if (tempC <= 26) {
    return { jp: '冷や', labelEn: 'Hiya · Ambient Silk', labelVi: 'Hiya · Nhiệt Độ Phòng' };
  }
  if (tempC <= 42) {
    return { jp: 'ぬる燗', labelEn: 'Nurukan · Gentle Warmth', labelVi: 'Nurukan · Ấm Dịu' };
  }
  return { jp: '上燗', labelEn: 'Jōkan · Rich Warmth', labelVi: 'Jōkan · Ấm Sâu' };
}

/**
 * Procedural Edomae Course & Jukusei Dry-Aging Chemistry Engine.
 * Models ATP -> IMP Inosinate Umami conversion across Day 1..14, collagen tenderness,
 * optimal Sake serving temperature, color/marbling shift, and Binchōtan charcoal sear crust.
 */
export function computeJukuseiCourseState(
  courseId: EdomaeCourseId,
  agingDay: number,
  searProgress: number
): JukuseiCourseState {
  const course = getEdomaeCourseById(courseId);
  const clampedDay = clamp(Math.round(agingDay * 10) / 10, JUKUSEI_3D_MIN_DAY, JUKUSEI_3D_MAX_DAY);
  const clampedSear = clamp(searProgress, 0, 1);

  // Asymmetric Gaussian enzymatic IMP conversion curve
  const delta = clampedDay - course.peakAgingDay;
  const sigma = delta <= 0 ? Math.max(2.2, course.peakAgingDay * 0.52) : Math.max(3.6, (16 - course.peakAgingDay) * 0.72);
  const peakFactor = Math.exp(-(delta * delta) / (2 * sigma * sigma));

  // Binchōtan Maillard sear adds concentrated roasted nucleotide umami lift
  const maillardBoost = 1 + clampedSear * (0.04 + course.searAffinity * 0.08);
  const rawImp =
    (course.baseImpMgPer100g + (course.peakImpMgPer100g - course.baseImpMgPer100g) * peakFactor) *
    maillardBoost;
  const impMgPer100g = Math.round(rawImp);
  const umamiScore = Math.round(clamp((impMgPer100g / 375) * 100, 35, 100));

  // Tenderness rises monotonically as rigor mortis resolves & moisture concentrates
  const dayNorm = (clampedDay - JUKUSEI_3D_MIN_DAY) / (JUKUSEI_3D_MAX_DAY - JUKUSEI_3D_MIN_DAY);
  const tendernessCurve = 1 - Math.exp(-3.1 * dayNorm);
  const searSoftening = clampedSear * 2.5 * course.fatRichness;
  const tendernessScore = Math.round(
    clamp(
      course.baseTenderness + (course.maxTenderness - course.baseTenderness) * tendernessCurve + searSoftening,
      course.baseTenderness,
      99
    )
  );

  // Optimal Sake temperature lifts with aging lipid concentration + Binchōtan thermal warmth
  const agingTempLift = peakFactor * 4 + dayNorm * 3 * course.fatRichness;
  const searTempLift = clampedSear * course.searedSakeTempBoostC * course.searAffinity;
  const optimalSakeTempC = Math.round(clamp(course.baseSakeTempC + agingTempLift + searTempLift, 6, 48));
  const tempClass = classifySakeTemperature(optimalSakeTempC);

  // Maturation phase classification
  let maturationPhase: JukuseiMaturationPhase;
  let phaseLabelEn: string;
  let phaseLabelVi: string;

  if (clampedDay <= Math.max(1.5, course.peakAgingDay - 5)) {
    maturationPhase = 'FRESH_RIGOR';
    phaseLabelEn = 'Fresh Rigor · Crisp Snap';
    phaseLabelVi = 'Tươi Mới · Kết Cấu Giòn';
  } else if (Math.abs(clampedDay - course.peakAgingDay) <= 1.8) {
    maturationPhase = 'PEAK_UMAMI';
    phaseLabelEn = 'Peak Umami · Shun Window';
    phaseLabelVi = 'Đỉnh Umami · Khung Vàng Shun';
  } else if (clampedDay < course.peakAgingDay) {
    maturationPhase = 'DEVELOPING';
    phaseLabelEn = 'Developing IMP · Silk Softening';
    phaseLabelVi = 'Tích Lũy IMP · Mềm Dần';
  } else {
    maturationPhase = 'CONCENTRATED';
    phaseLabelEn = 'Concentrated · Deep Dry-Age';
    phaseLabelVi = 'Cô Đọng · Ủ Khô Chuyên Sâu';
  }

  // Visual color interpolation: Fresh -> Peak -> Aged
  let baseColorHex: string;
  if (clampedDay <= course.peakAgingDay) {
    const t = course.peakAgingDay <= 1 ? 1 : (clampedDay - 1) / (course.peakAgingDay - 1);
    baseColorHex = lerpRgbHex(course.freshColorRgb, course.peakColorRgb, t);
  } else {
    const span = Math.max(1, JUKUSEI_3D_MAX_DAY - course.peakAgingDay);
    const t = (clampedDay - course.peakAgingDay) / span;
    baseColorHex = lerpRgbHex(course.peakColorRgb, course.agedColorRgb, t);
  }

  // Marbling intensity peaks near peakAgingDay and slightly melts into glossy glaze when seared
  const marblingIntensity = Number(
    clamp(
      lerp(course.baseMarbling, course.peakMarbling, Math.min(1, peakFactor * 0.85 + dayNorm * 0.25)) *
        (1 - clampedSear * 0.22),
      0.15,
      1
    ).toFixed(3)
  );

  // Surface roughness: fresh is slightly wet, peak aged has satin sheen, sear crisps caramel matte
  const baseRoughness = lerp(0.32, 0.18, peakFactor);
  const sheenRoughness = Number(
    clamp(baseRoughness + clampedSear * 0.24 * course.searAffinity, 0.14, 0.68).toFixed(3)
  );

  const searCharIntensity = Number((clampedSear * (0.65 + 0.35 * course.searAffinity)).toFixed(3));
  const crustCaramelizationPct = Math.round(clamp(searCharIntensity * 100, 0, 100));
  const surfaceTempC = Math.round(14 + dayNorm * 2 + clampedSear * (138 + 42 * course.searAffinity));
  const emberBurstEnergy = Number(
    clamp(clampedSear > 0 ? 0.35 + clampedSear * 0.65 * course.searAffinity : 0, 0, 1).toFixed(3)
  );
  const smokeEmissionRate = Number(
    clamp(clampedSear > 0 ? 0.25 + clampedSear * 0.75 * course.fatRichness : 0, 0, 1).toFixed(3)
  );

  return {
    course,
    agingDay: clampedDay,
    searProgress: clampedSear,
    impMgPer100g,
    umamiScore,
    tendernessScore,
    optimalSakeTempC,
    sakeTempGradeJp: tempClass.jp,
    sakeTempLabelEn: tempClass.labelEn,
    sakeTempLabelVi: tempClass.labelVi,
    maturationPhase,
    phaseLabelEn,
    phaseLabelVi,
    visuals: {
      baseColorHex,
      marblingColorHex: course.marblingColorHex,
      marblingIntensity,
      sheenRoughness,
      searCharIntensity,
      crustCaramelizationPct,
      surfaceTempC,
      emberBurstEnergy,
      smokeEmissionRate,
      presentationStyle: course.presentationStyle,
    },
  };
}

/**
 * Deterministic seeded PRNG (Mulberry32) for reproducible Binchōtan ember burst physics.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function spawnBinchotanEmberBurst(
  seed: number,
  count: number,
  origin: Vec3
): EmberParticleState[] {
  const rand = mulberry32(seed);
  const clampedCount = Math.max(0, Math.min(300, Math.round(count)));
  const particles: EmberParticleState[] = [];

  for (let i = 0; i < clampedCount; i += 1) {
    const angle = rand() * Math.PI * 2;
    const radius = rand() * 0.095;
    const radialSpeed = 0.08 + rand() * 0.28;
    const upwardSpeed = 0.28 + rand() * 0.56;

    particles.push({
      x: origin.x + Math.cos(angle) * radius,
      y: origin.y + 0.045 + rand() * 0.04,
      z: origin.z + Math.sin(angle) * radius * 0.68,
      vx: Math.cos(angle) * radialSpeed,
      vy: upwardSpeed,
      vz: Math.sin(angle) * radialSpeed,
      age: 0,
      maxAge: 0.75 + rand() * 1.15,
      heat: 0.85 + rand() * 0.15,
      size: 0.008 + rand() * 0.015,
    });
  }

  return particles;
}

export function stepEmberParticle(
  particle: EmberParticleState,
  dt: number,
  convectionDriftX = 0.04
): EmberParticleState {
  const clampedDt = clamp(dt, 0, 0.1);
  const nextAge = particle.age + clampedDt;
  const lifeRatio = clamp(nextAge / Math.max(0.05, particle.maxAge), 0, 1);

  // Air drag + gentle upward thermal buoyancy initially, cooling to slight settle
  const drag = Math.exp(-1.85 * clampedDt);
  const buoyancy = (1 - lifeRatio * 1.15) * 0.42;
  const swirl = Math.sin(nextAge * 9.5 + particle.x * 24) * 0.16;

  const vx = (particle.vx + (convectionDriftX + swirl) * clampedDt) * drag;
  const vy = (particle.vy + buoyancy * clampedDt) * drag;
  const vz = (particle.vz + Math.cos(nextAge * 8.2 + particle.z * 20) * 0.12 * clampedDt) * drag;

  return {
    ...particle,
    x: particle.x + vx * clampedDt,
    y: particle.y + vy * clampedDt,
    z: particle.z + vz * clampedDt,
    vx,
    vy,
    vz,
    age: nextAge,
    heat: Number(clamp(1 - Math.pow(lifeRatio, 1.35), 0, 1).toFixed(4)),
  };
}
