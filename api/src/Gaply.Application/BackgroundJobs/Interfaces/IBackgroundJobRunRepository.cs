using Gaply.Application.Abstractions.Repository;
using Gaply.Domain.Entities;

namespace Gaply.Application.BackgroundJobs.Interfaces
{
    public interface IBackgroundJobRunRepository : IRepository<BackgroundJobRun>
    {
        Task<bool> TryClaimAsync(int runId, CancellationToken ct = default);
        Task ReleaseDeduplicationKeyAsync(int runId, CancellationToken ct = default);
    }
}
