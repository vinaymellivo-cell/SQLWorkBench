using System.Text;

namespace ConsoleApp1.Tests;

public sealed class DatabaseAdapterTests
{
    [Theory]
    [InlineData(DatabaseProvider.MySql, "users", "`users`")]
    [InlineData(DatabaseProvider.MySql, "my`table", "`my``table`")]
    [InlineData(DatabaseProvider.PostgreSql, "public.users", "\"public\".\"users\"")]
    [InlineData(DatabaseProvider.SqlServer, "dbo.Order Items", "\"dbo\".\"Order Items\"")]
    [InlineData(DatabaseProvider.SqlServer, "col\"name", "\"col\"\"name\"")]
    public void QuoteTableName_FormatsPerProvider(DatabaseProvider provider, string input, string expected)
    {
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        Assert.Equal(expected, adapter.QuoteTableName(input));
    }

    [Fact]
    public void AddRowLimitSql_UsesLimitOffsetForMySqlAndPostgreSql()
    {
        foreach (DatabaseProvider provider in new[] { DatabaseProvider.MySql, DatabaseProvider.PostgreSql })
        {
            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
            var sql = new StringBuilder("SELECT * FROM tbl");
            var parameters = new Dictionary<string, object?>();

            adapter.AddRowLimitSql(sql, parameters, limit: 25, offset: 50, hasOrderBy: false);

            Assert.Equal("SELECT * FROM tbl LIMIT @limit OFFSET @offset", sql.ToString());
            Assert.Equal(25, parameters["limit"]);
            Assert.Equal(50, parameters["offset"]);
        }
    }

    [Fact]
    public void AddRowLimitSql_UsesOrderByOffsetFetchForSqlServer()
    {
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.SqlServer);
        var sql = new StringBuilder("SELECT * FROM \"dbo\".\"tbl\"");
        var parameters = new Dictionary<string, object?>();

        adapter.AddRowLimitSql(sql, parameters, limit: 10, offset: null, hasOrderBy: false);

        Assert.Equal("SELECT * FROM \"dbo\".\"tbl\" ORDER BY (SELECT 1) OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY", sql.ToString());
        Assert.Equal(0, parameters["offset"]);
        Assert.Equal(10, parameters["limit"]);
    }

    [Theory]
    [InlineData(DatabaseProvider.MySql, "mysql", true)]
    [InlineData(DatabaseProvider.MySql, "sakila", false)]
    [InlineData(DatabaseProvider.PostgreSql, "postgres", true)]
    [InlineData(DatabaseProvider.PostgreSql, "appdb", false)]
    [InlineData(DatabaseProvider.SqlServer, "master", true)]
    [InlineData(DatabaseProvider.SqlServer, "AdventureWorks", false)]
    public void IsSystemDatabase_DetectsProviderSystemDatabases(DatabaseProvider provider, string dbName, bool expected)
    {
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        Assert.Equal(expected, adapter.IsSystemDatabase(dbName));
    }

    [Theory]
    [InlineData(DatabaseProvider.MySql, "server=db.local;port=3307;user=root;database=app;", "app", "db.local:3307")]
    [InlineData(DatabaseProvider.PostgreSql, "Host=pg.local;Port=5432;Database=analytics;Username=u;", "analytics", "pg.local:5432")]
    [InlineData(DatabaseProvider.SqlServer, "Server=sql.local,1433;Initial Catalog=sales;Integrated Security=True;", "sales", "sql.local,1433")]
    public void ConnectionHelpers_ReadDefaultDatabaseAndServerKey(
        DatabaseProvider provider,
        string connectionString,
        string expectedDb,
        string expectedKey)
    {
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        Assert.Equal(expectedDb, adapter.GetDefaultDatabaseName(connectionString));
        Assert.Equal(expectedKey, adapter.GetServerKey(connectionString));
    }

    [Fact]
    public void ConvertValueForColumn_PreservesSqlServerTimestampAndParsesDates()
    {
        IDatabaseAdapter sqlServer = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.SqlServer);
        var rowVersionCol = new ColumnSchema { ColumnName = "rv", DataType = "timestamp" };
        Assert.Equal("0x0001", sqlServer.ConvertValueForColumn("0x0001", rowVersionCol));

        var dateCol = new ColumnSchema { ColumnName = "created_date", DataType = "date" };
        Assert.Equal(new DateTime(2026, 12, 2), sqlServer.ConvertValueForColumn("2026-12-02", dateCol));
    }
}
