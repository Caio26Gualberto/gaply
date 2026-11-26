using Gaply.Domain.Enums.Items;

namespace Gaply.Domain.Entities
{
    public class Item : EntityBase
    {
        public int UserId { get; set; }
        public User? User { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public EItemStatus Status { get; set; } = EItemStatus.Draft;
        public DateTime? ExpiresAt { get; set; }
        public DateTime? ArchivedAt { get; set; }
    }
}
