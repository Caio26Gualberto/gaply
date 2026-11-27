using Microsoft.EntityFrameworkCore;
using Gaply.Application.Matches.Interfaces;
using Gaply.Domain.Entities;
using Gaply.Infra.Data.Context;

namespace Gaply.Infra.Data.Repositories.Matches
{
    public class MatchRepository : Repository<Match>, IMatchRepository
    {
        public MatchRepository(AppDbContext context) : base(context)
        {
        }

        public async Task<int> DeleteEndedBeforeAsync(DateTime cutoffUtc, CancellationToken ct = default) =>
            await _dbSet.Where(m => m.GameEndAt < cutoffUtc).ExecuteDeleteAsync(ct);

        public async Task<bool> TrySetTimelineAsync(string matchId, string timelineJson, CancellationToken ct = default)
        {
            var affected = await _dbSet
                .Where(m => m.MatchId == matchId && m.TimelineJson == null)
                .ExecuteUpdateAsync(s => s.SetProperty(m => m.TimelineJson, timelineJson), ct);

            return affected == 1;
        }
    }
}
