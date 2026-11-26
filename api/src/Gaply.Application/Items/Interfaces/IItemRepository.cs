using Gaply.Application.Abstractions.Repository;
using Gaply.Application.Items.Dtos;
using Gaply.Domain.Entities;

namespace Gaply.Application.Items.Interfaces
{
    public interface IItemRepository : IRepository<Item>
    {
        Task<bool> TryActivateAsync(int itemId, int userId, CancellationToken ct = default);
        Task<bool> TryArchiveAsync(int itemId, int? userId, CancellationToken ct = default);
        Task<int> ArchiveExpiredAsync(DateTime nowUtc, CancellationToken ct = default);
        Task<ItemsSnapshotDto> SnapshotAsync(CancellationToken ct = default);
    }
}
