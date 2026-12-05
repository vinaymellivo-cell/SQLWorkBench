namespace ConsoleApp1;

public sealed class TableStructureRequest
{
    public string? Connection { get; set; }
    public string? DatabaseName { get; set; }
    public string? TableName { get; set; }
    public List<TableColumnDefinitionRequest> Columns { get; set; } = [];
}
