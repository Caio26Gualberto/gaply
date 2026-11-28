using System.Text.Json;
using Gaply.Application.Abstractions.Logging;
using Gaply.Application.Abstractions.Repository;
using Gaply.Application.Common.Concurrency;
using Gaply.Application.GameData.Interfaces;
using Gaply.Application.Matches.Dtos;
using Gaply.Application.Players.Dtos;
using Gaply.Application.Players.Interfaces;
using Gaply.Application.Response;
using Gaply.Application.Riot;
using Gaply.Application.Riot.Dtos;
using Gaply.Application.Riot.Interfaces;
using Gaply.Domain.Entities;

namespace Gaply.Application.Players
{
    public class PlayerAppService : IPlayerAppService
    {
        public static readonly TimeSpan RefreshCooldown = TimeSpan.FromMinutes(2);
        public static readonly TimeSpan OtherPlayerRankFreshness = TimeSpan.FromHours(6);
        public static readonly TimeSpan RankHistoryWindow = TimeSpan.FromDays(365);
        public const int TopMasteries = 10;
        public const int SuggestionLimit = 8;
        public const int SuggestionMinLength = 2;

        private const int GameNameMinLength = 3;
        private const int GameNameMaxLength = 16;
        private const int TagLineMinLength = 2;
        private const int TagLineMaxLength = 5;
        private const string SoloQueue = "RANKED_SOLO_5x5";
        private const string FlexQueue = "RANKED_FLEX_SR";

        private static readonly HashSet<string> ApexTiers = ["MASTER", "GRANDMASTER", "CHALLENGER"];
        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        private readonly IPlayerRepository _repository;
        private readonly IRepository<PlayerRankSnapshot> _snapshots;
        private readonly IRiotClient _riot;
        private readonly KeyedLocks _locks;
        private readonly IGameDataAppService _gameData;
        private readonly IApplicationLogger _logger;

        public PlayerAppService(
            IPlayerRepository repository,
            IRepository<PlayerRankSnapshot> snapshots,
            IRiotClient riot,
            KeyedLocks locks,
            IGameDataAppService gameData,
            IApplicationLoggerFactory loggerFactory)
        {
            _repository = repository;
            _snapshots = snapshots;
            _riot = riot;
            _locks = locks;
            _gameData = gameData;
            _logger = loggerFactory.Create(LogContext.Players);
        }

        public async Task<Result<PlayerProfileDto>> GetByRiotId(string region, string gameName, string tagLine, CancellationToken ct = default)
        {
            _logger.SetOperation("GetPlayerByRiotId");

            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return Result<PlayerProfileDto>.Fail(RegionInvalid());

            gameName = gameName.Trim();
            tagLine = tagLine.Trim().TrimStart('#');
            if (gameName.Length is < GameNameMinLength or > GameNameMaxLength
                || tagLine.Length is < TagLineMinLength or > TagLineMaxLength)
                return Result<PlayerProfileDto>.Fail(new Error(
                    "PLAYER_RIOT_ID_INVALID",
                    $"Riot ID must be name#tag, with a {GameNameMinLength}-{GameNameMaxLength} character name and a {TagLineMinLength}-{TagLineMaxLength} character tag",
                    ErrorType.Validation));

            _logger.Set("Region", riotRegion.Code);

            var nameKey = Key(gameName);
            var tagKey = Key(tagLine);
            var cached = await _repository.FirstOrDefaultAsync(new QueryOptions<Player>
            {
                Predicate = p => p.Region == riotRegion.Code && p.GameNameKey == nameKey && p.TagLineKey == tagKey,
                OrderBy = q => q.OrderByDescending(p => p.RefreshedAt).ThenByDescending(p => p.Id),
                AsNoTracking = true,
            });
            if (cached is not null && IsComplete(cached))
                return Found(cached);

            var account = await _riot.GetAsync<RiotAccountDto>(
                riotRegion.AccountRoute, RiotEndpoints.AccountByRiotId(gameName, tagLine), ct);
            if (account.Status == ERiotCallStatus.NotFound)
                return Result<PlayerProfileDto>.Fail(PlayerNotFound());
            if (!account.IsOk)
                return Result<PlayerProfileDto>.Fail(RiotErrors.From(account.Status, account.RetryAfter));

            var puuid = account.Data!.Puuid;
            _logger.Set("Puuid", puuid);

            var known = await FindAsync(riotRegion.Code, puuid);
            if (known is not null)
            {
                ApplyAccount(known, account.Data, gameName, tagLine);
                var completed = !IsComplete(known);
                if (completed)
                {
                    var completion = await FetchProfileAsync(riotRegion, known, ct);
                    if (completion is not null)
                        return Result<PlayerProfileDto>.Fail(completion);

                    var completedAt = UtcNow();
                    known.RefreshedAt = completedAt;
                    known.RefreshRequestedAt = completedAt;
                    known.RanksRefreshedAt = completedAt;
                }

                await _repository.UpdateAsync(known);
                if (completed)
                    await SnapshotRanksAsync(known, known.RanksRefreshedAt);
                return Found(known);
            }

            var now = UtcNow();
            var player = new Player
            {
                Puuid = puuid,
                Region = riotRegion.Code,
                RefreshedAt = now,
                RefreshRequestedAt = now,
                RanksRefreshedAt = now,
            };
            ApplyAccount(player, account.Data, gameName, tagLine);

            var fetch = await FetchProfileAsync(riotRegion, player, ct);
            if (fetch is not null)
                return Result<PlayerProfileDto>.Fail(fetch);

            await _repository.AddAsync(player);
            await SnapshotRanksAsync(player, now);

            _logger.Info(
                eventName: "PLAYER_CREATED",
                message: "Player fetched from Riot for the first time",
                extra: new { player.Region, player.Puuid });

            return Found(player);
        }

