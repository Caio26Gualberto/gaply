using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Gaply.Api.RateLimiting;
using Gaply.Application.Players.Interfaces;

namespace Gaply.Api.Controllers
{
    [Route("api/players")]
    public class PlayersController : ApiBaseController
    {
        private readonly IPlayerAppService _playerAppService;

        public PlayersController(IPlayerAppService playerAppService)
        {
            _playerAppService = playerAppService;
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.PlayerLookup)]
        [HttpGet("{region}/{gameName}/{tagLine}")]
        public async Task<ActionResult> GetByRiotId(string region, string gameName, string tagLine, CancellationToken ct)
        {
            var result = await _playerAppService.GetByRiotId(region, gameName, tagLine, ct);
            return ToResponse(result);
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.PlayerRefresh)]
        [HttpPost("{region}/{puuid}/refresh")]
        public async Task<ActionResult> Refresh(string region, string puuid, CancellationToken ct)
        {
            var result = await _playerAppService.Refresh(region, puuid, ct);
            return ToResponse(result);
        }
    }
}
