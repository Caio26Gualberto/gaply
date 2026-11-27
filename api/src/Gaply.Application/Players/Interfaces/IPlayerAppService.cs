using Gaply.Application.Players.Dtos;
using Gaply.Application.Response;

namespace Gaply.Application.Players.Interfaces
{
    public interface IPlayerAppService
    {
        Task<Result<PlayerProfileDto>> GetByRiotId(string region, string gameName, string tagLine, CancellationToken ct = default);

        Task<Result<PlayerProfileDto>> Refresh(string region, string puuid, CancellationToken ct = default);
    }
}
