using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Configuration;
using Gaply.Application.Abstractions.Logging;
using Gaply.Application.Riot;
using Gaply.Application.Riot.Interfaces;

namespace Gaply.Infra.Data.Riot
{
    public partial class RiotClient : IRiotClient
    {
        public static readonly TimeSpan MaxBudgetWait = TimeSpan.FromSeconds(3);
        private static readonly TimeSpan DefaultRetryAfter = TimeSpan.FromSeconds(10);
        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        private readonly HttpClient _http;
        private readonly RiotRateLimiter _limiter;
        private readonly IApplicationLogger _logger;
        private readonly string? _apiKey;

        public RiotClient(
            HttpClient http,
            RiotRateLimiter limiter,
            IConfiguration config,
            IApplicationLoggerFactory loggerFactory)
        {
            _http = http;
            _limiter = limiter;
            _logger = loggerFactory.Create(LogContext.Riot);
            _apiKey = config["Riot:ApiKey"];
        }

        public bool IsConfigured => !string.IsNullOrWhiteSpace(_apiKey);

        public async Task<RiotResponse<T>> GetAsync<T>(string route, string path, CancellationToken ct = default)
        {
            if (!RouteFormat().IsMatch(route))
                throw new ArgumentException($"Roteamento da Riot inválido: {route}", nameof(route));
            if (!path.StartsWith('/'))
                throw new ArgumentException($"Caminho da Riot precisa começar com '/': {path}", nameof(path));

            if (!IsConfigured)
            {
                _logger.Warning(
                    eventName: "RIOT_KEY_MISSING",
                    message: "Riot:ApiKey is not configured; Riot call skipped",
                    extra: new { Route = route, Path = path });
                return RiotResponse<T>.Failed(ERiotCallStatus.KeyRejected);
            }

            var wait = await _limiter.AcquireAsync(route, MaxBudgetWait, ct);
            if (wait is { } budgetWait)
            {
                _logger.Warning(
                    eventName: "RIOT_BUDGET_EXHAUSTED",
                    message: "Riot rate budget exhausted for route",
                    extra: new { Route = route, Path = path, RetryAfterSeconds = Math.Ceiling(budgetWait.TotalSeconds) });
                return RiotResponse<T>.Failed(ERiotCallStatus.RateLimited, budgetWait);
            }

            using var request = new HttpRequestMessage(HttpMethod.Get, $"https://{route}.api.riotgames.com{path}");
            request.Headers.Add("X-Riot-Token", _apiKey);

            HttpResponseMessage response;
            try
            {
                response = await _http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            }
            catch (Exception ex) when (ex is HttpRequestException || (ex is TaskCanceledException && !ct.IsCancellationRequested))
            {
                _logger.Error(
                    eventName: "RIOT_UNAVAILABLE",
                    message: "Riot request failed before a response",
                    exception: ex,
                    extra: new { Route = route, Path = path });
                return RiotResponse<T>.Failed(ERiotCallStatus.Unavailable);
            }

            using (response)
            {
                _limiter.UpdateLimits(route, Header(response, "X-App-Rate-Limit"));

                switch (response.StatusCode)
                {
                    case HttpStatusCode.OK:
                        var data = await response.Content.ReadFromJsonAsync<T>(JsonOptions, ct);
                        return data is null
                            ? RiotResponse<T>.Failed(ERiotCallStatus.Unavailable)
                            : RiotResponse<T>.Ok(data);

                    case HttpStatusCode.NotFound:
                        return RiotResponse<T>.Failed(ERiotCallStatus.NotFound);

                    case HttpStatusCode.TooManyRequests:
                        var limitType = Header(response, "X-Rate-Limit-Type");
                        var retryAfter = RetryAfter(response);
                        if (!string.Equals(limitType, "service", StringComparison.OrdinalIgnoreCase))
                            _limiter.BlockFor(route, retryAfter);
                        _logger.Warning(
                            eventName: "RIOT_RATE_LIMITED",
                            message: "Riot answered 429",
                            extra: new { Route = route, Path = path, LimitType = limitType, RetryAfterSeconds = retryAfter.TotalSeconds });
                        return RiotResponse<T>.Failed(ERiotCallStatus.RateLimited, retryAfter);

                    case HttpStatusCode.Unauthorized:
                    case HttpStatusCode.Forbidden:
                        _logger.Error(
                            eventName: "RIOT_KEY_REJECTED",
                            message: "Riot rejected the API key (expired, revoked or endpoint not allowed)",
                            extra: new { Route = route, Path = path, Status = (int)response.StatusCode });
                        return RiotResponse<T>.Failed(ERiotCallStatus.KeyRejected);

                    default:
                        _logger.Error(
                            eventName: "RIOT_UNAVAILABLE",
                            message: "Riot answered an unexpected status",
                            extra: new { Route = route, Path = path, Status = (int)response.StatusCode });
                        return RiotResponse<T>.Failed(ERiotCallStatus.Unavailable);
                }
            }
        }

        private static string? Header(HttpResponseMessage response, string name) =>
            response.Headers.TryGetValues(name, out var values) ? values.FirstOrDefault() : null;

        private static TimeSpan RetryAfter(HttpResponseMessage response)
        {
            if (response.Headers.RetryAfter?.Delta is { } delta && delta > TimeSpan.Zero)
                return delta;

            var raw = Header(response, "Retry-After");
            return int.TryParse(raw, NumberStyles.None, CultureInfo.InvariantCulture, out var seconds) && seconds > 0
                ? TimeSpan.FromSeconds(seconds)
                : DefaultRetryAfter;
        }

        [GeneratedRegex("^[a-z0-9]{2,10}$")]
        private static partial Regex RouteFormat();
    }
}
