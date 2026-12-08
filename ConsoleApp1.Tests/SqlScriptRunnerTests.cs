namespace ConsoleApp1.Tests;

public sealed class SqlScriptRunnerTests
{
    private static EngineConfig CreateConfig(bool allowWrites = true) => new()
    {
        DefaultConnection = "mysql_conn",
        AllowWriteOperations = allowWrites,
        Connections = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["mysql_conn"] = "server=localhost;user=root;database=sakila;",
            ["pg_conn"] = "Host=localhost;Database=app;Username=postgres;"
        },
        ConnectionProviders = new Dictionary<string, DatabaseProvider>(StringComparer.OrdinalIgnoreCase)
        {
            ["mysql_conn"] = DatabaseProvider.MySql,
            ["pg_conn"] = DatabaseProvider.PostgreSql
        }
    };

    [Fact]
    public void PrepareStatements_SplitsMultiStatementScript_IgnoringSemicolonsInStringsAndComments()
    {
        string script = """
            -- Create table; ignore semicolon in comment
            CREATE TABLE notes (id INT PRIMARY KEY, body VARCHAR(100));
            INSERT INTO notes (id, body) VALUES (1, 'hello; world');
            UPDATE notes SET body = :body WHERE id = :id;
            SELECT * FROM notes;
            """;

        List<SqlScriptRunner.PreparedSqlStatement> statements = SqlScriptRunner.PrepareStatements(
            script,
            new Dictionary<string, object?> { ["body"] = "updated", ["id"] = 1 });

        Assert.Equal(4, statements.Count);
        Assert.True(statements[0].IsSchemaChange);
        Assert.False(statements[1].IsSchemaChange);
        Assert.Equal("INSERT INTO notes (id, body) VALUES (1, 'hello; world')", statements[1].Sql);
        Assert.Equal("UPDATE notes SET body = @body WHERE id = @id", statements[2].Sql);
        Assert.Equal(2, statements[2].Parameters.Count);
        Assert.Empty(statements[0].Parameters);
        Assert.Equal("SELECT * FROM notes", statements[3].Sql);
    }

    [Fact]
    public void PrepareStatements_PreservesPostgresTypeCastAndRejectsUnusedOrMissingParameters()
    {
        List<SqlScriptRunner.PreparedSqlStatement> castStatements = SqlScriptRunner.PrepareStatements(
            "SELECT :id::int;",
            new Dictionary<string, object?> { ["id"] = "42" });

        Assert.Single(castStatements);
        Assert.Equal("SELECT @id::int", castStatements[0].Sql);

        ArgumentException missing = Assert.Throws<ArgumentException>(() =>
            SqlScriptRunner.PrepareStatements(
                "DELETE FROM notes WHERE id = :missingId;",
                new Dictionary<string, object?>()));
        Assert.Contains("missingId", missing.Message);

        ArgumentException unused = Assert.Throws<ArgumentException>(() =>
            SqlScriptRunner.PrepareStatements(
                "DELETE FROM notes;",
                new Dictionary<string, object?> { ["extra"] = 1 }));
        Assert.Contains("extra", unused.Message);
    }

    [Fact]
    public void RunScript_RejectsWhenWriteOperationsDisabledOrTargetingSystemDatabase()
    {
        var readOnlyRunner = new SqlScriptRunner(CreateConfig(allowWrites: false));
        SqlScriptResult disabled = readOnlyRunner.RunScript(new SqlQueryRequest
        {
            Connection = "mysql_conn",
            DatabaseName = "sakila",
            Sql = "DELETE FROM actor WHERE actor_id = 1;"
        });

        Assert.False(disabled.Success);
        Assert.Contains("AllowWriteOperations = false", disabled.Error);

        var writeRunner = new SqlScriptRunner(CreateConfig(allowWrites: true));
        SqlScriptResult systemDb = writeRunner.RunScript(new SqlQueryRequest
        {
            Connection = "mysql_conn",
            DatabaseName = "mysql",
            Sql = "DROP TABLE user;"
        });

        Assert.False(systemDb.Success);
        Assert.Contains("system database", systemDb.Error);
    }

    [Fact]
    public async Task RunScriptFileAsync_EnforcesWritePolicyAndEmptyStream()
    {
        var readOnlyRunner = new SqlScriptRunner(CreateConfig(allowWrites: false));
        using var stream1 = new MemoryStream(System.Text.Encoding.UTF8.GetBytes("SELECT 1;"));
        SqlFileExecutionResult blocked = await readOnlyRunner.RunScriptFileAsync("mysql_conn", "sakila", stream1);
        Assert.False(blocked.Success);
        Assert.Contains("AllowWriteOperations = false", blocked.Error);

        var writeRunner = new SqlScriptRunner(CreateConfig(allowWrites: true));
        using var emptyStream = new MemoryStream();
        SqlFileExecutionResult emptyRes = await writeRunner.RunScriptFileAsync("mysql_conn", "sakila", emptyStream);
        Assert.False(emptyRes.Success);
        Assert.Contains("empty", emptyRes.Error, StringComparison.OrdinalIgnoreCase);

        string bigScript = string.Concat(Enumerable.Repeat("SELECT 1;\n", 12_000));
        var stmts = SqlScriptRunner.PrepareStatements(bigScript, new Dictionary<string, object?>(), maxLength: 500_000);
        Assert.Equal(12_000, stmts.Count);
    }

    [Fact]
    public async Task StreamSqlStatementsAsync_HandlesDelimitersGoDollarQuotesAndLargeStreams()
    {
        const string script = """
            -- leading comment
            INSERT INTO t VALUES (1, 'a;b');
            /* block ; comment */
            CREATE TABLE x (id INT)
            GO
            DELIMITER //
            CREATE PROCEDURE p()
            BEGIN
                SELECT 1;
                SELECT 2;
            END //
            DELIMITER ;
            DO $$ BEGIN PERFORM 1; END $$;
            """;

        using var ms = new MemoryStream(System.Text.Encoding.UTF8.GetBytes(script));
        var parsed = new List<string>();
        await foreach (string s in SqlScriptRunner.StreamSqlStatementsAsync(ms))
        {
            parsed.Add(s);
        }

        Assert.Equal(4, parsed.Count);
        Assert.Contains("INSERT INTO t VALUES (1, 'a;b')", parsed[0]);
        Assert.Contains("CREATE TABLE x (id INT)", parsed[1]);
        Assert.Contains("SELECT 2;", parsed[2]);
        Assert.Contains("DO $$ BEGIN PERFORM 1; END $$", parsed[3]);

        // Verify large stream (50,000 statements) streams accurately
        var sb = new System.Text.StringBuilder();
        for (int i = 0; i < 50_000; i++)
        {
            sb.Append("INSERT INTO big VALUES (").Append(i).Append(");\n");
        }
        using var largeStream = new MemoryStream(System.Text.Encoding.UTF8.GetBytes(sb.ToString()));
        int count = 0;
        await foreach (string _ in SqlScriptRunner.StreamSqlStatementsAsync(largeStream))
        {
            count++;
        }
        Assert.Equal(50_000, count);
    }
}
