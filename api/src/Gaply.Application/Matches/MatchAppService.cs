using System.Globalization;
using System.Text.Json;
using Gaply.Application.Abstractions.Logging;
using Gaply.Application.Abstractions.Repository;
using Gaply.Application.Common.Concurrency;
using Gaply.Application.GameData.Dtos;
using Gaply.Application.GameData.Interfaces;
using Gaply.Application.Matches.Dtos;
using Gaply.Application.Matches.Interfaces;
using Gaply.Application.Players.Dtos;
using Gaply.Application.Players.Interfaces;
using Gaply.Application.Response;
using Gaply.Application.Riot;
using Gaply.Application.Riot.Dtos;
using Gaply.Application.Riot.Interfaces;
using Gaply.Domain.Entities;

namespace Gaply.Application.Matches
{
    public class MatchAppService : IMatchAppService
    {
        public const int PageSize = 10;
        public const int RecentCount = 20;
        public const int TopChampions = 5;
        public const int TopTeammates = 5;
        public const int MinGamesTogether = 2;
        public static readonly TimeSpan Retention = TimeSpan.FromDays(90);

        private const int AllQueues = 0;
        private const int FirstSyncCount = 20;
        private const int ExtendCount = 100;
        private const int BlueTeam = 100;
        private const int RedTeam = 200;
        private const int StandardParticipants = 10;

        private static readonly string[] LaneOrder = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
        private static readonly HashSet<int> QueuesWithoutLanes = [450, 900, 1300, 1700, 1710, 1900];
        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        private readonly IMatchRepository _matches;
        private readonly IRepository<PlayerMatchList> _lists;
        private readonly IRepository<PlayerMatchEntry> _entries;
        private readonly IPlayerAppService _players;
        private readonly IGameDataAppService _gameData;
        private readonly IRiotClient _riot;
        private readonly KeyedLocks _locks;
        private readonly IApplicationLogger _logger;

        public MatchAppService(
            IMatchRepository matches,
            IRepository<PlayerMatchList> lists,
            IRepository<PlayerMatchEntry> entries,
            IPlayerAppService players,
            IGameDataAppService gameData,
            IRiotClient riot,
            KeyedLocks locks,
            IApplicationLoggerFactory loggerFactory)
        {
            _matches = matches;
            _lists = lists;
            _entries = entries;
            _players = players;
            _gameData = gameData;
            _riot = riot;
            _locks = locks;
            _logger = loggerFactory.Create(LogContext.Matches);
        }

        public async Task<Result<MatchPageDto>> GetPlayerMatches(string region, string puuid, MatchQueryDto query, CancellationToken ct = default)
        {
            _logger.SetOperation("GetPlayerMatches");

            if (query.Queue is <= 0)
                return Result<MatchPageDto>.Fail(new Error("MATCH_QUEUE_INVALID", "Unknown queue", ErrorType.Validation));

            var resolved = await ResolvePlayerAsync(region, puuid);
            if (resolved.Error is not null)
                return Result<MatchPageDto>.Fail(resolved.Error);

            var (riotRegion, player) = (resolved.Region!, resolved.Player!);
            var queueKey = query.Queue ?? AllQueues;
            var start = Math.Max(0, query.Start);

            var listError = await EnsureListAsync(player, riotRegion, queueKey, start + PageSize + 1, ct);
            if (listError is not null)
                return Result<MatchPageDto>.Fail(listError);

            var page = await _entries.ListAsync(new QueryOptions<PlayerMatchEntry>
            {
                Predicate = e => e.PlayerId == player.Id && e.QueueId == queueKey,
                OrderBy = q => q.OrderByDescending(e => e.Sequence).ThenByDescending(e => e.Id),
                Skip = start,
                Take = PageSize + 1,
                AsNoTracking = true,
            });

            var loaded = await LoadMatchesAsync(page.Take(PageSize).Select(e => e.MatchId).ToList(), riotRegion, ct);
            if (loaded.Error is not null)
                return Result<MatchPageDto>.Fail(loaded.Error);

            var matches = await WithCachedRanksAsync(riotRegion.Code, loaded.Matches);
            return Result<MatchPageDto>.Ok(
                new MatchPageDto(matches, page.Count > PageSize),
                "MATCHES_FOUND",
                "Matches found");
        }