        public async Task<Result<PlayerProfileDto>> Refresh(string region, string puuid, CancellationToken ct = default)
        {
            _logger.SetOperation("RefreshPlayer");

            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return Result<PlayerProfileDto>.Fail(RegionInvalid());

            _logger.Set("Region", riotRegion.Code);
            _logger.Set("Puuid", puuid);

            var player = await FindAsync(riotRegion.Code, puuid);
            if (player is null)
                return Result<PlayerProfileDto>.Fail(PlayerNotFound());

            var now = UtcNow();
            var previousRequest = player.RefreshRequestedAt;
            if (!await _repository.TryClaimRefreshAsync(player.Id, now, now - RefreshCooldown, ct))
            {
                var latest = await FindAsync(riotRegion.Code, puuid, asNoTracking: true);
                var wait = (latest ?? player).RefreshRequestedAt + RefreshCooldown - now;
                return Result<PlayerProfileDto>.Fail(new Error(
                    "PLAYER_REFRESH_COOLDOWN",
                    "This player was updated moments ago. Try again shortly.",
                    ErrorType.TooManyRequests,
                    RiotErrors.RetryAfterSeconds(wait)));
            }

            player.RefreshRequestedAt = now;

            var account = await _riot.GetAsync<RiotAccountDto>(
                riotRegion.AccountRoute, RiotEndpoints.AccountByPuuid(puuid), ct);
            var error = account.IsOk
                ? await FetchProfileAsync(riotRegion, player, ct)
                : RiotErrors.From(account.Status, account.RetryAfter);

            if (error is not null)
            {
                await _repository.ReleaseRefreshClaimAsync(player.Id, now, previousRequest, ct);
                return Result<PlayerProfileDto>.Fail(error);
            }

            ApplyAccount(player, account.Data!, player.GameName, player.TagLine);
            player.RefreshedAt = now;
            player.RanksRefreshedAt = now;
            await _repository.UpdateAsync(player);
            await SnapshotRanksAsync(player, now);

            return Result<PlayerProfileDto>.Ok(Map(player), "PLAYER_REFRESHED", "Player updated from Riot");
        }

