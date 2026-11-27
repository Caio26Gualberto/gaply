namespace Gaply.Application.Riot
{
    public static class RiotEndpoints
    {
        public static string AccountByRiotId(string gameName, string tagLine) =>
            $"/riot/account/v1/accounts/by-riot-id/{Uri.EscapeDataString(gameName)}/{Uri.EscapeDataString(tagLine)}";

        public static string AccountByPuuid(string puuid) =>
            $"/riot/account/v1/accounts/by-puuid/{Uri.EscapeDataString(puuid)}";

        public static string SummonerByPuuid(string puuid) =>
            $"/lol/summoner/v4/summoners/by-puuid/{Uri.EscapeDataString(puuid)}";

        public static string LeagueEntriesByPuuid(string puuid) =>
            $"/lol/league/v4/entries/by-puuid/{Uri.EscapeDataString(puuid)}";
    }
}
