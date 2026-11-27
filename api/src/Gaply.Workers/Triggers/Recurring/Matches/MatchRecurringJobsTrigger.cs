using Hangfire;
using Gaply.Application.Matches.Interfaces;

namespace Gaply.Workers.Triggers.Recurring.Matches
{
    public class MatchRecurringJobsTrigger
    {
        private readonly IMatchAppService _appService;

        public MatchRecurringJobsTrigger(IMatchAppService appService)
        {
            _appService = appService;
        }

        [Queue("matches")]
        [JobDisplayName("Partidas: apagar as com mais de 90 dias")]
        [AutomaticRetry(Attempts = 2, DelaysInSeconds = new[] { 60, 600 })]
        [DisableConcurrentExecution(timeoutInSeconds: 30)]
        public async Task PurgeExpiredAsync()
        {
            await _appService.PurgeExpired();
        }
    }
}
