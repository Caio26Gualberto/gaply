using Hangfire;
using Gaply.Application.Common.Time;
using Gaply.Workers.Triggers.Recurring.GameData;

namespace Gaply.Workers.Wrappers.Recurring.GameData
{
    public class GameDataRecurringJobsWrapper
    {
        public void Register()
        {
            RecurringJob.AddOrUpdate<GameDataRecurringJobsTrigger>(
                recurringJobId: "game-data:refresh",
                queue: "game-data",
                methodCall: trigger => trigger.RefreshAsync(),
                cronExpression: Cron.Daily(hour: 6),
                options: new RecurringJobOptions { TimeZone = AppTime.Zone }
            );
        }
    }
}
