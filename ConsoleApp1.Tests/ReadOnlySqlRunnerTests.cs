namespace ConsoleApp1.Tests;

public sealed class ReadOnlySqlRunnerTests
{
    [Fact]
    public void PrepareQuery_TranslatesNamedParametersAndAllowsCtes()
    {
        (string sql, Dictionary<string, object?> parameters) = ReadOnlySqlRunner.PrepareQuery(
            """
            -- fetch active users
            WITH recent AS (
                SELECT id, created_at::text AS created_text
                FROM users
                WHERE org_id = :orgId AND label <> ':notAParam'
            )
            SELECT * FROM recent;
            """,
            new Dictionary<string, object?> { ["orgId"] = 42 });

        Assert.Contains("WHERE org_id = @orgId AND label <> ':notAParam'", sql);
        Assert.Contains("created_at::text", sql);
        Assert.False(sql.EndsWith(';'));
        Assert.Equal(42, parameters["orgId"]);
    }

    [Theory]
    [InlineData("DELETE FROM users WHERE id = 1")]
    [InlineData("SELECT * FROM users; DROP TABLE users")]
    [InlineData("SELECT * INTO backup_users FROM users")]
    [InlineData("SELECT * FROM users FOR UPDATE")]
    [InlineData("SELECT * FROM users LOCK IN SHARE MODE")]
    [InlineData("WITH dead AS (DELETE FROM users RETURNING *) SELECT * FROM dead")]
    [InlineData("SELECT * FROM users WHERE name = 'unterminated")]
    public void PrepareQuery_RejectsUnsafeOrNonSelectQueries(string unsafeSql)
    {
        Assert.Throws<ArgumentException>(() =>
            ReadOnlySqlRunner.PrepareQuery(unsafeSql, new Dictionary<string, object?>()));
    }

    [Fact]
    public void PrepareQuery_AllowsBlockedWordsInsideQuotesBracketsAndComments()
    {
        (string sql, _) = ReadOnlySqlRunner.PrepareQuery(
            """
            /* UPDATE note in comment */
            SELECT [DELETE], 'DROP TABLE' AS literal_text
            FROM [Order Details]
            """,
            new Dictionary<string, object?>());

        Assert.Contains("SELECT [DELETE]", sql);
    }

    [Fact]
    public void PrepareQuery_RejectsUnusedOrMissingParameters()
    {
        Assert.Throws<ArgumentException>(() =>
            ReadOnlySqlRunner.PrepareQuery(
                "SELECT * FROM users WHERE id = :id",
                new Dictionary<string, object?>()));

        Assert.Throws<ArgumentException>(() =>
            ReadOnlySqlRunner.PrepareQuery(
                "SELECT * FROM users",
                new Dictionary<string, object?> { ["unused"] = 1 }));
    }
}
