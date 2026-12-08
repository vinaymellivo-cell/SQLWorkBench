using System.Data.Common;
using System.Data;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace ConsoleApp1;

/// <summary>
/// Reads database schemas from any supported provider and saves/compares JSON schema snapshots.
/// </summary>
public sealed class SchemaReader
{
    private static readonly JsonSerializerOptions WriteJsonOptions = new() { WriteIndented = true };
    private readonly string _snapshotDirectory;
    private readonly string _serverSnapshotFileName;

    public SchemaReader(
        string? snapshotDirectory = null,
        string serverSnapshotFileName = "server_schema.json")
    {
        _snapshotDirectory = Path.GetFullPath(
            string.IsNullOrWhiteSpace(snapshotDirectory)
                ? AppContext.BaseDirectory
                : snapshotDirectory);
        _serverSnapshotFileName = string.IsNullOrWhiteSpace(serverSnapshotFileName)
            ? "server_schema.json"
            : serverSnapshotFileName;
    }

    public DatabaseServer ReadAllDatabases(
        DatabaseProvider provider,
        string connectionString,
        bool includeSystemDatabases = false,
        IReadOnlyCollection<string>? allowedDatabases = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);

        using DbConnection listConnection = adapter.CreateConnection(connectionString);
        listConnection.Open();

        var server = new DatabaseServer
        {
            ServerName = listConnection.DataSource,
            ServerVersion = adapter.ReadServerVersion(listConnection),
            SnapshotUtc = DateTime.UtcNow
        };

        List<DatabaseSchema> databases = adapter.ReadDatabases(listConnection, includeSystemDatabases)
            .Where(db => allowedDatabases == null ||
                         allowedDatabases.Count == 0 ||
                         allowedDatabases.Contains(db.DatabaseName, StringComparer.OrdinalIgnoreCase))
            .ToList();

        foreach (DatabaseSchema database in databases)
        {
            using DbConnection dbConnection = adapter.CreateConnection(connectionString, database.DatabaseName);
            dbConnection.Open();
            PopulateDatabase(dbConnection, adapter, database, tableFilter: null, includeViews: true);
            server.Databases.Add(database);
        }

