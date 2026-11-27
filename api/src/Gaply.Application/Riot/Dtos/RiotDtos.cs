namespace Gaply.Application.Riot.Dtos
{
    public sealed record RiotAccountDto(string Puuid, string? GameName, string? TagLine);

    public sealed record RiotSummonerDto(string Puuid, int ProfileIconId, long SummonerLevel);

    public sealed record RiotLeagueEntryDto(
        string QueueType,
        string Tier,
        string Rank,
        int LeaguePoints,
        int Wins,
        int Losses);
}
