namespace Gaply.Application.Ranking.Dtos
{
    public sealed record RankingEntryDto(
        int Position,
        string Tier,
        string Puuid,
        string? GameName,
        string? TagLine,
        int ProfileIconId,
        int LeaguePoints,
        int Wins,
        int Losses,
        bool HotStreak,
        bool Veteran,
        bool FreshBlood);

    public sealed record RankingDto(
        string Region,
        string Queue,
        DateTime FetchedAt,
        int? ChallengerCutoff,
        int? GrandmasterCutoff,
        int ChallengerCount,
        int GrandmasterCount,
        IReadOnlyList<RankingEntryDto> Entries);
}
