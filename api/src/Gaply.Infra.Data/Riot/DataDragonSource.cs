using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using Gaply.Application.GameData.Dtos;
using Gaply.Application.GameData.Interfaces;

namespace Gaply.Infra.Data.Riot
{
    public partial class DataDragonSource : IGameDataSource
    {
        public const string Host = "https://ddragon.leagueoflegends.com";
        private const string Locale = "en_US";
        public static readonly IReadOnlyDictionary<string, string> ItemLocales = new Dictionary<string, string>
        {
            ["pt-BR"] = "pt_BR",
            ["en-US"] = "en_US",
        };
        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        private readonly HttpClient _http;

        public DataDragonSource(HttpClient http)
        {
            _http = http;
        }

        public async Task<string> GetLatestVersionAsync(CancellationToken ct = default)
        {
            var versions = await _http.GetFromJsonAsync<string[]>($"{Host}/api/versions.json", JsonOptions, ct);
            return versions is { Length: > 0 } && !string.IsNullOrWhiteSpace(versions[0])
                ? versions[0]
                : throw new InvalidOperationException("Data Dragon devolveu a lista de versões vazia.");
        }

        public async Task<GameDataDto> GetAsync(string version, CancellationToken ct = default)
        {
            var baseUrl = $"{Host}/cdn/{Uri.EscapeDataString(version)}/data/{Locale}";

            var championsTask = _http.GetFromJsonAsync<DataFile<ChampionEntry>>($"{baseUrl}/champion.json", JsonOptions, ct);
            var spellsTask = _http.GetFromJsonAsync<DataFile<SpellEntry>>($"{baseUrl}/summoner.json", JsonOptions, ct);
            var runesTask = _http.GetFromJsonAsync<RuneStyleEntry[]>($"{baseUrl}/runesReforged.json", JsonOptions, ct);
            var itemTasks = ItemLocales.ToDictionary(
                pair => pair.Key,
                pair => _http.GetFromJsonAsync<DataFile<ItemEntry>>(
                    $"{Host}/cdn/{Uri.EscapeDataString(version)}/data/{pair.Value}/item.json", JsonOptions, ct));
            await Task.WhenAll(championsTask, spellsTask, runesTask, Task.WhenAll(itemTasks.Values));

            var champions = (await championsTask)?.Data
                ?? throw new InvalidOperationException("Data Dragon devolveu champion.json vazio.");
            var spells = (await spellsTask)?.Data
                ?? throw new InvalidOperationException("Data Dragon devolveu summoner.json vazio.");
            var styles = await runesTask
                ?? throw new InvalidOperationException("Data Dragon devolveu runesReforged.json vazio.");

            var championMap = new Dictionary<int, ChampionDataDto>();
            foreach (var champion in champions.Values)
            {
                if (int.TryParse(champion.Key, NumberStyles.None, CultureInfo.InvariantCulture, out var id))
                    championMap[id] = new ChampionDataDto(id, champion.Id, champion.Name, champion.Tags ?? []);
            }

            var spellMap = new Dictionary<int, string>();
            foreach (var spell in spells.Values)
            {
                if (int.TryParse(spell.Key, NumberStyles.None, CultureInfo.InvariantCulture, out var id))
                    spellMap[id] = spell.Id;
            }

            var runeMap = new Dictionary<int, string>();
            foreach (var style in styles)
            {
                runeMap[style.Id] = style.Icon;
                foreach (var slot in style.Slots)
                {
                    foreach (var rune in slot.Runes)
                        runeMap[rune.Id] = rune.Icon;
                }
            }

            var itemsByLocale = new Dictionary<string, IReadOnlyDictionary<int, ItemDataDto>>();
            foreach (var (language, task) in itemTasks)
            {
                var items = (await task)?.Data
                    ?? throw new InvalidOperationException($"Data Dragon devolveu item.json vazio ({language}).");
                var map = new Dictionary<int, ItemDataDto>();
                foreach (var (key, item) in items)
                {
                    if (int.TryParse(key, NumberStyles.None, CultureInfo.InvariantCulture, out var id))
                        map[id] = ToItem(id, item);
                }
                itemsByLocale[language] = map;
            }

            return new GameDataDto(version, championMap, spellMap, runeMap, itemsByLocale);
        }

        private static ItemDataDto ToItem(int id, ItemEntry item)
        {
            var description = item.Description ?? string.Empty;
            var statsMatch = StatsBlock().Match(description);
            var stats = statsMatch.Success
                ? LineBreak().Split(statsMatch.Groups[1].Value).Select(Clean).Where(line => line.Length > 0).ToList()
                : [];
            var effectHtml = statsMatch.Success ? description.Remove(statsMatch.Index, statsMatch.Length) : description;
            var effect = ExtraBreaks().Replace(Clean(LineBreak().Replace(effectHtml, "\n"), keepBreaks: true), "\n\n").Trim();
            return new ItemDataDto(
                id,
                item.Name ?? string.Empty,
                item.Gold?.Total ?? 0,
                stats,
                effect,
                item.Gold?.Base ?? 0,
                item.Gold?.Sell ?? 0,
                item.Gold?.Purchasable ?? false,
                Ids(item.From),
                Ids(item.Into),
                item.Tags ?? [],
                Ids((item.Maps ?? []).Where(map => map.Value).Select(map => map.Key).ToArray()).Order().ToList());
        }

        private static IReadOnlyList<int> Ids(string[]? keys) =>
            (keys ?? [])
                .Select(key => int.TryParse(key, NumberStyles.None, CultureInfo.InvariantCulture, out var value) ? value : 0)
                .Where(value => value > 0)
                .ToList();

        private static string Clean(string html) => Clean(html, keepBreaks: false);

        private static string Clean(string html, bool keepBreaks)
        {
            var text = WebUtility.HtmlDecode(Tag().Replace(html, string.Empty));
            text = keepBreaks
                ? string.Join("\n", text.Split('\n').Select(line => Spaces().Replace(line, " ").Trim()))
                : Spaces().Replace(text, " ");
            return text.Trim();
        }

        [GeneratedRegex("<stats>(.*?)</stats>", RegexOptions.Singleline | RegexOptions.IgnoreCase)]
        private static partial Regex StatsBlock();

        [GeneratedRegex("<br\\s*/?>", RegexOptions.IgnoreCase)]
        private static partial Regex LineBreak();

        [GeneratedRegex("<[^>]+>")]
        private static partial Regex Tag();

        [GeneratedRegex("[ \\t]+")]
        private static partial Regex Spaces();

        [GeneratedRegex("\\n{3,}")]
        private static partial Regex ExtraBreaks();

        private sealed record DataFile<T>(Dictionary<string, T> Data);

        private sealed record ChampionEntry(string Id, string Key, string Name, string[]? Tags);

        private sealed record SpellEntry(string Id, string Key);

        private sealed record ItemGold(int Base, int Total, int Sell, bool Purchasable);

        private sealed record ItemEntry(
            string? Name,
            string? Description,
            ItemGold? Gold,
            string[]? From,
            string[]? Into,
            string[]? Tags,
            Dictionary<string, bool>? Maps);

        private sealed record RuneEntry(int Id, string Icon);

        private sealed record RuneSlotEntry(RuneEntry[] Runes);

        private sealed record RuneStyleEntry(int Id, string Icon, RuneSlotEntry[] Slots);
    }
}
