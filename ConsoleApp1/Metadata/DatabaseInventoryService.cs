using MySql.Data.MySqlClient;
using System.Text.Json;

namespace ConsoleApp1;

public sealed class DatabaseInventoryService
{
    private static readonly JsonSerializerOptions WriteJsonOptions = new() { WriteIndented = true };
    private readonly string _snapshotDirectory;
    private readonly string _serverSnapshotFileName;

    public DatabaseInventoryService(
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

    public DatabaseServer Capture(string connectionString, bool includeSystemDatabases = false)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);

        using var connection = new MySqlConnection(connectionString);
        connection.Open();

        var server = new DatabaseServer
        {
            ServerName = connection.DataSource,
            ServerVersion = Convert.ToString(ExecuteScalar(connection, "SELECT VERSION()")) ?? string.Empty,
            SnapshotUtc = DateTime.UtcNow
        };

        foreach (DatabaseSchema database in GetDatabases(connection, includeSystemDatabases))
        {
            server.Databases.Add(CaptureDatabase(connection, database));
        }

        return server;
    }

    public DatabaseSchema CaptureDatabase(string connectionString, string databaseName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);

        using var connection = new MySqlConnection(connectionString);
        connection.Open();

        DatabaseSchema database = GetDatabaseHeader(connection, databaseName);
        return CaptureDatabase(connection, database);
    }

    public TableSchema CaptureTable(string connectionString, string databaseName, string tableName)
    {
        return CaptureSingleTable(connectionString, databaseName, tableName).Table;
    }

    public ColumnSchema CaptureColumn(
        string connectionString,
        string databaseName,
        string tableName,
        string columnName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(columnName);

        TableSchema table = CaptureSingleTable(connectionString, databaseName, tableName).Table;
        return FindColumn(table, databaseName, columnName);
    }

    public (DatabaseServer Server, string SnapshotPath) CaptureAndSave(
        string connectionString,
        string? outputPath = null,
        bool includeSystemDatabases = false)
    {
        DatabaseServer server = Capture(connectionString, includeSystemDatabases);
        string fullPath = string.IsNullOrWhiteSpace(outputPath)
            ? Path.Combine(_snapshotDirectory, _serverSnapshotFileName)
            : Path.GetFullPath(outputPath);

        SchemaRefreshResult<DatabaseServer> result = RefreshSnapshot(
            server,
            fullPath,
            "the captured databases",
            PrintSnapshotChanges);

        return (result.Current, result.SnapshotPath);
    }

    public SchemaRefreshResult<DatabaseServer> Refresh(string connectionString, bool includeSystemDatabases = false)
    {
        DatabaseServer server = Capture(connectionString, includeSystemDatabases);
        string fullPath = Path.Combine(_snapshotDirectory, _serverSnapshotFileName);
        return RefreshSnapshot(server, fullPath, "the captured databases", PrintSnapshotChanges);
    }

    public SchemaRefreshResult<DatabaseSchema> Refresh(string connectionString, string databaseName)
    {
        DatabaseSchema database = CaptureDatabase(connectionString, databaseName);
        string fullPath = GetScopedSnapshotPath(database.DatabaseName);
        return RefreshSnapshot(
            database,
            fullPath,
            $"database '{database.DatabaseName}'",
            (previous, current) => PrintDatabaseChanges(previous, current));
    }

    public SchemaRefreshResult<TableSchema> Refresh(
        string connectionString,
        string databaseName,
        string tableName)
    {
        (DatabaseSchema database, TableSchema table) = CaptureSingleTable(connectionString, databaseName, tableName);

        string fullPath = GetScopedSnapshotPath(database.DatabaseName, table.TableName);
        return RefreshSnapshot(
            table,
            fullPath,
            $"table '{database.DatabaseName}.{table.TableName}'",
            (previous, current) => PrintTableChanges(database.DatabaseName, previous, current));
    }

    public SchemaRefreshResult<ColumnSchema> Refresh(
        string connectionString,
        string databaseName,
        string tableName,
        string columnName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(columnName);

        (DatabaseSchema database, TableSchema table) = CaptureSingleTable(connectionString, databaseName, tableName);
        ColumnSchema column = FindColumn(table, database.DatabaseName, columnName);

        string fullPath = GetScopedSnapshotPath(database.DatabaseName, table.TableName, column.ColumnName);
        return RefreshSnapshot(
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

    private static (DatabaseSchema Database, TableSchema Table) CaptureSingleTable(
        string connectionString,
        string databaseName,
        string tableName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(tableName);

        using var connection = new MySqlConnection(connectionString);
        connection.Open();

        DatabaseSchema database = GetDatabaseHeader(connection, databaseName);
        CaptureTablesAndViews(connection, database, tableName);

        TableSchema? table = database.Tables.FirstOrDefault();
        if (table == null)
        {
            throw new ArgumentException(
                $"Base table '{tableName}' was not found in database '{database.DatabaseName}'.",
                nameof(tableName));
        }

        CaptureColumns(connection, database, table.TableName);
        CaptureConstraints(connection, database, table.TableName);
        CaptureIndexes(connection, database, table.TableName);
        return (database, table);
    }

    private static ColumnSchema FindColumn(TableSchema table, string databaseName, string columnName)
    {
        return table.Columns.FirstOrDefault(
            column => string.Equals(column.ColumnName, columnName, StringComparison.OrdinalIgnoreCase))
            ?? throw new ArgumentException(
                $"Column '{columnName}' was not found in '{databaseName}.{table.TableName}'.",
                nameof(columnName));
    }

    private static SchemaRefreshResult<T> RefreshSnapshot<T>(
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

    public bool TryLoadTableSnapshot(string databaseName, string tableName, out TableSchema? table)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(tableName);

        string tableSnapshotPath = GetScopedSnapshotPath(databaseName, tableName);
        if (TryDeserializeFile(tableSnapshotPath, out TableSchema? directTable) && directTable != null)
        {
            table = directTable;
            return true;
        }

        if (TryLoadDatabaseSnapshot(databaseName, out DatabaseSchema? database) && database != null)
        {
            table = database.Tables.FirstOrDefault(
                item => string.Equals(item.TableName, tableName, StringComparison.OrdinalIgnoreCase));
            if (table != null)
            {
                return true;
            }
        }

        table = null;
        return false;
    }

    public bool TryLoadDatabaseSnapshot(string databaseName, out DatabaseSchema? database)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);

        string databaseSnapshotPath = GetScopedSnapshotPath(databaseName);
        if (TryDeserializeFile(databaseSnapshotPath, out DatabaseSchema? directDatabase) && directDatabase != null)
        {
            database = directDatabase;
            return true;
        }

        string serverSnapshotPath = Path.Combine(_snapshotDirectory, _serverSnapshotFileName);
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

    private string GetScopedSnapshotPath(params string[] segments)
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

        return Path.Combine(_snapshotDirectory, string.Join('.', segments) + "_schema.json");
    }

    private static bool PrintSnapshotChanges(DatabaseServer previous, DatabaseServer current)
    {
        bool foundChanges = false;
        IEqualityComparer<string> comparer = SelectComparer(
            previous.Databases,
            current.Databases,
            database => database.DatabaseName);
        Dictionary<string, DatabaseSchema> previousDatabases = BuildLookup(
            previous.Databases,
            database => database.DatabaseName,
            comparer);
        Dictionary<string, DatabaseSchema> currentDatabases = BuildLookup(
            current.Databases,
            database => database.DatabaseName,
            comparer);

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

    private static List<DatabaseSchema> GetDatabases(MySqlConnection connection, bool includeSystemDatabases)
    {
        const string query = @"
            SELECT SCHEMA_NAME, DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME
            FROM INFORMATION_SCHEMA.SCHEMATA
            ORDER BY SCHEMA_NAME";

        var databases = new List<DatabaseSchema>();
        using var command = new MySqlCommand(query, connection);
        using var reader = command.ExecuteReader();

        while (reader.Read())
        {
            string databaseName = reader.GetString(0);
            if (includeSystemDatabases || !MySqlSystemDatabases.Contains(databaseName))
            {
                databases.Add(new DatabaseSchema
                {
                    DatabaseName = databaseName,
                    DefaultCharacterSet = ReadNullableString(reader, 1),
                    DefaultCollation = ReadNullableString(reader, 2)
                });
            }
        }

        return databases;
    }

    private static DatabaseSchema GetDatabaseHeader(MySqlConnection connection, string databaseName)
    {
        const string query = @"
            SELECT SCHEMA_NAME, DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME
            FROM INFORMATION_SCHEMA.SCHEMATA
            WHERE SCHEMA_NAME = @databaseName";

        using var command = new MySqlCommand(query, connection);
        command.Parameters.AddWithValue("@databaseName", databaseName);
        using var reader = command.ExecuteReader();

        if (!reader.Read())
        {
            throw new ArgumentException($"Database '{databaseName}' was not found.", nameof(databaseName));
        }

        return new DatabaseSchema
        {
            DatabaseName = reader.GetString(0),
            DefaultCharacterSet = ReadNullableString(reader, 1),
            DefaultCollation = ReadNullableString(reader, 2)
        };
    }

    private static DatabaseSchema CaptureDatabase(MySqlConnection connection, DatabaseSchema database)
    {
        CaptureTablesAndViews(connection, database);
        CaptureColumns(connection, database);
        CaptureConstraints(connection, database);
        CaptureIndexes(connection, database);
        CaptureViewDefinitions(connection, database);
        return database;
    }

    private static void CaptureTablesAndViews(
        MySqlConnection connection,
        DatabaseSchema database,
        string? tableName = null)
    {
        string query = @"
            SELECT TABLE_NAME, TABLE_TYPE, ENGINE, TABLE_COMMENT
            FROM INFORMATION_SCHEMA.TABLES
            WHERE TABLE_SCHEMA = @databaseName" +
            (tableName != null ? "\n              AND TABLE_NAME = @tableName" : string.Empty) + @"
            ORDER BY TABLE_NAME";

        using var command = new MySqlCommand(query, connection);
        command.Parameters.AddWithValue("@databaseName", database.DatabaseName);
        if (tableName != null)
        {
            command.Parameters.AddWithValue("@tableName", tableName);
        }

        using var reader = command.ExecuteReader();

        while (reader.Read())
        {
            string name = reader.GetString(0);
            string type = reader.GetString(1);
            if (string.Equals(type, "VIEW", StringComparison.OrdinalIgnoreCase))
            {
                database.Views.Add(new ViewSchema { ViewName = name });
                continue;
            }

            database.Tables.Add(new TableSchema
            {
                TableName = name,
                TableType = type,
                Engine = reader.IsDBNull(2) ? null : reader.GetString(2),
                Comment = reader.IsDBNull(3) ? null : reader.GetString(3)
            });
        }
    }

    private static void CaptureColumns(
        MySqlConnection connection,
        DatabaseSchema database,
        string? tableNameFilter = null)
    {
        string query = @"
            SELECT TABLE_NAME, COLUMN_NAME, ORDINAL_POSITION, DATA_TYPE, COLUMN_TYPE,
                   IS_NULLABLE, COLUMN_DEFAULT, EXTRA, CHARACTER_MAXIMUM_LENGTH,
                   NUMERIC_PRECISION, NUMERIC_SCALE, COLLATION_NAME, COLUMN_COMMENT,
                   GENERATION_EXPRESSION
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = @databaseName" +
            (tableNameFilter != null ? "\n              AND TABLE_NAME = @tableName" : string.Empty) + @"
            ORDER BY TABLE_NAME, ORDINAL_POSITION";

        var tables = database.Tables.ToDictionary(table => table.TableName, StringComparer.OrdinalIgnoreCase);
        using var command = new MySqlCommand(query, connection);
        command.Parameters.AddWithValue("@databaseName", database.DatabaseName);
        if (tableNameFilter != null)
        {
            command.Parameters.AddWithValue("@tableName", tableNameFilter);
        }

        using var reader = command.ExecuteReader();

        int tableNameOrdinal = reader.GetOrdinal("TABLE_NAME");
        int columnNameOrdinal = reader.GetOrdinal("COLUMN_NAME");
        int ordinalPositionOrdinal = reader.GetOrdinal("ORDINAL_POSITION");
        int dataTypeOrdinal = reader.GetOrdinal("DATA_TYPE");
        int columnTypeOrdinal = reader.GetOrdinal("COLUMN_TYPE");
        int nullableOrdinal = reader.GetOrdinal("IS_NULLABLE");
        int defaultOrdinal = reader.GetOrdinal("COLUMN_DEFAULT");
        int extraOrdinal = reader.GetOrdinal("EXTRA");
        int lengthOrdinal = reader.GetOrdinal("CHARACTER_MAXIMUM_LENGTH");
        int precisionOrdinal = reader.GetOrdinal("NUMERIC_PRECISION");
        int scaleOrdinal = reader.GetOrdinal("NUMERIC_SCALE");
        int collationOrdinal = reader.GetOrdinal("COLLATION_NAME");
        int commentOrdinal = reader.GetOrdinal("COLUMN_COMMENT");
        int generationOrdinal = reader.GetOrdinal("GENERATION_EXPRESSION");

        while (reader.Read())
        {
            string tableName = reader.GetString(tableNameOrdinal);
            if (!tables.TryGetValue(tableName, out TableSchema? table))
            {
                continue;
            }

            string extra = ReadNullableString(reader, extraOrdinal) ?? string.Empty;
            string? generationExpression = ReadNullableString(reader, generationOrdinal);
            bool hasGenerationExpression = !string.IsNullOrWhiteSpace(generationExpression);
            bool isComputed = hasGenerationExpression ||
                extra.Contains("generated", StringComparison.OrdinalIgnoreCase);
            table.Columns.Add(new ColumnSchema
            {
                ColumnName = reader.GetString(columnNameOrdinal),
                OrdinalPosition = reader.GetInt32(ordinalPositionOrdinal),
                DataType = reader.GetString(dataTypeOrdinal),
                ColumnType = reader.GetString(columnTypeOrdinal),
                IsNullable = string.Equals(reader.GetString(nullableOrdinal), "YES", StringComparison.OrdinalIgnoreCase),
                DefaultValue = ReadNullableString(reader, defaultOrdinal),
                Length = ReadNullableInt64(reader, lengthOrdinal),
                Precision = ReadNullableInt32(reader, precisionOrdinal),
                Scale = ReadNullableInt32(reader, scaleOrdinal),
                Collation = ReadNullableString(reader, collationOrdinal),
                Comment = ReadNullableString(reader, commentOrdinal),
                IsIdentity = extra.Contains("auto_increment", StringComparison.OrdinalIgnoreCase),
                IsComputed = isComputed,
                ComputedDefinition = hasGenerationExpression ? generationExpression : null
            });
        }
    }

    private static void CaptureConstraints(
        MySqlConnection connection,
        DatabaseSchema database,
        string? tableNameFilter = null)
    {
        string query = @"
            SELECT tc.TABLE_NAME, tc.CONSTRAINT_NAME, tc.CONSTRAINT_TYPE,
                   kcu.COLUMN_NAME, kcu.ORDINAL_POSITION,
                   kcu.REFERENCED_TABLE_SCHEMA, kcu.REFERENCED_TABLE_NAME,
                   kcu.REFERENCED_COLUMN_NAME
            FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
            LEFT JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
              ON kcu.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA
             AND kcu.TABLE_NAME = tc.TABLE_NAME
             AND kcu.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
            WHERE tc.TABLE_SCHEMA = @databaseName" +
            (tableNameFilter != null ? "\n              AND tc.TABLE_NAME = @tableName" : string.Empty) + @"
            ORDER BY tc.TABLE_NAME, tc.CONSTRAINT_NAME, kcu.ORDINAL_POSITION";

        var tables = database.Tables.ToDictionary(table => table.TableName, StringComparer.OrdinalIgnoreCase);
        var constraints = new Dictionary<string, ConstraintSchema>(StringComparer.OrdinalIgnoreCase);
        using var command = new MySqlCommand(query, connection);
        command.Parameters.AddWithValue("@databaseName", database.DatabaseName);
        if (tableNameFilter != null)
        {
            command.Parameters.AddWithValue("@tableName", tableNameFilter);
        }

        using var reader = command.ExecuteReader();

        while (reader.Read())
        {
            string tableName = reader.GetString(0);
            if (!tables.TryGetValue(tableName, out TableSchema? table))
            {
                continue;
            }

            string constraintName = reader.GetString(1);
            string constraintType = reader.GetString(2);
            string key = tableName + "\0" + constraintName;
            if (!constraints.TryGetValue(key, out ConstraintSchema? constraint))
            {
                constraint = new ConstraintSchema
                {
                    Name = constraintName,
                    Type = constraintType
                };
                constraints.Add(key, constraint);
                table.Constraints.Add(constraint);
            }

            if (reader.IsDBNull(3))
            {
                continue;
            }

            string columnName = reader.GetString(3);
            constraint.Columns.Add(columnName);

            ColumnSchema? column = table.Columns.FirstOrDefault(
                item => string.Equals(item.ColumnName, columnName, StringComparison.OrdinalIgnoreCase));

            if (string.Equals(constraintType, "FOREIGN KEY", StringComparison.OrdinalIgnoreCase))
            {
                string? referencedDatabase = ReadNullableString(reader, 5);
                string? referencedTable = ReadNullableString(reader, 6);
                string? referencedColumn = ReadNullableString(reader, 7);
                constraint.ReferencedDatabase = referencedDatabase;
                constraint.ReferencedTable = referencedTable;
                if (referencedColumn != null)
                {
                    constraint.ReferencedColumns.Add(referencedColumn);
                }

                if (column != null)
                {
                    column.IsForeignKey = true;
                    column.ForeignKeyTable ??= referencedTable;
                    column.ForeignKeyColumn ??= referencedColumn;
                }
            }
            else if (string.Equals(constraintType, "PRIMARY KEY", StringComparison.OrdinalIgnoreCase) && column != null)
            {
                column.IsPrimaryKey = true;
            }
        }

        foreach (TableSchema table in database.Tables)
        {
            ConstraintSchema? primaryKey = table.Constraints.FirstOrDefault(
                constraint => string.Equals(constraint.Type, "PRIMARY KEY", StringComparison.OrdinalIgnoreCase));
            table.PrimaryKey = primaryKey != null
                ? string.Join(", ", primaryKey.Columns)
                : string.Empty;

            table.ForeignKey = string.Join(", ", table.Constraints
                .Where(constraint => string.Equals(constraint.Type, "FOREIGN KEY", StringComparison.OrdinalIgnoreCase))
                .SelectMany(constraint => constraint.Columns.Select((column, index) =>
                    $"{column}: {constraint.ReferencedTable}.{constraint.ReferencedColumns.ElementAtOrDefault(index)}"))
                .Distinct(StringComparer.OrdinalIgnoreCase));
        }
    }

    private static void CaptureIndexes(
        MySqlConnection connection,
        DatabaseSchema database,
        string? tableNameFilter = null)
    {
        string query = @"
            SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, INDEX_TYPE, COLUMN_NAME, SEQ_IN_INDEX
            FROM INFORMATION_SCHEMA.STATISTICS
            WHERE TABLE_SCHEMA = @databaseName" +
            (tableNameFilter != null ? "\n              AND TABLE_NAME = @tableName" : string.Empty) + @"
            ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX";

        var tables = database.Tables.ToDictionary(table => table.TableName, StringComparer.OrdinalIgnoreCase);
        var indexes = new Dictionary<string, IndexSchema>(StringComparer.OrdinalIgnoreCase);
        using var command = new MySqlCommand(query, connection);
        command.Parameters.AddWithValue("@databaseName", database.DatabaseName);
        if (tableNameFilter != null)
        {
            command.Parameters.AddWithValue("@tableName", tableNameFilter);
        }

        using var reader = command.ExecuteReader();

        while (reader.Read())
        {
            string tableName = reader.GetString(0);
            if (!tables.TryGetValue(tableName, out TableSchema? table))
            {
                continue;
            }

            string indexName = reader.GetString(1);
            string key = tableName + "\0" + indexName;
            if (!indexes.TryGetValue(key, out IndexSchema? index))
            {
                index = new IndexSchema
                {
                    Name = indexName,
                    IsUnique = reader.GetInt32(2) == 0,
                    IndexType = reader.GetString(3)
                };
                indexes.Add(key, index);
                table.Indexes.Add(index);
            }

            if (!reader.IsDBNull(4))
            {
                index.Columns.Add(reader.GetString(4));
            }
        }

        foreach (TableSchema table in database.Tables)
        {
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

    private static void CaptureViewDefinitions(MySqlConnection connection, DatabaseSchema database)
    {
        const string query = @"
            SELECT TABLE_NAME, VIEW_DEFINITION, CHECK_OPTION, IS_UPDATABLE
            FROM INFORMATION_SCHEMA.VIEWS
            WHERE TABLE_SCHEMA = @databaseName
            ORDER BY TABLE_NAME";

        var views = database.Views.ToDictionary(view => view.ViewName, StringComparer.OrdinalIgnoreCase);
        using var command = new MySqlCommand(query, connection);
        command.Parameters.AddWithValue("@databaseName", database.DatabaseName);
        using var reader = command.ExecuteReader();

        while (reader.Read())
        {
            string viewName = reader.GetString(0);
            if (!views.TryGetValue(viewName, out ViewSchema? view))
            {
                continue;
            }

            view.Definition = ReadNullableString(reader, 1);
            view.CheckOption = ReadNullableString(reader, 2);
            view.IsUpdatable = string.Equals(ReadNullableString(reader, 3), "YES", StringComparison.OrdinalIgnoreCase);
        }
    }

    private static object? ExecuteScalar(MySqlConnection connection, string query)
    {
        using var command = new MySqlCommand(query, connection);
        return command.ExecuteScalar();
    }

    private static string? ReadNullableString(MySqlDataReader reader, int ordinal)
    {
        return reader.IsDBNull(ordinal) ? null : Convert.ToString(reader.GetValue(ordinal));
    }

    private static int ReadNullableInt32(MySqlDataReader reader, int ordinal)
    {
        return reader.IsDBNull(ordinal) ? 0 : Convert.ToInt32(reader.GetValue(ordinal));
    }

    private static long ReadNullableInt64(MySqlDataReader reader, int ordinal)
    {
        return reader.IsDBNull(ordinal) ? 0 : Convert.ToInt64(reader.GetValue(ordinal));
    }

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
