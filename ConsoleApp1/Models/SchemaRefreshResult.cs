namespace ConsoleApp1;

public sealed class SchemaRefreshResult<T>
{
    public required T Current { get; init; }
    public required string SnapshotPath { get; init; }
    public bool IsInitialBaseline { get; init; }
    public bool HasChanges { get; init; }
}
