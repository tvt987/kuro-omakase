using KuroOmakase.Domain.Models;

namespace KuroOmakase.Domain.Services;

public sealed class MenuCustomizationEngine
{
    public const long Seasonal18CoursePricePerGuestVnd = 5_400_000;
    public const decimal ExchangeRateVndPerUsd = 25_000m;
    public const decimal ExchangeRateVndPerJpy = 165m;
    public const decimal ExchangeRateVndPerSgd = 18_750m;
    public const decimal ServiceChargeRate = 0.05m;
    public const decimal VatRate = 0.10m;
    public const decimal DepositRate = 0.30m;

    public static decimal ConvertVndToCurrency(long amountVnd, string currencyCode) =>
        currencyCode.Trim().ToUpperInvariant() switch
        {
            "VND" => amountVnd,
            "JPY" => Math.Round(amountVnd / ExchangeRateVndPerJpy, 0, MidpointRounding.AwayFromZero),
            "USD" => Math.Round(amountVnd / ExchangeRateVndPerUsd, 2, MidpointRounding.AwayFromZero),
            "SGD" => Math.Round(amountVnd / ExchangeRateVndPerSgd, 2, MidpointRounding.AwayFromZero),
            _ => throw new ArgumentException($"Unsupported currency '{currencyCode}'.", nameof(currencyCode))
        };

    public static readonly IReadOnlyList<string> SupportedAllergens =
    [
        "shellfish",
        "raw_fish",
        "gluten",
        "alcohol_free"
    ];

    private sealed record SubstitutionSpec(
        string DishName,
        string Provenance,
        string Note,
        FlavorVector Flavor,
        IReadOnlyList<string> ResidualAllergens);

    private sealed record CourseSpec(
        int Order,
        string CourseId,
        string Category,
        string Name,
        string Provenance,
        FlavorVector Flavor,
        IReadOnlyList<string> Allergens,
        SubstitutionSpec? ShellfishSub = null,
        SubstitutionSpec? RawFishSub = null,
        SubstitutionSpec? ShellfishRawFishSub = null,
        SubstitutionSpec? GlutenSub = null,
        SubstitutionSpec? AlcoholFreeSub = null);

