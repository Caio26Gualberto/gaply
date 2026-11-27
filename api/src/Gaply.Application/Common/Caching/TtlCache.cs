using System.Collections.Concurrent;

namespace Gaply.Application.Common.Caching
{
    public sealed class TtlCache
    {
        private const int SweepEvery = 256;
        private readonly ConcurrentDictionary<string, Entry> _entries = new(StringComparer.Ordinal);
        private int _writes;

        public bool TryGet<T>(string key, out T? value)
        {
            if (_entries.TryGetValue(key, out var entry) && entry.ExpiresAt > DateTime.UtcNow && entry.Value is T or null)
            {
                value = (T?)entry.Value;
                return true;
            }

            value = default;
            return false;
        }

        public void Set<T>(string key, T? value, TimeSpan ttl)
        {
            _entries[key] = new Entry(value, DateTime.UtcNow + ttl);
            if (Interlocked.Increment(ref _writes) % SweepEvery == 0)
                Sweep();
        }

        private void Sweep()
        {
            var now = DateTime.UtcNow;
            foreach (var pair in _entries)
            {
                if (pair.Value.ExpiresAt <= now)
                    _entries.TryRemove(pair.Key, out _);
            }
        }

        private sealed record Entry(object? Value, DateTime ExpiresAt);
    }
}
