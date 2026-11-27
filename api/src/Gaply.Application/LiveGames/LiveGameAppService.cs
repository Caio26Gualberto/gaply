using Gaply.Application.Abstractions.Logging;
using Gaply.Application.Common.Caching;
using Gaply.Application.Common.Concurrency;
using Gaply.Application.GameData.Dtos;
using Gaply.Application.GameData.Interfaces;
using Gaply.Application.LiveGames.Dtos;
using Gaply.Application.LiveGames.Interfaces;
using Gaply.Application.Matches.Dtos;
using Gaply.Application.Players.Interfaces;
using Gaply.Application.Response;
using Gaply.Application.Riot;
using Gaply.Application.Riot.Dtos;
using Gaply.Application.Riot.Interfaces;

namespace Gaply.Application.LiveGames
{
    public class LiveGameAppService : ILiveGameAppService
    {
        public static readonly TimeSpan StatusFreshness = TimeSpan.FromMinutes(2);

        private const int SmiteSpellId = 11;
        private const int TeleportSpellId = 12;
        private const int HealSpellId = 7;
        private const int ExhaustSpellId = 3;
        private const int IgniteSpellId = 14;

        private static readonly string[] Lanes = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];

        private readonly IRiotClient _riot;
        private readonly IPlayerAppService _players;
        private readonly IGameDataAppService _gameData;
        private readonly TtlCache _cache;
        private readonly KeyedLocks _locks;
        private readonly IApplicationLogger _logger;

        public LiveGameAppService(
            IRiotClient riot,
            IPlayerAppService players,
            IGameDataAppService gameData,
            TtlCache cache,
            KeyedLocks locks,
            IApplicationLoggerFactory loggerFactory)
        {
            _riot = riot;
            _players = players;
            _gameData = gameData;
            _cache = cache;
            _locks = locks;
            _logger = loggerFactory.Create(LogContext.LiveGames);
        }

        public async Task<Result<LiveStatusDto>> GetStatus(string region, string puuid, CancellationToken ct = default)
        {
            _logger.SetOperation("GetLiveStatus");

            var resolved = await ResolveAsync(region, puuid);
            if (resolved.Error is not null)
                return Result<LiveStatusDto>.Fail(resolved.Error);

            var loaded = await LoadAsync(resolved.Region!, puuid, ct);
            if (loaded.Error is not null)
                return Result<LiveStatusDto>.Fail(loaded.Error);

            var game = loaded.Game is null ? null : await WithCachedRanksAsync(resolved.Region!.Code, loaded.Game);
            return Result<LiveStatusDto>.Ok(
                new LiveStatusDto(game is not null, game),
                game is null ? "PLAYER_NOT_IN_GAME" : "PLAYER_IN_GAME",
                game is null ? "Player is not in a game" : "Player is in a game");
        }

        public async Task<Result<MatchRanksDto>> GetRanks(string region, string puuid, CancellationToken ct = default)
        {
            _logger.SetOperation("GetLiveRanks");

            var resolved = await ResolveAsync(region, puuid);
            if (resolved.Error is not null)
                return Result<MatchRanksDto>.Fail(resolved.Error);

            var loaded = await LoadAsync(resolved.Region!, puuid, ct);
            if (loaded.Error is not null)
                return Result<MatchRanksDto>.Fail(loaded.Error);
            if (loaded.Game is null)
                return Result<MatchRanksDto>.Fail(new Error("PLAYER_NOT_IN_GAME", "Player is not in a game", ErrorType.NotFound));

            var seeds = loaded.Game.Participants
                .Where(p => !string.IsNullOrEmpty(p.Puuid))
                .Select(p => new MatchParticipantDto(
                    p.Puuid, p.GameName, p.TagLine, p.TeamId, p.InferredPosition, p.ChampionKey, p.ChampionName,
                    0, 0, 0, 0, 0, 0, 0, 0, [], p.SummonerSpells, p.KeystoneIcon, p.SecondaryStyleIcon, 0, 0, 0, null))
                .ToList();

            var ranks = await _players.FetchRanks(resolved.Region!.Code, seeds, DateTime.UtcNow, ct);
            return Result<MatchRanksDto>.Ok(ranks, "LIVE_RANKS_FOUND", "Live game ranks found");
        }

        private async Task<(RiotRegion? Region, Error? Error)> ResolveAsync(string region, string puuid)
        {
            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return (null, new Error("PLAYER_REGION_INVALID", "Unknown server", ErrorType.Validation));

            _logger.Set("Region", riotRegion.Code);
            _logger.Set("Puuid", puuid);

            return await _players.FindRef(riotRegion.Code, puuid) is null
                ? (null, new Error("PLAYER_NOT_FOUND", "No player with this Riot ID", ErrorType.NotFound))
                : (riotRegion, null);
        }

        private async Task<(LiveGameDto? Game, Error? Error)> LoadAsync(RiotRegion region, string puuid, CancellationToken ct)
        {
            var key = $"live:{region.Code}:{puuid}";
            if (_cache.TryGet<LiveGameDto>(key, out var cached))
                return (cached, null);

            using var _ = await _locks.AcquireAsync(key, ct);
            if (_cache.TryGet<LiveGameDto>(key, out cached))
                return (cached, null);

            var active = await _riot.GetAsync<RiotActiveGameDto>(region.Platform, RiotEndpoints.ActiveGameByPuuid(puuid), ct);
            if (active.Status == ERiotCallStatus.NotFound)
            {
                _cache.Set<LiveGameDto>(key, null, StatusFreshness);
                return (null, null);
            }
            if (!active.IsOk)
                return (null, RiotErrors.From(active.Status, active.RetryAfter));

            var game = Project(active.Data!, await _gameData.GetAsync(ct));
            _cache.Set(key, game, StatusFreshness);
            return (game, null);
        }

