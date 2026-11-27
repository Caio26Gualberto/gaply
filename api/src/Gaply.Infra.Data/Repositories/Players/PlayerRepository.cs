using Microsoft.EntityFrameworkCore;
using Gaply.Application.Players.Interfaces;
using Gaply.Domain.Entities;
using Gaply.Infra.Data.Context;

namespace Gaply.Infra.Data.Repositories.Players
{
    public class PlayerRepository : Repository<Player>, IPlayerRepository
    {
        public PlayerRepository(AppDbContext context) : base(context)
        {
        }

        public async Task<bool> TryClaimRefreshAsync(int playerId, DateTime nowUtc, DateTime cooldownStartUtc, CancellationToken ct = default)
        {
            var affected = await _dbSet
                .Where(p => p.Id == playerId
                    && !p.IsDeleted
                    && p.RefreshRequestedAt <= cooldownStartUtc)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.RefreshRequestedAt, nowUtc), ct);

            return affected == 1;
        }

        public async Task ReleaseRefreshClaimAsync(int playerId, DateTime claimedAtUtc, DateTime previousUtc, CancellationToken ct = default)
        {
            await _dbSet
                .Where(p => p.Id == playerId && p.RefreshRequestedAt == claimedAtUtc)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.RefreshRequestedAt, previousUtc), ct);
        }
    }
}
