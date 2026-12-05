namespace ConsoleApp1;

public sealed class EngineResult
{
    public bool Success { get; init; }
    public EngineOperation Operation { get; init; }
    public bool DryRun { get; init; }
    public int? AffectedRows { get; init; }
    public long? InsertedId { get; init; }
    public List<Dictionary<string, object?>>? Rows { get; init; }
    public object? Schema { get; init; }
    public bool? HasChanges { get; init; }
    public bool? IsInitialBaseline { get; init; }
    public bool? IsTruncated { get; init; }
    public string? SnapshotPath { get; init; }
    public GeneratedSqlCommand? GeneratedSql { get; init; }
    public string? Error { get; init; }
    public IReadOnlyList<string>? SupportedColumnTypes { get; init; }

    public static EngineResult Fail(EngineOperation operation, string error, bool dryRun = false)
    {
        return new EngineResult
        {
            Success = false,
            Operation = operation,
            DryRun = dryRun,
            Error = error
        };
    }
}
