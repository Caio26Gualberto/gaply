namespace Gaply.Application.Riot
{
    public enum ERiotCallStatus
    {
        Ok,
        NotFound,
        RateLimited,
        KeyRejected,
        Unavailable
    }

    public sealed record RiotResponse<T>(ERiotCallStatus Status, T? Data, TimeSpan? RetryAfter = null)
    {
        public bool IsOk => Status == ERiotCallStatus.Ok && Data is not null;

        public static RiotResponse<T> Ok(T data) => new(ERiotCallStatus.Ok, data);

        public static RiotResponse<T> Failed(ERiotCallStatus status, TimeSpan? retryAfter = null) =>
            new(status, default, retryAfter);
    }
}
