import type { DietaryTag, PairingId } from './menu';
import { EXCHANGE_RATE_VND_PER_USD } from './pricing';

export type PairingFlightTierId =
  | 'junmai_daiginjo'
  | 'vintage_burgundy_hybrid'
  | 'kyoto_tea_flight';

export interface FlavorVector {
  umami: number;
  acidity: number;
  richness: number;
}

export interface PairingPourDetail {
  id: string;
  courseRange: readonly [number, number];
  nameEn: string;
  nameVi: string;
  origin: string;
  servingTempC: number;
  volumeMl: number;
  abvPercent: number;
  caffeineMg: number;
  tastingNoteEn: string;
  tastingNoteVi: string;
}

export interface PairingFlightTier {
  id: PairingFlightTierId;
  kanji: string;
  checkoutPairingId: PairingId;
  nameEn: string;
  nameVi: string;
  taglineEn: string;
  taglineVi: string;
  pricePerGuestVnd: number;
  containsAlcohol: boolean;
  pours: readonly PairingPourDetail[];
}

export interface CourseSubstitutionRule {
  nameEn: string;
  nameVi: string;
  provenance: string;
  noteEn: string;
  noteVi: string;
  flavor: FlavorVector;
  residualAllergens: readonly DietaryTag[];
}

export interface SeasonalOmakaseCourse {
  id: string;
  order: number;
  shortLabel: string;
  category: string;
  nameJp: string;
  nameEn: string;
  nameVi: string;
  provenance: string;
  marketParityVnd: number;
  flavor: FlavorVector;
  allergens: readonly DietaryTag[];
  substitutions: {
    shellfish?: CourseSubstitutionRule;
    raw_fish?: CourseSubstitutionRule;
    shellfish_raw_fish?: CourseSubstitutionRule;
    gluten?: CourseSubstitutionRule;
    alcohol_free?: CourseSubstitutionRule;
  };
}

export interface ResolvedOmakaseCourse {
  course: SeasonalOmakaseCourse;
  isSubstituted: boolean;
  triggeredConstraints: readonly DietaryTag[];
  servedNameEn: string;
  servedNameVi: string;
  servedProvenance: string;
  adaptationNoteEn: string;
  adaptationNoteVi: string;
  servedFlavor: FlavorVector;
  residualAllergens: readonly DietaryTag[];
  assignedPour: PairingPourDetail;
  parityRetainedPercent: number;
}

export interface FlavorArcPoint {
  order: number;
  courseId: string;
  shortLabel: string;
  umami: number;
  acidity: number;
  richness: number;
  originalUmami: number;
  originalAcidity: number;
  originalRichness: number;
  isSubstituted: boolean;
}

export interface FlavorArcSummary {
  points: readonly FlavorArcPoint[];
  averageUmami: number;
  averageAcidity: number;
  averageRichness: number;
  peakUmamiOrder: number;
  peakAcidityOrder: number;
  peakRichnessOrder: number;
  harmonicBalanceScore: number;
}

export interface PairingAllergenSummary {
  guestCount: number;
  activeConstraints: readonly DietaryTag[];
  requestedTierId: PairingFlightTierId;
  effectiveTier: PairingFlightTier;
  alcoholSafetyOverride: boolean;
  isZeroProof: boolean;
  averageAbvPercent: number;
  peakAbvPercent: number;
  standardDrinksPerGuest: number;
  totalVolumeMlPerGuest: number;
  caffeineMgPerGuest: number;
  perGuestPriceVnd: number;
  perGuestPriceUsd: number;
  totalFlightPriceVnd: number;
  totalFlightPriceUsd: number;
  totalCourses: number;
  originalCoursesCount: number;
  substitutedCoursesCount: number;
  courses: readonly ResolvedOmakaseCourse[];
  flavorArc: FlavorArcSummary;
  reservationAttachmentNote: string;
}

export interface LabConstraintMeta {
  id: DietaryTag;
  code: string;
  labelEn: string;
  labelVi: string;
  protocolEn: string;
  protocolVi: string;
}

export const LAB_CONSTRAINT_OPTIONS: readonly LabConstraintMeta[] = [
  {
    id: 'shellfish',
    code: 'SHF',
    labelEn: 'Shellfish / Uni',
    labelVi: 'Hải Sản Vỏ Cứng / Nhum',
    protocolEn: 'Excludes uni, snow crab, hairy crab, prawn & abalone; replaces with equivalent Toyosu/Kyushu cuts',
    protocolVi: 'Loại trừ nhum biển, cua, tôm & bào ngư; thay bằng nguyên liệu Toyosu/Kyushu đồng giá trị',
  },
  {
    id: 'raw_fish',
    code: 'RAW',
    labelEn: 'Raw Fish / Pregnancy-Safe',
    labelVi: 'Không Cá Sống / Thai Kỳ',
    protocolEn: '100% fully cooked Kishu binchotan searing, steaming & A5 Miyazaki Wagyu adaptations',
    protocolVi: '100% chế biến chín kỹ trên than trắng Kishu Binchotan, hấp chậm và bò Wagyu A5',
  },
  {
    id: 'gluten',
    code: 'GLU',
    labelEn: 'Gluten / Tamari-Only',
    labelVi: 'Không Gluten / Chỉ Tamari',
    protocolEn: 'Pure 3-year cedar-aged gluten-free tamari & smoked Awaji sea salt across all glazes',
    protocolVi: 'Dùng nước tương Tamari ủ thùng tuyết tùng 3 năm không lúa mì và muối biển Awaji',
  },
  {
    id: 'alcohol_free',
    code: 'ZPF',
    labelEn: 'Alcohol-Free Artisanal Tea',
    labelVi: 'Không Cồn · Trà Nghệ Nhân',
    protocolEn: '0.0% ABV enforced: removes mirin/sake reductions & locks Kyoto Single-Estate Tea Flight',
    protocolVi: 'Cam kết 0.0% cồn: loại bỏ sốt mirin/sake và khóa tự động hành trình Trà Đơn Vườn Kyoto',
  },
] as const;

