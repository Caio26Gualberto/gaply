namespace Gaply.Application.Riot.Interfaces
{
    public interface IRiotClient
    {
        bool IsConfigured { get; }

        Task<RiotResponse<T>> GetAsync<T>(string route, string path, CancellationToken ct = default);
    }
}
