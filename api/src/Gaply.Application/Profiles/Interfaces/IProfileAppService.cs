using Gaply.Application.Profiles.Dtos;
using Gaply.Application.Response;

namespace Gaply.Application.Profiles.Interfaces
{
    public interface IProfileAppService
    {
        Task<Result<ProfileDto>> Me();
        Task<Result<ProfileDto>> UpdateName(UpdateProfileNameDto input);
    }
}