        public async Task<Result<IReadOnlyList<ChampionMasteryDto>>> GetMastery(string region, string puuid, CancellationToken ct = default)
        {
            _logger.SetOperation("GetPlayerMastery");

            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return Result<IReadOnlyList<ChampionMasteryDto>>.Fail(RegionInvalid());

            _logger.Set("Region", riotRegion.Code);
            _logger.Set("Puuid", puuid);

            using var _ = await _locks.AcquireAsync($"player:{riotRegion.Code}:{puuid}", ct);

            var player = await FindAsync(riotRegion.Code, puuid);
            if (player is null)
                return Result<IReadOnlyList<ChampionMasteryDto>>.Fail(PlayerNotFound());

            if (player.MasteryJson is not null && player.MasteryRefreshedAt >= player.RefreshedAt)
                return MasteryFound(JsonSerializer.Deserialize<List<ChampionMasteryDto>>(player.MasteryJson, JsonOptions) ?? []);

            var masteries = await _riot.GetAsync<List<RiotChampionMasteryDto>>(
                riotRegion.Platform, RiotEndpoints.TopMasteriesByPuuid(puuid, TopMasteries), ct);
            if (!masteries.IsOk)
                return Result<IReadOnlyList<ChampionMasteryDto>>.Fail(RiotErrors.From(masteries.Status, masteries.RetryAfter));

            var gameData = await _gameData.GetAsync(ct);
            var projected = masteries.Data!
                .Select(m =>
                {
                    var champion = gameData.Champions.GetValueOrDefault(m.ChampionId);
                    return new ChampionMasteryDto(
                        champion?.Key ?? m.ChampionId.ToString(System.Globalization.CultureInfo.InvariantCulture),
                        champion?.Name ?? string.Empty,
                        m.ChampionLevel,
                        m.ChampionPoints);
                })
                .ToList();

            player.MasteryJson = JsonSerializer.Serialize(projected, JsonOptions);
            player.MasteryRefreshedAt = UtcNow();
            await _repository.UpdateAsync(player);

            return MasteryFound(projected);
        }

        public async Task<Result<IReadOnlyList<RankSnapshotDto>>> GetRankHistory(string region, string puuid)
        {
            _logger.SetOperation("GetPlayerRankHistory");

            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return Result<IReadOnlyList<RankSnapshotDto>>.Fail(RegionInvalid());

            _logger.Set("Region", riotRegion.Code);
            _logger.Set("Puuid", puuid);

            var player = await FindAsync(riotRegion.Code, puuid, asNoTracking: true);
            if (player is null)
                return Result<IReadOnlyList<RankSnapshotDto>>.Fail(PlayerNotFound());

            var since = UtcNow() - RankHistoryWindow;
            var snapshots = await _snapshots.ListAsync(new QueryOptions<PlayerRankSnapshot>
            {
                Predicate = s => s.PlayerId == player.Id && s.CapturedAt >= since,
                OrderBy = q => q.OrderBy(s => s.CapturedAt).ThenBy(s => s.Id),
                AsNoTracking = true,
            });

            var history = snapshots
                .Select(s => new RankSnapshotDto(s.Queue, s.Tier, s.Division, s.LeaguePoints, s.Wins, s.Losses, s.CapturedAt))
                .ToList();
            return Result<IReadOnlyList<RankSnapshotDto>>.Ok(history, "PLAYER_RANK_HISTORY_FOUND", "Rank history found");
        }

        private static Result<IReadOnlyList<ChampionMasteryDto>> MasteryFound(IReadOnlyList<ChampionMasteryDto> masteries) =>
            Result<IReadOnlyList<ChampionMasteryDto>>.Ok(masteries, "PLAYER_MASTERY_FOUND", "Champion mastery found");

        public async Task<Result<IReadOnlyList<PlayerSuggestionDto>>> Suggest(string region, string query)
        {
            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return Result<IReadOnlyList<PlayerSuggestionDto>>.Fail(RegionInvalid());

            var text = (query ?? string.Empty).Trim();
            var separator = text.IndexOf('#');
            var namePart = Key(separator >= 0 ? text[..separator] : text);
            var tagPart = separator >= 0 ? Key(text[(separator + 1)..]) : string.Empty;

            if (namePart.Length < SuggestionMinLength || namePart.Length > GameNameMaxLength || tagPart.Length > TagLineMaxLength)
                return Result<IReadOnlyList<PlayerSuggestionDto>>.Ok([], "PLAYER_SUGGESTIONS_FOUND", "Player suggestions");

            var players = await _repository.ListAsync(new QueryOptions<Player>
            {
                Predicate = p => p.Region == riotRegion.Code
                    && p.GameNameKey.StartsWith(namePart)
                    && (tagPart == string.Empty || p.TagLineKey.StartsWith(tagPart)),
                OrderBy = q => q
                    .OrderByDescending(p => p.GameNameKey == namePart)
                    .ThenBy(p => p.GameNameKey.Length)
                    .ThenByDescending(p => p.SummonerLevel)
                    .ThenBy(p => p.Id),
                Take = SuggestionLimit,
                AsNoTracking = true,
            });

            var suggestions = players
                .Select(p => new PlayerSuggestionDto(p.GameName, p.TagLine, p.ProfileIconId, p.SummonerLevel, RanksOf(p.Puuid, p).Rank))
                .ToList();
            return Result<IReadOnlyList<PlayerSuggestionDto>>.Ok(suggestions, "PLAYER_SUGGESTIONS_FOUND", "Player suggestions");
        }

