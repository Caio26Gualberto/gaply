using System.Text.Json;
using Gaply.Application.Abstractions.Logging;
using Gaply.Application.Abstractions.Repository;
using Gaply.Application.Common.Caching;
using Gaply.Application.Common.Time;
using Gaply.Application.Response;
using Gaply.Application.Riot;
using Gaply.Application.Riot.Dtos;
using Gaply.Application.Riot.Interfaces;
using Gaply.Application.ServerStatus.Dtos;
using Gaply.Application.ServerStatus.Interfaces;
using Gaply.Domain.Entities;
using Gaply.Domain.Enums.ServerStatus;

namespace Gaply.Application.ServerStatus
{
    public class ServerStatusAppService : IServerStatusAppService
    {
        public const int HistoryDays = 90;
        public static readonly TimeSpan Retention = TimeSpan.FromDays(HistoryDays);
        public static readonly TimeSpan ReadFreshness = TimeSpan.FromMinutes(1);
        public static readonly TimeSpan StaleAfter = TimeSpan.FromMinutes(30);

        private const string PortugueseLocale = "pt_BR";
        private const string EnglishLocale = "en_US";
        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        private readonly IRiotClient _riot;
        private readonly IServerIncidentRepository _incidents;
        private readonly IRepository<ServerStatusCheck> _checks;
        private readonly TtlCache _cache;
        private readonly IApplicationLogger _logger;

        public ServerStatusAppService(
            IRiotClient riot,
            IServerIncidentRepository incidents,
            IRepository<ServerStatusCheck> checks,
            TtlCache cache,
            IApplicationLoggerFactory loggerFactory)
        {
            _riot = riot;
            _incidents = incidents;
            _checks = checks;
            _cache = cache;
            _logger = loggerFactory.Create(LogContext.ServerStatus);
        }

        public async Task<Result<ServerStatusOverviewDto>> GetOverview(string? lang, CancellationToken ct = default)
        {
            _logger.SetOperation("GetServerStatus");

            var locale = LocaleOf(lang);
            var key = $"server-status:overview:{locale}";
            if (_cache.TryGet<ServerStatusOverviewDto>(key, out var cached) && cached is not null)
                return Result<ServerStatusOverviewDto>.Ok(cached, "SERVER_STATUS_FOUND", "Server status found");

            var now = DateTime.UtcNow;
            var cutoff = now - Retention;
            var incidents = await _incidents.ListAsync(new QueryOptions<ServerIncident>
            {
                Predicate = i => i.ResolvedAt == null || i.ResolvedAt >= cutoff,
                AsNoTracking = true,
            });
            var checks = (await _checks.ListAsync(new QueryOptions<ServerStatusCheck> { AsNoTracking = true }))
                .ToDictionary(c => c.Region, StringComparer.OrdinalIgnoreCase);

            var servers = RiotRegions.All
                .Select(region => RegionStatus(region.Code, checks.GetValueOrDefault(region.Code), incidents, now))
                .ToList();

            var active = incidents
                .Where(i => i.ResolvedAt is null)
                .OrderByDescending(i => i.Level)
                .ThenByDescending(StartedAt)
                .Select(i => ToDto(i, locale))
                .ToList();

            var resolved = incidents
                .Where(i => i.ResolvedAt is not null && i.Level != EServerIncidentLevel.Info)
                .OrderByDescending(i => i.ResolvedAt)
                .ThenByDescending(i => i.Id)
                .Select(i => ToDto(i, locale))
                .ToList();

            var dto = new ServerStatusOverviewDto(servers, active, resolved);
            _cache.Set(key, dto, ReadFreshness);
            return Result<ServerStatusOverviewDto>.Ok(dto, "SERVER_STATUS_FOUND", "Server status found");
        }

