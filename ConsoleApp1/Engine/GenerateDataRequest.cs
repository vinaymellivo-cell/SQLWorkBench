namespace ConsoleApp1;

public sealed class GenerateDataRequest
{
    public string? Connection { get; set; }
    public string DatabaseName { get; set; } = string.Empty;
    public string TableName { get; set; } = string.Empty;
    public int RowCount { get; set; } = 100;
    public int NullPercent { get; set; } = 10;
    public bool DryRun { get; set; }
    public int? Seed { get; set; }
}

public sealed class GenerateDataResult
{
    public bool Success { get; set; }
    public bool DryRun { get; set; }
    public int RowsInserted { get; set; }
    public List<string> SkippedComputedColumns { get; set; } = [];
    public List<string> SkippedIdentityColumns { get; set; } = [];
    public List<string> Warnings { get; set; } = [];
    public string? SampleSql { get; set; }
    public long DurationMs { get; set; }
    public string? Error { get; set; }
}
