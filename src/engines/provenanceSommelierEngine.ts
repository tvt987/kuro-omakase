export type SeasonalNetaId =
  | 'oma_hon_maguro_otoro'
  | 'hokkaido_bafun_uni'
  | 'toyama_shiro_ebi'
  | 'awaji_nodoguro'
  | 'kyushu_kuruma_ebi'
  | 'shizuoka_kinmedai';

export type ColdChainStatus =
  | 'OPTIMAL_COLD_CHAIN'
  | 'ICE_CRYSTAL_RISK'
  | 'ELEVATED_WATCH'
  | 'COLD_CHAIN_BREACH';

export type JukuseiWindowStatus = 'EARLY_MATURATION' | 'PEAK_SHUN_WINDOW' | 'PAST_PEAK';

export type BeveragePairingMode = 'artisanal_sake' | 'rare_japanese_tea';

export type BuyoutMenuTierId = 'tsuki' | 'kaiseki' | 'imperial_oma';

export type BuyoutPairingTierId =
  | 'none'
  | 'rare_tea_flight'
  | 'artisanal_sake_flight'
  | 'grand_cru_cellar_flight';

export type CellarBottleId =
  | 'juyondai_ryusen'
  | 'krug_clos_du_mesnil'
  | 'aramasa_ikoku_oak'
  | 'uji_gyokuro_vintage_tin';

export interface CourseChemicalProfile {
  fatRichness: number; // 0-100
  umamiIntensity: number; // 0-100
  brineDelicacy: number; // 0-100
  smokeChar: number; // 0-100
}

export interface SeasonalNetaSpec {
  id: SeasonalNetaId;
  nameEn: string;
  nameVi: string;
  nameJp: string;
  harvestRegionEn: string;
  harvestRegionVi: string;
  portCoordinates: string;
  mapX: number;
  mapY: number;
  hoursSinceAuction: number;
  coreTempC: number;
  vesselMethodEn: string;
  vesselMethodVi: string;
  baseUmami: number;
  peakUmami: number;
  peakUmamiDay: number;
  peakWindowStart: number;
  peakWindowEnd: number;
  riseSigma: number;
  decaySigma: number;
  initialFirmness: number;
  softeningRate: number;
  defaultProfile: CourseChemicalProfile;
  agingNoteEn: string;
  agingNoteVi: string;
}

export interface JukuseiCurvePoint {
  day: number;
  inosinateUmami: number;
  textureFirmness: number;
  windowStatus: JukuseiWindowStatus;
}

export interface JukuseiEvaluation {
  neta: SeasonalNetaSpec;
  selectedDay: number;
  coldChainStatus: ColdChainStatus;
  activePoint: JukuseiCurvePoint;
  peakUmamiDay: number;
  peakUmamiValue: number;
  peakWindowStart: number;
  peakWindowEnd: number;
  points: JukuseiCurvePoint[];
}

export interface SommelierBottleSpec {
  id: string;
  name: string;
  breweryOrEstate: string;
  region: string;
  beverageMode: BeveragePairingMode;
  nihonshuDo: number; // SMV for sake; Dryness Equivalent Index for zero-proof tea
  acidity: number; // 1.0 - 2.2
  seimaibuaiPercent: number | null; // Rice polishing ratio % for sake; null for tea
  teaCraftMetric: string | null; // Shading/harvest craft metric for tea
  abvPercent: number;
  baseTempC: number; // 5 - 50
  targetProfile: CourseChemicalProfile;
  tastingFocusEn: string;
  tastingFocusVi: string;
}

export interface TempGradeInfo {
  romaji: string;
  kanji: string;
  labelEn: string;
  labelVi: string;
}

export interface SommelierPairingMatch {
  bottle: SommelierBottleSpec;
  compatibilityScore: number; // 0-100
  servingTempC: number; // 5-50
  tempGrade: TempGradeInfo;
  nihonshuDo: number;
  acidity: number;
  seimaibuaiPercent: number | null;
  abvPercent: number;
  rationaleEn: string;
  rationaleVi: string;
}

export interface ChemicalPairingResult {
  beverageMode: BeveragePairingMode;
  courseProfile: CourseChemicalProfile;
  recommended: SommelierPairingMatch;
  rankedMatches: SommelierPairingMatch[];
}

export interface BuyoutMenuTierSpec {
  id: BuyoutMenuTierId;
  nameEn: string;
  nameVi: string;
  kanji: string;
  courseCount: number;
  pricePerGuestVnd: number;
  highlightEn: string;
  highlightVi: string;
}

export interface BuyoutPairingTierSpec {
  id: BuyoutPairingTierId;
  nameEn: string;
  nameVi: string;
  pricePerGuestVnd: number;
  isZeroProof: boolean;
}

export interface CellarBottleSpec {
  id: CellarBottleId;
  name: string;
  origin: string;
  vintageOrLot: string;
  priceVnd: number;
  isZeroProof: boolean;
}

export interface PrivateBuyoutInput {
  guestCount: number; // 6-12
  menuTierId: BuyoutMenuTierId;
  pairingTierId: BuyoutPairingTierId;
  cellarQuantities: Partial<Record<CellarBottleId, number>>;
}

export interface PrivateBuyoutBreakdown {
  guestCount: number;
  menuTier: BuyoutMenuTierSpec;
  pairingTier: BuyoutPairingTierSpec;
  selectedCellarBottles: Array<{
    bottle: CellarBottleSpec;
    quantity: number;
    subtotalVnd: number;
  }>;
  menuSubtotalVnd: number;
  pairingSubtotalVnd: number;
  cellarSubtotalVnd: number;
  netSubtotalVnd: number;
  serviceChargeRate: number;
  serviceChargeVnd: number;
  vatRate: number;
  vatVnd: number;
  grandTotalVnd: number;
  grandTotalUsd: number;
  depositRate: number;
  deposit30PercentVnd: number;
  deposit30PercentUsd: number;
  balanceDueVnd: number;
  perGuestEffectiveVnd: number;
}

