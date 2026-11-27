namespace Gaply.Application.Riot.Dtos
{
    public sealed record RiotMatchDto(RiotMatchMetadataDto Metadata, RiotMatchInfoDto Info);

    public sealed record RiotMatchMetadataDto(string MatchId);

    public sealed record RiotMatchInfoDto(
        long GameEndTimestamp,
        long GameDuration,
        int QueueId,
        List<RiotMatchParticipantDto> Participants,
        List<RiotMatchTeamDto> Teams);

    public sealed record RiotMatchParticipantDto(
        string Puuid,
        string? RiotIdGameName,
        string? RiotIdTagline,
        int TeamId,
        string? TeamPosition,
        int ChampionId,
        string ChampionName,
        int ChampLevel,
        int Kills,
        int Deaths,
        int Assists,
        int TotalDamageDealtToChampions,
        int GoldEarned,
        int TotalMinionsKilled,
        int NeutralMinionsKilled,
        int VisionScore,
        int Item0,
        int Item1,
        int Item2,
        int Item3,
        int Item4,
        int Item5,
        int Item6,
        int Summoner1Id,
        int Summoner2Id,
        RiotPerksDto? Perks,
        int LargestMultiKill,
        int ProfileIcon,
        long SummonerLevel,
        bool Win);

    public sealed record RiotPerksDto(List<RiotPerkStyleDto> Styles);

    public sealed record RiotPerkStyleDto(string Description, int Style, List<RiotPerkSelectionDto> Selections);

    public sealed record RiotPerkSelectionDto(int Perk);

    public sealed record RiotMatchTeamDto(int TeamId, bool Win, RiotObjectivesDto? Objectives);

    public sealed record RiotObjectivesDto(
        RiotObjectiveDto? Champion,
        RiotObjectiveDto? Tower,
        RiotObjectiveDto? Dragon,
        RiotObjectiveDto? RiftHerald,
        RiotObjectiveDto? Baron);

    public sealed record RiotObjectiveDto(int Kills);

    public sealed record RiotTimelineDto(RiotTimelineInfoDto Info);

    public sealed record RiotTimelineInfoDto(List<RiotTimelineFrameDto> Frames);

    public sealed record RiotTimelineFrameDto(
        long Timestamp,
        Dictionary<string, RiotParticipantFrameDto> ParticipantFrames,
        List<RiotTimelineEventDto> Events);

    public sealed record RiotParticipantFrameDto(int TotalGold);

    public sealed record RiotTimelineEventDto(
        string Type,
        long Timestamp,
        int? KillerId,
        int? TeamId,
        int? KillerTeamId,
        string? MonsterType,
        string? BuildingType,
        string? KillType,
        int? WinningTeam);
}
