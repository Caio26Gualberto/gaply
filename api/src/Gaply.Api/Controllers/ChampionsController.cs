using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Gaply.Api.RateLimiting;
using Gaply.Application.Champions.Interfaces;

namespace Gaply.Api.Controllers
{
    [Route("api/champions")]
    public class ChampionsController : ApiBaseController
    {
        private readonly IChampionAppService _championAppService;

        public ChampionsController(IChampionAppService championAppService)
        {
            _championAppService = championAppService;
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.ChampionRotation)]
        [HttpGet("{region}/rotation")]
        public async Task<ActionResult> Rotation(string region, CancellationToken ct)
        {
            var result = await _championAppService.GetRotation(region, ct);
            return ToResponse(result);
        }
    }
}
