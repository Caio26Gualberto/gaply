using Gaply.Application.Abstractions.Logging;
using Gaply.Application.Common.Caching;
using Gaply.Application.Common.Concurrency;
using Gaply.Application.Players.Dtos;
using Gaply.Application.Players.Interfaces;
using Gaply.Application.Ranking.Dtos;
using Gaply.Application.Ranking.Interfaces;
using Gaply.Application.Response;
using Gaply.Application.Riot;
using Gaply.Application.Riot.Dtos;
using Gaply.Application.Riot.Interfaces;

namespace Gaply.Application.Ranking
{
    public class RankingAppService : IRankingAppService
    {
        public static readonly TimeSpan LadderFreshness = TimeSpan.FromMinutes(15);
        public const int NamesPerRoutePerRun = 40;
        public static readonly TimeSpan CheckedFreshness = TimeSpan.FromHours(24);

        private const string Challenger = "CHALLENGER";
        private const string Grandmaster = "GRANDMASTER";

        private static readonly IReadOnlyDictionary<string, string> Queues = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["solo"] = "RANKED_SOLO_5x5",
            ["flex"] = "RANKED_FLEX_SR",
        };

        private readonly IRiotClient _riot;
        private readonly IPlayerAppService _players;
        private readonly TtlCache _cache;
        private readonly KeyedLocks _locks;
        private readonly IApplicationLogger _logger;

        public RankingAppService(
            IRiotClient riot,
            IPlayerAppService players,
            TtlCache cache,
            KeyedLocks locks,
            IApplicationLoggerFactory loggerFactory)
        {
            _riot = riot;
            _players = players;
            _cache = cache;
            _locks = locks;
            _logger = loggerFactory.Create(LogContext.Ranking);
        }

        public async Task<Result<RankingDto>> GetLadder(string region, string? queue, CancellationToken ct = default)
        {
            _logger.SetOperation("GetRanking");

            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return Result<RankingDto>.Fail(new Error("PLAYER_REGION_INVALID", "Unknown server", ErrorType.Validation));

            var queueKey = string.IsNullOrWhiteSpace(queue) ? "solo" : queue.Trim().ToLowerInvariant();
            if (!Queues.ContainsKey(queueKey))
                return Result<RankingDto>.Fail(new Error("RANKING_QUEUE_INVALID", "Queue must be solo or flex", ErrorType.Validation));

            _logger.Set("Region", riotRegion.Code);
            _logger.Set("Queue", queueKey);

            var (ladder, error) = await LoadLadderAsync(riotRegion, queueKey, ct);
            if (ladder is null)
                return Result<RankingDto>.Fail(error!);

            var identities = await _players.FindIdentities(riotRegion.Code, ladder.Entries.Select(e => e.Puuid).ToList());
            var entries = ladder.Entries
                .Select((entry, index) =>
                {
                    var identity = identities.GetValueOrDefault(entry.Puuid);
                    return new RankingEntryDto(
                        index + 1,
                        entry.Tier,
                        entry.Puuid,
                        identity?.GameName,
                        identity?.TagLine,
                        identity?.ProfileIconId ?? 0,
                        entry.LeaguePoints,
                        entry.Wins,
                        entry.Losses,
                        entry.HotStreak,
                        entry.Veteran,
                        entry.FreshBlood);
                })
                .ToList();

            var challengers = ladder.Entries.Where(e => e.Tier == Challenger).ToList();
            var grandmasters = ladder.Entries.Where(e => e.Tier == Grandmaster).ToList();

            var dto = new RankingDto(
                riotRegion.Code,
                queueKey,
                ladder.FetchedAt,
                challengers.Count > 0 ? challengers.Min(e => e.LeaguePoints) : null,
                grandmasters.Count > 0 ? grandmasters.Min(e => e.LeaguePoints) : null,
                challengers.Count,
                grandmasters.Count,
                entries);

            return Result<RankingDto>.Ok(dto, "RANKING_FOUND", "Ranking found");
        }

