using System.Globalization;
using KuroOmakase.Domain.Models;

namespace KuroOmakase.Domain.Services;

public sealed class ProvenanceSommelierService
{
    public const decimal ColdChainMinOptimalC = 0.4m;
    public const decimal ColdChainMaxOptimalC = 1.8m;
    public const int JukuseiMinDay = 1;
    public const int JukuseiMaxDay = 14;

    public const int BuyoutMinGuests = 6;
    public const int BuyoutMaxGuests = 12;
    public const decimal BuyoutServiceChargeRate = 0.10m;
    public const decimal BuyoutVatRate = 0.08m;
    public const decimal BuyoutDepositRate = 0.30m;
    public const decimal ExchangeRateVndPerUsd = 25_000m;

    public static readonly IReadOnlyList<string> SupportedBeverageModes =
    [
        "artisanal_sake",
        "rare_japanese_tea"
    ];

    private sealed record NetaSpec(
        string NetaId,
        string Name,
        string NameJp,
        string HarvestRegion,
        string PortCoordinates,
        int HoursSinceAuction,
        decimal CoreTempC,
        string VesselMethod,
        int BaseUmami,
        int PeakUmami,
        int PeakUmamiDay,
        int PeakWindowStart,
        int PeakWindowEnd,
        double RiseSigma,
        double DecaySigma,
        double InitialFirmness,
        double SofteningRate,
        CourseChemicalProfileDto DefaultProfile,
        string AgingNote);

    private sealed record BottleSpec(
        string BottleId,
        string Name,
        string BreweryOrEstate,
        string Region,
        string BeverageMode,
        decimal NihonshuDo,
        decimal Acidity,
        int? SeimaibuaiPercent,
        string? TeaCraftMetric,
        decimal AbvPercent,
        int BaseTempC,
        CourseChemicalProfileDto TargetProfile,
        string TastingFocus);

    private sealed record CellarBottleSpec(
        string BottleId,
        string Name,
        string Origin,
        long PriceVnd,
        bool IsZeroProof);

    private static readonly IReadOnlyList<NetaSpec> NetaSpecs =
    [
        new(
            "oma_hon_maguro_otoro",
            "Oma Hon-Maguro Otoro",
            "大間本鮪・大トロ",
            "Oma Strait, Aomori",
            "41.53°N · 140.91°E",
            18,
            0.6m,
            "Single-line pole caught · Ikejime neural spike",
            54, 99, 11, 9, 12, 3.8, 3.1, 92, 0.085,
            new(94, 96, 34, 62),
            "High-lipid winter bluefin belly requires 9–12 days wrapped in cedar-linen inside our 0.6°C aging locker to convert ATP into velvet inosinate umami."),
        new(
            "hokkaido_bafun_uni",
            "Hokkaido Bafun Uni",
            "利尻馬糞雲丹",
            "Rishiri, Hokkaido",
            "45.18°N · 141.24°E",
            14,
            0.8m,
            "Kelp-fed cold-water harvest · Saltwater tray pack",
            86, 98, 2, 1, 3, 1.4, 2.3, 76, 0.165,
            new(78, 98, 86, 15),
            "Rishiri kelp-fed tongues peak within 24–72 hours of Toyosu wooden-box grading before delicate cell walls begin weeping moisture."),
        new(
            "toyama_shiro_ebi",
            "Toyama Shiro Ebi",
            "富山白海老",
            "Toyama Bay",
            "36.85°N · 137.21°E",
            15,
            0.5m,
            "Deep-canyon dawn trawl · Hand-peeled at 1°C",
            72, 86, 2, 1, 3, 1.5, 2.4, 84, 0.155,
            new(28, 74, 92, 10),
            "Translucent glass shrimp briefly rested on Rishiri kombu for 24–48 hours concentrates crystalline glycine sweetness while retaining snap."),
        new(
            "awaji_nodoguro",
            "Awaji Nodoguro",
            "淡路島喉黒",
            "Awaji Island",
            "34.38°N · 134.84°E",
            19,
            1.1m,
            "Seto Inland line catch · Shinkei-jime spinal wire",
            62, 95, 6, 5, 8, 2.8, 2.9, 88, 0.105,
            new(88, 88, 48, 84),
            "Known as white-fleshed toro, Awaji Nodoguro peaks on Days 5–8 before Kishu binchotan searing unlocks its smoky subcutaneous oil."),
        new(
            "kyushu_kuruma_ebi",
            "Kyushu Kuruma Ebi",
            "天草車海老",
            "Amakusa, Kyushu",
            "32.46°N · 130.19°E",
            16,
            1.4m,
            "Live oxygen-chilled sawdust transit · Poached a la minute",
            82, 90, 1, 1, 2, 1.2, 2.2, 95, 0.175,
            new(36, 80, 74, 22),
            "Imperial tiger prawns must be served within 24–48 hours while live glycogen reserves convert cleanly into sweet snap upon 78°C poaching."),
        new(
            "shizuoka_kinmedai",
            "Shizuoka Kinmedai",
            "静岡金目鯛",
            "Suruga Bay, Shizuoka",
            "35.01°N · 138.49°E",
            17,
            0.9m,
            "Deep-reef drop line · Blood-drained cold seawater",
            60, 92, 5, 4, 7, 2.5, 3.0, 90, 0.11,
            new(66, 82, 58, 68),
            "Four to seven days of humidity-controlled wet-aging softens firm deep-water fibers so aburi skin blistering balances delicate sweetness.")
    ];

