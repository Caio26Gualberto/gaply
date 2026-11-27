using Gaply.Application.Abstractions.Logging;
using Gaply.Application.Champions.Dtos;
using Gaply.Application.Champions.Interfaces;
using Gaply.Application.Common.Caching;
using Gaply.Application.Common.Concurrency;
using Gaply.Application.GameData.Interfaces;
using Gaply.Application.Response;
using Gaply.Application.Riot;
using Gaply.Application.Riot.Dtos;
using Gaply.Application.Riot.Interfaces;

namespace Gaply.Application.Champions
{
    public class ChampionAppService : IChampionAppService
    {
        public static readonly TimeSpan RotationFreshness = TimeSpan.FromHours(6);

        private readonly IRiotClient _riot;
        private readonly IGameDataAppService _gameData;
        private readonly TtlCache _cache;
        private readonly KeyedLocks _locks;
        private readonly IApplicationLogger _logger;

        public ChampionAppService(
            IRiotClient riot,
            IGameDataAppService gameData,
            TtlCache cache,
            KeyedLocks locks,
            IApplicationLoggerFactory loggerFactory)
        {
            _riot = riot;
            _gameData = gameData;
            _cache = cache;
            _locks = locks;
            _logger = loggerFactory.Create(LogContext.GameData);
        }

        public async Task<Result<ChampionRotationDto>> GetRotation(string region, CancellationToken ct = default)
        {
            _logger.SetOperation("GetChampionRotation");

            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return Result<ChampionRotationDto>.Fail(new Error("PLAYER_REGION_INVALID", "Unknown server", ErrorType.Validation));

            var key = $"rotation:{riotRegion.Code}";
            if (_cache.TryGet<ChampionRotationDto>(key, out var cached) && cached is not null)
                return Found(cached);

            using var _ = await _locks.AcquireAsync(key, ct);
            if (_cache.TryGet(key, out cached) && cached is not null)
                return Found(cached);

            var rotation = await _riot.GetAsync<RiotChampionRotationDto>(riotRegion.Platform, RiotEndpoints.ChampionRotations(), ct);
            if (!rotation.IsOk)
                return Result<ChampionRotationDto>.Fail(RiotErrors.From(rotation.Status, rotation.RetryAfter));

            var gameData = await _gameData.GetAsync(ct);
            var champions = (rotation.Data!.Sr ?? rotation.Data.FreeChampionIds ?? [])
                .Select(id => gameData.Champions.GetValueOrDefault(id))
                .Where(c => c is not null)
                .Select(c => new RotationChampionDto(c!.Key, c.Name))
                .OrderBy(c => c.ChampionName, StringComparer.Ordinal)
                .ToList();

            var dto = new ChampionRotationDto(champions);
            _cache.Set(key, dto, RotationFreshness);
            return Found(dto);
        }

        private static Result<ChampionRotationDto> Found(ChampionRotationDto rotation) =>
            Result<ChampionRotationDto>.Ok(rotation, "CHAMPION_ROTATION_FOUND", "Free champion rotation found");
    }
}
