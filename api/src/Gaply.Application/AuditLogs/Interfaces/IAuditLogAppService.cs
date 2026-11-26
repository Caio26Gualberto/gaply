using Gaply.Application.AuditLogs.Dtos;
using Gaply.Application.Pagination;
using Gaply.Application.Response;

namespace Gaply.Application.AuditLogs.Interfaces
{
    public interface IAuditLogAppService
    {
        Task<Result<PagedResultDto<AuditLogListItemDto>>> GetAuditLogs(AuditLogQueryDto query);
        Task<Result<AuditLogFiltersDto>> GetFilters();
    }
}
