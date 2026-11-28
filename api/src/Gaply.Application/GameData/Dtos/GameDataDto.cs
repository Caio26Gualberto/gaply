namespace Gaply.Application.GameData.Dtos
{
    public sealed record ChampionDataDto(int Id, string Key, string Name, IReadOnlyList<string> Tags);

    public sealed record ItemDataDto(
        int Id,
        string Name,
        int Gold,
        IReadOnlyList<string> Stats,
        string Effect,
        int RecipeGold,
        int SellGold,
        bool Purchasable,
        IReadOnlyList<int> From,
        IReadOnlyList<int> Into,
        IReadOnlyList<string> Tags,
        IReadOnlyList<int> Maps);

    public sealed record ItemRefDto(int Id, string Name, int Gold);

    public sealed record ItemPartDto(int Id, string Name, int Gold, IReadOnlyList<ItemPartDto> Parts);

    public sealed record ItemPageDto(ItemDataDto Item, IReadOnlyList<ItemPartDto> Parts, IReadOnlyList<ItemRefDto> Into);

    public sealed record GameDataDto(
        string Version,
        IReadOnlyDictionary<int, ChampionDataDto> Champions,
        IReadOnlyDictionary<int, string> SummonerSpellKeys,
        IReadOnlyDictionary<int, string> RuneIcons,
        IReadOnlyDictionary<string, IReadOnlyDictionary<int, ItemDataDto>> ItemsByLocale);
}
