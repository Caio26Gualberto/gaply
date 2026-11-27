using System.Collections.Concurrent;
using System.Globalization;

namespace Gaply.Infra.Data.Riot
{
    public sealed record RiotRateWindow(int Limit, TimeSpan Length);

    public sealed class RiotRateLimiter
    {
        public static readonly IReadOnlyList<RiotRateWindow> DevelopmentKeyLimits =
        [
            new(20, TimeSpan.FromSeconds(1)),
            new(100, TimeSpan.FromSeconds(120)),
        ];

        private readonly ConcurrentDictionary<string, RouteBudget> _routes = new(StringComparer.OrdinalIgnoreCase);
        private readonly TimeProvider _time;

        public RiotRateLimiter(TimeProvider time)
        {
            _time = time;
        }

        public async Task<TimeSpan?> AcquireAsync(string route, TimeSpan maxWait, CancellationToken ct)
        {
            var budget = Budget(route);
            var deadline = _time.GetUtcNow() + maxWait;

            while (true)
            {
                var now = _time.GetUtcNow();
                var wait = budget.TryTake(now);
                if (wait <= TimeSpan.Zero)
                    return null;

                if (now + wait > deadline)
                    return wait;

                await Task.Delay(wait, _time, ct);
            }
        }

        public void BlockFor(string route, TimeSpan duration) =>
            Budget(route).BlockUntil(_time.GetUtcNow() + duration);

        public void UpdateLimits(string route, string? header)
        {
            var limits = Parse(header);
            if (limits.Count > 0)
                Budget(route).ReplaceLimits(limits);
        }

        public IReadOnlyList<RiotRateWindow> LimitsOf(string route) => Budget(route).Limits;

        private RouteBudget Budget(string route) =>
            _routes.GetOrAdd(route, _ => new RouteBudget(DevelopmentKeyLimits));

        private static List<RiotRateWindow> Parse(string? header)
        {
            var limits = new List<RiotRateWindow>();
            if (string.IsNullOrWhiteSpace(header))
                return limits;

            foreach (var part in header.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
            {
                var pieces = part.Split(':');
                if (pieces.Length == 2
                    && int.TryParse(pieces[0], NumberStyles.None, CultureInfo.InvariantCulture, out var limit)
                    && int.TryParse(pieces[1], NumberStyles.None, CultureInfo.InvariantCulture, out var seconds)
                    && limit > 0 && seconds > 0)
                {
                    limits.Add(new RiotRateWindow(limit, TimeSpan.FromSeconds(seconds)));
                }
            }

            return limits;
        }

        private sealed class RouteBudget
        {
            private readonly object _sync = new();
            private readonly LinkedList<DateTimeOffset> _calls = new();
            private DateTimeOffset _blockedUntil = DateTimeOffset.MinValue;

            public RouteBudget(IReadOnlyList<RiotRateWindow> limits)
            {
                Limits = limits;
            }

            public IReadOnlyList<RiotRateWindow> Limits { get; private set; }

            public TimeSpan TryTake(DateTimeOffset now)
            {
                lock (_sync)
                {
                    if (now < _blockedUntil)
                        return _blockedUntil - now;

                    var longest = Limits.Max(window => window.Length);
                    while (_calls.First is { } oldest && oldest.Value <= now - longest)
                        _calls.RemoveFirst();

                    var wait = TimeSpan.Zero;
                    foreach (var window in Limits)
                    {
                        var start = now - window.Length;
                        var inWindow = _calls.Where(call => call > start).ToList();
                        if (inWindow.Count < window.Limit)
                            continue;

                        var freesAt = inWindow[inWindow.Count - window.Limit] + window.Length;
                        var windowWait = freesAt - now;
                        if (windowWait > wait)
                            wait = windowWait;
                    }

                    if (wait > TimeSpan.Zero)
                        return wait;

                    _calls.AddLast(now);
                    return TimeSpan.Zero;
                }
            }

            public void BlockUntil(DateTimeOffset until)
            {
                lock (_sync)
                {
                    if (until > _blockedUntil)
                        _blockedUntil = until;
                }
            }

            public void ReplaceLimits(IReadOnlyList<RiotRateWindow> limits)
            {
                lock (_sync)
                {
                    if (!limits.SequenceEqual(Limits))
                        Limits = limits;
                }
            }
        }
    }
}
