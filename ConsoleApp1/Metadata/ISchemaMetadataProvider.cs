namespace ConsoleApp1;

public interface ISchemaMetadataProvider
{
    TableSchema GetTableSchema(
        string connectionString,
        string databaseName,
        string tableName,
        bool forceRefresh = false);

    DatabaseSchema GetDatabaseSchema(
        string connectionString,
        string databaseName,
        bool forceRefresh = false);

    void Invalidate(string? databaseName = null, string? tableName = null);
}
