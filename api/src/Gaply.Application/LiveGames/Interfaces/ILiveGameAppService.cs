using Gaply.Application.LiveGames.Dtos;
using Gaply.Application.Matches.Dtos;
using Gaply.Application.Response;

namespace Gaply.Application.LiveGames.Interfaces
{
    public interface ILiveGameAppService
    {
        Task<Result<LiveStatusDto>> GetStatus(string region, string puuid, CancellationToken ct = default);

        Task<Result<MatchRanksDto>> GetRanks(string region, string puuid, CancellationToken ct = default);
    }
}
