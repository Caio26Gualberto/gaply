using Hangfire;
using Gaply.Application.Common.Time;
using Gaply.Workers.Triggers.Recurring.Items;

namespace Gaply.Workers.Wrappers.Recurring.Items
{
    public class ItemRecurringJobsWrapper
    {
        public void Register()
        {
            RecurringJob.AddOrUpdate<ItemRecurringJobsTrigger>(
                recurringJobId: "items:archive-expired",
                queue: "items",
                methodCall: trigger => trigger.ArchiveExpiredAsync(),
                cronExpression: Cron.Hourly(),
                options: new RecurringJobOptions { TimeZone = AppTime.Zone }
            );
        }
    }
}
