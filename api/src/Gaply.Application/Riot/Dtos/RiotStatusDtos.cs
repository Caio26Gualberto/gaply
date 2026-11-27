using System.Text.Json.Serialization;

namespace Gaply.Application.Riot.Dtos
{
    public sealed record RiotPlatformStatusDto(
        string? Id,
        IReadOnlyList<RiotStatusEntryDto>? Maintenances,
        IReadOnlyList<RiotStatusEntryDto>? Incidents);

    public sealed record RiotStatusEntryDto(
        long Id,
        [property: JsonPropertyName("maintenance_status")] string? MaintenanceStatus,
        [property: JsonPropertyName("incident_severity")] string? IncidentSeverity,
        IReadOnlyList<RiotStatusContentDto>? Titles,
        IReadOnlyList<RiotStatusUpdateDto>? Updates,
        IReadOnlyList<string>? Platforms,
        [property: JsonPropertyName("created_at")] DateTimeOffset? CreatedAt,
        [property: JsonPropertyName("updated_at")] DateTimeOffset? UpdatedAt);

    public sealed record RiotStatusContentDto(string? Locale, string? Content);

    public sealed record RiotStatusUpdateDto(
        long Id,
        bool Publish,
        IReadOnlyList<RiotStatusContentDto>? Translations,
        [property: JsonPropertyName("created_at")] DateTimeOffset? CreatedAt,
        [property: JsonPropertyName("updated_at")] DateTimeOffset? UpdatedAt);
}
