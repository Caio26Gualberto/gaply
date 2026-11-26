using Gaply.Application.Pagination;
using Gaply.Application.Response;
using Gaply.Application.Users.Dtos;

namespace Gaply.Application.Users.Interfaces
{
    public interface IUserAppService
    {
        Task<Result<PagedResultDto<UserDto>>> GetAll(UserListQueryDto query);
        Task<Result<UserDto>> Get(int userId);
        Task<Result<InvitedUserDto>> Invite(InviteUserInputDto input);
        Task<Result> RevokeAccess(int userId);
    }
}