export const PAIRING_FLIGHT_TIERS: readonly PairingFlightTier[] = [
  {
    id: 'junmai_daiginjo',
    kanji: '大吟醸',
    checkoutPairingId: 'sake-curated',
    nameEn: 'Junmai Daiginjo Grand Cru',
    nameVi: 'Junmai Daiginjo Grand Cru',
    taglineEn: '6 sub-35% rice-polish rare brewery pours in Edo Kiriko crystal & tin chirori',
    taglineVi: '6 phẩm sake mài gạo dưới 35% phục vụ trong pha lê Edo Kiriko & bình thiếc',
    pricePerGuestVnd: 2_400_000,
    containsAlcohol: true,
    pours: [
      {
        id: 'jd-01',
        courseRange: [1, 3],
        nameEn: 'Aramasa No.6 X-Type Direct Press',
        nameVi: 'Aramasa No.6 X-Type Ép Tươi',
        origin: 'Akita Prefecture',
        servingTempC: 8,
        volumeMl: 65,
        abvPercent: 13.0,
        caffeineMg: 0,
        tastingNoteEn: 'Crisp lactic vibrancy lifting first-draw kombu dashi & white fish.',
        tastingNoteVi: 'Độ chua thanh tự nhiên tôn vị nước dùng dashi và cá thịt trắng.',
      },
      {
        id: 'jd-02',
        courseRange: [4, 6],
        nameEn: 'Isojiman Nakadori 35 Junmai Daiginjo',
        nameVi: 'Isojiman Nakadori 35 Junmai Daiginjo',
        origin: 'Shizuoka Prefecture',
        servingTempC: 10,
        volumeMl: 65,
        abvPercent: 16.0,
        caffeineMg: 0,
        tastingNoteEn: 'White peach aromatics framing crustacean sweetness & matsutake pine.',
        tastingNoteVi: 'Hương đào trắng thanh tao nâng tầm vị ngọt hải sản và nấm tùng nhung.',
      },
      {
        id: 'jd-03',
        courseRange: [7, 9],
        nameEn: 'Kokuryu Ishidaya Aged Daiginjo',
        nameVi: 'Kokuryu Ishidaya Ủ Lạnh Thượng Hạng',
        origin: 'Fukui Prefecture',
        servingTempC: 12,
        volumeMl: 65,
        abvPercent: 16.0,
        caffeineMg: 0,
        tastingNoteEn: 'Silky umami depth mirroring abalone kimo & aged bluefin akami.',
        tastingNoteVi: 'Độ sâu umami mượt mà hòa quyện sốt gan bào ngư và cá ngừ ủ khô.',
      },
      {
        id: 'jd-04',
        courseRange: [10, 12],
        nameEn: 'Juyondai Shichitare Nijikkan',
        nameVi: 'Juyondai Shichitare Nijikkan',
        origin: 'Yamagata Prefecture',
        servingTempC: 10,
        volumeMl: 65,
        abvPercent: 15.5,
        caffeineMg: 0,
        tastingNoteEn: 'Luminous melon nose cutting effortlessly across binchotan otoro richness.',
        tastingNoteVi: 'Hương dưa lưới tinh tế cân bằng lớp mỡ béo đại bụng otoro áp than.',
      },
      {
        id: 'jd-05',
        courseRange: [13, 15],
        nameEn: 'Jikon Senbon Nishiki Junmai Daiginjo',
        nameVi: 'Jikon Senbon Nishiki Junmai Daiginjo',
        origin: 'Mie Prefecture',
        servingTempC: 11,
        volumeMl: 65,
        abvPercent: 16.0,
        caffeineMg: 0,
        tastingNoteEn: 'Balanced mineral finish tailored for grilled nodoguro & Rishiri uni.',
        tastingNoteVi: 'Hậu vị khoáng chất sắc nét song hành cá nodoguro nướng và nhum biển.',
      },
      {
        id: 'jd-06',
        courseRange: [16, 18],
        nameEn: 'Kenbishi Kuromatsu Warmed Nurukan',
        nameVi: 'Kenbishi Kuromatsu Hâm Ấm Nurukan',
        origin: 'Nada, Hyogo',
        servingTempC: 44,
        volumeMl: 65,
        abvPercent: 17.0,
        caffeineMg: 0,
        tastingNoteEn: 'Amber cedar warmth embracing Miyazaki Wagyu & fluffy simmered anago.',
        tastingNoteVi: 'Sắc hổ phách ấm nồng ôm trọn bò Wagyu Miyazaki và lươn biển anago.',
      },
    ],
  },
  {
    id: 'vintage_burgundy_hybrid',
    kanji: '特選',
    checkoutPairingId: 'grand-cru',
    nameEn: 'Rare Vintage & Burgundy Hybrid',
    nameVi: 'Vang Cổ Điển Burgundy & Sake Tuyệt Phẩm',
    taglineEn: '7 benchmark Champagne, Côte de Beaune Premier/Grand Cru & trophy sake pours',
    taglineVi: '7 ly danh tửu kết hợp Champagne, Burgundy Grand Cru và Sake đấu giá hiếm',
    pricePerGuestVnd: 4_200_000,
    containsAlcohol: true,
    pours: [
      {
        id: 'vb-01',
        courseRange: [1, 3],
        nameEn: 'Krug Grande Cuvée 171ème Édition',
        nameVi: 'Champagne Krug Grande Cuvée 171e',
        origin: 'Reims, Champagne',
        servingTempC: 9,
        volumeMl: 75,
        abvPercent: 12.5,
        caffeineMg: 0,
        tastingNoteEn: 'Toasted brioche & citrus chalk amplifying delicate dashi & kombu sea bream.',
        tastingNoteVi: 'Hương bánh nướng và khoáng đá vôi tôn vị nước dùng dashi và cá tráp.',
      },
      {
        id: 'vb-02',
        courseRange: [4, 5],
        nameEn: 'Domaine Raveneau Chablis Grand Cru Les Clos',
        nameVi: 'Chablis Grand Cru Les Clos · Raveneau',
        origin: 'Chablis, Burgundy',
        servingTempC: 11,
        volumeMl: 65,
        abvPercent: 13.0,
        caffeineMg: 0,
        tastingNoteEn: 'Oyster-shell salinity matching sweet Hokkaido prawn & hairy crab.',
        tastingNoteVi: 'Vị mặn khoáng vỏ hàu đồng điệu hoàn hảo tôm ngọt và cua lông Hokkaido.',
      },
      {
        id: 'vb-03',
        courseRange: [6, 8],
        nameEn: 'Roulot Meursault 1er Cru Les Perrières',
        nameVi: 'Meursault 1er Cru Les Perrières · Roulot',
        origin: 'Côte de Beaune, Burgundy',
        servingTempC: 12,
        volumeMl: 65,
        abvPercent: 13.5,
        caffeineMg: 0,
        tastingNoteEn: 'Chiseled hazelnut tension elevating matsutake broth & steamed abalone.',
        tastingNoteVi: 'Cấu trúc hạt phỉ tinh tế nâng tầm súp matsutake và bào ngư hấp.',
      },
      {
        id: 'vb-04',
        courseRange: [9, 11],
        nameEn: 'Juyondai Ryusen Junmai Daiginjo',
        nameVi: 'Juyondai Ryusen Junmai Daiginjo',
        origin: 'Yamagata Prefecture',
        servingTempC: 10,
        volumeMl: 60,
        abvPercent: 15.5,
        caffeineMg: 0,
        tastingNoteEn: 'Iconic porcelain-pure sake bridging Oma akami, chutoro & charcoal otoro.',
        tastingNoteVi: 'Tuyệt phẩm sake thuần khiết nối trọn bộ ba cá ngừ vây xanh Oma.',
      },
      {
        id: 'vb-05',
        courseRange: [12, 14],
        nameEn: 'Coche-Dury Puligny-Montrachet Les Enseignères',
        nameVi: 'Puligny-Montrachet Les Enseignères · Coche-Dury',
        origin: 'Côte de Beaune, Burgundy',
        servingTempC: 12,
        volumeMl: 65,
        abvPercent: 13.5,
        caffeineMg: 0,
        tastingNoteEn: 'Smoky flint & white orchard precision cutting binchotan nodoguro oil.',
        tastingNoteVi: 'Vị đá lửa thanh lịch cắt gọn lớp mỡ ngọt của cá họng đen nướng than.',
      },
      {
        id: 'vb-06',
        courseRange: [15, 16],
        nameEn: 'Armand Rousseau Gevrey-Chambertin 2018',
        nameVi: 'Gevrey-Chambertin 2018 · Armand Rousseau',
        origin: 'Côte de Nuits, Burgundy',
        servingTempC: 15,
        volumeMl: 70,
        abvPercent: 13.5,
        caffeineMg: 0,
        tastingNoteEn: 'Silky red-berry Pinot Noir tannins sculpted for A5 Miyazaki Wagyu.',
        tastingNoteVi: 'Tannin Pinot Noir mịn màng tôn bật vân mỡ thăn bò Wagyu A5.',
      },
      {
        id: 'vb-07',
        courseRange: [17, 18],
        nameEn: 'Daruma Masamune 1998 Vintage Koshu',
        nameVi: 'Sake Cổ Điển 1998 Daruma Masamune Koshu',
        origin: 'Gifu Prefecture',
        servingTempC: 16,
        volumeMl: 55,
        abvPercent: 16.5,
        caffeineMg: 0,
        tastingNoteEn: 'Caramelized fig & roasted chestnut finale alongside anago & crown melon.',
        tastingNoteVi: 'Hậu vị sung sấy và hạt dẻ rang khép màn bên lươn biển và dưa lưới.',
      },
    ],
  },
  {
    id: 'kyoto_tea_flight',
    kanji: '銘茶',
    checkoutPairingId: 'artisan-tea',
    nameEn: 'Kyoto Single-Estate Cold-Brew Tea Flight',
    nameVi: 'Hành Trình Trà Lạnh Đơn Vườn Kyoto',
    taglineEn: '6 zero-proof 0.0% ABV micro-lot infusions extracted by ice-drip & kyusu clay',
    taglineVi: '6 phẩm trà 0.0% cồn chiết xuất đá lạnh & ấm đất Tokoname từ các đồi trà Kyoto',
    pricePerGuestVnd: 1_100_000,
    containsAlcohol: false,
    pours: [
      {
        id: 'kt-01',
        courseRange: [1, 3],
        nameEn: '14-Hour Ice-Drip Uji Gokou Gyokuro',
        nameVi: 'Trà Ngọc Lộ Uji Gokou Chiết Đá 14 Giờ',
        origin: 'Uji, Kyoto',
        servingTempC: 6,
        volumeMl: 75,
        abvPercent: 0.0,
        caffeineMg: 34,
        tastingNoteEn: 'Dense L-theanine marine broth echoing Hokkaido kelp & Akashi tai.',
        tastingNoteVi: 'Vị umami L-theanine cô đặc đồng điệu tảo bẹ Rishiri và cá tráp Akashi.',
      },
      {
        id: 'kt-02',
        courseRange: [4, 6],
        nameEn: 'Wazuka Single-Garden Sencha Mizudashi',
        nameVi: 'Trà Sencha Đơn Vườn Wazuka Ủ Lạnh',
        origin: 'Wazuka Valley, Kyoto',
        servingTempC: 8,
        volumeMl: 80,
        abvPercent: 0.0,
        caffeineMg: 28,
        tastingNoteEn: 'Crisp mountain-mist astringency cleansing sweet prawn & autumn dobin.',
        tastingNoteVi: 'Độ chát thanh hương sương núi làm bật vị ngọt tôm và súp nấm thu.',
      },
      {
        id: 'kt-03',
        courseRange: [7, 9],
        nameEn: 'Nara Tsukigase Shaded Kabusecha',
        nameVi: 'Trà Che Bóng Tsukigase Kabusecha',
        origin: 'Tsukigase, Nara',
        servingTempC: 10,
        volumeMl: 80,
        abvPercent: 0.0,
        caffeineMg: 30,
        tastingNoteEn: 'Velvety chlorophyll sheen balancing cured kohada & aged bluefin akami.',
        tastingNoteVi: 'Cấu trúc mượt thanh cân bằng cá mòi muối giấm và cá ngừ ủ 10 ngày.',
      },
      {
        id: 'kt-04',
        courseRange: [10, 12],
        nameEn: 'Smoked Kaga Bocha Roasted Stem Tea',
        nameVi: 'Trà Cọng Rang Kaga Bocha Hương Khói',
        origin: 'Kanazawa, Ishikawa',
        servingTempC: 14,
        volumeMl: 85,
        abvPercent: 0.0,
        caffeineMg: 14,
        tastingNoteEn: 'Toasted cedar & cacao aromatics cutting effortlessly through otoro fat.',
        tastingNoteVi: 'Hương gỗ tuyết tùng rang cắt gọn vị béo ngậy của đại bụng otoro.',
      },
      {
        id: 'kt-05',
        courseRange: [13, 16],
        nameEn: '2014 Aged Yuzu-Infused Kyoto Oolong',
        nameVi: 'Trà Ô Long Yuzu Kyoto Ủ Từ Năm 2014',
        origin: 'Ujitawara, Kyoto',
        servingTempC: 12,
        volumeMl: 80,
        abvPercent: 0.0,
        caffeineMg: 24,
        tastingNoteEn: 'Bright aged citrus oils lifting nodoguro, uni & A5 Miyazaki Wagyu.',
        tastingNoteVi: 'Tinh dầu cam Yuzu ủ lâu năm nâng tầm cá nodoguro và bò Wagyu A5.',
      },
      {
        id: 'kt-06',
        courseRange: [17, 18],
        nameEn: 'Hand-Whisked Ceremonial Samidori Usucha',
        nameVi: 'Trà Đạo Matcha Samidori Đánh Chổi Tre',
        origin: 'Uji, Kyoto',
        servingTempC: 72,
        volumeMl: 80,
        abvPercent: 0.0,
        caffeineMg: 32,
        tastingNoteEn: 'Jade froth & serene bittersweet finish alongside Shizuoka crown melon.',
        tastingNoteVi: 'Lớp bọt ngọc bích và hậu ngọt dịu khép màn cùng dưa lưới hoàng gia.',
      },
    ],
  },
] as const;

