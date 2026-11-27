namespace Gaply.Domain.Entities
{
    public class PlayerMatchList : EntityBase
    {
        public int PlayerId { get; set; }
        public Player? Player { get; set; }
        public int QueueId { get; set; }
        public DateTime SyncedAt { get; set; }
        public bool Exhausted { get; set; }
    }
}
