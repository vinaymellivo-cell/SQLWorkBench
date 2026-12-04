namespace ConsoleApp1;

public sealed class ConstraintSchema
{
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public List<string> Columns { get; set; } = [];
    public string? ReferencedDatabase { get; set; }
    public string? ReferencedTable { get; set; }
    public List<string> ReferencedColumns { get; set; } = [];
}
