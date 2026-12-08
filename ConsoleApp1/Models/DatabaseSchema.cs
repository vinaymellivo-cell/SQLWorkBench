namespace ConsoleApp1;

public sealed class DatabaseSchema
{
    public string DatabaseName { get; set; } = string.Empty;
    public string? DefaultCharacterSet { get; set; }
    public string? DefaultCollation { get; set; }
    public List<TableSchema> Tables { get; set; } = [];
    public List<ViewSchema> Views { get; set; } = [];
    public List<RoutineSchema> Procedures { get; set; } = [];
    public List<RoutineSchema> Functions { get; set; } = [];
    public List<TriggerSchema> Triggers { get; set; } = [];
}
