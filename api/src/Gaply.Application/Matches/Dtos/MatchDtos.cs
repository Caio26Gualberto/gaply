namespace Gaply.Application.Matches.Dtos
{
    public sealed record RankBriefDto(string Tier, string? Division, int LeaguePoints, int Wins, int Losses);

    public sealed record MatchParticipantDto(
        string Puuid,
        string GameName,
        string TagLine,
        int TeamId,
        string Position,
        string ChampionKey,
        string ChampionName,
        int ChampLevel,
        int Kills,
        int Deaths,
        int Assists,
        int TotalDamageDealtToChampions,
        int GoldEarned,
        int TotalMinionsKilled,
        int VisionScore,
        IReadOnlyList<int> Items,
        IReadOnlyList<string> SummonerSpells,
        string KeystoneIcon,
        string SecondaryStyleIcon,
        int LargestMultiKill,
        int ProfileIconId,
        int SummonerLevel,
        RankBriefDto? Rank);

    public sealed record MatchTeamDto(
        int TeamId,
        bool Win,
        int Kills,
        int Towers,
        int Dragons,
        int Heralds,
        int Barons);

    public sealed record MatchDto(
        string MatchId,
        int QueueId,
        DateTime GameEndTimestamp,
        int GameDurationSeconds,
        IReadOnlyList<MatchTeamDto> Teams,
        IReadOnlyList<MatchParticipantDto> Participants);

    public sealed record MatchPageDto(IReadOnlyList<MatchDto> Items, bool HasMore);

    public sealed record MatchQueryDto(int? Queue, int Start);

    public sealed record PositionGamesDto(string Position, int Games);

    public sealed record RecentResultDto(
        bool Win,
        string ChampionKey,
        string ChampionName,
        int Kills,
        int Deaths,
        int Assists);

    public sealed record RecentSummaryDto(
        IReadOnlyList<RecentResultDto> Results,
        int Kills,
        int Deaths,
        int Assists,
        IReadOnlyList<PositionGamesDto> Positions);

    public sealed record ChampionStatsDto(
        string ChampionKey,
        string ChampionName,
        int Games,
        int Wins,
        int Kills,
        int Deaths,
        int Assists);

    public sealed record TeammateGameDto(
        bool Win,
        string ChampionKey,
        string ChampionName,
        string MateChampionKey,
        string MateChampionName,
        int MateKills,
        int MateDeaths,
        int MateAssists);

    public sealed record TeammateStatsDto(
        string Puuid,
        string GameName,
        string TagLine,
        int ProfileIconId,
        int SummonerLevel,
        int Games,
        int Wins,
        IReadOnlyList<TeammateGameDto> Together,
        RankBriefDto? Rank,
        RankBriefDto? FlexRank);

    public sealed record RecentDto(
        RecentSummaryDto Summary,
        IReadOnlyList<ChampionStatsDto> Champions,
        IReadOnlyList<TeammateStatsDto> Teammates);

    public sealed record TimelineEventDto(int AtSeconds, string Type, int TeamId);

    public sealed record TimelineDto(IReadOnlyList<int> GoldDiffByMinute, IReadOnlyList<TimelineEventDto> Events);

    public sealed record ParticipantRankDto(string Puuid, RankBriefDto? Rank, RankBriefDto? FlexRank);

    public sealed record MatchRanksDto(IReadOnlyList<ParticipantRankDto> Ranks, bool Complete);
}
