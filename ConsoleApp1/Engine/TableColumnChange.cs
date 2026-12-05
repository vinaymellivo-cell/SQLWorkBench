namespace ConsoleApp1;

public enum TableColumnChangeKind
{
    Add,
    Rename,
    Modify,
    Drop
}

public sealed record TableColumnChange(
    TableColumnChangeKind Kind,
    string? OriginalName,
    string ColumnName,
    string ColumnType,
    bool IsNullable);
