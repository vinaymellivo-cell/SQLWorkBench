using System.Data.Common;
using System.Text;

namespace ConsoleApp1;

/// <summary>
/// Defines provider-specific connection, SQL syntax, value conversion, and schema query rules.
/// </summary>
public interface IDatabaseAdapter
{
    DatabaseProvider Provider { get; }

    DbConnection CreateConnection(string connectionString, string? databaseName = null);

    string? GetDefaultDatabaseName(string connectionString);

    string GetServerKey(string connectionString);

    bool IsSystemDatabase(string databaseName);

    string QuoteName(string identifier);

    string QuoteTableName(string tableName);

    string QualifyObjectName(string schemaName, string objectName);

    (string SchemaName, string ObjectName) SplitQualifiedName(string databaseName, string qualifiedName);

    void AddRowLimitSql(
        StringBuilder sql,
        IDictionary<string, object?> parameters,
        int? limit,
        int? offset,
        bool hasOrderBy);

    string BuildEmptyInsertClause();

    (int AffectedRows, long? InsertedId) ExecuteInsert(
        DbCommand command,
        TableSchema table);

    object? ConvertValueForColumn(object? value, ColumnSchema column);

    IReadOnlyList<string> GetColumnTypeOptions();

    IReadOnlyList<string> BuildTableColumnChangeSql(TableSchema table, TableColumnChange change);

    void SetConnectionReadOnly(DbConnection connection, DbTransaction? transaction);

    string ReadServerVersion(DbConnection connection);

    List<DatabaseSchema> ReadDatabases(DbConnection connection, bool includeSystemDatabases);

    DatabaseSchema ReadDatabaseHeader(DbConnection connection, string databaseName);

    string GetListTablesAndViewsSql(bool filterByTable);

    string GetListColumnsSql(bool filterByTable);

    string GetListConstraintsSql(bool filterByTable);

    string GetListIndexesSql(bool filterByTable);

    string GetListForeignKeysSql(bool filterByTable);

    string GetListViewsSql();

    string? ReadViewCreateStatement(DbConnection connection, string schemaName, string viewName, string? fallbackDefinition);

    string GetListRoutinesSql();

    string? ReadRoutineCreateStatement(DbConnection connection, RoutineSchema routine);

    string GetListRoutineParametersSql();

    string GetListTriggersSql();

    string? ReadTriggerCreateStatement(DbConnection connection, TriggerSchema trigger);

    bool IsUniqueIndexValue(object rawValue);
}
