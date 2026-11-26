using Microsoft.AspNetCore.Identity;
using Gaply.Domain.Entities;

namespace Gaply.Infra.Data.Identity
{
    public class ApplicationUser : IdentityUser<int>
    {
        public int UserId { get; set; }
        public User? User { get; set; }
        public bool IsNeededChangePassword { get; set; } = false;
    }
}
