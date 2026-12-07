namespace ConsoleApp1;

public sealed class SqlQueryRequest
{
    public string? Connection { get; set; }
    public string? DatabaseName { get; set; }
    public string Sql { get; set; } = string.Empty;
    public Dictionary<string, object?> Parameters { get; set; } = [];
    public string? QueryId { get; set; }
}

public sealed class SqlCancelRequest
{
    public string? QueryId { get; set; }
}
