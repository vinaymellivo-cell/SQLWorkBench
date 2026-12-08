using System.Data.Common;
using System.Globalization;
using System.Text;

namespace ConsoleApp1;

/// <summary>
/// Shared helper logic for database adapters so date/time parsing, identifier quoting, and parameter setup stay DRY.
/// </summary>
internal abstract class DatabaseAdapterBase : IDatabaseAdapter
{
    public abstract DatabaseProvider Provider { get; }

    public abstract DbConnection CreateConnection(string connectionString, string? databaseName = null);

    public abstract string? GetDefaultDatabaseName(string connectionString);

    public abstract string GetServerKey(string connectionString);

    public abstract bool IsSystemDatabase(string databaseName);

    public abstract IReadOnlyList<string> GetColumnTypeOptions();

    public abstract IReadOnlyList<string> BuildTableColumnChangeSql(TableSchema table, TableColumnChange change);

    public abstract string QuoteName(string identifier);

    public virtual string QuoteTableName(string tableName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(tableName);
        return string.Join('.', tableName.Split('.').Select(QuoteName));
    }

    public virtual string QualifyObjectName(string schemaName, string objectName) =>
        schemaName + "." + objectName;

    public virtual (string SchemaName, string ObjectName) SplitQualifiedName(string databaseName, string qualifiedName)
    {
        int separator = qualifiedName.LastIndexOf('.');
        return separator < 0
            ? (DefaultSchemaName, qualifiedName)
            : (qualifiedName[..separator], qualifiedName[(separator + 1)..]);
    }

    protected virtual string DefaultSchemaName => "public";

    public virtual void AddRowLimitSql(
        StringBuilder sql,
        IDictionary<string, object?> parameters,
        int? limit,
        int? offset,
        bool hasOrderBy)
    {
        if (limit.HasValue)
        {
            sql.Append(" LIMIT @limit");
            parameters["limit"] = limit.Value;
        }

        if (offset.HasValue)
        {
            sql.Append(" OFFSET @offset");
            parameters["offset"] = offset.Value;
        }
    }

    public virtual string BuildEmptyInsertClause() => " DEFAULT VALUES";

    public virtual (int AffectedRows, long? InsertedId) ExecuteInsert(DbCommand command, TableSchema table)
    {
        int affected = command.ExecuteNonQuery();
        return (affected, null);
    }

    public virtual object? ConvertValueForColumn(object? value, ColumnSchema column)
    {
        object? normalized = JsonValueNormalizer.Normalize(value);
        if (normalized is not string text || string.IsNullOrWhiteSpace(text))
        {
            return normalized;
        }

        string dataType = column.DataType.ToLowerInvariant();
        if (dataType.Contains("datetimeoffset", StringComparison.Ordinal))
        {
            if (DateTimeOffset.TryParse(
                text,
                CultureInfo.InvariantCulture,
                DateTimeStyles.AllowWhiteSpaces | DateTimeStyles.AssumeLocal,
                out DateTimeOffset dateTimeOffset))
            {
                return dateTimeOffset;
            }

            throw new ArgumentException(
                $"Value '{text}' is not a valid date and time with offset for column '{column.ColumnName}'.");
        }

        if (dataType.Contains("datetime", StringComparison.Ordinal) ||
            dataType.Contains("timestamp", StringComparison.Ordinal) ||
            dataType == "smalldatetime")
        {
            if (DateTime.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.AllowWhiteSpaces, out DateTime dateTime))
            {
                return DateTime.SpecifyKind(dateTime, DateTimeKind.Unspecified);
            }

            throw new ArgumentException(
                $"Value '{text}' is not a valid date and time for column '{column.ColumnName}'.");
        }

        if (dataType == "date")
        {
            if (DateTime.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.AllowWhiteSpaces, out DateTime date))
            {
                return date.Date;
            }

            throw new ArgumentException(
                $"Value '{text}' is not a valid date for column '{column.ColumnName}'.");
        }

        if (dataType == "time" || dataType.StartsWith("time ", StringComparison.Ordinal))
        {
            if (TimeSpan.TryParse(text, CultureInfo.InvariantCulture, out TimeSpan time))
            {
                return time;
            }

            throw new ArgumentException(
                $"Value '{text}' is not a valid time for column '{column.ColumnName}'.");
        }

        return normalized;
    }

    public virtual void SetConnectionReadOnly(DbConnection connection, DbTransaction? transaction)
    {
    }

    public virtual string ReadServerVersion(DbConnection connection) => connection.ServerVersion;

    public abstract List<DatabaseSchema> ReadDatabases(DbConnection connection, bool includeSystemDatabases);

    public virtual DatabaseSchema ReadDatabaseHeader(DbConnection connection, string databaseName) =>
        new() { DatabaseName = databaseName };

    public abstract string GetListTablesAndViewsSql(bool filterByTable);

    public abstract string GetListColumnsSql(bool filterByTable);

    public abstract string GetListConstraintsSql(bool filterByTable);

    public abstract string GetListIndexesSql(bool filterByTable);

    public abstract string GetListForeignKeysSql(bool filterByTable);

    public virtual string GetListViewsSql() => string.Empty;

    public virtual string? ReadViewCreateStatement(DbConnection connection, string schemaName, string viewName, string? fallbackDefinition) => fallbackDefinition;

    public abstract string GetListRoutinesSql();

    public virtual string? ReadRoutineCreateStatement(DbConnection connection, RoutineSchema routine) => routine.Definition;

    public abstract string GetListRoutineParametersSql();

    public virtual string GetListTriggersSql() => string.Empty;

    public virtual string? ReadTriggerCreateStatement(DbConnection connection, TriggerSchema trigger) => trigger.Statement;

    public virtual bool IsUniqueIndexValue(object rawValue) => Convert.ToBoolean(rawValue);

    protected static List<DatabaseSchema> ReadDatabaseNamesFromQuery(
        DbConnection connection,
        string query,
        Func<string, bool> shouldInclude)
    {
        using DbCommand command = connection.CreateCommand();
        command.CommandText = query;
        using DbDataReader reader = command.ExecuteReader();

        var databases = new List<DatabaseSchema>();
        while (reader.Read())
        {
            string name = reader.GetString(0);
            if (shouldInclude(name))
            {
                databases.Add(new DatabaseSchema
                {
                    DatabaseName = name,
                    DefaultCharacterSet = reader.FieldCount > 1 && !reader.IsDBNull(1) ? Convert.ToString(reader.GetValue(1)) : null,
                    DefaultCollation = reader.FieldCount > 2 && !reader.IsDBNull(2) ? Convert.ToString(reader.GetValue(2)) : null
                });
            }
        }

        return databases;
    }

    protected static string QuoteWithDoubleQuotes(string identifier)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(identifier);
        return "\"" + identifier.Replace("\"", "\"\"", StringComparison.Ordinal) + "\"";
    }

    protected static void AddNamedParameter(DbCommand command, string name, object value)
    {
        DbParameter parameter = command.CreateParameter();
        parameter.ParameterName = "@" + name;
        parameter.Value = value;
        command.Parameters.Add(parameter);
    }
}