export const SEASONAL_18_COURSES: readonly SeasonalOmakaseCourse[] = [
  {
    id: 'c01_ichiban_dashi',
    order: 1,
    shortLabel: 'Dashi',
    category: 'Sakizuke',
    nameJp: '一番出汁',
    nameEn: 'First-Draw Rishiri Kombu & Bonito Ichiban Dashi',
    nameVi: 'Nước Dùng Ichiban Dashi Tảo Bẹ Rishiri & Cá Ngừ Bào',
    provenance: 'Hokkaido & Makurazaki',
    marketParityVnd: 220_000,
    flavor: { umami: 82, acidity: 24, richness: 20 },
    allergens: [],
    substitutions: {},
  },
  {
    id: 'c02_matsuba_chawanmushi',
    order: 2,
    shortLabel: 'Mushi',
    category: 'Mushimono',
    nameJp: '松葉蟹茶碗蒸し',
    nameEn: 'Silken Chawanmushi with Matsuba Snow Crab & Yuzu',
    nameVi: 'Trứng Hấp Chawanmushi Cua Tuyết Matsuba & Vỏ Yuzu',
    provenance: 'Hyogo Coast',
    marketParityVnd: 340_000,
    flavor: { umami: 78, acidity: 34, richness: 48 },
    allergens: ['shellfish', 'gluten'],
    substitutions: {
      shellfish: {
        nameEn: 'Nagano Matsutake & Smoked Duck Dashi Chawanmushi',
        nameVi: 'Trứng Hấp Chawanmushi Nấm Tùng Nhung Matsutake & Dashi Vịt Khói',
        provenance: 'Nagano & Kyoto',
        noteEn: 'Crustacean-free steamed custard infused with autumn matsutake & aged tamari.',
        noteVi: 'Thay cua tuyết bằng nấm tùng nhung Matsutake rừng sâu và dashi thanh.',
        flavor: { umami: 80, acidity: 32, richness: 46 },
        residualAllergens: [],
      },
      gluten: {
        nameEn: 'Tamari-Glazed Matsuba Snow Crab & Yuzu Chawanmushi',
        nameVi: 'Trứng Hấp Chawanmushi Cua Tuyết Sốt Tamari Không Gluten',
        provenance: 'Hyogo Coast',
        noteEn: 'Seasoned strictly with 3-year cedar-aged gluten-free Kishibori tamari.',
        noteVi: 'Nêm hoàn toàn bằng nước tương Tamari ủ thùng gỗ không gluten.',
        flavor: { umami: 78, acidity: 35, richness: 48 },
        residualAllergens: ['shellfish'],
      },
    },
  },
  {
    id: 'c03_akashi_tai',
    order: 3,
    shortLabel: 'Tai',
    category: 'Otsukuri',
    nameJp: '明石鯛昆布締め',
    nameEn: '48-Hour Kombu-Cured Akashi Red Sea Bream',
    nameVi: 'Sashimi Cá Tráp Đỏ Akashi Ủ Tảo Bẹ Kombu 48 Giờ',
    provenance: 'Akashi Strait, Hyogo',
    marketParityVnd: 360_000,
    flavor: { umami: 68, acidity: 42, richness: 32 },
    allergens: ['raw_fish'],
    substitutions: {
      raw_fish: {
        nameEn: 'Binchotan-Seared Akashi Red Sea Bream with Sudachi',
        nameVi: 'Cá Tráp Đỏ Akashi Nướng Chín Than Binchotan & Sudachi',
        provenance: 'Akashi Strait, Hyogo',
        noteEn: 'Fully cooked over glowing white charcoal with crisp blistered skin.',
        noteVi: 'Nướng chín hoàn toàn trên than trắng giữ lớp da giòn thơm tinh dầu cam.',
        flavor: { umami: 72, acidity: 46, richness: 38 },
        residualAllergens: [],
      },
    },
  },
  {
    id: 'c04_botan_ebi',
    order: 4,
    shortLabel: 'Botan',
    category: 'Otsukuri',
    nameJp: '牡丹海老',
    nameEn: 'Sweet Hokkaido Botan Ebi & Toasted Tomalley Emulsion',
    nameVi: 'Tôm Ngọt Botan Ebi Hokkaido & Sốt Gạch Tôm Rang',
    provenance: 'Mashike, Hokkaido',
    marketParityVnd: 420_000,
    flavor: { umami: 84, acidity: 36, richness: 62 },
    allergens: ['shellfish', 'raw_fish', 'alcohol_free'],
    substitutions: {
      shellfish: {
        nameEn: 'Line-Caught Hokkaido Kinmedai Crudo with Ginger Blossom Oil',
        nameVi: 'Cá Mắt Vàng Kinmedai Hokkaido & Dầu Hoa Gừng Lạnh',
        provenance: 'Toyosu Morning Auction',
        noteEn: 'Zero-shellfish seasonal line-caught fish dressed in cold-pressed kabosu dashi.',
        noteVi: 'Thay tôm bằng cá mắt vàng Kinmedai đánh bắt câu tay và dashi cam chanh.',
        flavor: { umami: 80, acidity: 40, richness: 58 },
        residualAllergens: ['raw_fish'],
      },
      raw_fish: {
        nameEn: 'Binchotan-Grilled Botan Ebi with Sea Salt & Yuzu Kosho',
        nameVi: 'Tôm Botan Ebi Nướng Than Trắng Muối Biển & Yuzu Kosho',
        provenance: 'Mashike, Hokkaido',
        noteEn: 'Fully cooked over Kishu charcoal with zero raw marine protein and zero sake.',
        noteVi: 'Nướng chín thấu trên than trắng Kishu cùng muối biển không dùng rượu nấu.',
        flavor: { umami: 85, acidity: 42, richness: 60 },
        residualAllergens: ['shellfish'],
      },
      shellfish_raw_fish: {
        nameEn: 'Slow-Poached Hokkaido Kinmedai in Ginger-Kabosu Broth',
        nameVi: 'Cá Mắt Vàng Kinmedai Hấp Chậm Sốt Hoa Gừng Kabosu',
        provenance: 'Toyosu Morning Auction',
        noteEn: '100% shellfish-free, pregnancy-safe cooked white fish with zero-alcohol citrus broth.',
        noteVi: 'Cá thịt trắng hấp chín hoàn toàn, không hải sản vỏ cứng và không cồn.',
        flavor: { umami: 82, acidity: 44, richness: 56 },
        residualAllergens: [],
      },
      alcohol_free: {
        nameEn: 'Hokkaido Botan Ebi with Cold-Pressed Kabosu Dashi (Zero Sake)',
        nameVi: 'Tôm Ngọt Botan Ebi Sốt Dashi Cam Kabosu Không Cồn',
        provenance: 'Mashike, Hokkaido',
        noteEn: 'Replaces toasted sake reduction with cold-pressed kabosu kelp emulsion.',
        noteVi: 'Loại bỏ hoàn toàn sốt giảm rượu sake, thay bằng dashi tảo bẹ cam Kabosu.',
        flavor: { umami: 83, acidity: 42, richness: 60 },
        residualAllergens: ['shellfish', 'raw_fish'],
      },
    },
  },
  {
    id: 'c05_kegani_tosazu',
    order: 5,
    shortLabel: 'Kegani',
    category: 'Sunomono',
    nameJp: '毛蟹土佐酢',
    nameEn: 'Abashiri Hairy Crab with Chrysanthemum Tosazu Gelee',
    nameVi: 'Cua Lông Kegani Abashiri Thạch Giấm Hoa Cúc',
    provenance: 'Abashiri, Hokkaido',
    marketParityVnd: 440_000,
    flavor: { umami: 72, acidity: 74, richness: 38 },
    allergens: ['shellfish', 'gluten', 'alcohol_free'],
    substitutions: {
      shellfish: {
        nameEn: 'Fresh Kyoto Yuba Silk & Pickled Myoga Yuzu Vinegar Gelee',
        nameVi: 'Tàu Hũ Ki Lụa Kyoto & Hoa Gừng Myoga Thạch Giấm Yuzu',
        provenance: 'Kyoto',
        noteEn: 'Shellfish-free, gluten-free & alcohol-free artisanal Kyoto yuba sunomono.',
        noteVi: 'Tàu hũ ki tươi Kyoto kết hợp hoa gừng Nhật, không vỏ cứng, không gluten, không cồn.',
        flavor: { umami: 70, acidity: 76, richness: 36 },
        residualAllergens: [],
      },
      gluten: {
        nameEn: 'Abashiri Hairy Crab with Pure Rice-Vinegar Tamari Gelee',
        nameVi: 'Cua Lông Kegani Thạch Giấm Gạo Tamari Không Gluten',
        provenance: 'Abashiri, Hokkaido',
        noteEn: 'Dressed with wheat-free aged tamari & pure Akazu rice vinegar.',
        noteVi: 'Dùng thạch giấm gạo nguyên chất và Tamari không chứa lúa mì.',
        flavor: { umami: 72, acidity: 74, richness: 38 },
        residualAllergens: ['shellfish', 'alcohol_free'],
      },
      alcohol_free: {
        nameEn: 'Abashiri Hairy Crab with Cold-Pressed Yuzu Citrus Gelee',
        nameVi: 'Cua Lông Kegani Thạch Giấm Chanh Yuzu Không Cồn',
        provenance: 'Abashiri, Hokkaido',
        noteEn: 'Crafted without mirin using fresh Kochi yuzu juice and kombu.',
        noteVi: 'Pha chế thạch hoàn toàn không sử dụng rượu mirin, dùng nước cốt Yuzu tươi.',
        flavor: { umami: 71, acidity: 78, richness: 36 },
        residualAllergens: ['shellfish', 'gluten'],
      },
    },
  },
  {
    id: 'c06_matsutake_dobin',
    order: 6,
    shortLabel: 'Dobin',
    category: 'Owan',
    nameJp: '松茸土瓶蒸し',
    nameEn: 'Nagano Matsutake & Pike Conger Dobin-Mushi',
    nameVi: 'Súp Ấm Đất Nung Dobin-Mushi Nấm Matsutake & Cá Hamo',
    provenance: 'Nagano & Kyoto',
    marketParityVnd: 390_000,
    flavor: { umami: 86, acidity: 46, richness: 28 },
    allergens: [],
    substitutions: {},
  },
  {
    id: 'c07_chiba_abalone',
    order: 7,
    shortLabel: 'Awabi',
    category: 'Mushimono',
    nameJp: '蒸し鮑肝ソース',
    nameEn: '6-Hour Sake-Steamed Chiba Abalone & Kimo Liver Emulsion',
    nameVi: 'Bào Ngư Chiba Hấp Sake 6 Giờ & Sốt Gan Bào Ngư Béo',
    provenance: 'Chiba Coast',
    marketParityVnd: 560_000,
    flavor: { umami: 92, acidity: 30, richness: 78 },
    allergens: ['shellfish', 'alcohol_free'],
    substitutions: {
      shellfish: {
        nameEn: 'Slow-Braised Maitake & Black Garlic Confit over Akazu Shari',
        nameVi: 'Nấm Maitake Kho Chậm Tỏi Đen Lên Men Trên Cơm Akazu',
        provenance: 'Niigata & Aomori',
        noteEn: 'Deep savory mollusk-free, zero-alcohol umami emulsion folded into warm shari.',
        noteVi: 'Sốt nấm rừng và tỏi đen umami sâu lắng, hoàn toàn không bào ngư và không cồn.',
        flavor: { umami: 90, acidity: 34, richness: 72 },
        residualAllergens: [],
      },
      alcohol_free: {
        nameEn: '6-Hour Rishiri Kombu-Steamed Chiba Abalone (Zero Sake)',
        nameVi: 'Bào Ngư Chiba Hấp Nước Dùng Tảo Bẹ Rishiri 6 Giờ (0% Cồn)',
        provenance: 'Chiba Coast',
        noteEn: 'Braised gently in concentrated kelp dashi instead of junmai sake.',
        noteVi: 'Hấp chậm 6 giờ hoàn toàn bằng nước dùng tảo bẹ thay rượu Sake.',
        flavor: { umami: 91, acidity: 32, richness: 76 },
        residualAllergens: ['shellfish'],
      },
    },
  },
  {
    id: 'c08_kohada_edomae',
    order: 8,
    shortLabel: 'Kohada',
    category: 'Nigiri',
    nameJp: '小肌',
    nameEn: 'Amakusa Red-Vinegar Cured Kohada Gizzard Shad',
    nameVi: 'Nigiri Cá Mòi Kohada Amakusa Muối Giấm Đỏ Edomae',
    provenance: 'Amakusa, Kyushu',
    marketParityVnd: 290_000,
    flavor: { umami: 70, acidity: 82, richness: 40 },
    allergens: ['raw_fish'],
    substitutions: {
      raw_fish: {
        nameEn: 'Binchotan-Broiled Kyushu Sawara Mackerel with Yuzu Salt',
        nameVi: 'Nigiri Cá Thu Sawara Kyushu Nướng Chín Than Trắng Muối Yuzu',
        provenance: 'Amakusa, Kyushu',
        noteEn: 'Fully cooked seasonal Kyushu mackerel preserving bright citrus-vinegar lift.',
        noteVi: 'Cá thu mùa Kyushu nướng chín thấu giữ trọn độ thanh chua cân bằng vị giác.',
        flavor: { umami: 74, acidity: 76, richness: 46 },
        residualAllergens: [],
      },
    },
  },
  {
    id: 'c09_akami_zuke',
    order: 9,
    shortLabel: 'Akami',
    category: 'Nigiri',
    nameJp: '赤身漬け',
    nameEn: '10-Day Aged Oma Bluefin Akami Zuke Nigiri',
    nameVi: 'Nigiri Cá Ngừ Vây Xanh Oma Akami Ủ Khô 10 Ngày',
    provenance: 'Oma, Aomori',
    marketParityVnd: 460_000,
    flavor: { umami: 88, acidity: 58, richness: 46 },
    allergens: ['raw_fish', 'gluten', 'alcohol_free'],
    substitutions: {
      raw_fish: {
        nameEn: 'Well-Seared Oma Bluefin Tataki Nigiri with Grated Ginger',
        nameVi: 'Nigiri Cá Ngừ Oma Áp Chảo Chín Khói Binchotan & Gừng Tươi',
        provenance: 'Oma, Aomori',
        noteEn: 'Thoroughly seared over charcoal; finished with gluten-free & alcohol-free glaze.',
        noteVi: 'Nướng chín kỹ trên than trắng cùng gừng mài, không gluten và không cồn.',
        flavor: { umami: 86, acidity: 56, richness: 50 },
        residualAllergens: [],
      },
      gluten: {
        nameEn: 'Tamari-Cured 10-Day Oma Bluefin Akami Nigiri',
        nameVi: 'Nigiri Cá Ngừ Oma Akami Ủ Nước Tương Tamari Không Gluten',
        provenance: 'Oma, Aomori',
        noteEn: 'Brushed with 3-year pure tamari in place of wheat nikiri shoyu.',
        noteVi: 'Phết nước tương Tamari nguyên chất không chứa lúa mì.',
        flavor: { umami: 88, acidity: 58, richness: 46 },
        residualAllergens: ['raw_fish', 'alcohol_free'],
      },
      alcohol_free: {
        nameEn: 'Oma Bluefin Akami with Kombu-Soy Cure (Zero Mirin)',
        nameVi: 'Nigiri Cá Ngừ Oma Akami Sốt Kombu Không Mirin',
        provenance: 'Oma, Aomori',
        noteEn: 'Zero boiled mirin or sake in the marinade.',
        noteVi: 'Ướp trực tiếp bằng nước cốt tảo bẹ không sử dụng mirin hay sake.',
        flavor: { umami: 87, acidity: 58, richness: 46 },
        residualAllergens: ['raw_fish', 'gluten'],
      },
    },
  },
  {
    id: 'c10_chutoro_aged',
    order: 10,
    shortLabel: 'Chutoro',
    category: 'Nigiri',
    nameJp: '中トロ',
    nameEn: '14-Day Dry-Aged Toyosu Hon-Maguro Chutoro',
    nameVi: 'Nigiri Bụng Cá Ngừ Trung Chutoro Ủ Khô 14 Ngày',
    provenance: 'Toyosu Auction',
    marketParityVnd: 520_000,
    flavor: { umami: 90, acidity: 52, richness: 74 },
    allergens: ['raw_fish', 'gluten'],
    substitutions: {
      raw_fish: {
        nameEn: 'Binchotan-Caramelized Chutoro Belly with Smoked Awaji Salt',
        nameVi: 'Nigiri Bụng Cá Ngừ Chutoro Nướng Chín Muối Biển Xông Khói',
        provenance: 'Toyosu Auction',
        noteEn: 'Fully cooked over white embers and finished with wheat-free smoked sea salt.',
        noteVi: 'Áp than chín thấu, hoàn thiện bằng muối biển xông khói không gluten.',
        flavor: { umami: 90, acidity: 50, richness: 78 },
        residualAllergens: [],
      },
      gluten: {
        nameEn: '14-Day Aged Chutoro with Pure Tamari Brush',
        nameVi: 'Nigiri Chutoro Ủ 14 Ngày Phết Tamari Nguyên Chất',
        provenance: 'Toyosu Auction',
        noteEn: 'Seasoned with certified gluten-free aged tamari.',
        noteVi: 'Phết nước tương Tamari không gluten ủ lâu năm.',
        flavor: { umami: 90, acidity: 52, richness: 74 },
        residualAllergens: ['raw_fish'],
      },
    },
  },
  {
    id: 'c11_otoro_binchotan',
    order: 11,
    shortLabel: 'Otoro',
    category: 'Nigiri',
    nameJp: '大トロ炭火',
    nameEn: 'Kishu Charcoal-Kissed Hon-Maguro Otoro',
    nameVi: 'Nigiri Đại Bụng Cá Ngừ Otoro Áp Than Hồng Kishu',
    provenance: 'Oma, Aomori',
    marketParityVnd: 640_000,
    flavor: { umami: 94, acidity: 48, richness: 94 },
    allergens: ['raw_fish', 'gluten'],
    substitutions: {
      raw_fish: {
        nameEn: 'A5 Miyazaki Wagyu Ribeye Charcoal Nigiri & Shizuoka Wasabi',
        nameVi: 'Nigiri Thăn Bò Wagyu A5 Miyazaki Nướng Than & Wasabi Tươi',
        provenance: 'Miyazaki, Kyushu',
        noteEn: 'Equivalent-value cooked A5 Wagyu ribeye preserving melting fat richness.',
        noteVi: 'Thay thế đồng giá trị bằng bò Wagyu A5 nướng chín giữ trọn độ béo tan chảy.',
        flavor: { umami: 95, acidity: 44, richness: 94 },
        residualAllergens: [],
      },
      gluten: {
        nameEn: 'Charcoal-Kissed Otoro with Smoked Maldon Sea Salt',
        nameVi: 'Nigiri Otoro Áp Than Muối Hạt Maldon Không Gluten',
        provenance: 'Oma, Aomori',
        noteEn: 'Zero wheat soy; finished with flaky smoked salt and fresh yuzu.',
        noteVi: 'Không dùng nước tương lúa mì, điểm muối hạt xông khói và vỏ chanh yuzu.',
        flavor: { umami: 93, acidity: 50, richness: 94 },
        residualAllergens: ['raw_fish'],
      },
    },
  },
  {
    id: 'c12_kinmedai_aburi',
    order: 12,
    shortLabel: 'Kinme',
    category: 'Nigiri',
    nameJp: '金目鯛炙り',
    nameEn: 'Aburi Choshi Golden-Eye Snapper & Charcoal Salt',
    nameVi: 'Nigiri Cá Mắt Vàng Kinmedai Choshi Khò Da Muối Than',
    provenance: 'Choshi, Chiba',
    marketParityVnd: 380_000,
    flavor: { umami: 80, acidity: 54, richness: 68 },
    allergens: ['raw_fish'],
    substitutions: {
      raw_fish: {
        nameEn: 'Fully Roasted Choshi Kinmedai Collar with Kabosu Radish',
        nameVi: 'Má Cá Mắt Vàng Kinmedai Nướng Chín Giòn Củ Cải Kabosu',
        provenance: 'Choshi, Chiba',
        noteEn: 'Roasted through over Kishu charcoal for crisp crimson skin.',
        noteVi: 'Nướng chín thấu trên than trắng Kishu giữ nguyên lớp mỡ da thơm.',
        flavor: { umami: 82, acidity: 56, richness: 70 },
        residualAllergens: [],
      },
    },
  },
  {
    id: 'c13_kuruma_ebi',
    order: 13,
    shortLabel: 'Kuruma',
    category: 'Nigiri',
    nameJp: '車海老',
    nameEn: 'Poached Live Amakusa Imperial Kuruma Prawn',
    nameVi: 'Nigiri Tôm Hùm Đất Hoàng Gia Kuruma Ebi Amakusa',
    provenance: 'Amakusa, Kyushu',
    marketParityVnd: 450_000,
    flavor: { umami: 82, acidity: 44, richness: 56 },
    allergens: ['shellfish'],
    substitutions: {
      shellfish: {
        nameEn: 'Binchotan-Seared Kyushu Blackthroat & Crispy Scales Nigiri',
        nameVi: 'Nigiri Cá Họng Đen Kyushu Nướng Vảy Giòn Không Tôm',
        provenance: 'Amakusa, Kyushu',
        noteEn: 'Shellfish-free Kyushu prized white fish with sweet roasted skin.',
        noteVi: 'Thay tôm bằng cá quý Kyushu nướng vảy giòn, hoàn toàn không hải sản vỏ cứng.',
        flavor: { umami: 84, acidity: 46, richness: 60 },
        residualAllergens: [],
      },
    },
  },
  {
    id: 'c14_nodoguro_shioyaki',
    order: 14,
    shortLabel: 'Nodo',
    category: 'Yakimono',
    nameJp: 'のどぐろ塩焼',
    nameEn: 'Binchotan-Grilled Ishikawa Nodoguro & Kabosu',
    nameVi: 'Cá Họng Đen Nodoguro Ishikawa Nướng Than Binchotan',
    provenance: 'Kanazawa, Ishikawa',
    marketParityVnd: 580_000,
    flavor: { umami: 88, acidity: 60, richness: 82 },
    allergens: [],
    substitutions: {},
  },
  {
    id: 'c15_bafun_uni_nori',
    order: 15,
    shortLabel: 'Uni',
    category: 'Signature',
    nameJp: '馬糞雲丹',
    nameEn: 'Hokkaido Bafun Uni & Oscietra Caviar on Ariake Nori',
    nameVi: 'Nhum Biển Bafun Hokkaido & Trứng Cá Tầm Trên Rong Biển Ariake',
    provenance: 'Rishiri, Hokkaido',
    marketParityVnd: 740_000,
    flavor: { umami: 98, acidity: 38, richness: 92 },
    allergens: ['shellfish', 'raw_fish'],
    substitutions: {
      shellfish: {
        nameEn: 'Seared A5 Wagyu, Périgord Black Truffle & Ariake Nori Handroll',
        nameVi: 'Cuộn Rong Biển Ariake Bò Wagyu A5 Nướng & Nấm Truffle Đen',
        provenance: 'Miyazaki & Ariake Sea',
        noteEn: 'Equivalent-value shellfish-free & cooked signature handroll with black truffle.',
        noteVi: 'Phiên bản đặc trưng thay bằng bò Wagyu A5 chín mềm và nấm Truffle đen.',
        flavor: { umami: 96, acidity: 36, richness: 90 },
        residualAllergens: [],
      },
      raw_fish: {
        nameEn: 'Charcoal-Seared A5 Wagyu & Smoked Egg Yolk Crisp Ariake Nori',
        nameVi: 'Rong Biển Giòn Bò Wagyu A5 Nướng Than & Lòng Đỏ Xông Khói',
        provenance: 'Miyazaki & Ariake Sea',
        noteEn: '100% cooked pregnancy-safe signature handroll with zero raw uni or roe.',
        noteVi: 'Món đặc trưng nấu chín hoàn toàn không nhum sống và không trứng cá sống.',
        flavor: { umami: 94, acidity: 38, richness: 88 },
        residualAllergens: [],
      },
      shellfish_raw_fish: {
        nameEn: 'Seared A5 Wagyu, Périgord Black Truffle & Ariake Nori Handroll',
        nameVi: 'Cuộn Rong Biển Ariake Bò Wagyu A5 Nướng & Nấm Truffle Đen',
        provenance: 'Miyazaki & Ariake Sea',
        noteEn: 'Fully cooked, shellfish-free luxury handroll preserving peak umami richness.',
        noteVi: 'Cuộn rong biển cao cấp chín hoàn toàn, không hải sản vỏ cứng, giữ trọn đỉnh vị umami.',
        flavor: { umami: 96, acidity: 36, richness: 90 },
        residualAllergens: [],
      },
    },
  },
  {
    id: 'c16_miyazaki_wagyu',
    order: 16,
    shortLabel: 'Wagyu',
    category: 'Shiizakana',
    nameJp: '宮崎牛A5',
    nameEn: 'A5 Miyazaki Wagyu Tenderloin over Charcoal & Black Truffle',
    nameVi: 'Thăn Nội Bò Wagyu A5 Miyazaki Nướng Than & Truffle Đen',
    provenance: 'Miyazaki, Kyushu',
    marketParityVnd: 680_000,
    flavor: { umami: 95, acidity: 32, richness: 96 },
    allergens: ['gluten', 'alcohol_free'],
    substitutions: {
      gluten: {
        nameEn: 'A5 Miyazaki Wagyu with 3-Year Tamari & Fresh Shizuoka Wasabi',
        nameVi: 'Bò Wagyu A5 Miyazaki Sốt Tamari 3 Năm & Wasabi Tươi',
        provenance: 'Miyazaki, Kyushu',
        noteEn: 'Served with pure gluten-free aged tamari and freshly grated wasabi root.',
        noteVi: 'Dùng kèm nước tương Tamari không gluten và wasabi tươi mài tay.',
        flavor: { umami: 95, acidity: 34, richness: 94 },
        residualAllergens: ['alcohol_free'],
      },
      alcohol_free: {
        nameEn: 'Charcoal A5 Miyazaki Wagyu with Smoked Sea Salt & Black Truffle',
        nameVi: 'Bò Wagyu A5 Nướng Than Muối Khói & Nấm Truffle (0% Rượu Sốt)',
        provenance: 'Miyazaki, Kyushu',
        noteEn: 'Mirin warishita omitted; seasoned with smoked sea salt & shaved truffle.',
        noteVi: 'Bỏ sốt warishita chứa mirin, dùng muối biển xông khói và truffle bào lát.',
        flavor: { umami: 94, acidity: 32, richness: 94 },
        residualAllergens: [],
      },
    },
  },
  {
    id: 'c17_tokyo_anago',
    order: 17,
    shortLabel: 'Anago',
    category: 'Nigiri',
    nameJp: '煮穴子',
    nameEn: 'Fluffy Tokyo Bay Simmered Anago Sea Eel & Sansho',
    nameVi: 'Nigiri Lươn Biển Vịnh Tokyo Hầm Mềm Phết Sốt Tsume',
    provenance: 'Tokyo Bay',
    marketParityVnd: 390_000,
    flavor: { umami: 84, acidity: 40, richness: 70 },
    allergens: ['gluten', 'alcohol_free'],
    substitutions: {
      gluten: {
        nameEn: 'Tokyo Bay Simmered Anago Shio-Style with Grilled Yuzu Salt',
        nameVi: 'Nigiri Lươn Biển Anago Nướng Muối Yuzu Không Gluten',
        provenance: 'Tokyo Bay',
        noteEn: 'Finished shio-style with yuzu sea salt & sansho—zero wheat tsume glaze.',
        noteVi: 'Phục vụ kiểu nướng muối Yuzu thanh tao không dùng sốt tsume có lúa mì.',
        flavor: { umami: 82, acidity: 46, richness: 66 },
        residualAllergens: [],
      },
      alcohol_free: {
        nameEn: 'Tokyo Bay Anago with Roasted Eel-Bone Kombu Glaze (Zero Mirin)',
        nameVi: 'Nigiri Lươn Biển Anago Sốt Xương Nướng Kombu Không Mirin',
        provenance: 'Tokyo Bay',
        noteEn: 'Caramelized purely from roasted eel bones, kombu and dark Okinawa sugar.',
        noteVi: 'Ninh sốt hoàn toàn từ xương lươn nướng, tảo bẹ và đường đen Okinawa không mirin.',
        flavor: { umami: 83, acidity: 42, richness: 68 },
        residualAllergens: ['gluten'],
      },
    },
  },
  {
    id: 'c18_shizuoka_crown_melon',
    order: 18,
    shortLabel: 'Melon',
    category: 'Mizugashi',
    nameJp: '静岡クラウンメロン',
    nameEn: 'Shizuoka Crown Musk Melon & Ceremonial Uji Matcha',
    nameVi: 'Dưa Lưới Hoàng Gia Shizuoka & Trà Đạo Matcha Uji',
    provenance: 'Shizuoka & Uji, Kyoto',
    marketParityVnd: 260_000,
    flavor: { umami: 44, acidity: 50, richness: 34 },
    allergens: [],
    substitutions: {},
  },
] as const;

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getPairingFlightTier(tierId: PairingFlightTierId): PairingFlightTier {
  const tier = PAIRING_FLIGHT_TIERS.find((item) => item.id === tierId);
  if (!tier) {
    throw new Error(`Unknown pairing flight tier: ${tierId}`);
  }
  return tier;
}

