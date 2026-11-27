using Hangfire;
using Gaply.Application.Common.Time;
using Gaply.Workers.Triggers.Recurring.ServerStatus;

namespace Gaply.Workers.Wrappers.Recurring.ServerStatus
{
    public class ServerStatusRecurringJobsWrapper
    {
        public void Register()
        {
            RecurringJob.AddOrUpdate<ServerStatusRecurringJobsTrigger>(
                recurringJobId: "server-status:poll",
                queue: "server-status",
                methodCall: trigger => trigger.PollAsync(),
                cronExpression: Cron.MinuteInterval(5),
                options: new RecurringJobOptions { TimeZone = AppTime.Zone }
            );

            RecurringJob.AddOrUpdate<ServerStatusRecurringJobsTrigger>(
                recurringJobId: "server-status:purge-expired",
                queue: "server-status",
                methodCall: trigger => trigger.PurgeExpiredAsync(),
                cronExpression: Cron.Daily(hour: 4, minute: 30),
                options: new RecurringJobOptions { TimeZone = AppTime.Zone }
            );
        }
    }
}