export const COLD_CHAIN_MIN_OPTIMAL_C = 0.4;
export const COLD_CHAIN_MAX_OPTIMAL_C = 1.8;
export const JUKUSEI_MIN_DAY = 1;
export const JUKUSEI_MAX_DAY = 14;

export const BUYOUT_MIN_GUESTS = 6;
export const BUYOUT_MAX_GUESTS = 12;
export const BUYOUT_SERVICE_CHARGE_RATE = 0.10;
export const BUYOUT_VAT_RATE = 0.08;
export const BUYOUT_DEPOSIT_RATE = 0.30;
export const BUYOUT_VND_PER_USD = 25_000;

export const COLD_CHAIN_TRANSIT_HUBS = {
  toyosu: {
    id: 'toyosu_tokyo',
    labelEn: 'Toyosu Auction Tokyo',
    labelVi: 'Đấu Giá Toyosu Tokyo',
    code: 'TYO-05:30',
    coords: '35.64°N · 139.78°E',
    x: 668,
    y: 204,
  },
  tanSonNhat: {
    id: 'sgn_cold_cargo',
    labelEn: 'Tan Son Nhat Cold-Cargo',
    labelVi: 'Kho Lạnh Tân Sơn Nhất',
    code: 'SGN-CARGO',
    coords: '10.82°N · 106.66°E',
    x: 248,
    y: 332,
  },
  kuroCounter: {
    id: 'kuro_hinoki_saigon',
    labelEn: 'Kuro Hinoki Counter Saigon',
    labelVi: 'Quầy Hinoki Kuro Sài Gòn',
    code: 'D1-HINOKI',
    coords: '10.78°N · 106.70°E',
    x: 108,
    y: 362,
  },
} as const;

