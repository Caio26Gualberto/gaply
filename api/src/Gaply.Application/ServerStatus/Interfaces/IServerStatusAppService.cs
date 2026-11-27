using Gaply.Application.Response;
using Gaply.Application.ServerStatus.Dtos;

namespace Gaply.Application.ServerStatus.Interfaces
{
    public interface IServerStatusAppService
    {
        Task<Result<ServerStatusOverviewDto>> GetOverview(string? lang, CancellationToken ct = default);

        Task<Result<IReadOnlyList<ServerIncidentDto>>> GetAlerts(string region, string? lang, CancellationToken ct = default);

        Task<int> Poll(CancellationToken ct = default);

        Task<int> PurgeExpired(CancellationToken ct = default);
    }
}
