namespace Gaply.Application.Common.Concurrency
{
    public sealed class KeyedLocks
    {
        private const int StripeCount = 128;
        private readonly SemaphoreSlim[] _stripes =
            Enumerable.Range(0, StripeCount).Select(_ => new SemaphoreSlim(1, 1)).ToArray();

        public async Task<IDisposable> AcquireAsync(string key, CancellationToken ct = default)
        {
            var stripe = _stripes[(int)((uint)StringComparer.Ordinal.GetHashCode(key) % StripeCount)];
            await stripe.WaitAsync(ct);
            return new Releaser(stripe);
        }

        private sealed class Releaser(SemaphoreSlim stripe) : IDisposable
        {
            private int _released;

            public void Dispose()
            {
                if (Interlocked.Exchange(ref _released, 1) == 0)
                    stripe.Release();
            }
        }
    }
}