    private static readonly IReadOnlyDictionary<string, NetaSpec> NetaById =
        NetaSpecs.ToDictionary(n => n.NetaId, StringComparer.OrdinalIgnoreCase);

    private static readonly IReadOnlyList<BottleSpec> BottleCatalog =
    [
        // Artisanal Sake (6)
        new(
            "juyondai_shichitare",
            "Juyondai Shichitare Nijikkan Junmai Daiginjo",
            "Takagi Shuzo",
            "Yamagata",
            "artisanal_sake",
            2.0m, 1.3m, 35, null, 15.5m, 8,
            new(85, 92, 42, 45),
            "Silken white-melon aromatics and polished 35% Yamada Nishiki sweetness cushion rich inosinate umami without overshadowing aged fish."),
        new(
            "aramasa_no6_xtype",
            "Aramasa No.6 X-Type Direct Press",
            "Aramasa Shuzo",
            "Akita",
            "artisanal_sake",
            -1.5m, 1.9m, 40, null, 13.0m, 6,
            new(72, 80, 68, 30),
            "Vibrant Kyokai No.6 lactic acidity (1.9) slices effortlessly through creamy lipid texture while amplifying marine sweetness."),
        new(
            "isojiman_nakadori_35",
            "Isojiman Nakadori 35 Junmai Daiginjo",
            "Isojiman Shuzo",
            "Shizuoka",
            "artisanal_sake",
            4.5m, 1.2m, 35, null, 16.0m, 9,
            new(35, 75, 90, 18),
            "Crisp +4.5 dry Shizuoka minerality mirrors pristine shellfish brine and delicate white-flesh translucence with zero residual heaviness."),
        new(
            "kokuryu_ishidaya",
            "Kokuryu Ishidaya Aged Junmai Daiginjo",
            "Kokuryu Shuzo",
            "Fukui",
            "artisanal_sake",
            3.5m, 1.4m, 35, null, 16.0m, 12,
            new(68, 90, 62, 55),
            "Low-temperature bottle maturation weaves silky umami depth with clean dry poise across mid-weight seared and aged courses."),
        new(
            "kenbishi_kuromatsu_yamahai",
            "Kenbishi Kuromatsu Aged Yamahai",
            "Kenbishi Shuzo",
            "Hyogo",
            "artisanal_sake",
            0.5m, 1.8m, 70, null, 17.0m, 46,
            new(92, 95, 25, 88),
            "Warmed to Jo-kan (46°C), its 70% yamahai amino-acid density and cedar spice melt seamlessly into smoky binchotan fat."),
        new(
            "tedorigawa_yamahai_daiginjo",
            "Tedorigawa Yamahai Daiginjo",
            "Yoshidagura",
            "Ishikawa",
            "artisanal_sake",
            5.0m, 1.6m, 45, null, 16.2m, 42,
            new(82, 84, 48, 78),
            "Gentle Nuru-kan warmth unlocks Noto cedar aromatics and a crisp +5.0 dry finish tailored for charcoal-kissed coastal fish."),

        // Rare Japanese Tea Pairing / Zero-Proof (6)
        new(
            "uji_gokou_gyokuro",
            "14-Hour Ice-Drip Uji Gokou Gyokuro",
            "Horii Shichimeien",
            "Uji, Kyoto",
            "rare_japanese_tea",
            1.0m, 1.1m, null, "21-Day Reed-Shaded · 1st Flush", 0.0m, 5,
            new(58, 98, 82, 18),
            "Pure ice-drip L-theanine creates a dashi-like marine resonance that locks synergistically with uni and peak-umami neta at 0.0% ABV."),
        new(
            "wazuka_sencha_mizudashi",
            "Wazuka Single-Garden Sencha Mizudashi",
            "Wazuka Highland Estate",
            "Wazuka, Kyoto",
            "rare_japanese_tea",
            4.0m, 1.4m, null, "Asamushi Light-Steam Cold Brew", 0.0m, 7,
            new(28, 74, 92, 12),
            "Crystalline mountain-spring astringency cleanses delicate crustacean sweetness with brisk botanical precision."),
        new(
            "kaga_bocha_smoked",
            "Smoked Kaga Bocha Roasted Stem Tea",
            "Maruhachi Seichajo",
            "Ishikawa",
            "rare_japanese_tea",
            2.5m, 1.3m, null, "First-Flush Stem Roast · Low Caffeine", 0.0m, 48,
            new(86, 84, 35, 90),
            "Warmed toasted-stem aromatics echo Kishu binchotan smoke while natural catechins dissolve rich fatty finishes cleanly."),
        new(
            "ujitawara_aged_yuzu_oolong",
            "2014 Aged Yuzu-Infused Kyoto Oolong",
            "Ujitawara Artisan Cellar",
            "Ujitawara, Kyoto",
            "rare_japanese_tea",
            3.0m, 1.8m, null, "12-Year Clay-Jar Matured · Kochi Yuzu", 0.0m, 12,
            new(84, 82, 52, 68),
            "Bright yuzu peel acidity (1.8) and aged oolong viscosity cut marbled belly richness while framing subtle charcoal notes."),
        new(
            "kyobancha_iribancha_ember",
            "Kyoto Iribancha Hearth-Smoked Leaf",
            "Ippodo Heritage Lot",
            "Kyoto",
            "rare_japanese_tea",
            1.5m, 1.5m, null, "Late-Winter Wood-Fired Roast", 0.0m, 50,
            new(92, 90, 24, 95),
            "Served hot at 50°C, its campfire-cedar character mirrors deeply charred high-fat cuts like binchotan otoro and nodoguro."),
        new(
            "tsukigase_kabusecha",
            "Nara Tsukigase Shaded Kabusecha",
            "Tsukigase Organic Garden",
            "Nara",
            "rare_japanese_tea",
            2.0m, 1.2m, null, "14-Day Shaded Mountain Cultivar", 0.0m, 10,
            new(64, 88, 66, 42),
            "Velvety chlorophyll sweetness and soft umami bridge delicate raw sea fish and medium-aged Edomae nigiri gracefully.")
    ];

