using System.Globalization;
using System.Net.Http.Json;
using System.Text.Json;
using Gaply.Application.GameData.Dtos;
using Gaply.Application.GameData.Interfaces;

namespace Gaply.Infra.Data.Riot
{
    public class DataDragonSource : IGameDataSource
    {
        public const string Host = "https://ddragon.leagueoflegends.com";
        private const string Locale = "en_US";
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
            await Task.WhenAll(championsTask, spellsTask, runesTask);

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

            return new GameDataDto(version, championMap, spellMap, runeMap);
        }

        private sealed record DataFile<T>(Dictionary<string, T> Data);

        private sealed record ChampionEntry(string Id, string Key, string Name, string[]? Tags);

        private sealed record SpellEntry(string Id, string Key);

        private sealed record RuneEntry(int Id, string Icon);

        private sealed record RuneSlotEntry(RuneEntry[] Runes);

        private sealed record RuneStyleEntry(int Id, string Icon, RuneSlotEntry[] Slots);
    }
}
