using Gaply.Application.Ranking.Dtos;
using Gaply.Application.Response;

namespace Gaply.Application.Ranking.Interfaces
{
    public interface IRankingAppService
    {
        Task<Result<RankingDto>> GetLadder(string region, string? queue, CancellationToken ct = default);

        Task<int> ResolveNames(CancellationToken ct = default);
    }
}
