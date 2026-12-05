namespace ConsoleApp1;

public sealed class TableRowUpdateRequest
{
    public string? Connection { get; set; }
    public string? DatabaseName { get; set; }
    public string? TableName { get; set; }
    public Dictionary<string, object?> KeyValues { get; set; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, object?> OriginalValues { get; set; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, object?> Values { get; set; } = new(StringComparer.OrdinalIgnoreCase);
}
