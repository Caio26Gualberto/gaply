using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Gaply.Api.RateLimiting;
using Gaply.Application.Matches.Interfaces;

namespace Gaply.Api.Controllers
{
    [Route("api/matches")]
    public class MatchesController : ApiBaseController
    {
        private readonly IMatchAppService _matchAppService;

        public MatchesController(IMatchAppService matchAppService)
        {
            _matchAppService = matchAppService;
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.MatchDetail)]
        [HttpGet("{region}/{matchId}/timeline")]
        public async Task<ActionResult> Timeline(string region, string matchId, CancellationToken ct)
        {
            var result = await _matchAppService.GetTimeline(region, matchId, ct);
            return ToResponse(result);
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.MatchDetail)]
        [HttpGet("{region}/{matchId}/ranks")]
        public async Task<ActionResult> Ranks(string region, string matchId, CancellationToken ct)
        {
            var result = await _matchAppService.GetRanks(region, matchId, ct);
            return ToResponse(result);
        }
    }
}
