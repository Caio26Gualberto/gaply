namespace Gaply.Application.Riot.Dtos
{
    public sealed record RiotActiveGameDto(
        long GameStartTime,
        int GameQueueConfigId,
        List<RiotBannedChampionDto>? BannedChampions,
        List<RiotActiveParticipantDto> Participants);

    public sealed record RiotBannedChampionDto(int ChampionId, int TeamId, int PickTurn);

    public sealed record RiotActiveParticipantDto(
        string? Puuid,
        int TeamId,
        int ChampionId,
        int Spell1Id,
        int Spell2Id,
        string? RiotId,
        RiotActivePerksDto? Perks);

    public sealed record RiotActivePerksDto(List<int>? PerkIds, int PerkStyle, int PerkSubStyle);

    public sealed record RiotChampionRotationDto(List<int>? Sr, List<int>? FreeChampionIds);
}
