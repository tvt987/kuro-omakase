using System.Globalization;
using KuroOmakase.Domain.Models;
using KuroOmakase.Domain.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails();
builder.Services.AddSingleton<AntiOrphanSeatAllocator>();
builder.Services.AddSingleton<MenuCustomizationEngine>();
builder.Services.AddSingleton<HinokiReservationStore>();
builder.Services.AddSingleton<ProvenanceSommelierService>();

var allowedOrigins = builder.Configuration
    .GetSection("KuroOmakase:AllowedCorsOrigins")
    .Get<string[]>() ?? ["http://localhost:5173", "http://localhost:4173", "https://tvt987.github.io"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("KuroFrontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .WithExposedHeaders("X-Idempotency-Replayed", "Location");
    });
});

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors("KuroFrontend");

app.MapGet("/health", () => Results.Ok(new
{
    status = "healthy",
    service = "kuro-omakase-api",
    version = "3.0.0",
    counterSeats = HinokiCounterLayout.TotalCounterSeats,
    provenanceNetaCount = ProvenanceSommelierService.SeasonalNetaCatalog.Count,
    seatingWindows = HinokiCounterLayout.SeatingWindows.Select(w => w.DisplayName).ToArray(),
    utcTimestamp = DateTimeOffset.UtcNow
}));

var v1 = app.MapGroup("/api/v1");

v1.MapGet("/counter/layout", async (
    string? date,
    string? seatingWindow,
    HinokiReservationStore store,
    CancellationToken ct) =>
{
    var normalizedDate = string.IsNullOrWhiteSpace(date)
        ? DateOnly.FromDateTime(DateTime.UtcNow).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)
        : date.Trim();

    if (!DateOnly.TryParseExact(
            normalizedDate,
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out _))
    {
        return Results.Problem(
            title: "Invalid dining date",
            detail: "Query parameter 'date' must be formatted as YYYY-MM-DD.",
            statusCode: StatusCodes.Status400BadRequest);
    }

    if (!string.IsNullOrWhiteSpace(seatingWindow) &&
        HinokiCounterLayout.ResolveSeatingWindow(seatingWindow) is null)
    {
        return Results.Problem(
            title: "Invalid seatingWindow filter",
            detail: "seatingWindow must be '18:00 First Seating' (first-1800) or '20:45 Second Seating' (second-2045).",
            statusCode: StatusCodes.Status400BadRequest);
    }

    var layout = await store.GetCounterLayoutAsync(normalizedDate, seatingWindow, ct);
    return Results.Ok(layout);
});

v1.MapPost("/menu/customize", (
    MenuCustomizeRequest request,
    MenuCustomizationEngine menuEngine) =>
{
    if (!MenuCustomizationEngine.TryValidateRequest(
            request,
            out var errorMessage,
            out var canonicalAllergens,
            out var normalizedTier))
    {
        return Results.Problem(
            title: "Invalid menu customization request",
            detail: errorMessage,
            statusCode: StatusCodes.Status400BadRequest);
    }

    var customized = menuEngine.Customize(request.GuestCount, canonicalAllergens, normalizedTier);
    return Results.Ok(customized);
});

v1.MapPost("/reservations/book", async (
    BookReservationRequest request,
    HttpContext httpContext,
    HinokiReservationStore store,
    CancellationToken ct) =>
{
    var idempotencyKey = httpContext.Request.Headers["Idempotency-Key"].FirstOrDefault() ?? string.Empty;
    if (string.IsNullOrWhiteSpace(idempotencyKey))
    {
        return Results.Problem(
            title: "Missing Idempotency-Key header",
            detail: "Header 'Idempotency-Key' is required to guarantee atomic idempotent Hinoki seat locking.",
            statusCode: StatusCodes.Status400BadRequest);
    }

    var outcome = await store.BookAsync(request, idempotencyKey, ct);

    switch (outcome.Status)
    {
        case BookingOutcomeStatus.Created when outcome.Reservation is not null:
            return Results.Created(
                $"/api/v1/reservations/{outcome.Reservation.ConfirmationCode}",
                outcome.Reservation);

        case BookingOutcomeStatus.ReplayedIdempotent when outcome.Reservation is not null:
            httpContext.Response.Headers["X-Idempotency-Replayed"] = "true";
            return Results.Ok(outcome.Reservation);

        case BookingOutcomeStatus.ValidationError:
            return Results.Problem(
                title: outcome.ErrorTitle ?? "Validation failed",
                detail: outcome.ErrorDetail,
                statusCode: StatusCodes.Status400BadRequest);

        case BookingOutcomeStatus.IdempotencyMismatch:
            return Results.Problem(
                title: outcome.ErrorTitle ?? "Idempotency key conflict",
                detail: outcome.ErrorDetail,
                statusCode: StatusCodes.Status409Conflict);

        case BookingOutcomeStatus.Conflict:
        default:
            var extensions = new Dictionary<string, object?>();
            if (outcome.SuggestedSeatIds is { Count: > 0 })
            {
                extensions["suggestedSeatIds"] = outcome.SuggestedSeatIds;
            }

            return Results.Problem(
                title: outcome.ErrorTitle ?? "Reservation seat conflict",
                detail: outcome.ErrorDetail,
                statusCode: StatusCodes.Status409Conflict,
                extensions: extensions);
    }
});

v1.MapGet("/reservations/{confirmationCode}", async (
    string confirmationCode,
    HinokiReservationStore store,
    CancellationToken ct) =>
{
    var reservation = await store.GetByConfirmationCodeAsync(confirmationCode, ct);
    if (reservation is null)
    {
        return Results.Problem(
            title: "Reservation not found",
            detail: $"No Hinoki reservation exists for confirmation code '{confirmationCode}'.",
            statusCode: StatusCodes.Status404NotFound);
    }

    return Results.Ok(reservation);
});

v1.MapGet("/provenance/catalog", (ProvenanceSommelierService provenanceService) =>
    Results.Ok(provenanceService.GetCatalog()));

v1.MapPost("/provenance/sake-pairing", (
    SakePairingRequest request,
    ProvenanceSommelierService provenanceService) =>
{
    if (!ProvenanceSommelierService.TryValidatePairingRequest(
            request,
            out var errorMessage,
            out var normalizedMode,
            out var resolvedProfile))
    {
        return Results.Problem(
            title: "Invalid provenance or sake pairing request",
            detail: errorMessage,
            statusCode: StatusCodes.Status400BadRequest);
    }

    var result = provenanceService.EvaluatePairing(
        resolvedProfile,
        normalizedMode,
        request.NetaId,
        request.JukuseiDay,
        request.Buyout);

    return Results.Ok(result);
});

app.Run();

public partial class Program;
