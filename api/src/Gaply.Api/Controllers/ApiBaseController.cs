using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gaply.Api.Controllers
{
    [ApiController]
    [Authorize]
    public abstract class ApiBaseController : BaseController
    {
    }
}
