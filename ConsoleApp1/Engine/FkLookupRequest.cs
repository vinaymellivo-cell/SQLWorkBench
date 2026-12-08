namespace ConsoleApp1;

public sealed class FkLookupRequest
{
    public string? Connection { get; set; }
    public string? DatabaseName { get; set; }
    public string? TableName { get; set; }
    public string? KeyColumn { get; set; }
    public string? KeyValue { get; set; }
    public string? Search { get; set; }
    public int Limit { get; set; } = 25;
}

public sealed class FkLookupItem
{
    public string KeyValue { get; set; } = string.Empty;
    public string DisplayLabel { get; set; } = string.Empty;
    public Dictionary<string, object?> Row { get; set; } = new(StringComparer.OrdinalIgnoreCase);
}

public sealed class FkLookupResult
{
    public bool Success { get; set; }
    public string? ErrorMessage { get; set; }
    public string TableName { get; set; } = string.Empty;
    public string KeyColumn { get; set; } = string.Empty;
    public List<string> DisplayColumns { get; set; } = [];
    public FkLookupItem? PeekRow { get; set; }
    public List<FkLookupItem> Items { get; set; } = [];
}
