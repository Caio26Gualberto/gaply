namespace Gaply.Application.Response
{
    public class Error
    {
        public string Code { get; }
        public string Message { get; }
        public ErrorType Type { get; }
        public int? RetryAfterSeconds { get; }

        public Error(string code, string message, ErrorType type, int? retryAfterSeconds = null)
        {
            Code = code;
            Message = message;
            Type = type;
            RetryAfterSeconds = retryAfterSeconds;
        }
    }
}
