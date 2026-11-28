using Gaply.Application.Abstractions.Logging;
using Gaply.Application.GameData.Dtos;
using Gaply.Application.GameData.Interfaces;
using Gaply.Application.Response;

namespace Gaply.Application.GameData
{
    public class GameDataAppService : IGameDataAppService
    {
        private const string DefaultItemLanguage = "pt-BR";
        private const int MaxPartDepth = 3;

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
            var items = await ItemsFor(language, ct);
            return items is not null && items.TryGetValue(itemId, out var item)
                ? Result<ItemDataDto>.Ok(item, "ITEM_DATA_FOUND", "Item found")
                : Result<ItemDataDto>.Fail(ItemNotFound());
        }

        public async Task<Result<ItemPageDto>> GetItemPage(int itemId, string? language, CancellationToken ct = default)
        {
            var items = await ItemsFor(language, ct);
            if (items is null || !items.TryGetValue(itemId, out var item))
                return Result<ItemPageDto>.Fail(ItemNotFound());

            var into = item.Into
                .Select(id => items.GetValueOrDefault(id))
                .OfType<ItemDataDto>()
                .Where(candidate => candidate.Purchasable && candidate.Maps.Intersect(item.Maps).Any())
                .GroupBy(candidate => candidate.Name)
                .Select(group => group.OrderBy(candidate => candidate.Id).First())
                .OrderBy(candidate => candidate.Gold)
                .ThenBy(candidate => candidate.Id)
                .Select(candidate => new ItemRefDto(candidate.Id, candidate.Name, candidate.Gold))
                .ToList();

            var page = new ItemPageDto(item, Parts(items, item, 0), into);
            return Result<ItemPageDto>.Ok(page, "ITEM_PAGE_FOUND", "Item page found");
        }

        private static IReadOnlyList<ItemPartDto> Parts(IReadOnlyDictionary<int, ItemDataDto> items, ItemDataDto item, int depth) =>
            depth >= MaxPartDepth
                ? []
                : item.From
                    .Select(id => items.GetValueOrDefault(id))
                    .OfType<ItemDataDto>()
                    .Select(part => new ItemPartDto(part.Id, part.Name, part.Gold, Parts(items, part, depth + 1)))
                    .ToList();

        private async Task<IReadOnlyDictionary<int, ItemDataDto>?> ItemsFor(string? language, CancellationToken ct)
        {
            var data = await GetAsync(ct);
            return language is not null && data.ItemsByLocale.TryGetValue(language, out var localized)
                ? localized
                : data.ItemsByLocale.GetValueOrDefault(DefaultItemLanguage);
        }

        private static Error ItemNotFound() => new("ITEM_DATA_NOT_FOUND", "Unknown item", ErrorType.NotFound);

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
