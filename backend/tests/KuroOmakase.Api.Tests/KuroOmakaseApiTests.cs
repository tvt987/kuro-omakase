using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using KuroOmakase.Domain.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace KuroOmakase.Api.Tests;

public sealed class KuroOmakaseApiTests
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private static HttpRequestMessage CreateBookingRequest(
        BookReservationRequest payload,
        string? idempotencyKey)
    {
        var message = new HttpRequestMessage(HttpMethod.Post, "/api/v1/reservations/book")
        {
            Content = JsonContent.Create(payload)
        };
        if (idempotencyKey is not null)
        {
            message.Headers.Add("Idempotency-Key", idempotencyKey);
        }
        return message;
    }

    private static BookReservationRequest BuildValidBooking(
        string date = "2026-12-05",
        string window = "18:00 First Seating",
        int partySize = 2,
        IReadOnlyList<string>? preferredSeats = null,
        IReadOnlyList<string>? allergens = null,
        string pairingTier = "junmai_daiginjo",
        string guestName = "Nguyen Minh Anh",
        string notes = "Hinoki quiet pacing") =>
        new(
            DiningDate: date,
            SeatingWindow: window,
            PartySize: partySize,
            PreferredSeatIds: preferredSeats,
            GuestName: guestName,
            GuestEmail: "guest@kuro-omakase.jp",
            GuestPhone: "+84909123456",
            Allergens: allergens ?? [],
            PairingTier: pairingTier,
            Notes: notes);

    [Fact]
    public async Task HealthEndpoint_ReturnsHealthyWith14SeatMetadata()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("healthy", doc.RootElement.GetProperty("status").GetString());
        Assert.Equal(14, doc.RootElement.GetProperty("counterSeats").GetInt32());
        var windows = doc.RootElement.GetProperty("seatingWindows").EnumerateArray().Select(e => e.GetString()).ToArray();
        Assert.Contains("18:00 First Seating", windows);
        Assert.Contains("20:45 Second Seating", windows);
    }

    [Fact]
    public async Task CounterLayout_Returns14SeatsS01ThroughS14AndBothSeatingWindows()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var layout = await client.GetFromJsonAsync<CounterLayoutResponse>(
            "/api/v1/counter/layout?date=2026-12-05", JsonOptions);

        Assert.NotNull(layout);
        Assert.Equal(14, layout!.TotalCounterSeats);
        Assert.Equal(2, layout.SeatingWindows.Count);
        Assert.Equal("18:00 First Seating", layout.SeatingWindows[0].DisplayName);
        Assert.Equal("20:45 Second Seating", layout.SeatingWindows[1].DisplayName);
        Assert.Equal(14, layout.SeatingWindows[0].AvailableCount);
        Assert.Equal("S01", layout.SeatingWindows[0].Seats[0].SeatId);
        Assert.Equal("S14", layout.SeatingWindows[0].Seats[13].SeatId);
    }

    [Fact]
    public async Task CounterLayout_FiltersSingleWindowAndRejectsInvalidDate()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var filtered = await client.GetFromJsonAsync<CounterLayoutResponse>(
            "/api/v1/counter/layout?date=2026-12-05&seatingWindow=second-2045", JsonOptions);
        Assert.NotNull(filtered);
        Assert.Single(filtered!.SeatingWindows);
        Assert.Equal("20:45 Second Seating", filtered.SeatingWindows[0].DisplayName);

        var badDate = await client.GetAsync("/api/v1/counter/layout?date=2026-99-99");
        Assert.Equal(HttpStatusCode.BadRequest, badDate.StatusCode);
    }

    [Fact]
    public async Task MenuCustomize_DefaultJunmaiDaiginjo_Returns18OriginalCoursesAndAccuratePricing()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/menu/customize",
            new MenuCustomizeRequest(2, [], "junmai_daiginjo"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<MenuCustomizeResponse>(JsonOptions);
        Assert.NotNull(body);
        Assert.Equal(18, body!.TotalCourses);
        Assert.Equal(18, body.OriginalCoursesCount);
        Assert.Equal(0, body.SubstitutedCoursesCount);
        Assert.Equal(15.6m, body.NutritionAndAbv.AverageAbvPercent);
        Assert.False(body.NutritionAndAbv.IsZeroProof);
        Assert.Equal(100.0m, body.FlavorArc.HarmonicBalanceScore);
        // (5,400,000 + 2,400,000) * 2 = 15,600,000 net -> +5% = 16,380,000 -> +10% = 18,018,000
        Assert.Equal(18_018_000, body.Pricing.GrandTotalVnd);
        Assert.Equal(5_405_400, body.Pricing.Deposit30PercentVnd);
    }

    [Fact]
    public async Task MenuCustomize_ShellfishFilter_SubstitutesAll6ShellfishCoursesSafely()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/menu/customize",
            new MenuCustomizeRequest(2, ["shellfish"], "junmai_daiginjo"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<MenuCustomizeResponse>(JsonOptions);
        Assert.NotNull(body);
        Assert.Equal(6, body!.SubstitutedCoursesCount);
        Assert.All(body.Courses, c => Assert.DoesNotContain("shellfish", c.ResidualAllergens));
    }

    [Fact]
    public async Task MenuCustomize_AllFourAllergens_GuaranteesZeroResidualAllergensAndZeroProofSafetyLock()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/menu/customize",
            new MenuCustomizeRequest(3, ["shellfish", "raw_fish", "gluten", "alcohol_free"], "vintage_burgundy_hybrid"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<MenuCustomizeResponse>(JsonOptions);
        Assert.NotNull(body);
        Assert.Equal("kyoto_tea_flight", body!.EffectivePairingTier);
        Assert.True(body.NutritionAndAbv.AlcoholSafetyOverrideApplied);
        Assert.True(body.NutritionAndAbv.IsZeroProof);
        Assert.Equal(0.0m, body.NutritionAndAbv.AverageAbvPercent);
        Assert.Equal(162, body.NutritionAndAbv.CaffeineMgPerGuest);
        Assert.Equal(14, body.SubstitutedCoursesCount);

        foreach (var course in body.Courses)
        {
            Assert.DoesNotContain("shellfish", course.ResidualAllergens);
            Assert.DoesNotContain("raw_fish", course.ResidualAllergens);
            Assert.DoesNotContain("gluten", course.ResidualAllergens);
            Assert.DoesNotContain("alcohol_free", course.ResidualAllergens);
        }
    }

    [Fact]
    public async Task MenuCustomize_InvalidInputs_Return400ProblemDetails()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var badTier = await client.PostAsJsonAsync(
            "/api/v1/menu/customize",
            new MenuCustomizeRequest(2, [], "invalid_tier"));
        Assert.Equal(HttpStatusCode.BadRequest, badTier.StatusCode);

        var badAllergen = await client.PostAsJsonAsync(
            "/api/v1/menu/customize",
            new MenuCustomizeRequest(2, ["peanuts_unknown"], "junmai_daiginjo"));
        Assert.Equal(HttpStatusCode.BadRequest, badAllergen.StatusCode);

        var badGuests = await client.PostAsJsonAsync(
            "/api/v1/menu/customize",
            new MenuCustomizeRequest(0, [], "junmai_daiginjo"));
        Assert.Equal(HttpStatusCode.BadRequest, badGuests.StatusCode);
    }

    [Fact]
    public async Task BookReservation_MissingIdempotencyKey_Returns400ProblemDetails()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        using var req = CreateBookingRequest(BuildValidBooking(), idempotencyKey: null);
        var response = await client.SendAsync(req);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(JsonOptions);
        Assert.NotNull(problem);
        Assert.Contains("Idempotency-Key", problem!.Title!, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task BookReservation_AndGetByConfirmationCode_SucceedsAndUpdatesLayout()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        using var req = CreateBookingRequest(
            BuildValidBooking(allergens: ["shellfish"], pairingTier: "kyoto_tea_flight"),
            idempotencyKey: "kuro-idem-001");
        var createdResp = await client.SendAsync(req);

        Assert.Equal(HttpStatusCode.Created, createdResp.StatusCode);
        Assert.NotNull(createdResp.Headers.Location);

        var confirmation = await createdResp.Content.ReadFromJsonAsync<ReservationConfirmationDto>(JsonOptions);
        Assert.NotNull(confirmation);
        Assert.Equal(["S07", "S08"], confirmation!.AssignedSeatIds);
        Assert.Equal(100, confirmation.AverageChefProximityScore);
        Assert.Equal(0.0m, confirmation.MenuCustomization.NutritionAndAbv.AverageAbvPercent);

        var fetched = await client.GetFromJsonAsync<ReservationConfirmationDto>(
            $"/api/v1/reservations/{confirmation.ConfirmationCode}", JsonOptions);
        Assert.NotNull(fetched);
        Assert.Equal(confirmation.ConfirmationCode, fetched!.ConfirmationCode);
        Assert.Equal(confirmation.AssignedSeatIds, fetched.AssignedSeatIds);

        var layout = await client.GetFromJsonAsync<CounterLayoutResponse>(
            "/api/v1/counter/layout?date=2026-12-05&seatingWindow=first-1800", JsonOptions);
        Assert.Equal(12, layout!.SeatingWindows[0].AvailableCount);
        Assert.Contains("S07", layout.SeatingWindows[0].OccupiedSeatIds);
        Assert.Contains("S08", layout.SeatingWindows[0].OccupiedSeatIds);
    }

    [Fact]
    public async Task GetReservation_UnknownCode_Returns404ProblemDetails()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/v1/reservations/KURO-20261205-9999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(JsonOptions);
        Assert.NotNull(problem);
        Assert.Equal(404, problem!.Status);
    }

    [Fact]
    public async Task BookReservation_IdempotentReplay_Returns200WithOriginalConfirmationWithoutDoubleConsumingSeats()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        var payload = BuildValidBooking(partySize: 2);

        using var firstReq = CreateBookingRequest(payload, "idem-replay-42");
        var firstResp = await client.SendAsync(firstReq);
        Assert.Equal(HttpStatusCode.Created, firstResp.StatusCode);
        var firstBody = await firstResp.Content.ReadFromJsonAsync<ReservationConfirmationDto>(JsonOptions);

        using var secondReq = CreateBookingRequest(payload, "idem-replay-42");
        var secondResp = await client.SendAsync(secondReq);
        Assert.Equal(HttpStatusCode.OK, secondResp.StatusCode);
        Assert.True(secondResp.Headers.TryGetValues("X-Idempotency-Replayed", out var vals));
        Assert.Equal("true", vals!.First());

        var secondBody = await secondResp.Content.ReadFromJsonAsync<ReservationConfirmationDto>(JsonOptions);
        Assert.Equal(firstBody!.ConfirmationCode, secondBody!.ConfirmationCode);
        Assert.Equal(firstBody.AssignedSeatIds, secondBody.AssignedSeatIds);

        // Ensure only 2 seats were consumed (not 4)
        var layout = await client.GetFromJsonAsync<CounterLayoutResponse>(
            "/api/v1/counter/layout?date=2026-12-05&seatingWindow=first-1800", JsonOptions);
        Assert.Equal(12, layout!.SeatingWindows[0].AvailableCount);
    }

    [Fact]
    public async Task BookReservation_IdempotencyKeyWithDifferentPayload_Returns409Conflict()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        using var firstReq = CreateBookingRequest(BuildValidBooking(partySize: 2), "idem-mismatch-99");
        var firstResp = await client.SendAsync(firstReq);
        Assert.Equal(HttpStatusCode.Created, firstResp.StatusCode);

        using var conflictReq = CreateBookingRequest(BuildValidBooking(partySize: 3), "idem-mismatch-99");
        var conflictResp = await client.SendAsync(conflictReq);
        Assert.Equal(HttpStatusCode.Conflict, conflictResp.StatusCode);
        var problem = await conflictResp.Content.ReadFromJsonAsync<ProblemDetails>(JsonOptions);
        Assert.Contains("Idempotency", problem!.Title!, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task BookReservation_AntiOrphanGuardRejectsOrphanCreatingExplicitPickAndSuggestsCleanBlock()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        // Occupy S05..S10 (6 seats) and S11..S14 (4 seats) -> leaves S01, S02, S03, S04 open.
        using (var b1 = CreateBookingRequest(BuildValidBooking(partySize: 6, preferredSeats: ["S05", "S06", "S07", "S08", "S09", "S10"]), "fill-5-10"))
        {
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(b1)).StatusCode);
        }
        using (var b2 = CreateBookingRequest(BuildValidBooking(partySize: 4, preferredSeats: ["S11", "S12", "S13", "S14"]), "fill-11-14"))
        {
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(b2)).StatusCode);
        }

        // Requesting S02, S03 creates TWO isolated orphan seats (S01 & S04) -> must return 409 Conflict!
        using var orphanReq = CreateBookingRequest(
            BuildValidBooking(partySize: 2, preferredSeats: ["S02", "S03"]),
            "orphan-attempt");
        var orphanResp = await client.SendAsync(orphanReq);
        Assert.Equal(HttpStatusCode.Conflict, orphanResp.StatusCode);

        using var doc = JsonDocument.Parse(await orphanResp.Content.ReadAsStringAsync());
        var suggested = doc.RootElement
            .GetProperty("suggestedSeatIds")
            .EnumerateArray()
            .Select(e => e.GetString() ?? string.Empty)
            .ToArray();
        Assert.Equal(["S03", "S04"], suggested);

        // Auto-allocation cleanly picks S03, S04 without orphaning S01, S02
        using var autoReq = CreateBookingRequest(BuildValidBooking(partySize: 2), "auto-clean-pack");
        var autoResp = await client.SendAsync(autoReq);
        Assert.Equal(HttpStatusCode.Created, autoResp.StatusCode);
        var booked = await autoResp.Content.ReadFromJsonAsync<ReservationConfirmationDto>(JsonOptions);
        Assert.Equal(["S03", "S04"], booked!.AssignedSeatIds);
        Assert.True(booked.OrphanGapAvoided);
    }

    [Fact]
    public async Task BookReservation_ExplicitOccupiedSeat_Returns409Conflict()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        using var first = CreateBookingRequest(
            BuildValidBooking(partySize: 2, preferredSeats: ["S07", "S08"]),
            "occ-first");
        Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(first)).StatusCode);

        using var clash = CreateBookingRequest(
            BuildValidBooking(partySize: 2, preferredSeats: ["S08", "S09"]),
            "occ-second");
        var clashResp = await client.SendAsync(clash);
        Assert.Equal(HttpStatusCode.Conflict, clashResp.StatusCode);
    }

    [Fact]
    public async Task BookReservation_OverCapacityWhenAll14SeatsBooked_Returns409Conflict()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        // Fill all 14 seats: 6 + 6 + 2 = 14
        using (var r1 = CreateBookingRequest(BuildValidBooking(partySize: 6, preferredSeats: ["S01", "S02", "S03", "S04", "S05", "S06"]), "cap-1"))
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(r1)).StatusCode);
        using (var r2 = CreateBookingRequest(BuildValidBooking(partySize: 6, preferredSeats: ["S07", "S08", "S09", "S10", "S11", "S12"]), "cap-2"))
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(r2)).StatusCode);
        using (var r3 = CreateBookingRequest(BuildValidBooking(partySize: 2, preferredSeats: ["S13", "S14"]), "cap-3"))
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(r3)).StatusCode);

        using var overflow = CreateBookingRequest(BuildValidBooking(partySize: 1), "cap-overflow");
        var overflowResp = await client.SendAsync(overflow);
        Assert.Equal(HttpStatusCode.Conflict, overflowResp.StatusCode);
    }

    [Fact]
    public async Task SeatingWindowAndDateIsolation_FullFirstSeatingLeavesSecondSeatingAndNextDayOpen()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        // Fill 18:00 First Seating on 2026-12-05 completely (14 seats)
        using (var r1 = CreateBookingRequest(BuildValidBooking(date: "2026-12-05", window: "18:00 First Seating", partySize: 6, preferredSeats: ["S01", "S02", "S03", "S04", "S05", "S06"]), "iso-1"))
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(r1)).StatusCode);
        using (var r2 = CreateBookingRequest(BuildValidBooking(date: "2026-12-05", window: "18:00 First Seating", partySize: 6, preferredSeats: ["S07", "S08", "S09", "S10", "S11", "S12"]), "iso-2"))
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(r2)).StatusCode);
        using (var r3 = CreateBookingRequest(BuildValidBooking(date: "2026-12-05", window: "18:00 First Seating", partySize: 2, preferredSeats: ["S13", "S14"]), "iso-3"))
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(r3)).StatusCode);

        // 20:45 Second Seating on same date still has S07, S08 wide open!
        using var secondWindowReq = CreateBookingRequest(
            BuildValidBooking(date: "2026-12-05", window: "20:45 Second Seating", partySize: 2),
            "iso-second-window");
        var secondWindowResp = await client.SendAsync(secondWindowReq);
        Assert.Equal(HttpStatusCode.Created, secondWindowResp.StatusCode);
        var secondWindowBooking = await secondWindowResp.Content.ReadFromJsonAsync<ReservationConfirmationDto>(JsonOptions);
        Assert.Equal(["S07", "S08"], secondWindowBooking!.AssignedSeatIds);

        // 18:00 First Seating on 2026-12-06 also has S07, S08 wide open!
        using var nextDayReq = CreateBookingRequest(
            BuildValidBooking(date: "2026-12-06", window: "18:00 First Seating", partySize: 2),
            "iso-next-day");
        var nextDayResp = await client.SendAsync(nextDayReq);
        Assert.Equal(HttpStatusCode.Created, nextDayResp.StatusCode);
        var nextDayBooking = await nextDayResp.Content.ReadFromJsonAsync<ReservationConfirmationDto>(JsonOptions);
        Assert.Equal(["S07", "S08"], nextDayBooking!.AssignedSeatIds);
    }

    [Fact]
    public async Task ConcurrentRace_10ParallelRequestsForFinalContiguous2SeatBlock_ReturnsStrictly1CreatedAnd9Conflicts()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        // Fill S01..S12 -> strictly 2 seats (S13, S14) left open.
        using (var r1 = CreateBookingRequest(BuildValidBooking(partySize: 6, preferredSeats: ["S01", "S02", "S03", "S04", "S05", "S06"]), "race-pre-1"))
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(r1)).StatusCode);
        using (var r2 = CreateBookingRequest(BuildValidBooking(partySize: 6, preferredSeats: ["S07", "S08", "S09", "S10", "S11", "S12"]), "race-pre-2"))
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(r2)).StatusCode);

        // Launch 10 simultaneous booking attempts competing for the final 2-seat block
        var tasks = Enumerable.Range(1, 10)
            .Select(async idx =>
            {
                using var req = CreateBookingRequest(
                    BuildValidBooking(partySize: 2, guestName: $"Race Guest {idx}"),
                    $"race-auto-key-{idx}");
                var resp = await client.SendAsync(req);
                var body = await resp.Content.ReadAsStringAsync();
                return (resp.StatusCode, body);
            })
            .ToArray();

        var results = await Task.WhenAll(tasks);

        var created = results.Where(r => r.StatusCode == HttpStatusCode.Created).ToArray();
        var conflicts = results.Where(r => r.StatusCode == HttpStatusCode.Conflict).ToArray();

        Assert.Single(created);
        Assert.Equal(9, conflicts.Length);

        var winner = JsonSerializer.Deserialize<ReservationConfirmationDto>(created[0].body, JsonOptions);
        Assert.Equal(["S13", "S14"], winner!.AssignedSeatIds);

        // Counter layout must show 0 open seats and 14 occupied seats
        var layout = await client.GetFromJsonAsync<CounterLayoutResponse>(
            "/api/v1/counter/layout?date=2026-12-05&seatingWindow=first-1800", JsonOptions);
        Assert.Equal(0, layout!.SeatingWindows[0].AvailableCount);
        Assert.Equal(14, layout.SeatingWindows[0].OccupiedCount);
    }

    [Fact]
    public async Task ConcurrentRace_10ParallelExplicitRequestsForS13S14_ReturnsStrictly1CreatedAnd9Conflicts()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        using (var r1 = CreateBookingRequest(BuildValidBooking(partySize: 6, preferredSeats: ["S01", "S02", "S03", "S04", "S05", "S06"]), "erace-pre-1"))
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(r1)).StatusCode);
        using (var r2 = CreateBookingRequest(BuildValidBooking(partySize: 6, preferredSeats: ["S07", "S08", "S09", "S10", "S11", "S12"]), "erace-pre-2"))
            Assert.Equal(HttpStatusCode.Created, (await client.SendAsync(r2)).StatusCode);

        var tasks = Enumerable.Range(1, 10)
            .Select(async idx =>
            {
                using var req = CreateBookingRequest(
                    BuildValidBooking(
                        partySize: 2,
                        preferredSeats: ["S13", "S14"],
                        guestName: $"Explicit Racer {idx}"),
                    $"race-explicit-key-{idx}");
                var resp = await client.SendAsync(req);
                return resp.StatusCode;
            })
            .ToArray();

        var statuses = await Task.WhenAll(tasks);

        Assert.Equal(1, statuses.Count(s => s == HttpStatusCode.Created));
        Assert.Equal(9, statuses.Count(s => s == HttpStatusCode.Conflict));
    }

    [Fact]
    public async Task BookReservation_InvalidPartySizeOrNonContiguousExplicitSeats_Returns400BadRequest()
    {
        await using var factory = new WebApplicationFactory<Program>();
        using var client = factory.CreateClient();

        using var tooLarge = CreateBookingRequest(BuildValidBooking(partySize: 8), "bad-party-8");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.SendAsync(tooLarge)).StatusCode);

        using var nonContiguous = CreateBookingRequest(
            BuildValidBooking(partySize: 2, preferredSeats: ["S02", "S05"]),
            "bad-non-contig");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.SendAsync(nonContiguous)).StatusCode);
    }
}