export function getPourForCourseOrder(
  tier: PairingFlightTier,
  courseOrder: number
): PairingPourDetail {
  const match = tier.pours.find(
    (pour) => courseOrder >= pour.courseRange[0] && courseOrder <= pour.courseRange[1]
  );
  return match ?? tier.pours[tier.pours.length - 1]!;
}

/**
 * Resolves a single course deterministically against any subset of the 4 dietary constraints,
 * guaranteeing that residualAllergens has zero intersection with activeConstraints across all
 * 16 possible constraint combinations.
 */
export function resolveSingleCourse(
  course: SeasonalOmakaseCourse,
  activeConstraints: readonly DietaryTag[],
  effectiveTier: PairingFlightTier
): ResolvedOmakaseCourse {
  const constraintSet = new Set<DietaryTag>(activeConstraints);
  const triggered = course.allergens.filter((tag) => constraintSet.has(tag));
  const assignedPour = getPourForCourseOrder(effectiveTier, course.order);

  if (triggered.length === 0) {
    return {
      course,
      isSubstituted: false,
      triggeredConstraints: [],
      servedNameEn: course.nameEn,
      servedNameVi: course.nameVi,
      servedProvenance: course.provenance,
      adaptationNoteEn: 'Served in original seasonal Toyosu/Kyushu preparation.',
      adaptationNoteVi: 'Phục vụ nguyên bản theo mùa từ đấu giá sáng Toyosu/Kyushu.',
      servedFlavor: {
        umami: clampScore(course.flavor.umami),
        acidity: clampScore(course.flavor.acidity),
        richness: clampScore(course.flavor.richness),
      },
      residualAllergens: [...course.allergens],
      assignedPour,
      parityRetainedPercent: 100,
    };
  }

  const needsShellfish = triggered.includes('shellfish');
  const needsRawFish = triggered.includes('raw_fish');
  const needsGluten = triggered.includes('gluten');
  const needsAlcoholFree = triggered.includes('alcohol_free');

  let chosenRule: CourseSubstitutionRule | undefined;
  if (needsShellfish && needsRawFish && course.substitutions.shellfish_raw_fish) {
    chosenRule = course.substitutions.shellfish_raw_fish;
  } else if (needsShellfish && course.substitutions.shellfish) {
    chosenRule = course.substitutions.shellfish;
  } else if (needsRawFish && course.substitutions.raw_fish) {
    chosenRule = course.substitutions.raw_fish;
  } else if (needsGluten && course.substitutions.gluten) {
    chosenRule = course.substitutions.gluten;
  } else if (needsAlcoholFree && course.substitutions.alcohol_free) {
    chosenRule = course.substitutions.alcohol_free;
  }

  let servedNameEn = chosenRule ? chosenRule.nameEn : `${course.nameEn} (Chef Adaptation)`;
  let servedNameVi = chosenRule ? chosenRule.nameVi : `${course.nameVi} (Tinh Chỉnh Bếp Trưởng)`;
  const servedProvenance = chosenRule ? chosenRule.provenance : course.provenance;
  const notesEn: string[] = chosenRule ? [chosenRule.noteEn] : [];
  const notesVi: string[] = chosenRule ? [chosenRule.noteVi] : [];
  const flavorBase = chosenRule ? chosenRule.flavor : course.flavor;
  let residual = new Set<DietaryTag>(chosenRule ? chosenRule.residualAllergens : []);

  // Layer compound glaze/alcohol safety adaptations whenever multiple constraints stack
  if (needsGluten && residual.has('gluten')) {
    residual.delete('gluten');
    if (!servedNameEn.toLowerCase().includes('tamari') && !servedNameEn.toLowerCase().includes('salt')) {
      servedNameEn = `${servedNameEn} · Pure Tamari`;
      servedNameVi = `${servedNameVi} · Tamari Không Gluten`;
    }
    notesEn.push('Finished strictly with 3-year cedar-aged gluten-free tamari.');
    notesVi.push('Hoàn thiện riêng với nước tương Tamari ủ 3 năm không gluten.');
  }

  if (needsAlcoholFree && residual.has('alcohol_free')) {
    residual.delete('alcohol_free');
    if (!servedNameEn.toLowerCase().includes('zero') && !servedNameEn.toLowerCase().includes('salt')) {
      servedNameEn = `${servedNameEn} (0.0% Glaze)`;
      servedNameVi = `${servedNameVi} (Sốt 0.0% Cồn)`;
    }
    notesEn.push('Zero mirin or sake reductions; pure kombu & citrus finish.');
    notesVi.push('Loại bỏ hoàn toàn sốt giảm rượu mirin/sake, thay bằng dashi tảo bẹ.');
  }

  // Defensive safety invariant: never allow a raw_fish or shellfish allergen to survive
  if (needsRawFish && residual.has('raw_fish')) {
    residual.delete('raw_fish');
    servedNameEn = `Binchotan-Seared ${servedNameEn}`;
    servedNameVi = `${servedNameVi} (Nướng Chín Than Binchotan)`;
    notesEn.push('Fully cooked over Kishu binchotan for pregnancy-safe service.');
    notesVi.push('Nướng chín thấu trên than trắng Kishu đảm bảo an toàn tuyệt đối.');
  }
  if (needsShellfish && residual.has('shellfish')) {
    residual.delete('shellfish');
  }

  const servedFlavor: FlavorVector = {
    umami: clampScore(flavorBase.umami),
    acidity: clampScore(flavorBase.acidity),
    richness: clampScore(flavorBase.richness),
  };

  return {
    course,
    isSubstituted: true,
    triggeredConstraints: triggered,
    servedNameEn,
    servedNameVi,
    servedProvenance,
    adaptationNoteEn: notesEn.join(' '),
    adaptationNoteVi: notesVi.join(' '),
    servedFlavor,
    residualAllergens: Array.from(residual),
    assignedPour,
    parityRetainedPercent: 100,
  };
}

