using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Gaply.Api.RateLimiting;
using Gaply.Application.GameData.Interfaces;

namespace Gaply.Api.Controllers
{
    [Route("api/game-data")]
    public class GameDataController : ApiBaseController
    {
        private readonly IGameDataAppService _gameDataAppService;

        public GameDataController(IGameDataAppService gameDataAppService)
        {
            _gameDataAppService = gameDataAppService;
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.GameData)]
        [HttpGet("items/{itemId:int}")]
        public async Task<ActionResult> Item(int itemId, [FromQuery] string? lang, CancellationToken ct)
        {
            var result = await _gameDataAppService.GetItem(itemId, lang, ct);
            return ToResponse(result);
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.GameData)]
        [HttpGet("items/{itemId:int}/page")]
        public async Task<ActionResult> ItemPage(int itemId, [FromQuery] string? lang, CancellationToken ct)
        {
            var result = await _gameDataAppService.GetItemPage(itemId, lang, ct);
            return ToResponse(result);
        }
    }
}