    private static readonly IReadOnlyDictionary<string, PairingTierDefinition> PairingTiers =
        new Dictionary<string, PairingTierDefinition>(StringComparer.OrdinalIgnoreCase)
        {
            ["junmai_daiginjo"] = new(
                "junmai_daiginjo",
                "Junmai Daiginjo Grand Cru",
                2_400_000,
                true,
                [
                    new("jd-01", 1, 3, "Aramasa No.6 X-Type Direct Press", "Akita", 8, 65, 13.0m, 0, "Crisp lactic vibrancy for dashi & tai."),
                    new("jd-02", 4, 6, "Isojiman Nakadori 35 Junmai Daiginjo", "Shizuoka", 10, 65, 16.0m, 0, "White peach lift for crustacean & matsutake."),
                    new("jd-03", 7, 9, "Kokuryu Ishidaya Aged Daiginjo", "Fukui", 12, 65, 16.0m, 0, "Silky umami depth for abalone & akami."),
                    new("jd-04", 10, 12, "Juyondai Shichitare Nijikkan", "Yamagata", 10, 65, 15.5m, 0, "Luminous melon aromatics across otoro."),
                    new("jd-05", 13, 15, "Jikon Senbon Nishiki Junmai Daiginjo", "Mie", 11, 65, 16.0m, 0, "Mineral finish for nodoguro & uni."),
                    new("jd-06", 16, 18, "Kenbishi Kuromatsu Warmed Nurukan", "Hyogo", 44, 65, 17.0m, 0, "Warm cedar glow alongside Wagyu & anago.")
                ]),
            ["vintage_burgundy_hybrid"] = new(
                "vintage_burgundy_hybrid",
                "Rare Vintage & Burgundy Hybrid",
                4_200_000,
                true,
                [
                    new("vb-01", 1, 3, "Krug Grande Cuvee 171e Edition", "Reims, Champagne", 9, 75, 12.5m, 0, "Toasted brioche & chalk framing dashi."),
                    new("vb-02", 4, 5, "Domaine Raveneau Chablis Grand Cru Les Clos", "Chablis", 11, 65, 13.0m, 0, "Oyster-shell salinity matching prawn & crab."),
                    new("vb-03", 6, 8, "Roulot Meursault 1er Cru Les Perrieres", "Cote de Beaune", 12, 65, 13.5m, 0, "Hazelnut precision lifting matsutake & abalone."),
                    new("vb-04", 9, 11, "Juyondai Ryusen Junmai Daiginjo", "Yamagata", 10, 60, 15.5m, 0, "Porcelain-pure sake bridging aged bluefin trio."),
                    new("vb-05", 12, 14, "Coche-Dury Puligny-Montrachet", "Cote de Beaune", 12, 65, 13.5m, 0, "Smoky flint cutting binchotan nodoguro oil."),
                    new("vb-06", 15, 16, "Armand Rousseau Gevrey-Chambertin 2018", "Cote de Nuits", 15, 70, 13.5m, 0, "Silky Pinot Noir sculpted for A5 Miyazaki Wagyu."),
                    new("vb-07", 17, 18, "Daruma Masamune 1998 Vintage Koshu", "Gifu", 16, 55, 16.5m, 0, "Caramelized fig finale alongside anago & melon.")
                ]),
            ["kyoto_tea_flight"] = new(
                "kyoto_tea_flight",
                "Kyoto Single-Estate Cold-Brew Tea Flight",
                1_100_000,
                false,
                [
                    new("kt-01", 1, 3, "14-Hour Ice-Drip Uji Gokou Gyokuro", "Uji, Kyoto", 6, 75, 0.0m, 34, "Dense L-theanine marine umami."),
                    new("kt-02", 4, 6, "Wazuka Single-Garden Sencha Mizudashi", "Wazuka, Kyoto", 8, 80, 0.0m, 28, "Crisp mountain-mist cold extraction."),
                    new("kt-03", 7, 9, "Nara Tsukigase Shaded Kabusecha", "Nara", 10, 80, 0.0m, 30, "Velvety chlorophyll sheen for akami."),
                    new("kt-04", 10, 12, "Smoked Kaga Bocha Roasted Stem Tea", "Ishikawa", 14, 85, 0.0m, 14, "Toasted cedar stem cutting otoro fat."),
                    new("kt-05", 13, 16, "2014 Aged Yuzu-Infused Kyoto Oolong", "Ujitawara, Kyoto", 12, 80, 0.0m, 24, "Bright aged citrus oils for nodoguro & Wagyu."),
                    new("kt-06", 17, 18, "Hand-Whisked Ceremonial Samidori Usucha", "Uji, Kyoto", 72, 80, 0.0m, 32, "Jade froth alongside Shizuoka crown melon.")
                ])
        };

