namespace Gaply.Application.ServerStatus.Dtos
{
    public sealed record ServerIncidentUpdateDto(DateTime At, string Text);

    public sealed record ServerIncidentDto(
        int Id,
        string Region,
        string Level,
        string Title,
        IReadOnlyList<ServerIncidentUpdateDto> Updates,
        IReadOnlyList<string> Platforms,
        DateTime StartedAt,
        DateTime? ResolvedAt);

    public sealed record ServerRegionStatusDto(
        string Region,
        string State,
        DateTime? TrackedSince,
        DateTime? CheckedAt,
        IReadOnlyList<string> Days);

    public sealed record ServerStatusOverviewDto(
        IReadOnlyList<ServerRegionStatusDto> Servers,
        IReadOnlyList<ServerIncidentDto> Active,
        IReadOnlyList<ServerIncidentDto> Resolved);
}
