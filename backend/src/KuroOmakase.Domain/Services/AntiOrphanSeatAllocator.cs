using KuroOmakase.Domain.Models;

namespace KuroOmakase.Domain.Services;

public sealed class AntiOrphanSeatAllocator
{
    private sealed record CandidateBlock(
        int StartIndex,
        IReadOnlyList<string> SeatIds,
        int CreatedOrphans,
        double AverageProximity,
        int BoundaryTouches);

    public SeatAllocationResult Allocate(
        int partySize,
        IReadOnlyCollection<string> occupiedSeatIds,
        IReadOnlyList<string>? preferredSeatIds = null)
    {
        if (partySize < HinokiCounterLayout.MinPartySize || partySize > HinokiCounterLayout.MaxPartySize)
        {
            return new SeatAllocationResult(
                AllocationOutcomeStatus.InvalidRequest,
                [],
                0,
                false,
                "INVALID_PARTY_SIZE",
                $"Party size must be between {HinokiCounterLayout.MinPartySize} and {HinokiCounterLayout.MaxPartySize} guests for Hinoki counter seating.");
        }

        var occupiedIndices = new HashSet<int>();
        foreach (var id in occupiedSeatIds)
        {
            if (HinokiCounterLayout.SeatById.TryGetValue(id, out var seat))
            {
                occupiedIndices.Add(seat.Order - 1);
            }
        }

        var candidates = FindAllContiguousCandidates(partySize, occupiedIndices);

        // Explicit seat selection path
        if (preferredSeatIds is { Count: > 0 })
        {
            var normalizedIndices = new List<int>(preferredSeatIds.Count);
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            foreach (var rawId in preferredSeatIds)
            {
                if (string.IsNullOrWhiteSpace(rawId) || !HinokiCounterLayout.SeatById.TryGetValue(rawId.Trim(), out var seat))
                {
                    return new SeatAllocationResult(
                        AllocationOutcomeStatus.InvalidRequest,
                        [],
                        0,
                        false,
                        "UNKNOWN_SEAT_ID",
                        $"Unknown Hinoki seat identifier '{rawId}'. Valid seats are S01 through S14.");
                }

                if (!seen.Add(seat.SeatId))
                {
                    return new SeatAllocationResult(
                        AllocationOutcomeStatus.InvalidRequest,
                        [],
                        0,
                        false,
                        "DUPLICATE_SEAT_ID",
                        $"Seat '{seat.SeatId}' was specified more than once.");
                }

                normalizedIndices.Add(seat.Order - 1);
            }

            if (normalizedIndices.Count != partySize)
            {
                return new SeatAllocationResult(
                    AllocationOutcomeStatus.InvalidRequest,
                    [],
                    0,
                    false,
                    "PARTY_SEAT_COUNT_MISMATCH",
                    $"Requested {normalizedIndices.Count} seats but partySize is {partySize}.");
            }

            normalizedIndices.Sort();
            for (var i = 1; i < normalizedIndices.Count; i++)
            {
                if (normalizedIndices[i] - normalizedIndices[i - 1] != 1)
                {
                    return new SeatAllocationResult(
                        AllocationOutcomeStatus.InvalidRequest,
                        [],
                        0,
                        false,
                        "NON_CONTIGUOUS_SEATS",
                        "Hinoki counter reservations require strictly contiguous adjacent seats.");
                }
            }

            var conflictingSeats = normalizedIndices
                .Where(idx => occupiedIndices.Contains(idx))
                .Select(idx => HinokiCounterLayout.Seats[idx].SeatId)
                .ToArray();

            if (conflictingSeats.Length > 0)
            {
                var bestFallback = SelectBestCandidate(candidates);
                return new SeatAllocationResult(
                    AllocationOutcomeStatus.OccupiedConflict,
                    [],
                    0,
                    false,
                    "SEAT_OCCUPIED",
                    $"Requested seats are already occupied: {string.Join(", ", conflictingSeats)}.",
                    bestFallback?.SeatIds);
            }

            var startIndex = normalizedIndices[0];
            var requestedOrphans = CountCreatedOrphans(startIndex, partySize, occupiedIndices);
            var bestAvailable = SelectBestCandidate(candidates);

            if (requestedOrphans > 0 && bestAvailable is { CreatedOrphans: 0 })
            {
                return new SeatAllocationResult(
                    AllocationOutcomeStatus.OrphanGapRejected,
                    [],
                    0,
                    false,
                    "ORPHAN_SEAT_GAP",
                    $"Requested seats leave {requestedOrphans} unsellable single isolated gap seat(s) while a zero-orphan contiguous block ({string.Join(", ", bestAvailable.SeatIds)}) is available.",
                    bestAvailable.SeatIds);
            }

            var assigned = normalizedIndices.Select(idx => HinokiCounterLayout.Seats[idx].SeatId).ToArray();
            var avgProx = (int)Math.Round(
                normalizedIndices.Average(idx => HinokiCounterLayout.Seats[idx].ChefProximityScore),
                MidpointRounding.AwayFromZero);

            return new SeatAllocationResult(
                AllocationOutcomeStatus.Allocated,
                assigned,
                avgProx,
                requestedOrphans == 0,
                null,
                null);
        }

        // Automatic anti-orphan optimal contiguous allocation path
        var chosen = SelectBestCandidate(candidates);
        if (chosen is null)
        {
            return new SeatAllocationResult(
                AllocationOutcomeStatus.CapacityUnavailable,
                [],
                0,
                false,
                "NO_CONTIGUOUS_CAPACITY",
                $"No contiguous block of {partySize} available seats remains on the 14-seat Hinoki counter for this seating window.");
        }

        return new SeatAllocationResult(
            AllocationOutcomeStatus.Allocated,
            chosen.SeatIds,
            (int)Math.Round(chosen.AverageProximity, MidpointRounding.AwayFromZero),
            chosen.CreatedOrphans == 0,
            null,
            null);
    }