    private static readonly IReadOnlyList<CourseSpec> Seasonal18Courses =
    [
        new(1, "c01_ichiban_dashi", "Sakizuke", "First-Draw Rishiri Kombu & Bonito Ichiban Dashi", "Hokkaido & Makurazaki", new(82, 24, 20), []),
        new(2, "c02_matsuba_chawanmushi", "Mushimono", "Silken Chawanmushi with Matsuba Snow Crab & Yuzu", "Hyogo Coast", new(78, 34, 48), ["shellfish", "gluten"],
            ShellfishSub: new("Nagano Matsutake & Smoked Duck Dashi Chawanmushi", "Nagano & Kyoto", "Crustacean-free autumn matsutake custard with gluten-free tamari.", new(80, 32, 46), []),
            GlutenSub: new("Tamari-Glazed Matsuba Snow Crab & Yuzu Chawanmushi", "Hyogo Coast", "Seasoned strictly with 3-year cedar-aged gluten-free tamari.", new(78, 35, 48), ["shellfish"])),
        new(3, "c03_akashi_tai", "Otsukuri", "48-Hour Kombu-Cured Akashi Red Sea Bream", "Akashi Strait, Hyogo", new(68, 42, 32), ["raw_fish"],
            RawFishSub: new("Binchotan-Seared Akashi Red Sea Bream with Sudachi", "Akashi Strait, Hyogo", "Fully cooked over glowing white charcoal with crisp skin.", new(72, 46, 38), [])),
        new(4, "c04_botan_ebi", "Otsukuri", "Sweet Hokkaido Botan Ebi & Toasted Tomalley Emulsion", "Mashike, Hokkaido", new(84, 36, 62), ["shellfish", "raw_fish", "alcohol_free"],
            ShellfishSub: new("Line-Caught Hokkaido Kinmedai Crudo with Ginger Blossom Oil", "Toyosu Auction", "Shellfish-free line-caught fish with zero-alcohol citrus dashi.", new(80, 40, 58), ["raw_fish"]),
            RawFishSub: new("Binchotan-Grilled Botan Ebi with Sea Salt & Yuzu Kosho", "Mashike, Hokkaido", "Fully cooked over Kishu charcoal with zero sake glaze.", new(85, 42, 60), ["shellfish"]),
            ShellfishRawFishSub: new("Slow-Poached Hokkaido Kinmedai in Ginger-Kabosu Broth", "Toyosu Auction", "Shellfish-free, pregnancy-safe cooked white fish with zero-alcohol broth.", new(82, 44, 56), []),
            AlcoholFreeSub: new("Hokkaido Botan Ebi with Cold-Pressed Kabosu Dashi (Zero Sake)", "Mashike, Hokkaido", "Toasted sake reduction replaced with cold-pressed kabosu kelp emulsion.", new(83, 42, 60), ["shellfish", "raw_fish"])),
        new(5, "c05_kegani_tosazu", "Sunomono", "Abashiri Hairy Crab with Chrysanthemum Tosazu Gelee", "Abashiri, Hokkaido", new(72, 74, 38), ["shellfish", "gluten", "alcohol_free"],
            ShellfishSub: new("Fresh Kyoto Yuba Silk & Pickled Myoga Yuzu Vinegar Gelee", "Kyoto", "Shellfish-free, gluten-free and alcohol-free Kyoto yuba sunomono.", new(70, 76, 36), []),
            GlutenSub: new("Abashiri Hairy Crab with Pure Rice-Vinegar Tamari Gelee", "Abashiri, Hokkaido", "Dressed with wheat-free aged tamari and pure rice vinegar.", new(72, 74, 38), ["shellfish", "alcohol_free"]),
            AlcoholFreeSub: new("Abashiri Hairy Crab with Cold-Pressed Yuzu Citrus Gelee", "Abashiri, Hokkaido", "Crafted without mirin using fresh Kochi yuzu juice.", new(71, 78, 36), ["shellfish", "gluten"])),
        new(6, "c06_matsutake_dobin", "Owan", "Nagano Matsutake & Pike Conger Dobin-Mushi", "Nagano & Kyoto", new(86, 46, 28), []),
        new(7, "c07_chiba_abalone", "Mushimono", "6-Hour Sake-Steamed Chiba Abalone & Kimo Liver Emulsion", "Chiba Coast", new(92, 30, 78), ["shellfish", "alcohol_free"],
            ShellfishSub: new("Slow-Braised Maitake & Black Garlic Confit over Akazu Shari", "Niigata & Aomori", "Mollusk-free, zero-alcohol earthy umami reduction folded into shari.", new(90, 34, 72), []),
            AlcoholFreeSub: new("6-Hour Rishiri Kombu-Steamed Chiba Abalone (Zero Sake)", "Chiba Coast", "Braised in concentrated Rishiri kelp infusion instead of sake.", new(91, 32, 76), ["shellfish"])),
        new(8, "c08_kohada_edomae", "Nigiri", "Amakusa Red-Vinegar Cured Kohada Gizzard Shad", "Amakusa, Kyushu", new(70, 82, 40), ["raw_fish"],
            RawFishSub: new("Binchotan-Broiled Kyushu Sawara Mackerel with Yuzu Salt", "Amakusa, Kyushu", "Fully cooked seasonal Kyushu mackerel preserving bright citrus lift.", new(74, 76, 46), [])),
        new(9, "c09_akami_zuke", "Nigiri", "10-Day Aged Oma Bluefin Akami Zuke Nigiri", "Oma, Aomori", new(88, 58, 46), ["raw_fish", "gluten", "alcohol_free"],
            RawFishSub: new("Well-Seared Oma Bluefin Tataki Nigiri with Grated Ginger", "Oma, Aomori", "Thoroughly seared over charcoal with gluten-free & alcohol-free finish.", new(86, 56, 50), []),
            GlutenSub: new("Tamari-Cured 10-Day Oma Bluefin Akami Nigiri", "Oma, Aomori", "Brushed with 3-year pure tamari in place of wheat nikiri.", new(88, 58, 46), ["raw_fish", "alcohol_free"]),
            AlcoholFreeSub: new("Oma Bluefin Akami with Kombu-Soy Cure (Zero Mirin)", "Oma, Aomori", "Zero boiled mirin or sake in the marinade.", new(87, 58, 46), ["raw_fish", "gluten"])),
        new(10, "c10_chutoro_aged", "Nigiri", "14-Day Dry-Aged Toyosu Hon-Maguro Chutoro", "Toyosu Auction", new(90, 52, 74), ["raw_fish", "gluten"],
            RawFishSub: new("Binchotan-Caramelized Chutoro Belly with Smoked Awaji Salt", "Toyosu Auction", "Fully cooked over white embers with wheat-free smoked sea salt.", new(90, 50, 78), []),
            GlutenSub: new("14-Day Aged Chutoro with Pure Tamari Brush", "Toyosu Auction", "Seasoned with certified gluten-free aged tamari.", new(90, 52, 74), ["raw_fish"])),
        new(11, "c11_otoro_binchotan", "Nigiri", "Kishu Charcoal-Kissed Hon-Maguro Otoro", "Oma, Aomori", new(94, 48, 94), ["raw_fish", "gluten"],
            RawFishSub: new("A5 Miyazaki Wagyu Ribeye Charcoal Nigiri & Shizuoka Wasabi", "Miyazaki, Kyushu", "Equivalent-value cooked A5 Wagyu ribeye preserving melting richness.", new(95, 44, 94), []),
            GlutenSub: new("Charcoal-Kissed Otoro with Smoked Maldon Sea Salt", "Oma, Aomori", "Zero wheat soy; finished with flaky smoked salt and fresh yuzu.", new(93, 50, 94), ["raw_fish"])),
        new(12, "c12_kinmedai_aburi", "Nigiri", "Aburi Choshi Golden-Eye Snapper & Charcoal Salt", "Choshi, Chiba", new(80, 54, 68), ["raw_fish"],
            RawFishSub: new("Fully Roasted Choshi Kinmedai Collar with Kabosu Radish", "Choshi, Chiba", "Roasted through over Kishu charcoal for crisp crimson skin.", new(82, 56, 70), [])),
        new(13, "c13_kuruma_ebi", "Nigiri", "Poached Live Amakusa Imperial Kuruma Prawn", "Amakusa, Kyushu", new(82, 44, 56), ["shellfish"],
            ShellfishSub: new("Binchotan-Seared Kyushu Blackthroat & Crispy Scales Nigiri", "Amakusa, Kyushu", "Shellfish-free Kyushu prized white fish with roasted scales.", new(84, 46, 60), [])),
        new(14, "c14_nodoguro_shioyaki", "Yakimono", "Binchotan-Grilled Ishikawa Nodoguro & Kabosu", "Kanazawa, Ishikawa", new(88, 60, 82), []),
        new(15, "c15_bafun_uni_nori", "Signature", "Hokkaido Bafun Uni & Oscietra Caviar on Ariake Nori", "Rishiri, Hokkaido", new(98, 38, 92), ["shellfish", "raw_fish"],
            ShellfishSub: new("Seared A5 Wagyu, Perigord Black Truffle & Ariake Nori Handroll", "Miyazaki & Ariake Sea", "Equivalent-value shellfish-free cooked luxury handroll.", new(96, 36, 90), []),
            RawFishSub: new("Charcoal-Seared A5 Wagyu & Smoked Egg Yolk Crisp Ariake Nori", "Miyazaki & Ariake Sea", "Fully cooked pregnancy-safe signature handroll.", new(94, 38, 88), []),
            ShellfishRawFishSub: new("Seared A5 Wagyu, Perigord Black Truffle & Ariake Nori Handroll", "Miyazaki & Ariake Sea", "Fully cooked, shellfish-free signature handroll preserving peak umami.", new(96, 36, 90), [])),
        new(16, "c16_miyazaki_wagyu", "Shiizakana", "A5 Miyazaki Wagyu Tenderloin over Charcoal & Black Truffle", "Miyazaki, Kyushu", new(95, 32, 96), ["gluten", "alcohol_free"],
            GlutenSub: new("A5 Miyazaki Wagyu with 3-Year Tamari & Fresh Shizuoka Wasabi", "Miyazaki, Kyushu", "Served with pure gluten-free aged tamari and fresh wasabi.", new(95, 34, 94), ["alcohol_free"]),
            AlcoholFreeSub: new("Charcoal A5 Miyazaki Wagyu with Smoked Sea Salt & Black Truffle", "Miyazaki, Kyushu", "Mirin warishita omitted; seasoned with smoked salt and truffle.", new(94, 32, 94), [])),
        new(17, "c17_tokyo_anago", "Nigiri", "Fluffy Tokyo Bay Simmered Anago Sea Eel & Sansho", "Tokyo Bay", new(84, 40, 70), ["gluten", "alcohol_free"],
            GlutenSub: new("Tokyo Bay Simmered Anago Shio-Style with Grilled Yuzu Salt", "Tokyo Bay", "Finished shio-style with yuzu salt and sansho without wheat tsume.", new(82, 46, 66), []),
            AlcoholFreeSub: new("Tokyo Bay Anago with Roasted Eel-Bone Kombu Glaze (Zero Mirin)", "Tokyo Bay", "Caramelized from roasted bones, kombu and Okinawa sugar without mirin.", new(83, 42, 68), ["gluten"])),
        new(18, "c18_shizuoka_crown_melon", "Mizugashi", "Shizuoka Crown Musk Melon & Ceremonial Uji Matcha", "Shizuoka & Uji", new(44, 50, 34), [])
    ];