    private static readonly IReadOnlyDictionary<string, long> BuyoutMenuTierPricesVnd =
        new Dictionary<string, long>(StringComparer.OrdinalIgnoreCase)
        {
            ["tsuki"] = 3_600_000,
            ["kaiseki"] = 5_400_000,
            ["imperial_oma"] = 8_200_000
        };

    private static readonly IReadOnlyDictionary<string, long> BuyoutPairingTierPricesVnd =
        new Dictionary<string, long>(StringComparer.OrdinalIgnoreCase)
        {
            ["none"] = 0,
            ["rare_tea_flight"] = 1_200_000,
            ["artisanal_sake_flight"] = 2_600_000,
            ["grand_cru_cellar_flight"] = 4_400_000
        };

    private static readonly IReadOnlyDictionary<string, CellarBottleSpec> CellarBottleCatalog =
        new Dictionary<string, CellarBottleSpec>(StringComparer.OrdinalIgnoreCase)
        {
            ["juyondai_ryusen"] = new("juyondai_ryusen", "Juyondai Ryusen Junmai Daiginjo 720ml", "Takagi Shuzo, Yamagata", 18_500_000, false),
            ["krug_clos_du_mesnil"] = new("krug_clos_du_mesnil", "Krug Clos du Mesnil Blanc de Blancs 2008", "Reims, Champagne", 36_000_000, false),
            ["aramasa_ikoku_oak"] = new("aramasa_ikoku_oak", "Aramasa Private Mizunara Cask Reserve", "Aramasa Shuzo, Akita", 12_000_000, false),
            ["uji_gyokuro_vintage_tin"] = new("uji_gyokuro_vintage_tin", "1999 Aged Uji Tencha Ceremonial Reserve", "Uji, Kyoto (Zero-Proof)", 6_500_000, true)
        };

