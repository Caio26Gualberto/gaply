using Gaply.Application.Matches.Dtos;
using Gaply.Application.Players.Dtos;
using Gaply.Application.Response;

namespace Gaply.Application.Players.Interfaces
{
    public interface IPlayerAppService
    {
        Task<Result<PlayerProfileDto>> GetByRiotId(string region, string gameName, string tagLine, CancellationToken ct = default);

        Task<Result<PlayerProfileDto>> Refresh(string region, string puuid, CancellationToken ct = default);

        Task<Result<IReadOnlyList<ChampionMasteryDto>>> GetMastery(string region, string puuid, CancellationToken ct = default);

        Task<Result<IReadOnlyList<RankSnapshotDto>>> GetRankHistory(string region, string puuid);

        Task<Result<IReadOnlyList<PlayerSuggestionDto>>> Suggest(string region, string query);

        Task<int> RecordSeen(string region, IReadOnlyList<PlayerSeenDto> players, DateTime seenAtUtc);

        Task<PlayerRefDto?> FindRef(string region, string puuid);

        Task<IReadOnlyDictionary<string, PlayerIdentityDto>> FindIdentities(string region, IReadOnlyCollection<string> puuids);

        Task<IReadOnlyDictionary<string, ParticipantRankDto>> CachedRanks(string region, IReadOnlyCollection<string> puuids);

        Task<MatchRanksDto> FetchRanks(string region, IReadOnlyList<MatchParticipantDto> participants, DateTime dataAsOfUtc, CancellationToken ct = default);
    }
}