export const SEASONAL_NETA_CATALOG: readonly SeasonalNetaSpec[] = [
  {
    id: 'oma_hon_maguro_otoro',
    nameEn: 'Oma Hon-Maguro Otoro',
    nameVi: 'Đại Bụng Cá Ngừ Oma Hon-Maguro',
    nameJp: '大間本鮪・大トロ',
    harvestRegionEn: 'Oma Strait, Aomori',
    harvestRegionVi: 'Eo Biển Oma, Aomori',
    portCoordinates: '41.53°N · 140.91°E',
    mapX: 682,
    mapY: 118,
    hoursSinceAuction: 18,
    coreTempC: 0.6,
    vesselMethodEn: 'Single-line pole caught · Ikejime neural spike',
    vesselMethodVi: 'Câu dây đơn thủ công · Xử lý Ikejime tức thì',
    baseUmami: 54,
    peakUmami: 99,
    peakUmamiDay: 11,
    peakWindowStart: 9,
    peakWindowEnd: 12,
    riseSigma: 3.8,
    decaySigma: 3.1,
    initialFirmness: 92,
    softeningRate: 0.085,
    defaultProfile: { fatRichness: 94, umamiIntensity: 96, brineDelicacy: 34, smokeChar: 62 },
    agingNoteEn:
      'High-lipid winter bluefin belly requires 9–12 days wrapped in cedar-linen inside our 0.6°C aging locker to convert ATP into velvet inosinate umami.',
    agingNoteVi:
      'Phần đại bụng giàu mỡ mùa đông cần ủ 9–12 ngày trong vải tuyết tùng ở 0.6°C để enzym chuyển hóa trọn vẹn ATP thành vị ngọt Inosinate mượt như nhung.',
  },
  {
    id: 'hokkaido_bafun_uni',
    nameEn: 'Hokkaido Bafun Uni',
    nameVi: 'Cầu Gai Đỏ Hokkaido Bafun Uni',
    nameJp: '利尻馬糞雲丹',
    harvestRegionEn: 'Rishiri, Hokkaido',
    harvestRegionVi: 'Đảo Rishiri, Hokkaido',
    portCoordinates: '45.18°N · 141.24°E',
    mapX: 716,
    mapY: 64,
    hoursSinceAuction: 14,
    coreTempC: 0.8,
    vesselMethodEn: 'Kelp-fed cold-water harvest · Saltwater tray pack',
    vesselMethodVi: 'Khai thác vùng tảo Rishiri · Đóng khay nước biển lạnh',
    baseUmami: 86,
    peakUmami: 98,
    peakUmamiDay: 2,
    peakWindowStart: 1,
    peakWindowEnd: 3,
    riseSigma: 1.4,
    decaySigma: 2.3,
    initialFirmness: 76,
    softeningRate: 0.165,
    defaultProfile: { fatRichness: 78, umamiIntensity: 98, brineDelicacy: 86, smokeChar: 15 },
    agingNoteEn:
      'Rishiri kelp-fed tongues peak within 24–72 hours of Toyosu wooden-box grading before delicate cell walls begin weeping moisture.',
    agingNoteVi:
      'Lưỡi cầu gai ăn tảo bẹ Rishiri đạt đỉnh mỹ vị trong vòng 24–72 giờ sau đấu giá trước khi màng tế bào mỏng bắt đầu mềm rã.',
  },
  {
    id: 'toyama_shiro_ebi',
    nameEn: 'Toyama Shiro Ebi',
    nameVi: 'Tôm Pha Lê Toyama Shiro Ebi',
    nameJp: '富山白海老',
    harvestRegionEn: 'Toyama Bay',
    harvestRegionVi: 'Vịnh Toyama',
    portCoordinates: '36.85°N · 137.21°E',
    mapX: 612,
    mapY: 182,
    hoursSinceAuction: 15,
    coreTempC: 0.5,
    vesselMethodEn: 'Deep-canyon dawn trawl · Hand-peeled at 1°C',
    vesselMethodVi: 'Đánh bắt rạng sáng vịnh sâu · Bóc vỏ tay ở 1°C',
    baseUmami: 72,
    peakUmami: 86,
    peakUmamiDay: 2,
    peakWindowStart: 1,
    peakWindowEnd: 3,
    riseSigma: 1.5,
    decaySigma: 2.4,
    initialFirmness: 84,
    softeningRate: 0.155,
    defaultProfile: { fatRichness: 28, umamiIntensity: 74, brineDelicacy: 92, smokeChar: 10 },
    agingNoteEn:
      'Translucent glass shrimp briefly rested on Rishiri kombu for 24–48 hours concentrates crystalline glycine sweetness while retaining snap.',
    agingNoteVi:
      'Tôm pha lê ủ ngắn 24–48 giờ trên lá kombu Rishiri giúp cô đọng vị ngọt glycine thanh khiết mà vẫn giữ độ giòn trong suốt.',
  },
  {
    id: 'awaji_nodoguro',
    nameEn: 'Awaji Nodoguro',
    nameVi: 'Cá Hắc Hầu Awaji Nodoguro',
    nameJp: '淡路島喉黒',
    harvestRegionEn: 'Awaji Island',
    harvestRegionVi: 'Đảo Awaji, Hyogo',
    portCoordinates: '34.38°N · 134.84°E',
    mapX: 556,
    mapY: 222,
    hoursSinceAuction: 19,
    coreTempC: 1.1,
    vesselMethodEn: 'Seto Inland line catch · Shinkei-jime spinal wire',
    vesselMethodVi: 'Câu dây vùng biển Seto · Rút tủy Shinkei-jime',
    baseUmami: 62,
    peakUmami: 95,
    peakUmamiDay: 6,
    peakWindowStart: 5,
    peakWindowEnd: 8,
    riseSigma: 2.8,
    decaySigma: 2.9,
    initialFirmness: 88,
    softeningRate: 0.105,
    defaultProfile: { fatRichness: 88, umamiIntensity: 88, brineDelicacy: 48, smokeChar: 84 },
    agingNoteEn:
      'Known as white-fleshed toro, Awaji Nodoguro peaks on Days 5–8 before Kishu binchotan searing unlocks its smoky subcutaneous oil.',
    agingNoteVi:
      'Được mệnh danh là toro thịt trắng, Nodoguro đảo Awaji đạt đỉnh vào ngày 5–8 trước khi áp than trắng Kishu đánh thức lớp mỡ thơm.',
  },
  {
    id: 'kyushu_kuruma_ebi',
    nameEn: 'Kyushu Kuruma Ebi',
    nameVi: 'Tôm Hoàng Đế Kyushu Kuruma Ebi',
    nameJp: '天草車海老',
    harvestRegionEn: 'Amakusa, Kyushu',
    harvestRegionVi: 'Amakusa, Kyushu',
    portCoordinates: '32.46°N · 130.19°E',
    mapX: 488,
    mapY: 258,
    hoursSinceAuction: 16,
    coreTempC: 1.4,
    vesselMethodEn: 'Live oxygen-chilled sawdust transit · Poached à la minute',
    vesselMethodVi: 'Vận chuyển sống mùn cưa lạnh · Chần nóng ngay trước phục vụ',
    baseUmami: 82,
    peakUmami: 90,
    peakUmamiDay: 1,
    peakWindowStart: 1,
    peakWindowEnd: 2,
    riseSigma: 1.2,
    decaySigma: 2.2,
    initialFirmness: 95,
    softeningRate: 0.175,
    defaultProfile: { fatRichness: 36, umamiIntensity: 80, brineDelicacy: 74, smokeChar: 22 },
    agingNoteEn:
      'Imperial tiger prawns must be served within 24–48 hours while live glycogen reserves convert cleanly into sweet snap upon 78°C poaching.',
    agingNoteVi:
      'Tôm hoàng đế Amakusa cần phục vụ ngay trong 24–48 giờ khi lượng glycogen sống chuyển hóa trọn vẹn thành vị ngọt giòn ở 78°C.',
  },
  {
    id: 'shizuoka_kinmedai',
    nameEn: 'Shizuoka Kinmedai',
    nameVi: 'Cá Mắt Vàng Shizuoka Kinmedai',
    nameJp: '静岡金目鯛',
    harvestRegionEn: 'Suruga Bay, Shizuoka',
    harvestRegionVi: 'Vịnh Suruga, Shizuoka',
    portCoordinates: '35.01°N · 138.49°E',
    mapX: 636,
    mapY: 218,
    hoursSinceAuction: 17,
    coreTempC: 0.9,
    vesselMethodEn: 'Deep-reef drop line · Blood-drained cold seawater',
    vesselMethodVi: 'Câu rạn sâu vịnh Suruga · Xả huyết nước biển lạnh',
    baseUmami: 60,
    peakUmami: 92,
    peakUmamiDay: 5,
    peakWindowStart: 4,
    peakWindowEnd: 7,
    riseSigma: 2.5,
    decaySigma: 3.0,
    initialFirmness: 90,
    softeningRate: 0.11,
    defaultProfile: { fatRichness: 66, umamiIntensity: 82, brineDelicacy: 58, smokeChar: 68 },
    agingNoteEn:
      'Four to seven days of humidity-controlled wet-aging softens firm deep-water fibers so aburi skin blistering balances delicate sweetness.',
    agingNoteVi:
      'Ủ ẩm 4–7 ngày giúp thớ thịt cá tầng sâu mềm mọng hài hòa cùng lớp da đỏ nướng cháy cạnh thơm dầu tự nhiên.',
  },
];