    public static IReadOnlyList<SeasonalNetaDto> SeasonalNetaCatalog { get; } =
        NetaSpecs.Select(ToNetaDto).ToArray();

    public ProvenanceCatalogResponse GetCatalog() =>
        new(
            ColdChainMinOptimalC,
            ColdChainMaxOptimalC,
            BuyoutMinGuests,
            BuyoutMaxGuests,
            SeasonalNetaCatalog,
            SupportedBeverageModes,
            BuyoutMenuTierPricesVnd.Keys.ToArray(),
            BuyoutPairingTierPricesVnd.Keys.ToArray());

    public static string EvaluateColdChainTemperature(decimal tempC)
    {
        if (tempC >= ColdChainMinOptimalC && tempC <= ColdChainMaxOptimalC)
        {
            return "OPTIMAL_COLD_CHAIN";
        }
        if (tempC >= 0.0m && tempC < ColdChainMinOptimalC)
        {
            return "ICE_CRYSTAL_RISK";
        }
        if (tempC > ColdChainMaxOptimalC && tempC <= 3.0m)
        {
            return "ELEVATED_WATCH";
        }
        return "COLD_CHAIN_BREACH";
    }

    public static string ClassifyJukuseiWindow(int day, int peakWindowStart, int peakWindowEnd)
    {
        if (day < peakWindowStart)
        {
            return "EARLY_MATURATION";
        }
        if (day <= peakWindowEnd)
        {
            return "PEAK_SHUN_WINDOW";
        }
        return "PAST_PEAK";
    }

    public static (string Romaji, string Kanji) ClassifyServingTemperature(int tempC) =>
        tempC switch
        {
            <= 7 => ("Yukibie", "雪冷え"),
            <= 11 => ("Hana-bie", "花冷え"),
            <= 20 => ("Suzu-bie", "涼冷え"),
            <= 43 => ("Nuru-kan", "ぬる燗"),
            <= 47 => ("Jo-kan", "上燗"),
            _ => ("Atsukan", "熱燗")
        };

