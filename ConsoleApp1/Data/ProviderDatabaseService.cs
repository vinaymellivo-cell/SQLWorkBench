using System.Data.Common;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using MySql.Data.MySqlClient;

namespace ConsoleApp1;

public sealed class ProviderDatabaseService(EngineConfig config)
{
    public DatabaseServer CaptureServer(string? connectionName = null, bool includeSystemDatabases = false)
    {
        DatabaseProvider provider = config.ResolveProvider(connectionName);
        string connectionString = config.ResolveConnectionString(connectionName);
        using DbConnection connection = ProviderConnectionFactory.CreateConnection(provider, connectionString);
        connection.Open();
        string serverVersion = connection.ServerVersion;
        List<string> databaseNames = ReadDatabaseNames(connection, provider)
            .Where(name => includeSystemDatabases || !IsSystemDatabase(provider, name))
            .Where(name => config.AllowedDatabases.Count == 0 || config.AllowedDatabases.Contains(name, StringComparer.OrdinalIgnoreCase))
            .ToList();
        var server = new DatabaseServer
        {
            ServerName = connection.DataSource,
            ServerVersion = serverVersion,
            SnapshotUtc = DateTime.UtcNow
        };

        foreach (string databaseName in databaseNames)
        {
            server.Databases.Add(CaptureDatabase(provider, connectionString, databaseName));
        }

        return server;
    }

