namespace Gaply.Domain.Entities
{
    public class PlayerRankSnapshot : EntityBase
    {
        public int PlayerId { get; set; }
        public Player? Player { get; set; }
        public string Queue { get; set; } = string.Empty;
        public string Tier { get; set; } = string.Empty;
        public string? Division { get; set; }
        public int LeaguePoints { get; set; }
        public int Wins { get; set; }
        public int Losses { get; set; }
        public DateTime CapturedAt { get; set; }
    }
}
