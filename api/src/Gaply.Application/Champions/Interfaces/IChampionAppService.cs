using Gaply.Application.Champions.Dtos;
using Gaply.Application.Response;

namespace Gaply.Application.Champions.Interfaces
{
    public interface IChampionAppService
    {
        Task<Result<ChampionRotationDto>> GetRotation(string region, CancellationToken ct = default);
    }
}
