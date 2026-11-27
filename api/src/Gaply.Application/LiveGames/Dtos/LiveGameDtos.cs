using Gaply.Application.Matches.Dtos;

namespace Gaply.Application.LiveGames.Dtos
{
    public sealed record LiveBanDto(int TeamId, string ChampionKey, string ChampionName);

    public sealed record LiveParticipantDto(
        string Puuid,
        string GameName,
        string TagLine,
        int TeamId,
        string ChampionKey,
        string ChampionName,
        IReadOnlyList<string> SummonerSpells,
        string KeystoneIcon,
        string SecondaryStyleIcon,
        string InferredPosition,
        RankBriefDto? Rank,
        RankBriefDto? FlexRank);

    public sealed record LiveGameDto(
        int QueueId,
        DateTime? GameStartTime,
        IReadOnlyList<LiveBanDto> Bans,
        IReadOnlyList<LiveParticipantDto> Participants);

    public sealed record LiveStatusDto(bool InGame, LiveGameDto? Game);
}
