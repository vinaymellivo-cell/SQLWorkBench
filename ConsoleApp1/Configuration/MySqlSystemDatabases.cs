namespace ConsoleApp1;

internal static class MySqlSystemDatabases
{
    public static readonly IReadOnlySet<string> Names = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "information_schema",
        "mysql",
        "performance_schema",
        "sys"
    };

    public static bool Contains(string databaseName) => Names.Contains(databaseName);
}