        public async Task<Result<RecentDto>> GetRecent(string region, string puuid, CancellationToken ct = default)
        {
            _logger.SetOperation("GetRecentMatches");

            var resolved = await ResolvePlayerAsync(region, puuid);
            if (resolved.Error is not null)
                return Result<RecentDto>.Fail(resolved.Error);

            var (riotRegion, player) = (resolved.Region!, resolved.Player!);

            var listError = await EnsureListAsync(player, riotRegion, AllQueues, RecentCount, ct);
            if (listError is not null)
                return Result<RecentDto>.Fail(listError);

            var recent = await _entries.ListAsync(new QueryOptions<PlayerMatchEntry>
            {
                Predicate = e => e.PlayerId == player.Id && e.QueueId == AllQueues,
                OrderBy = q => q.OrderByDescending(e => e.Sequence).ThenByDescending(e => e.Id),
                Take = RecentCount,
                AsNoTracking = true,
            });

            var loaded = await LoadMatchesAsync(recent.Select(e => e.MatchId).ToList(), riotRegion, ct);
            if (loaded.Error is not null)
                return Result<RecentDto>.Fail(loaded.Error);

            var summarized = Summarize(player.Puuid, loaded.Matches);
            var mateRanks = await _players.CachedRanks(riotRegion.Code, summarized.Teammates.Select(t => t.Puuid).ToList());
            summarized = summarized with
            {
                Teammates = summarized.Teammates
                    .Select(t => mateRanks.TryGetValue(t.Puuid, out var r) ? t with { Rank = r.Rank, FlexRank = r.FlexRank } : t)
                    .ToList(),
            };

            return Result<RecentDto>.Ok(summarized, "RECENT_MATCHES_FOUND", "Recent matches summarized");
        }

        public async Task<Result<TimelineDto>> GetTimeline(string region, string matchId, CancellationToken ct = default)
        {
            _logger.SetOperation("GetMatchTimeline");
            _logger.Set("MatchId", matchId);

            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return Result<TimelineDto>.Fail(RegionInvalid());

            var match = await FindMatchAsync(matchId);
            if (match is null)
                return Result<TimelineDto>.Fail(MatchNotFound());

            if (match.TimelineJson is not null)
                return TimelineFound(match.TimelineJson);

            using var _ = await _locks.AcquireAsync($"timeline:{matchId}", ct);

            var latest = await FindMatchAsync(matchId);
            if (latest?.TimelineJson is not null)
                return TimelineFound(latest.TimelineJson);

            var timeline = await _riot.GetAsync<RiotTimelineDto>(
                RouteFor(matchId, riotRegion), RiotEndpoints.MatchTimeline(matchId), ct);
            if (timeline.Status == ERiotCallStatus.NotFound)
                return Result<TimelineDto>.Fail(new Error("MATCH_TIMELINE_NOT_FOUND", "Riot has no timeline for this match", ErrorType.NotFound));
            if (!timeline.IsOk)
                return Result<TimelineDto>.Fail(RiotErrors.From(timeline.Status, timeline.RetryAfter));

            var payload = Payload(match);
            var projected = ProjectTimeline(timeline.Data!, payload);
            var json = JsonSerializer.Serialize(projected, JsonOptions);
            await _matches.TrySetTimelineAsync(matchId, json, ct);

            return Result<TimelineDto>.Ok(projected, "MATCH_TIMELINE_FOUND", "Match timeline found");
        }

