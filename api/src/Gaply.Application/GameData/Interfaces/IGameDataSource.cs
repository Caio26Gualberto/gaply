using Gaply.Application.GameData.Dtos;

namespace Gaply.Application.GameData.Interfaces
{
    public interface IGameDataSource
    {
        Task<string> GetLatestVersionAsync(CancellationToken ct = default);

        Task<GameDataDto> GetAsync(string version, CancellationToken ct = default);
    }
}
