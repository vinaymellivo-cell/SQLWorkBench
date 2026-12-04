namespace ConsoleApp1;

public sealed class EngineRequest
{
    public string? Connection { get; set; }
    public string? DatabaseName { get; set; }
    public string? TableName { get; set; }
    public string? ColumnName { get; set; }
    public EngineOperation Operation { get; set; }
    public List<string>? Columns { get; set; }
    public Dictionary<string, object?>? Values { get; set; }
    public Dictionary<string, object?>? Criteria { get; set; }
    public List<QueryFilter>? Filters { get; set; }
    public List<OrderByClause>? OrderBy { get; set; }
    public int? Limit { get; set; }
    public int? Offset { get; set; }
    public bool DryRun { get; set; }
    public bool IncludeSystemDatabases { get; set; }
}
