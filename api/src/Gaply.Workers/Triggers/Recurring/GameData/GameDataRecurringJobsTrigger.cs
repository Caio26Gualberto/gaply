using Hangfire;
using Gaply.Application.GameData.Interfaces;

namespace Gaply.Workers.Triggers.Recurring.GameData
{
    public class GameDataRecurringJobsTrigger
    {
        private readonly IGameDataAppService _appService;

        public GameDataRecurringJobsTrigger(IGameDataAppService appService)
        {
            _appService = appService;
        }

        [Queue("game-data")]
        [JobDisplayName("Dados do jogo: atualizar do Data Dragon")]
        [AutomaticRetry(Attempts = 3, DelaysInSeconds = new[] { 300, 1800, 7200 })]
        [DisableConcurrentExecution(timeoutInSeconds: 15)]
        public async Task RefreshAsync()
        {
            await _appService.RefreshAsync();
        }
    }
}
