namespace ConsoleApp1;

public sealed class DatabaseOperationResult
{
    public int AffectedRows { get; init; }
    public long? InsertedId { get; init; }
    public List<Dictionary<string, object?>>? Rows { get; init; }
    public GeneratedSqlCommand? GeneratedSql { get; init; }
}
