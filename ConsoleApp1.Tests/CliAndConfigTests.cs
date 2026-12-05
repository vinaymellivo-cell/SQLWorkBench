namespace ConsoleApp1.Tests;

public sealed class CliAndConfigTests
{
    [Fact]
    public void Parse_ParsesSelectFlagsAndFilters()
    {
        CliParseResult parsed = CliRequestParser.Parse(
        [
            "--connection", "pg_conn",
            "--op", "Select",
            "--db", "analytics",
            "--table", "events",
            "--columns", "id, event_type",
            "--filters", "[{\"column\":\"id\",\"operator\":\"Gte\",\"value\":10}]",
            "--order-by", "id:desc",
            "--limit", "25",
            "--offset", "5",
            "--dry-run",
            "--format", "json"
        ]);

        Assert.False(parsed.ShowHelp);
        Assert.Equal(OutputFormat.Json, parsed.OutputFormat);
        Assert.NotNull(parsed.SingleRequest);
        Assert.Equal("pg_conn", parsed.SingleRequest!.Connection);
        Assert.Equal(EngineOperation.Select, parsed.SingleRequest.Operation);
        Assert.Equal("analytics", parsed.SingleRequest.DatabaseName);
        Assert.Equal(["id", "event_type"], parsed.SingleRequest.Columns);
        Assert.Single(parsed.SingleRequest.Filters!);
        Assert.Equal(FilterOperator.Gte, parsed.SingleRequest.Filters![0].Operator);
        Assert.True(parsed.SingleRequest.OrderBy![0].Descending);
        Assert.Equal(25, parsed.SingleRequest.Limit);
        Assert.Equal(5, parsed.SingleRequest.Offset);
        Assert.True(parsed.SingleRequest.DryRun);
    }

    [Fact]
    public void Load_ReadsExplicitConfigFile()
    {
        string tempFile = Path.Combine(Path.GetTempPath(), $"config-{Guid.NewGuid():N}.json");
        try
        {
            File.WriteAllText(tempFile, """
                {
                  "DefaultConnection": "StagingPg",
                  "Connections": {
                    "StagingPg": "Host=staging;Database=app;"
                  },
                  "ConnectionProviders": {
                    "StagingPg": "PostgreSql"
                  },
                  "AllowWriteOperations": false,
                  "DefaultSelectLimit": 40
                }
                """);

            EngineConfig config = EngineConfigLoader.Load(tempFile);
            Assert.Equal("StagingPg", config.DefaultConnection);
            Assert.Equal(DatabaseProvider.PostgreSql, config.ResolveProvider());
            Assert.Equal("Host=staging;Database=app;", config.ResolveConnectionString());
            Assert.False(config.AllowWriteOperations);
            Assert.Equal(40, config.DefaultSelectLimit);
        }
        finally
        {
            if (File.Exists(tempFile))
            {
                File.Delete(tempFile);
            }
        }
    }

    [Fact]
    public void ResolveConnection_AutoSelectsSingleConnectionWithoutPrompt()
    {
        var config = new EngineConfig
        {
            Connections = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
            {
                ["OnlyPg"] = "Host=localhost;Database=app;"
            }
        };

        string? selected = CliConnectionSelector.ResolveConnection(
            config,
            requestedConnection: null,
            readLine: () => throw new InvalidOperationException("Should not prompt."),
            isInteractive: true);

        Assert.Equal("OnlyPg", selected);
    }

    [Fact]
    public void ResolveConnection_PromptsWhenMultipleConnectionsAndInteractive()
    {
        var config = new EngineConfig
        {
            Connections = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
            {
                ["LocalSqlServer"] = "Server=localhost;Integrated Security=True;",
                ["Default"] = "server=localhost;user=root;"
            },
            ConnectionProviders = new Dictionary<string, DatabaseProvider>(StringComparer.OrdinalIgnoreCase)
            {
                ["LocalSqlServer"] = DatabaseProvider.SqlServer
            }
        };

        using var output = new StringWriter();
        string? selected = CliConnectionSelector.ResolveConnection(
            config,
            requestedConnection: null,
            readLine: () => "1",
            output: output,
            isInteractive: true);

        Assert.Equal("LocalSqlServer", selected);
        Assert.Contains("LocalSqlServer (SqlServer)", output.ToString());
        Assert.Contains("Default (MySql)", output.ToString());
    }

    [Fact]
    public void ResolveConnection_ThrowsInNonInteractiveModeWhenMultipleConnectionsAndNoDefault()
    {
        var config = new EngineConfig
        {
            Connections = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
            {
                ["ConnA"] = "server=a;",
                ["ConnB"] = "server=b;"
            }
        };

        Assert.Throws<ArgumentException>(() =>
            CliConnectionSelector.ResolveConnection(
                config,
                requestedConnection: null,
                isInteractive: false));
    }
}