        public async Task<int> RecordSeen(string region, IReadOnlyList<PlayerSeenDto> players, DateTime seenAtUtc)
        {
            var candidates = players
                .Where(p => !string.IsNullOrEmpty(p.Puuid) && !string.IsNullOrWhiteSpace(p.GameName) && !string.IsNullOrWhiteSpace(p.TagLine))
                .GroupBy(p => p.Puuid)
                .Select(g => g.First())
                .ToList();
            if (candidates.Count == 0)
                return 0;

            using var _ = await _locks.AcquireAsync($"players-seen:{region}");

            var existing = await LoadManyAsync(region, candidates.Select(p => p.Puuid).ToList(), asNoTracking: false);
            var byPuuid = existing.ToDictionary(p => p.Puuid);
            var added = new List<Player>();

            foreach (var seen in candidates)
            {
                if (byPuuid.TryGetValue(seen.Puuid, out var player))
                {
                    if (IsComplete(player) || seenAtUtc <= player.RefreshedAt)
                        continue;

                    player.GameName = seen.GameName;
                    player.TagLine = seen.TagLine;
                    player.GameNameKey = Key(seen.GameName);
                    player.TagLineKey = Key(seen.TagLine);
                    if (seen.ProfileIconId > 0)
                        player.ProfileIconId = seen.ProfileIconId;
                    if (seen.SummonerLevel > player.SummonerLevel)
                        player.SummonerLevel = seen.SummonerLevel;
                    player.RefreshedAt = seenAtUtc;
                    await _repository.UpdateAsync(player);
                    continue;
                }

                added.Add(new Player
                {
                    Puuid = seen.Puuid,
                    Region = region,
                    GameName = seen.GameName,
                    TagLine = seen.TagLine,
                    GameNameKey = Key(seen.GameName),
                    TagLineKey = Key(seen.TagLine),
                    ProfileIconId = seen.ProfileIconId,
                    SummonerLevel = seen.SummonerLevel,
                    RefreshedAt = seenAtUtc,
                    RefreshRequestedAt = seenAtUtc,
                });
            }

            if (added.Count > 0)
                await _repository.AddRangeAsync(added);

            return added.Count;
        }

        public async Task<PlayerRefDto?> FindRef(string region, string puuid)
        {
            var player = await FindAsync(region, puuid, asNoTracking: true);
            return player is null ? null : new PlayerRefDto(player.Id, player.Puuid, player.Region, player.RefreshedAt);
        }

        public async Task<IReadOnlyDictionary<string, PlayerIdentityDto>> FindIdentities(string region, IReadOnlyCollection<string> puuids)
        {
            var players = await LoadManyAsync(region, puuids, asNoTracking: true);
            return players
                .Where(p => !string.IsNullOrWhiteSpace(p.GameName) && !string.IsNullOrWhiteSpace(p.TagLine))
                .ToDictionary(p => p.Puuid, p => new PlayerIdentityDto(p.Puuid, p.GameName, p.TagLine, p.ProfileIconId));
        }

        public async Task<IReadOnlyDictionary<string, ParticipantRankDto>> CachedRanks(string region, IReadOnlyCollection<string> puuids)
        {
            var players = await LoadManyAsync(region, puuids, asNoTracking: true);
            return players.ToDictionary(p => p.Puuid, p => RanksOf(p.Puuid, p));
        }

