using Gaply.Application.Abstractions.Repository;
using Gaply.Domain.Entities;

namespace Gaply.Application.Players.Interfaces
{
    public interface IPlayerRepository : IRepository<Player>
    {
        Task<bool> TryClaimRefreshAsync(int playerId, DateTime nowUtc, DateTime cooldownStartUtc, CancellationToken ct = default);

        Task ReleaseRefreshClaimAsync(int playerId, DateTime claimedAtUtc, DateTime previousUtc, CancellationToken ct = default);
    }
}
