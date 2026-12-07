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
}
