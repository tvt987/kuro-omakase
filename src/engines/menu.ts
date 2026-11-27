export type CourseId = 'tsuki' | 'kaze' | 'kuro';
export type PairingId = 'none' | 'artisan-tea' | 'sake-curated' | 'grand-cru';
export type DietaryTag = 'shellfish' | 'raw_fish' | 'gluten' | 'alcohol_free';

export interface DishSubstitution {
  nameEn: string;
  nameVi: string;
  noteEn: string;
  noteVi: string;
}

export interface TastingDish {
  id: string;
  order: number;
  category: string;
  nameJp: string;
  nameEn: string;
  nameVi: string;
  origin: string;
  descriptionEn: string;
  descriptionVi: string;
  allergens: readonly DietaryTag[];
  substitutions: Partial<Record<DietaryTag, DishSubstitution>>;
}

export interface TastingCourse {
  id: CourseId;
  kanji: string;
  nameEn: string;
  nameVi: string;
  subtitleEn: string;
  subtitleVi: string;
  courseCount: number;
  priceVnd: number;
  featured: boolean;
  seasonNoteEn: string;
  seasonNoteVi: string;
  image: string;
  dishes: readonly TastingDish[];
}

export interface PairingOption {
  id: PairingId;
  kanji: string;
  nameEn: string;
  nameVi: string;
  poursLabelEn: string;
  poursLabelVi: string;
  priceVnd: number;
  containsAlcohol: boolean;
  highlightsEn: readonly string[];
  highlightsVi: readonly string[];
}

export interface EvaluatedDish {
  dish: TastingDish;
  status: 'safe' | 'substituted';
  triggeredFilters: DietaryTag[];
  activeSubstitution: DishSubstitution | null;
}

export interface DietaryEvaluationResult {
  courseId: CourseId;
  totalCount: number;
  safeCount: number;
  substitutedCount: number;
  dishes: EvaluatedDish[];
  pairingAlcoholConflict: boolean;
  recommendedPairingId: PairingId | null;
}

export const DIETARY_FILTER_META: readonly {
  id: DietaryTag;
  labelEn: string;
  labelVi: string;
  detailEn: string;
  detailVi: string;
}[] = [
  {
    id: 'shellfish',
    labelEn: 'No Shellfish',
    labelVi: 'Không Hải Sản Vỏ Cứng',
    detailEn: 'Excludes uni, crab, prawn, abalone & bivalves',
    detailVi: 'Loại trừ nhum biển, cua, tôm, bào ngư và sò',
  },
  {
    id: 'raw_fish',
    labelEn: 'No Raw Fish',
    labelVi: 'Không Cá Sống',
    detailEn: 'Binchotan-seared, poached & steamed preparations only',
    detailVi: 'Chuyển toàn bộ sang kỹ thuật nướng than Binchotan, hấp và áp chảo chín',
  },
  {
    id: 'gluten',
    labelEn: 'Gluten-Free',
    labelVi: 'Không Gluten',
    detailEn: '3-year aged pure tamari & rice-vinegar shari throughout',
    detailVi: 'Thay toàn bộ bằng nước tương Tamari nguyên chất ủ 3 năm',
  },
  {
    id: 'alcohol_free',
    labelEn: 'Alcohol-Free',
    labelVi: 'Không Cồn',
    detailEn: 'Zero mirin/sake reductions & Kyoto ceremonial tea pairing',
    detailVi: 'Không dùng rượu mirin/sake nấu sốt & gợi ý ghép cặp Trà Đạo Kyoto',
  },
] as const;

