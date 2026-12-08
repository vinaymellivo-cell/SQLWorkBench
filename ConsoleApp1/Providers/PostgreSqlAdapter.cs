using System.Data.Common;
using Npgsql;

namespace ConsoleApp1;

/// <summary>
/// Database adapter for PostgreSQL connections, quoting, metadata queries, and identity retrieval.
/// </summary>
internal sealed class PostgreSqlAdapter : DatabaseAdapterBase
{
    private static readonly HashSet<string> SystemDatabases = new(StringComparer.OrdinalIgnoreCase)
    {
        "postgres",
        "template0",
        "template1"
    };

    public override DatabaseProvider Provider => DatabaseProvider.PostgreSql;

    public override DbConnection CreateConnection(string connectionString, string? databaseName = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        string effective = string.IsNullOrWhiteSpace(databaseName)
            ? connectionString
            : new NpgsqlConnectionStringBuilder(connectionString) { Database = databaseName }.ConnectionString;
        return new NpgsqlConnection(effective);
    }

    public override string? GetDefaultDatabaseName(string connectionString)
    {
        string? database = new NpgsqlConnectionStringBuilder(connectionString).Database;
        return string.IsNullOrWhiteSpace(database) ? null : database;
    }

    public override string GetServerKey(string connectionString)
    {
        var builder = new NpgsqlConnectionStringBuilder(connectionString);
        return $"{builder.Host}:{builder.Port}";
    }

    public override bool IsSystemDatabase(string databaseName) =>
        SystemDatabases.Contains(databaseName);

    public override IReadOnlyList<string> GetColumnTypeOptions() =>
    [
        "smallint", "integer", "bigint", "numeric(18,2)", "real", "double precision", "character(50)",
        "character varying(255)", "text", "boolean", "date", "time", "timestamp without time zone",
        "timestamp with time zone", "uuid", "json", "jsonb", "bytea"
    ];

    public override IReadOnlyList<string> BuildTableColumnChangeSql(TableSchema table, TableColumnChange change)
    {
        string tableName = QuoteTableName(table.TableName);
        string columnName = QuoteName(change.ColumnName);
        string definition = $"{columnName} {change.ColumnType} {(change.IsNullable ? "NULL" : "NOT NULL")}";
        return change.Kind switch
        {
            TableColumnChangeKind.Add => [$"ALTER TABLE {tableName} ADD COLUMN {definition};"],
            TableColumnChangeKind.Modify => BuildModifyColumnSql(tableName, columnName, change),
            TableColumnChangeKind.Drop => [$"ALTER TABLE {tableName} DROP COLUMN {QuoteName(change.OriginalName!)};"],
            TableColumnChangeKind.Rename => [$"ALTER TABLE {tableName} RENAME COLUMN {QuoteName(change.OriginalName!)} TO {columnName};"],
            _ => throw new ArgumentOutOfRangeException(nameof(change))
        };
    }

    private static IReadOnlyList<string> BuildModifyColumnSql(string tableName, string columnName, TableColumnChange change)
    {
        var statements = new List<string>();
        if (!string.IsNullOrWhiteSpace(change.ColumnType))
        {
            statements.Add($"ALTER TABLE {tableName} ALTER COLUMN {columnName} TYPE {change.ColumnType};");
        }

        statements.Add(change.IsNullable
            ? $"ALTER TABLE {tableName} ALTER COLUMN {columnName} DROP NOT NULL;"
            : $"ALTER TABLE {tableName} ALTER COLUMN {columnName} SET NOT NULL;");
        return statements;
    }

    public override string QuoteName(string identifier) => QuoteWithDoubleQuotes(identifier);

    public override (int AffectedRows, long? InsertedId) ExecuteInsert(DbCommand command, TableSchema table)
    {
        ColumnSchema? identityColumn = table.Columns.FirstOrDefault(column => column.IsIdentity);
        if (identityColumn == null)
        {
            return (command.ExecuteNonQuery(), null);
        }

        command.CommandText += $" RETURNING {QuoteName(identityColumn.ColumnName)}";
        using DbDataReader reader = command.ExecuteReader();
        long? insertedId = null;
        if (reader.Read() && !reader.IsDBNull(0))
        {
            object value = reader.GetValue(0);
            if (value is sbyte or byte or short or ushort or int or uint or long or decimal)
            {
                insertedId = Convert.ToInt64(value);
            }
        }

        return (Math.Max(reader.RecordsAffected, 1), insertedId);
    }

