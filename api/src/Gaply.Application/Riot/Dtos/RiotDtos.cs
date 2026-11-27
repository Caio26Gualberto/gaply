namespace Gaply.Application.Riot.Dtos
{
    public sealed record RiotAccountDto(string Puuid, string? GameName, string? TagLine);

    public sealed record RiotSummonerDto(string Puuid, int ProfileIconId, long SummonerLevel);

    public sealed record RiotChampionMasteryDto(int ChampionId, int ChampionLevel, int ChampionPoints);

    public sealed record RiotLeagueListDto(string? Tier, string? Queue, IReadOnlyList<RiotLeagueItemDto>? Entries);

    public sealed record RiotLeagueItemDto(
        string? Puuid,
        int LeaguePoints,
        int Wins,
        int Losses,
        bool HotStreak,
        bool Veteran,
        bool FreshBlood,
        bool Inactive);

    public sealed record RiotLeagueEntryDto(
        string QueueType,
        string Tier,
        string Rank,
        int LeaguePoints,
        int Wins,
        int Losses);
}
