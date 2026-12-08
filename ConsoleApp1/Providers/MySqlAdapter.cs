using System.Data.Common;
using MySql.Data.MySqlClient;

namespace ConsoleApp1;

/// <summary>
/// Database adapter for MySQL connections, quoting, metadata queries, and identity retrieval.
/// </summary>
internal sealed class MySqlAdapter : DatabaseAdapterBase
{
    public override DatabaseProvider Provider => DatabaseProvider.MySql;

    public override DbConnection CreateConnection(string connectionString, string? databaseName = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        string effective = string.IsNullOrWhiteSpace(databaseName)
            ? connectionString
            : new MySqlConnectionStringBuilder(connectionString) { Database = databaseName }.ConnectionString;
        return new MySqlConnection(effective);
    }

    public override string? GetDefaultDatabaseName(string connectionString)
    {
        string? database = new MySqlConnectionStringBuilder(connectionString).Database;
        return string.IsNullOrWhiteSpace(database) ? null : database;
    }

    public override string GetServerKey(string connectionString)
    {
        var builder = new MySqlConnectionStringBuilder(connectionString);
        return $"{builder.Server}:{builder.Port}";
    }

    public override bool IsSystemDatabase(string databaseName) =>
        MySqlSystemDatabases.Contains(databaseName);

    public override IReadOnlyList<string> GetColumnTypeOptions() =>
    [
        "tinyint", "smallint", "mediumint", "int", "bigint", "decimal(18,2)", "float", "double", "char(50)",
        "varchar(255)", "text", "mediumtext", "longtext", "binary(16)", "varbinary(255)", "blob", "date", "time",
        "datetime", "timestamp", "json"
    ];

    public override IReadOnlyList<string> BuildTableColumnChangeSql(TableSchema table, TableColumnChange change)
    {
        string tableName = QuoteTableName(table.TableName);
        string definition = $"{QuoteName(change.ColumnName)} {change.ColumnType} {(change.IsNullable ? "NULL" : "NOT NULL")}";
        return change.Kind switch
        {
            TableColumnChangeKind.Add => [$"ALTER TABLE {tableName} ADD COLUMN {definition};"],
            TableColumnChangeKind.Modify => [$"ALTER TABLE {tableName} MODIFY COLUMN {definition};"],
            TableColumnChangeKind.Drop => [$"ALTER TABLE {tableName} DROP COLUMN {QuoteName(change.OriginalName!)};"],
            TableColumnChangeKind.Rename => [$"ALTER TABLE {tableName} RENAME COLUMN {QuoteName(change.OriginalName!)} TO {QuoteName(change.ColumnName)};"],
            _ => throw new ArgumentOutOfRangeException(nameof(change))
        };
    }

