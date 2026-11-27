namespace Gaply.Application.Players.Dtos
{
    public sealed record PlayerRankDto(
        string Queue,
        string Tier,
        string? Division,
        int LeaguePoints,
        int Wins,
        int Losses);

    public sealed record ChampionMasteryDto(string ChampionKey, string ChampionName, int Level, int Points);

    public sealed record PlayerProfileDto(
        string Puuid,
        string GameName,
        string TagLine,
        string Region,
        int ProfileIconId,
        int SummonerLevel,
        DateTime UpdatedAt,
        IReadOnlyList<PlayerRankDto> Ranks,
        DateTime? InGameSince);
}
