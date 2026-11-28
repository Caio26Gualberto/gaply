using Gaply.Application.GameData.Dtos;
using Gaply.Application.Response;

namespace Gaply.Application.GameData.Interfaces
{
    public interface IGameDataAppService
    {
        Task<GameDataDto> GetAsync(CancellationToken ct = default);

        Task<string> RefreshAsync(CancellationToken ct = default);

        Task<Result<ItemDataDto>> GetItem(int itemId, string? language, CancellationToken ct = default);

        Task<Result<ItemPageDto>> GetItemPage(int itemId, string? language, CancellationToken ct = default);
    }
}
