namespace ConsoleApp1;

public sealed class QueryFilter
{
    public string Column { get; set; } = string.Empty;
    public FilterOperator Operator { get; set; } = FilterOperator.Eq;
    public object? Value { get; set; }
}
