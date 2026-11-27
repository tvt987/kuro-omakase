namespace KuroOmakase.Domain.Models;

public sealed record HinokiSeat(
    string SeatId,
    int Order,
    string Wing,
    int ChefProximityScore,
    string SightlineNote);

public sealed record SeatingWindowDefinition(
    string WindowId,
    string DisplayName,
    string StartTime,
    string EndTime,
    int DurationMinutes);

public sealed record SeatAvailabilityDto(
    string SeatId,
    int Order,
    string Wing,
    int ChefProximityScore,
    string SightlineNote,
    bool IsOccupied);

public sealed record SeatingWindowAvailabilityDto(
    string WindowId,
    string DisplayName,
    string StartTime,
    string EndTime,
    int TotalSeats,
    int AvailableCount,
    int OccupiedCount,
    IReadOnlyList<string> AvailableSeatIds,
    IReadOnlyList<string> OccupiedSeatIds,
    IReadOnlyList<SeatAvailabilityDto> Seats);

public sealed record CounterLayoutResponse(
    string DiningDate,
    int TotalCounterSeats,
    string CounterArchitecture,
    IReadOnlyList<SeatingWindowAvailabilityDto> SeatingWindows);