    public static int CountCreatedOrphans(
        int startIndex,
        int partySize,
        IReadOnlySet<int> occupiedIndices)
    {
        var orphans = 0;

        var leftNeighbor = startIndex - 1;
        if (leftNeighbor >= 0 && !occupiedIndices.Contains(leftNeighbor))
        {
            var leftOfLeftBlocked = leftNeighbor - 1 < 0 || occupiedIndices.Contains(leftNeighbor - 1);
            if (leftOfLeftBlocked)
            {
                orphans++;
            }
        }

        var rightNeighbor = startIndex + partySize;
        if (rightNeighbor < HinokiCounterLayout.TotalCounterSeats && !occupiedIndices.Contains(rightNeighbor))
        {
            var rightOfRightBlocked =
                rightNeighbor + 1 >= HinokiCounterLayout.TotalCounterSeats ||
                occupiedIndices.Contains(rightNeighbor + 1);
            if (rightOfRightBlocked)
            {
                orphans++;
            }
        }

        return orphans;
    }

    private static List<CandidateBlock> FindAllContiguousCandidates(
        int partySize,
        HashSet<int> occupiedIndices)
    {
        var results = new List<CandidateBlock>();
        var total = HinokiCounterLayout.TotalCounterSeats;

        for (var start = 0; start <= total - partySize; start++)
        {
            var blocked = false;
            var proximitySum = 0;
            var seatIds = new string[partySize];

            for (var offset = 0; offset < partySize; offset++)
            {
                var idx = start + offset;
                if (occupiedIndices.Contains(idx))
                {
                    blocked = true;
                    break;
                }

                var seat = HinokiCounterLayout.Seats[idx];
                seatIds[offset] = seat.SeatId;
                proximitySum += seat.ChefProximityScore;
            }

            if (blocked)
            {
                continue;
            }

            var createdOrphans = CountCreatedOrphans(start, partySize, occupiedIndices);
            var touches = 0;
            if (start == 0 || occupiedIndices.Contains(start - 1))
            {
                touches++;
            }
            if (start + partySize == total || occupiedIndices.Contains(start + partySize))
            {
                touches++;
            }

            results.Add(new CandidateBlock(
                start,
                seatIds,
                createdOrphans,
                (double)proximitySum / partySize,
                touches));
        }

        return results;
    }

    private static CandidateBlock? SelectBestCandidate(List<CandidateBlock> candidates)
    {
        if (candidates.Count == 0)
        {
            return null;
        }

        return candidates
            .OrderBy(c => c.CreatedOrphans)
            .ThenByDescending(c => c.AverageProximity)
            .ThenByDescending(c => c.BoundaryTouches)
            .ThenBy(c => c.StartIndex)
            .First();
    }
}