export function buildFlavorArcSummary(
  resolvedCourses: readonly ResolvedOmakaseCourse[]
): FlavorArcSummary {
  const points: FlavorArcPoint[] = resolvedCourses.map((entry) => ({
    order: entry.course.order,
    courseId: entry.course.id,
    shortLabel: entry.course.shortLabel,
    umami: entry.servedFlavor.umami,
    acidity: entry.servedFlavor.acidity,
    richness: entry.servedFlavor.richness,
    originalUmami: entry.course.flavor.umami,
    originalAcidity: entry.course.flavor.acidity,
    originalRichness: entry.course.flavor.richness,
    isSubstituted: entry.isSubstituted,
  }));

  const count = Math.max(1, points.length);
  const sumUmami = points.reduce((acc, p) => acc + p.umami, 0);
  const sumAcidity = points.reduce((acc, p) => acc + p.acidity, 0);
  const sumRichness = points.reduce((acc, p) => acc + p.richness, 0);

  let peakUmami = points[0]!;
  let peakAcidity = points[0]!;
  let peakRichness = points[0]!;
  let cumulativeDelta = 0;

  for (const p of points) {
    if (p.umami > peakUmami.umami) peakUmami = p;
    if (p.acidity > peakAcidity.acidity) peakAcidity = p;
    if (p.richness > peakRichness.richness) peakRichness = p;
    cumulativeDelta +=
      Math.abs(p.umami - p.originalUmami) +
      Math.abs(p.acidity - p.originalAcidity) +
      Math.abs(p.richness - p.originalRichness);
  }

  const maxPossibleDelta = count * 300;
  const harmonicBalanceScore = Number(
    Math.max(80, Math.min(100, 100 - (cumulativeDelta / maxPossibleDelta) * 100)).toFixed(1)
  );

  return {
    points,
    averageUmami: Number((sumUmami / count).toFixed(1)),
    averageAcidity: Number((sumAcidity / count).toFixed(1)),
    averageRichness: Number((sumRichness / count).toFixed(1)),
    peakUmamiOrder: peakUmami.order,
    peakAcidityOrder: peakAcidity.order,
    peakRichnessOrder: peakRichness.order,
    harmonicBalanceScore,
  };
}