    public static int ComputeDynamicServingTempC(int baseTempC, CourseChemicalProfileDto profile)
    {
        if (baseTempC <= 18)
        {
            var shift = (int)Math.Round(
                (profile.FatRichness - 50) * 0.04 + (profile.SmokeChar - 50) * 0.03,
                MidpointRounding.AwayFromZero);
            return Math.Clamp(baseTempC + shift, 5, 18);
        }

        var warmShift = (int)Math.Round(
            (profile.FatRichness - 70) * 0.08 + (profile.SmokeChar - 70) * 0.08,
            MidpointRounding.AwayFromZero);
        return Math.Clamp(baseTempC + warmShift, 40, 50);
    }

    public JukuseiEvaluationDto EvaluateJukusei(string netaId, int selectedDay, decimal? overrideTempC = null)
    {
        if (!NetaById.TryGetValue(netaId, out var spec))
        {
            throw new ArgumentException($"Unknown seasonal neta '{netaId}'.", nameof(netaId));
        }

        var clampedDay = Math.Clamp(selectedDay, JukuseiMinDay, JukuseiMaxDay);
        var floorUmami = Math.Max(22, spec.BaseUmami - 28);
        var points = new List<JukuseiCurvePointDto>(JukuseiMaxDay);

        for (var day = JukuseiMinDay; day <= JukuseiMaxDay; day++)
        {
            var isRising = day <= spec.PeakUmamiDay;
            var sigma = isRising ? spec.RiseSigma : spec.DecaySigma;
            var diff = day - spec.PeakUmamiDay;
            var gauss = Math.Exp(-0.5 * (diff / sigma) * (diff / sigma));
            var lowerBound = isRising ? spec.BaseUmami : floorUmami;
            var rawUmami = lowerBound + (spec.PeakUmami - lowerBound) * gauss;
            var inosinateUmami = Math.Clamp((int)Math.Round(rawUmami, MidpointRounding.AwayFromZero), 15, 100);

            var rawFirmness = spec.InitialFirmness * Math.Exp(-spec.SofteningRate * (day - 1));
            var textureFirmness = Math.Clamp((int)Math.Round(rawFirmness, MidpointRounding.AwayFromZero), 14, 100);

            points.Add(new JukuseiCurvePointDto(
                day,
                inosinateUmami,
                textureFirmness,
                ClassifyJukuseiWindow(day, spec.PeakWindowStart, spec.PeakWindowEnd)));
        }

        var activePoint = points[clampedDay - 1];
        var effectiveTemp = overrideTempC ?? spec.CoreTempC;

        return new JukuseiEvaluationDto(
            ToNetaDto(spec),
            clampedDay,
            EvaluateColdChainTemperature(effectiveTemp),
            activePoint,
            spec.PeakUmamiDay,
            spec.PeakUmami,
            spec.PeakWindowStart,
            spec.PeakWindowEnd,
            points);
    }

