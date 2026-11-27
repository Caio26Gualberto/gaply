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

        public static string ActiveGameByPuuid(string puuid) =>
            $"/lol/spectator/v5/active-games/by-summoner/{Uri.EscapeDataString(puuid)}";

        public static string ChampionRotations() => "/lol/platform/v3/champion-rotations";

        public static string PlatformStatus() => "/lol/status/v4/platform-data";

        public static string ChallengerLeague(string queue) =>
            $"/lol/league/v4/challengerleagues/by-queue/{Uri.EscapeDataString(queue)}";

        public static string GrandmasterLeague(string queue) =>
            $"/lol/league/v4/grandmasterleagues/by-queue/{Uri.EscapeDataString(queue)}";

        public static string TopMasteriesByPuuid(string puuid, int count) =>
            $"/lol/champion-mastery/v4/champion-masteries/by-puuid/{Uri.EscapeDataString(puuid)}/top?count={count}";

        public static string MatchIdsByPuuid(string puuid, int start, int count, int? queueId) =>
            $"/lol/match/v5/matches/by-puuid/{Uri.EscapeDataString(puuid)}/ids?start={start}&count={count}"
            + (queueId is { } queue ? $"&queue={queue}" : string.Empty);

        public static string Match(string matchId) =>
            $"/lol/match/v5/matches/{Uri.EscapeDataString(matchId)}";

        public static string MatchTimeline(string matchId) =>
            $"/lol/match/v5/matches/{Uri.EscapeDataString(matchId)}/timeline";
    }
}
