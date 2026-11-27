using Hangfire;
using Gaply.Application.Common.Time;
using Gaply.Workers.Triggers.Recurring.Ranking;

namespace Gaply.Workers.Wrappers.Recurring.Ranking
{
    public class RankingRecurringJobsWrapper
    {
        public void Register()
        {
            RecurringJob.AddOrUpdate<RankingRecurringJobsTrigger>(
                recurringJobId: "ranking:resolve-names",
                queue: "ranking",
                methodCall: trigger => trigger.ResolveNamesAsync(),
                cronExpression: Cron.MinuteInterval(10),
                options: new RecurringJobOptions { TimeZone = AppTime.Zone }
            );
        }
    }
}
