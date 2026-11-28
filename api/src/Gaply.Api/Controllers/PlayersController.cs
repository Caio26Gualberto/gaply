using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Gaply.Api.RateLimiting;
using Gaply.Application.LiveGames.Interfaces;
using Gaply.Application.Matches.Dtos;
using Gaply.Application.Matches.Interfaces;
using Gaply.Application.Players.Interfaces;

namespace Gaply.Api.Controllers
{
    [Route("api/players")]
    public class PlayersController : ApiBaseController
    {
        private readonly IPlayerAppService _playerAppService;
        private readonly IMatchAppService _matchAppService;
        private readonly ILiveGameAppService _liveGameAppService;

        public PlayersController(
            IPlayerAppService playerAppService,
            IMatchAppService matchAppService,
            ILiveGameAppService liveGameAppService)
        {
            _playerAppService = playerAppService;
            _matchAppService = matchAppService;
            _liveGameAppService = liveGameAppService;
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.PlayerSuggest)]
        [HttpGet("{region}/suggest")]
        public async Task<ActionResult> Suggest(string region, [FromQuery] string? q)
        {
            var result = await _playerAppService.Suggest(region, q ?? string.Empty);
            return ToResponse(result);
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

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.PlayerHistory)]
        [HttpGet("{region}/{puuid}/matches")]
        public async Task<ActionResult> Matches(string region, string puuid, [FromQuery] int? queue, [FromQuery] int start, CancellationToken ct)
        {
            var result = await _matchAppService.GetPlayerMatches(region, puuid, new MatchQueryDto(queue, start), ct);
            return ToResponse(result);
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.PlayerHistory)]
        [HttpGet("{region}/{puuid}/live")]
        public async Task<ActionResult> Live(string region, string puuid, CancellationToken ct)
        {
            var result = await _liveGameAppService.GetStatus(region, puuid, ct);
            return ToResponse(result);
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.MatchDetail)]
        [HttpGet("{region}/{puuid}/live/ranks")]
        public async Task<ActionResult> LiveRanks(string region, string puuid, CancellationToken ct)
        {
            var result = await _liveGameAppService.GetRanks(region, puuid, ct);
            return ToResponse(result);
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.PlayerHistory)]
        [HttpGet("{region}/{puuid}/mastery")]
        public async Task<ActionResult> Mastery(string region, string puuid, CancellationToken ct)
        {
            var result = await _playerAppService.GetMastery(region, puuid, ct);
            return ToResponse(result);
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.PlayerHistory)]
        [HttpGet("{region}/{puuid}/rank-history")]
        public async Task<ActionResult> RankHistory(string region, string puuid)
        {
            var result = await _playerAppService.GetRankHistory(region, puuid);
            return ToResponse(result);
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.PlayerHistory)]
        [HttpGet("{region}/{puuid}/recent")]
        public async Task<ActionResult> Recent(string region, string puuid, CancellationToken ct)
        {
            var result = await _matchAppService.GetRecent(region, puuid, ct);
            return ToResponse(result);
        }

        [AllowAnonymous]
        [EnableRateLimiting(ApiRateLimitPolicies.MatchDetail)]
        [HttpGet("{region}/{puuid}/teammates/ranks")]
        public async Task<ActionResult> TeammateRanks(string region, string puuid, CancellationToken ct)
        {
            var result = await _matchAppService.GetTeammateRanks(region, puuid, ct);
            return ToResponse(result);
        }
    }
}
