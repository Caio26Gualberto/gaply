using Gaply.Application.BackgroundJobs.Dtos;
using Gaply.Application.Pagination;
using Gaply.Application.Response;
using Gaply.Domain.Enums.Jobs;

namespace Gaply.Application.BackgroundJobs.Interfaces
{
    public interface IBackgroundJobAppService
    {
        Task<Result<TriggeredBackgroundJobDto>> Trigger(EBackgroundJobType jobType);
        Task<Result<TriggeredBackgroundJobDto>> Retry(int id);
        Task<Result<PagedResultDto<BackgroundJobListItemDto>>> GetRuns(BackgroundJobQueryDto query);
        Task<Result<BackgroundJobDetailDto>> GetRun(int id);
        Task<Result<List<RecurringJobDto>>> GetRecurring();
        Task ExecuteAsync(int runId, CancellationToken ct = default);
    }
}
