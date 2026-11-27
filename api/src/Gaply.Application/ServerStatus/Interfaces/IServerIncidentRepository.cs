using Gaply.Application.Abstractions.Repository;
using Gaply.Domain.Entities;

namespace Gaply.Application.ServerStatus.Interfaces
{
    public interface IServerIncidentRepository : IRepository<ServerIncident>
    {
        Task<int> DeleteResolvedBeforeAsync(DateTime cutoffUtc, CancellationToken ct = default);
    }
}