    public PrivateBuyoutPricingDto CalculatePrivateBuyout(PrivateBuyoutRequest request)
    {
        var guestCount = Math.Clamp(request.GuestCount, BuyoutMinGuests, BuyoutMaxGuests);
        var menuKey = request.MenuTier.Trim().ToLowerInvariant();
        var pairingKey = request.PairingTier.Trim().ToLowerInvariant();

        var menuUnit = BuyoutMenuTierPricesVnd[menuKey];
        var pairingUnit = BuyoutPairingTierPricesVnd[pairingKey];

        var allocations = new List<CellarAllocationLineDto>();
        long cellarSubtotalVnd = 0;

        if (request.CellarBottleQuantities is not null)
        {
            foreach (var pair in request.CellarBottleQuantities)
            {
                if (!CellarBottleCatalog.TryGetValue(pair.Key, out var bottle))
                {
                    continue;
                }
                var qty = Math.Clamp(pair.Value, 0, 6);
                if (qty <= 0)
                {
                    continue;
                }
                var sub = bottle.PriceVnd * qty;
                cellarSubtotalVnd += sub;
                allocations.Add(new CellarAllocationLineDto(
                    bottle.BottleId,
                    bottle.Name,
                    bottle.Origin,
                    qty,
                    bottle.PriceVnd,
                    sub,
                    bottle.IsZeroProof));
            }
        }

        var menuSubtotalVnd = menuUnit * guestCount;
        var pairingSubtotalVnd = pairingUnit * guestCount;
        var netSubtotalVnd = menuSubtotalVnd + pairingSubtotalVnd + cellarSubtotalVnd;

        var serviceChargeVnd = (long)Math.Round(netSubtotalVnd * BuyoutServiceChargeRate, MidpointRounding.AwayFromZero);
        var vatVnd = (long)Math.Round((netSubtotalVnd + serviceChargeVnd) * BuyoutVatRate, MidpointRounding.AwayFromZero);
        var grandTotalVnd = netSubtotalVnd + serviceChargeVnd + vatVnd;
        var depositVnd = (long)Math.Round(grandTotalVnd * BuyoutDepositRate, MidpointRounding.AwayFromZero);
        var balanceDueVnd = grandTotalVnd - depositVnd;
        var perGuestEffectiveVnd = (long)Math.Round((decimal)grandTotalVnd / guestCount, MidpointRounding.AwayFromZero);

        return new PrivateBuyoutPricingDto(
            guestCount,
            menuKey,
            pairingKey,
            menuSubtotalVnd,
            pairingSubtotalVnd,
            cellarSubtotalVnd,
            netSubtotalVnd,
            BuyoutServiceChargeRate,
            serviceChargeVnd,
            BuyoutVatRate,
            vatVnd,
            grandTotalVnd,
            Math.Round(grandTotalVnd / ExchangeRateVndPerUsd, 2, MidpointRounding.AwayFromZero),
            BuyoutDepositRate,
            depositVnd,
            Math.Round(depositVnd / ExchangeRateVndPerUsd, 2, MidpointRounding.AwayFromZero),
            balanceDueVnd,
            perGuestEffectiveVnd,
            allocations);
    }

