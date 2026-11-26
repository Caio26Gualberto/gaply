using Gaply.Application.Pagination;

namespace Gaply.Application.Users.Dtos
{
    public class UserListQueryDto : PagedRequestDto
    {
        public string? Search { get; set; }
    }
}
