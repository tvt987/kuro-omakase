using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using KuroOmakase.Domain.Models;

namespace KuroOmakase.Domain.Services;

public sealed class HinokiReservationStore : IDisposable
{
    private sealed record IdempotencyEntry(
        string PayloadHash,
        ReservationConfirmationDto Reservation);

    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly AntiOrphanSeatAllocator _allocator;
    private readonly MenuCustomizationEngine _menuEngine;

    // Keyed by "{date}::{windowId}" -> set of occupied seat IDs
    private readonly Dictionary<string, HashSet<string>> _slotOccupancy = new(StringComparer.OrdinalIgnoreCase);

    // Keyed by confirmationCode
    private readonly Dictionary<string, ReservationConfirmationDto> _reservationsByCode = new(StringComparer.OrdinalIgnoreCase);

    // Keyed by Idempotency-Key
    private readonly Dictionary<string, IdempotencyEntry> _idempotencyRecords = new(StringComparer.Ordinal);

    private int _sequenceCounter;

    public HinokiReservationStore(
        AntiOrphanSeatAllocator allocator,
        MenuCustomizationEngine menuEngine)
    {
        _allocator = allocator;
        _menuEngine = menuEngine;
    }

    public async Task<CounterLayoutResponse> GetCounterLayoutAsync(
        string diningDate,
        string? seatingWindowFilter = null,
        CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var windows = string.IsNullOrWhiteSpace(seatingWindowFilter)
                ? HinokiCounterLayout.SeatingWindows
                : HinokiCounterLayout.ResolveSeatingWindow(seatingWindowFilter) is { } single
                    ? [single]
                    : HinokiCounterLayout.SeatingWindows;

            var windowAvailability = new List<SeatingWindowAvailabilityDto>(windows.Count);

            foreach (var window in windows)
            {
                var slotKey = BuildSlotKey(diningDate, window.WindowId);
                var occupied = _slotOccupancy.TryGetValue(slotKey, out var set)
                    ? set
                    : new HashSet<string>(StringComparer.OrdinalIgnoreCase);

                var seats = HinokiCounterLayout.Seats
                    .Select(s => new SeatAvailabilityDto(
                        s.SeatId,
                        s.Order,
                        s.Wing,
                        s.ChefProximityScore,
                        s.SightlineNote,
                        occupied.Contains(s.SeatId)))
                    .ToArray();

                var availableIds = seats.Where(s => !s.IsOccupied).Select(s => s.SeatId).ToArray();
                var occupiedIds = seats.Where(s => s.IsOccupied).Select(s => s.SeatId).ToArray();

                windowAvailability.Add(new SeatingWindowAvailabilityDto(
                    window.WindowId,
                    window.DisplayName,
                    window.StartTime,
                    window.EndTime,
                    HinokiCounterLayout.TotalCounterSeats,
                    availableIds.Length,
                    occupiedIds.Length,
                    availableIds,
                    occupiedIds,
                    seats));
            }

            return new CounterLayoutResponse(
                diningDate,
                HinokiCounterLayout.TotalCounterSeats,
                HinokiCounterLayout.CounterArchitectureName,
                windowAvailability);
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<ReservationConfirmationDto?> GetByConfirmationCodeAsync(
        string confirmationCode,
        CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            return _reservationsByCode.TryGetValue(confirmationCode.Trim(), out var record)
                ? record
                : null;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<BookingOperationResult> BookAsync(
        BookReservationRequest request,
        string idempotencyKey,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey))
        {
            return new BookingOperationResult(
                BookingOutcomeStatus.ValidationError,
                null,
                "Missing Idempotency-Key header",
                "Every reservation booking request must provide a non-empty Idempotency-Key header.");
        }

        if (!DateOnly.TryParseExact(
                request.DiningDate?.Trim(),
                "yyyy-MM-dd",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var parsedDate))
        {
            return new BookingOperationResult(
                BookingOutcomeStatus.ValidationError,
                null,
                "Invalid diningDate",
                "diningDate must be a valid ISO date in YYYY-MM-DD format.");
        }

        var normalizedDate = parsedDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        var window = HinokiCounterLayout.ResolveSeatingWindow(request.SeatingWindow);
        if (window is null)
        {
            return new BookingOperationResult(
                BookingOutcomeStatus.ValidationError,
                null,
                "Invalid seatingWindow",
                "seatingWindow must be '18:00 First Seating' (first-1800) or '20:45 Second Seating' (second-2045).");
        }

        if (string.IsNullOrWhiteSpace(request.GuestName) ||
            request.GuestName.Trim().Length < 2 ||
            string.IsNullOrWhiteSpace(request.GuestEmail) ||
            !request.GuestEmail.Contains('@', StringComparison.Ordinal) ||
            string.IsNullOrWhiteSpace(request.GuestPhone) ||
            request.GuestPhone.Trim().Length < 7)
        {
            return new BookingOperationResult(
                BookingOutcomeStatus.ValidationError,
                null,
                "Incomplete guest contact details",
                "guestName (>= 2 chars), valid guestEmail, and guestPhone (>= 7 chars) are required.");
        }

        var menuReq = new MenuCustomizeRequest(request.PartySize, request.Allergens, request.PairingTier);
        if (!MenuCustomizationEngine.TryValidateRequest(
                menuReq,
                out var menuErr,
                out var canonicalAllergens,
                out var normalizedPairingTier))
        {
            return new BookingOperationResult(
                BookingOutcomeStatus.ValidationError,
                null,
                "Invalid menu customization parameters",
                menuErr);
        }

        var normalizedKey = idempotencyKey.Trim();
        var payloadHash = ComputeCanonicalPayloadHash(
            normalizedDate,
            window.WindowId,
            request.PartySize,
            request.PreferredSeatIds,
            request.GuestName.Trim(),
            request.GuestEmail.Trim(),
            request.GuestPhone.Trim(),
            canonicalAllergens,
            normalizedPairingTier,
            request.Notes?.Trim() ?? string.Empty);

        await _gate.WaitAsync(cancellationToken);
        try
        {
            if (_idempotencyRecords.TryGetValue(normalizedKey, out var existingEntry))
            {
                if (string.Equals(existingEntry.PayloadHash, payloadHash, StringComparison.Ordinal))
                {
                    return new BookingOperationResult(
                        BookingOutcomeStatus.ReplayedIdempotent,
                        existingEntry.Reservation,
                        null,
                        null);
                }

                return new BookingOperationResult(
                    BookingOutcomeStatus.IdempotencyMismatch,
                    null,
                    "Idempotency key conflict",
                    "This Idempotency-Key was previously committed with a different reservation payload.");
            }

            var slotKey = BuildSlotKey(normalizedDate, window.WindowId);
            if (!_slotOccupancy.TryGetValue(slotKey, out var occupied))
            {
                occupied = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                _slotOccupancy[slotKey] = occupied;
            }

            var allocation = _allocator.Allocate(request.PartySize, occupied, request.PreferredSeatIds);
            if (allocation.Status != AllocationOutcomeStatus.Allocated)
            {
                var outcomeStatus = allocation.Status == AllocationOutcomeStatus.InvalidRequest
                    ? BookingOutcomeStatus.ValidationError
                    : BookingOutcomeStatus.Conflict;

                return new BookingOperationResult(
                    outcomeStatus,
                    null,
                    allocation.ErrorCode ?? "SEAT_ALLOCATION_CONFLICT",
                    allocation.ErrorMessage ?? "Unable to allocate Hinoki counter seats.",
                    allocation.SuggestedSeatIds);
            }

            // Atomic commit inside SemaphoreSlim gate
            foreach (var seatId in allocation.AssignedSeatIds)
            {
                occupied.Add(seatId);
            }

            var menuCustomization = _menuEngine.Customize(
                request.PartySize,
                canonicalAllergens,
                normalizedPairingTier);

            _sequenceCounter++;
            var dateStamp = parsedDate.ToString("yyyyMMdd", CultureInfo.InvariantCulture);
            var confirmationCode = $"KURO-{dateStamp}-{_sequenceCounter:D4}";

            var confirmation = new ReservationConfirmationDto(
                confirmationCode,
                normalizedDate,
                window.WindowId,
                window.DisplayName,
                request.PartySize,
                allocation.AssignedSeatIds,
                allocation.AverageChefProximityScore,
                allocation.OrphanGapAvoided,
                request.GuestName.Trim(),
                request.GuestEmail.Trim(),
                request.GuestPhone.Trim(),
                request.Notes?.Trim() ?? string.Empty,
                menuCustomization,
                DateTimeOffset.UtcNow);

            _reservationsByCode[confirmationCode] = confirmation;
            _idempotencyRecords[normalizedKey] = new IdempotencyEntry(payloadHash, confirmation);

            return new BookingOperationResult(
                BookingOutcomeStatus.Created,
                confirmation,
                null,
                null);
        }
        finally
        {
            _gate.Release();
        }
    }

    private static string BuildSlotKey(string diningDate, string windowId) =>
        $"{diningDate}::{windowId}";

    private static string ComputeCanonicalPayloadHash(
        string diningDate,
        string windowId,
        int partySize,
        IReadOnlyList<string>? preferredSeatIds,
        string guestName,
        string guestEmail,
        string guestPhone,
        IReadOnlyList<string> canonicalAllergens,
        string pairingTier,
        string notes)
    {
        var normalizedSeats = preferredSeatIds is null
            ? Array.Empty<string>()
            : preferredSeatIds
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .Select(s => s.Trim().ToUpperInvariant())
                .OrderBy(s => s, StringComparer.Ordinal)
                .ToArray();

        var canonicalObj = new
        {
            diningDate,
            windowId,
            partySize,
            preferredSeatIds = normalizedSeats,
            guestName,
            guestEmail = guestEmail.ToLowerInvariant(),
            guestPhone,
            allergens = canonicalAllergens,
            pairingTier,
            notes
        };

        var json = JsonSerializer.Serialize(canonicalObj);
        var hashBytes = SHA256.HashData(Encoding.UTF8.GetBytes(json));
        return Convert.ToHexString(hashBytes);
    }

    public void Dispose()
    {
        _gate.Dispose();
    }
}