    public static bool TryValidatePairingRequest(
        SakePairingRequest? request,
        out string? errorMessage,
        out string normalizedMode,
        out CourseChemicalProfileDto resolvedProfile)
    {
        normalizedMode = "artisanal_sake";
        resolvedProfile = new CourseChemicalProfileDto(50, 50, 50, 50);

        if (request is null)
        {
            errorMessage = "Request body is required.";
            return false;
        }

        if (string.IsNullOrWhiteSpace(request.BeverageMode))
        {
            errorMessage = $"beverageMode is required. Supported values: {string.Join(", ", SupportedBeverageModes)}.";
            return false;
        }

        var modeKey = request.BeverageMode.Trim().ToLowerInvariant();
        if (!SupportedBeverageModes.Contains(modeKey, StringComparer.OrdinalIgnoreCase))
        {
            errorMessage = $"Unknown beverageMode '{request.BeverageMode}'. Supported values: {string.Join(", ", SupportedBeverageModes)}.";
            return false;
        }
        normalizedMode = modeKey;

        NetaSpec? resolvedNeta = null;
        if (!string.IsNullOrWhiteSpace(request.NetaId))
        {
            if (!NetaById.TryGetValue(request.NetaId.Trim(), out resolvedNeta))
            {
                errorMessage = $"Unknown netaId '{request.NetaId}'. Supported values: {string.Join(", ", NetaById.Keys)}.";
                return false;
            }
        }

        if (request.JukuseiDay.HasValue && (request.JukuseiDay.Value < JukuseiMinDay || request.JukuseiDay.Value > JukuseiMaxDay))
        {
            errorMessage = $"jukuseiDay must be between {JukuseiMinDay} and {JukuseiMaxDay}.";
            return false;
        }

        if (request.CourseProfile is null)
        {
            if (resolvedNeta is null)
            {
                errorMessage = "courseProfile is required unless a valid netaId is provided.";
                return false;
            }
            resolvedProfile = resolvedNeta.DefaultProfile;
        }
        else
        {
            var p = request.CourseProfile;
            if (p.FatRichness < 0 || p.FatRichness > 100 ||
                p.UmamiIntensity < 0 || p.UmamiIntensity > 100 ||
                p.BrineDelicacy < 0 || p.BrineDelicacy > 100 ||
                p.SmokeChar < 0 || p.SmokeChar > 100)
            {
                errorMessage = "All courseProfile dimensions (fatRichness, umamiIntensity, brineDelicacy, smokeChar) must be between 0 and 100.";
                return false;
            }
            resolvedProfile = p;
        }

        if (request.Buyout is not null)
        {
            var b = request.Buyout;
            if (b.GuestCount < BuyoutMinGuests || b.GuestCount > BuyoutMaxGuests)
            {
                errorMessage = $"buyout.guestCount must be between {BuyoutMinGuests} and {BuyoutMaxGuests} private counter seats.";
                return false;
            }
            if (string.IsNullOrWhiteSpace(b.MenuTier) || !BuyoutMenuTierPricesVnd.ContainsKey(b.MenuTier.Trim()))
            {
                errorMessage = $"Unknown buyout.menuTier '{b.MenuTier}'. Supported values: {string.Join(", ", BuyoutMenuTierPricesVnd.Keys)}.";
                return false;
            }
            if (string.IsNullOrWhiteSpace(b.PairingTier) || !BuyoutPairingTierPricesVnd.ContainsKey(b.PairingTier.Trim()))
            {
                errorMessage = $"Unknown buyout.pairingTier '{b.PairingTier}'. Supported values: {string.Join(", ", BuyoutPairingTierPricesVnd.Keys)}.";
                return false;
            }
            if (b.CellarBottleQuantities is not null)
            {
                foreach (var kv in b.CellarBottleQuantities)
                {
                    if (!CellarBottleCatalog.ContainsKey(kv.Key))
                    {
                        errorMessage = $"Unknown cellar bottle '{kv.Key}'. Supported bottles: {string.Join(", ", CellarBottleCatalog.Keys)}.";
                        return false;
                    }
                    if (kv.Value < 0 || kv.Value > 6)
                    {
                        errorMessage = $"Cellar bottle quantity for '{kv.Key}' must be between 0 and 6.";
                        return false;
                    }
                }
            }
        }

        errorMessage = null;
        return true;
    }

