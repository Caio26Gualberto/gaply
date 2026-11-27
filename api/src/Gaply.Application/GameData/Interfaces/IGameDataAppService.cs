using Gaply.Application.GameData.Dtos;

namespace Gaply.Application.GameData.Interfaces
{
    public interface IGameDataAppService
    {
        Task<GameDataDto> GetAsync(CancellationToken ct = default);

        Task<string> RefreshAsync(CancellationToken ct = default);
    }
}