        public async Task<Result<MatchRanksDto>> GetRanks(string region, string matchId, CancellationToken ct = default)
        {
            _logger.SetOperation("GetMatchRanks");
            _logger.Set("MatchId", matchId);

            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return Result<MatchRanksDto>.Fail(RegionInvalid());

            var match = await FindMatchAsync(matchId);
            if (match is null)
                return Result<MatchRanksDto>.Fail(MatchNotFound());

            var ranks = await _players.FetchRanks(riotRegion.Code, Payload(match).Participants, match.GameEndAt, ct);
            return Result<MatchRanksDto>.Ok(ranks, "MATCH_RANKS_FOUND", "Match ranks found");
        }

        public async Task<Result<MatchRanksDto>> GetTeammateRanks(string region, string puuid, CancellationToken ct = default)
        {
            var recent = await GetRecent(region, puuid, ct);
            if (!recent.IsSuccess)
                return Result<MatchRanksDto>.Fail(recent.Error!);

            _logger.SetOperation("GetTeammateRanks");

            var seeds = recent.Data!.Teammates
                .Select(t => new MatchParticipantDto(
                    t.Puuid, t.GameName, t.TagLine, 0, string.Empty, string.Empty, string.Empty,
                    0, 0, 0, 0, 0, 0, 0, 0, [], [], string.Empty, string.Empty, 0, t.ProfileIconId, t.SummonerLevel, null))
                .ToList();

            var ranks = await _players.FetchRanks(RiotRegions.FindByCode(region)!.Code, seeds, DateTime.UtcNow, ct);
            return Result<MatchRanksDto>.Ok(ranks, "TEAMMATE_RANKS_FOUND", "Teammate ranks found");
        }

        public async Task<int> PurgeExpired(CancellationToken ct = default)
        {
            _logger.SetOperation("PurgeExpiredMatches");

            var cutoff = DateTime.UtcNow - Retention;
            var deleted = await _matches.DeleteEndedBeforeAsync(cutoff, ct);

            _logger.Info(
                eventName: "MATCHES_PURGED",
                message: "Matches older than the retention window deleted",
                extra: new { Deleted = deleted, CutoffUtc = cutoff });

            return deleted;
        }

        private async Task<(RiotRegion? Region, PlayerRefDto? Player, Error? Error)> ResolvePlayerAsync(string region, string puuid)
        {
            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return (null, null, RegionInvalid());

            _logger.Set("Region", riotRegion.Code);
            _logger.Set("Puuid", puuid);

            var player = await _players.FindRef(riotRegion.Code, puuid);
            return player is null
                ? (null, null, new Error("PLAYER_NOT_FOUND", "No player with this Riot ID", ErrorType.NotFound))
                : (riotRegion, player, null);
        }

        private async Task<Error?> EnsureListAsync(PlayerRefDto player, RiotRegion region, int queueKey, int needed, CancellationToken ct)
        {
            using var _ = await _locks.AcquireAsync($"match-list:{player.Id}:{queueKey}", ct);

            var list = await _lists.FirstOrDefaultAsync(new QueryOptions<PlayerMatchList>
            {
                Predicate = l => l.PlayerId == player.Id && l.QueueId == queueKey,
            });
            var queue = queueKey == AllQueues ? (int?)null : queueKey;

            if (list is null || list.SyncedAt < player.RefreshedAt)
            {
                var count = Math.Clamp(needed, FirstSyncCount, ExtendCount);
                var ids = await _riot.GetAsync<List<string>>(
                    region.RegionalRoute, RiotEndpoints.MatchIdsByPuuid(player.Puuid, 0, count, queue), ct);
                if (!ids.IsOk)
                    return list is null ? RiotErrors.From(ids.Status, ids.RetryAfter) : null;

                var known = await EntryIdsAsync(player.Id, queueKey);
                var gap = known.Count > 0 && ids.Data!.Count == count && !ids.Data.Any(known.Contains);
                if (gap)
                {
                    await DeleteEntriesAsync(player.Id, queueKey);
                    known.Clear();
                }

                await AddEntriesAsync(player.Id, queueKey, ids.Data!, known);

                if (list is null)
                {
                    list = new PlayerMatchList
                    {
                        PlayerId = player.Id,
                        QueueId = queueKey,
                        SyncedAt = DateTime.UtcNow,
                        Exhausted = ids.Data!.Count < count,
                    };
                    await _lists.AddAsync(list);
                }
                else
                {
                    list.SyncedAt = DateTime.UtcNow;
                    if (gap)
                        list.Exhausted = ids.Data!.Count < count;
                    await _lists.UpdateAsync(list);
                }
            }

            var total = await _entries.CountAsync(new QueryOptions<PlayerMatchEntry>
            {
                Predicate = e => e.PlayerId == player.Id && e.QueueId == queueKey,
            });
            if (total >= needed || list.Exhausted)
                return null;

            var more = await _riot.GetAsync<List<string>>(
                region.RegionalRoute, RiotEndpoints.MatchIdsByPuuid(player.Puuid, total, ExtendCount, queue), ct);
            if (!more.IsOk)
                return RiotErrors.From(more.Status, more.RetryAfter);

            var added = await AddEntriesAsync(player.Id, queueKey, more.Data!, await EntryIdsAsync(player.Id, queueKey));
            if (more.Data!.Count < ExtendCount || added == 0)
            {
                list.Exhausted = true;
                await _lists.UpdateAsync(list);
            }

            return null;
        }