export const SOMMELIER_CATALOG: readonly SommelierBottleSpec[] = [
  // Artisanal Sake Flight (6 bottles)
  {
    id: 'juyondai_shichitare',
    name: 'Juyondai Shichitare Nijikkan Junmai Daiginjo',
    breweryOrEstate: 'Takagi Shuzo',
    region: 'Yamagata',
    beverageMode: 'artisanal_sake',
    nihonshuDo: 2.0,
    acidity: 1.3,
    seimaibuaiPercent: 35,
    teaCraftMetric: null,
    abvPercent: 15.5,
    baseTempC: 8,
    targetProfile: { fatRichness: 85, umamiIntensity: 92, brineDelicacy: 42, smokeChar: 45 },
    tastingFocusEn:
      'Silken white-melon aromatics and polished 35% Yamada Nishiki sweetness cushion rich inosinate umami without overshadowing aged fish.',
    tastingFocusVi:
      'Hương dưa lưới trắng thanh tao từ gạo Yamada Nishiki mài 35% nâng đỡ tầng vị umami sâu mà không lấn át độ tinh tế của cá ủ.',
  },
  {
    id: 'aramasa_no6_xtype',
    name: 'Aramasa No.6 X-Type Direct Press',
    breweryOrEstate: 'Aramasa Shuzo',
    region: 'Akita',
    beverageMode: 'artisanal_sake',
    nihonshuDo: -1.5,
    acidity: 1.9,
    seimaibuaiPercent: 40,
    teaCraftMetric: null,
    abvPercent: 13.0,
    baseTempC: 6,
    targetProfile: { fatRichness: 72, umamiIntensity: 80, brineDelicacy: 68, smokeChar: 30 },
    tastingFocusEn:
      'Vibrant Kyokai No.6 lactic acidity (1.9) slices effortlessly through creamy lipid texture while amplifying marine sweetness.',
    tastingFocusVi:
      'Độ chua lactic sống động (1.9) từ men Kyokai số 6 cắt ngang độ béo ngậy và khơi dậy vị ngọt thanh của hải sản tươi.',
  },
  {
    id: 'isojiman_nakadori_35',
    name: 'Isojiman Nakadori 35 Junmai Daiginjo',
    breweryOrEstate: 'Isojiman Shuzo',
    region: 'Shizuoka',
    beverageMode: 'artisanal_sake',
    nihonshuDo: 4.5,
    acidity: 1.2,
    seimaibuaiPercent: 35,
    teaCraftMetric: null,
    abvPercent: 16.0,
    baseTempC: 9,
    targetProfile: { fatRichness: 35, umamiIntensity: 75, brineDelicacy: 90, smokeChar: 18 },
    tastingFocusEn:
      'Crisp +4.5 dry Shizuoka minerality mirrors pristine shellfish brine and delicate white-flesh translucence with zero residual heaviness.',
    tastingFocusVi:
      'Độ khô khoáng đạt (+4.5 SMV) chuẩn phong cách Shizuoka đồng điệu với vị mặn biển thanh tao của giáp xác và cá thịt trắng.',
  },
  {
    id: 'kokuryu_ishidaya',
    name: 'Kokuryu Ishidaya Aged Junmai Daiginjo',
    breweryOrEstate: 'Kokuryu Shuzo',
    region: 'Fukui',
    beverageMode: 'artisanal_sake',
    nihonshuDo: 3.5,
    acidity: 1.4,
    seimaibuaiPercent: 35,
    teaCraftMetric: null,
    abvPercent: 16.0,
    baseTempC: 12,
    targetProfile: { fatRichness: 68, umamiIntensity: 90, brineDelicacy: 62, smokeChar: 55 },
    tastingFocusEn:
      'Low-temperature bottle maturation weaves silky umami depth with clean dry poise across mid-weight seared and aged courses.',
    tastingFocusVi:
      'Quá trình ủ lạnh trong chai tạo cấu trúc umami êm mượt và hậu vị khô sạch cho các món cá ủ và áp chảo vừa độ.',
  },
  {
    id: 'kenbishi_kuromatsu_yamahai',
    name: 'Kenbishi Kuromatsu Aged Yamahai',
    breweryOrEstate: 'Kenbishi Shuzo',
    region: 'Hyogo',
    beverageMode: 'artisanal_sake',
    nihonshuDo: 0.5,
    acidity: 1.8,
    seimaibuaiPercent: 70,
    teaCraftMetric: null,
    abvPercent: 17.0,
    baseTempC: 46,
    targetProfile: { fatRichness: 92, umamiIntensity: 95, brineDelicacy: 25, smokeChar: 88 },
    tastingFocusEn:
      'Warmed to Jo-kan (46°C), its 70% yamahai amino-acid density and cedar spice melt seamlessly into smoky binchotan fat.',
    tastingFocusVi:
      'Khi hâm ấm Jo-kan (46°C), mật độ axit amin cao từ gạo mài 70% hòa quyện hoàn hảo cùng lớp mỡ cháy cạnh than trắng binchotan.',
  },
  {
    id: 'tedorigawa_yamahai_daiginjo',
    name: 'Tedorigawa Yamahai Daiginjo',
    breweryOrEstate: 'Yoshidagura',
    region: 'Ishikawa',
    beverageMode: 'artisanal_sake',
    nihonshuDo: 5.0,
    acidity: 1.6,
    seimaibuaiPercent: 45,
    teaCraftMetric: null,
    abvPercent: 16.2,
    baseTempC: 42,
    targetProfile: { fatRichness: 82, umamiIntensity: 84, brineDelicacy: 48, smokeChar: 78 },
    tastingFocusEn:
      'Gentle Nuru-kan warmth unlocks Noto cedar aromatics and a crisp +5.0 dry finish tailored for charcoal-kissed coastal fish.',
    tastingFocusVi:
      'Độ ấm dịu Nuru-kan giải phóng hương tuyết tùng vùng Noto và hậu vị khô +5.0 dành riêng cho các món cá nướng than thơm béo.',
  },

  // Rare Japanese Tea Pairing / Zero-Proof (6 infusions)
  {
    id: 'uji_gokou_gyokuro',
    name: '14-Hour Ice-Drip Uji Gokou Gyokuro',
    breweryOrEstate: 'Horii Shichimeien',
    region: 'Uji, Kyoto',
    beverageMode: 'rare_japanese_tea',
    nihonshuDo: 1.0,
    acidity: 1.1,
    seimaibuaiPercent: null,
    teaCraftMetric: '21-Day Reed-Shaded · 1st Flush',
    abvPercent: 0.0,
    baseTempC: 5,
    targetProfile: { fatRichness: 58, umamiIntensity: 98, brineDelicacy: 82, smokeChar: 18 },
    tastingFocusEn:
      'Pure ice-drip L-theanine creates a dashi-like marine resonance that locks synergistically with uni and peak-umami neta at 0.0% ABV.',
    tastingFocusVi:
      'Chiết xuất đá tan 14 giờ giàu L-theanine tạo cộng hưởng vị ngọt biển tương đồng dashi, nâng tầm cầu gai và hải sản đỉnh umami (0.0% ABV).',
  },
  {
    id: 'wazuka_sencha_mizudashi',
    name: 'Wazuka Single-Garden Sencha Mizudashi',
    breweryOrEstate: 'Wazuka Highland Estate',
    region: 'Wazuka, Kyoto',
    beverageMode: 'rare_japanese_tea',
    nihonshuDo: 4.0,
    acidity: 1.4,
    seimaibuaiPercent: null,
    teaCraftMetric: 'Asamushi Light-Steam Cold Brew',
    abvPercent: 0.0,
    baseTempC: 7,
    targetProfile: { fatRichness: 28, umamiIntensity: 74, brineDelicacy: 92, smokeChar: 12 },
    tastingFocusEn:
      'Crystalline mountain-spring astringency cleanses delicate crustacean sweetness with brisk botanical precision.',
    tastingFocusVi:
      'Vị chát thanh thuần khiết vùng núi Wazuka làm sạch vòm miệng và tôn bật vị ngọt trong trẻo của tôm pha lê và cá thịt trắng.',
  },
  {
    id: 'kaga_bocha_smoked',
    name: 'Smoked Kaga Bocha Roasted Stem Tea',
    breweryOrEstate: 'Maruhachi Seichajo',
    region: 'Ishikawa',
    beverageMode: 'rare_japanese_tea',
    nihonshuDo: 2.5,
    acidity: 1.3,
    seimaibuaiPercent: null,
    teaCraftMetric: 'First-Flush Stem Roast · Low Caffeine',
    abvPercent: 0.0,
    baseTempC: 48,
    targetProfile: { fatRichness: 86, umamiIntensity: 84, brineDelicacy: 35, smokeChar: 90 },
    tastingFocusEn:
      'Warmed toasted-stem aromatics echo Kishu binchotan smoke while natural catechins dissolve rich fatty finishes cleanly.',
    tastingFocusVi:
      'Hương cọng trà rang ấm đồng điệu cùng khói than trắng Kishu trong khi catechin tự nhiên hóa giải nhẹ nhàng lớp mỡ béo.',
  },
  {
    id: 'ujitawara_aged_yuzu_oolong',
    name: '2014 Aged Yuzu-Infused Kyoto Oolong',
    breweryOrEstate: 'Ujitawara Artisan Cellar',
    region: 'Ujitawara, Kyoto',
    beverageMode: 'rare_japanese_tea',
    nihonshuDo: 3.0,
    acidity: 1.8,
    seimaibuaiPercent: null,
    teaCraftMetric: '12-Year Clay-Jar Matured · Kochi Yuzu',
    abvPercent: 0.0,
    baseTempC: 12,
    targetProfile: { fatRichness: 84, umamiIntensity: 82, brineDelicacy: 52, smokeChar: 68 },
    tastingFocusEn:
      'Bright yuzu peel acidity (1.8) and aged oolong viscosity cut marbled belly richness while framing subtle charcoal notes.',
    tastingFocusVi:
      'Độ chua thanh vỏ yuzu Kochi (1.8) kết hợp độ sánh trà ô long ủ lâu năm cân bằng hoàn mỹ lớp mỡ vân và hương nướng nhẹ.',
  },
  {
    id: 'kyobancha_iribancha_ember',
    name: 'Kyoto Iribancha Hearth-Smoked Leaf',
    breweryOrEstate: 'Ippodo Heritage Lot',
    region: 'Kyoto',
    beverageMode: 'rare_japanese_tea',
    nihonshuDo: 1.5,
    acidity: 1.5,
    seimaibuaiPercent: null,
    teaCraftMetric: 'Late-Winter Wood-Fired Roast',
    abvPercent: 0.0,
    baseTempC: 50,
    targetProfile: { fatRichness: 92, umamiIntensity: 90, brineDelicacy: 24, smokeChar: 95 },
    tastingFocusEn:
      'Served hot at 50°C, its campfire-cedar character mirrors deeply charred high-fat cuts like binchotan otoro and nodoguro.',
    tastingFocusVi:
      'Phục vụ nóng ở 50°C, hương khói củi tuyết tùng cổ điển cộng hưởng mạnh mẽ với đại bụng otoro và nodoguro áp than.',
  },
  {
    id: 'tsukigase_kabusecha',
    name: 'Nara Tsukigase Shaded Kabusecha',
    breweryOrEstate: 'Tsukigase Organic Garden',
    region: 'Nara',
    beverageMode: 'rare_japanese_tea',
    nihonshuDo: 2.0,
    acidity: 1.2,
    seimaibuaiPercent: null,
    teaCraftMetric: '14-Day Shaded Mountain Cultivar',
    abvPercent: 0.0,
    baseTempC: 10,
    targetProfile: { fatRichness: 64, umamiIntensity: 88, brineDelicacy: 66, smokeChar: 42 },
    tastingFocusEn:
      'Velvety chlorophyll sweetness and soft umami bridge delicate raw sea fish and medium-aged Edomae nigiri gracefully.',
    tastingFocusVi:
      'Vị ngọt diệp lục êm dịu và tầng umami cân bằng kết nối hài hòa giữa cá biển sống thanh nhẹ và nigiri ủ vừa độ.',
  },
];