        return server;
    }

    public DatabaseSchema ReadDatabase(
        DatabaseProvider provider,
        string connectionString,
        string databaseName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);

        using DbConnection connection = adapter.CreateConnection(connectionString, databaseName);
        connection.Open();

        DatabaseSchema database = adapter.ReadDatabaseHeader(connection, databaseName);
        return PopulateDatabase(connection, adapter, database, tableFilter: null, includeViews: true);
    }

    public TableSchema ReadTable(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName)
    {
        return ReadSingleTable(provider, connectionString, databaseName, schemaName: null, tableName).Table;
    }

    public ColumnSchema ReadColumn(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        string columnName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(columnName);
        TableSchema table = ReadSingleTable(provider, connectionString, databaseName, schemaName: null, tableName).Table;
        return FindColumn(table, databaseName, columnName);
    }

    public TableSchema ReadTableDetails(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string? schemaName,
        string tableName)
    {
        return ReadSingleTable(provider, connectionString, databaseName, schemaName, tableName).Table;
    }

    public DatabaseSchema ReadDatabaseDiagram(
        DatabaseProvider provider,
        string connectionString,
        string databaseName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);

        using DbConnection connection = adapter.CreateConnection(connectionString, databaseName);
        connection.Open();

        DatabaseSchema database = adapter.ReadDatabaseHeader(connection, databaseName);
        return PopulateDatabase(connection, adapter, database, tableFilter: null, includeViews: false);
    }

    public SchemaRefreshResult<DatabaseServer> SaveServerSnapshot(
        DatabaseProvider provider,
        string connectionString,
        bool includeSystemDatabases = false,
        IReadOnlyCollection<string>? allowedDatabases = null,
        string? connectionKey = null)
    {
        DatabaseServer server = ReadAllDatabases(provider, connectionString, includeSystemDatabases, allowedDatabases);
        string fullPath = GetServerSnapshotPath(provider, connectionKey);
        return SaveAndCompareSnapshot(server, fullPath, "the captured databases", PrintSnapshotChanges);
    }

    public SchemaRefreshResult<DatabaseSchema> SaveDatabaseSnapshot(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string? connectionKey = null)
    {
        DatabaseSchema database = ReadDatabase(provider, connectionString, databaseName);
        string fullPath = GetScopedSnapshotPath(provider, connectionKey, database.DatabaseName);
        return SaveAndCompareSnapshot(
            database,
            fullPath,
            $"database '{database.DatabaseName}'",
            PrintDatabaseChanges);
    }

    public SchemaRefreshResult<TableSchema> SaveTableSnapshot(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        string? connectionKey = null)
    {
        (DatabaseSchema database, TableSchema table) = ReadSingleTable(provider, connectionString, databaseName, schemaName: null, tableName);
        string fullPath = GetScopedSnapshotPath(provider, connectionKey, database.DatabaseName, table.TableName);
        return SaveAndCompareSnapshot(
            table,
            fullPath,
            $"table '{database.DatabaseName}.{table.TableName}'",
            (previous, current) => PrintTableChanges(database.DatabaseName, previous, current));
    }

    public SchemaRefreshResult<ColumnSchema> SaveColumnSnapshot(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        string columnName,
        string? connectionKey = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(columnName);
        (DatabaseSchema database, TableSchema table) = ReadSingleTable(provider, connectionString, databaseName, schemaName: null, tableName);
        ColumnSchema column = FindColumn(table, database.DatabaseName, columnName);

        string fullPath = GetScopedSnapshotPath(provider, connectionKey, database.DatabaseName, table.TableName, column.ColumnName);
        return SaveAndCompareSnapshot(
            column,
            fullPath,
            $"column '{database.DatabaseName}.{table.TableName}.{column.ColumnName}'",
            (previous, current) =>
            {
                bool changed = PrintColumnChanges(previous, current);
                if (changed)
                {
                    Console.WriteLine($"Modified column: {current.ColumnName}");
                }

                return changed;
            });
    }

    public bool TryLoadTableSnapshot(
        DatabaseProvider provider,
        string databaseName,
        string tableName,
        out TableSchema? table,
        string? connectionKey = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(tableName);

        string tableSnapshotPath = GetScopedSnapshotPath(provider, connectionKey, databaseName, tableName);
        if (TryDeserializeFile(tableSnapshotPath, out TableSchema? directTable) && directTable != null)
        {
            table = directTable;
            return true;
        }

        if (TryLoadDatabaseSnapshot(provider, databaseName, out DatabaseSchema? database, connectionKey) && database != null)
        {
            table = FindMatchingTable(database, tableName);
            if (table != null)
            {
                return true;
            }
        }

        table = null;
        return false;
    }

    public bool TryLoadDatabaseSnapshot(
        DatabaseProvider provider,
        string databaseName,
        out DatabaseSchema? database,
        string? connectionKey = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);

        string databaseSnapshotPath = GetScopedSnapshotPath(provider, connectionKey, databaseName);
        if (TryDeserializeFile(databaseSnapshotPath, out DatabaseSchema? directDatabase) && directDatabase != null)
        {
            database = directDatabase;
            return true;
        }

        string serverSnapshotPath = GetServerSnapshotPath(provider, connectionKey);
        if (TryDeserializeFile(serverSnapshotPath, out DatabaseServer? server) && server != null)
        {
            database = server.Databases.FirstOrDefault(
                item => string.Equals(item.DatabaseName, databaseName, StringComparison.OrdinalIgnoreCase));
            if (database != null)
            {
                return true;
            }
        }

        database = null;
        return false;
    }

    private static (DatabaseSchema Database, TableSchema Table) ReadSingleTable(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string? schemaName,
        string tableName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(tableName);

        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        using DbConnection connection = adapter.CreateConnection(connectionString, databaseName);
        connection.Open();

        DatabaseSchema database = adapter.ReadDatabaseHeader(connection, databaseName);
        (string resolvedSchema, string resolvedTable) = string.IsNullOrWhiteSpace(schemaName)
            ? adapter.SplitQualifiedName(database.DatabaseName, tableName)
            : (schemaName, tableName);

        if (provider != DatabaseProvider.MySql && string.IsNullOrWhiteSpace(schemaName) && !tableName.Contains('.'))
        {
            // When the caller passes an unqualified name on SQL Server or PostgreSQL, look up the matching schema first.
            PopulateDatabase(connection, adapter, database, tableFilter: null, includeViews: false);
            TableSchema? matched = FindMatchingTable(database, tableName);
            if (matched == null)
            {
                throw new ArgumentException(
                    $"Base table '{tableName}' was not found in database '{database.DatabaseName}'.",
                    nameof(tableName));
            }

            return (database, matched);
        }

        PopulateDatabase(connection, adapter, database, (resolvedSchema, resolvedTable), includeViews: false);
        TableSchema? table = database.Tables.FirstOrDefault();
        if (table == null)
        {
            throw new ArgumentException(
                $"Base table '{tableName}' was not found in database '{database.DatabaseName}'.",
                nameof(tableName));
        }

        return (database, table);
    }

    private static TableSchema? FindMatchingTable(DatabaseSchema database, string requestedName)
    {
        TableSchema? exact = database.Tables.FirstOrDefault(
            item => string.Equals(item.TableName, requestedName, StringComparison.OrdinalIgnoreCase));
        if (exact != null || requestedName.Contains('.'))
        {
            return exact;
        }

        List<TableSchema> suffixMatches = database.Tables
            .Where(item => string.Equals(item.TableName.Split('.').Last(), requestedName, StringComparison.OrdinalIgnoreCase))
            .ToList();

        if (suffixMatches.Count > 1)
        {
            string options = string.Join(", ", suffixMatches.Select(match => match.TableName));
            throw new ArgumentException(
                $"Table name '{requestedName}' exists in multiple schemas ({options}). Use schema.table instead.");
        }

        return suffixMatches.FirstOrDefault();
    }

    private static DatabaseSchema PopulateDatabase(
        DbConnection connection,
        IDatabaseAdapter adapter,
        DatabaseSchema database,
        (string SchemaName, string TableName)? tableFilter,
        bool includeViews)
    {
        ReadTablesAndViews(connection, adapter, database, tableFilter, includeViews);
        if (includeViews && tableFilter == null)
        {
            // A provider's GetSchema("Tables") collection may list base tables but
            // omit views. Load views from the adapter's existing view metadata query
            // so they remain visible in the explorer for every supported provider.
            ReadViewDefinitions(connection, adapter, database);
            ReadRoutines(connection, adapter, database);
            ReadTriggers(connection, adapter, database);
        }

        if (database.Tables.Count > 0 || database.Views.Count > 0)
        {
            var tableLookup = database.Tables.ToDictionary(table => table.TableName, StringComparer.OrdinalIgnoreCase);
            var viewLookup = database.Views.ToDictionary(view => view.ViewName, StringComparer.OrdinalIgnoreCase);
            ReadColumns(connection, adapter, database.DatabaseName, tableLookup, viewLookup, tableFilter);
        }

        if (database.Tables.Count > 0)
        {
            var tableLookup = database.Tables.ToDictionary(table => table.TableName, StringComparer.OrdinalIgnoreCase);
            ReadConstraints(connection, adapter, database.DatabaseName, tableLookup, tableFilter);
            ReadForeignKeys(connection, adapter, database.DatabaseName, tableLookup, tableFilter);
            ReadIndexes(connection, adapter, database.DatabaseName, tableLookup, tableFilter);
            ApplyKeyFlags(database.Tables);
        }

        return database;
    }

    private static void ReadRoutines(DbConnection connection, IDatabaseAdapter adapter, DatabaseSchema database)
    {
        using (DbCommand command = CreateRoutineCommand(connection, adapter, database.DatabaseName, adapter.GetListRoutinesSql()))
        using (DbDataReader reader = command.ExecuteReader())
        {
            while (reader.Read())
            {
                var routine = new RoutineSchema
                {
                    SchemaName = ReadString(reader, 0),
                    Name = ReadString(reader, 1),
                    SpecificName = ReadString(reader, 2),
                    RoutineType = ReadString(reader, 3),
                    ReturnType = ReadNullableString(reader, 4),
                    Definition = ReadNullableString(reader, 5)
                };
                (string.Equals(routine.RoutineType, "FUNCTION", StringComparison.OrdinalIgnoreCase)
                    ? database.Functions
                    : database.Procedures).Add(routine);
            }
        }

        foreach (RoutineSchema routine in database.Procedures.Concat(database.Functions))
        {
            routine.Definition = adapter.ReadRoutineCreateStatement(connection, routine);
        }

        var lookup = database.Procedures.Concat(database.Functions).ToDictionary(
            routine => RoutineKey(routine.SchemaName, routine.SpecificName, routine.RoutineType),
            StringComparer.OrdinalIgnoreCase);
        using (DbCommand command = CreateRoutineCommand(connection, adapter, database.DatabaseName, adapter.GetListRoutineParametersSql()))
        using (DbDataReader reader = command.ExecuteReader())
        {
            while (reader.Read())
            {
                string key = RoutineKey(ReadString(reader, 0), ReadString(reader, 2), ReadString(reader, 3));
                if (!lookup.TryGetValue(key, out RoutineSchema? routine)) continue;
                routine.Parameters.Add(new RoutineParameterSchema
                {
                    OrdinalPosition = ReadInt32(reader, 4),
                    Name = ReadString(reader, 5),
                    DataType = ReadString(reader, 6),
                    Mode = ReadString(reader, 7)
                });
            }
        }
    }

    private static void ReadTriggers(DbConnection connection, IDatabaseAdapter adapter, DatabaseSchema database)
    {
        string sql = adapter.GetListTriggersSql();
        if (string.IsNullOrWhiteSpace(sql)) return;

        using (DbCommand command = CreateRoutineCommand(connection, adapter, database.DatabaseName, sql))
        using (DbDataReader reader = command.ExecuteReader())
        {
            while (reader.Read())
            {
                database.Triggers.Add(new TriggerSchema
                {
                    SchemaName = ReadString(reader, 0),
                    Name = ReadString(reader, 1),
                    TableName = ReadString(reader, 2),
                    Timing = ReadString(reader, 3),
                    Event = ReadString(reader, 4),
                    Definer = ReadNullableString(reader, 5),
                    Statement = ReadNullableString(reader, 6)
                });
            }
        }

        foreach (TriggerSchema trigger in database.Triggers)
        {
            trigger.CreateSql = adapter.ReadTriggerCreateStatement(connection, trigger);
        }
    }

    private static DbCommand CreateRoutineCommand(DbConnection connection, IDatabaseAdapter adapter, string databaseName, string sql)
    {
        DbCommand command = connection.CreateCommand();
        command.CommandText = sql;
        if (adapter.Provider == DatabaseProvider.MySql) AddParameter(command, "databaseName", databaseName);
        return command;
    }

    private static string RoutineKey(string schema, string specificName, string type) =>
        $"{schema}\0{specificName}\0{type}";

    private static void ReadTablesAndViews(
        DbConnection connection,
        IDatabaseAdapter adapter,
        DatabaseSchema database,
        (string SchemaName, string TableName)? tableFilter,
        bool includeViews)
    {
        DataTable? schemaTables = TryGetSchema(connection, "Tables");
        if (schemaTables != null && TryReadTablesAndViewsFromSchema(schemaTables, adapter, database, tableFilter, includeViews))
        {
            return;
        }

        // Some providers do not expose the Tables collection, or expose it without
        // the fields needed to identify database objects. Retain the adapter query
        // as a compatibility fallback for those cases.
        string query = adapter.GetListTablesAndViewsSql(tableFilter.HasValue);
        using DbCommand command = CreateFilterCommand(connection, query, database.DatabaseName, tableFilter);
        using DbDataReader reader = command.ExecuteReader();
        while (reader.Read())
        {
            AddTableOrView(
                adapter,
                database,
                reader.GetString(0),
                reader.GetString(1),
                ReadString(reader, 2),
                ReadNullableString(reader, 3),
                ReadNullableString(reader, 4),
                includeViews);
        }
    }

    private static bool TryReadTablesAndViewsFromSchema(
        DataTable rows,
        IDatabaseAdapter adapter,
        DatabaseSchema database,
        (string SchemaName, string TableName)? tableFilter,
        bool includeViews)
    {
        if (!HasColumn(rows, "TABLE_NAME") || !HasColumn(rows, "TABLE_TYPE"))
        {
            return false;
        }

        int rowsRead = 0;
        foreach (DataRow row in rows.Rows)
        {
            string tableName = SchemaString(row, "TABLE_NAME");
            if (string.IsNullOrWhiteSpace(tableName))
            {
                continue;
            }

            string schemaName = SchemaString(row, "TABLE_SCHEMA");
            string type = SchemaString(row, "TABLE_TYPE");
            if (string.IsNullOrWhiteSpace(type))
            {
                continue;
            }

            if (tableFilter.HasValue &&
                (!string.Equals(tableName, tableFilter.Value.TableName, StringComparison.OrdinalIgnoreCase) ||
                 !string.Equals(schemaName, tableFilter.Value.SchemaName, StringComparison.OrdinalIgnoreCase)))
            {
                continue;
            }

            AddTableOrView(
                adapter,
                database,
                schemaName,
                tableName,
                type,
                SchemaNullableString(row, "ENGINE"),
                SchemaNullableString(row, "TABLE_COMMENT"),
                includeViews);
            rowsRead++;
        }

        // An empty collection may mean either an empty database or a provider that
        // returned an unsupported/filtered collection. Let the adapter query decide.
        return rowsRead > 0;
    }

    private static void AddTableOrView(
        IDatabaseAdapter adapter,
        DatabaseSchema database,
        string schemaName,
        string tableName,
        string tableType,
        string? engine,
        string? comment,
        bool includeViews)
    {
        string qualifiedName = adapter.QualifyObjectName(schemaName, tableName);
        if (tableType.Contains("VIEW", StringComparison.OrdinalIgnoreCase))
        {
            if (includeViews)
            {
                database.Views.Add(new ViewSchema { ViewName = qualifiedName });
            }

            return;
        }

        database.Tables.Add(new TableSchema
        {
            TableName = qualifiedName,
            TableType = tableType,
            Engine = engine,
            Comment = comment
        });
    }

    private static void ReadColumns(
        DbConnection connection,
        IDatabaseAdapter adapter,
        string databaseName,
        IReadOnlyDictionary<string, TableSchema> tableLookup,
        IReadOnlyDictionary<string, ViewSchema> viewLookup,
        (string SchemaName, string TableName)? tableFilter)
    {
        if (adapter.Provider != DatabaseProvider.SqlServer)
        {
            DataTable? schemaColumns = TryGetSchema(connection, "Columns");
            if (schemaColumns != null && TryReadColumnsFromSchema(schemaColumns, adapter, tableLookup, viewLookup, tableFilter))
            {
                return;
            }
        }

        string query = adapter.GetListColumnsSql(tableFilter.HasValue);
        using DbCommand command = CreateFilterCommand(connection, query, databaseName, tableFilter);
        using DbDataReader reader = command.ExecuteReader();

        while (reader.Read())
        {
            string qualifiedName = adapter.QualifyObjectName(reader.GetString(0), reader.GetString(1));
            tableLookup.TryGetValue(qualifiedName, out TableSchema? table);
            viewLookup.TryGetValue(qualifiedName, out ViewSchema? view);
            if (table == null && view == null)
            {
                continue;
            }

            string extra = ReadString(reader, 11);
            string? generation = ReadNullableString(reader, 12);
            bool hasGenerationExpression = !string.IsNullOrWhiteSpace(generation) &&
                !string.Equals(generation, "NEVER", StringComparison.OrdinalIgnoreCase);

            bool isIdentity = extra.Contains("auto_increment", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(extra, "YES", StringComparison.OrdinalIgnoreCase) ||
                extra.Contains("identity", StringComparison.OrdinalIgnoreCase);

            bool isComputed = string.Equals(generation, "ALWAYS", StringComparison.OrdinalIgnoreCase) ||
                extra.Contains("generated", StringComparison.OrdinalIgnoreCase) ||
                (adapter.Provider == DatabaseProvider.MySql && hasGenerationExpression);

            var column = new ColumnSchema
            {
                ColumnName = reader.GetString(2),
                OrdinalPosition = ReadInt32(reader, 3),
                DataType = ReadString(reader, 4),
                ColumnType = ReadString(reader, 5),
                Length = ReadInt64(reader, 6),
                Precision = ReadInt32(reader, 7),
                Scale = ReadInt32(reader, 8),
                IsNullable = string.Equals(ReadString(reader, 9), "YES", StringComparison.OrdinalIgnoreCase),
                DefaultValue = ReadNullableString(reader, 10),
                IsIdentity = isIdentity,
                IsComputed = isComputed,
                ComputedDefinition = adapter.Provider == DatabaseProvider.MySql && hasGenerationExpression ? generation : null,
                Collation = ReadNullableString(reader, 13),
                Comment = ReadNullableString(reader, 14)
            };
            if (table != null) table.Columns.Add(column);
            else view!.Columns.Add(column);
        }
    }

    private static bool TryReadColumnsFromSchema(
        DataTable rows,
        IDatabaseAdapter adapter,
        IReadOnlyDictionary<string, TableSchema> tableLookup,
        IReadOnlyDictionary<string, ViewSchema> viewLookup,
        (string SchemaName, string TableName)? tableFilter)
    {
        if (!HasColumn(rows, "TABLE_NAME") || !HasColumn(rows, "COLUMN_NAME"))
        {
            return false;
        }

        int columnsRead = 0;
        foreach (DataRow row in rows.Rows)
        {
            string tableName = SchemaString(row, "TABLE_NAME");
            string schemaName = SchemaString(row, "TABLE_SCHEMA");
            string columnName = SchemaString(row, "COLUMN_NAME");
            if (string.IsNullOrWhiteSpace(tableName) || string.IsNullOrWhiteSpace(columnName))
            {
                continue;
            }

            if (tableFilter.HasValue &&
                (!string.Equals(tableName, tableFilter.Value.TableName, StringComparison.OrdinalIgnoreCase) ||
                 !string.Equals(schemaName, tableFilter.Value.SchemaName, StringComparison.OrdinalIgnoreCase)))
            {
                continue;
            }

            string qualifiedName = adapter.QualifyObjectName(schemaName, tableName);
            tableLookup.TryGetValue(qualifiedName, out TableSchema? table);
            viewLookup.TryGetValue(qualifiedName, out ViewSchema? view);
            if (table == null && view == null)
            {
                continue;
            }

            string dataType = SchemaString(row, "DATA_TYPE");
            string extra = SchemaString(row, "EXTRA");
            string generated = SchemaString(row, "IS_GENERATED");
            string? computedDefinition = SchemaNullableString(row, "GENERATION_EXPRESSION");
            bool isGenerated = !string.IsNullOrWhiteSpace(computedDefinition) ||
                generated.Contains("ALWAYS", StringComparison.OrdinalIgnoreCase) ||
                extra.Contains("generated", StringComparison.OrdinalIgnoreCase);
            bool isIdentity = SchemaBoolean(row, "IS_IDENTITY") ||
                SchemaBoolean(row, "IS_AUTOINCREMENT") ||
                extra.Contains("auto_increment", StringComparison.OrdinalIgnoreCase) ||
                extra.Contains("identity", StringComparison.OrdinalIgnoreCase);

            var column = new ColumnSchema
            {
                ColumnName = columnName,
                OrdinalPosition = SchemaInt32(row, "ORDINAL_POSITION"),
                DataType = dataType,
                ColumnType = SchemaString(row, "COLUMN_TYPE") is { Length: > 0 } columnType ? columnType : dataType,
                Length = SchemaInt64(row, "CHARACTER_MAXIMUM_LENGTH"),
                Precision = SchemaInt32(row, "NUMERIC_PRECISION"),
                Scale = SchemaInt32(row, "NUMERIC_SCALE"),
                IsNullable = string.Equals(SchemaString(row, "IS_NULLABLE"), "YES", StringComparison.OrdinalIgnoreCase),
                DefaultValue = SchemaNullableString(row, "COLUMN_DEFAULT"),
                IsIdentity = isIdentity,
                IsComputed = isGenerated,
                ComputedDefinition = computedDefinition,
                Collation = SchemaNullableString(row, "COLLATION_NAME"),
                Comment = SchemaNullableString(row, "COLUMN_COMMENT")
            };
            if (table != null) table.Columns.Add(column);
            else view!.Columns.Add(column);
            columnsRead++;
        }

        return columnsRead > 0;
    }

    private static DataTable? TryGetSchema(DbConnection connection, string collectionName)
    {
        try
        {
            return connection.GetSchema(collectionName);
        }
        catch (Exception exception) when (exception is DbException or NotSupportedException or ArgumentException)
        {
            return null;
        }
    }

    private static bool HasColumn(DataTable table, string name) =>
        table.Columns.Contains(name);

    private static object? SchemaValue(DataRow row, string name) =>
        row.Table.Columns.Contains(name) && !row.IsNull(name) ? row[name] : null;

    private static string SchemaString(DataRow row, string name) =>
        Convert.ToString(SchemaValue(row, name)) ?? string.Empty;

    private static string? SchemaNullableString(DataRow row, string name) =>
        SchemaValue(row, name) is object value ? Convert.ToString(value) : null;

    private static int SchemaInt32(DataRow row, string name) =>
        int.TryParse(SchemaString(row, name), out int value) ? value : 0;

    private static long SchemaInt64(DataRow row, string name) =>
        long.TryParse(SchemaString(row, name), out long value) ? value : 0;

    private static bool SchemaBoolean(DataRow row, string name) =>
        bool.TryParse(SchemaString(row, name), out bool value) && value;

    private static void ReadConstraints(
        DbConnection connection,
        IDatabaseAdapter adapter,
        string databaseName,
        IReadOnlyDictionary<string, TableSchema> tableLookup,
        (string SchemaName, string TableName)? tableFilter)
    {
        string query = adapter.GetListConstraintsSql(tableFilter.HasValue);
        using DbCommand command = CreateFilterCommand(connection, query, databaseName, tableFilter);
        using DbDataReader reader = command.ExecuteReader();

        var seen = new Dictionary<string, ConstraintSchema>(StringComparer.OrdinalIgnoreCase);
        while (reader.Read())
        {
            string qualifiedName = adapter.QualifyObjectName(reader.GetString(0), reader.GetString(1));
            if (!tableLookup.TryGetValue(qualifiedName, out TableSchema? table))
            {
                continue;
            }

            string name = reader.GetString(2);
            string type = reader.GetString(3);
            string key = qualifiedName + "\0" + name;
            if (!seen.TryGetValue(key, out ConstraintSchema? constraint))
            {
                constraint = new ConstraintSchema { Name = name, Type = type };
                seen.Add(key, constraint);
                table.Constraints.Add(constraint);
            }

            if (!reader.IsDBNull(4))
            {
                constraint.Columns.Add(reader.GetString(4));
            }
        }
    }

    private static void ReadForeignKeys(
        DbConnection connection,
        IDatabaseAdapter adapter,
        string databaseName,
        IReadOnlyDictionary<string, TableSchema> tableLookup,
        (string SchemaName, string TableName)? tableFilter)
    {
        string query = adapter.GetListForeignKeysSql(tableFilter.HasValue);
        using DbCommand command = CreateFilterCommand(connection, query, databaseName, tableFilter);
        using DbDataReader reader = command.ExecuteReader();

        var seen = new Dictionary<string, ConstraintSchema>(StringComparer.OrdinalIgnoreCase);
        while (reader.Read())
        {
            string qualifiedName = adapter.QualifyObjectName(reader.GetString(0), reader.GetString(1));
            if (!tableLookup.TryGetValue(qualifiedName, out TableSchema? table))
            {
                continue;
            }

            string name = reader.GetString(2);
            string? refSchema = ReadNullableString(reader, 3);
            string refTableRaw = ReadString(reader, 4);
            string refTable = string.IsNullOrWhiteSpace(refSchema)
                ? refTableRaw
                : adapter.QualifyObjectName(refSchema, refTableRaw);

            string key = qualifiedName + "\0" + name;
            if (!seen.TryGetValue(key, out ConstraintSchema? constraint))
            {
                constraint = new ConstraintSchema
                {
                    Name = name,
                    Type = "FOREIGN KEY",
                    ReferencedDatabase = adapter.Provider == DatabaseProvider.MySql ? refSchema : null,
                    ReferencedTable = refTable
                };
                seen.Add(key, constraint);
                table.Constraints.Add(constraint);
            }

            string columnName = ReadString(reader, 5);
            string referencedColumn = ReadString(reader, 6);
            constraint.Columns.Add(columnName);
            constraint.ReferencedColumns.Add(referencedColumn);

            ColumnSchema? column = table.Columns.FirstOrDefault(
                item => string.Equals(item.ColumnName, columnName, StringComparison.OrdinalIgnoreCase));
            if (column != null)
            {
                column.IsForeignKey = true;
                column.ForeignKeyTable ??= refTable;
                column.ForeignKeyColumn ??= referencedColumn;
            }
        }
    }

    private static void ReadIndexes(
        DbConnection connection,
        IDatabaseAdapter adapter,
        string databaseName,
        IReadOnlyDictionary<string, TableSchema> tableLookup,
        (string SchemaName, string TableName)? tableFilter)
    {
        string query = adapter.GetListIndexesSql(tableFilter.HasValue);
        using DbCommand command = CreateFilterCommand(connection, query, databaseName, tableFilter);
        using DbDataReader reader = command.ExecuteReader();

        var seen = new Dictionary<string, IndexSchema>(StringComparer.OrdinalIgnoreCase);
        while (reader.Read())
        {
            string qualifiedName = adapter.QualifyObjectName(reader.GetString(0), reader.GetString(1));
            if (!tableLookup.TryGetValue(qualifiedName, out TableSchema? table))
            {
                continue;
            }

            string indexName = reader.GetString(2);
            string key = qualifiedName + "\0" + indexName;
            if (!seen.TryGetValue(key, out IndexSchema? index))
            {
                index = new IndexSchema
                {
                    Name = indexName,
                    IsUnique = adapter.IsUniqueIndexValue(reader.GetValue(3)),
                    IndexType = ReadString(reader, 4)
                };
                seen.Add(key, index);
                table.Indexes.Add(index);
            }

            if (!reader.IsDBNull(5))
            {
                index.Columns.Add(reader.GetString(5));
            }
        }
    }

    private static void ReadViewDefinitions(
        DbConnection connection,
        IDatabaseAdapter adapter,
        DatabaseSchema database)
    {
        string query = adapter.GetListViewsSql();
        if (string.IsNullOrWhiteSpace(query))
        {
            return;
        }

        var views = database.Views.ToDictionary(view => view.ViewName, StringComparer.OrdinalIgnoreCase);
        using (DbCommand command = CreateFilterCommand(connection, query, database.DatabaseName, tableFilter: null))
        using (DbDataReader reader = command.ExecuteReader())
        {
            while (reader.Read())
            {
                string qualifiedName = adapter.QualifyObjectName(reader.GetString(0), reader.GetString(1));
                if (!views.TryGetValue(qualifiedName, out ViewSchema? view))
                {
                    view = new ViewSchema { ViewName = qualifiedName };
                    database.Views.Add(view);
                    views.Add(qualifiedName, view);
                }

                view.Definition = ReadNullableString(reader, 2);
                view.CheckOption = ReadNullableString(reader, 3);
                view.IsUpdatable = string.Equals(ReadNullableString(reader, 4), "YES", StringComparison.OrdinalIgnoreCase);
            }
        }

        foreach (ViewSchema view in database.Views)
        {
            (string schemaName, string viewName) = adapter.SplitQualifiedName(database.DatabaseName, view.ViewName);
            view.Definition = adapter.ReadViewCreateStatement(connection, schemaName, viewName, view.Definition);
        }
    }

    private static void ApplyKeyFlags(IEnumerable<TableSchema> tables)
    {
        foreach (TableSchema table in tables)
        {
            ConstraintSchema? primaryKey = table.Constraints.FirstOrDefault(
                constraint => string.Equals(constraint.Type, "PRIMARY KEY", StringComparison.OrdinalIgnoreCase));
            table.PrimaryKey = primaryKey != null
                ? string.Join(", ", primaryKey.Columns)
                : string.Empty;

            if (primaryKey != null)
            {
                foreach (string columnName in primaryKey.Columns)
                {
                    ColumnSchema? column = table.Columns.FirstOrDefault(
                        item => string.Equals(item.ColumnName, columnName, StringComparison.OrdinalIgnoreCase));
                    if (column != null)
                    {
                        column.IsPrimaryKey = true;
                    }
                }
            }

            table.ForeignKey = string.Join(", ", table.Constraints
                .Where(constraint => string.Equals(constraint.Type, "FOREIGN KEY", StringComparison.OrdinalIgnoreCase))
                .SelectMany(constraint => constraint.Columns.Select((column, index) =>
                    $"{column}: {constraint.ReferencedTable}.{constraint.ReferencedColumns.ElementAtOrDefault(index)}"))
                .Distinct(StringComparer.OrdinalIgnoreCase));

            foreach (IndexSchema index in table.Indexes.Where(index =>
                index.IsUnique &&
                index.Columns.Count == 1 &&
                !string.Equals(index.Name, "PRIMARY", StringComparison.OrdinalIgnoreCase)))
            {
                ColumnSchema? column = table.Columns.FirstOrDefault(
                    item => string.Equals(item.ColumnName, index.Columns[0], StringComparison.OrdinalIgnoreCase));
                if (column != null)
                {
                    column.IsUnique = true;
                }
            }
        }
    }

    private static DbCommand CreateFilterCommand(
        DbConnection connection,
        string sql,
        string databaseName,
        (string SchemaName, string TableName)? tableFilter)
    {
        DbCommand command = connection.CreateCommand();
        command.CommandText = sql;
        AddParameter(command, "databaseName", databaseName);

        if (tableFilter.HasValue)
        {
            AddParameter(command, "schemaName", tableFilter.Value.SchemaName);
            AddParameter(command, "tableName", tableFilter.Value.TableName);
        }

        return command;
    }

    private static void AddParameter(DbCommand command, string name, string value)
    {
        DbParameter parameter = command.CreateParameter();
        parameter.ParameterName = "@" + name;
        parameter.Value = value;
        command.Parameters.Add(parameter);
    }

    private static ColumnSchema FindColumn(TableSchema table, string databaseName, string columnName)
    {
        return table.Columns.FirstOrDefault(
            column => string.Equals(column.ColumnName, columnName, StringComparison.OrdinalIgnoreCase))
            ?? throw new ArgumentException(
                $"Column '{columnName}' was not found in '{databaseName}.{table.TableName}'.",
                nameof(columnName));
    }

    private static SchemaRefreshResult<T> SaveAndCompareSnapshot<T>(
        T current,
        string fullPath,
        string scopeLabel,
        Func<T, T, bool> printChanges)
    {
        string? directory = Path.GetDirectoryName(fullPath);
        if (!string.IsNullOrEmpty(directory))
        {
            Directory.CreateDirectory(directory);
        }

        bool isInitialBaseline = !File.Exists(fullPath);
        bool hasChanges = false;

        if (!isInitialBaseline)
        {
            string previousJson = File.ReadAllText(fullPath);
            T previous = JsonSerializer.Deserialize<T>(previousJson)
                ?? throw new InvalidDataException($"The existing schema snapshot '{fullPath}' is empty or invalid.");

            hasChanges = printChanges(previous, current);
            if (!hasChanges)
            {
                Console.WriteLine($"No schema changes detected for {scopeLabel}.");
            }
        }
        else
        {
            Console.WriteLine($"No previous snapshot found for {scopeLabel}. Saving the initial baseline.");
        }

        string json = JsonSerializer.Serialize(current, WriteJsonOptions);
        File.WriteAllText(fullPath, json);

        return new SchemaRefreshResult<T>
        {
            Current = current,
            SnapshotPath = fullPath,
            IsInitialBaseline = isInitialBaseline,
            HasChanges = hasChanges
        };
    }

    private static bool TryDeserializeFile<T>(string path, out T? value)
    {
        if (!File.Exists(path))
        {
            value = default;
            return false;
        }

        string json = File.ReadAllText(path);
        if (string.IsNullOrWhiteSpace(json))
        {
            value = default;
            return false;
        }

        value = JsonSerializer.Deserialize<T>(json);
        return value != null;
    }

    private string GetServerSnapshotPath(DatabaseProvider provider, string? connectionKey)
    {
        string baseName = Path.GetFileNameWithoutExtension(_serverSnapshotFileName);
        string extension = Path.GetExtension(_serverSnapshotFileName);
        string keySuffix = string.IsNullOrWhiteSpace(connectionKey)
            ? provider.ToString()
            : $"{provider}.{HashKey(connectionKey)}";
        return Path.Combine(_snapshotDirectory, $"{baseName}.{keySuffix}{extension}");
    }

    private string GetScopedSnapshotPath(DatabaseProvider provider, string? connectionKey, params string[] segments)
    {
        char[] invalidChars = Path.GetInvalidFileNameChars();
        foreach (string segment in segments)
        {
            if (string.IsNullOrWhiteSpace(segment) ||
                !string.Equals(Path.GetFileName(segment), segment, StringComparison.Ordinal) ||
                segment.IndexOfAny(invalidChars) >= 0)
            {
                throw new ArgumentException($"Invalid schema identifier '{segment}'.");
            }
        }

        string prefix = string.IsNullOrWhiteSpace(connectionKey)
            ? provider.ToString()
            : $"{provider}.{HashKey(connectionKey)}";
        return Path.Combine(_snapshotDirectory, $"{prefix}.{string.Join('.', segments)}_schema.json");
    }

    private static string HashKey(string connectionKey) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(connectionKey)))[..12];

    private static bool PrintSnapshotChanges(DatabaseServer previous, DatabaseServer current)
    {
        bool foundChanges = false;
        IEqualityComparer<string> comparer = SelectComparer(previous.Databases, current.Databases, db => db.DatabaseName);
        Dictionary<string, DatabaseSchema> previousDatabases = BuildLookup(previous.Databases, db => db.DatabaseName, comparer);
        Dictionary<string, DatabaseSchema> currentDatabases = BuildLookup(current.Databases, db => db.DatabaseName, comparer);

        foreach (string name in currentDatabases.Keys.Except(previousDatabases.Keys, comparer))
        {
            Console.WriteLine($"Added database: {name}");
            foundChanges = true;
        }

        foreach (string name in previousDatabases.Keys.Except(currentDatabases.Keys, comparer))
        {
            Console.WriteLine($"Removed database: {name}");
            foundChanges = true;
        }

        foreach (string name in currentDatabases.Keys.Intersect(previousDatabases.Keys, comparer))
        {
            foundChanges |= PrintDatabaseChanges(previousDatabases[name], currentDatabases[name]);
        }

        return foundChanges;
    }

    private static bool PrintDatabaseChanges(DatabaseSchema oldDatabase, DatabaseSchema newDatabase)
    {
        bool foundChanges = false;
        string name = newDatabase.DatabaseName;

        if (oldDatabase.DefaultCharacterSet != newDatabase.DefaultCharacterSet ||
            oldDatabase.DefaultCollation != newDatabase.DefaultCollation)
        {
            Console.WriteLine($"Modified database defaults: {name}");
            foundChanges |= PrintValueChange("DefaultCharacterSet", oldDatabase.DefaultCharacterSet, newDatabase.DefaultCharacterSet);
            foundChanges |= PrintValueChange("DefaultCollation", oldDatabase.DefaultCollation, newDatabase.DefaultCollation);
        }

        foundChanges |= PrintNamedChanges(
            $"table in {name}", oldDatabase.Tables, newDatabase.Tables, table => table.TableName,
            (oldTable, newTable) => PrintTableChanges(name, oldTable, newTable));
        foundChanges |= PrintNamedChanges(
            $"view in {name}", oldDatabase.Views, newDatabase.Views, view => view.ViewName,
            PrintJsonChange);
        foundChanges |= PrintNamedChanges(
            $"stored procedure in {name}", oldDatabase.Procedures, newDatabase.Procedures,
            routine => RoutineKey(routine.SchemaName, routine.SpecificName, routine.RoutineType), PrintJsonChange);
        foundChanges |= PrintNamedChanges(
            $"function in {name}", oldDatabase.Functions, newDatabase.Functions,
            routine => RoutineKey(routine.SchemaName, routine.SpecificName, routine.RoutineType), PrintJsonChange);

        return foundChanges;
    }

    private static bool PrintNamedChanges<T>(
        string entityType,
        IReadOnlyCollection<T> previousItems,
        IReadOnlyCollection<T> currentItems,
        Func<T, string> getName,
        Action<T, T> printModified) where T : class
    {
        bool foundChanges = false;
        IEqualityComparer<string> comparer = SelectComparer(previousItems, currentItems, getName);
        Dictionary<string, T> previousByName = BuildLookup(previousItems, getName, comparer);
        Dictionary<string, T> currentByName = BuildLookup(currentItems, getName, comparer);

        foreach (string name in currentByName.Keys.Except(previousByName.Keys, comparer))
        {
            Console.WriteLine($"Added {entityType}: {name}");
            foundChanges = true;
        }

        foreach (string name in previousByName.Keys.Except(currentByName.Keys, comparer))
        {
            Console.WriteLine($"Removed {entityType}: {name}");
            foundChanges = true;
        }

        foreach (string name in currentByName.Keys.Intersect(previousByName.Keys, comparer))
        {
            T oldItem = previousByName[name];
            T newItem = currentByName[name];
            if (!string.Equals(JsonSerializer.Serialize(oldItem), JsonSerializer.Serialize(newItem), StringComparison.Ordinal))
            {
                Console.WriteLine($"Modified {entityType}: {name}");
                printModified(oldItem, newItem);
                foundChanges = true;
            }
        }

        return foundChanges;
    }

    private static bool PrintTableChanges(string databaseName, TableSchema oldTable, TableSchema newTable)
    {
        bool foundChanges = false;
        foundChanges |= PrintValueChange("TableType", oldTable.TableType, newTable.TableType);
        foundChanges |= PrintValueChange("Engine", oldTable.Engine, newTable.Engine);
        foundChanges |= PrintValueChange("Comment", oldTable.Comment, newTable.Comment);
        foundChanges |= PrintValueChange("PrimaryKey", oldTable.PrimaryKey, newTable.PrimaryKey);
        foundChanges |= PrintValueChange("ForeignKey", oldTable.ForeignKey, newTable.ForeignKey);

        foundChanges |= PrintNamedChanges($"column in {databaseName}.{newTable.TableName}",
            oldTable.Columns, newTable.Columns, column => column.ColumnName,
            (oldColumn, newColumn) => PrintColumnChanges(oldColumn, newColumn));
        foundChanges |= PrintNamedChanges($"index in {databaseName}.{newTable.TableName}",
            oldTable.Indexes, newTable.Indexes, index => index.Name, PrintJsonChange);
        foundChanges |= PrintNamedChanges($"constraint in {databaseName}.{newTable.TableName}",
            oldTable.Constraints, newTable.Constraints, constraint => constraint.Name, PrintJsonChange);

        return foundChanges;
    }

    private static bool PrintColumnChanges(ColumnSchema oldColumn, ColumnSchema newColumn)
    {
        bool foundChanges = false;
        foundChanges |= PrintValueChange("OrdinalPosition", oldColumn.OrdinalPosition, newColumn.OrdinalPosition);
        foundChanges |= PrintValueChange("DataType", oldColumn.DataType, newColumn.DataType);
        foundChanges |= PrintValueChange("ColumnType", oldColumn.ColumnType, newColumn.ColumnType);
        foundChanges |= PrintValueChange("IsNullable", oldColumn.IsNullable, newColumn.IsNullable);
        foundChanges |= PrintValueChange("DefaultValue", oldColumn.DefaultValue, newColumn.DefaultValue);
        foundChanges |= PrintValueChange("Length", oldColumn.Length, newColumn.Length);
        foundChanges |= PrintValueChange("Precision", oldColumn.Precision, newColumn.Precision);
        foundChanges |= PrintValueChange("Scale", oldColumn.Scale, newColumn.Scale);
        foundChanges |= PrintValueChange("IsPrimaryKey", oldColumn.IsPrimaryKey, newColumn.IsPrimaryKey);
        foundChanges |= PrintValueChange("IsForeignKey", oldColumn.IsForeignKey, newColumn.IsForeignKey);
        foundChanges |= PrintValueChange("ForeignKeyTable", oldColumn.ForeignKeyTable, newColumn.ForeignKeyTable);
        foundChanges |= PrintValueChange("ForeignKeyColumn", oldColumn.ForeignKeyColumn, newColumn.ForeignKeyColumn);
        foundChanges |= PrintValueChange("IsUnique", oldColumn.IsUnique, newColumn.IsUnique);
        foundChanges |= PrintValueChange("IsIdentity", oldColumn.IsIdentity, newColumn.IsIdentity);
        foundChanges |= PrintValueChange("IsComputed", oldColumn.IsComputed, newColumn.IsComputed);
        foundChanges |= PrintValueChange("ComputedDefinition", oldColumn.ComputedDefinition, newColumn.ComputedDefinition);
        foundChanges |= PrintValueChange("Collation", oldColumn.Collation, newColumn.Collation);
        foundChanges |= PrintValueChange("Comment", oldColumn.Comment, newColumn.Comment);
        return foundChanges;
    }

    private static bool PrintValueChange(string propertyName, object? oldValue, object? newValue)
    {
        if (Equals(oldValue, newValue))
        {
            return false;
        }

        Console.WriteLine($"  {propertyName}: {oldValue ?? "<null>"} -> {newValue ?? "<null>"}");
        return true;
    }

    private static void PrintJsonChange<T>(T oldValue, T newValue)
    {
        Console.WriteLine($"  Previous: {JsonSerializer.Serialize(oldValue)}");
        Console.WriteLine($"  Current:  {JsonSerializer.Serialize(newValue)}");
    }

    private static string ReadString(DbDataReader reader, int ordinal) =>
        reader.IsDBNull(ordinal) ? string.Empty : Convert.ToString(reader.GetValue(ordinal)) ?? string.Empty;

    private static string? ReadNullableString(DbDataReader reader, int ordinal) =>
        reader.IsDBNull(ordinal) ? null : Convert.ToString(reader.GetValue(ordinal));

    private static int ReadInt32(DbDataReader reader, int ordinal) =>
        reader.IsDBNull(ordinal) ? 0 : Convert.ToInt32(reader.GetValue(ordinal));

    private static long ReadInt64(DbDataReader reader, int ordinal) =>
        reader.IsDBNull(ordinal) ? 0 : Convert.ToInt64(reader.GetValue(ordinal));

    private static IEqualityComparer<string> SelectComparer<T>(
        IReadOnlyCollection<T> previousItems,
        IReadOnlyCollection<T> currentItems,
        Func<T, string> getName)
    {
        return HasCaseInsensitiveCollisions(previousItems, getName) ||
               HasCaseInsensitiveCollisions(currentItems, getName)
            ? StringComparer.Ordinal
            : StringComparer.OrdinalIgnoreCase;
    }

    private static bool HasCaseInsensitiveCollisions<T>(IEnumerable<T> items, Func<T, string> getName)
    {
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (T item in items)
        {
            if (!seen.Add(getName(item)))
            {
                return true;
            }
        }

        return false;
    }

    private static Dictionary<string, T> BuildLookup<T>(
        IEnumerable<T> items,
        Func<T, string> getName,
        IEqualityComparer<string> comparer)
    {
        var lookup = new Dictionary<string, T>(comparer);
        foreach (T item in items)
        {
            lookup.TryAdd(getName(item), item);
        }

        return lookup;
    }
}