        public async Task<MatchRanksDto> FetchRanks(
            string region,
            IReadOnlyList<MatchParticipantDto> participants,
            DateTime dataAsOfUtc,
            CancellationToken ct = default)
        {
            _logger.SetOperation("FetchMatchRanks");

            var riotRegion = RiotRegions.FindByCode(region)
                ?? throw new ArgumentException($"Região desconhecida: {region}", nameof(region));

            var freshAfter = UtcNow() - OtherPlayerRankFreshness;
            var ranks = new List<ParticipantRankDto>(participants.Count);
            var complete = true;

            foreach (var participant in participants)
            {
                using var _ = await _locks.AcquireAsync($"player:{riotRegion.Code}:{participant.Puuid}", ct);

                var player = await FindAsync(riotRegion.Code, participant.Puuid);
                if (player is not null && player.RanksRefreshedAt >= freshAfter)
                {
                    ranks.Add(RanksOf(participant.Puuid, player));
                    continue;
                }

                if (!complete)
                {
                    ranks.Add(RanksOf(participant.Puuid, player));
                    continue;
                }

                var entries = await _riot.GetAsync<List<RiotLeagueEntryDto>>(
                    riotRegion.Platform, RiotEndpoints.LeagueEntriesByPuuid(participant.Puuid), ct);
                if (!entries.IsOk)
                {
                    complete = false;
                    ranks.Add(RanksOf(participant.Puuid, player));
                    continue;
                }

                var now = UtcNow();
                var ranksJson = JsonSerializer.Serialize(Ranks(entries.Data!), JsonOptions);
                if (player is null)
                {
                    player = new Player
                    {
                        Puuid = participant.Puuid,
                        Region = riotRegion.Code,
                        GameName = participant.GameName,
                        TagLine = participant.TagLine,
                        GameNameKey = Key(participant.GameName),
                        TagLineKey = Key(participant.TagLine),
                        ProfileIconId = participant.ProfileIconId,
                        SummonerLevel = participant.SummonerLevel,
                        RanksJson = ranksJson,
                        RefreshedAt = dataAsOfUtc,
                        RefreshRequestedAt = dataAsOfUtc,
                        RanksRefreshedAt = now,
                    };
                    await _repository.AddAsync(player);
                }
                else
                {
                    player.RanksJson = ranksJson;
                    player.RanksRefreshedAt = now;
                    await _repository.UpdateAsync(player);
                }

                await SnapshotRanksAsync(player, now);
                ranks.Add(RanksOf(participant.Puuid, player));
            }

            return new MatchRanksDto(ranks, complete);
        }

        private async Task SnapshotRanksAsync(Player player, DateTime capturedAtUtc)
        {
            var ranks = JsonSerializer.Deserialize<List<PlayerRankDto>>(player.RanksJson, JsonOptions) ?? [];
            var added = new List<PlayerRankSnapshot>();

            foreach (var rank in ranks)
            {
                var last = await _snapshots.FirstOrDefaultAsync(new QueryOptions<PlayerRankSnapshot>
                {
                    Predicate = s => s.PlayerId == player.Id && s.Queue == rank.Queue,
                    OrderBy = q => q.OrderByDescending(s => s.CapturedAt).ThenByDescending(s => s.Id),
                    AsNoTracking = true,
                });
                if (last is not null
                    && last.Tier == rank.Tier
                    && last.Division == rank.Division
                    && last.LeaguePoints == rank.LeaguePoints
                    && last.Wins == rank.Wins
                    && last.Losses == rank.Losses)
                    continue;

                added.Add(new PlayerRankSnapshot
                {
                    PlayerId = player.Id,
                    Queue = rank.Queue,
                    Tier = rank.Tier,
                    Division = rank.Division,
                    LeaguePoints = rank.LeaguePoints,
                    Wins = rank.Wins,
                    Losses = rank.Losses,
                    CapturedAt = capturedAtUtc,
                });
            }

            if (added.Count > 0)
                await _snapshots.AddRangeAsync(added);
        }

        private async Task<List<Player>> LoadManyAsync(string region, IReadOnlyCollection<string> puuids, bool asNoTracking) =>
            puuids.Count == 0
                ? []
                : await _repository.ListAsync(new QueryOptions<Player>
                {
                    Predicate = p => p.Region == region && puuids.Contains(p.Puuid),
                    AsNoTracking = asNoTracking,
                });

