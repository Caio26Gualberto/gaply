namespace Gaply.Domain.Entities
{
    public class Match : EntityBase
    {
        public string MatchId { get; set; } = string.Empty;
        public int QueueId { get; set; }
        public DateTime GameEndAt { get; set; }
        public string PayloadJson { get; set; } = "{}";
        public string? TimelineJson { get; set; }
    }
}