        public async Task<Result<IReadOnlyList<ServerIncidentDto>>> GetAlerts(string region, string? lang, CancellationToken ct = default)
        {
            _logger.SetOperation("GetServerAlerts");

            var riotRegion = RiotRegions.FindByCode(region);
            if (riotRegion is null)
                return Result<IReadOnlyList<ServerIncidentDto>>.Fail(new Error("PLAYER_REGION_INVALID", "Unknown server", ErrorType.Validation));

            var locale = LocaleOf(lang);
            var key = $"server-status:alerts:{riotRegion.Code}:{locale}";
            if (_cache.TryGet<IReadOnlyList<ServerIncidentDto>>(key, out var cached) && cached is not null)
                return AlertsFound(cached);

            var code = riotRegion.Code;
            var incidents = await _incidents.ListAsync(new QueryOptions<ServerIncident>
            {
                Predicate = i => i.Region == code && i.ResolvedAt == null && i.Level != EServerIncidentLevel.Info,
                AsNoTracking = true,
            });

            IReadOnlyList<ServerIncidentDto> alerts = incidents
                .OrderByDescending(i => i.Level)
                .ThenByDescending(StartedAt)
                .Select(i => ToDto(i, locale))
                .ToList();

            _cache.Set(key, alerts, ReadFreshness);
            return AlertsFound(alerts);
        }

        public async Task<int> Poll(CancellationToken ct = default)
        {
            _logger.SetOperation("PollServerStatus");

            var checkedRegions = 0;
            foreach (var region in RiotRegions.All)
            {
                var response = await _riot.GetAsync<RiotPlatformStatusDto>(region.Platform, RiotEndpoints.PlatformStatus(), ct);
                if (response.Status == ERiotCallStatus.KeyRejected)
                    break;
                if (!response.IsOk)
                    continue;

                await ApplyAsync(region.Code, response.Data!, DateTime.UtcNow);
                checkedRegions++;
            }

            return checkedRegions;
        }

        public async Task<int> PurgeExpired(CancellationToken ct = default)
        {
            _logger.SetOperation("PurgeExpiredServerIncidents");

            var cutoff = DateTime.UtcNow - Retention;
            var deleted = await _incidents.DeleteResolvedBeforeAsync(cutoff, ct);

            _logger.Info(
                eventName: "SERVER_INCIDENTS_PURGED",
                message: "Server incidents resolved before the retention window deleted",
                extra: new { Deleted = deleted, CutoffUtc = cutoff });

            return deleted;
        }

        private async Task ApplyAsync(string region, RiotPlatformStatusDto status, DateTime now)
        {
            var reported = (status.Incidents ?? [])
                .Select(entry => (Kind: EServerIncidentKind.Incident, Entry: entry))
                .Concat((status.Maintenances ?? []).Select(entry => (Kind: EServerIncidentKind.Maintenance, Entry: entry)))
                .ToList();

            var open = await _incidents.ListAsync(new QueryOptions<ServerIncident>
            {
                Predicate = i => i.Region == region && i.ResolvedAt == null,
            });
            var riotIds = reported.Select(r => r.Entry.Id).ToList();
            var known = await _incidents.ListAsync(new QueryOptions<ServerIncident>
            {
                Predicate = i => i.Region == region && riotIds.Contains(i.RiotId),
            });

            foreach (var (kind, entry) in reported)
            {
                var incident = known.FirstOrDefault(i => i.Kind == kind && i.RiotId == entry.Id);
                var isNew = incident is null;
                incident ??= new ServerIncident { Region = region, Kind = kind, RiotId = entry.Id, FirstSeenAt = now };

                var wasResolved = incident.ResolvedAt is not null;
                incident.Level = LevelOf(kind, entry);
                incident.TitleJson = JsonSerializer.Serialize(Texts(entry.Titles), JsonOptions);
                incident.UpdatesJson = JsonSerializer.Serialize(Updates(entry.Updates), JsonOptions);
                incident.Platforms = string.Join(',', entry.Platforms ?? []);
                incident.RiotCreatedAt = entry.CreatedAt?.UtcDateTime;
                incident.RiotUpdatedAt = entry.UpdatedAt?.UtcDateTime;
                incident.LastSeenAt = now;
                incident.ActiveSince ??= ActiveSinceOf(incident, now);
                incident.ResolvedAt = IsFinished(kind, entry) ? incident.ResolvedAt ?? now : null;

                if (isNew)
                {
                    await _incidents.AddAsync(incident);
                    _logger.Info(
                        eventName: "SERVER_INCIDENT_OPENED",
                        message: "Riot reported a new server incident",
                        extra: new { Region = region, Kind = kind.ToString(), incident.RiotId, Level = incident.Level.ToString() });
                }
                else
                {
                    await _incidents.UpdateAsync(incident);
                    if (wasResolved && incident.ResolvedAt is null)
                        _logger.Info(
                            eventName: "SERVER_INCIDENT_REOPENED",
                            message: "A resolved server incident is active again",
                            extra: new { Region = region, Kind = kind.ToString(), incident.RiotId });
                }
            }

            foreach (var incident in open.Where(i => !reported.Any(r => r.Kind == i.Kind && r.Entry.Id == i.RiotId)))
            {
                incident.ResolvedAt = now;
                await _incidents.UpdateAsync(incident);
                _logger.Info(
                    eventName: "SERVER_INCIDENT_RESOLVED",
                    message: "Riot no longer reports this server incident",
                    extra: new { Region = region, Kind = incident.Kind.ToString(), incident.RiotId });
            }

            var check = await _checks.FirstOrDefaultAsync(new QueryOptions<ServerStatusCheck> { Predicate = c => c.Region == region });
            if (check is null)
            {
                await _checks.AddAsync(new ServerStatusCheck { Region = region, FirstCheckedAt = now, LastCheckedAt = now });
            }
            else
            {
                check.LastCheckedAt = now;
                await _checks.UpdateAsync(check);
            }
        }

