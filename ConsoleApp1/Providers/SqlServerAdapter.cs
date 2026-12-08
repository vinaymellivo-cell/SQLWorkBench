using System.Data.Common;
using System.Text;
using Microsoft.Data.SqlClient;

namespace ConsoleApp1;

/// <summary>
/// Database adapter for SQL Server connections, quoting, pagination, metadata queries, and identity retrieval.
/// </summary>
internal sealed class SqlServerAdapter : DatabaseAdapterBase
{
    private static readonly HashSet<string> SystemDatabases = new(StringComparer.OrdinalIgnoreCase)
    {
        "master",
        "model",
        "msdb",
        "tempdb"
    };

    public override DatabaseProvider Provider => DatabaseProvider.SqlServer;

    protected override string DefaultSchemaName => "dbo";

    public override DbConnection CreateConnection(string connectionString, string? databaseName = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        string effective = string.IsNullOrWhiteSpace(databaseName)
            ? connectionString
            : new SqlConnectionStringBuilder(connectionString) { InitialCatalog = databaseName }.ConnectionString;
        return new SqlConnection(effective);
    }

    public override string? GetDefaultDatabaseName(string connectionString)
    {
        string? database = new SqlConnectionStringBuilder(connectionString).InitialCatalog;
        return string.IsNullOrWhiteSpace(database) ? null : database;
    }

    public override string GetServerKey(string connectionString)
    {
        var builder = new SqlConnectionStringBuilder(connectionString);
        return builder.DataSource;
    }

    public override bool IsSystemDatabase(string databaseName) =>
        SystemDatabases.Contains(databaseName);

    public override IReadOnlyList<string> GetColumnTypeOptions() =>
    [
        "bit", "tinyint", "smallint", "int", "bigint", "decimal(18,2)", "numeric(18,2)", "real", "float",
        "char(50)", "varchar(255)", "varchar(max)", "nchar(50)", "nvarchar(255)", "nvarchar(max)", "text",
        "date", "time", "datetime2", "uniqueidentifier"
    ];

    public override IReadOnlyList<string> BuildTableColumnChangeSql(TableSchema table, TableColumnChange change)
    {
        string tableName = QuoteTableName(table.TableName);
        string definition = $"{QuoteName(change.ColumnName)} {change.ColumnType} {(change.IsNullable ? "NULL" : "NOT NULL")}";
        return change.Kind switch
        {
            TableColumnChangeKind.Add => [$"ALTER TABLE {tableName} ADD {definition};"],
            TableColumnChangeKind.Modify => [$"ALTER TABLE {tableName} ALTER COLUMN {definition};"],
            TableColumnChangeKind.Drop => [$"ALTER TABLE {tableName} DROP COLUMN {QuoteName(change.OriginalName!)};"],
            TableColumnChangeKind.Rename => [BuildRenameColumnSql(table, change)],
            _ => throw new ArgumentOutOfRangeException(nameof(change))
        };
    }

    private string BuildRenameColumnSql(TableSchema table, TableColumnChange change)
    {
        string objectName = string.Join('.', table.TableName.Split('.')
            .Append(change.OriginalName!)
            .Select(part => "[" + part.Replace("]", "]]", StringComparison.Ordinal) + "]"));
        string escapedObjectName = objectName.Replace("'", "''", StringComparison.Ordinal);
        string escapedNewName = change.ColumnName.Replace("'", "''", StringComparison.Ordinal);
        return $"EXEC sys.sp_rename N'{escapedObjectName}', N'{escapedNewName}', N'COLUMN';";
    }

    public override string QuoteName(string identifier) => QuoteWithDoubleQuotes(identifier);

    public override void AddRowLimitSql(
        StringBuilder sql,
        IDictionary<string, object?> parameters,
        int? limit,
        int? offset,
        bool hasOrderBy)
    {
        if (!limit.HasValue && !offset.HasValue)
        {
            return;
        }

        if (!hasOrderBy)
        {
            sql.Append(" ORDER BY (SELECT 1)");
        }

        sql.Append(" OFFSET @offset ROWS");
        parameters["offset"] = Math.Max(0, offset ?? 0);

        if (limit.HasValue)
        {
            sql.Append(" FETCH NEXT @limit ROWS ONLY");
            parameters["limit"] = limit.Value;
        }
    }

