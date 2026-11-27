using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Gaply.Workers.Wrappers.Recurring.GameData;
using Gaply.Workers.Wrappers.Recurring.Items;
using Gaply.Workers.Wrappers.Recurring.Matches;
using Gaply.Workers.Wrappers.Recurring.Ranking;
using Gaply.Workers.Wrappers.Recurring.ServerStatus;

namespace Gaply.Infra.IoC
{
    public static class DependencyInjectionJobs
    {
        public static WebApplication RegisterJobs(this WebApplication app)
        {
            using var scope = app.Services.CreateScope();

            scope.ServiceProvider.GetRequiredService<ItemRecurringJobsWrapper>().Register();
            scope.ServiceProvider.GetRequiredService<GameDataRecurringJobsWrapper>().Register();
            scope.ServiceProvider.GetRequiredService<MatchRecurringJobsWrapper>().Register();
            scope.ServiceProvider.GetRequiredService<ServerStatusRecurringJobsWrapper>().Register();
            scope.ServiceProvider.GetRequiredService<RankingRecurringJobsWrapper>().Register();

            return app;
        }
    }
}
