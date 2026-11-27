using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Gaply.Workers.Wrappers.Recurring.GameData;
using Gaply.Workers.Wrappers.Recurring.Items;

namespace Gaply.Infra.IoC
{
    public static class DependencyInjectionJobs
    {
        public static WebApplication RegisterJobs(this WebApplication app)
        {
            using var scope = app.Services.CreateScope();

            scope.ServiceProvider.GetRequiredService<ItemRecurringJobsWrapper>().Register();
            scope.ServiceProvider.GetRequiredService<GameDataRecurringJobsWrapper>().Register();

            return app;
        }
    }
}
