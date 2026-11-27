namespace Gaply.Application.Riot
{
    public sealed record RiotRegion(string Code, string Platform, string RegionalRoute, string AccountRoute);

    public static class RiotRegions
    {
        public static readonly IReadOnlyList<RiotRegion> All =
        [
            new("br", "br1", "americas", "americas"),
            new("na", "na1", "americas", "americas"),
            new("lan", "la1", "americas", "americas"),
            new("las", "la2", "americas", "americas"),
            new("euw", "euw1", "europe", "europe"),
            new("eune", "eun1", "europe", "europe"),
            new("tr", "tr1", "europe", "europe"),
            new("ru", "ru", "europe", "europe"),
            new("me", "me1", "europe", "europe"),
            new("kr", "kr", "asia", "asia"),
            new("jp", "jp1", "asia", "asia"),
            new("oce", "oc1", "sea", "asia"),
            new("sea", "sg2", "sea", "asia"),
            new("tw", "tw2", "sea", "asia"),
            new("vn", "vn2", "sea", "asia"),
        ];

        private static readonly Dictionary<string, RiotRegion> ByCode =
            All.ToDictionary(region => region.Code, StringComparer.OrdinalIgnoreCase);

        private static readonly Dictionary<string, RiotRegion> ByPlatform =
            All.ToDictionary(region => region.Platform, StringComparer.OrdinalIgnoreCase);

        public static RiotRegion? FindByCode(string? code) =>
            code is not null && ByCode.TryGetValue(code, out var region) ? region : null;

        public static RiotRegion? FindByPlatform(string? platform) =>
            platform is not null && ByPlatform.TryGetValue(platform, out var region) ? region : null;
    }
}
