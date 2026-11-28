using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using KuroOmakase.Domain.Models;
using KuroOmakase.Domain.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace KuroOmakase.Api.Tests;

public sealed class ProvenanceSommelierTests
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    [Fact]
    public void Domain_EvaluateColdChainTemperature_ClassifiesAllFourThermalBandsAccurately()
    {
        Assert.Equal("OPTIMAL_COLD_CHAIN", ProvenanceSommelierService.EvaluateColdChainTemperature(0.4m));
        Assert.Equal("OPTIMAL_COLD_CHAIN", ProvenanceSommelierService.EvaluateColdChainTemperature(1.1m));
        Assert.Equal("OPTIMAL_COLD_CHAIN", ProvenanceSommelierService.EvaluateColdChainTemperature(1.8m));
        Assert.Equal("ICE_CRYSTAL_RISK", ProvenanceSommelierService.EvaluateColdChainTemperature(0.2m));
        Assert.Equal("ELEVATED_WATCH", ProvenanceSommelierService.EvaluateColdChainTemperature(2.4m));
        Assert.Equal("COLD_CHAIN_BREACH", ProvenanceSommelierService.EvaluateColdChainTemperature(-0.5m));
        Assert.Equal("COLD_CHAIN_BREACH", ProvenanceSommelierService.EvaluateColdChainTemperature(3.5m));
    }

    [Fact]
    public void Domain_EvaluateJukusei_OmaOtoroPeaksAtDay11AndFirmnessSoftensMonotonically()
    {
        var service = new ProvenanceSommelierService();
        var evaluation = service.EvaluateJukusei("oma_hon_maguro_otoro", 11);

        Assert.Equal(14, evaluation.Points.Count);
        Assert.Equal(11, evaluation.PeakUmamiDay);
        Assert.Equal(99, evaluation.ActivePoint.InosinateUmami);
        Assert.Equal("PEAK_SHUN_WINDOW", evaluation.ActivePoint.WindowStatus);
        Assert.Equal("OPTIMAL_COLD_CHAIN", evaluation.ColdChainStatus);

        for (var i = 1; i < evaluation.Points.Count; i++)
        {
            Assert.True(evaluation.Points[i].TextureFirmness <= evaluation.Points[i - 1].TextureFirmness);
        }
        Assert.True(evaluation.Points[0].InosinateUmami < evaluation.Points[10].InosinateUmami);
        Assert.True(evaluation.Points[13].InosinateUmami < evaluation.Points[10].InosinateUmami);
    }

    [Fact]
    public void Domain_EvaluateJukusei_AwajiNodoguroTransitionsEarlyPeakAndPastPeakWindows()
    {
        var service = new ProvenanceSommelierService();

        var day2 = service.EvaluateJukusei("awaji_nodoguro", 2);
        var day6 = service.EvaluateJukusei("awaji_nodoguro", 6);
        var day12 = service.EvaluateJukusei("awaji_nodoguro", 12);

        Assert.Equal("EARLY_MATURATION", day2.ActivePoint.WindowStatus);
        Assert.Equal("PEAK_SHUN_WINDOW", day6.ActivePoint.WindowStatus);
        Assert.Equal("PAST_PEAK", day12.ActivePoint.WindowStatus);
    }

    [Fact]
    public void Domain_EvaluatePairing_HighSmokeHighFatSakeRecommendsWarmedYamahai()
    {
        var service = new ProvenanceSommelierService();
        var result = service.EvaluatePairing(
            new CourseChemicalProfileDto(92, 94, 24, 90),
            "artisanal_sake");

        Assert.Equal("kenbishi_kuromatsu_yamahai", result.RecommendedPairing.BottleId);
        Assert.InRange(result.RecommendedPairing.CompatibilityScore, 90, 100);
        Assert.InRange(result.RecommendedPairing.ServingTempC, 45, 50);
        Assert.Equal(70, result.RecommendedPairing.SeimaibuaiPercent);
        Assert.Contains(result.RecommendedPairing.TempGradeRomaji, new[] { "Jo-kan", "Atsukan" });
    }

    [Fact]
    public void Domain_EvaluatePairing_ZeroProofTeaForBafunUniReturnsUjiGyokuroZeroAbv()
    {
        var service = new ProvenanceSommelierService();
        var result = service.EvaluatePairing(
            new CourseChemicalProfileDto(78, 98, 86, 15),
            "rare_japanese_tea",
            "hokkaido_bafun_uni",
            2);

        Assert.Equal("uji_gokou_gyokuro", result.RecommendedPairing.BottleId);
        Assert.Equal(0.0m, result.RecommendedPairing.AbvPercent);
        Assert.Null(result.RecommendedPairing.SeimaibuaiPercent);
        Assert.Equal("Yukibie", result.RecommendedPairing.TempGradeRomaji);
        Assert.All(result.RankedPairings, item => Assert.Equal(0.0m, item.AbvPercent));
        Assert.NotNull(result.NetaProvenance);
        Assert.Equal("PEAK_SHUN_WINDOW", result.NetaProvenance!.ActivePoint.WindowStatus);
    }

    [Fact]
    public void Domain_CalculatePrivateBuyout_AppliesExact10PercentServiceCharge8PercentVatAnd30PercentDeposit()
    {
        var service = new ProvenanceSommelierService();
        var buyout = service.CalculatePrivateBuyout(new PrivateBuyoutRequest(
            GuestCount: 10,
            MenuTier: "kaiseki",
            PairingTier: "artisanal_sake_flight",
            CellarBottleQuantities: new Dictionary<string, int>
            {
                ["juyondai_ryusen"] = 1
            }));

        // Menu 54,000,000 + Pairing 26,000,000 + Cellar 18,500,000 = 98,500,000
        // +10% SC = 9,850,000 -> 108,350,000
        // +8% VAT = 8,668,000 -> 117,018,000
        // 30% Deposit = 35,105,400
        Assert.Equal(54_000_000, buyout.MenuSubtotalVnd);
        Assert.Equal(26_000_000, buyout.PairingSubtotalVnd);
        Assert.Equal(18_500_000, buyout.CellarSubtotalVnd);
        Assert.Equal(98_500_000, buyout.NetSubtotalVnd);
        Assert.Equal(9_850_000, buyout.ServiceChargeVnd);
        Assert.Equal(8_668_000, buyout.VatVnd);
        Assert.Equal(117_018_000, buyout.GrandTotalVnd);
        Assert.Equal(35_105_400, buyout.Deposit30PercentVnd);
        Assert.Equal(buyout.GrandTotalVnd, buyout.Deposit30PercentVnd + buyout.BalanceDueVnd);
    }

    [Fact]
    public async Task Api_HealthEndpoint_ReportsVersion3AndProvenanceNetaCount()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("3.0.0", doc.RootElement.GetProperty("version").GetString());
        Assert.Equal(6, doc.RootElement.GetProperty("provenanceNetaCount").GetInt32());
    }

    [Fact]
    public async Task Api_ProvenanceCatalog_ReturnsAllSixToyosuSeasonalNetaAndColdChainBounds()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var catalog = await client.GetFromJsonAsync<ProvenanceCatalogResponse>(
            "/api/v1/provenance/catalog", JsonOptions);

        Assert.NotNull(catalog);
        Assert.Equal(6, catalog!.SeasonalNeta.Count);
        Assert.Equal(0.4m, catalog.OptimalColdChainMinC);
        Assert.Equal(1.8m, catalog.OptimalColdChainMaxC);
        Assert.Equal(6, catalog.MinBuyoutGuests);
        Assert.Equal(12, catalog.MaxBuyoutGuests);
    }

    [Fact]
    public async Task Api_PostSakePairing_ArtisanalSakeWithOmaOtoroDay11_Returns200WithFullTelemetry()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var payload = new SakePairingRequest(
            CourseProfile: new CourseChemicalProfileDto(86, 94, 40, 45),
            BeverageMode: "artisanal_sake",
            NetaId: "oma_hon_maguro_otoro",
            JukuseiDay: 11);

        var response = await client.PostAsJsonAsync("/api/v1/provenance/sake-pairing", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<SakePairingResponse>(JsonOptions);
        Assert.NotNull(body);
        Assert.Equal("juyondai_shichitare", body!.RecommendedPairing.BottleId);
        Assert.Equal(35, body.RecommendedPairing.SeimaibuaiPercent);
        Assert.Equal(6, body.RankedPairings.Count);
        Assert.NotNull(body.NetaProvenance);
        Assert.Equal(11, body.NetaProvenance!.SelectedDay);
        Assert.Equal("PEAK_SHUN_WINDOW", body.NetaProvenance.ActivePoint.WindowStatus);
    }

    [Fact]
    public async Task Api_PostSakePairing_RareTeaZeroProofUsingNetaDefaultProfile_Returns200()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var payload = new SakePairingRequest(
            CourseProfile: null,
            BeverageMode: "rare_japanese_tea",
            NetaId: "toyama_shiro_ebi",
            JukuseiDay: 2);

        var response = await client.PostAsJsonAsync("/api/v1/provenance/sake-pairing", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<SakePairingResponse>(JsonOptions);
        Assert.NotNull(body);
        Assert.Equal("wazuka_sencha_mizudashi", body!.RecommendedPairing.BottleId);
        Assert.Equal(0.0m, body.RecommendedPairing.AbvPercent);
        Assert.NotNull(body.NetaProvenance);
        Assert.Equal("Toyama Bay", body.NetaProvenance!.Neta.HarvestRegion);
    }

    [Fact]
    public async Task Api_PostSakePairing_WithPrivateBuyoutAllocation_Returns200AndExactBreakdown()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var payload = new SakePairingRequest(
            CourseProfile: new CourseChemicalProfileDto(88, 88, 48, 84),
            BeverageMode: "artisanal_sake",
            NetaId: "awaji_nodoguro",
            JukuseiDay: 6,
            Buyout: new PrivateBuyoutRequest(
                GuestCount: 8,
                MenuTier: "imperial_oma",
                PairingTier: "grand_cru_cellar_flight",
                CellarBottleQuantities: new Dictionary<string, int>
                {
                    ["krug_clos_du_mesnil"] = 1
                }));

        var response = await client.PostAsJsonAsync("/api/v1/provenance/sake-pairing", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<SakePairingResponse>(JsonOptions);
        Assert.NotNull(body);
        Assert.NotNull(body!.PrivateBuyout);
        Assert.Equal(8, body.PrivateBuyout!.GuestCount);
        Assert.Equal(65_600_000, body.PrivateBuyout.MenuSubtotalVnd);
        Assert.Equal(35_200_000, body.PrivateBuyout.PairingSubtotalVnd);
        Assert.Equal(36_000_000, body.PrivateBuyout.CellarSubtotalVnd);
        Assert.Equal(136_800_000, body.PrivateBuyout.NetSubtotalVnd);
        Assert.Equal(13_680_000, body.PrivateBuyout.ServiceChargeVnd);
        Assert.Equal(12_038_400, body.PrivateBuyout.VatVnd);
        Assert.Equal(162_518_400, body.PrivateBuyout.GrandTotalVnd);
        Assert.Equal(48_755_520, body.PrivateBuyout.Deposit30PercentVnd);
    }

    [Fact]
    public async Task Api_PostSakePairing_InvalidBeverageModeOrProfileOutOfRange_Returns400ProblemDetails()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var badMode = await client.PostAsJsonAsync(
            "/api/v1/provenance/sake-pairing",
            new SakePairingRequest(new CourseChemicalProfileDto(50, 50, 50, 50), "sparkling_water"));
        Assert.Equal(HttpStatusCode.BadRequest, badMode.StatusCode);
        var modeProblem = await badMode.Content.ReadFromJsonAsync<ProblemDetails>(JsonOptions);
        Assert.Contains("beverageMode", modeProblem!.Detail!, StringComparison.OrdinalIgnoreCase);

        var badRange = await client.PostAsJsonAsync(
            "/api/v1/provenance/sake-pairing",
            new SakePairingRequest(new CourseChemicalProfileDto(125, 50, 50, 50), "artisanal_sake"));
        Assert.Equal(HttpStatusCode.BadRequest, badRange.StatusCode);
    }

    [Fact]
    public async Task Api_PostSakePairing_InvalidNetaOrJukuseiDay_Returns400ProblemDetails()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var badNeta = await client.PostAsJsonAsync(
            "/api/v1/provenance/sake-pairing",
            new SakePairingRequest(new CourseChemicalProfileDto(50, 50, 50, 50), "artisanal_sake", "atlantic_salmon", 3));
        Assert.Equal(HttpStatusCode.BadRequest, badNeta.StatusCode);

        var badDay = await client.PostAsJsonAsync(
            "/api/v1/provenance/sake-pairing",
            new SakePairingRequest(new CourseChemicalProfileDto(50, 50, 50, 50), "artisanal_sake", "oma_hon_maguro_otoro", 21));
        Assert.Equal(HttpStatusCode.BadRequest, badDay.StatusCode);
    }

    [Fact]
    public async Task Api_PostSakePairing_InvalidBuyoutGuestsOrUnknownCellarBottle_Returns400ProblemDetails()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var badGuests = await client.PostAsJsonAsync(
            "/api/v1/provenance/sake-pairing",
            new SakePairingRequest(
                new CourseChemicalProfileDto(70, 80, 40, 50),
                "artisanal_sake",
                Buyout: new PrivateBuyoutRequest(4, "kaiseki", "artisanal_sake_flight")));
        Assert.Equal(HttpStatusCode.BadRequest, badGuests.StatusCode);

        var badBottle = await client.PostAsJsonAsync(
            "/api/v1/provenance/sake-pairing",
            new SakePairingRequest(
                new CourseChemicalProfileDto(70, 80, 40, 50),
                "artisanal_sake",
                Buyout: new PrivateBuyoutRequest(
                    8,
                    "kaiseki",
                    "artisanal_sake_flight",
                    new Dictionary<string, int> { ["unknown_vintage"] = 1 })));
        Assert.Equal(HttpStatusCode.BadRequest, badBottle.StatusCode);
    }
}
