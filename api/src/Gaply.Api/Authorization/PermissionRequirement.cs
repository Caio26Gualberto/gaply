using Microsoft.AspNetCore.Authorization;

namespace Gaply.Api.Authorization
{
    public sealed record PermissionRequirement(string Permission) : IAuthorizationRequirement;
}
