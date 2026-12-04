namespace ConsoleApp1;

public sealed class TableDetailsRequest
{
    public string? Connection { get; set; }
    public string DatabaseName { get; set; } = string.Empty;
    public string? SchemaName { get; set; }
    public string TableName { get; set; } = string.Empty;
}
