namespace ConsoleApp1.Tests;

public sealed class DatabaseEngineTests
{
    private sealed class FakeSchemaCache : ISchemaCache
    {
        private readonly TableSchema _table;

        public FakeSchemaCache(TableSchema table) => _table = table;

        public TableSchema GetTable(DatabaseProvider provider, string connectionString, string databaseName, string tableName, bool forceReload = false)
            => _table;

        public DatabaseSchema GetDatabase(DatabaseProvider provider, string connectionString, string databaseName, bool forceReload = false)
            => new() { DatabaseName = databaseName, Tables = [_table] };

        public void ClearCache(DatabaseProvider? provider = null, string? databaseName = null, string? tableName = null) { }
    }

    private static EngineConfig CreateConfig(bool allowWrites = false) => new()
    {
        DefaultConnection = "mysql_conn",
        AllowWriteOperations = allowWrites,
        DefaultSelectLimit = 50,
        Connections = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["mysql_conn"] = "server=localhost;user=root;database=app;",
            ["pg_conn"] = "Host=localhost;Database=app;Username=postgres;",
            ["sql_conn"] = "Server=localhost;Initial Catalog=app;Integrated Security=True;"
        },
        ConnectionProviders = new Dictionary<string, DatabaseProvider>(StringComparer.OrdinalIgnoreCase)
        {
            ["mysql_conn"] = DatabaseProvider.MySql,
            ["pg_conn"] = DatabaseProvider.PostgreSql,
            ["sql_conn"] = DatabaseProvider.SqlServer
        }
    };

    private static TableSchema CreateSampleTable(string tableName = "users") => new()
    {
        TableName = tableName,
        Columns =
        [
            new ColumnSchema { ColumnName = "id", DataType = "int", IsIdentity = true, IsNullable = false },
            new ColumnSchema { ColumnName = "email", DataType = "varchar", IsNullable = false },
            new ColumnSchema { ColumnName = "note", DataType = "varchar", IsNullable = true },
            new ColumnSchema { ColumnName = "full_name", DataType = "varchar", IsComputed = true, IsNullable = true }
        ]
    };

    [Theory]
    [InlineData("mysql_conn", "users", "SELECT `id`, `email`, `note`, `full_name` FROM `users` WHERE `email` LIKE @filter0 ORDER BY `id` DESC LIMIT @limit")]
    [InlineData("pg_conn", "public.users", "SELECT \"id\", \"email\", \"note\", \"full_name\" FROM \"public\".\"users\" WHERE \"email\" LIKE @filter0 ORDER BY \"id\" DESC LIMIT @limit")]
    [InlineData("sql_conn", "dbo.users", "SELECT \"id\", \"email\", \"note\", \"full_name\" FROM \"dbo\".\"users\" WHERE \"email\" LIKE @filter0 ORDER BY \"id\" DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY")]
    public void Execute_SelectDryRun_GeneratesProviderSql(string connectionName, string tableName, string expectedSql)
    {
        var engine = new DatabaseEngine(
            CreateConfig(),
            schemaCache: new FakeSchemaCache(CreateSampleTable(tableName)));

        EngineResult result = engine.Execute(new EngineRequest
        {
            Connection = connectionName,
            Operation = EngineOperation.Select,
            TableName = tableName,
            Filters = [new QueryFilter { Column = "email", Operator = FilterOperator.Like, Value = "%@example.com" }],
            OrderBy = [new OrderByClause { Column = "id", Descending = true }],
            DryRun = true
        });

        Assert.True(result.Success);
        Assert.True(result.DryRun);
        Assert.Equal(expectedSql, result.GeneratedSql?.Sql);
        Assert.Equal("%@example.com", result.GeneratedSql?.Parameters["@filter0"]);
    }

    [Fact]
    public void Execute_InsertDryRun_OmitsNullIdentityAndValidatesRequiredColumns()
    {
        var engine = new DatabaseEngine(
            CreateConfig(allowWrites: false),
            schemaCache: new FakeSchemaCache(CreateSampleTable("dbo.users")));

        EngineResult dryInsert = engine.Execute(new EngineRequest
        {
            Connection = "sql_conn",
            Operation = EngineOperation.Insert,
            TableName = "dbo.users",
            Values = new Dictionary<string, object?> { ["id"] = null, ["email"] = "a@b.com" },
            DryRun = true
        });

        Assert.True(dryInsert.Success);
        Assert.Equal("INSERT INTO \"dbo\".\"users\" (\"email\") VALUES (@value0)", dryInsert.GeneratedSql?.Sql);

        EngineResult missingRequired = engine.Execute(new EngineRequest
        {
            Connection = "sql_conn",
            Operation = EngineOperation.Insert,
            TableName = "dbo.users",
            Values = new Dictionary<string, object?> { ["note"] = "missing email" },
            DryRun = true
        });

        Assert.False(missingRequired.Success);
        Assert.Contains("email", missingRequired.Error);
    }

    [Fact]
    public void Execute_BlocksLiveWritesWhenDisabledOrTargetingSystemDatabase()
    {
        var readOnlyEngine = new DatabaseEngine(
            CreateConfig(allowWrites: false),
            schemaCache: new FakeSchemaCache(CreateSampleTable()));

        EngineResult writeBlocked = readOnlyEngine.Execute(new EngineRequest
        {
            Connection = "pg_conn",
            Operation = EngineOperation.Delete,
            TableName = "users",
            Criteria = new Dictionary<string, object?> { ["id"] = 1 },
            DryRun = false
        });

        Assert.False(writeBlocked.Success);
        Assert.Contains("AllowWriteOperations = false", writeBlocked.Error);

        var writableEngine = new DatabaseEngine(
            CreateConfig(allowWrites: true),
            schemaCache: new FakeSchemaCache(CreateSampleTable()));

        EngineResult systemDbBlocked = writableEngine.Execute(new EngineRequest
        {
            Connection = "sql_conn",
            DatabaseName = "master",
            Operation = EngineOperation.Delete,
            TableName = "users",
            Criteria = new Dictionary<string, object?> { ["id"] = 1 },
            DryRun = false
        });

        Assert.False(systemDbBlocked.Success);
        Assert.Contains("system database", systemDbBlocked.Error);
    }

    [Fact]
    public void Execute_RejectsUpdateAndDeleteWithoutFilters()
    {
        var engine = new DatabaseEngine(
            CreateConfig(allowWrites: true),
            schemaCache: new FakeSchemaCache(CreateSampleTable()));

        EngineResult updateResult = engine.Execute(new EngineRequest
        {
            Connection = "mysql_conn",
            Operation = EngineOperation.Update,
            TableName = "users",
            Values = new Dictionary<string, object?> { ["note"] = "updated" },
            DryRun = true
        });

        EngineResult deleteResult = engine.Execute(new EngineRequest
        {
            Connection = "mysql_conn",
            Operation = EngineOperation.Delete,
            TableName = "users",
            DryRun = true
        });

        Assert.False(updateResult.Success);
        Assert.False(deleteResult.Success);
    }

    [Fact]
    public void ExecuteBatch_RejectsMixedProvidersInTransactionalBatch()
    {
        var engine = new DatabaseEngine(
            CreateConfig(allowWrites: true),
            schemaCache: new FakeSchemaCache(CreateSampleTable()));

        IReadOnlyList<EngineResult> results = engine.ExecuteBatch(
            [
                new EngineRequest
                {
                    Connection = "mysql_conn",
                    Operation = EngineOperation.Insert,
                    TableName = "users",
                    Values = new Dictionary<string, object?> { ["email"] = "a@b.com" }
                },
                new EngineRequest
                {
                    Connection = "pg_conn",
                    Operation = EngineOperation.Insert,
                    TableName = "users",
                    Values = new Dictionary<string, object?> { ["email"] = "c@d.com" }
                }
            ],
            transactional: true);

        Assert.Single(results);
        Assert.False(results[0].Success);
        Assert.Contains("same provider, connection, and database", results[0].Error);
    }

    [Fact]
    public void GetTableRows_RejectsUnknownFilterColumn()
    {
        var engine = new DatabaseEngine(
            CreateConfig(allowWrites: false),
            schemaCache: new FakeSchemaCache(CreateSampleTable()));

        EngineResult result = engine.GetTableRows(new TableRowsRequest
        {
            Connection = "mysql_conn",
            DatabaseName = "appdb",
            TableName = "users",
            Filters = [new QueryFilter { Column = "nonexistent_col", Operator = FilterOperator.Eq, Value = "1" }]
        });

        Assert.False(result.Success);
        Assert.Contains("nonexistent_col", result.Error);
    }

    [Fact]
    public void LookupForeignKey_ReturnsErrorWhenKeyColumnNotFound()
    {
        var engine = new DatabaseEngine(
            CreateConfig(allowWrites: false),
            schemaCache: new FakeSchemaCache(CreateSampleTable()));

        FkLookupResult result = engine.LookupForeignKey(new FkLookupRequest
        {
            Connection = "mysql_conn",
            DatabaseName = "appdb",
            TableName = "users",
            KeyColumn = "missing_id",
            KeyValue = "1"
        });

        Assert.False(result.Success);
        Assert.Contains("missing_id", result.ErrorMessage);
    }

    [Fact]
    public void ApplyDefinition_RejectsInvalidTriggerStatement()
    {
        var engine = new DatabaseEngine(
            CreateConfig(allowWrites: true),
            schemaCache: new FakeSchemaCache(CreateSampleTable()));

        DefinitionUpdateResult result = engine.ApplyDefinition(new DefinitionUpdateRequest
        {
            Connection = "mysql_conn",
            DatabaseName = "appdb",
            ObjectType = "trigger",
            ObjectName = "ins_users",
            Sql = "SELECT 1;"
        });

        Assert.False(result.Success);
        Assert.Contains("TRIGGER", result.Error);
    }

    [Fact]
    public void Adapters_ProvideTriggerListQueries()
    {
        Assert.Contains("TRIGGERS", new MySqlAdapter().GetListTriggersSql(), StringComparison.OrdinalIgnoreCase);
        Assert.Contains("triggers", new PostgreSqlAdapter().GetListTriggersSql(), StringComparison.OrdinalIgnoreCase);
        Assert.Contains("sys.triggers", new SqlServerAdapter().GetListTriggersSql(), StringComparison.OrdinalIgnoreCase);
    }
}
