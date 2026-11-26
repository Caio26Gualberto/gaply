using Gaply.Application.Auth.Dtos;
using Gaply.Application.Response;

namespace Gaply.Application.Auth.Interfaces
{
    public interface IAuthAppService
    {
        Task<Result<LoginResponseDto>> Login(LoginInputDto input);
        Task<Result<LoginResponseDto>> Register(RegisterInputDto input);
        Task<Result<TokensDto>> RefreshTokens(RefreshTokenRequestDto input);
        Task<Result<bool>> Logout();
        Task<Result<TokensDto>> ChangePassword(ChangePasswordInputDto input);
        Task<Result<TokensDto>> SetInitialPassword(SetInitialPasswordInputDto input);
    }
}
