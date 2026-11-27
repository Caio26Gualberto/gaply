using Hangfire;
using Gaply.Application.Common.Time;
using Gaply.Workers.Triggers.Recurring.Matches;

namespace Gaply.Workers.Wrappers.Recurring.Matches
{
    public class MatchRecurringJobsWrapper
    {
        public void Register()
        {
            RecurringJob.AddOrUpdate<MatchRecurringJobsTrigger>(
                recurringJobId: "matches:purge-expired",
                queue: "matches",
                methodCall: trigger => trigger.PurgeExpiredAsync(),
                cronExpression: Cron.Daily(hour: 4),
                options: new RecurringJobOptions { TimeZone = AppTime.Zone }
            );
        }
    }
}