        private async Task<LiveGameDto> WithCachedRanksAsync(string region, LiveGameDto game)
        {
            var puuids = game.Participants.Select(p => p.Puuid).Where(p => p.Length > 0).Distinct().ToList();
            var ranks = await _players.CachedRanks(region, puuids);
            return game with
            {
                Participants = game.Participants
                    .Select(p => ranks.TryGetValue(p.Puuid, out var r) ? p with { Rank = r.Rank, FlexRank = r.FlexRank } : p)
                    .ToList(),
            };
        }

        private static LiveGameDto Project(RiotActiveGameDto game, GameDataDto gameData)
        {
            string ChampionKey(int id) => gameData.Champions.GetValueOrDefault(id)?.Key ?? string.Empty;
            string ChampionName(int id) => gameData.Champions.GetValueOrDefault(id)?.Name ?? string.Empty;

            var bans = (game.BannedChampions ?? [])
                .OrderBy(b => b.PickTurn)
                .Select(b => new LiveBanDto(b.TeamId, ChampionKey(b.ChampionId), ChampionName(b.ChampionId)))
                .ToList();

            var positions = game.Participants
                .GroupBy(p => p.TeamId)
                .SelectMany(team => InferPositions(team.ToList(), gameData))
                .ToDictionary(pair => pair.Participant, pair => pair.Position);

            var participants = game.Participants.Select(p =>
            {
                var riotId = p.RiotId ?? string.Empty;
                var separator = riotId.LastIndexOf('#');
                var perkIds = p.Perks?.PerkIds ?? [];

                return new LiveParticipantDto(
                    p.Puuid ?? string.Empty,
                    separator >= 0 ? riotId[..separator] : riotId,
                    separator >= 0 ? riotId[(separator + 1)..] : string.Empty,
                    p.TeamId,
                    ChampionKey(p.ChampionId),
                    ChampionName(p.ChampionId),
                    [
                        gameData.SummonerSpellKeys.GetValueOrDefault(p.Spell1Id) ?? string.Empty,
                        gameData.SummonerSpellKeys.GetValueOrDefault(p.Spell2Id) ?? string.Empty,
                    ],
                    perkIds.Count > 0 ? gameData.RuneIcons.GetValueOrDefault(perkIds[0]) ?? string.Empty : string.Empty,
                    p.Perks is null ? string.Empty : gameData.RuneIcons.GetValueOrDefault(p.Perks.PerkSubStyle) ?? string.Empty,
                    positions.GetValueOrDefault(p, Lanes[2]),
                    null,
                    null);
            }).ToList();

            return new LiveGameDto(
                game.GameQueueConfigId,
                game.GameStartTime > 0 ? DateTimeOffset.FromUnixTimeMilliseconds(game.GameStartTime).UtcDateTime : null,
                bans,
                participants);
        }

        private static IEnumerable<(RiotActiveParticipantDto Participant, string Position)> InferPositions(
            List<RiotActiveParticipantDto> team,
            GameDataDto gameData)
        {
            var scored = new List<(RiotActiveParticipantDto Participant, string Lane, int Score)>();
            foreach (var p in team)
            {
                var tags = gameData.Champions.GetValueOrDefault(p.ChampionId)?.Tags ?? [];
                bool Has(int spell) => p.Spell1Id == spell || p.Spell2Id == spell;
                int Tag(string tag) => tags.Count > 0 && tags[0] == tag ? 30 : tags.Contains(tag) ? 15 : 0;

                scored.Add((p, "JUNGLE", Has(SmiteSpellId) ? 200 : 0));
                scored.Add((p, "BOTTOM", Tag("Marksman") + (Has(HealSpellId) ? 25 : 0)));
                scored.Add((p, "UTILITY", Tag("Support") + (Has(ExhaustSpellId) ? 20 : 0) + (Has(IgniteSpellId) ? 5 : 0)));
                scored.Add((p, "TOP", Tag("Fighter") + Tag("Tank") + (Has(TeleportSpellId) ? 25 : 0)));
                scored.Add((p, "MIDDLE", Tag("Mage") + Tag("Assassin") + (Has(IgniteSpellId) ? 5 : 0) + (Has(TeleportSpellId) ? 5 : 0)));
            }

            var assignedPlayers = new HashSet<RiotActiveParticipantDto>();
            var assignedLanes = new HashSet<string>();
            foreach (var (participant, lane, _) in scored.OrderByDescending(s => s.Score).ThenBy(s => Array.IndexOf(Lanes, s.Lane)))
            {
                if (assignedPlayers.Contains(participant) || assignedLanes.Contains(lane))
                    continue;
                assignedPlayers.Add(participant);
                assignedLanes.Add(lane);
                yield return (participant, lane);
            }

            foreach (var participant in team.Where(p => !assignedPlayers.Contains(p)))
            {
                var lane = Lanes.FirstOrDefault(l => assignedLanes.Add(l)) ?? Lanes[2];
                yield return (participant, lane);
            }
        }
    }
}