const DISH_LIBRARY: Record<string, Omit<TastingDish, 'order'>> = {
  dashi_welcome: {
    id: 'dashi_welcome',
    category: 'Sakizuke',
    nameJp: '一番出汁',
    nameEn: 'First-Draw Rishiri Kombu & Bonito Ichiban Dashi',
    nameVi: 'Nước Dùng Ichiban Dashi Tảo Bẹ Rishiri & Cá Ngừ Bào',
    origin: 'Hokkaido & Makurazaki',
    descriptionEn: 'Clear amber broth steeped at 62°C to awaken the palate with pure umami.',
    descriptionVi: 'Nước dùng trong suốt ủ ở đúng 62°C đánh thức vị giác bằng vị ngọt umami thuần khiết.',
    allergens: [],
    substitutions: {},
  },
  chawanmushi_truffle: {
    id: 'chawanmushi_truffle',
    category: 'Mushimono',
    nameJp: '雲丹茶碗蒸し',
    nameEn: 'Silken Chawanmushi with Snow Crab & Yuzu Zest',
    nameVi: 'Trứng Hấp Chawanmushi Cua Tuyết Matsuba & Vỏ Yuzu',
    origin: 'Hyogo',
    descriptionEn: 'Custard steamed in porcelain glazed with delicate crab ankle dashi.',
    descriptionVi: 'Trứng hấp mịn như lụa phủ sốt dashi cua tuyết thơm thanh vị vỏ cam Yuzu.',
    allergens: ['shellfish', 'gluten'],
    substitutions: {
      shellfish: {
        nameEn: 'Matsutake Mushroom & Smoked Duck Dashi Chawanmushi',
        nameVi: 'Trứng Hấp Chawanmushi Nấm Tùng Nhung Matsutake & Dashi Vịt Khói',
        noteEn: 'Prepared with forest Matsutake broth instead of crustacean stock',
        noteVi: 'Thay thế hoàn toàn bằng nước dùng nấm tùng nhung Matsutake rừng sâu',
      },
      gluten: {
        nameEn: 'Tamari-Glazed Snow Crab & Yuzu Chawanmushi',
        nameVi: 'Trứng Hấp Chawanmushi Cua Tuyết Sốt Tamari Không Gluten',
        noteEn: 'Seasoned exclusively with certified gluten-free Kishibori tamari',
        noteVi: 'Nêm nếm riêng bằng nước tương Tamari không gluten ủ thùng gỗ tuyết tùng',
      },
    },
  },
  tai_sashimi: {
    id: 'tai_sashimi',
    category: 'Otsukuri',
    nameJp: '明石鯛',
    nameEn: 'Kombu-Cured Akashi Red Sea Bream Sashimi',
    nameVi: 'Sashimi Cá Tráp Đỏ Akashi Ủ Tảo Bẹ Kombu',
    origin: 'Hyogo Strait',
    descriptionEn: '48-hour kobujime cure served with flaky Awaji sea salt and fresh Shizuoka wasabi.',
    descriptionVi: 'Ủ tảo bẹ 48 giờ, dùng kèm muối biển hoa tuyết Awaji và wasabi tươi mài tay.',
    allergens: ['raw_fish'],
    substitutions: {
      raw_fish: {
        nameEn: 'Binchotan-Seared Akashi Sea Bream with Sudachi Citrus',
        nameVi: 'Cá Tráp Đỏ Akashi Áp Than Binchotan & Chanh Sudachi',
        noteEn: 'Gently seared through over white charcoal for crisp skin and tender cooked flesh',
        noteVi: 'Nướng chín mềm trên than trắng Binchotan giữ da giòn thơm tinh dầu cam chanh',
      },
    },
  },
  botan_ebi: {
    id: 'botan_ebi',
    category: 'Otsukuri',
    nameJp: '牡丹海老',
    nameEn: 'Sweet Hokkaido Botan Ebi with Roasted Shell Reduction',
    nameVi: 'Tôm Ngọt Botan Ebi Hokkaido & Sốt Gạch Tôm Rang',
    origin: 'Mashike, Hokkaido',
    descriptionEn: 'Velvety sweet prawn crowned with toasted tomalley emulsion and lime zest.',
    descriptionVi: 'Thịt tôm ngọt dẻo tự nhiên điểm sốt gạch tôm rang thơm và chút vỏ chanh xanh.',
    allergens: ['shellfish', 'raw_fish', 'alcohol_free'],
    substitutions: {
      shellfish: {
        nameEn: 'Poached Hokkaido Kinmedai with Ginger Blossom Oil',
        nameVi: 'Cá Mắt Vàng Kinmedai Hấp Chậm Dầu Hoa Gừng',
        noteEn: 'Shellfish-free seasonal white fish replacement',
        noteVi: 'Thay thế bằng cá thịt trắng thượng hạng theo mùa hoàn toàn không vỏ cứng',
      },
      raw_fish: {
        nameEn: 'Charcoal-Grilled Botan Ebi with Sea Salt & Yuzu Kosho',
        nameVi: 'Tôm Botan Ebi Nướng Than Trắng Muối Biển & Yuzu Kosho',
        noteEn: 'Fully cooked over Kishu binchotan charcoal',
        noteVi: 'Nướng chín hoàn toàn trên than trắng Kishu Binchotan',
      },
      alcohol_free: {
        nameEn: 'Botan Ebi with Citrus-Dashi Glaze (Zero Sake)',
        nameVi: 'Tôm Botan Ebi Sốt Cam Chanh Dashi Không Cồn',
        noteEn: 'Sake reduction replaced with cold-pressed kabosu dashi',
        noteVi: 'Bỏ hoàn toàn sốt giảm rượu sake, thay bằng dashi cam chanh Kabosu ép lạnh',
      },
    },
  },
  akami_zuke: {
    id: 'akami_zuke',
    category: 'Nigiri',
    nameJp: '赤身漬け',
    nameEn: '10-Day Aged Oma Bluefin Akami Zuke Nigiri',
    nameVi: 'Nigiri Cá Ngừ Vây Xanh Oma Akami Ủ 10 Ngày',
    origin: 'Oma, Aomori',
    descriptionEn: 'Lean bluefin loin marinated briefly in warm nikiri soy over red-vinegar shari.',
    descriptionVi: 'Thăn cá ngừ Oma ủ khô 10 ngày nhúng nhanh sốt nikiri ấm đặt trên cơm giấm đỏ.',
    allergens: ['raw_fish', 'gluten', 'alcohol_free'],
    substitutions: {
      raw_fish: {
        nameEn: 'Charcoal-Seared Oma Bluefin Tataki Nigiri (Well-Seared)',
        nameVi: 'Nigiri Cá Ngừ Oma Nướng Chín Tái Khói Than Binchotan',
        noteEn: 'Seared thoroughly over binchotan embers with grated ginger',
        noteVi: 'Nướng chín kỹ bằng than Binchotan phủ gừng tươi mài nhuyễn',
      },
      gluten: {
        nameEn: 'Tamari-Marinated Oma Bluefin Akami Nigiri',
        nameVi: 'Nigiri Cá Ngừ Oma Akami Ủ Tamari Không Gluten',
        noteEn: 'Brushed with gluten-free aged tamari instead of wheat soy',
        noteVi: 'Phết nước tương Tamari không chứa lúa mì thay vì shoyu truyền thống',
      },
      alcohol_free: {
        nameEn: 'Oma Bluefin Akami with Kombu-Soy Cure (No Mirin)',
        nameVi: 'Nigiri Cá Ngừ Oma Akami Sốt Kombu Không Mirin',
        noteEn: 'Prepared without boiled mirin or sake',
        noteVi: 'Pha chế sốt ướp hoàn toàn không sử dụng rượu mirin hay sake',
      },
    },
  },
  chutoro_nigiri: {
    id: 'chutoro_nigiri',
    category: 'Nigiri',
    nameJp: '中トロ',
    nameEn: '14-Day Dry-Aged Hon-Maguro Chutoro Nigiri',
    nameVi: 'Nigiri Bụng Cá Ngừ Trung Chutoro Ủ Khô 14 Ngày',
    origin: 'Toyosu Auction',
    descriptionEn: 'Balanced marbling melting effortlessly at 37°C body-warm akazu rice.',
    descriptionVi: 'Vân mỡ mịn màng tan chảy tức thì trên hạt cơm akazu ấm chuẩn 37°C.',
    allergens: ['raw_fish', 'gluten'],
    substitutions: {
      raw_fish: {
        nameEn: 'Binchotan-Torched Chutoro Belly with Smoked Sea Salt',
        nameVi: 'Nigiri Bụng Cá Ngừ Chutoro Nướng Chín Muối Biển Xông Khói',
        noteEn: 'Richly caramelized over binchotan until fully cooked',
        noteVi: 'Áp than trắng chín đều tạo lớp mỡ cá ngừ béo ngậy thơm khói',
      },
      gluten: {
        nameEn: '14-Day Aged Chutoro with Pure Tamari Glaze',
        nameVi: 'Nigiri Chutoro Ủ 14 Ngày Phết Tamari Nguyên Chất',
        noteEn: 'Gluten-free tamari brush glaze',
        noteVi: 'Sử dụng nước tương Tamari không gluten tinh khiết',
      },
    },
  },
  otoro_binchotan: {
    id: 'otoro_binchotan',
    category: 'Nigiri',
    nameJp: '大トロ炭火',
    nameEn: 'Kishu Charcoal-Kissed Hon-Maguro Otoro Nigiri',
    nameVi: 'Nigiri Đại Bụng Cá Ngừ Otoro Áp Than Hồng Kishu',
    origin: 'Oma, Aomori',
    descriptionEn: 'Prime fatty tuna pressed directly with glowing white binchotan coal.',
    descriptionVi: 'Phần đại bụng béo thượng hạng áp trực tiếp viên than đỏ rực tỏa hương quyến rũ.',
    allergens: ['raw_fish', 'gluten'],
    substitutions: {
      raw_fish: {
        nameEn: 'A5 Miyazaki Wagyu Ribeye Charcoal Nigiri',
        nameVi: 'Nigiri Thăn Bò Wagyu A5 Miyazaki Nướng Than Hồng',
        noteEn: 'Replaced with seared A5 Miyazaki Wagyu when avoiding raw fish',
        noteVi: 'Thay thế bằng thịt bò Wagyu A5 Miyazaki nướng chín mềm tan trong miệng',
      },
      gluten: {
        nameEn: 'Charcoal-Kissed Otoro with Smoked Maldon Salt',
        nameVi: 'Nigiri Otoro Áp Than Muối Hạt Maldon Không Gluten',
        noteEn: 'Finished with smoked sea salt & yuzu instead of soy',
        noteVi: 'Hoàn thiện bằng muối biển xông khói và vỏ chanh yuzu không dùng nước tương',
      },
    },
  },
  kohada_nigiri: {
    id: 'kohada_nigiri',
    category: 'Nigiri',
    nameJp: '小肌',
    nameEn: 'Edomae Vinegar-Cured Kohada Gizzard Shad',
    nameVi: 'Nigiri Cá Mòi Kohada Muối Giấm Chuẩn Edomae',
    origin: 'Amakusa, Kumamoto',
    descriptionEn: 'The benchmark of Edomae mastery: silver skin scored and cured in red vinegar.',
    descriptionVi: 'Thước đo bản lĩnh nghệ nhân Edomae: cá da bạc khía mịn muối giấm đỏ thanh tao.',
    allergens: ['raw_fish'],
    substitutions: {
      raw_fish: {
        nameEn: 'Simmered Anago Sea Eel with Sansho Pepper',
        nameVi: 'Nigiri Lươn Biển Anago Hầm Mềm Tiêu Sansho',
        noteEn: 'Fluffy steamed & broiled sea eel replacing cured silver fish',
        noteVi: 'Lươn biển hầm mềm nướng thơm thay thế cho cá sống muối giấm',
      },
    },
  },
  nodoguro_yakimono: {
    id: 'nodoguro_yakimono',
    category: 'Yakimono',
    nameJp: 'のどぐろ塩焼',
    nameEn: 'Binchotan-Grilled Ishikawa Nodoguro (Blackthroat Seaperch)',
    nameVi: 'Cá Họng Đen Nodoguro Ishikawa Nướng Than Binchotan',
    origin: 'Kanazawa, Ishikawa',
    descriptionEn: 'Known as white-flesh toro; crispy blistered skin over grated daikon & kabosu.',
    descriptionVi: 'Được mệnh danh là "Otoro thịt trắng"; lớp da giòn rụm dùng kèm củ cải mài và cam Kabosu.',
    allergens: [],
    substitutions: {},
  },
  uni_caviar: {
    id: 'uni_caviar',
    category: 'Signature',
    nameJp: '馬糞雲丹',
    nameEn: 'Hokkaido Bafun Uni & Oscietra Caviar on Crispy Ariake Nori',
    nameVi: 'Nhum Biển Bafun Hokkaido & Trứng Cá Tầm Oscietra Trên Rong Biển Ariake',
    origin: 'Rishiri, Hokkaido',
    descriptionEn: 'Creamy golden sea urchin layered with nutty caviar and first-harvest toasted nori.',
    descriptionVi: 'Nhum biển vàng óng béo ngọt kết hợp trứng cá tầm Oscietra trên lá rong biển nướng giòn.',
    allergens: ['shellfish', 'raw_fish'],
    substitutions: {
      shellfish: {
        nameEn: 'Seared Hokkaido Scallop-Free Black Truffle & Wagyu Handroll',
        nameVi: 'Cuộn Rong Biển Ariake Bò Wagyu Nướng & Nấm Truffle Đen',
        noteEn: '100% shellfish-free signature handroll featuring A5 Wagyu & Périgord truffle',
        noteVi: 'Phiên bản cuộn rong biển thượng hạng thay bằng bò Wagyu A5 và nấm Truffle đen',
      },
      raw_fish: {
        nameEn: 'Charcoal-Seared A5 Wagyu & Oscietra Caviar Crisp Nori',
        nameVi: 'Rong Biển Giòn Bò Wagyu A5 Nướng Than & Nấm Truffle',
        noteEn: 'Fully cooked signature bite without raw marine roe or uni',
        noteVi: 'Món đặc trưng nấu chín hoàn toàn không sử dụng nguyên liệu sống',
      },
    },
  },
  abalone_liver: {
    id: 'abalone_liver',
    category: 'Mushimono',
    nameJp: '蒸し鮑肝ソース',
    nameEn: '6-Hour Sake-Steamed Chiba Abalone with Warm Liver Emulsion',
    nameVi: 'Bào Ngư Chiba Hấp Sake 6 Giờ & Sốt Gan Bào Ngư Béo',
    origin: 'Chiba',
    descriptionEn: 'Fork-tender abalone finished with warm shari folded into rich kimo sauce.',
    descriptionVi: 'Bào ngư mềm tan hấp 6 giờ, thưởng thức cùng cơm giấm đỏ trộn sốt gan bào ngư đậm đà.',
    allergens: ['shellfish', 'alcohol_free'],
    substitutions: {
      shellfish: {
        nameEn: 'Slow-Braised Maitake & Black Garlic Confit over Akazu Shari',
        nameVi: 'Nấm Maitake Kho Chậm Tỏi Đen Ủ Lên Men Trên Cơm Akazu',
        noteEn: 'Earthy umami vegetable-dashi glaze with zero mollusk or shellfish',
        noteVi: 'Hương vị umami sâu lắng từ nấm rừng và tỏi đen, hoàn toàn không bào ngư',
      },
      alcohol_free: {
        nameEn: '6-Hour Kombu-Dashi Steamed Abalone (Zero Sake)',
        nameVi: 'Bào Ngư Chiba Hấp Nước Dùng Kombu 6 Giờ Không Cồn',
        noteEn: 'Steamed in pure Rishiri kelp infusion rather than junmai sake',
        noteVi: 'Hấp chậm bằng nước dùng tảo bẹ Rishiri nguyên chất thay cho rượu Sake',
      },
    },
  },
  anago_tsume: {
    id: 'anago_tsume',
    category: 'Nigiri',
    nameJp: '煮穴子',
    nameEn: 'Tokyo Bay Fluffy Simmered Anago Sea Eel',
    nameVi: 'Nigiri Lươn Biển Vịnh Tokyo Hầm Mềm Phết Sốt Tsume',
    origin: 'Tokyo Bay',
    descriptionEn: 'Cloud-soft simmered sea eel glazed with reduced eel-bone caramel & sansho.',
    descriptionVi: 'Lươn biển mềm tơi như mây phủ sốt tsume ninh xương lươn sánh mịn và tiêu xanh Sansho.',
    allergens: ['gluten', 'alcohol_free'],
    substitutions: {
      gluten: {
        nameEn: 'Tokyo Bay Anago with Grilled Yuzu Sea Salt',
        nameVi: 'Nigiri Lươn Biển Anago Nướng Muối Biển & Vỏ Yuzu Không Gluten',
        noteEn: 'Served shio-style without wheat-containing tsume glaze',
        noteVi: 'Phục vụ kiểu nướng muối thanh tao bỏ qua lớp sốt tsume có lúa mì',
      },
      alcohol_free: {
        nameEn: 'Anago Sea Eel Glazed with Roasted Bone Broth & Yuzu (No Mirin)',
        nameVi: 'Nigiri Lươn Biển Anago Sốt Xương Nướng Không Mirin',
        noteEn: 'Caramelized purely with kombu, roasted bones and brown sugar',
        noteVi: 'Sốt sánh hoàn toàn không sử dụng rượu mirin hay sake',
      },
    },
  },
  kegani_sunomono: {
    id: 'kegani_sunomono',
    category: 'Sunomono',
    nameJp: '毛蟹土佐酢',
    nameEn: 'Hokkaido Hairy Crab with Tosazu Gelee & Chrysanthemum',
    nameVi: 'Cua Lông Kegani Hokkaido Thạch Giấm Tosazu & Hoa Cúc',
    origin: 'Abashiri, Hokkaido',
    descriptionEn: 'Hand-picked sweet hairy crab dressed in shimmering dashi vinegar jelly.',
    descriptionVi: 'Thịt cua lông tách tay ngọt thanh phủ thạch giấm dashi long lanh và cánh hoa cúc vàng.',
    allergens: ['shellfish', 'gluten', 'alcohol_free'],
    substitutions: {
      shellfish: {
        nameEn: 'Kyoto Yuba Silk Tofu & Pickled Myoga Tosazu Gelee',
        nameVi: 'Tàu Hũ Ki Lụa Kyoto & Hoa Gừng Myoga Thạch Giấm Thanh',
        noteEn: 'Artisanal Kyoto yuba replacement with crisp autumn aromatics',
        noteVi: 'Thay thế bằng tàu hũ ki tươi Kyoto béo mịn kết hợp hoa gừng Nhật thanh mát',
      },
      gluten: {
        nameEn: 'Hairy Crab with Pure Rice-Vinegar Citrus Gelee',
        nameVi: 'Cua Lông Kegani Thạch Giấm Gạo Nguyên Chất Không Gluten',
        noteEn: 'Gluten-free rice vinegar gelee without wheat soy',
        noteVi: 'Thạch giấm gạo lên men tự nhiên không sử dụng xì dầu lúa mì',
      },
      alcohol_free: {
        nameEn: 'Hairy Crab with Cold-Pressed Yuzu Vinegar Gelee',
        nameVi: 'Cua Lông Kegani Thạch Giấm Yuzu Không Cồn',
        noteEn: 'Prepared without mirin in the vinegar dressing',
        noteVi: 'Điều vị bằng nước cốt chanh Yuzu tươi không chứa mirin',
      },
    },
  },
  matsutake_dobin: {
    id: 'matsutake_dobin',
    category: 'Owan',
    nameJp: '松茸土瓶蒸し',
    nameEn: 'Autumn Matsutake Mushroom & Pike Conger Dobin-Mushi',
    nameVi: 'Súp Ấm Gốm Dobin-Mushi Nấm Tùng Nhung Matsutake & Cá Hamo',
    origin: 'Nagano & Kyoto',
    descriptionEn: 'Fragrant pine mushroom broth poured from an earthen teapot with fresh sudachi.',
    descriptionVi: 'Nước súp nấm tùng nhung thơm nức rót từ ấm gốm đất nung cùng vài giọt chanh Sudachi.',
    allergens: [],
    substitutions: {},
  },
  wagyu_sukiyaki: {
    id: 'wagyu_sukiyaki',
    category: 'Shiizakana',
    nameJp: '宮崎牛A5',
    nameEn: 'A5 Miyazaki Wagyu Tenderloin over Charcoal & Black Truffle',
    nameVi: 'Thăn Nội Bò Wagyu A5 Miyazaki Nướng Than & Nấm Truffle Đen',
    origin: 'Miyazaki Prefecture',
    descriptionEn: 'Smoky marbled beef glazed with cured egg yolk velvet and shaved truffle.',
    descriptionVi: 'Thịt bò thượng hạng nướng than trắng dùng kèm sốt lòng đỏ trứng ủ và nấm Truffle bào lát.',
    allergens: ['gluten', 'alcohol_free'],
    substitutions: {
      gluten: {
        nameEn: 'A5 Miyazaki Wagyu with Aged Tamari & Shizuoka Wasabi',
        nameVi: 'Bò Wagyu A5 Miyazaki Sốt Tamari Không Gluten & Wasabi Tươi',
        noteEn: 'Glazed with pure tamari and freshly grated wasabi root',
        noteVi: 'Dùng kèm nước tương Tamari không gluten và wasabi tươi mài tại chỗ',
      },
      alcohol_free: {
        nameEn: 'Charcoal A5 Miyazaki Wagyu with Smoked Sea Salt & Truffle',
        nameVi: 'Bò Wagyu A5 Nướng Than Muối Khói & Truffle (Không Rượu Sốt)',
        noteEn: 'Served without mirin-based warishita tare',
        noteVi: 'Bỏ sốt warishita chứa mirin, giữ trọn vị ngọt thịt bò cùng muối khói',
      },
    },
  },
  kuruma_ebi: {
    id: 'kuruma_ebi',
    category: 'Nigiri',
    nameJp: '車海老',
    nameEn: 'Poached Live Imperial Kuruma Prawn Nigiri',
    nameVi: 'Nigiri Tôm Hùm Đất Hoàng Gia Kuruma Ebi Luộc Nóng',
    origin: 'Amakusa, Kyushu',
    descriptionEn: 'Blanched moments before serving so the sweet prawn arrives warm on akazu shari.',
    descriptionVi: 'Chần chín vừa tới ngay trước khi nắm, thịt tôm giòn ngọt còn ấm nóng trên nền cơm đỏ.',
    allergens: ['shellfish'],
    substitutions: {
      shellfish: {
        nameEn: 'Charcoal-Seared Kinmedai Golden Eye Snapper Nigiri',
        nameVi: 'Nigiri Cá Mắt Vàng Kinmedai Áp Than Binchotan',
        noteEn: 'Shellfish-free prime nigiri course',
        noteVi: 'Thay bằng cá mắt vàng Kinmedai nướng da giòn không hải sản vỏ cứng',
      },
    },
  },
  kinmedai_nigiri: {
    id: 'kinmedai_nigiri',
    category: 'Nigiri',
    nameJp: '金目鯛炙り',
    nameEn: 'Aburi Choshi Golden-Eye Snapper with Charcoal Salt',
    nameVi: 'Nigiri Cá Mắt Vàng Kinmedai Choshi Khò Da Muối Than',
    origin: 'Choshi, Chiba',
    descriptionEn: 'Blistered crimson skin releasing sweet subcutaneous oil balanced by lime.',
    descriptionVi: 'Lớp da đỏ thẫm khò cháy cạnh tiết lớp mỡ ngọt tự nhiên cân bằng cùng chút chanh xanh.',
    allergens: ['raw_fish'],
    substitutions: {
      raw_fish: {
        nameEn: 'Fully Roasted Kinmedai Collar with Ponzu Radish',
        nameVi: 'Má Cá Mắt Vàng Kinmedai Nướng Chín Giòn Củ Cải Ponzu',
        noteEn: 'Roasted thoroughly over binchotan coals',
        noteVi: 'Nướng chín thấu trên than trắng giữ trọn độ mọng nước',
      },
    },
  },
  castella_tamago: {
    id: 'castella_tamago',
    category: 'Tamago',
    nameJp: '芝海老玉子焼',
    nameEn: 'Souffle Castella Tamagoyaki',
    nameVi: 'Trứng Nướng Bông Lan Castella Tamago',
    origin: 'House Specialty',
    descriptionEn: 'Baked 75 minutes with mountain yam and sweet prawn into golden sponge cake.',
    descriptionVi: 'Nướng chậm suốt 75 phút cùng củ mài Nhật và thịt tôm nghiền mịn như bánh bông lan.',
    allergens: ['shellfish', 'alcohol_free'],
    substitutions: {
      shellfish: {
        nameEn: 'Free-Range Egg & Kyoto Yamaimo Castella Tamago',
        nameVi: 'Trứng Nướng Castella Khoai Mài Kyoto (Không Tôm)',
        noteEn: 'Crafted purely with heritage eggs and grated mountain yam',
        noteVi: 'Đánh bông từ trứng gà thả vườn và củ mài Nhật, hoàn toàn không tôm',
      },
      alcohol_free: {
        nameEn: 'Honey-Glazed Castella Tamago (Zero Mirin)',
        nameVi: 'Trứng Nướng Castella Mật Ong Rừng (Không Mirin)',
        noteEn: 'Sweetened with wildflower honey rather than hon-mirin',
        noteVi: 'Tạo vị ngọt thanh bằng mật ong hoa rừng thay cho rượu mirin',
      },
    },
  },
  aka_miso: {
    id: 'aka_miso',
    category: 'Tomewan',
    nameJp: '赤出汁味噌汁',
    nameEn: '3-Year Aged Hatcho Red Miso Soup with Nameko & Mitsuba',
    nameVi: 'Súp Miso Đỏ Hatcho Ủ 3 Năm Nấm Nameko & Rau Mitsuba',
    origin: 'Okazaki, Aichi',
    descriptionEn: 'Deep savory finish brewed with toasted fish-bone dashi and silky mushrooms.',
    descriptionVi: 'Bát súp kết màn đậm đà từ tương miso đỏ ủ 3 năm, nấm trơn Nameko và lá Mitsuba.',
    allergens: [],
    substitutions: {},
  },
  shizuoka_melon: {
    id: 'shizuoka_melon',
    category: 'Mizugashi',
    nameJp: '静岡クラウンメロン',
    nameEn: 'Shizuoka Crown Musk Melon & Hand-Whisked Uji Matcha',
    nameVi: 'Dưa Lưới Hoàng Gia Shizuoka & Trà Matcha Uji Đánh Tay',
    origin: 'Shizuoka & Uji, Kyoto',
    descriptionEn: 'Single-vine crown melon chilled to 12°C paired with ceremonial Uji usucha.',
    descriptionVi: 'Dưa lưới trồng một quả mỗi cây ướp lạnh 12°C thưởng thức cùng bát trà Matcha Uji nóng.',
    allergens: [],
    substitutions: {},
  },
};

