using KuroOmakase.Domain.Models;
using KuroOmakase.Domain.Services;
using Xunit;

namespace KuroOmakase.Api.Tests;

public sealed class AntiOrphanAllocatorTests
{
    private readonly AntiOrphanSeatAllocator _allocator = new();

    [Fact]
    public void EmptyCounter_PartyOf2_AllocatesPrimeHeadItamaeCenterSeats()
    {
        var result = _allocator.Allocate(2, []);

        Assert.Equal(AllocationOutcomeStatus.Allocated, result.Status);
        Assert.Equal(["S07", "S08"], result.AssignedSeatIds);
        Assert.Equal(100, result.AverageChefProximityScore);
        Assert.True(result.OrphanGapAvoided);
    }

    [Fact]
    public void FourSeatEdgeBlockRemaining_PartyOf2_PicksZeroOrphanEdgeInsteadOfMiddle()
    {
        // Only S01, S02, S03, S04 are free. Choosing S02,S03 creates 2 orphans (S01 and S04).
        // Choosing S03,S04 leaves S01,S02 sellable (0 orphans) and maximizes proximity (90 vs 83.5).
        string[] occupied = ["S05", "S06", "S07", "S08", "S09", "S10", "S11", "S12", "S13", "S14"];

        var result = _allocator.Allocate(2, occupied);

        Assert.Equal(AllocationOutcomeStatus.Allocated, result.Status);
        Assert.Equal(["S03", "S04"], result.AssignedSeatIds);
        Assert.True(result.OrphanGapAvoided);
    }

    [Fact]
    public void ExplicitMiddlePickCreatingOrphan_IsRejectedWithZeroOrphanSuggestion()
    {
        string[] occupied = ["S05", "S06", "S07", "S08", "S09", "S10", "S11", "S12", "S13", "S14"];

        var result = _allocator.Allocate(2, occupied, ["S02", "S03"]);

        Assert.Equal(AllocationOutcomeStatus.OrphanGapRejected, result.Status);
        Assert.Equal("ORPHAN_SEAT_GAP", result.ErrorCode);
        Assert.Equal(["S03", "S04"], result.SuggestedSeatIds);
    }

    [Fact]
    public void ExplicitPickLeavingSingleSeatNextToOccupied_IsRejectedWhenCleanAlternativeExists()
    {
        // S01 occupied -> picking S03, S04 traps S02 as an isolated 1-seat gap.
        string[] occupied = ["S01"];

        var result = _allocator.Allocate(2, occupied, ["S03", "S04"]);

        Assert.Equal(AllocationOutcomeStatus.OrphanGapRejected, result.Status);
        Assert.NotNull(result.SuggestedSeatIds);
        Assert.Equal(2, result.SuggestedSeatIds!.Count);
    }

    [Fact]
    public void OnlyThreeContiguousSeatsLeft_PartyOf2_AllowsBestPlacementWhenZeroOrphanImpossible()
    {
        // Only S01, S02, S03 open -> every 2-seat placement leaves 1 seat; must not deadlock.
        string[] occupied = ["S04", "S05", "S06", "S07", "S08", "S09", "S10", "S11", "S12", "S13", "S14"];

        var autoResult = _allocator.Allocate(2, occupied);
        Assert.Equal(AllocationOutcomeStatus.Allocated, autoResult.Status);
        Assert.Equal(["S02", "S03"], autoResult.AssignedSeatIds);
        Assert.False(autoResult.OrphanGapAvoided);

        var explicitResult = _allocator.Allocate(2, occupied, ["S01", "S02"]);
        Assert.Equal(AllocationOutcomeStatus.Allocated, explicitResult.Status);
        Assert.Equal(["S01", "S02"], explicitResult.AssignedSeatIds);
    }

    [Fact]
    public void ExplicitNonContiguousSeats_ReturnsInvalidRequest()
    {
        var result = _allocator.Allocate(2, [], ["S04", "S06"]);

        Assert.Equal(AllocationOutcomeStatus.InvalidRequest, result.Status);
        Assert.Equal("NON_CONTIGUOUS_SEATS", result.ErrorCode);
    }

    [Fact]
    public void ExplicitOccupiedSeat_ReturnsOccupiedConflictWithFallbackSuggestion()
    {
        var result = _allocator.Allocate(2, ["S07", "S08"], ["S06", "S07"]);

        Assert.Equal(AllocationOutcomeStatus.OccupiedConflict, result.Status);
        Assert.Equal("SEAT_OCCUPIED", result.ErrorCode);
        Assert.NotNull(result.SuggestedSeatIds);
        Assert.DoesNotContain("S07", result.SuggestedSeatIds!);
    }

    [Fact]
    public void FragmentedCounterWithoutRequiredContiguousRun_ReturnsCapacityUnavailable()
    {
        // Every 3rd seat occupied -> max contiguous open run is 2; party of 3 cannot sit together.
        string[] occupied = ["S03", "S06", "S09", "S12"];

        var result = _allocator.Allocate(3, occupied);

        Assert.Equal(AllocationOutcomeStatus.CapacityUnavailable, result.Status);
        Assert.Equal("NO_CONTIGUOUS_CAPACITY", result.ErrorCode);
    }
}