    public SakePairingResponse EvaluatePairing(
        CourseChemicalProfileDto profile,
        string beverageMode,
        string? netaId = null,
        int? jukuseiDay = null,
        PrivateBuyoutRequest? buyout = null)
    {
        var normalizedMode = beverageMode.Trim().ToLowerInvariant();
        var candidates = BottleCatalog
            .Where(b => string.Equals(b.BeverageMode, normalizedMode, StringComparison.OrdinalIgnoreCase))
            .ToArray();

        var scored = candidates
            .Select(bottle =>
            {
                var dFat = Math.Abs(profile.FatRichness - bottle.TargetProfile.FatRichness);
                var dUmami = Math.Abs(profile.UmamiIntensity - bottle.TargetProfile.UmamiIntensity);
                var dBrine = Math.Abs(profile.BrineDelicacy - bottle.TargetProfile.BrineDelicacy);
                var dSmoke = Math.Abs(profile.SmokeChar - bottle.TargetProfile.SmokeChar);

                var weightedDistance = dFat * 0.32m + dUmami * 0.28m + dBrine * 0.20m + dSmoke * 0.20m;

                var synergyBonus = 0m;
                if (profile.FatRichness >= 75 && bottle.Acidity >= 1.6m)
                {
                    synergyBonus += 3m;
                }
                if (profile.SmokeChar >= 70 && bottle.BaseTempC >= 40)
                {
                    synergyBonus += 3m;
                }
                if (profile.BrineDelicacy >= 75 && bottle.BaseTempC <= 10 && bottle.NihonshuDo >= 3.0m)
                {
                    synergyBonus += 3m;
                }
                if (profile.UmamiIntensity >= 85 &&
                    ((bottle.SeimaibuaiPercent.HasValue && bottle.SeimaibuaiPercent.Value <= 40) ||
                     string.Equals(bottle.BottleId, "uji_gokou_gyokuro", StringComparison.OrdinalIgnoreCase)))
                {
                    synergyBonus += 2m;
                }

                var rawScore = 100m - weightedDistance * 1.15m + synergyBonus;
                var compatibilityScore = Math.Clamp((int)Math.Round(rawScore, MidpointRounding.AwayFromZero), 0, 100);
                var servingTempC = ComputeDynamicServingTempC(bottle.BaseTempC, profile);
                var (romaji, kanji) = ClassifyServingTemperature(servingTempC);
                var rationale = BuildRationale(bottle, profile, servingTempC, romaji);

                var dto = new SommelierBottleRecommendationDto(
                    bottle.BottleId,
                    bottle.Name,
                    bottle.BreweryOrEstate,
                    bottle.Region,
                    bottle.BeverageMode,
                    compatibilityScore,
                    servingTempC,
                    romaji,
                    kanji,
                    bottle.NihonshuDo,
                    bottle.Acidity,
                    bottle.SeimaibuaiPercent,
                    bottle.TeaCraftMetric,
                    bottle.AbvPercent,
                    rationale);

                return (WeightedDistance: weightedDistance, Recommendation: dto);
            })
            .OrderByDescending(x => x.Recommendation.CompatibilityScore)
            .ThenBy(x => x.WeightedDistance)
            .ThenBy(x => x.Recommendation.BottleId, StringComparer.Ordinal)
            .Select(x => x.Recommendation)
            .ToArray();

        JukuseiEvaluationDto? netaProvenance = null;
        if (!string.IsNullOrWhiteSpace(netaId) && NetaById.TryGetValue(netaId.Trim(), out var netaSpec))
        {
            var effectiveDay = jukuseiDay ?? netaSpec.PeakUmamiDay;
            netaProvenance = EvaluateJukusei(netaSpec.NetaId, effectiveDay);
        }

        PrivateBuyoutPricingDto? buyoutPricing = buyout is not null
            ? CalculatePrivateBuyout(buyout)
            : null;

        return new SakePairingResponse(
            normalizedMode,
            profile,
            scored[0],
            scored,
            netaProvenance,
            buyoutPricing);
    }

    private static string BuildRationale(
        BottleSpec bottle,
        CourseChemicalProfileDto profile,
        int servingTempC,
        string tempGradeRomaji)
    {
        var axes = new (string Phrase, int Value)[]
        {
            ("high lipid richness", profile.FatRichness),
            ("dense inosinate umami", profile.UmamiIntensity),
            ("delicate marine brine", profile.BrineDelicacy),
            ("binchotan smoke & char", profile.SmokeChar)
        };
        var lead = axes.OrderByDescending(a => a.Value).First().Phrase;
        var smvPrefix = bottle.NihonshuDo >= 0 ? "+" : string.Empty;
        var smvText = $"{smvPrefix}{bottle.NihonshuDo.ToString("0.0", CultureInfo.InvariantCulture)}";
        var acidText = bottle.Acidity.ToString("0.0", CultureInfo.InvariantCulture);

        return $"Served at {servingTempC}°C ({tempGradeRomaji}) for {lead}: SMV {smvText}, acidity {acidText}. {bottle.TastingFocus}";
    }

    private static SeasonalNetaDto ToNetaDto(NetaSpec spec) =>
        new(
            spec.NetaId,
            spec.Name,
            spec.NameJp,
            spec.HarvestRegion,
            spec.PortCoordinates,
            spec.HoursSinceAuction,
            spec.CoreTempC,
            spec.VesselMethod,
            spec.PeakUmamiDay,
            spec.PeakWindowStart,
            spec.PeakWindowEnd,
            spec.DefaultProfile,
            spec.AgingNote);
}
