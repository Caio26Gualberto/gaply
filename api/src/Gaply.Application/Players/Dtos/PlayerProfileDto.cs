namespace Gaply.Application.Players.Dtos
{
    public sealed record PlayerRankDto(
        string Queue,
        string Tier,
        string? Division,
        int LeaguePoints,
        int Wins,
        int Losses);

    public sealed record PlayerSuggestionDto(
        string GameName,
        string TagLine,
        int ProfileIconId,
        int SummonerLevel,
        Gaply.Application.Matches.Dtos.RankBriefDto? Rank);

    public sealed record PlayerSeenDto(string Puuid, string GameName, string TagLine, int ProfileIconId, int SummonerLevel);

    public sealed record RankSnapshotDto(
        string Queue,
        string Tier,
        string? Division,
        int LeaguePoints,
        int Wins,
        int Losses,
        DateTime CapturedAt);

    public sealed record ChampionMasteryDto(string ChampionKey, string ChampionName, int Level, int Points);

    public sealed record PlayerProfileDto(
        string Puuid,
        string GameName,
        string TagLine,
        string Region,
        int ProfileIconId,
        int SummonerLevel,
        DateTime UpdatedAt,
        IReadOnlyList<PlayerRankDto> Ranks);
}