        private async Task<HashSet<string>> EntryIdsAsync(int playerId, int queueKey)
        {
            var entries = await _entries.ListAsync(new QueryOptions<PlayerMatchEntry>
            {
                Predicate = e => e.PlayerId == playerId && e.QueueId == queueKey,
                AsNoTracking = true,
            });
            return entries.Select(e => e.MatchId).ToHashSet(StringComparer.Ordinal);
        }

        private async Task DeleteEntriesAsync(int playerId, int queueKey)
        {
            var entries = await _entries.ListAsync(new QueryOptions<PlayerMatchEntry>
            {
                Predicate = e => e.PlayerId == playerId && e.QueueId == queueKey,
            });
            foreach (var entry in entries)
                await _entries.DeleteAsync(entry);
        }

        private async Task<int> AddEntriesAsync(int playerId, int queueKey, IEnumerable<string> ids, HashSet<string> known)
        {
            var fresh = ids
                .Where(id => known.Add(id))
                .Select(id => new PlayerMatchEntry
                {
                    PlayerId = playerId,
                    QueueId = queueKey,
                    MatchId = id,
                    Sequence = Sequence(id),
                })
                .ToList();

            if (fresh.Count > 0)
                await _entries.AddRangeAsync(fresh);

            return fresh.Count;
        }

        private async Task<(List<MatchDto> Matches, Error? Error)> LoadMatchesAsync(IReadOnlyList<string> ids, RiotRegion region, CancellationToken ct)
        {
            if (ids.Count == 0)
                return ([], null);

            var stored = await StoredAsync(ids);
            var missing = ids.Where(id => !stored.ContainsKey(id)).ToList();
            var fetchedMatches = new List<MatchDto>();
            Error? failure = null;
            GameDataDto? gameData = null;

            foreach (var id in missing)
            {
                using var _ = await _locks.AcquireAsync($"match:{id}", ct);

                var existing = await FindMatchAsync(id);
                if (existing is not null)
                {
                    stored[id] = Payload(existing);
                    continue;
                }

                var fetched = await _riot.GetAsync<RiotMatchDto>(RouteFor(id, region), RiotEndpoints.Match(id), ct);
                if (fetched.Status == ERiotCallStatus.NotFound)
                    continue;
                if (!fetched.IsOk)
                {
                    failure = RiotErrors.From(fetched.Status, fetched.RetryAfter);
                    break;
                }

                gameData ??= await _gameData.GetAsync(ct);
                var projected = Project(fetched.Data!, gameData);
                await _matches.AddAsync(new Match
                {
                    MatchId = projected.MatchId,
                    QueueId = projected.QueueId,
                    GameEndAt = projected.GameEndTimestamp,
                    PayloadJson = JsonSerializer.Serialize(projected, JsonOptions),
                });
                stored[id] = projected;
                fetchedMatches.Add(projected);
            }

            foreach (var match in fetchedMatches)
            {
                await _players.RecordSeen(
                    region.Code,
                    match.Participants
                        .Select(p => new PlayerSeenDto(p.Puuid, p.GameName, p.TagLine, p.ProfileIconId, p.SummonerLevel))
                        .ToList(),
                    match.GameEndTimestamp);
            }

            if (failure is not null)
                return ([], failure);

            return (ids.Where(stored.ContainsKey).Select(id => stored[id]).ToList(), null);
        }

