namespace Gaply.Domain.Entities
{
    public class PlayerMatchEntry : EntityBase
    {
        public int PlayerId { get; set; }
        public Player? Player { get; set; }
        public int QueueId { get; set; }
        public string MatchId { get; set; } = string.Empty;
        public long Sequence { get; set; }
    }
}
