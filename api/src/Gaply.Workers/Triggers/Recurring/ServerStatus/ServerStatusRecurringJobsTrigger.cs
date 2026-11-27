using Hangfire;
using Gaply.Application.ServerStatus.Interfaces;

namespace Gaply.Workers.Triggers.Recurring.ServerStatus
{
    public class ServerStatusRecurringJobsTrigger
    {
        private readonly IServerStatusAppService _appService;

        public ServerStatusRecurringJobsTrigger(IServerStatusAppService appService)
        {
            _appService = appService;
        }

        [Queue("server-status")]
        [JobDisplayName("Status: consultar os servidores da Riot")]
        [AutomaticRetry(Attempts = 0)]
        [DisableConcurrentExecution(timeoutInSeconds: 15)]
        public async Task PollAsync()
        {
            await _appService.Poll();
        }

        [Queue("server-status")]
        [JobDisplayName("Status: apagar incidentes encerrados há mais de 90 dias")]
        [AutomaticRetry(Attempts = 2, DelaysInSeconds = new[] { 60, 600 })]
        [DisableConcurrentExecution(timeoutInSeconds: 30)]
        public async Task PurgeExpiredAsync()
        {
            await _appService.PurgeExpired();
        }
    }
}
