namespace ConsoleApp1;

public enum ExportFormat
{
    Csv,
    Json,
    Xml
}

public enum ExportSource
{
    Table,
    Query
}

public enum JsonExportMode
{
    Array,
    Ndjson
}

public sealed class ExportRequest
{
    public string? Connection { get; set; }
    public string DatabaseName { get; set; } = string.Empty;
    public ExportSource Source { get; set; } = ExportSource.Table;
    public string? TableName { get; set; }
    public string? Sql { get; set; }
    public Dictionary<string, object?>? Parameters { get; set; }
    public ExportFormat Format { get; set; } = ExportFormat.Csv;
    public int? MaxRows { get; set; }

    // CSV options
    public string Delimiter { get; set; } = ",";
    public string QuoteChar { get; set; } = "\"";
    public bool IncludeHeaders { get; set; } = true;
    public string NullValue { get; set; } = string.Empty;
    public string LineEnding { get; set; } = "\r\n";

    // JSON options
    public bool PrettyPrint { get; set; } = true;
    public JsonExportMode JsonMode { get; set; } = JsonExportMode.Array;

    // XML options
    public string RootElement { get; set; } = "rows";
    public string RowElement { get; set; } = "row";
    public bool IncludeXmlDeclaration { get; set; } = true;
    public bool NullAsAttribute { get; set; } = true;
}

public sealed class ExportPreviewResult
{
    public bool Success { get; set; }
    public string? PreviewText { get; set; }
    public bool Truncated { get; set; }
    public int RowCount { get; set; }
    public string? Error { get; set; }
}