export function buildReservationAttachmentNote(params: {
  effectiveTier: PairingFlightTier;
  activeConstraints: readonly DietaryTag[];
  substitutedCount: number;
  totalCourses: number;
  averageAbvPercent: number;
  alcoholSafetyOverride: boolean;
}): string {
  const constraintLabels =
    params.activeConstraints.length === 0
      ? 'Standard Shun (No Restrictions)'
      : params.activeConstraints
          .map((id) => LAB_CONSTRAINT_OPTIONS.find((item) => item.id === id)?.labelEn ?? id)
          .join(', ');

  const safetyTag = params.alcoholSafetyOverride ? ' [0.0% ABV Safety Lock]' : '';
  return `[Pairing & Allergen Lab] Flight: ${params.effectiveTier.nameEn} (${params.averageAbvPercent.toFixed(1)}% ABV)${safetyTag} | Dietary: ${constraintLabels} | ${params.substitutedCount}/${params.totalCourses} Chef Substitutions Verified`;
}

/**
 * Merges a generated Lab protocol line into guest.notes idempotently (replacing any prior
 * `[Pairing & Allergen Lab]` line while preserving the guest's manual notes).
 */
export function mergeLabNoteIntoGuestNotes(existingNotes: string, labLine: string): string {
  const cleanedLines = existingNotes
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('[Pairing & Allergen Lab]'));
  return [...cleanedLines, labLine].join('\n');
}

