using System.Text.Json;
using KuroOmakase.Domain.Models;
using KuroOmakase.Domain.Services;
using Xunit;

namespace KuroOmakase.Api.Tests;

public sealed class GoldenVectorsParityTests
{
    private static readonly JsonDocument VectorsDoc = LoadGoldenVectors();

    private static JsonDocument LoadGoldenVectors()
    {
        var baseDir = AppContext.BaseDirectory;
        var candidates = new[]
        {
            Path.Combine(baseDir, "golden_vectors.json"),
            Path.GetFullPath(Path.Combine(baseDir, "..", "..", "..", "..", "..", "..", "tests", "golden_vectors.json")),
            Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "tests", "golden_vectors.json")),
        };

        foreach (var candidate in candidates)
        {
            if (File.Exists(candidate))
            {
                return JsonDocument.Parse(File.ReadAllText(candidate));
            }
        }

        throw new FileNotFoundException("Unable to locate shared tests/golden_vectors.json fixture.");
    }

    [Fact]
    public void CurrencyRates_MatchGoldenVectorsExact()
    {
        var rates = VectorsDoc.RootElement.GetProperty("currencyRatesVnd");
        Assert.Equal(MenuCustomizationEngine.ExchangeRateVndPerUsd, rates.GetProperty("USD").GetDecimal());
        Assert.Equal(MenuCustomizationEngine.ExchangeRateVndPerJpy, rates.GetProperty("JPY").GetDecimal());
        Assert.Equal(MenuCustomizationEngine.ExchangeRateVndPerSgd, rates.GetProperty("SGD").GetDecimal());
    }

    [Fact]
    public void MultiCurrencyPricingVectors_MatchExactParity()
    {
        var engine = new MenuCustomizationEngine();
        foreach (var vec in VectorsDoc.RootElement.GetProperty("pricingVectors").EnumerateArray())
        {
            var guestCount = vec.GetProperty("guestCount").GetInt32();
            var pairingTier = vec.GetProperty("pairingTier").GetString()!;

            var res = engine.Customize(guestCount, [], pairingTier);
            Assert.Equal(vec.GetProperty("expectedCourseSubtotalVnd").GetInt64(), res.Pricing.CourseSubtotalVnd);
            Assert.Equal(vec.GetProperty("expectedPairingSubtotalVnd").GetInt64(), res.Pricing.PairingSubtotalVnd);
            Assert.Equal(vec.GetProperty("expectedServiceChargeVnd").GetInt64(), res.Pricing.ServiceChargeVnd);
            Assert.Equal(vec.GetProperty("expectedVatVnd").GetInt64(), res.Pricing.VatVnd);
            Assert.Equal(vec.GetProperty("expectedGrandTotalVnd").GetInt64(), res.Pricing.GrandTotalVnd);
            Assert.Equal(vec.GetProperty("expectedDepositVnd").GetInt64(), res.Pricing.Deposit30PercentVnd);
            Assert.Equal(vec.GetProperty("expectedBalanceVnd").GetInt64(), res.Pricing.BalanceAtTableVnd);

            Assert.Equal(
                vec.GetProperty("expectedGrandTotalUsd").GetDecimal(),
                MenuCustomizationEngine.ConvertVndToCurrency(res.Pricing.GrandTotalVnd, "USD"));
            Assert.Equal(
                vec.GetProperty("expectedGrandTotalJpy").GetDecimal(),
                MenuCustomizationEngine.ConvertVndToCurrency(res.Pricing.GrandTotalVnd, "JPY"));
            Assert.Equal(
                vec.GetProperty("expectedGrandTotalSgd").GetDecimal(),
                MenuCustomizationEngine.ConvertVndToCurrency(res.Pricing.GrandTotalVnd, "SGD"));
        }
    }

    [Fact]
    public void AntiOrphanSeatVectors_MatchExactParity()
    {
        var allocator = new AntiOrphanSeatAllocator();
        foreach (var vec in VectorsDoc.RootElement.GetProperty("antiOrphanSeatVectors").EnumerateArray())
        {
            var occupied = vec.GetProperty("occupiedSeatIds").EnumerateArray().Select(e => e.GetString()!).ToArray();
            var candidate = vec.GetProperty("candidateSeatIds").EnumerateArray().Select(e => e.GetString()!).ToArray();
            var expectedAllowed = vec.GetProperty("expectedAllowed").GetBoolean();
            var expectedOrphanGap = vec.GetProperty("expectedOrphanGap").GetBoolean();

            var outcome = allocator.Allocate(candidate.Length, occupied, candidate);
            Assert.Equal(expectedAllowed, outcome.Status == AllocationOutcomeStatus.Allocated);
            if (expectedOrphanGap)
            {
                Assert.Equal(AllocationOutcomeStatus.OrphanGapRejected, outcome.Status);
            }
        }
    }

    [Fact]
    public void AllergenAndPairingVectors_MatchExactParity()
    {
        var engine = new MenuCustomizationEngine();
        foreach (var vec in VectorsDoc.RootElement.GetProperty("allergenAndPairingVectors").EnumerateArray())
        {
            var guestCount = vec.GetProperty("guestCount").GetInt32();
            var allergens = vec.GetProperty("allergens").EnumerateArray().Select(e => e.GetString()!).ToArray();
            var requestedTier = vec.GetProperty("requestedPairingTier").GetString()!;

            var res = engine.Customize(guestCount, allergens, requestedTier);
            Assert.Equal(vec.GetProperty("expectedEffectivePairingTier").GetString(), res.EffectivePairingTier);
            Assert.Equal(vec.GetProperty("expectedSafetyOverride").GetBoolean(), res.NutritionAndAbv.AlcoholSafetyOverrideApplied);
            Assert.Equal(vec.GetProperty("expectedIsZeroProof").GetBoolean(), res.NutritionAndAbv.IsZeroProof);
            Assert.Equal(vec.GetProperty("expectedAverageAbv").GetDecimal(), res.NutritionAndAbv.AverageAbvPercent);
            Assert.Equal(vec.GetProperty("expectedTotalCourses").GetInt32(), res.TotalCourses);
            Assert.Equal(vec.GetProperty("expectedSubstitutedCount").GetInt32(), res.SubstitutedCoursesCount);
        }
    }

    [Fact]
    public void SommelierChemicalVectors_MatchExactParity()
    {
        var service = new ProvenanceSommelierService();
        foreach (var vec in VectorsDoc.RootElement.GetProperty("sommelierChemicalVectors").EnumerateArray())
        {
            var mode = vec.GetProperty("beverageMode").GetString()!;
            var prof = vec.GetProperty("profile");
            var dto = new CourseChemicalProfileDto(
                prof.GetProperty("fatRichness").GetInt32(),
                prof.GetProperty("umamiIntensity").GetInt32(),
                prof.GetProperty("brineDelicacy").GetInt32(),
                prof.GetProperty("smokeChar").GetInt32());

            var res = service.EvaluatePairing(dto, mode);
            Assert.Equal(vec.GetProperty("expectedTopBottleId").GetString(), res.RecommendedPairing.BottleId);
            Assert.Equal(vec.GetProperty("expectedServingTempC").GetInt32(), res.RecommendedPairing.ServingTempC);
            Assert.Equal(vec.GetProperty("expectedTempGradeRomaji").GetString(), res.RecommendedPairing.TempGradeRomaji);
            Assert.True(res.RecommendedPairing.CompatibilityScore >= vec.GetProperty("expectedMinCompatibility").GetInt32());
        }
    }

    [Fact]
    public void JukuseiAndPrivateBuyoutVectors_MatchExactParity()
    {
        var service = new ProvenanceSommelierService();
        foreach (var vec in VectorsDoc.RootElement.GetProperty("jukuseiWetAgingVectors").EnumerateArray())
        {
            var netaId = vec.GetProperty("netaId").GetString()!;
            var day = vec.GetProperty("day").GetInt32();
            var res = service.EvaluateJukusei(netaId, day);
            Assert.Equal(vec.GetProperty("expectedUmami").GetInt32(), res.ActivePoint.InosinateUmami);
            Assert.Equal(vec.GetProperty("expectedWindowStatus").GetString(), res.ActivePoint.WindowStatus);
            Assert.Equal(vec.GetProperty("expectedColdChainStatus").GetString(), res.ColdChainStatus);
        }

        foreach (var vec in VectorsDoc.RootElement.GetProperty("privateBuyoutVectors").EnumerateArray())
        {
            var bottles = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            foreach (var prop in vec.GetProperty("cellarBottleQuantities").EnumerateObject())
            {
                bottles[prop.Name] = prop.Value.GetInt32();
            }

            var req = new PrivateBuyoutRequest(
                vec.GetProperty("guestCount").GetInt32(),
                vec.GetProperty("menuTier").GetString()!,
                vec.GetProperty("pairingTier").GetString()!,
                bottles);

            var res = service.CalculatePrivateBuyout(req);
            Assert.Equal(vec.GetProperty("expectedNetSubtotalVnd").GetInt64(), res.NetSubtotalVnd);
            Assert.Equal(vec.GetProperty("expectedServiceChargeVnd").GetInt64(), res.ServiceChargeVnd);
            Assert.Equal(vec.GetProperty("expectedVatVnd").GetInt64(), res.VatVnd);
            Assert.Equal(vec.GetProperty("expectedGrandTotalVnd").GetInt64(), res.GrandTotalVnd);
            Assert.Equal(vec.GetProperty("expectedDepositVnd").GetInt64(), res.Deposit30PercentVnd);
        }
    }
}
