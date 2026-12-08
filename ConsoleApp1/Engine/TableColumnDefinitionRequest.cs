namespace ConsoleApp1;

public sealed class TableColumnDefinitionRequest
{
    public string? OriginalName { get; set; }
    public string ColumnName { get; set; } = string.Empty;
    public string ColumnType { get; set; } = string.Empty;
    public bool IsNullable { get; set; }
    public string? LengthOrSet { get; set; }
    public bool IsUnsigned { get; set; }
    public bool Zerofill { get; set; }
    public string? DefaultMode { get; set; }
    public string? DefaultExpression { get; set; }
    public bool OnUpdateCurrentTimestamp { get; set; }
    public string? Comment { get; set; }
    public string? Collation { get; set; }
    public string? ComputedExpression { get; set; }
    public string? Virtuality { get; set; }
    public bool IsInvisible { get; set; }
}
