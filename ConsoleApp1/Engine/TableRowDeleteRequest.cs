namespace ConsoleApp1;

public sealed class TableRowDeleteRequest
{
    public string? Connection { get; set; }
    public string? DatabaseName { get; set; }
    public string? TableName { get; set; }
    public Dictionary<string, object?> KeyValues { get; set; } = new(StringComparer.OrdinalIgnoreCase);
}