    public override string QuoteName(string identifier)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(identifier);
        return "`" + identifier.Replace("`", "``", StringComparison.Ordinal) + "`";
    }

    public override string QualifyObjectName(string schemaName, string objectName) => objectName;

    public override (string SchemaName, string ObjectName) SplitQualifiedName(string databaseName, string qualifiedName)
    {
        int separator = qualifiedName.LastIndexOf('.');
        return separator < 0
            ? (databaseName, qualifiedName)
            : (qualifiedName[..separator], qualifiedName[(separator + 1)..]);
    }

    public override string BuildEmptyInsertClause() => " () VALUES ()";

    public override (int AffectedRows, long? InsertedId) ExecuteInsert(DbCommand command, TableSchema table)
    {
        int affected = command.ExecuteNonQuery();
        long? insertedId = command is MySqlCommand mySqlCommand &&
            mySqlCommand.LastInsertedId > 0 &&
            table.Columns.Any(column => column.IsIdentity)
            ? mySqlCommand.LastInsertedId
            : null;
        return (affected, insertedId);
    }

    public override void SetConnectionReadOnly(DbConnection connection, DbTransaction? transaction)
    {
        using DbCommand command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = "SET TRANSACTION READ ONLY";
        command.ExecuteNonQuery();
    }

    public override string ReadServerVersion(DbConnection connection)
    {
        using DbCommand command = connection.CreateCommand();
        command.CommandText = "SELECT VERSION()";
        return Convert.ToString(command.ExecuteScalar()) ?? connection.ServerVersion;
    }

    public override List<DatabaseSchema> ReadDatabases(DbConnection connection, bool includeSystemDatabases)
    {
        const string query = @"
            SELECT SCHEMA_NAME, DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME
            FROM INFORMATION_SCHEMA.SCHEMATA
            ORDER BY SCHEMA_NAME";

        return ReadDatabaseNamesFromQuery(
            connection,
            query,
            name => includeSystemDatabases || !IsSystemDatabase(name));
    }

    public override DatabaseSchema ReadDatabaseHeader(DbConnection connection, string databaseName)
    {
        const string query = @"
            SELECT SCHEMA_NAME, DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME
            FROM INFORMATION_SCHEMA.SCHEMATA
            WHERE SCHEMA_NAME = @databaseName";

        using DbCommand command = connection.CreateCommand();
        command.CommandText = query;
        AddNamedParameter(command, "databaseName", databaseName);

        using DbDataReader reader = command.ExecuteReader();
        if (!reader.Read())
        {
            throw new ArgumentException($"Database '{databaseName}' was not found.", nameof(databaseName));
        }

        return new DatabaseSchema
        {
            DatabaseName = reader.GetString(0),
            DefaultCharacterSet = reader.IsDBNull(1) ? null : Convert.ToString(reader.GetValue(1)),
            DefaultCollation = reader.IsDBNull(2) ? null : Convert.ToString(reader.GetValue(2))
        };
    }

    public override string GetListTablesAndViewsSql(bool filterByTable) => @"
        SELECT TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE, ENGINE, TABLE_COMMENT
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = @databaseName" +
        (filterByTable ? "\n          AND TABLE_NAME = @tableName" : string.Empty) + @"
        ORDER BY TABLE_NAME";

    public override string GetListColumnsSql(bool filterByTable) => @"
        SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, ORDINAL_POSITION, DATA_TYPE, COLUMN_TYPE,
               CHARACTER_MAXIMUM_LENGTH, NUMERIC_PRECISION, NUMERIC_SCALE, IS_NULLABLE,
               COLUMN_DEFAULT, EXTRA, GENERATION_EXPRESSION, COLLATION_NAME, COLUMN_COMMENT
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = @databaseName" +
        (filterByTable ? "\n          AND TABLE_NAME = @tableName" : string.Empty) + @"
        ORDER BY TABLE_NAME, ORDINAL_POSITION";

    public override string GetListConstraintsSql(bool filterByTable) => @"
        SELECT tc.TABLE_SCHEMA, tc.TABLE_NAME, tc.CONSTRAINT_NAME, tc.CONSTRAINT_TYPE,
               kcu.COLUMN_NAME
        FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
        LEFT JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
          ON kcu.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA
         AND kcu.TABLE_NAME = tc.TABLE_NAME
         AND kcu.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
        WHERE tc.TABLE_SCHEMA = @databaseName
          AND tc.CONSTRAINT_TYPE IN ('PRIMARY KEY', 'UNIQUE')" +
        (filterByTable ? "\n          AND tc.TABLE_NAME = @tableName" : string.Empty) + @"
        ORDER BY tc.TABLE_NAME, tc.CONSTRAINT_NAME, kcu.ORDINAL_POSITION";

    public override string GetListForeignKeysSql(bool filterByTable) => @"
        SELECT TABLE_SCHEMA, TABLE_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_SCHEMA,
               REFERENCED_TABLE_NAME, COLUMN_NAME, REFERENCED_COLUMN_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = @databaseName
          AND REFERENCED_TABLE_NAME IS NOT NULL" +
        (filterByTable ? "\n          AND TABLE_NAME = @tableName" : string.Empty) + @"
        ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION";

    public override string GetListIndexesSql(bool filterByTable) => @"
        SELECT TABLE_SCHEMA, TABLE_NAME, INDEX_NAME, NON_UNIQUE, INDEX_TYPE, COLUMN_NAME
        FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = @databaseName" +
        (filterByTable ? "\n          AND TABLE_NAME = @tableName" : string.Empty) + @"
        ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX";

    public override string GetListViewsSql() => @"
        SELECT TABLE_SCHEMA, TABLE_NAME,
               CONCAT('CREATE OR REPLACE VIEW `', REPLACE(TABLE_SCHEMA, '`', '``'), '`.`',
                      REPLACE(TABLE_NAME, '`', '``'), '` AS', CHAR(10), VIEW_DEFINITION, ';'),
               CHECK_OPTION, IS_UPDATABLE
        FROM INFORMATION_SCHEMA.VIEWS
        WHERE TABLE_SCHEMA = @databaseName
        ORDER BY TABLE_NAME";

    public override string GetListRoutinesSql() => @"
        SELECT ROUTINE_SCHEMA, ROUTINE_NAME, SPECIFIC_NAME, ROUTINE_TYPE,
               DTD_IDENTIFIER, ROUTINE_DEFINITION
        FROM INFORMATION_SCHEMA.ROUTINES
        WHERE ROUTINE_SCHEMA = @databaseName
        ORDER BY ROUTINE_TYPE, ROUTINE_NAME";

    public override string? ReadViewCreateStatement(DbConnection connection, string schemaName, string viewName, string? fallbackDefinition)
    {
        try
        {
            using DbCommand command = connection.CreateCommand();
            command.CommandText = $"SHOW CREATE VIEW {QuoteName(schemaName)}.{QuoteName(viewName)}";
            using DbDataReader reader = command.ExecuteReader();
            if (!reader.Read()) return fallbackDefinition;
            int ordinal;
            try { ordinal = reader.GetOrdinal("Create View"); }
            catch (IndexOutOfRangeException) { ordinal = 1; }
            return reader.IsDBNull(ordinal) ? fallbackDefinition : Convert.ToString(reader.GetValue(ordinal));
        }
        catch (DbException)
        {
            return fallbackDefinition;
        }
    }

    public override string? ReadRoutineCreateStatement(DbConnection connection, RoutineSchema routine)
    {
        try
        {
            string routineType = string.Equals(routine.RoutineType, "FUNCTION", StringComparison.OrdinalIgnoreCase)
                ? "FUNCTION"
                : "PROCEDURE";
            using DbCommand command = connection.CreateCommand();
            command.CommandText = $"SHOW CREATE {routineType} {QuoteName(routine.SchemaName)}.{QuoteName(routine.Name)}";
            using DbDataReader reader = command.ExecuteReader();
            if (!reader.Read()) return routine.Definition;
            string columnName = "Create " + (routineType == "FUNCTION" ? "Function" : "Procedure");
            int ordinal;
            try { ordinal = reader.GetOrdinal(columnName); }
            catch (IndexOutOfRangeException) { ordinal = 2; }
            return reader.IsDBNull(ordinal) ? routine.Definition : Convert.ToString(reader.GetValue(ordinal));
        }
        catch (DbException)
        {
            return routine.Definition;
        }
    }

    public override string GetListRoutineParametersSql() => @"
        SELECT SPECIFIC_SCHEMA, SPECIFIC_NAME, SPECIFIC_NAME, ROUTINE_TYPE,
               ORDINAL_POSITION, PARAMETER_NAME, DTD_IDENTIFIER, PARAMETER_MODE
        FROM INFORMATION_SCHEMA.PARAMETERS
        WHERE SPECIFIC_SCHEMA = @databaseName
        ORDER BY SPECIFIC_NAME, ORDINAL_POSITION";

    public override string GetListTriggersSql() => @"
        SELECT TRIGGER_SCHEMA, TRIGGER_NAME, EVENT_OBJECT_TABLE,
               ACTION_TIMING, EVENT_MANIPULATION, DEFINER, ACTION_STATEMENT
        FROM INFORMATION_SCHEMA.TRIGGERS
        WHERE TRIGGER_SCHEMA = @databaseName
        ORDER BY TRIGGER_NAME";

    public override string? ReadTriggerCreateStatement(DbConnection connection, TriggerSchema trigger)
    {
        try
        {
            using DbCommand command = connection.CreateCommand();
            command.CommandText = $"SHOW CREATE TRIGGER {QuoteName(trigger.SchemaName)}.{QuoteName(trigger.Name)}";
            using DbDataReader reader = command.ExecuteReader();
            if (!reader.Read()) return trigger.Statement;
            int ordinal;
            try { ordinal = reader.GetOrdinal("SQL Original Statement"); }
            catch (IndexOutOfRangeException) { ordinal = 2; }
            return reader.IsDBNull(ordinal) ? trigger.Statement : Convert.ToString(reader.GetValue(ordinal));
        }
        catch (DbException)
        {
            return trigger.Statement;
        }
    }

    public override bool IsUniqueIndexValue(object rawValue) => Convert.ToInt32(rawValue) == 0;
}
