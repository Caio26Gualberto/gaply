namespace Gaply.Application.GameData.Dtos
{
    public sealed record ChampionDataDto(int Id, string Key, string Name, IReadOnlyList<string> Tags);

    public sealed record ItemDataDto(int Id, string Name, int Gold, IReadOnlyList<string> Stats, string Effect);

    public sealed record GameDataDto(
        string Version,
        IReadOnlyDictionary<int, ChampionDataDto> Champions,
        IReadOnlyDictionary<int, string> SummonerSpellKeys,
        IReadOnlyDictionary<int, string> RuneIcons,
        IReadOnlyDictionary<string, IReadOnlyDictionary<int, ItemDataDto>> ItemsByLocale);
}
