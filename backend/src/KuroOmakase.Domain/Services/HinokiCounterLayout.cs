using KuroOmakase.Domain.Models;

namespace KuroOmakase.Domain.Services;

public static class HinokiCounterLayout
{
    public const int TotalCounterSeats = 14;
    public const int MinPartySize = 1;
    public const int MaxPartySize = 6;
    public const string CounterArchitectureName = "Single-Slab L-Shaped Kiso Hinoki Counter (14 Seats)";

    public static readonly IReadOnlyList<HinokiSeat> Seats =
    [
        new("S01", 1, "Binchotan Hearth Wing", 82, "Direct view of Kishu white-charcoal searing hearth"),
        new("S02", 2, "Binchotan Hearth Wing", 85, "Warm hearth angle overlooking seasonal yakimono prep"),
        new("S03", 3, "Binchotan Hearth Wing", 88, "Hearth-to-knife transition beside sashimi slicing block"),
        new("S04", 4, "L-Corner Pivot", 92, "Panoramic L-bend framing charcoal hearth and Itamae board"),
        new("S05", 5, "Primary Itamae Stage", 96, "Close-range Yanagiba blade craft and Shizuoka wasabi grating"),
        new("S06", 6, "Primary Itamae Stage", 98, "Front-row nigiri pressing and 3-year nikiri soy brushing"),
        new("S07", 7, "Prime Center · Head Itamae", 100, "Dead-center facing Head Itamae Kenji Takahashi; hand-to-hand pass"),
        new("S08", 8, "Prime Center · Head Itamae", 100, "Dead-center facing Head Itamae; direct view into aged maguro neta box"),
        new("S09", 9, "Primary Itamae Stage", 98, "Front-row akazu shari temperature check and nigiri presentation"),
        new("S10", 10, "Primary Itamae Stage", 96, "Clear angle across Itamae cutting board and Edo Kiriko glassware"),
        new("S11", 11, "Sommelier Gallery Wing", 91, "Balanced stage sightline next to chilled Junmai Daiginjo cellar"),
        new("S12", 12, "Sommelier Gallery Wing", 88, "Intimate sommelier station view and tin chirori warming service"),
        new("S13", 13, "Tokonoma Alcove Wing", 84, "Quiet eastern edge facing seasonal pine ikebana alcove"),
        new("S14", 14, "Tokonoma Alcove Wing", 80, "Most serene corner seat beside handmade Kyoto shoji screen")
    ];

    public static readonly IReadOnlyList<SeatingWindowDefinition> SeatingWindows =
    [
        new("first-1800", "18:00 First Seating", "18:00", "20:15", 135),
        new("second-2045", "20:45 Second Seating", "20:45", "23:00", 135)
    ];

    public static readonly IReadOnlyDictionary<string, HinokiSeat> SeatById =
        Seats.ToDictionary(s => s.SeatId, StringComparer.OrdinalIgnoreCase);

    public static SeatingWindowDefinition? ResolveSeatingWindow(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return null;
        }

        var trimmed = raw.Trim();
        return SeatingWindows.FirstOrDefault(w =>
            string.Equals(w.WindowId, trimmed, StringComparison.OrdinalIgnoreCase) ||
            string.Equals(w.DisplayName, trimmed, StringComparison.OrdinalIgnoreCase) ||
            string.Equals(w.StartTime, trimmed, StringComparison.OrdinalIgnoreCase));
    }
}
