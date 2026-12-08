namespace ConsoleApp1;

public sealed class TriggerSchema
{
    public string SchemaName { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string TableName { get; set; } = string.Empty;
    public string Timing { get; set; } = "AFTER";
    public string Event { get; set; } = "INSERT";
    public string? Definer { get; set; }
    public string? Statement { get; set; }
    public string? CreateSql { get; set; }
}
