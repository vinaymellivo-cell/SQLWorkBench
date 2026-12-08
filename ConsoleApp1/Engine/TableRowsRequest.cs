namespace ConsoleApp1;

public sealed class TableRowsRequest
{
    public string? Connection { get; set; }
    public string? DatabaseName { get; set; }
    public string? TableName { get; set; }
    public int Limit { get; set; } = 101;
    public int Offset { get; set; }
    public List<QueryFilter>? Filters { get; set; }
}
