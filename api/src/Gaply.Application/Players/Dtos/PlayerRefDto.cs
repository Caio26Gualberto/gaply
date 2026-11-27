namespace Gaply.Application.Players.Dtos
{
    public sealed record PlayerRefDto(int Id, string Puuid, string Region, DateTime RefreshedAt);

    public sealed record PlayerIdentityDto(string Puuid, string GameName, string TagLine, int ProfileIconId);
}