        private static ServerRegionStatusDto RegionStatus(string region, ServerStatusCheck? check, List<ServerIncident> incidents, DateTime now)
        {
            var own = incidents.Where(i => i.Region == region).ToList();
            var trackedSince = check?.FirstCheckedAt;

            string state;
            if (check is null || now - check.LastCheckedAt > StaleAfter)
                state = "unknown";
            else
                state = StateOf(own.Where(i => i.ResolvedAt is null).Select(i => i.Level).Where(PaintsBars).DefaultIfEmpty(EServerIncidentLevel.Info).Max());

            var firstTrackedDay = trackedSince is null ? (DateTime?)null : AppTime.ToLocal(trackedSince.Value).Date;
            var today = AppTime.Today;
            var days = new List<string>(HistoryDays);
            for (var offset = HistoryDays - 1; offset >= 0; offset--)
            {
                var day = today.AddDays(-offset);
                if (firstTrackedDay is null || day < firstTrackedDay)
                {
                    days.Add("none");
                    continue;
                }

                var start = AppTime.ToUtc(day);
                var end = AppTime.ToUtc(day.AddDays(1));
                var worst = own
                    .Where(i => PaintsBars(i.Level) && i.ActiveSince is not null && i.ActiveSince < end && (i.ResolvedAt ?? now) >= start)
                    .Select(i => i.Level)
                    .DefaultIfEmpty(EServerIncidentLevel.Info)
                    .Max();
                days.Add(StateOf(worst));
            }

            return new ServerRegionStatusDto(region, state, trackedSince, check?.LastCheckedAt, days);
        }

        private static bool PaintsBars(EServerIncidentLevel level) =>
            level is EServerIncidentLevel.Maintenance or EServerIncidentLevel.Warning or EServerIncidentLevel.Critical;

        private static string StateOf(EServerIncidentLevel worst) => worst switch
        {
            EServerIncidentLevel.Critical => "critical",
            EServerIncidentLevel.Warning => "warning",
            EServerIncidentLevel.Maintenance => "maintenance",
            _ => "ok",
        };

        private static string LevelName(EServerIncidentLevel level) => level switch
        {
            EServerIncidentLevel.Critical => "critical",
            EServerIncidentLevel.Warning => "warning",
            EServerIncidentLevel.Maintenance => "maintenance",
            EServerIncidentLevel.ScheduledMaintenance => "scheduled",
            _ => "info",
        };

