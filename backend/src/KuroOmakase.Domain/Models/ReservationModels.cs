namespace KuroOmakase.Domain.Models;

public sealed record BookReservationRequest(
    string DiningDate,
    string SeatingWindow,
    int PartySize,
    IReadOnlyList<string>? PreferredSeatIds,
    string GuestName,
    string GuestEmail,
    string GuestPhone,
    IReadOnlyList<string>? Allergens,
    string? PairingTier,
    string? Notes);

public sealed record ReservationConfirmationDto(
    string ConfirmationCode,
    string DiningDate,
    string SeatingWindowId,
    string SeatingWindowLabel,
    int PartySize,
    IReadOnlyList<string> AssignedSeatIds,
    int AverageChefProximityScore,
    bool OrphanGapAvoided,
    string GuestName,
    string GuestEmail,
    string GuestPhone,
    string Notes,
    MenuCustomizeResponse MenuCustomization,
    DateTimeOffset CreatedAtUtc);

public enum AllocationOutcomeStatus
{
    Allocated,
    InvalidRequest,
    OccupiedConflict,
    OrphanGapRejected,
    CapacityUnavailable
}

public sealed record SeatAllocationResult(
    AllocationOutcomeStatus Status,
    IReadOnlyList<string> AssignedSeatIds,
    int AverageChefProximityScore,
    bool OrphanGapAvoided,
    string? ErrorCode,
    string? ErrorMessage,
    IReadOnlyList<string>? SuggestedSeatIds = null);

public enum BookingOutcomeStatus
{
    Created,
    ReplayedIdempotent,
    ValidationError,
    Conflict,
    IdempotencyMismatch
}

public sealed record BookingOperationResult(
    BookingOutcomeStatus Status,
    ReservationConfirmationDto? Reservation,
    string? ErrorTitle,
    string? ErrorDetail,
    IReadOnlyList<string>? SuggestedSeatIds = null);
