using Gaply.Application.Pagination;
using Gaply.Domain.Enums.Items;

namespace Gaply.Application.Items.Dtos
{
    public class ItemListQueryDto : PagedRequestDto
    {
        public string? Search { get; set; }
        public EItemStatus? Status { get; set; }
        public DateTime? From { get; set; }
        public DateTime? To { get; set; }
    }
}