        private async Task<Dictionary<string, MatchDto>> StoredAsync(IReadOnlyCollection<string> ids)
        {
            var rows = await _matches.ListAsync(new QueryOptions<Match>
            {
                Predicate = m => ids.Contains(m.MatchId),
                AsNoTracking = true,
            });
            return rows.ToDictionary(m => m.MatchId, Payload, StringComparer.Ordinal);
        }

        private async Task<Match?> FindMatchAsync(string matchId) =>
            await _matches.FirstOrDefaultAsync(new QueryOptions<Match>
            {
                Predicate = m => m.MatchId == matchId,
                AsNoTracking = true,
            });

        private async Task<List<MatchDto>> WithCachedRanksAsync(string region, List<MatchDto> matches)
        {
            var puuids = matches.SelectMany(m => m.Participants).Select(p => p.Puuid).Distinct().ToList();
            var ranks = await _players.CachedRanks(region, puuids);
            return matches
                .Select(m => m with
                {
                    Participants = m.Participants
                        .Select(p => p with { Rank = ranks.GetValueOrDefault(p.Puuid)?.Rank })
                        .ToList(),
                })
                .ToList();
        }

        private static RecentDto Summarize(string puuid, List<MatchDto> matches)
        {
            var games = matches
                .Select(m => (Match: m, Self: m.Participants.FirstOrDefault(p => p.Puuid == puuid)))
                .Where(g => g.Self is not null)
                .Select(g => (g.Match, Self: g.Self!, Win: g.Match.Teams.FirstOrDefault(t => t.TeamId == g.Self!.TeamId)?.Win ?? false))
                .ToList();

            var positions = games
                .Where(g => g.Match.Participants.Count == StandardParticipants && !QueuesWithoutLanes.Contains(g.Match.QueueId))
                .GroupBy(g => g.Self.Position)
                .Select(group => new PositionGamesDto(group.Key, group.Count()))
                .OrderByDescending(p => p.Games)
                .ToList();

            var summary = new RecentSummaryDto(
                games
                    .Select(g => new RecentResultDto(
                        g.Win,
                        g.Self.ChampionKey,
                        g.Self.ChampionName,
                        g.Self.Kills,
                        g.Self.Deaths,
                        g.Self.Assists))
                    .ToList(),
                games.Sum(g => g.Self.Kills),
                games.Sum(g => g.Self.Deaths),
                games.Sum(g => g.Self.Assists),
                positions);

            var champions = games
                .GroupBy(g => g.Self.ChampionKey)
                .Select(group => new ChampionStatsDto(
                    group.Key,
                    group.First().Self.ChampionName,
                    group.Count(),
                    group.Count(g => g.Win),
                    group.Sum(g => g.Self.Kills),
                    group.Sum(g => g.Self.Deaths),
                    group.Sum(g => g.Self.Assists)))
                .OrderByDescending(c => c.Games)
                .ThenByDescending(c => c.Wins)
                .Take(TopChampions)
                .ToList();

            var teammates = games
                .Where(g => g.Match.Participants.Count == StandardParticipants)
                .OrderByDescending(g => g.Match.GameEndTimestamp)
                .SelectMany(g => g.Match.Participants
                    .Where(p => p.TeamId == g.Self.TeamId && p.Puuid != puuid && !string.IsNullOrEmpty(p.Puuid))
                    .Select(p => (Mate: p, g.Self, g.Win)))
                .GroupBy(x => x.Mate.Puuid)
                .Where(group => group.Count() >= MinGamesTogether)
                .Select(group =>
                {
                    var latest = group.First().Mate;
                    return new TeammateStatsDto(
                        group.Key,
                        latest.GameName,
                        latest.TagLine,
                        latest.ProfileIconId,
                        latest.SummonerLevel,
                        group.Count(),
                        group.Count(x => x.Win),
                        group
                            .Select(x => new TeammateGameDto(
                                x.Win,
                                x.Self.ChampionKey,
                                x.Self.ChampionName,
                                x.Mate.ChampionKey,
                                x.Mate.ChampionName,
                                x.Mate.Kills,
                                x.Mate.Deaths,
                                x.Mate.Assists))
                            .ToList(),
                        null,
                        null);
                })
                .OrderByDescending(t => t.Games)
                .ThenByDescending(t => t.Wins)
                .Take(TopTeammates)
                .ToList();

            return new RecentDto(summary, champions, teammates);
        }

