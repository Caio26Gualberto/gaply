using Gaply.Application.Abstractions.Repository;
using Gaply.Domain.Entities;

namespace Gaply.Application.Matches.Interfaces
{
    public interface IMatchRepository : IRepository<Match>
    {
        Task<int> DeleteEndedBeforeAsync(DateTime cutoffUtc, CancellationToken ct = default);

        Task<bool> TrySetTimelineAsync(string matchId, string timelineJson, CancellationToken ct = default);
    }
}
