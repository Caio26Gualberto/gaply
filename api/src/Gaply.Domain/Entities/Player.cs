namespace Gaply.Domain.Entities
{
    public class Player : EntityBase
    {
        public string Puuid { get; set; } = string.Empty;
        public string Region { get; set; } = string.Empty;
        public string GameName { get; set; } = string.Empty;
        public string TagLine { get; set; } = string.Empty;
        public string GameNameKey { get; set; } = string.Empty;
        public string TagLineKey { get; set; } = string.Empty;
        public int ProfileIconId { get; set; }
        public int SummonerLevel { get; set; }
        public string RanksJson { get; set; } = "[]";
        public DateTime RefreshedAt { get; set; }
        public DateTime RefreshRequestedAt { get; set; }
        public DateTime RanksRefreshedAt { get; set; }
        public string? MasteryJson { get; set; }
        public DateTime? MasteryRefreshedAt { get; set; }
    }
}
