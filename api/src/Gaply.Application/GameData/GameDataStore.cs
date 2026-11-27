using Gaply.Application.GameData.Dtos;

namespace Gaply.Application.GameData
{
    public sealed class GameDataStore
    {
        private GameDataDto? _current;

        public SemaphoreSlim Gate { get; } = new(1, 1);

        public GameDataDto? Current => Volatile.Read(ref _current);

        public void Replace(GameDataDto data) => Volatile.Write(ref _current, data);
    }
}
