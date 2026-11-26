using Gaply.Application.BackgroundJobs.Dtos;

namespace Gaply.Application.BackgroundJobs.Interfaces
{
    public interface IRecurringJobReader
    {
        IReadOnlyList<RecurringJobDto> GetRecurringJobs();
    }
}