    public override void SetConnectionReadOnly(DbConnection connection, DbTransaction? transaction)
    {
        using DbCommand command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = "SET TRANSACTION READ ONLY";
        command.ExecuteNonQuery();
    }

    public override List<DatabaseSchema> ReadDatabases(DbConnection connection, bool includeSystemDatabases)
    {
        const string query = @"
            SELECT datname
            FROM pg_database
            WHERE datallowconn = TRUE
              AND has_database_privilege(datname, 'CONNECT')
            ORDER BY datname";

        return ReadDatabaseNamesFromQuery(
            connection,
            query,
            name => includeSystemDatabases || !IsSystemDatabase(name));
    }

    public override string GetListTablesAndViewsSql(bool filterByTable) => @"
        SELECT table_schema, table_name, table_type, NULL, NULL
        FROM information_schema.tables
        WHERE table_schema NOT IN ('information_schema', 'pg_catalog')" +
        (filterByTable ? "\n          AND table_schema = @schemaName AND table_name = @tableName" : string.Empty) + @"
        ORDER BY table_schema, table_name";

    public override string GetListColumnsSql(bool filterByTable) => @"
        SELECT table_schema, table_name, column_name, ordinal_position, data_type,
               COALESCE(udt_name, data_type), character_maximum_length, numeric_precision,
               numeric_scale, is_nullable, column_default, is_identity, is_generated,
               collation_name, NULL
        FROM information_schema.columns
        WHERE table_schema NOT IN ('information_schema', 'pg_catalog')" +
        (filterByTable ? "\n          AND table_schema = @schemaName AND table_name = @tableName" : string.Empty) + @"
        ORDER BY table_schema, table_name, ordinal_position";

    public override string GetListConstraintsSql(bool filterByTable) => @"
        SELECT tc.table_schema, tc.table_name, tc.constraint_name, tc.constraint_type,
               kcu.column_name
        FROM information_schema.table_constraints tc
        LEFT JOIN information_schema.key_column_usage kcu
          ON kcu.constraint_catalog = tc.constraint_catalog
         AND kcu.constraint_schema = tc.constraint_schema
         AND kcu.table_name = tc.table_name
         AND kcu.constraint_name = tc.constraint_name
        WHERE tc.table_schema NOT IN ('information_schema', 'pg_catalog')
          AND tc.constraint_type IN ('PRIMARY KEY', 'UNIQUE')" +
        (filterByTable ? "\n          AND tc.table_schema = @schemaName AND tc.table_name = @tableName" : string.Empty) + @"
        ORDER BY tc.table_schema, tc.table_name, tc.constraint_name, kcu.ordinal_position";

    public override string GetListForeignKeysSql(bool filterByTable) => @"
        SELECT n.nspname, cl.relname, con.conname, rn.nspname, rcl.relname, a.attname, ra.attname
        FROM pg_constraint con
        JOIN pg_class cl ON cl.oid = con.conrelid
        JOIN pg_namespace n ON n.oid = cl.relnamespace
        JOIN pg_class rcl ON rcl.oid = con.confrelid
        JOIN pg_namespace rn ON rn.oid = rcl.relnamespace
        JOIN LATERAL unnest(con.conkey, con.confkey) WITH ORDINALITY AS cols(attnum, rattnum, ord) ON TRUE
        JOIN pg_attribute a ON a.attrelid = cl.oid AND a.attnum = cols.attnum
        JOIN pg_attribute ra ON ra.attrelid = rcl.oid AND ra.attnum = cols.rattnum
        WHERE con.contype = 'f'
          AND n.nspname NOT IN ('information_schema', 'pg_catalog')" +
        (filterByTable ? "\n          AND n.nspname = @schemaName AND cl.relname = @tableName" : string.Empty) + @"
        ORDER BY n.nspname, cl.relname, con.conname, cols.ord";

