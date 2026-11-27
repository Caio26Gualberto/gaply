namespace Gaply.Domain.Entities
{
    public class ServerStatusCheck : EntityBase
    {
        public string Region { get; set; } = string.Empty;
        public DateTime FirstCheckedAt { get; set; }
        public DateTime LastCheckedAt { get; set; }
    }
}
