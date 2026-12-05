namespace ConsoleApp1;

/// <summary>
/// Provides cached or live table and database schemas for any database provider.
/// </summary>
public interface ISchemaCache
{
    TableSchema GetTable(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        bool forceReload = false);

    DatabaseSchema GetDatabase(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        bool forceReload = false);

    void ClearCache(
        DatabaseProvider? provider = null,
        string? databaseName = null,
        string? tableName = null);
}
