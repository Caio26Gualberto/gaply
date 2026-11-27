namespace Gaply.Application.Champions.Dtos
{
    public sealed record RotationChampionDto(string ChampionKey, string ChampionName);

    public sealed record ChampionRotationDto(IReadOnlyList<RotationChampionDto> Champions);
}