        public async Task<int> ResolveNames(CancellationToken ct = default)
        {
            _logger.SetOperation("ResolveRankingNames");

            var spentByRoute = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            var exhaustedRoutes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var resolved = 0;
            var pending = 0;

            bool HasBudget(string route) =>
                !exhaustedRoutes.Contains(route) && spentByRoute.GetValueOrDefault(route) < NamesPerRoutePerRun;

            void Spend(string route) => spentByRoute[route] = spentByRoute.GetValueOrDefault(route) + 1;

            foreach (var region in RiotRegions.All)
            {
                var puuids = new HashSet<string>(StringComparer.Ordinal);
                foreach (var queueKey in Queues.Keys)
                {
                    var (ladder, error) = await LoadLadderAsync(region, queueKey, ct);
                    if (ladder is null)
                    {
                        if (error?.Code == "RIOT_KEY_REJECTED")
                            return Finish(resolved, pending, keyRejected: true);
                        continue;
                    }

                    foreach (var entry in ladder.Entries)
                        puuids.Add(entry.Puuid);
                }

                if (puuids.Count == 0)
                    continue;

                var known = await _players.FindIdentities(region.Code, puuids);
                var incomplete = puuids
                    .Where(p => !known.TryGetValue(p, out var identity) || identity.ProfileIconId == 0)
                    .Where(p => !_cache.TryGet<bool>(CheckedKey(region.Code, p), out _))
                    .ToList();
                if (incomplete.Count == 0)
                    continue;

                var seen = new List<PlayerSeenDto>();
                foreach (var puuid in incomplete)
                {
                    var accountRoute = region.AccountRoute;
                    var platform = region.Platform;
                    var identity = known.GetValueOrDefault(puuid);
                    var needsName = identity is null;

                    if ((needsName && !HasBudget(accountRoute)) || !HasBudget(platform))
                    {
                        pending++;
                        continue;
                    }

                    var gameName = identity?.GameName;
                    var tagLine = identity?.TagLine;
                    if (needsName)
                    {
                        var account = await _riot.GetAsync<RiotAccountDto>(accountRoute, RiotEndpoints.AccountByPuuid(puuid), ct);
                        Spend(accountRoute);
                        if (account.Status == ERiotCallStatus.KeyRejected)
                        {
                            await RecordAsync(region.Code, seen);
                            return Finish(resolved + seen.Count, pending, keyRejected: true);
                        }

                        if (account.Status == ERiotCallStatus.RateLimited)
                        {
                            exhaustedRoutes.Add(accountRoute);
                            pending++;
                            continue;
                        }

                        if (!account.IsOk || string.IsNullOrWhiteSpace(account.Data!.GameName) || string.IsNullOrWhiteSpace(account.Data.TagLine))
                            continue;

                        gameName = account.Data.GameName;
                        tagLine = account.Data.TagLine;
                    }

                    var summoner = await _riot.GetAsync<RiotSummonerDto>(platform, RiotEndpoints.SummonerByPuuid(puuid), ct);
                    Spend(platform);
                    if (summoner.Status == ERiotCallStatus.KeyRejected)
                    {
                        await RecordAsync(region.Code, seen);
                        return Finish(resolved + seen.Count, pending, keyRejected: true);
                    }

                    if (summoner.Status == ERiotCallStatus.RateLimited)
                        exhaustedRoutes.Add(platform);
                    else
                        _cache.Set(CheckedKey(region.Code, puuid), true, CheckedFreshness);

                    var iconId = summoner.IsOk ? summoner.Data!.ProfileIconId : 0;
                    var level = summoner.IsOk ? (int)Math.Min(summoner.Data!.SummonerLevel, int.MaxValue) : 0;
                    if (needsName || iconId > 0)
                        seen.Add(new PlayerSeenDto(puuid, gameName!, tagLine!, iconId, level));
                }

                await RecordAsync(region.Code, seen);
                resolved += seen.Count;
            }

            return Finish(resolved, pending, keyRejected: false);
        }

        private static string CheckedKey(string region, string puuid) => $"ranking:checked:{region}:{puuid}";

        private async Task RecordAsync(string region, List<PlayerSeenDto> seen)
        {
            if (seen.Count > 0)
                await _players.RecordSeen(region, seen, DateTime.UtcNow);
        }

        private int Finish(int resolved, int pending, bool keyRejected)
        {
            _logger.Info(
                eventName: "RANKING_NAMES_RESOLVED",
                message: "Ranking names resolved for this run",
                extra: new { Resolved = resolved, Pending = pending, KeyRejected = keyRejected });
            return resolved;
        }

        private async Task<(CachedLadder? Ladder, Error? Error)> LoadLadderAsync(RiotRegion region, string queueKey, CancellationToken ct)
        {
            var key = $"ranking:{region.Code}:{queueKey}";
            if (_cache.TryGet<CachedLadder>(key, out var cached) && cached is not null)
                return (cached, null);

            using var _ = await _locks.AcquireAsync(key, ct);
            if (_cache.TryGet(key, out cached) && cached is not null)
                return (cached, null);

            var queue = Queues[queueKey];
            var challenger = await _riot.GetAsync<RiotLeagueListDto>(region.Platform, RiotEndpoints.ChallengerLeague(queue), ct);
            if (!challenger.IsOk)
                return (null, RiotErrors.From(challenger.Status, challenger.RetryAfter));

            var grandmaster = await _riot.GetAsync<RiotLeagueListDto>(region.Platform, RiotEndpoints.GrandmasterLeague(queue), ct);
            if (!grandmaster.IsOk)
                return (null, RiotErrors.From(grandmaster.Status, grandmaster.RetryAfter));

            var entries = Ordered(Challenger, challenger.Data!).Concat(Ordered(Grandmaster, grandmaster.Data!)).ToList();
            var ladder = new CachedLadder(DateTime.UtcNow, entries);
            _cache.Set(key, ladder, LadderFreshness);
            return (ladder, null);
        }

        private static IEnumerable<LadderEntry> Ordered(string tier, RiotLeagueListDto list) =>
            (list.Entries ?? [])
                .Where(e => !string.IsNullOrEmpty(e.Puuid))
                .OrderByDescending(e => e.LeaguePoints)
                .ThenByDescending(e => e.Wins)
                .ThenBy(e => e.Puuid, StringComparer.Ordinal)
                .Select(e => new LadderEntry(tier, e.Puuid!, e.LeaguePoints, e.Wins, e.Losses, e.HotStreak, e.Veteran, e.FreshBlood));

        private sealed record LadderEntry(
            string Tier,
            string Puuid,
            int LeaguePoints,
            int Wins,
            int Losses,
            bool HotStreak,
            bool Veteran,
            bool FreshBlood);

        private sealed record CachedLadder(DateTime FetchedAt, List<LadderEntry> Entries);
    }
}
