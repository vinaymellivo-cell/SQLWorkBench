namespace ConsoleApp1;

public sealed class TableSchema
{
    public string TableName { get; set; } = string.Empty;
    public string TableType { get; set; } = "BASE TABLE";
    public string? Engine { get; set; }
    public string? Comment { get; set; }
    public List<ColumnSchema> Columns { get; set; } = [];
    public string PrimaryKey { get; set; } = string.Empty;
    public string ForeignKey { get; set; } = string.Empty;
    public List<IndexSchema> Indexes { get; set; } = [];
    public List<ConstraintSchema> Constraints { get; set; } = [];
}
