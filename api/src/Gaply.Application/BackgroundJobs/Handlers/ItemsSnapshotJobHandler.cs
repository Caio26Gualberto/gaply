using System.Text.Json;
using Gaply.Application.BackgroundJobs.Dtos;
using Gaply.Application.BackgroundJobs.Interfaces;
using Gaply.Application.Items.Interfaces;
using Gaply.Domain.Enums.Jobs;

namespace Gaply.Application.BackgroundJobs.Handlers
{
    public class ItemsSnapshotJobHandler : IBackgroundJobHandler
    {
        private readonly IItemAppService _items;

        public ItemsSnapshotJobHandler(IItemAppService items)
        {
            _items = items;
        }

        public EBackgroundJobType JobType => EBackgroundJobType.ItemsSnapshot;

        public async Task<BackgroundJobExecutionResultDto> ExecuteAsync(string? payloadJson, CancellationToken ct = default)
        {
            var snapshot = await _items.Snapshot();

            return new BackgroundJobExecutionResultDto
            {
                ResultJson = JsonSerializer.Serialize(snapshot)
            };
        }
    }
}
