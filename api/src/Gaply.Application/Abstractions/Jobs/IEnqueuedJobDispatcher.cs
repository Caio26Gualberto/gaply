using Gaply.Domain.Enums.Jobs;

namespace Gaply.Application.Abstractions.Jobs
{
    public interface IEnqueuedJobDispatcher
    {
        string EnqueueBackgroundJobRun(int backgroundJobRunId, EBackgroundJobType jobType);
        string EnqueueItemCreated(int itemId);
    }
}
