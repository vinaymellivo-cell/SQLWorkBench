namespace ConsoleApp1;

public sealed class TableColumnDefinitionRequest
{
    public string? OriginalName { get; set; }
    public string ColumnName { get; set; } = string.Empty;
    public string ColumnType { get; set; } = string.Empty;
    public bool IsNullable { get; set; }
}
