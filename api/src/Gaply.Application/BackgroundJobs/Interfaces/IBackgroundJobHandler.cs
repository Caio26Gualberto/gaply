using Gaply.Application.BackgroundJobs.Dtos;
using Gaply.Domain.Enums.Jobs;

namespace Gaply.Application.BackgroundJobs.Interfaces
{
    public interface IBackgroundJobHandler
    {
        EBackgroundJobType JobType { get; }
        Task<BackgroundJobExecutionResultDto> ExecuteAsync(string? payloadJson, CancellationToken ct = default);
    }
}
