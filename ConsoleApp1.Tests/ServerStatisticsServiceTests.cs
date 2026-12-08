namespace ConsoleApp1.Tests;

public sealed class ServerStatisticsServiceTests
{
    private static EngineConfig CreateConfig(bool allowWrites) => new()
    {
        AllowWriteOperations = allowWrites,
        Connections = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["mysql_conn"] = "Server=localhost;Database=sakila;User ID=root;Password=pwd;"
        },
        ConnectionProviders = new Dictionary<string, DatabaseProvider>(StringComparer.OrdinalIgnoreCase)
        {
            ["mysql_conn"] = DatabaseProvider.MySql
        }
    };

    [Fact]
    public void BuildKillProcessSql_FormatsProviderSpecificCommands()
    {
        Assert.Equal("KILL 42;", ServerStatisticsService.BuildKillProcessSql(DatabaseProvider.MySql, 42));
        Assert.Equal("KILL 42;", ServerStatisticsService.BuildKillProcessSql(DatabaseProvider.SqlServer, 42));
        Assert.Equal("SELECT pg_terminate_backend(42);", ServerStatisticsService.BuildKillProcessSql(DatabaseProvider.PostgreSql, 42));
    }

    [Fact]
    public async Task KillProcessAsync_EnforcesWritePolicyAndValidProcessId()
    {
        var readOnlyService = new ServerStatisticsService(CreateConfig(allowWrites: false));
        (bool ok, string? err) = await readOnlyService.KillProcessAsync(new KillProcessRequest { Connection = "mysql_conn", ProcessId = 10 });
        Assert.False(ok);
        Assert.Contains("AllowWriteOperations = false", err);

        var writeService = new ServerStatisticsService(CreateConfig(allowWrites: true));
        (bool okInvalid, string? errInvalid) = await writeService.KillProcessAsync(new KillProcessRequest { Connection = "mysql_conn", ProcessId = 0 });
        Assert.False(okInvalid);
        Assert.Contains("positive", errInvalid);
    }

    [Fact]
    public async Task StatsRequests_ValidateRequiredFields()
    {
        var service = new ServerStatisticsService(CreateConfig(allowWrites: false));

        TableIndexStatsResult idxRes = await service.GetTableIndexStatsAsync(new TableIndexStatsRequest
        {
            Connection = "mysql_conn",
            DatabaseName = "",
            TableName = "actor"
        });
        Assert.False(idxRes.Success);

        ColumnStatsResult colRes = await service.GetColumnStatsAsync(new ColumnStatsRequest
        {
            Connection = "mysql_conn",
            DatabaseName = "sakila",
            TableName = "actor",
            ColumnName = ""
        });
        Assert.False(colRes.Success);
    }
}