function pickDishes(ids: readonly string[]): TastingDish[] {
  return ids.map((id, index) => {
    const base = DISH_LIBRARY[id];
    if (!base) {
      throw new Error(`Unknown dish id: ${id}`);
    }
    return {
      ...base,
      order: index + 1,
    };
  });
}

export const TASTING_COURSES: readonly TastingCourse[] = [
  {
    id: 'tsuki',
    kanji: '月',
    nameEn: 'Tsuki · 12-Course',
    nameVi: 'Tsuki · Nguyệt (12 Món)',
    subtitleEn: 'Essential Edomae progression & seasonal Toyosu nigiri',
    subtitleVi: 'Hành trình Edomae tinh tuyển & 7 phẩm nigiri cá tươi Toyosu',
    courseCount: 12,
    priceVnd: 3_200_000,
    featured: false,
    seasonNoteEn: 'Ideal introductory evening at the Hinoki counter (2 hours).',
    seasonNoteVi: 'Lựa chọn tinh gọn thanh lịch cho buổi tối đầu tiên tại quầy Hinoki (2 giờ).',
    image: './images/hero-hinoki.webp',
    dishes: pickDishes([
      'dashi_welcome',
      'chawanmushi_truffle',
      'tai_sashimi',
      'akami_zuke',
      'chutoro_nigiri',
      'kohada_nigiri',
      'kinmedai_nigiri',
      'nodoguro_yakimono',
      'anago_tsume',
      'castella_tamago',
      'aka_miso',
      'shizuoka_melon',
    ]),
  },
  {
    id: 'kaze',
    kanji: '風',
    nameEn: 'Kaze · 16-Course Signature',
    nameVi: 'Kaze · Phong Tuyệt Phẩm (16 Món)',
    subtitleEn: 'Aged Hon-Maguro trio, Hokkaido Bafun Uni & Binchotan Nodoguro',
    subtitleVi: 'Bộ ba cá ngừ Oma ủ khô, Nhum biển Hokkaido & cá Nodoguro than trắng',
    courseCount: 16,
    priceVnd: 4_800_000,
    featured: true,
    seasonNoteEn: 'Head Itamae Kenji Takahashi’s signature Kyoto-Edomae dialogue.',
    seasonNoteVi: 'Thực đơn đại diện cho phong cách đối thoại Kyoto-Edomae của Bếp Trưởng Kenji.',
    image: './images/kaiseki-dish.webp',
    dishes: pickDishes([
      'dashi_welcome',
      'chawanmushi_truffle',
      'tai_sashimi',
      'botan_ebi',
      'matsutake_dobin',
      'akami_zuke',
      'chutoro_nigiri',
      'otoro_binchotan',
      'kohada_nigiri',
      'kinmedai_nigiri',
      'kuruma_ebi',
      'nodoguro_yakimono',
      'uni_caviar',
      'anago_tsume',
      'castella_tamago',
      'shizuoka_melon',
    ]),
  },
  {
    id: 'kuro',
    kanji: '黒',
    nameEn: "Kuro Grand · 20-Course Chef's Table",
    nameVi: 'Kuro Grand · Huyền Đỉnh (20 Món)',
    subtitleEn: 'Full Toyosu auction showcase, Abalone kimo, Kegani crab & A5 Wagyu',
    subtitleVi: 'Trọn vẹn tinh hoa đấu giá Toyosu: Bào ngư sốt gan, Cua lông Kegani & Wagyu A5',
    courseCount: 20,
    priceVnd: 7_500_000,
    featured: false,
    seasonNoteEn: 'Includes complimentary Private Tatami fee when reserved for 4–6 guests.',
    seasonNoteVi: 'Miễn phí phụ thu phòng Tatami riêng tư khi đặt nhóm từ 4–6 thực khách.',
    image: './images/sake-craft.webp',
    dishes: pickDishes([
      'dashi_welcome',
      'chawanmushi_truffle',
      'tai_sashimi',
      'botan_ebi',
      'kegani_sunomono',
      'matsutake_dobin',
      'abalone_liver',
      'akami_zuke',
      'chutoro_nigiri',
      'otoro_binchotan',
      'kohada_nigiri',
      'kinmedai_nigiri',
      'kuruma_ebi',
      'nodoguro_yakimono',
      'uni_caviar',
      'wagyu_sukiyaki',
      'anago_tsume',
      'castella_tamago',
      'aka_miso',
      'shizuoka_melon',
    ]),
  },
] as const;

