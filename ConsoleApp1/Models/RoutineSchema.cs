namespace ConsoleApp1;

public sealed class RoutineSchema
{
    public string SchemaName { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string SpecificName { get; set; } = string.Empty;
    public string RoutineType { get; set; } = string.Empty;
    public string? ReturnType { get; set; }
    public string? Definition { get; set; }
    public List<RoutineParameterSchema> Parameters { get; set; } = [];
}

public sealed class RoutineParameterSchema
{
    public int OrdinalPosition { get; set; }
    public string Name { get; set; } = string.Empty;
    public string DataType { get; set; } = string.Empty;
    public string Mode { get; set; } = string.Empty;
}