export const BUYOUT_MENU_TIERS: readonly BuyoutMenuTierSpec[] = [
  {
    id: 'tsuki',
    nameEn: 'Tsuki Counter Buyout',
    nameVi: 'Bao Quầy Tsuki',
    kanji: '月',
    courseCount: 14,
    pricePerGuestVnd: 3_600_000,
    highlightEn: '14 seasonal Toyosu courses with dedicated Head Itamae pacing',
    highlightVi: '14 món hải sản Toyosu theo mùa cùng nhịp phục vụ riêng biệt',
  },
  {
    id: 'kaiseki',
    nameEn: 'Kaiseki Shun Buyout',
    nameVi: 'Bao Quầy Kaiseki Shun',
    kanji: '旬',
    courseCount: 18,
    pricePerGuestVnd: 5_400_000,
    highlightEn: '18-course Kyoto-Edomae progression including 11-day aged Otoro & Rishiri Uni',
    highlightVi: '18 món Kyoto-Edomae gồm Otoro ủ 11 ngày & cầu gai Rishiri',
  },
  {
    id: 'imperial_oma',
    nameEn: 'Imperial Oma Grand Buyout',
    nameVi: 'Bao Quầy Hoàng Gia Oma',
    kanji: '極',
    courseCount: 21,
    pricePerGuestVnd: 8_200_000,
    highlightEn: '21-course bespoke auction commission with whole Oma Bluefin collar, Awaji Nodoguro & A5 Miyazaki',
    highlightVi: '21 món đấu giá đặt riêng: lườn cá ngừ Oma, Nodoguro Awaji & bò A5 Miyazaki',
  },
];

