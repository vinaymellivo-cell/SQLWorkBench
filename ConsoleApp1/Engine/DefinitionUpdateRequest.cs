namespace ConsoleApp1;

public sealed class DefinitionUpdateRequest
{
    public string? Connection { get; set; }
    public string? DatabaseName { get; set; }
    public string ObjectType { get; set; } = string.Empty;
    public string SchemaName { get; set; } = string.Empty;
    public string ObjectName { get; set; } = string.Empty;
    public string? SpecificName { get; set; }
    public string Sql { get; set; } = string.Empty;
}

public sealed class DefinitionUpdateResult
{
    public bool Success { get; init; }
    public bool Applied { get; init; }
    public string? Error { get; init; }
    public DatabaseSchema? Schema { get; init; }
}
