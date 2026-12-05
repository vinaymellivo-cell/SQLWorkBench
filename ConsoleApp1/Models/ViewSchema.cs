namespace ConsoleApp1;

public sealed class ViewSchema
{
    public string ViewName { get; set; } = string.Empty;
    public List<ColumnSchema> Columns { get; set; } = [];
    public string? Definition { get; set; }
    public string? CheckOption { get; set; }
    public bool IsUpdatable { get; set; }
}
