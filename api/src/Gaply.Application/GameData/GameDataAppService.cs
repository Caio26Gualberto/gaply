using Gaply.Application.Abstractions.Logging;
using Gaply.Application.GameData.Dtos;
using Gaply.Application.GameData.Interfaces;
using Gaply.Application.Response;

namespace Gaply.Application.GameData
{
    public class GameDataAppService : IGameDataAppService
    {
        private const string DefaultItemLanguage = "pt-BR";

        private readonly GameDataStore _store;
        private readonly IGameDataSource _source;
        private readonly IApplicationLogger _logger;

        public GameDataAppService(GameDataStore store, IGameDataSource source, IApplicationLoggerFactory loggerFactory)
        {
            _store = store;
            _source = source;
            _logger = loggerFactory.Create(LogContext.GameData);
        }

        public async Task<GameDataDto> GetAsync(CancellationToken ct = default)
        {
            var current = _store.Current;
            if (current is not null)
                return current;

            await RefreshAsync(ct);
            return _store.Current
                ?? throw new InvalidOperationException("Dados estáticos do Data Dragon não carregados.");
        }

        public async Task<Result<ItemDataDto>> GetItem(int itemId, string? language, CancellationToken ct = default)
        {
            var data = await GetAsync(ct);
            var items = language is not null && data.ItemsByLocale.TryGetValue(language, out var localized)
                ? localized
                : data.ItemsByLocale.GetValueOrDefault(DefaultItemLanguage);

            return items is not null && items.TryGetValue(itemId, out var item)
                ? Result<ItemDataDto>.Ok(item, "ITEM_DATA_FOUND", "Item found")
                : Result<ItemDataDto>.Fail(new Error("ITEM_DATA_NOT_FOUND", "Unknown item", ErrorType.NotFound));
        }

        public async Task<string> RefreshAsync(CancellationToken ct = default)
        {
            _logger.SetOperation("RefreshGameData");

            await _store.Gate.WaitAsync(ct);
            try
            {
                var latest = await _source.GetLatestVersionAsync(ct);
                var current = _store.Current;
                if (current?.Version == latest)
                    return latest;

                var data = await _source.GetAsync(latest, ct);
                _store.Replace(data);

                _logger.Info(
                    eventName: "GAME_DATA_REFRESHED",
                    message: "Data Dragon static data loaded",
                    extra: new
                    {
                        PreviousVersion = current?.Version,
                        data.Version,
                        Champions = data.Champions.Count,
                        SummonerSpells = data.SummonerSpellKeys.Count,
                        Runes = data.RuneIcons.Count,
                        Items = data.ItemsByLocale.Values.FirstOrDefault()?.Count ?? 0
                    });

                return latest;
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.Error(
                    eventName: "GAME_DATA_REFRESH_FAILED",
                    message: "Could not load Data Dragon static data",
                    exception: ex,
                    extra: new { CurrentVersion = _store.Current?.Version });
                throw;
            }
            finally
            {
                _store.Gate.Release();
            }
        }
    }
}