export function evaluatePairingAndAllergens(input: {
  constraints: readonly DietaryTag[];
  pairingTierId: PairingFlightTierId;
  guestCount: number;
}): PairingAllergenSummary {
  const safeGuests = Math.max(1, Math.min(14, Math.round(input.guestCount || 1)));
  // Deduplicate constraints in canonical order
  const canonicalOrder: readonly DietaryTag[] = ['shellfish', 'raw_fish', 'gluten', 'alcohol_free'];
  const activeConstraints = canonicalOrder.filter((tag) => input.constraints.includes(tag));
  const requestedTier = getPairingFlightTier(input.pairingTierId);

  const alcoholFreeActive = activeConstraints.includes('alcohol_free');
  const alcoholSafetyOverride = alcoholFreeActive && requestedTier.containsAlcohol;
  const effectiveTier = alcoholSafetyOverride
    ? getPairingFlightTier('kyoto_tea_flight')
    : requestedTier;

  const resolvedCourses = SEASONAL_18_COURSES.map((course) =>
    resolveSingleCourse(course, activeConstraints, effectiveTier)
  );
  const flavorArc = buildFlavorArcSummary(resolvedCourses);

  const totalVolumeMlPerGuest = effectiveTier.pours.reduce((acc, p) => acc + p.volumeMl, 0);
  const caffeineMgPerGuest = effectiveTier.pours.reduce((acc, p) => acc + p.caffeineMg, 0);

  let averageAbvPercent = 0;
  let peakAbvPercent = 0;
  let standardDrinksPerGuest = 0;

  if (effectiveTier.containsAlcohol && !alcoholFreeActive && totalVolumeMlPerGuest > 0) {
    const weightedAbv = effectiveTier.pours.reduce(
      (acc, pour) => acc + pour.abvPercent * pour.volumeMl,
      0
    );
    averageAbvPercent = Number((weightedAbv / totalVolumeMlPerGuest).toFixed(1));
    peakAbvPercent = Number(
      Math.max(...effectiveTier.pours.map((pour) => pour.abvPercent)).toFixed(1)
    );
    // Pure ethanol (ml) * density (0.789 g/ml) / 14g per standard drink
    const totalPureEthanolGrams = effectiveTier.pours.reduce(
      (acc, pour) => acc + pour.volumeMl * (pour.abvPercent / 100) * 0.789,
      0
    );
    standardDrinksPerGuest = Number((totalPureEthanolGrams / 14).toFixed(1));
  }

  const substitutedCoursesCount = resolvedCourses.filter((c) => c.isSubstituted).length;
  const originalCoursesCount = resolvedCourses.length - substitutedCoursesCount;

  const perGuestPriceVnd = effectiveTier.pricePerGuestVnd;
  const perGuestPriceUsd = Number((perGuestPriceVnd / EXCHANGE_RATE_VND_PER_USD).toFixed(2));
  const totalFlightPriceVnd = perGuestPriceVnd * safeGuests;
  const totalFlightPriceUsd = Number((totalFlightPriceVnd / EXCHANGE_RATE_VND_PER_USD).toFixed(2));

  const reservationAttachmentNote = buildReservationAttachmentNote({
    effectiveTier,
    activeConstraints,
    substitutedCount: substitutedCoursesCount,
    totalCourses: resolvedCourses.length,
    averageAbvPercent,
    alcoholSafetyOverride,
  });

  return {
    guestCount: safeGuests,
    activeConstraints,
    requestedTierId: input.pairingTierId,
    effectiveTier,
    alcoholSafetyOverride,
    isZeroProof: averageAbvPercent === 0,
    averageAbvPercent,
    peakAbvPercent,
    standardDrinksPerGuest,
    totalVolumeMlPerGuest,
    caffeineMgPerGuest,
    perGuestPriceVnd,
    perGuestPriceUsd,
    totalFlightPriceVnd,
    totalFlightPriceUsd,
    totalCourses: resolvedCourses.length,
    originalCoursesCount,
    substitutedCoursesCount,
    courses: resolvedCourses,
    flavorArc,
    reservationAttachmentNote,
  };
}
