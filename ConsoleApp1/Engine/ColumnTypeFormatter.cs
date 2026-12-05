namespace ConsoleApp1;

internal static class ColumnTypeFormatter
{
    public static string Format(ColumnSchema column)
    {
        string type = string.IsNullOrWhiteSpace(column.ColumnType) ? column.DataType : column.ColumnType;
        if (type.Contains('(')) return type;

        string normalized = type.ToLowerInvariant();
        if (normalized is "char" or "nchar" or "varchar" or "nvarchar" or "character" or "character varying" or "binary" or "varbinary")
        {
            if (column.Length > 0) return $"{type}({column.Length})";
            if (column.Length == -1 && (normalized is "varchar" or "nvarchar" or "varbinary")) return $"{type}(max)";
        }

        if ((normalized is "decimal" or "numeric") && column.Precision > 0)
        {
            return $"{type}({column.Precision},{column.Scale})";
        }

        return type;
    }
}
