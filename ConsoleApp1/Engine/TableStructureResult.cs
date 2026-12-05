namespace ConsoleApp1;

public sealed class TableStructureResult
{
    public bool Success { get; init; }
    public bool Applied { get; init; }
    public string? Sql { get; init; }
    public int AppliedStatements { get; init; }
    public string? Error { get; init; }
    public List<string> Changes { get; init; } = [];
    public TableSchema? Schema { get; init; }
}