export const BUYOUT_PAIRING_TIERS: readonly BuyoutPairingTierSpec[] = [
  {
    id: 'none',
    nameEn: 'Cellar Bottles Only (No Flight)',
    nameVi: 'Chỉ Chọn Chai Hầm Rượu (Không Flight)',
    pricePerGuestVnd: 0,
    isZeroProof: true,
  },
  {
    id: 'rare_tea_flight',
    nameEn: 'Rare Japanese Tea Pairing (0.0% ABV)',
    nameVi: 'Hành Trình Trà Đạo Quý Hiếm (0.0% ABV)',
    pricePerGuestVnd: 1_200_000,
    isZeroProof: true,
  },
  {
    id: 'artisanal_sake_flight',
    nameEn: 'Artisanal Sake Flight (6 Pours)',
    nameVi: 'Hành Trình Sake Thủ Công (6 Ly)',
    pricePerGuestVnd: 2_600_000,
    isZeroProof: false,
  },
  {
    id: 'grand_cru_cellar_flight',
    nameEn: 'Grand Cru Sake & White Burgundy Flight',
    nameVi: 'Hành Trình Grand Cru Sake & Vang Burgundy',
    pricePerGuestVnd: 4_400_000,
    isZeroProof: false,
  },
];

export const RARE_CELLAR_BOTTLES: readonly CellarBottleSpec[] = [
  {
    id: 'juyondai_ryusen',
    name: 'Juyondai Ryusen Junmai Daiginjo 720ml',
    origin: 'Takagi Shuzo, Yamagata',
    vintageOrLot: '2026 Winter Allocation',
    priceVnd: 18_500_000,
    isZeroProof: false,
  },
  {
    id: 'krug_clos_du_mesnil',
    name: 'Krug Clos du Mesnil Blanc de Blancs 2008',
    origin: 'Reims, Champagne',
    vintageOrLot: 'Vault Lot #08-14',
    priceVnd: 36_000_000,
    isZeroProof: false,
  },
  {
    id: 'aramasa_ikoku_oak',
    name: 'Aramasa Private Mizunara Cask Reserve',
    origin: 'Aramasa Shuzo, Akita',
    vintageOrLot: 'Single Cask Release',
    priceVnd: 12_000_000,
    isZeroProof: false,
  },
  {
    id: 'uji_gyokuro_vintage_tin',
    name: '1999 Aged Uji Tencha Ceremonial Reserve',
    origin: 'Uji, Kyoto (Zero-Proof)',
    vintageOrLot: '27-Year Vault Tin',
    priceVnd: 6_500_000,
    isZeroProof: true,
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getSeasonalNetaById(id: SeasonalNetaId): SeasonalNetaSpec {
  return SEASONAL_NETA_CATALOG.find((item) => item.id === id) ?? SEASONAL_NETA_CATALOG[0]!;
}

export function evaluateColdChainTemperature(tempC: number): ColdChainStatus {
  if (tempC >= COLD_CHAIN_MIN_OPTIMAL_C && tempC <= COLD_CHAIN_MAX_OPTIMAL_C) {
    return 'OPTIMAL_COLD_CHAIN';
  }
  if (tempC >= 0.0 && tempC < COLD_CHAIN_MIN_OPTIMAL_C) {
    return 'ICE_CRYSTAL_RISK';
  }
  if (tempC > COLD_CHAIN_MAX_OPTIMAL_C && tempC <= 3.0) {
    return 'ELEVATED_WATCH';
  }
  return 'COLD_CHAIN_BREACH';
}

export function getJukuseiWindowStatus(
  day: number,
  peakWindowStart: number,
  peakWindowEnd: number
): JukuseiWindowStatus {
  if (day < peakWindowStart) return 'EARLY_MATURATION';
  if (day <= peakWindowEnd) return 'PEAK_SHUN_WINDOW';
  return 'PAST_PEAK';
}

export function evaluateJukuseiCurve(
  netaId: SeasonalNetaId,
  selectedDay: number,
  overrideTempC?: number
): JukuseiEvaluation {
  const neta = getSeasonalNetaById(netaId);
  const clampedDay = Math.round(clamp(selectedDay, JUKUSEI_MIN_DAY, JUKUSEI_MAX_DAY));
  const floorUmami = Math.max(22, neta.baseUmami - 28);

  const points: JukuseiCurvePoint[] = [];
  for (let day = JUKUSEI_MIN_DAY; day <= JUKUSEI_MAX_DAY; day += 1) {
    const isRising = day <= neta.peakUmamiDay;
    const sigma = isRising ? neta.riseSigma : neta.decaySigma;
    const diff = day - neta.peakUmamiDay;
    const gauss = Math.exp(-0.5 * (diff / sigma) * (diff / sigma));
    const lowerBound = isRising ? neta.baseUmami : floorUmami;
    const rawUmami = lowerBound + (neta.peakUmami - lowerBound) * gauss;
    const inosinateUmami = Math.round(clamp(rawUmami, 15, 100));

    const rawFirmness = neta.initialFirmness * Math.exp(-neta.softeningRate * (day - 1));
    const textureFirmness = Math.round(clamp(rawFirmness, 14, 100));

    points.push({
      day,
      inosinateUmami,
      textureFirmness,
      windowStatus: getJukuseiWindowStatus(day, neta.peakWindowStart, neta.peakWindowEnd),
    });
  }

  const activePoint = points[clampedDay - 1] ?? points[0]!;
  const effectiveTemp = overrideTempC ?? neta.coreTempC;

  return {
    neta,
    selectedDay: clampedDay,
    coldChainStatus: evaluateColdChainTemperature(effectiveTemp),
    activePoint,
    peakUmamiDay: neta.peakUmamiDay,
    peakUmamiValue: neta.peakUmami,
    peakWindowStart: neta.peakWindowStart,
    peakWindowEnd: neta.peakWindowEnd,
    points,
  };
}

export function classifyServingTemperature(tempC: number): TempGradeInfo {
  if (tempC <= 7) {
    return {
      romaji: 'Yukibie',
      kanji: '雪冷え',
      labelEn: 'Snow-Chilled',
      labelVi: 'Lạnh Tuyết',
    };
  }
  if (tempC <= 11) {
    return {
      romaji: 'Hana-bie',
      kanji: '花冷え',
      labelEn: 'Blossom-Chilled',
      labelVi: 'Lạnh Hoa Anh Đào',
    };
  }
  if (tempC <= 20) {
    return {
      romaji: 'Suzu-bie',
      kanji: '涼冷え',
      labelEn: 'Cool-Cellar',
      labelVi: 'Mát Hầm Đá',
    };
  }
  if (tempC <= 43) {
    return {
      romaji: 'Nuru-kan',
      kanji: 'ぬる燗',
      labelEn: 'Gentle Warmth',
      labelVi: 'Ấm Dịu',
    };
  }
  if (tempC <= 47) {
    return {
      romaji: 'Jo-kan',
      kanji: '上燗',
      labelEn: 'Noble Warmth',
      labelVi: 'Ấm Thượng Hạng',
    };
  }
  return {
    romaji: 'Atsukan',
    kanji: '熱燗',
    labelEn: 'Hot Ember Infusion',
    labelVi: 'Nóng Than Hồng',
  };
}

export function computeDynamicServingTempC(
  baseTempC: number,
  profile: CourseChemicalProfile
): number {
  if (baseTempC <= 18) {
    const shift = Math.round((profile.fatRichness - 50) * 0.04 + (profile.smokeChar - 50) * 0.03);
    return Math.round(clamp(baseTempC + shift, 5, 18));
  }
  const shift = Math.round((profile.fatRichness - 70) * 0.08 + (profile.smokeChar - 70) * 0.08);
  return Math.round(clamp(baseTempC + shift, 40, 50));
}

function buildPairingRationale(
  bottle: SommelierBottleSpec,
  profile: CourseChemicalProfile,
  servingTempC: number,
  grade: TempGradeInfo
): { en: string; vi: string } {
  const dominantAxes: Array<{ key: 'fat' | 'umami' | 'brine' | 'smoke'; val: number }> = [
    { key: 'fat', val: profile.fatRichness },
    { key: 'umami', val: profile.umamiIntensity },
    { key: 'brine', val: profile.brineDelicacy },
    { key: 'smoke', val: profile.smokeChar },
  ];
  dominantAxes.sort((a, b) => b.val - a.val);

  const lead = dominantAxes[0]!.key;
  const leadPhraseEn =
    lead === 'fat'
      ? 'high lipid richness'
      : lead === 'umami'
        ? 'dense inosinate umami'
        : lead === 'brine'
          ? 'delicate marine brine'
          : 'binchotan smoke & char';
  const leadPhraseVi =
    lead === 'fat'
      ? 'độ béo ngậy cao'
      : lead === 'umami'
        ? 'tầng vị umami đậm sâu'
        : lead === 'brine'
          ? 'vị mặn biển thanh khiết'
          : 'hương khói than trắng binchotan';

  const smvText = `${bottle.nihonshuDo >= 0 ? '+' : ''}${bottle.nihonshuDo.toFixed(1)}`;
  const en = `Served at ${servingTempC}°C (${grade.romaji}) for ${leadPhraseEn}: SMV ${smvText}, acidity ${bottle.acidity.toFixed(1)}. ${bottle.tastingFocusEn}`;
  const vi = `Phục vụ ở ${servingTempC}°C (${grade.romaji}) cho ${leadPhraseVi}: chỉ số SMV ${smvText}, độ chua ${bottle.acidity.toFixed(1)}. ${bottle.tastingFocusVi}`;

  return { en, vi };
}

export function evaluateChemicalPairing(
  courseProfile: CourseChemicalProfile,
  beverageMode: BeveragePairingMode
): ChemicalPairingResult {
  const normalized: CourseChemicalProfile = {
    fatRichness: Math.round(clamp(courseProfile.fatRichness, 0, 100)),
    umamiIntensity: Math.round(clamp(courseProfile.umamiIntensity, 0, 100)),
    brineDelicacy: Math.round(clamp(courseProfile.brineDelicacy, 0, 100)),
    smokeChar: Math.round(clamp(courseProfile.smokeChar, 0, 100)),
  };

  const candidates = SOMMELIER_CATALOG.filter((b) => b.beverageMode === beverageMode);

  const scored = candidates.map((bottle) => {
    const dFat = Math.abs(normalized.fatRichness - bottle.targetProfile.fatRichness);
    const dUmami = Math.abs(normalized.umamiIntensity - bottle.targetProfile.umamiIntensity);
    const dBrine = Math.abs(normalized.brineDelicacy - bottle.targetProfile.brineDelicacy);
    const dSmoke = Math.abs(normalized.smokeChar - bottle.targetProfile.smokeChar);

    const weightedDistance = dFat * 0.32 + dUmami * 0.28 + dBrine * 0.20 + dSmoke * 0.20;

    let synergyBonus = 0;
    if (normalized.fatRichness >= 75 && bottle.acidity >= 1.6) {
      synergyBonus += 3;
    }
    if (normalized.smokeChar >= 70 && bottle.baseTempC >= 40) {
      synergyBonus += 3;
    }
    if (normalized.brineDelicacy >= 75 && bottle.baseTempC <= 10 && bottle.nihonshuDo >= 3.0) {
      synergyBonus += 3;
    }
    if (
      normalized.umamiIntensity >= 85 &&
      ((bottle.seimaibuaiPercent !== null && bottle.seimaibuaiPercent <= 40) ||
        bottle.id === 'uji_gokou_gyokuro')
    ) {
      synergyBonus += 2;
    }

    const rawScore = 100 - weightedDistance * 1.15 + synergyBonus;
    const compatibilityScore = Math.round(clamp(rawScore, 0, 100));
    const servingTempC = computeDynamicServingTempC(bottle.baseTempC, normalized);
    const tempGrade = classifyServingTemperature(servingTempC);
    const rationale = buildPairingRationale(bottle, normalized, servingTempC, tempGrade);

    return {
      weightedDistance,
      match: {
        bottle,
        compatibilityScore,
        servingTempC,
        tempGrade,
        nihonshuDo: bottle.nihonshuDo,
        acidity: bottle.acidity,
        seimaibuaiPercent: bottle.seimaibuaiPercent,
        abvPercent: bottle.abvPercent,
        rationaleEn: rationale.en,
        rationaleVi: rationale.vi,
      } satisfies SommelierPairingMatch,
    };
  });

  scored.sort((a, b) => {
    if (b.match.compatibilityScore !== a.match.compatibilityScore) {
      return b.match.compatibilityScore - a.match.compatibilityScore;
    }
    if (a.weightedDistance !== b.weightedDistance) {
      return a.weightedDistance - b.weightedDistance;
    }
    return a.match.bottle.id.localeCompare(b.match.bottle.id);
  });

  const rankedMatches = scored.map((entry) => entry.match);

  return {
    beverageMode,
    courseProfile: normalized,
    recommended: rankedMatches[0]!,
    rankedMatches,
  };
}

export function calculatePrivateBuyout(input: PrivateBuyoutInput): PrivateBuyoutBreakdown {
  const guestCount = Math.round(clamp(input.guestCount, BUYOUT_MIN_GUESTS, BUYOUT_MAX_GUESTS));
  const menuTier =
    BUYOUT_MENU_TIERS.find((t) => t.id === input.menuTierId) ?? BUYOUT_MENU_TIERS[1]!;
  const pairingTier =
    BUYOUT_PAIRING_TIERS.find((p) => p.id === input.pairingTierId) ?? BUYOUT_PAIRING_TIERS[2]!;

  const selectedCellarBottles: PrivateBuyoutBreakdown['selectedCellarBottles'] = [];
  let cellarSubtotalVnd = 0;

  for (const bottle of RARE_CELLAR_BOTTLES) {
    const rawQty = input.cellarQuantities[bottle.id] ?? 0;
    const quantity = Math.max(0, Math.min(6, Math.round(rawQty)));
    if (quantity > 0) {
      const subtotalVnd = bottle.priceVnd * quantity;
      cellarSubtotalVnd += subtotalVnd;
      selectedCellarBottles.push({ bottle, quantity, subtotalVnd });
    }
  }

  const menuSubtotalVnd = guestCount * menuTier.pricePerGuestVnd;
  const pairingSubtotalVnd = guestCount * pairingTier.pricePerGuestVnd;
  const netSubtotalVnd = menuSubtotalVnd + pairingSubtotalVnd + cellarSubtotalVnd;

  const serviceChargeVnd = Math.round(netSubtotalVnd * BUYOUT_SERVICE_CHARGE_RATE);
  const vatVnd = Math.round((netSubtotalVnd + serviceChargeVnd) * BUYOUT_VAT_RATE);
  const grandTotalVnd = netSubtotalVnd + serviceChargeVnd + vatVnd;
  const deposit30PercentVnd = Math.round(grandTotalVnd * BUYOUT_DEPOSIT_RATE);
  const balanceDueVnd = grandTotalVnd - deposit30PercentVnd;
  const perGuestEffectiveVnd = Math.round(grandTotalVnd / guestCount);

  return {
    guestCount,
    menuTier,
    pairingTier,
    selectedCellarBottles,
    menuSubtotalVnd,
    pairingSubtotalVnd,
    cellarSubtotalVnd,
    netSubtotalVnd,
    serviceChargeRate: BUYOUT_SERVICE_CHARGE_RATE,
    serviceChargeVnd,
    vatRate: BUYOUT_VAT_RATE,
    vatVnd,
    grandTotalVnd,
    grandTotalUsd: Number((grandTotalVnd / BUYOUT_VND_PER_USD).toFixed(2)),
    depositRate: BUYOUT_DEPOSIT_RATE,
    deposit30PercentVnd,
    deposit30PercentUsd: Number((deposit30PercentVnd / BUYOUT_VND_PER_USD).toFixed(2)),
    balanceDueVnd,
    perGuestEffectiveVnd,
  };
}