        private static MatchDto Project(RiotMatchDto match, GameDataDto gameData)
        {
            var info = match.Info;
            var laneIndex = new Dictionary<int, int>();

            var participants = info.Participants.Select(p =>
            {
                var index = laneIndex.GetValueOrDefault(p.TeamId);
                laneIndex[p.TeamId] = index + 1;
                var position = LaneOrder.Contains(p.TeamPosition) && !QueuesWithoutLanes.Contains(info.QueueId)
                    ? p.TeamPosition!
                    : LaneOrder[index % LaneOrder.Length];

                var champion = gameData.Champions.GetValueOrDefault(p.ChampionId);
                var primary = p.Perks?.Styles.FirstOrDefault(s => s.Description == "primaryStyle");
                var secondary = p.Perks?.Styles.FirstOrDefault(s => s.Description == "subStyle");
                var keystone = primary?.Selections.FirstOrDefault()?.Perk;

                return new MatchParticipantDto(
                    p.Puuid,
                    p.RiotIdGameName ?? string.Empty,
                    p.RiotIdTagline ?? string.Empty,
                    p.TeamId,
                    position,
                    champion?.Key ?? p.ChampionName,
                    champion?.Name ?? p.ChampionName,
                    p.ChampLevel,
                    p.Kills,
                    p.Deaths,
                    p.Assists,
                    p.TotalDamageDealtToChampions,
                    p.GoldEarned,
                    p.TotalMinionsKilled + p.NeutralMinionsKilled,
                    p.VisionScore,
                    [p.Item0, p.Item1, p.Item2, p.Item3, p.Item4, p.Item5, p.Item6],
                    [
                        gameData.SummonerSpellKeys.GetValueOrDefault(p.Summoner1Id) ?? string.Empty,
                        gameData.SummonerSpellKeys.GetValueOrDefault(p.Summoner2Id) ?? string.Empty,
                    ],
                    keystone is { } perk ? gameData.RuneIcons.GetValueOrDefault(perk) ?? string.Empty : string.Empty,
                    secondary is null ? string.Empty : gameData.RuneIcons.GetValueOrDefault(secondary.Style) ?? string.Empty,
                    p.LargestMultiKill,
                    p.ProfileIcon,
                    (int)Math.Min(int.MaxValue, p.SummonerLevel),
                    null);
            }).ToList();

            var teams = info.Teams.Select(t => new MatchTeamDto(
                t.TeamId,
                t.Win,
                t.Objectives?.Champion?.Kills ?? participants.Where(p => p.TeamId == t.TeamId).Sum(p => p.Kills),
                t.Objectives?.Tower?.Kills ?? 0,
                t.Objectives?.Dragon?.Kills ?? 0,
                t.Objectives?.RiftHerald?.Kills ?? 0,
                t.Objectives?.Baron?.Kills ?? 0)).ToList();

            return new MatchDto(
                match.Metadata.MatchId,
                info.QueueId,
                DateTimeOffset.FromUnixTimeMilliseconds(info.GameEndTimestamp).UtcDateTime,
                (int)info.GameDuration,
                teams,
                participants);
        }