        private static EServerIncidentLevel LevelOf(EServerIncidentKind kind, RiotStatusEntryDto entry)
        {
            if (kind == EServerIncidentKind.Maintenance)
                return string.Equals(entry.MaintenanceStatus, "scheduled", StringComparison.OrdinalIgnoreCase)
                    ? EServerIncidentLevel.ScheduledMaintenance
                    : EServerIncidentLevel.Maintenance;

            return entry.IncidentSeverity?.ToLowerInvariant() switch
            {
                "critical" => EServerIncidentLevel.Critical,
                "warning" => EServerIncidentLevel.Warning,
                _ => EServerIncidentLevel.Info,
            };
        }

        private static bool IsFinished(EServerIncidentKind kind, RiotStatusEntryDto entry) =>
            kind == EServerIncidentKind.Maintenance
            && entry.MaintenanceStatus?.ToLowerInvariant() is "complete" or "cancelled";

        private static DateTime? ActiveSinceOf(ServerIncident incident, DateTime now) => incident.Level switch
        {
            EServerIncidentLevel.Maintenance => now,
            EServerIncidentLevel.Warning or EServerIncidentLevel.Critical => incident.RiotCreatedAt ?? now,
            _ => null,
        };

        private static DateTime StartedAt(ServerIncident incident) =>
            incident.ActiveSince ?? incident.RiotCreatedAt ?? incident.FirstSeenAt;

        private static Dictionary<string, string> Texts(IReadOnlyList<RiotStatusContentDto>? contents) =>
            (contents ?? [])
                .Where(c => !string.IsNullOrWhiteSpace(c.Locale) && !string.IsNullOrWhiteSpace(c.Content))
                .Where(c => c.Locale is PortugueseLocale or EnglishLocale)
                .GroupBy(c => c.Locale!)
                .ToDictionary(g => g.Key, g => g.First().Content!.Trim());

        private static List<StoredUpdate> Updates(IReadOnlyList<RiotStatusUpdateDto>? updates) =>
            (updates ?? [])
                .Where(u => u.Publish)
                .Select(u => new StoredUpdate(u.Id, (u.CreatedAt ?? u.UpdatedAt)?.UtcDateTime ?? DateTime.UtcNow, Texts(u.Translations)))
                .Where(u => u.Texts.Count > 0)
                .OrderByDescending(u => u.At)
                .ToList();

        private static ServerIncidentDto ToDto(ServerIncident incident, string locale)
        {
            var title = JsonSerializer.Deserialize<Dictionary<string, string>>(incident.TitleJson, JsonOptions) ?? [];
            var updates = JsonSerializer.Deserialize<List<StoredUpdate>>(incident.UpdatesJson, JsonOptions) ?? [];

            return new ServerIncidentDto(
                incident.Id,
                incident.Region,
                LevelName(incident.Level),
                Pick(title, locale),
                updates.Select(u => new ServerIncidentUpdateDto(u.At, Pick(u.Texts, locale))).ToList(),
                incident.Platforms.Split(',', StringSplitOptions.RemoveEmptyEntries),
                StartedAt(incident),
                incident.ResolvedAt);
        }

        private static string Pick(Dictionary<string, string> texts, string locale) =>
            texts.GetValueOrDefault(locale)
            ?? texts.GetValueOrDefault(EnglishLocale)
            ?? texts.Values.FirstOrDefault()
            ?? string.Empty;

        private static string LocaleOf(string? lang) =>
            string.Equals(lang, "en-US", StringComparison.OrdinalIgnoreCase) ? EnglishLocale : PortugueseLocale;

        private static Result<IReadOnlyList<ServerIncidentDto>> AlertsFound(IReadOnlyList<ServerIncidentDto> alerts) =>
            Result<IReadOnlyList<ServerIncidentDto>>.Ok(alerts, "SERVER_ALERTS_FOUND", "Active server alerts found");

        private sealed record StoredUpdate(long Id, DateTime At, Dictionary<string, string> Texts);
    }
}
