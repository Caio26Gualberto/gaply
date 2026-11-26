namespace Gaply.Application.Abstractions.Logging
{
    public interface IApplicationLogWriter
    {
        void Write(ApplicationLogEntry entry);
    }
}