    public static bool TryValidateRequest(
        MenuCustomizeRequest request,
        out string? errorMessage,
        out IReadOnlyList<string> canonicalAllergens,
        out string normalizedPairingTier)
    {
        canonicalAllergens = [];
        normalizedPairingTier = "junmai_daiginjo";

        if (request.GuestCount < 1 || request.GuestCount > HinokiCounterLayout.TotalCounterSeats)
        {
            errorMessage = $"guestCount must be between 1 and {HinokiCounterLayout.TotalCounterSeats}.";
            return false;
        }

        var tierKey = string.IsNullOrWhiteSpace(request.PairingTier)
            ? "junmai_daiginjo"
            : request.PairingTier.Trim().ToLowerInvariant();

        if (!PairingTiers.ContainsKey(tierKey))
        {
            errorMessage = $"Unknown pairingTier '{request.PairingTier}'. Supported values: {string.Join(", ", PairingTiers.Keys)}.";
            return false;
        }
        normalizedPairingTier = tierKey;

        var parsed = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        if (request.Allergens is not null)
        {
            foreach (var raw in request.Allergens)
            {
                var token = raw?.Trim().ToLowerInvariant();
                if (string.IsNullOrEmpty(token))
                {
                    continue;
                }
                if (!SupportedAllergens.Contains(token, StringComparer.OrdinalIgnoreCase))
                {
                    errorMessage = $"Unknown allergen '{raw}'. Supported allergens: {string.Join(", ", SupportedAllergens)}.";
                    return false;
                }
                parsed.Add(token);
            }
        }

        canonicalAllergens = SupportedAllergens.Where(a => parsed.Contains(a)).ToArray();
        errorMessage = null;
        return true;
    }

