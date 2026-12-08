namespace ConsoleApp1;

public sealed class TableStructureRequest
{
    public string? Connection { get; set; }
    public string? DatabaseName { get; set; }
    public string? TableName { get; set; }
    public string? NewTableName { get; set; }
    public string? TableComment { get; set; }
    public string? Engine { get; set; }
    public string? TableCollation { get; set; }
    public long? AutoIncrementValue { get; set; }
    public List<TableColumnDefinitionRequest> Columns { get; set; } = [];
}