    public override string GetListIndexesSql(bool filterByTable) => @"
        SELECT n.nspname, t.relname, i.relname, ix.indisunique, am.amname, a.attname
        FROM pg_class t
        JOIN pg_namespace n ON n.oid = t.relnamespace
        JOIN pg_index ix ON ix.indrelid = t.oid
        JOIN pg_class i ON i.oid = ix.indexrelid
        JOIN pg_am am ON am.oid = i.relam
        JOIN LATERAL unnest(ix.indkey) WITH ORDINALITY AS k(attnum, ord) ON TRUE
        LEFT JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum
        WHERE n.nspname NOT IN ('information_schema', 'pg_catalog')
          AND k.ord <= ix.indnkeyatts" +
        (filterByTable ? "\n          AND n.nspname = @schemaName AND t.relname = @tableName" : string.Empty) + @"
        ORDER BY n.nspname, t.relname, i.relname, k.ord";

    public override string GetListViewsSql() => @"
        SELECT table_schema, table_name,
               'CREATE OR REPLACE VIEW ' || quote_ident(table_schema) || '.' || quote_ident(table_name) ||
               ' AS' || E'\n' || view_definition || ';',
               check_option, is_updatable
        FROM information_schema.views
        WHERE table_schema NOT IN ('information_schema', 'pg_catalog')
        ORDER BY table_schema, table_name";

    public override string GetListRoutinesSql() => @"
        SELECT routine_schema, routine_name, specific_name, routine_type,
               data_type, routine_definition
        FROM information_schema.routines
        WHERE routine_schema NOT IN ('information_schema', 'pg_catalog')
        ORDER BY routine_schema, routine_name, specific_name";

    public override string? ReadRoutineCreateStatement(DbConnection connection, RoutineSchema routine)
    {
        using DbCommand command = connection.CreateCommand();
        command.CommandText = @"
            SELECT pg_get_functiondef(p.oid)
            FROM pg_proc p
            JOIN pg_namespace n ON n.oid = p.pronamespace
            JOIN information_schema.routines r
              ON r.routine_schema = n.nspname
             AND r.routine_name = p.proname
            WHERE r.specific_schema = @schemaName
              AND r.specific_name = @specificName
            LIMIT 1";
        AddNamedParameter(command, "schemaName", routine.SchemaName);
        AddNamedParameter(command, "specificName", routine.SpecificName);
        return Convert.ToString(command.ExecuteScalar()) ?? routine.Definition;
    }

    public override string GetListRoutineParametersSql() => @"
        SELECT specific_schema, routine_name, specific_name, routine_type,
               ordinal_position, parameter_name, data_type, parameter_mode
        FROM information_schema.parameters
        WHERE specific_schema NOT IN ('information_schema', 'pg_catalog')
        ORDER BY specific_schema, specific_name, ordinal_position";

    public override string GetListTriggersSql() => @"
        SELECT trigger_schema, trigger_name, event_object_table,
               action_timing, event_manipulation, NULL::text AS definer, action_statement
        FROM information_schema.triggers
        WHERE trigger_schema NOT IN ('information_schema', 'pg_catalog')
        ORDER BY trigger_schema, trigger_name";

    public override string? ReadTriggerCreateStatement(DbConnection connection, TriggerSchema trigger)
    {
        try
        {
            using DbCommand command = connection.CreateCommand();
            command.CommandText = @"
                SELECT pg_get_triggerdef(t.oid, true)
                FROM pg_trigger t
                JOIN pg_class c ON c.oid = t.tgrelid
                JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE NOT t.tgisinternal
                  AND n.nspname = @schemaName
                  AND c.relname = @tableName
                  AND t.tgname = @triggerName
                LIMIT 1";
            AddNamedParameter(command, "schemaName", trigger.SchemaName);
            AddNamedParameter(command, "tableName", trigger.TableName);
            AddNamedParameter(command, "triggerName", trigger.Name);
            return Convert.ToString(command.ExecuteScalar()) ?? trigger.Statement;
        }
        catch (DbException)
        {
            return trigger.Statement;
        }
    }
}
