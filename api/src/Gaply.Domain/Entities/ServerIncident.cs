using Gaply.Domain.Enums.ServerStatus;

namespace Gaply.Domain.Entities
{
    public class ServerIncident : EntityBase
    {
        public string Region { get; set; } = string.Empty;
        public EServerIncidentKind Kind { get; set; }
        public long RiotId { get; set; }
        public EServerIncidentLevel Level { get; set; }
        public string TitleJson { get; set; } = "{}";
        public string UpdatesJson { get; set; } = "[]";
        public string Platforms { get; set; } = string.Empty;
        public DateTime? RiotCreatedAt { get; set; }
        public DateTime? RiotUpdatedAt { get; set; }
        public DateTime FirstSeenAt { get; set; }
        public DateTime LastSeenAt { get; set; }
        public DateTime? ActiveSince { get; set; }
        public DateTime? ResolvedAt { get; set; }
    }
}
