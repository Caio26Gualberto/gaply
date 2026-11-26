using Gaply.Application.Pagination;
using Gaply.Domain.Enums.Jobs;

namespace Gaply.Application.BackgroundJobs.Dtos
{
    public class BackgroundJobQueryDto : PagedRequestDto
    {
        public EBackgroundJobType? JobType { get; set; }
        public EBackgroundJobStatus? Status { get; set; }
        public DateTime? From { get; set; }
        public DateTime? To { get; set; }
    }
}
