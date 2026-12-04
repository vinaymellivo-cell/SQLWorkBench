namespace ConsoleApp1;

public sealed class ColumnSchema
{
    public string ColumnName { get; set; } = string.Empty;
    public int OrdinalPosition { get; set; }
    public string DataType { get; set; } = string.Empty;
    public string ColumnType { get; set; } = string.Empty;
    public long Length { get; set; }
    public int Precision { get; set; }
    public int Scale { get; set; }
    public bool IsNullable { get; set; }
    public string? DefaultValue { get; set; }
    public bool IsPrimaryKey { get; set; }
    public bool IsForeignKey { get; set; }
    public string? ForeignKeyTable { get; set; }
    public string? ForeignKeyColumn { get; set; }
    public bool IsUnique { get; set; }
    public bool IsIdentity { get; set; }
    public bool IsComputed { get; set; }
    public string? ComputedDefinition { get; set; }
    public string? Collation { get; set; }
    public string? Comment { get; set; }
}