        private static ParticipantRankDto RanksOf(string puuid, Player? player)
        {
            if (player is null)
                return new ParticipantRankDto(puuid, null, null);

            var ranks = JsonSerializer.Deserialize<List<PlayerRankDto>>(player.RanksJson, JsonOptions) ?? [];
            return new ParticipantRankDto(puuid, Brief(ranks, SoloQueue), Brief(ranks, FlexQueue));
        }

        private static RankBriefDto? Brief(List<PlayerRankDto> ranks, string queue)
        {
            var rank = ranks.FirstOrDefault(r => r.Queue == queue);
            return rank is null ? null : new RankBriefDto(rank.Tier, rank.Division, rank.LeaguePoints, rank.Wins, rank.Losses);
        }

        private async Task<Error?> FetchProfileAsync(RiotRegion region, Player player, CancellationToken ct)
        {
            var summoner = await _riot.GetAsync<RiotSummonerDto>(
                region.Platform, RiotEndpoints.SummonerByPuuid(player.Puuid), ct);
            if (summoner.Status == ERiotCallStatus.NotFound)
                return new Error(
                    "PLAYER_NOT_IN_REGION",
                    "This Riot ID has no League of Legends profile on the selected server",
                    ErrorType.NotFound);
            if (!summoner.IsOk)
                return RiotErrors.From(summoner.Status, summoner.RetryAfter);

            var entries = await _riot.GetAsync<List<RiotLeagueEntryDto>>(
                region.Platform, RiotEndpoints.LeagueEntriesByPuuid(player.Puuid), ct);
            if (!entries.IsOk)
                return RiotErrors.From(entries.Status, entries.RetryAfter);

            player.ProfileIconId = summoner.Data!.ProfileIconId;
            player.SummonerLevel = (int)Math.Min(int.MaxValue, summoner.Data.SummonerLevel);
            player.RanksJson = JsonSerializer.Serialize(Ranks(entries.Data!), JsonOptions);
            return null;
        }

        private async Task<Player?> FindAsync(string region, string puuid, bool asNoTracking = false) =>
            await _repository.FirstOrDefaultAsync(new QueryOptions<Player>
            {
                Predicate = p => p.Region == region && p.Puuid == puuid,
                AsNoTracking = asNoTracking,
            });

        private static void ApplyAccount(Player player, RiotAccountDto account, string fallbackName, string fallbackTag)
        {
            player.GameName = string.IsNullOrWhiteSpace(account.GameName) ? fallbackName : account.GameName;
            player.TagLine = string.IsNullOrWhiteSpace(account.TagLine) ? fallbackTag : account.TagLine;
            player.GameNameKey = Key(player.GameName);
            player.TagLineKey = Key(player.TagLine);
        }

        private static List<PlayerRankDto> Ranks(IEnumerable<RiotLeagueEntryDto> entries) =>
            entries
                .Where(e => e.QueueType is SoloQueue or FlexQueue)
                .OrderBy(e => e.QueueType == SoloQueue ? 0 : 1)
                .Select(e => new PlayerRankDto(
                    e.QueueType,
                    e.Tier,
                    ApexTiers.Contains(e.Tier) ? null : e.Rank,
                    e.LeaguePoints,
                    e.Wins,
                    e.Losses))
                .ToList();

        private static Result<PlayerProfileDto> Found(Player player) =>
            Result<PlayerProfileDto>.Ok(Map(player), "PLAYER_FOUND", "Player found");

        private static PlayerProfileDto Map(Player player) => new(
            player.Puuid,
            player.GameName,
            player.TagLine,
            player.Region,
            player.ProfileIconId,
            player.SummonerLevel,
            player.RefreshedAt,
            JsonSerializer.Deserialize<List<PlayerRankDto>>(player.RanksJson, JsonOptions) ?? []);

        private static bool IsComplete(Player player) => player.SummonerLevel > 0 && player.RanksRefreshedAt > DateTime.MinValue;

        private static string Key(string value) => value.Trim().ToLowerInvariant();

        private static DateTime UtcNow()
        {
            var now = DateTime.UtcNow;
            return new DateTime(now.Ticks - now.Ticks % 10, DateTimeKind.Utc);
        }

        private static Error RegionInvalid() =>
            new("PLAYER_REGION_INVALID", "Unknown server", ErrorType.Validation);

        private static Error PlayerNotFound() =>
            new("PLAYER_NOT_FOUND", "No player with this Riot ID", ErrorType.NotFound);
    }
}
