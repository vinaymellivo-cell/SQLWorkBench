namespace ConsoleApp1;

public sealed class IndexSchema
{
    public string Name { get; set; } = string.Empty;
    public bool IsUnique { get; set; }
    public string IndexType { get; set; } = string.Empty;
    public List<string> Columns { get; set; } = [];
}
