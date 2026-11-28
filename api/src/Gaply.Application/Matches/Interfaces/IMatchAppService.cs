using Gaply.Application.Matches.Dtos;
using Gaply.Application.Response;

namespace Gaply.Application.Matches.Interfaces
{
    public interface IMatchAppService
    {
        Task<Result<MatchPageDto>> GetPlayerMatches(string region, string puuid, MatchQueryDto query, CancellationToken ct = default);

        Task<Result<RecentDto>> GetRecent(string region, string puuid, CancellationToken ct = default);

        Task<Result<TimelineDto>> GetTimeline(string region, string matchId, CancellationToken ct = default);

        Task<Result<MatchRanksDto>> GetRanks(string region, string matchId, CancellationToken ct = default);

        Task<Result<MatchRanksDto>> GetTeammateRanks(string region, string puuid, CancellationToken ct = default);

        Task<int> PurgeExpired(CancellationToken ct = default);
    }
}