    public override (int AffectedRows, long? InsertedId) ExecuteInsert(DbCommand command, TableSchema table)
    {
        bool hasIdentity = table.Columns.Any(column => column.IsIdentity);
        if (!hasIdentity)
        {
            return (command.ExecuteNonQuery(), null);
        }

        command.CommandText += "; SELECT CAST(SCOPE_IDENTITY() AS bigint)";
        using DbDataReader reader = command.ExecuteReader();
        long? insertedId = null;
        if (reader.Read() && !reader.IsDBNull(0))
        {
            insertedId = Convert.ToInt64(reader.GetValue(0));
        }

        return (Math.Max(reader.RecordsAffected, 1), insertedId);
    }

    public override object? ConvertValueForColumn(object? value, ColumnSchema column)
    {
        object? normalized = JsonValueNormalizer.Normalize(value);
        if (normalized is string && string.Equals(column.DataType, "timestamp", StringComparison.OrdinalIgnoreCase))
        {
            // SQL Server "timestamp" is a binary rowversion, not a date/time string.
            return normalized;
        }

        return base.ConvertValueForColumn(value, column);
    }

    public override List<DatabaseSchema> ReadDatabases(DbConnection connection, bool includeSystemDatabases)
    {
        const string query = @"
            SELECT name
            FROM sys.databases
            WHERE state = 0
              AND HAS_DBACCESS(name) = 1
            ORDER BY name";

        return ReadDatabaseNamesFromQuery(
            connection,
            query,
            name => includeSystemDatabases || !IsSystemDatabase(name));
    }

    public override string GetListTablesAndViewsSql(bool filterByTable) => @"
        SELECT TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE, NULL, NULL
        FROM INFORMATION_SCHEMA.TABLES" +
        (filterByTable ? "\n        WHERE TABLE_SCHEMA = @schemaName AND TABLE_NAME = @tableName" : string.Empty) + @"
        ORDER BY TABLE_SCHEMA, TABLE_NAME";

    public override string GetListColumnsSql(bool filterByTable) => @"
        SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, ORDINAL_POSITION, DATA_TYPE, DATA_TYPE,
               CHARACTER_MAXIMUM_LENGTH, NUMERIC_PRECISION, NUMERIC_SCALE, IS_NULLABLE,
               COLUMN_DEFAULT,
               CASE WHEN COLUMNPROPERTY(OBJECT_ID(QUOTENAME(TABLE_SCHEMA) + '.' + QUOTENAME(TABLE_NAME)), COLUMN_NAME, 'IsIdentity') = 1 THEN 'YES' ELSE 'NO' END,
               CASE WHEN COLUMNPROPERTY(OBJECT_ID(QUOTENAME(TABLE_SCHEMA) + '.' + QUOTENAME(TABLE_NAME)), COLUMN_NAME, 'IsComputed') = 1 THEN 'ALWAYS' ELSE 'NEVER' END,
               COLLATION_NAME, NULL
        FROM INFORMATION_SCHEMA.COLUMNS" +
        (filterByTable ? "\n        WHERE TABLE_SCHEMA = @schemaName AND TABLE_NAME = @tableName" : string.Empty) + @"
        ORDER BY TABLE_SCHEMA, TABLE_NAME, ORDINAL_POSITION";

    public override string GetListConstraintsSql(bool filterByTable) => @"
        SELECT tc.TABLE_SCHEMA, tc.TABLE_NAME, tc.CONSTRAINT_NAME, tc.CONSTRAINT_TYPE,
               kcu.COLUMN_NAME
        FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
        LEFT JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
          ON kcu.CONSTRAINT_CATALOG = tc.CONSTRAINT_CATALOG
         AND kcu.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA
         AND kcu.TABLE_NAME = tc.TABLE_NAME
         AND kcu.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
        WHERE tc.CONSTRAINT_TYPE IN ('PRIMARY KEY', 'UNIQUE')" +
        (filterByTable ? "\n          AND tc.TABLE_SCHEMA = @schemaName AND tc.TABLE_NAME = @tableName" : string.Empty) + @"
        ORDER BY tc.TABLE_SCHEMA, tc.TABLE_NAME, tc.CONSTRAINT_NAME, kcu.ORDINAL_POSITION";