    public MenuCustomizeResponse Customize(
        int guestCount,
        IReadOnlyList<string> canonicalAllergens,
        string requestedPairingTierId)
    {
        var allergenSet = new HashSet<string>(canonicalAllergens, StringComparer.OrdinalIgnoreCase);
        var requestedTier = PairingTiers[requestedPairingTierId];
        var alcoholFreeActive = allergenSet.Contains("alcohol_free");
        var safetyOverride = alcoholFreeActive && requestedTier.ContainsAlcohol;
        var effectiveTier = safetyOverride ? PairingTiers["kyoto_tea_flight"] : requestedTier;

        var resolvedCourses = new List<ResolvedCourseDto>(Seasonal18Courses.Count);
        var cumulativeDelta = 0m;

        foreach (var course in Seasonal18Courses)
        {
            var pour = effectiveTier.Pours.FirstOrDefault(p => course.Order >= p.StartCourse && course.Order <= p.EndCourse)
                ?? effectiveTier.Pours[^1];

            var triggered = course.Allergens.Where(a => allergenSet.Contains(a)).ToArray();
            if (triggered.Length == 0)
            {
                resolvedCourses.Add(new ResolvedCourseDto(
                    course.Order,
                    course.CourseId,
                    course.Category,
                    course.Name,
                    course.Provenance,
                    course.Name,
                    course.Provenance,
                    false,
                    [],
                    course.Allergens,
                    "Served in original seasonal Toyosu/Kyushu preparation.",
                    course.Flavor,
                    pour.Name,
                    pour.AbvPercent));
                continue;
            }

            var needsShellfish = triggered.Contains("shellfish", StringComparer.OrdinalIgnoreCase);
            var needsRawFish = triggered.Contains("raw_fish", StringComparer.OrdinalIgnoreCase);
            var needsGluten = triggered.Contains("gluten", StringComparer.OrdinalIgnoreCase);
            var needsAlcoholFree = triggered.Contains("alcohol_free", StringComparer.OrdinalIgnoreCase);

            SubstitutionSpec? chosen = null;
            if (needsShellfish && needsRawFish && course.ShellfishRawFishSub is not null)
            {
                chosen = course.ShellfishRawFishSub;
            }
            else if (needsShellfish && course.ShellfishSub is not null)
            {
                chosen = course.ShellfishSub;
            }
            else if (needsRawFish && course.RawFishSub is not null)
            {
                chosen = course.RawFishSub;
            }
            else if (needsGluten && course.GlutenSub is not null)
            {
                chosen = course.GlutenSub;
            }
            else if (needsAlcoholFree && course.AlcoholFreeSub is not null)
            {
                chosen = course.AlcoholFreeSub;
            }

            var servedName = chosen?.DishName ?? $"{course.Name} (Chef Adaptation)";
            var servedProv = chosen?.Provenance ?? course.Provenance;
            var notes = new List<string>();
            if (chosen is not null)
            {
                notes.Add(chosen.Note);
            }
            var flavor = chosen?.Flavor ?? course.Flavor;
            var residual = new HashSet<string>(chosen?.ResidualAllergens ?? [], StringComparer.OrdinalIgnoreCase);

            if (needsGluten && residual.Remove("gluten"))
            {
                if (!servedName.Contains("Tamari", StringComparison.OrdinalIgnoreCase) &&
                    !servedName.Contains("Salt", StringComparison.OrdinalIgnoreCase))
                {
                    servedName = $"{servedName} · Pure Tamari";
                }
                notes.Add("Finished strictly with 3-year cedar-aged gluten-free tamari.");
            }

            if (needsAlcoholFree && residual.Remove("alcohol_free"))
            {
                if (!servedName.Contains("Zero", StringComparison.OrdinalIgnoreCase) &&
                    !servedName.Contains("Salt", StringComparison.OrdinalIgnoreCase))
                {
                    servedName = $"{servedName} (0.0% Glaze)";
                }
                notes.Add("Zero mirin or sake reductions; pure kombu & citrus finish.");
            }

            if (needsRawFish && residual.Remove("raw_fish"))
            {
                servedName = $"Binchotan-Seared {servedName}";
                notes.Add("Fully cooked over Kishu binchotan for pregnancy-safe service.");
            }
            if (needsShellfish)
            {
                residual.Remove("shellfish");
            }

            cumulativeDelta +=
                Math.Abs(flavor.Umami - course.Flavor.Umami) +
                Math.Abs(flavor.Acidity - course.Flavor.Acidity) +
                Math.Abs(flavor.Richness - course.Flavor.Richness);

            resolvedCourses.Add(new ResolvedCourseDto(
                course.Order,
                course.CourseId,
                course.Category,
                course.Name,
                course.Provenance,
                servedName,
                servedProv,
                true,
                triggered,
                residual.ToArray(),
                string.Join(" ", notes),
                flavor,
                pour.Name,
                pour.AbvPercent));
        }

        var totalVolumeMl = effectiveTier.Pours.Sum(p => p.VolumeMl);
        var caffeineMg = effectiveTier.Pours.Sum(p => p.CaffeineMg);
        var avgAbv = 0.0m;
        var peakAbv = 0.0m;
        var stdDrinks = 0.0m;

        if (effectiveTier.ContainsAlcohol && !alcoholFreeActive && totalVolumeMl > 0)
        {
            var weighted = effectiveTier.Pours.Sum(p => p.AbvPercent * p.VolumeMl);
            avgAbv = Math.Round(weighted / totalVolumeMl, 1, MidpointRounding.AwayFromZero);
            peakAbv = Math.Round(effectiveTier.Pours.Max(p => p.AbvPercent), 1, MidpointRounding.AwayFromZero);
            var ethanolGrams = effectiveTier.Pours.Sum(p => p.VolumeMl * (p.AbvPercent / 100m) * 0.789m);
            stdDrinks = Math.Round(ethanolGrams / 14m, 1, MidpointRounding.AwayFromZero);
        }

        var substitutedCount = resolvedCourses.Count(c => c.IsSubstituted);
        var originalCount = resolvedCourses.Count - substitutedCount;

        var avgUmami = Math.Round((decimal)resolvedCourses.Average(c => c.ServedFlavor.Umami), 1, MidpointRounding.AwayFromZero);
        var avgAcidity = Math.Round((decimal)resolvedCourses.Average(c => c.ServedFlavor.Acidity), 1, MidpointRounding.AwayFromZero);
        var avgRichness = Math.Round((decimal)resolvedCourses.Average(c => c.ServedFlavor.Richness), 1, MidpointRounding.AwayFromZero);

        var peakUmami = resolvedCourses.OrderByDescending(c => c.ServedFlavor.Umami).ThenBy(c => c.Order).First().Order;
        var peakAcidity = resolvedCourses.OrderByDescending(c => c.ServedFlavor.Acidity).ThenBy(c => c.Order).First().Order;
        var peakRichness = resolvedCourses.OrderByDescending(c => c.ServedFlavor.Richness).ThenBy(c => c.Order).First().Order;

        var maxDelta = resolvedCourses.Count * 300m;
        var harmonicScore = Math.Round(Math.Clamp(100m - (cumulativeDelta / maxDelta) * 100m, 80m, 100m), 1, MidpointRounding.AwayFromZero);

        var courseSubVnd = Seasonal18CoursePricePerGuestVnd * guestCount;
        var pairingSubVnd = effectiveTier.PricePerGuestVnd * guestCount;
        var netVnd = courseSubVnd + pairingSubVnd;
        var serviceChargeVnd = (long)Math.Round(netVnd * ServiceChargeRate, MidpointRounding.AwayFromZero);
        var vatVnd = (long)Math.Round((netVnd + serviceChargeVnd) * VatRate, MidpointRounding.AwayFromZero);
        var grandTotalVnd = netVnd + serviceChargeVnd + vatVnd;
        var depositVnd = (long)Math.Round(grandTotalVnd * DepositRate, MidpointRounding.AwayFromZero);
        var balanceVnd = grandTotalVnd - depositVnd;

        return new MenuCustomizeResponse(
            requestedTier.TierId,
            effectiveTier.TierId,
            effectiveTier.DisplayName,
            canonicalAllergens,
            resolvedCourses.Count,
            originalCount,
            substitutedCount,
            new NutritionAndAbvSummaryDto(
                avgAbv == 0.0m,
                safetyOverride,
                avgAbv,
                peakAbv,
                stdDrinks,
                totalVolumeMl,
                caffeineMg),
            new FlavorArcSummaryDto(
                avgUmami,
                avgAcidity,
                avgRichness,
                peakUmami,
                peakAcidity,
                peakRichness,
                harmonicScore),
            new PairingPricingDto(
                guestCount,
                Seasonal18CoursePricePerGuestVnd,
                effectiveTier.PricePerGuestVnd,
                courseSubVnd,
                pairingSubVnd,
                serviceChargeVnd,
                vatVnd,
                grandTotalVnd,
                Math.Round(grandTotalVnd / ExchangeRateVndPerUsd, 2, MidpointRounding.AwayFromZero),
                depositVnd,
                Math.Round(depositVnd / ExchangeRateVndPerUsd, 2, MidpointRounding.AwayFromZero),
                balanceVnd),
            resolvedCourses);
    }
}
