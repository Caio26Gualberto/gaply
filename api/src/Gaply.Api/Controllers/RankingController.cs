using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Gaply.Api.RateLimiting;
using Gaply.Application.Ranking.Interfaces;

namespace Gaply.Api.Controllers
{
    [Route("api/ranking")]
    public class RankingController : ApiBaseController
    {
        private readonly IRankingAppService _rankingAppService;

        public RankingController(IRankingAppService rankingAppService)
        {
            _rankingAppService = rankingAppService;
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.Ranking)]
        [HttpGet("{region}")]
        public async Task<ActionResult> Ladder(string region, [FromQuery] string? queue, CancellationToken ct)
        {
            var result = await _rankingAppService.GetLadder(region, queue, ct);
            return ToResponse(result);
        }
    }
}
