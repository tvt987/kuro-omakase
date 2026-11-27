namespace KuroOmakase.Domain.Models;

public sealed record FlavorVector(int Umami, int Acidity, int Richness);

public sealed record PairingPourDto(
    string PourId,
    int StartCourse,
    int EndCourse,
    string Name,
    string Origin,
    int ServingTempC,
    int VolumeMl,
    decimal AbvPercent,
    int CaffeineMg,
    string TastingNote);

public sealed record PairingTierDefinition(
    string TierId,
    string DisplayName,
    long PricePerGuestVnd,
    bool ContainsAlcohol,
    IReadOnlyList<PairingPourDto> Pours);

public sealed record MenuCustomizeRequest(
    int GuestCount,
    IReadOnlyList<string>? Allergens,
    string? PairingTier);

public sealed record ResolvedCourseDto(
    int Order,
    string CourseId,
    string Category,
    string OriginalDish,
    string OriginalProvenance,
    string ServedDish,
    string ServedProvenance,
    bool IsSubstituted,
    IReadOnlyList<string> TriggeredAllergens,
    IReadOnlyList<string> ResidualAllergens,
    string AdaptationNote,
    FlavorVector ServedFlavor,
    string PairedPourName,
    decimal PairedPourAbvPercent);

public sealed record FlavorArcSummaryDto(
    decimal AverageUmami,
    decimal AverageAcidity,
    decimal AverageRichness,
    int PeakUmamiCourseOrder,
    int PeakAcidityCourseOrder,
    int PeakRichnessCourseOrder,
    decimal HarmonicBalanceScore);

public sealed record NutritionAndAbvSummaryDto(
    bool IsZeroProof,
    bool AlcoholSafetyOverrideApplied,
    decimal AverageAbvPercent,
    decimal PeakAbvPercent,
    decimal StandardDrinksPerGuest,
    int TotalPourVolumeMlPerGuest,
    int CaffeineMgPerGuest);

public sealed record PairingPricingDto(
    int GuestCount,
    long CoursePerGuestVnd,
    long PairingPerGuestVnd,
    long CourseSubtotalVnd,
    long PairingSubtotalVnd,
    long ServiceChargeVnd,
    long VatVnd,
    long GrandTotalVnd,
    decimal GrandTotalUsd,
    long Deposit30PercentVnd,
    decimal Deposit30PercentUsd,
    long BalanceAtTableVnd);

public sealed record MenuCustomizeResponse(
    string RequestedPairingTier,
    string EffectivePairingTier,
    string EffectivePairingName,
    IReadOnlyList<string> ActiveAllergens,
    int TotalCourses,
    int OriginalCoursesCount,
    int SubstitutedCoursesCount,
    NutritionAndAbvSummaryDto NutritionAndAbv,
    FlavorArcSummaryDto FlavorArc,
    PairingPricingDto Pricing,
    IReadOnlyList<ResolvedCourseDto> Courses);