    public EngineResult Execute(EngineRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        try
        {
            if (request.Operation == EngineOperation.Refresh)
            {
                DatabaseProvider refreshProvider = config.ResolveProvider(request.Connection);
                DatabaseServer server = CaptureServer(request.Connection, request.IncludeSystemDatabases);
                if (request.DryRun)
                {
                    return new EngineResult { Success = true, Operation = request.Operation, DryRun = true, Schema = server };
                }

                (string snapshotPath, bool hasChanges, bool isInitialBaseline) = SaveSnapshot(request.Connection, refreshProvider, server);
                return new EngineResult
                {
                    Success = true,
                    Operation = request.Operation,
                    Schema = server,
                    SnapshotPath = snapshotPath,
                    HasChanges = hasChanges,
                    IsInitialBaseline = isInitialBaseline
                };
            }

            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            DatabaseProvider provider = config.ResolveProvider(request.Connection);
            ValidateDatabase(request.DatabaseName);
            bool isSystemDatabase = IsSystemDatabase(provider, request.DatabaseName);
            if (request.Operation is EngineOperation.Insert or EngineOperation.Update or EngineOperation.Delete &&
                isSystemDatabase && !request.DryRun)
            {
                throw new InvalidOperationException($"Database '{request.DatabaseName}' is a system database and is read-only.");
            }
            if (request.Operation is EngineOperation.Insert or EngineOperation.Update or EngineOperation.Delete &&
                !config.AllowWriteOperations && !request.DryRun)
            {
                throw new InvalidOperationException("Write operations are disabled by configuration. Enable AllowWriteOperations or select Preview only.");
            }

            string connectionString = config.ResolveConnectionString(request.Connection);
            DatabaseSchema schema = CaptureDatabase(provider, connectionString, request.DatabaseName);
            if (request.Operation == EngineOperation.Inspect)
            {
                object inspected = string.IsNullOrWhiteSpace(request.TableName)
                    ? schema
                    : schema.Tables.FirstOrDefault(table => string.Equals(table.TableName, request.TableName, StringComparison.OrdinalIgnoreCase))
                        ?? throw new ArgumentException($"Table '{request.TableName}' was not found in database '{request.DatabaseName}'.");
                return new EngineResult { Success = true, Operation = request.Operation, Schema = inspected };
            }

            ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);
            TableSchema tableSchema = schema.Tables.FirstOrDefault(table => string.Equals(table.TableName, request.TableName, StringComparison.OrdinalIgnoreCase))
                ?? throw new ArgumentException($"Table '{request.TableName}' was not found in database '{request.DatabaseName}'.");
            return ExecuteCrud(request, provider, connectionString, tableSchema);
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException or IOException or UnauthorizedAccessException or JsonException)
        {
            return EngineResult.Fail(request.Operation, ex.Message, request.DryRun);
        }
    }

    public EngineResult GetDatabaseDiagram(DatabaseDiagramRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        try
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            DatabaseProvider provider = config.ResolveProvider(request.Connection);
            ValidateDatabase(request.DatabaseName);

            string connectionString = config.ResolveConnectionString(request.Connection);
            DatabaseSchema database = CaptureDatabase(provider, connectionString, request.DatabaseName);
            using DbConnection connection = ProviderConnectionFactory.CreateConnection(provider, connectionString, request.DatabaseName);
            connection.Open();

            foreach (TableSchema table in database.Tables)
            {
                int separator = provider == DatabaseProvider.MySql ? -1 : table.TableName.LastIndexOf('.');
                string schemaName = separator < 0 ? request.DatabaseName : table.TableName[..separator];
                string tableName = separator < 0 ? table.TableName : table.TableName[(separator + 1)..];
                LoadConstraints(connection, provider, schemaName, tableName, table);
                LoadForeignKeys(connection, provider, schemaName, tableName, table);
                ApplyKeyFlags(table);
            }

            return new EngineResult { Success = true, Operation = EngineOperation.Inspect, Schema = database };
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
        {
            return EngineResult.Fail(EngineOperation.Inspect, ex.Message);
        }
    }

    public EngineResult GetTableDetails(TableDetailsRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        try
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);
            DatabaseProvider provider = config.ResolveProvider(request.Connection);
            ValidateDatabase(request.DatabaseName);

            string connectionString = config.ResolveConnectionString(request.Connection);
            DatabaseSchema database = CaptureDatabase(provider, connectionString, request.DatabaseName);
            string requestedQualifiedName = string.IsNullOrWhiteSpace(request.SchemaName)
                ? request.TableName
                : request.SchemaName + "." + request.TableName;
            TableSchema table = database.Tables.FirstOrDefault(item =>
                    string.Equals(item.TableName, requestedQualifiedName, StringComparison.OrdinalIgnoreCase) ||
                    string.IsNullOrWhiteSpace(request.SchemaName) &&
                    string.Equals(item.TableName.Split('.').Last(), request.TableName, StringComparison.OrdinalIgnoreCase))
                ?? throw new ArgumentException($"Table '{requestedQualifiedName}' was not found in database '{request.DatabaseName}'.");

            string schemaName = provider == DatabaseProvider.MySql
                ? request.DatabaseName
                : request.SchemaName ?? (table.TableName.Contains('.') ? table.TableName[..table.TableName.LastIndexOf('.')] : "public");
            string tableName = request.TableName;
            using DbConnection connection = ProviderConnectionFactory.CreateConnection(provider, connectionString, request.DatabaseName);
            connection.Open();
            LoadConstraints(connection, provider, schemaName, tableName, table);
            LoadForeignKeys(connection, provider, schemaName, tableName, table);
            LoadIndexes(connection, provider, schemaName, tableName, table);
            ApplyKeyFlags(table);

            return new EngineResult { Success = true, Operation = EngineOperation.Inspect, Schema = table };
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
        {
            return EngineResult.Fail(EngineOperation.Inspect, ex.Message);
        }
    }

    private (string SnapshotPath, bool HasChanges, bool IsInitialBaseline) SaveSnapshot(string? connectionName, DatabaseProvider provider, DatabaseServer server)
    {
        string name = string.IsNullOrWhiteSpace(connectionName) ? config.DefaultConnection : connectionName;
        string connectionHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(name)));
        string baseName = Path.GetFileNameWithoutExtension(config.SnapshotFileName);
        string extension = Path.GetExtension(config.SnapshotFileName);
        string snapshotPath = Path.Combine(config.GetSnapshotDirectory(), $"{baseName}.{provider}.{connectionHash}{extension}");
        Directory.CreateDirectory(Path.GetDirectoryName(snapshotPath)!);

        bool isInitialBaseline = !File.Exists(snapshotPath);
        bool hasChanges = false;
        if (!isInitialBaseline)
        {
            string previousJson = File.ReadAllText(snapshotPath);
            DatabaseServer previous = JsonSerializer.Deserialize<DatabaseServer>(previousJson)
                ?? throw new InvalidDataException($"The existing schema snapshot '{snapshotPath}' is empty or invalid.");
            hasChanges = !string.Equals(
                JsonSerializer.Serialize(previous.Databases),
                JsonSerializer.Serialize(server.Databases),
                StringComparison.Ordinal);
        }

        File.WriteAllText(snapshotPath, JsonSerializer.Serialize(server, new JsonSerializerOptions { WriteIndented = true }));
        return (snapshotPath, hasChanges, isInitialBaseline);
    }

    private EngineResult ExecuteCrud(EngineRequest request, DatabaseProvider provider, string connectionString, TableSchema table)
    {
        string tableSql = QuoteTable(provider, table.TableName);
        var parameters = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        var sql = new System.Text.StringBuilder();
        int parameterIndex = 0;
        EngineOperation operation = request.Operation;

        if (operation == EngineOperation.Select)
        {
            List<string> columns = request.Columns == null || request.Columns.Count == 0
                ? table.Columns.Select(column => column.ColumnName).ToList()
                : request.Columns;
            ValidateColumns(table, columns);
            sql.Append("SELECT ").Append(string.Join(", ", columns.Select(column => QuoteIdentifier(provider, column))))
                .Append(" FROM ").Append(tableSql);
            AppendFilters(sql, parameters, request, table, provider, ref parameterIndex);
            if (request.OrderBy is { Count: > 0 })
            {
                foreach (OrderByClause orderBy in request.OrderBy) ValidateColumns(table, [orderBy.Column]);
                sql.Append(" ORDER BY ").Append(string.Join(", ", request.OrderBy.Select(orderBy =>
                    QuoteIdentifier(provider, orderBy.Column) + (orderBy.Descending ? " DESC" : " ASC"))));
            }
            int limit = Math.Clamp(request.Limit ?? config.DefaultSelectLimit ?? 100, 1, 1000);
            if (provider == DatabaseProvider.SqlServer)
            {
                if (request.OrderBy == null || request.OrderBy.Count == 0)
                {
                    sql.Append(" ORDER BY (SELECT 1)");
                }
                sql.Append(" OFFSET ").Append(Math.Max(0, request.Offset ?? 0)).Append(" ROWS FETCH NEXT ").Append(limit).Append(" ROWS ONLY");
            }
            else
            {
                sql.Append(" LIMIT ").Append(limit);
                if (request.Offset is int offset && offset > 0) sql.Append(" OFFSET ").Append(offset);
            }
        }
        else if (operation == EngineOperation.Insert)
        {
            IReadOnlyDictionary<string, object?> values = request.Values ?? throw new ArgumentException("Values are required for insert operations.");
            ValidateValues(table, values, allowNullIdentity: true);
            if (values.Count == 0) throw new ArgumentException("At least one column value is required for insert.");
            KeyValuePair<string, object?>[] insertValues = values.Where(value =>
            {
                ColumnSchema column = table.Columns.First(candidate => string.Equals(candidate.ColumnName, value.Key, StringComparison.OrdinalIgnoreCase));
                return !(column.IsIdentity && Normalize(value.Value) is null or DBNull);
            }).ToArray();
            sql.Append("INSERT INTO ").Append(tableSql);
            if (insertValues.Length == 0)
            {
                sql.Append(" DEFAULT VALUES");
            }
            else
            {
                sql.Append(" (").Append(string.Join(", ", insertValues.Select(value => QuoteIdentifier(provider, value.Key)))).Append(") VALUES (");
                for (int index = 0; index < insertValues.Length; index++)
                {
                    if (index > 0) sql.Append(", ");
                    string name = "value" + index;
                    sql.Append('@').Append(name);
                    ColumnSchema column = table.Columns.First(candidate => string.Equals(candidate.ColumnName, insertValues[index].Key, StringComparison.OrdinalIgnoreCase));
                    parameters[name] = NormalizeForColumn(insertValues[index].Value, column, provider);
                }
                sql.Append(')');
            }
        }
        else if (operation == EngineOperation.Update)
        {
            IReadOnlyDictionary<string, object?> values = request.Values ?? throw new ArgumentException("Values are required for update operations.");
            if (values.Count == 0) throw new ArgumentException("At least one column value is required for update.");
            ValidateValues(table, values);
            sql.Append("UPDATE ").Append(tableSql).Append(" SET ");
            int index = 0;
            foreach (KeyValuePair<string, object?> value in values)
            {
                if (index > 0) sql.Append(", ");
                string name = "value" + index++;
                sql.Append(QuoteIdentifier(provider, value.Key)).Append(" = @").Append(name);
                ColumnSchema column = table.Columns.First(candidate => string.Equals(candidate.ColumnName, value.Key, StringComparison.OrdinalIgnoreCase));
                parameters[name] = NormalizeForColumn(value.Value, column, provider);
            }
            AppendFilters(sql, parameters, request, table, provider, ref parameterIndex);
            if (!HasFilters(request)) throw new ArgumentException("Update operations require at least one match filter.");
        }
        else if (operation == EngineOperation.Delete)
        {
            sql.Append("DELETE FROM ").Append(tableSql);
            AppendFilters(sql, parameters, request, table, provider, ref parameterIndex);
            if (!HasFilters(request)) throw new ArgumentException("Delete operations require at least one match filter.");
        }
        else
        {
            throw new ArgumentException($"Operation '{operation}' is not supported by this database provider.");
        }

        var generated = new GeneratedSqlCommand { Sql = sql.ToString(), Parameters = parameters };
        if (request.DryRun)
        {
            return new EngineResult { Success = true, Operation = operation, DryRun = true, GeneratedSql = generated };
        }

        using DbConnection connection = ProviderConnectionFactory.CreateConnection(provider, connectionString, request.DatabaseName);
        connection.Open();
        using DbCommand command = connection.CreateCommand();
        command.CommandText = generated.Sql;
        AddParameters(command, parameters);
        if (operation == EngineOperation.Select)
        {
            var rows = new List<Dictionary<string, object?>>();
            using DbDataReader reader = command.ExecuteReader();
            while (reader.Read())
            {
                var row = new Dictionary<string, object?>(reader.FieldCount, StringComparer.OrdinalIgnoreCase);
                for (int field = 0; field < reader.FieldCount; field++) row[reader.GetName(field)] = reader.IsDBNull(field) ? null : reader.GetValue(field);
                rows.Add(row);
            }
            return new EngineResult { Success = true, Operation = operation, Rows = rows, AffectedRows = rows.Count, GeneratedSql = generated };
        }

        int affectedRows = command.ExecuteNonQuery();
        return new EngineResult { Success = true, Operation = operation, AffectedRows = affectedRows, GeneratedSql = generated };
    }

    private DatabaseSchema CaptureDatabase(DatabaseProvider provider, string connectionString, string databaseName)
    {
        using DbConnection connection = ProviderConnectionFactory.CreateConnection(provider, connectionString, databaseName);
        connection.Open();
        string tableQuery = provider switch
        {
            DatabaseProvider.MySql => "SELECT TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME",
            DatabaseProvider.PostgreSql => "SELECT table_schema, table_name, table_type FROM information_schema.tables WHERE table_schema NOT IN ('information_schema', 'pg_catalog') ORDER BY table_schema, table_name",
            DatabaseProvider.SqlServer => "SELECT TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE FROM INFORMATION_SCHEMA.TABLES ORDER BY TABLE_SCHEMA, TABLE_NAME",
            _ => throw new ArgumentOutOfRangeException(nameof(provider))
        };

        var result = new DatabaseSchema { DatabaseName = databaseName };
        var tableNames = new List<(string Schema, string Name, bool IsView)>();
        using (DbCommand command = connection.CreateCommand())
        {
            command.CommandText = tableQuery;
            using DbDataReader reader = command.ExecuteReader();
            while (reader.Read())
            {
                string schemaName = reader.GetString(0);
                string tableName = reader.GetString(1);
                bool isView = string.Equals(Convert.ToString(reader.GetValue(2)), "VIEW", StringComparison.OrdinalIgnoreCase);
                tableNames.Add((schemaName, tableName, isView));
                if (isView) result.Views.Add(new ViewSchema { ViewName = QualifyObject(provider, schemaName, tableName) });
            }
        }

        string columnQuery = provider switch
        {
            DatabaseProvider.MySql => "SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, ORDINAL_POSITION, DATA_TYPE, COLUMN_TYPE, CHARACTER_MAXIMUM_LENGTH, NUMERIC_PRECISION, NUMERIC_SCALE, IS_NULLABLE, COLUMN_DEFAULT, EXTRA, CASE WHEN EXTRA LIKE '%GENERATED%' THEN 'GENERATED' ELSE '' END, COLUMN_COMMENT FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME, ORDINAL_POSITION",
            DatabaseProvider.PostgreSql => "SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, ORDINAL_POSITION, DATA_TYPE, COALESCE(udt_name, data_type), CHARACTER_MAXIMUM_LENGTH, NUMERIC_PRECISION, NUMERIC_SCALE, IS_NULLABLE, COLUMN_DEFAULT, IS_IDENTITY, IS_GENERATED, '' FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA NOT IN ('information_schema', 'pg_catalog') ORDER BY TABLE_SCHEMA, TABLE_NAME, ORDINAL_POSITION",
            DatabaseProvider.SqlServer => "SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, ORDINAL_POSITION, DATA_TYPE, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, NUMERIC_PRECISION, NUMERIC_SCALE, IS_NULLABLE, COLUMN_DEFAULT, CASE WHEN COLUMNPROPERTY(OBJECT_ID(QUOTENAME(TABLE_SCHEMA) + '.' + QUOTENAME(TABLE_NAME)), COLUMN_NAME, 'IsIdentity') = 1 THEN 'YES' ELSE 'NO' END, CASE WHEN COLUMNPROPERTY(OBJECT_ID(QUOTENAME(TABLE_SCHEMA) + '.' + QUOTENAME(TABLE_NAME)), COLUMN_NAME, 'IsComputed') = 1 THEN 'ALWAYS' ELSE 'NEVER' END, '' FROM INFORMATION_SCHEMA.COLUMNS ORDER BY TABLE_SCHEMA, TABLE_NAME, ORDINAL_POSITION",
            _ => throw new ArgumentOutOfRangeException(nameof(provider))
        };

        var tableLookup = new Dictionary<string, TableSchema>(StringComparer.OrdinalIgnoreCase);
        foreach ((string schemaName, string tableName, bool isView) in tableNames)
        {
            if (isView) continue;
            var table = new TableSchema { TableName = QualifyObject(provider, schemaName, tableName) };
            tableLookup[MakeObjectKey(schemaName, tableName)] = table;
            result.Tables.Add(table);
        }

        using (DbCommand command = connection.CreateCommand())
        {
            command.CommandText = columnQuery;
            using DbDataReader reader = command.ExecuteReader();
            while (reader.Read())
            {
                string schemaName = reader.GetString(0);
                string tableName = reader.GetString(1);
                if (!tableLookup.TryGetValue(MakeObjectKey(schemaName, tableName), out TableSchema? table)) continue;
                table.Columns.Add(new ColumnSchema
                {
                    ColumnName = reader.GetString(2),
                    OrdinalPosition = Convert.ToInt32(reader.GetValue(3)),
                    DataType = ReadString(reader, 4),
                    ColumnType = ReadString(reader, 5),
                    Length = ReadInt64(reader, 6),
                    Precision = Convert.ToInt32(ReadInt64(reader, 7)),
                    Scale = Convert.ToInt32(ReadInt64(reader, 8)),
                    IsNullable = string.Equals(ReadString(reader, 9), "YES", StringComparison.OrdinalIgnoreCase),
                    DefaultValue = ReadNullableString(reader, 10),
                    IsIdentity = ReadString(reader, 11).Contains("auto_increment", StringComparison.OrdinalIgnoreCase) || ReadString(reader, 11).Equals("YES", StringComparison.OrdinalIgnoreCase) || ReadString(reader, 11).Contains("identity", StringComparison.OrdinalIgnoreCase),
                    IsComputed = ReadString(reader, 12).Contains("GENERATED", StringComparison.OrdinalIgnoreCase) || ReadString(reader, 12).Equals("ALWAYS", StringComparison.OrdinalIgnoreCase),
                    Comment = ReadNullableString(reader, 13)
                });
            }
        }
        return result;
    }

    private static void LoadConstraints(DbConnection connection, DatabaseProvider provider, string schemaName, string tableName, TableSchema table)
    {
        string query = provider switch
        {
            DatabaseProvider.MySql => "SELECT tc.CONSTRAINT_NAME, tc.CONSTRAINT_TYPE, kcu.COLUMN_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu ON tc.CONSTRAINT_SCHEMA = kcu.CONSTRAINT_SCHEMA AND tc.TABLE_NAME = kcu.TABLE_NAME AND tc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME WHERE tc.TABLE_SCHEMA = @schemaName AND tc.TABLE_NAME = @tableName AND tc.CONSTRAINT_TYPE IN ('PRIMARY KEY', 'UNIQUE') ORDER BY tc.CONSTRAINT_NAME, kcu.ORDINAL_POSITION",
            DatabaseProvider.PostgreSql or DatabaseProvider.SqlServer => "SELECT tc.CONSTRAINT_NAME, tc.CONSTRAINT_TYPE, kcu.COLUMN_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu ON tc.CONSTRAINT_CATALOG = kcu.CONSTRAINT_CATALOG AND tc.CONSTRAINT_SCHEMA = kcu.CONSTRAINT_SCHEMA AND tc.TABLE_NAME = kcu.TABLE_NAME AND tc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME WHERE tc.TABLE_SCHEMA = @schemaName AND tc.TABLE_NAME = @tableName AND tc.CONSTRAINT_TYPE IN ('PRIMARY KEY', 'UNIQUE') ORDER BY tc.CONSTRAINT_NAME, kcu.ORDINAL_POSITION",
            _ => throw new ArgumentOutOfRangeException(nameof(provider))
        };

        using DbCommand command = CreateMetadataCommand(connection, query, schemaName, tableName);
        using DbDataReader reader = command.ExecuteReader();
        var constraints = new Dictionary<string, ConstraintSchema>(StringComparer.OrdinalIgnoreCase);
        while (reader.Read())
        {
            string name = reader.GetString(0);
            string type = reader.GetString(1);
            string columnName = reader.GetString(2);
            if (!constraints.TryGetValue(name, out ConstraintSchema? constraint))
            {
                constraint = new ConstraintSchema { Name = name, Type = type };
                constraints.Add(name, constraint);
                table.Constraints.Add(constraint);
            }
            constraint.Columns.Add(columnName);
        }
    }

    private static void LoadForeignKeys(DbConnection connection, DatabaseProvider provider, string schemaName, string tableName, TableSchema table)
    {
        string query = provider switch
        {
            DatabaseProvider.MySql => "SELECT CONSTRAINT_NAME, REFERENCED_TABLE_SCHEMA, REFERENCED_TABLE_NAME, COLUMN_NAME, REFERENCED_COLUMN_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = @schemaName AND TABLE_NAME = @tableName AND REFERENCED_TABLE_NAME IS NOT NULL ORDER BY CONSTRAINT_NAME, ORDINAL_POSITION",
            DatabaseProvider.PostgreSql => "SELECT CONSTRAINT_NAME, REFERENCED_TABLE_SCHEMA, REFERENCED_TABLE_NAME, COLUMN_NAME, REFERENCED_COLUMN_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = @schemaName AND TABLE_NAME = @tableName AND REFERENCED_TABLE_NAME IS NOT NULL ORDER BY CONSTRAINT_NAME, ORDINAL_POSITION",
            DatabaseProvider.SqlServer => "SELECT fk.name, rs.name, rt.name, pc.name, rc.name FROM sys.foreign_keys fk JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id JOIN sys.tables pt ON pt.object_id = fk.parent_object_id JOIN sys.schemas ps ON ps.schema_id = pt.schema_id JOIN sys.columns pc ON pc.object_id = pt.object_id AND pc.column_id = fkc.parent_column_id JOIN sys.tables rt ON rt.object_id = fk.referenced_object_id JOIN sys.schemas rs ON rs.schema_id = rt.schema_id JOIN sys.columns rc ON rc.object_id = rt.object_id AND rc.column_id = fkc.referenced_column_id WHERE ps.name = @schemaName AND pt.name = @tableName ORDER BY fk.name, fkc.constraint_column_id",
            _ => throw new ArgumentOutOfRangeException(nameof(provider))
        };

        using DbCommand command = CreateMetadataCommand(connection, query, schemaName, tableName);
        using DbDataReader reader = command.ExecuteReader();
        var constraints = new Dictionary<string, ConstraintSchema>(StringComparer.OrdinalIgnoreCase);
        while (reader.Read())
        {
            string name = reader.GetString(0);
            if (!constraints.TryGetValue(name, out ConstraintSchema? constraint))
            {
                constraint = new ConstraintSchema
                {
                    Name = name,
                    Type = "FOREIGN KEY",
                    ReferencedDatabase = provider == DatabaseProvider.MySql ? ReadNullableString(reader, 1) : null,
                    ReferencedTable = provider == DatabaseProvider.MySql
                        ? ReadString(reader, 2)
                        : ReadString(reader, 1) + "." + ReadString(reader, 2)
                };
                constraints.Add(name, constraint);
                table.Constraints.Add(constraint);
            }
            constraint.Columns.Add(ReadString(reader, 3));
            constraint.ReferencedColumns.Add(ReadString(reader, 4));
        }
    }

    private static void LoadIndexes(DbConnection connection, DatabaseProvider provider, string schemaName, string tableName, TableSchema table)
    {
        string query = provider switch
        {
            DatabaseProvider.MySql => "SELECT INDEX_NAME, NON_UNIQUE, INDEX_TYPE, COLUMN_NAME FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = @schemaName AND TABLE_NAME = @tableName ORDER BY INDEX_NAME, SEQ_IN_INDEX",
            DatabaseProvider.PostgreSql => "SELECT i.relname, ix.indisunique, am.amname, a.attname FROM pg_class t JOIN pg_namespace n ON n.oid = t.relnamespace JOIN pg_index ix ON ix.indrelid = t.oid JOIN pg_class i ON i.oid = ix.indexrelid JOIN pg_am am ON am.oid = i.relam JOIN LATERAL unnest(ix.indkey) WITH ORDINALITY AS k(attnum, ord) ON TRUE LEFT JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum WHERE n.nspname = @schemaName AND t.relname = @tableName AND k.ord <= ix.indnkeyatts ORDER BY i.relname, k.ord",
            DatabaseProvider.SqlServer => "SELECT i.name, i.is_unique, i.type_desc, c.name FROM sys.indexes i JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id JOIN sys.tables t ON t.object_id = i.object_id JOIN sys.schemas s ON s.schema_id = t.schema_id WHERE s.name = @schemaName AND t.name = @tableName AND i.name IS NOT NULL AND i.is_hypothetical = 0 AND ic.key_ordinal > 0 ORDER BY i.name, ic.key_ordinal",
            _ => throw new ArgumentOutOfRangeException(nameof(provider))
        };

        using DbCommand command = CreateMetadataCommand(connection, query, schemaName, tableName);
        using DbDataReader reader = command.ExecuteReader();
        var indexes = new Dictionary<string, IndexSchema>(StringComparer.OrdinalIgnoreCase);
        while (reader.Read())
        {
            string name = reader.GetString(0);
            if (!indexes.TryGetValue(name, out IndexSchema? index))
            {
                object uniqueValue = reader.GetValue(1);
                bool isUnique = provider == DatabaseProvider.MySql
                    ? Convert.ToInt32(uniqueValue) == 0
                    : Convert.ToBoolean(uniqueValue);
                index = new IndexSchema { Name = name, IsUnique = isUnique, IndexType = ReadString(reader, 2) };
                indexes.Add(name, index);
                table.Indexes.Add(index);
            }
            if (!reader.IsDBNull(3)) index.Columns.Add(reader.GetString(3));
        }
    }

    private static DbCommand CreateMetadataCommand(DbConnection connection, string sql, string schemaName, string tableName)
    {
        DbCommand command = connection.CreateCommand();
        command.CommandText = sql;
        foreach ((string name, string value) in new[] { ("schemaName", schemaName), ("tableName", tableName) })
        {
            DbParameter parameter = command.CreateParameter();
            parameter.ParameterName = "@" + name;
            parameter.Value = value;
            command.Parameters.Add(parameter);
        }
        return command;
    }

    private static void ApplyKeyFlags(TableSchema table)
    {
        ConstraintSchema? primaryKey = table.Constraints.FirstOrDefault(constraint => constraint.Type.Equals("PRIMARY KEY", StringComparison.OrdinalIgnoreCase));
        if (primaryKey != null)
        {
            table.PrimaryKey = string.Join(", ", primaryKey.Columns);
            foreach (string columnName in primaryKey.Columns)
                table.Columns.First(column => column.ColumnName.Equals(columnName, StringComparison.OrdinalIgnoreCase)).IsPrimaryKey = true;
        }

        List<ConstraintSchema> foreignKeys = table.Constraints.Where(constraint => constraint.Type.Equals("FOREIGN KEY", StringComparison.OrdinalIgnoreCase)).ToList();
        table.ForeignKey = string.Join(", ", foreignKeys.Select(constraint => constraint.Name));
        foreach (ConstraintSchema constraint in foreignKeys)
        {
            foreach (string columnName in constraint.Columns)
                table.Columns.First(column => column.ColumnName.Equals(columnName, StringComparison.OrdinalIgnoreCase)).IsForeignKey = true;
        }

        foreach (IndexSchema index in table.Indexes.Where(index => index.IsUnique))
        {
            foreach (string columnName in index.Columns)
            {
                ColumnSchema? column = table.Columns.FirstOrDefault(item => item.ColumnName.Equals(columnName, StringComparison.OrdinalIgnoreCase));
                if (column != null) column.IsUnique = true;
            }
        }
    }

    private static List<string> ReadDatabaseNames(DbConnection connection, DatabaseProvider provider)
    {
        string query = provider switch
        {
            DatabaseProvider.MySql => "SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA ORDER BY SCHEMA_NAME",
            DatabaseProvider.PostgreSql => "SELECT datname FROM pg_database WHERE datallowconn = TRUE AND has_database_privilege(datname, 'CONNECT') ORDER BY datname",
            DatabaseProvider.SqlServer => "SELECT name FROM sys.databases WHERE state = 0 AND HAS_DBACCESS(name) = 1 ORDER BY name",
            _ => throw new ArgumentOutOfRangeException(nameof(provider))
        };
        using DbCommand command = connection.CreateCommand();
        command.CommandText = query;
        using DbDataReader reader = command.ExecuteReader();
        var names = new List<string>();
        while (reader.Read())
        {
            names.Add(reader.GetString(0));
        }
        return names;
    }

    private void ValidateDatabase(string databaseName)
    {
        if (config.AllowedDatabases.Count > 0 && !config.AllowedDatabases.Contains(databaseName, StringComparer.OrdinalIgnoreCase))
            throw new InvalidOperationException($"Database '{databaseName}' is not in the configured AllowedDatabases list.");
    }

    private static bool IsSystemDatabase(DatabaseProvider provider, string name) => provider switch
    {
        DatabaseProvider.MySql => MySqlSystemDatabases.Contains(name),
        DatabaseProvider.PostgreSql => name.Equals("postgres", StringComparison.OrdinalIgnoreCase) || name.Equals("template0", StringComparison.OrdinalIgnoreCase) || name.Equals("template1", StringComparison.OrdinalIgnoreCase),
        DatabaseProvider.SqlServer => name.Equals("master", StringComparison.OrdinalIgnoreCase) || name.Equals("model", StringComparison.OrdinalIgnoreCase) || name.Equals("msdb", StringComparison.OrdinalIgnoreCase) || name.Equals("tempdb", StringComparison.OrdinalIgnoreCase),
        _ => false
    };

    private static bool HasFilters(EngineRequest request) =>
        request.Criteria is { Count: > 0 } || request.Filters is { Count: > 0 };

    private static void AppendFilters(System.Text.StringBuilder sql, Dictionary<string, object?> parameters, EngineRequest request, TableSchema table, DatabaseProvider provider, ref int parameterIndex)
    {
        var filters = new List<QueryFilter>();
        if (request.Criteria != null)
        {
            filters.AddRange(request.Criteria.Select(entry =>
            {
                object? value = Normalize(entry.Value);
                return new QueryFilter { Column = entry.Key, Operator = value is null or DBNull ? FilterOperator.IsNull : FilterOperator.Eq, Value = value };
            }));
        }
        if (request.Filters != null) filters.AddRange(request.Filters);
        if (filters.Count == 0) return;
        sql.Append(" WHERE ");
        for (int index = 0; index < filters.Count; index++)
        {
            QueryFilter filter = filters[index];
            if (index > 0) sql.Append(" AND ");
            ValidateColumns(table, [filter.Column]);
            sql.Append(QuoteIdentifier(provider, filter.Column));
            ColumnSchema column = table.Columns.First(candidate => string.Equals(candidate.ColumnName, filter.Column, StringComparison.OrdinalIgnoreCase));
            object? normalizedValue = NormalizeForColumn(filter.Value, column, provider);
            if (filter.Operator is FilterOperator.IsNull or FilterOperator.IsNotNull ||
                filter.Operator is FilterOperator.Eq or FilterOperator.Neq && normalizedValue is null or DBNull)
            {
                bool isNull = filter.Operator == FilterOperator.IsNull || filter.Operator == FilterOperator.Eq;
                sql.Append(isNull ? " IS NULL" : " IS NOT NULL");
                continue;
            }
            if (filter.Operator is FilterOperator.Gt or FilterOperator.Gte or FilterOperator.Lt or FilterOperator.Lte or FilterOperator.Like && normalizedValue is null or DBNull)
            {
                throw new ArgumentException($"Filter on '{filter.Column}' with operator '{filter.Operator}' requires a non-null value.");
            }
            if (filter.Operator == FilterOperator.In)
            {
                object? normalized = normalizedValue;
                if (normalized is not System.Collections.IEnumerable values || normalized is string) throw new ArgumentException("IN filters require a list of values.");
                var parameterNames = new List<string>();
                foreach (object? item in values)
                {
                    object? normalizedItem = NormalizeForColumn(item, column, provider);
                    if (normalizedItem is null or DBNull) throw new ArgumentException($"IN filter on '{filter.Column}' cannot contain NULL values.");
                    string name = "filter" + parameterIndex++;
                    parameterNames.Add("@" + name);
                    parameters[name] = normalizedItem;
                }
                if (parameterNames.Count == 0) throw new ArgumentException("IN filters require at least one value.");
                sql.Append(" IN (").Append(string.Join(", ", parameterNames)).Append(')');
                continue;
            }
            string op = filter.Operator switch
            {
                FilterOperator.Eq => " = ", FilterOperator.Neq => " <> ", FilterOperator.Gt => " > ",
                FilterOperator.Gte => " >= ", FilterOperator.Lt => " < ", FilterOperator.Lte => " <= ",
                FilterOperator.Like => " LIKE ", _ => throw new ArgumentException($"Unsupported filter operator '{filter.Operator}'.")
            };
            string parameterName = "filter" + parameterIndex++;
            sql.Append(op).Append('@').Append(parameterName);
            parameters[parameterName] = normalizedValue;
        }
    }

    private static void AddParameters(DbCommand command, IReadOnlyDictionary<string, object?> parameters)
    {
        foreach (KeyValuePair<string, object?> parameter in parameters)
        {
            DbParameter dbParameter = command.CreateParameter();
            dbParameter.ParameterName = "@" + parameter.Key;
            dbParameter.Value = parameter.Value ?? DBNull.Value;
            command.Parameters.Add(dbParameter);
        }
    }

    private static void ValidateColumns(TableSchema table, IEnumerable<string> names)
    {
        foreach (string name in names)
        {
            if (!table.Columns.Any(column => string.Equals(column.ColumnName, name, StringComparison.OrdinalIgnoreCase)))
                throw new ArgumentException($"Column '{name}' does not exist in table '{table.TableName}'.");
        }
    }

    private static void ValidateValues(TableSchema table, IReadOnlyDictionary<string, object?> values, bool allowNullIdentity = false)
    {
        ValidateColumns(table, values.Keys);
        foreach (KeyValuePair<string, object?> value in values)
        {
            ColumnSchema column = table.Columns.First(candidate => string.Equals(candidate.ColumnName, value.Key, StringComparison.OrdinalIgnoreCase));
            if (column.IsComputed || column.IsIdentity && !(allowNullIdentity && Normalize(value.Value) is null or DBNull))
                throw new ArgumentException($"Column '{column.ColumnName}' is generated by the database and cannot be assigned.");
        }
    }

    private static object? Normalize(object? value) => JsonValueNormalizer.Normalize(value);

    private static object? NormalizeForColumn(object? value, ColumnSchema column, DatabaseProvider provider)
    {
        object? normalized = Normalize(value);
        if (normalized is not string text || string.IsNullOrWhiteSpace(text)) return normalized;

        string dataType = column.DataType.ToLowerInvariant();
        if (provider == DatabaseProvider.SqlServer && dataType == "timestamp") return normalized;
        if (dataType.Contains("datetimeoffset", StringComparison.Ordinal))
        {
            if (DateTimeOffset.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.AllowWhiteSpaces | DateTimeStyles.AssumeLocal, out DateTimeOffset dateTimeOffset))
                return dateTimeOffset;
            throw new ArgumentException($"Value '{text}' is not a valid date and time with offset for column '{column.ColumnName}'.");
        }
        if (dataType.Contains("datetime", StringComparison.Ordinal) || dataType.Contains("timestamp", StringComparison.Ordinal) || dataType is "smalldatetime")
        {
            if (DateTime.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.AllowWhiteSpaces, out DateTime dateTime))
                return DateTime.SpecifyKind(dateTime, DateTimeKind.Unspecified);
            throw new ArgumentException($"Value '{text}' is not a valid date and time for column '{column.ColumnName}'.");
        }
        if (dataType == "date")
        {
            if (DateTime.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.AllowWhiteSpaces, out DateTime date))
                return date.Date;
            throw new ArgumentException($"Value '{text}' is not a valid date for column '{column.ColumnName}'.");
        }
        if (dataType == "time" || dataType.StartsWith("time ", StringComparison.Ordinal))
        {
            if (TimeSpan.TryParse(text, CultureInfo.InvariantCulture, out TimeSpan time))
                return time;
            throw new ArgumentException($"Value '{text}' is not a valid time for column '{column.ColumnName}'.");
        }
        return normalized;
    }

    private static string QuoteIdentifier(DatabaseProvider provider, string identifier) => ProviderConnectionFactory.QuoteIdentifier(provider, identifier);

    private static string QuoteTable(DatabaseProvider provider, string tableName) =>
        string.Join('.', tableName.Split('.').Select(part => QuoteIdentifier(provider, part)));

    private static string QualifyObject(DatabaseProvider provider, string schemaName, string objectName) =>
        provider == DatabaseProvider.MySql ? objectName : schemaName + "." + objectName;

    private static string MakeObjectKey(string schemaName, string objectName) => schemaName + "\0" + objectName;

    private static string ReadString(DbDataReader reader, int ordinal) => reader.IsDBNull(ordinal) ? string.Empty : Convert.ToString(reader.GetValue(ordinal)) ?? string.Empty;

    private static string? ReadNullableString(DbDataReader reader, int ordinal) => reader.IsDBNull(ordinal) ? null : Convert.ToString(reader.GetValue(ordinal));

    private static long ReadInt64(DbDataReader reader, int ordinal) => reader.IsDBNull(ordinal) ? 0 : Convert.ToInt64(reader.GetValue(ordinal));

    }