    public override string GetListForeignKeysSql(bool filterByTable) => @"
        SELECT ps.name, pt.name, fk.name, rs.name, rt.name, pc.name, rc.name
        FROM sys.foreign_keys fk
        JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id
        JOIN sys.tables pt ON pt.object_id = fk.parent_object_id
        JOIN sys.schemas ps ON ps.schema_id = pt.schema_id
        JOIN sys.columns pc ON pc.object_id = pt.object_id AND pc.column_id = fkc.parent_column_id
        JOIN sys.tables rt ON rt.object_id = fk.referenced_object_id
        JOIN sys.schemas rs ON rs.schema_id = rt.schema_id
        JOIN sys.columns rc ON rc.object_id = rt.object_id AND rc.column_id = fkc.referenced_column_id" +
        (filterByTable ? "\n        WHERE ps.name = @schemaName AND pt.name = @tableName" : string.Empty) + @"
        ORDER BY ps.name, pt.name, fk.name, fkc.constraint_column_id";

    public override string GetListIndexesSql(bool filterByTable) => @"
        SELECT s.name, t.name, i.name, i.is_unique, i.type_desc, c.name
        FROM sys.indexes i
        JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
        JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
        JOIN sys.tables t ON t.object_id = i.object_id
        JOIN sys.schemas s ON s.schema_id = t.schema_id
        WHERE i.name IS NOT NULL
          AND i.is_hypothetical = 0
          AND ic.key_ordinal > 0" +
        (filterByTable ? "\n          AND s.name = @schemaName AND t.name = @tableName" : string.Empty) + @"
        ORDER BY s.name, t.name, i.name, ic.key_ordinal";

    public override string GetListViewsSql() => @"
        SELECT TABLE_SCHEMA, TABLE_NAME,
               OBJECT_DEFINITION(OBJECT_ID(QUOTENAME(TABLE_SCHEMA) + '.' + QUOTENAME(TABLE_NAME))),
               CHECK_OPTION, IS_UPDATABLE
        FROM INFORMATION_SCHEMA.VIEWS
        ORDER BY TABLE_SCHEMA, TABLE_NAME";

    public override string GetListRoutinesSql() => @"
        SELECT s.name, o.name, CONVERT(varchar(20), o.object_id),
               CASE WHEN o.type = 'P' THEN 'PROCEDURE' ELSE 'FUNCTION' END,
               CASE WHEN o.type IN ('FN', 'FS') THEN TYPE_NAME(p.system_type_id) END,
               m.definition
        FROM sys.objects o
        JOIN sys.schemas s ON s.schema_id = o.schema_id
        LEFT JOIN sys.sql_modules m ON m.object_id = o.object_id
        LEFT JOIN sys.parameters p ON p.object_id = o.object_id AND p.parameter_id = 0
        WHERE o.type IN ('P', 'FN', 'IF', 'TF', 'FS', 'FT')
        ORDER BY s.name, o.name";

    public override string GetListRoutineParametersSql() => @"
        SELECT s.name, o.name, CONVERT(varchar(20), o.object_id),
               CASE WHEN o.type = 'P' THEN 'PROCEDURE' ELSE 'FUNCTION' END,
               p.parameter_id, p.name, TYPE_NAME(p.system_type_id),
               CASE WHEN p.is_output = 1 THEN 'OUT' ELSE 'IN' END
        FROM sys.objects o
        JOIN sys.schemas s ON s.schema_id = o.schema_id
        JOIN sys.parameters p ON p.object_id = o.object_id AND p.parameter_id > 0
        WHERE o.type IN ('P', 'FN', 'IF', 'TF', 'FS', 'FT')
        ORDER BY s.name, o.name, p.parameter_id";

    public override string GetListTriggersSql() => @"
        SELECT s.name, tr.name, tbl.name,
               CASE WHEN tr.is_instead_of_trigger = 1 THEN 'INSTEAD OF' ELSE 'AFTER' END,
               COALESCE(
                   STUFF((
                       SELECT ', ' + te.type_desc
                       FROM sys.trigger_events te
                       WHERE te.object_id = tr.object_id
                       FOR XML PATH('')
                   ), 1, 2, ''),
                   'INSERT'
               ),
               NULL,
               OBJECT_DEFINITION(tr.object_id)
        FROM sys.triggers tr
        JOIN sys.tables tbl ON tbl.object_id = tr.parent_id
        JOIN sys.schemas s ON s.schema_id = tbl.schema_id
        WHERE tr.is_ms_shipped = 0
        ORDER BY s.name, tr.name";
}