export const PAIRING_OPTIONS: readonly PairingOption[] = [
  {
    id: 'none',
    kanji: '茶',
    nameEn: 'A La Carte / Complimentary Roasted Hojicha',
    nameVi: 'Gọi Lẻ / Trà Rang Hojicha Miễn Phí',
    poursLabelEn: 'House Kyoto Hojicha',
    poursLabelVi: 'Trà rang Hojicha phục vụ suốt bữa',
    priceVnd: 0,
    containsAlcohol: false,
    highlightsEn: ['Complimentary hot & cold-brew Kyoto Hojicha', 'Select sake bottles tableside'],
    highlightsVi: ['Trà rang Hojicha Kyoto nóng/lạnh miễn phí', 'Tự do chọn chai rượu từ hầm tại bàn'],
  },
  {
    id: 'artisan-tea',
    kanji: '銘茶',
    nameEn: 'Kyoto Ceremonial Tea Pairing',
    nameVi: 'Ghép Cặp Trà Đạo Hoàng Gia Kyoto',
    poursLabelEn: '5 Zero-Proof Infusions',
    poursLabelVi: '5 Phẩm Trà Không Cồn',
    priceVnd: 1_100_000,
    containsAlcohol: false,
    highlightsEn: [
      'Ice-drip Uji Gokou Gyokuro (14-hour extraction)',
      'Smoked Kaga Bocha stem tea & Aged 2014 Yuzu Oolong',
    ],
    highlightsVi: [
      'Trà Ngọc Lộ Uji Gyokuro chiết xuất đá lạnh 14 giờ',
      'Trà cọng rang Kaga Bocha & Ô Long Yuzu ủ 2014',
    ],
  },
  {
    id: 'sake-curated',
    kanji: '銘酒',
    nameEn: 'Sommelier Junmai Daiginjo Sake Pairing',
    nameVi: 'Ghép Cặp Sake Junmai Daiginjo Tuyển Chọn',
    poursLabelEn: '6 Rare Brewery Pours',
    poursLabelVi: '6 Ly Sake Thượng Hạng',
    priceVnd: 2_400_000,
    containsAlcohol: true,
    highlightsEn: [
      'Juyondai Nakadori, Aramasa No.6 X-Type & Kokuryu Ishidaya',
      'Served in custom Edo Kiriko crystal & warmed tin chirori',
    ],
    highlightsVi: [
      'Juyondai Nakadori, Aramasa No.6 X-Type & Kokuryu Ishidaya',
      'Rót trong ly pha lê cắt tay Edo Kiriko & bình thiếc hâm ấm thủ công',
    ],
  },
  {
    id: 'grand-cru',
    kanji: '特選',
    nameEn: 'Burgundy & Rare Sake Grand Cru Pairing',
    nameVi: 'Ghép Cặp Rượu Vang Burgundy & Sake Tuyệt Phẩm',
    poursLabelEn: '8 Prestige Pours',
    poursLabelVi: '8 Ly Danh Tửu Thượng Đỉnh',
    priceVnd: 4_200_000,
    containsAlcohol: true,
    highlightsEn: [
      'Krug Grande Cuvée 171e, Meursault 1er Cru Les Perrières',
      'Juyondai Ryusen & 1998 Aged Koshu finale',
    ],
    highlightsVi: [
      'Champagne Krug Grande Cuvée 171e, Meursault 1er Cru Les Perrières',
      'Juyondai Ryusen & Koshu cổ 1998 cho món kết',
    ],
  },
] as const;

