namespace KuroOmakase.Domain.Models;

public sealed record CourseChemicalProfileDto(
    int FatRichness,
    int UmamiIntensity,
    int BrineDelicacy,
    int SmokeChar);

public sealed record SeasonalNetaDto(
    string NetaId,
    string Name,
    string NameJp,
    string HarvestRegion,
    string PortCoordinates,
    int HoursSinceAuction,
    decimal CoreTempC,
    string VesselMethod,
    int PeakUmamiDay,
    int PeakWindowStart,
    int PeakWindowEnd,
    CourseChemicalProfileDto DefaultProfile,
    string AgingNote);

public sealed record JukuseiCurvePointDto(
    int Day,
    int InosinateUmami,
    int TextureFirmness,
    string WindowStatus);

public sealed record JukuseiEvaluationDto(
    SeasonalNetaDto Neta,
    int SelectedDay,
    string ColdChainStatus,
    JukuseiCurvePointDto ActivePoint,
    int PeakUmamiDay,
    int PeakUmamiValue,
    int PeakWindowStart,
    int PeakWindowEnd,
    IReadOnlyList<JukuseiCurvePointDto> Points);

public sealed record SommelierBottleRecommendationDto(
    string BottleId,
    string Name,
    string BreweryOrEstate,
    string Region,
    string BeverageMode,
    int CompatibilityScore,
    int ServingTempC,
    string TempGradeRomaji,
    string TempGradeKanji,
    decimal NihonshuDo,
    decimal Acidity,
    int? SeimaibuaiPercent,
    string? TeaCraftMetric,
    decimal AbvPercent,
    string SommelierRationale);

public sealed record PrivateBuyoutRequest(
    int GuestCount,
    string MenuTier,
    string PairingTier,
    IReadOnlyDictionary<string, int>? CellarBottleQuantities = null);

public sealed record CellarAllocationLineDto(
    string BottleId,
    string Name,
    string Origin,
    int Quantity,
    long UnitPriceVnd,
    long SubtotalVnd,
    bool IsZeroProof);

public sealed record PrivateBuyoutPricingDto(
    int GuestCount,
    string MenuTier,
    string PairingTier,
    long MenuSubtotalVnd,
    long PairingSubtotalVnd,
    long CellarSubtotalVnd,
    long NetSubtotalVnd,
    decimal ServiceChargeRate,
    long ServiceChargeVnd,
    decimal VatRate,
    long VatVnd,
    long GrandTotalVnd,
    decimal GrandTotalUsd,
    decimal DepositRate,
    long Deposit30PercentVnd,
    decimal Deposit30PercentUsd,
    long BalanceDueVnd,
    long PerGuestEffectiveVnd,
    IReadOnlyList<CellarAllocationLineDto> CellarAllocations);

public sealed record SakePairingRequest(
    CourseChemicalProfileDto? CourseProfile,
    string BeverageMode,
    string? NetaId = null,
    int? JukuseiDay = null,
    PrivateBuyoutRequest? Buyout = null);

public sealed record SakePairingResponse(
    string BeverageMode,
    CourseChemicalProfileDto CourseProfile,
    SommelierBottleRecommendationDto RecommendedPairing,
    IReadOnlyList<SommelierBottleRecommendationDto> RankedPairings,
    JukuseiEvaluationDto? NetaProvenance,
    PrivateBuyoutPricingDto? PrivateBuyout);

public sealed record ProvenanceCatalogResponse(
    decimal OptimalColdChainMinC,
    decimal OptimalColdChainMaxC,
    int MinBuyoutGuests,
    int MaxBuyoutGuests,
    IReadOnlyList<SeasonalNetaDto> SeasonalNeta,
    IReadOnlyList<string> SupportedBeverageModes,
    IReadOnlyList<string> SupportedBuyoutMenuTiers,
    IReadOnlyList<string> SupportedBuyoutPairingTiers);
