using Microsoft.EntityFrameworkCore;
using Gaply.Application.ServerStatus.Interfaces;
using Gaply.Domain.Entities;
using Gaply.Infra.Data.Context;

namespace Gaply.Infra.Data.Repositories.ServerStatus
{
    public class ServerIncidentRepository : Repository<ServerIncident>, IServerIncidentRepository
    {
        public ServerIncidentRepository(AppDbContext context) : base(context)
        {
        }

        public async Task<int> DeleteResolvedBeforeAsync(DateTime cutoffUtc, CancellationToken ct = default) =>
            await _dbSet.Where(i => i.ResolvedAt != null && i.ResolvedAt < cutoffUtc).ExecuteDeleteAsync(ct);
    }
}