export function getCourseById(courseId: CourseId): TastingCourse {
  const course = TASTING_COURSES.find((c) => c.id === courseId);
  if (!course) {
    throw new Error(`Unknown course: ${courseId}`);
  }
  return course;
}

export function getPairingById(pairingId: PairingId): PairingOption {
  const pairing = PAIRING_OPTIONS.find((p) => p.id === pairingId);
  if (!pairing) {
    throw new Error(`Unknown pairing: ${pairingId}`);
  }
  return pairing;
}

/**
 * Evaluates every dish in the chosen tasting course against active dietary / allergen filters,
 * returning exact chef substitutions and checking whether the selected beverage pairing
 * conflicts with an Alcohol-Free preference.
 */
export function evaluateCourseForDietary(
  courseId: CourseId,
  activeFilters: readonly DietaryTag[],
  pairingId: PairingId = 'none'
): DietaryEvaluationResult {
  const course = getCourseById(courseId);
  const pairing = getPairingById(pairingId);
  const filterSet = new Set<DietaryTag>(activeFilters);

  const priorityOrder: readonly DietaryTag[] = ['shellfish', 'raw_fish', 'gluten', 'alcohol_free'];

  const evaluatedDishes: EvaluatedDish[] = course.dishes.map((dish) => {
    const triggered = dish.allergens.filter((tag) => filterSet.has(tag));
    if (triggered.length === 0) {
      return {
        dish,
        status: 'safe',
        triggeredFilters: [],
        activeSubstitution: null,
      };
    }

    // Pick the highest-priority chef substitution available for triggered dietary filters
    let chosenSub: DishSubstitution | null = null;
    for (const tag of priorityOrder) {
      if (triggered.includes(tag) && dish.substitutions[tag]) {
        chosenSub = dish.substitutions[tag]!;
        break;
      }
    }

    if (!chosenSub) {
      chosenSub = {
        nameEn: `Chef Custom ${dish.category} Adaptation`,
        nameVi: `Biến Tấu Riêng Của Bếp Trưởng (${dish.category})`,
        noteEn: 'Tailored individually to accommodate all selected dietary notes.',
        noteVi: 'Điều chỉnh nguyên liệu riêng đáp ứng trọn vẹn yêu cầu dị ứng.',
      };
    }

    return {
      dish,
      status: 'substituted',
      triggeredFilters: triggered,
      activeSubstitution: chosenSub,
    };
  });

  const substitutedCount = evaluatedDishes.filter((d) => d.status === 'substituted').length;
  const safeCount = evaluatedDishes.length - substitutedCount;
  const pairingAlcoholConflict = filterSet.has('alcohol_free') && pairing.containsAlcohol;

  return {
    courseId,
    totalCount: evaluatedDishes.length,
    safeCount,
    substitutedCount,
    dishes: evaluatedDishes,
    pairingAlcoholConflict,
    recommendedPairingId: pairingAlcoholConflict ? 'artisan-tea' : null,
  };
}
