namespace ConsoleApp1;

public enum ImportFormat
{
    Csv,
    Json,
    Sql
}

public enum DuplicateHandlingMode
{
    Insert,
    Ignore,
    ReplaceOrUpsert
}

public sealed class ImportDataRequest
{
    public string? Connection { get; set; }
    public string DatabaseName { get; set; } = string.Empty;
    public string TableName { get; set; } = string.Empty;
    public ImportFormat Format { get; set; } = ImportFormat.Csv;
    public string EncodingName { get; set; } = "utf-8";

    // CSV options
    public int IgnoreFirstLines { get; set; } = 1;
    public bool UseHeaderMapping { get; set; } = true;
    public string Delimiter { get; set; } = ",";
    public string QuoteChar { get; set; } = "\"";
    public string EscapeChar { get; set; } = "\"";
    public string LineEnding { get; set; } = "auto";
    public string NullText { get; set; } = string.Empty;
    public bool LocalFormattedNumbers { get; set; }

    // JSON options
    public string JsonMode { get; set; } = "Auto";

    // SQL options
    public bool ContinueOnError { get; set; }
    public bool UseTransaction { get; set; }

    // Destination & Duplicate handling
    public List<string> TargetColumns { get; set; } = [];
    public bool TruncateBeforeImport { get; set; }
    public DuplicateHandlingMode DuplicateMode { get; set; } = DuplicateHandlingMode.Insert;
    public bool LowPriority { get; set; }
    public bool DryRunPreview { get; set; }
}

public sealed class ImportDataResult
{
    public bool Success { get; set; }
    public int RowsImported { get; set; }
    public int RowsSkipped { get; set; }
    public int FailedRows { get; set; }
    public long DurationMs { get; set; }
    public bool HasSchemaChanges { get; set; }
    public List<string> Warnings { get; set; } = [];
    public List<string> PreviewColumns { get; set; } = [];
    public List<List<string?>> PreviewRows { get; set; } = [];
    public string? SampleSql { get; set; }
    public string? Error { get; set; }
}
