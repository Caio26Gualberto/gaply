using Gaply.Application.Response;

namespace Gaply.Application.Riot
{
    public static class RiotErrors
    {
        public static Error From(ERiotCallStatus status, TimeSpan? retryAfter) => status switch
        {
            ERiotCallStatus.RateLimited => new Error(
                "RIOT_BUSY",
                "Too many lookups right now. Try again shortly.",
                ErrorType.TooManyRequests,
                RetryAfterSeconds(retryAfter)),
            ERiotCallStatus.KeyRejected => new Error(
                "RIOT_KEY_REJECTED",
                "Riot data is unavailable right now.",
                ErrorType.Unavailable),
            _ => new Error(
                "RIOT_UNAVAILABLE",
                "Riot data is unavailable right now.",
                ErrorType.Unavailable),
        };

        public static int RetryAfterSeconds(TimeSpan? retryAfter) =>
            Math.Max(1, (int)Math.Ceiling((retryAfter ?? TimeSpan.FromSeconds(10)).TotalSeconds));
    }
}
