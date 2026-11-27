using Hangfire;
using Gaply.Application.Ranking.Interfaces;

namespace Gaply.Workers.Triggers.Recurring.Ranking
{
    public class RankingRecurringJobsTrigger
    {
        private readonly IRankingAppService _appService;

        public RankingRecurringJobsTrigger(IRankingAppService appService)
        {
            _appService = appService;
        }

        [Queue("ranking")]
        [JobDisplayName("Ranking: buscar os nomes que faltam")]
        [AutomaticRetry(Attempts = 0)]
        [DisableConcurrentExecution(timeoutInSeconds: 15)]
        public async Task ResolveNamesAsync()
        {
            await _appService.ResolveNames();
        }
    }
}