        private static TimelineDto ProjectTimeline(RiotTimelineDto timeline, MatchDto match)
        {
            int TeamOf(int? participantId) =>
                participantId is { } id && id >= 1 && id <= match.Participants.Count
                    ? match.Participants[id - 1].TeamId
                    : participantId <= 5 ? BlueTeam : RedTeam;

            static int Opposite(int teamId) => teamId == BlueTeam ? RedTeam : BlueTeam;

            var gold = timeline.Info.Frames
                .Select(frame => frame.ParticipantFrames.Sum(entry =>
                    int.TryParse(entry.Key, NumberStyles.None, CultureInfo.InvariantCulture, out var id) && TeamOf(id) == BlueTeam
                        ? entry.Value.TotalGold
                        : -entry.Value.TotalGold))
                .ToList();

            var events = new List<TimelineEventDto>();
            foreach (var e in timeline.Info.Frames.SelectMany(f => f.Events))
            {
                var at = (int)(e.Timestamp / 1000);
                switch (e.Type)
                {
                    case "CHAMPION_SPECIAL_KILL" when e.KillType == "KILL_FIRST_BLOOD":
                        events.Add(new TimelineEventDto(at, "FIRST_BLOOD", TeamOf(e.KillerId)));
                        break;
                    case "ELITE_MONSTER_KILL" when e.KillerTeamId is { } team:
                        var type = e.MonsterType switch
                        {
                            "DRAGON" => "DRAGON",
                            "RIFTHERALD" => "HERALD",
                            "BARON_NASHOR" => "BARON",
                            _ => null,
                        };
                        if (type is not null)
                            events.Add(new TimelineEventDto(at, type, team));
                        break;
                    case "BUILDING_KILL" when e.BuildingType == "TOWER_BUILDING" && e.TeamId is { } lost:
                        events.Add(new TimelineEventDto(at, "TOWER", Opposite(lost)));
                        break;
                    case "GAME_END" when e.WinningTeam is { } winner:
                        events.Add(new TimelineEventDto(at, "NEXUS", winner));
                        break;
                }
            }

            return new TimelineDto(gold, events.OrderBy(e => e.AtSeconds).ToList());
        }

        private static string RouteFor(string matchId, RiotRegion fallback)
        {
            var separator = matchId.IndexOf('_');
            var platform = separator > 0 ? matchId[..separator] : null;
            return RiotRegions.FindByPlatform(platform)?.RegionalRoute ?? fallback.RegionalRoute;
        }

        private static long Sequence(string matchId)
        {
            var separator = matchId.LastIndexOf('_');
            return separator >= 0
                && long.TryParse(matchId[(separator + 1)..], NumberStyles.None, CultureInfo.InvariantCulture, out var value)
                    ? value
                    : 0;
        }

        private static MatchDto Payload(Match match) =>
            JsonSerializer.Deserialize<MatchDto>(match.PayloadJson, JsonOptions)
                ?? throw new InvalidOperationException($"Partida {match.MatchId} com payload ilegível.");

        private static Result<TimelineDto> TimelineFound(string json) =>
            Result<TimelineDto>.Ok(
                JsonSerializer.Deserialize<TimelineDto>(json, JsonOptions)
                    ?? throw new InvalidOperationException("Timeline guardada ilegível."),
                "MATCH_TIMELINE_FOUND",
                "Match timeline found");

        private static Error RegionInvalid() =>
            new("PLAYER_REGION_INVALID", "Unknown server", ErrorType.Validation);

        private static Error MatchNotFound() =>
            new("MATCH_NOT_FOUND", "Match not found", ErrorType.NotFound);
    }
}
