using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Gaply.Api.RateLimiting;
using Gaply.Application.ServerStatus.Interfaces;

namespace Gaply.Api.Controllers
{
    [Route("api/status")]
    public class ServerStatusController : ApiBaseController
    {
        private readonly IServerStatusAppService _serverStatusAppService;

        public ServerStatusController(IServerStatusAppService serverStatusAppService)
        {
            _serverStatusAppService = serverStatusAppService;
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.ServerStatus)]
        [HttpGet]
        public async Task<ActionResult> Overview([FromQuery] string? lang, CancellationToken ct)
        {
            var result = await _serverStatusAppService.GetOverview(lang, ct);
            return ToResponse(result);
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.ServerStatus)]
        [HttpGet("{region}/alerts")]
        public async Task<ActionResult> Alerts(string region, [FromQuery] string? lang, CancellationToken ct)
        {
            var result = await _serverStatusAppService.GetAlerts(region, lang, ct);
            return ToResponse(result);
        }
    }
}
