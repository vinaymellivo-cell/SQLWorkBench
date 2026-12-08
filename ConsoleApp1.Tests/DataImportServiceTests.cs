using System.Text;

namespace ConsoleApp1.Tests;

public sealed class DataImportServiceTests
{
    [Fact]
    public async Task StreamInputRowsAsync_ParsesCsvWithHeaderQuotesAndLocalNumbers()
    {
        const string csv = "id;name;amount\n1;\"Alice; \"\"W\"\"\";\"1.234,56\"\n2;Bob;NULL\n";
        using var ms = new MemoryStream(Encoding.UTF8.GetBytes(csv));
        var cols = new List<ColumnSchema>
        {
            new() { ColumnName = "id", DataType = "int" },
            new() { ColumnName = "name", DataType = "varchar" },
            new() { ColumnName = "amount", DataType = "decimal" }
        };

        var req = new ImportDataRequest
        {
            Format = ImportFormat.Csv,
            Delimiter = ";",
            QuoteChar = "\"",
            EscapeChar = "\"",
            IgnoreFirstLines = 1,
            UseHeaderMapping = true,
            NullText = "NULL",
            LocalFormattedNumbers = true
        };

        var rows = new List<Dictionary<string, string?>>();
        await foreach (var r in DataImportService.StreamInputRowsAsync(req, ms, Encoding.UTF8, cols))
        {
            rows.Add(r);
        }

        Assert.Equal(2, rows.Count);
        Assert.Equal("Alice; \"W\"", rows[0]["name"]);

        IDatabaseAdapter mysql = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.MySql);
        object? parsedAmount = DataImportService.ConvertImportedValue(mysql, cols[2], rows[0]["amount"], req);
        Assert.Equal(1234.56m, Convert.ToDecimal(parsedAmount));

        object? nullVal = DataImportService.ConvertImportedValue(mysql, cols[2], rows[1]["amount"], req);
        Assert.Null(nullVal);
    }

    [Fact]
    public async Task StreamInputRowsAsync_ParsesJsonArrayAndNdjson()
    {
        var cols = new List<ColumnSchema> { new() { ColumnName = "id" }, new() { ColumnName = "name" } };
        var req = new ImportDataRequest { Format = ImportFormat.Json };

        using var ms1 = new MemoryStream(Encoding.UTF8.GetBytes("[{\"id\":1,\"name\":\"A\"},{\"id\":2,\"name\":null}]"));
        var arrRows = new List<Dictionary<string, string?>>();
        await foreach (var r in DataImportService.StreamInputRowsAsync(req, ms1, Encoding.UTF8, cols)) arrRows.Add(r);
        Assert.Equal(2, arrRows.Count);
        Assert.Equal("1", arrRows[0]["id"]);
        Assert.Null(arrRows[1]["name"]);

        using var ms2 = new MemoryStream(Encoding.UTF8.GetBytes("{\"id\":10,\"name\":\"X\"}\n{\"id\":11,\"name\":\"Y\"}\n"));
        var ndRows = new List<Dictionary<string, string?>>();
        await foreach (var r in DataImportService.StreamInputRowsAsync(req, ms2, Encoding.UTF8, cols)) ndRows.Add(r);
        Assert.Equal(2, ndRows.Count);
        Assert.Equal("Y", ndRows[1]["name"]);
    }

    [Fact]
    public void BuildInsertCommandSql_GeneratesProviderDuplicateHandlingSql()
    {
        IDatabaseAdapter mysql = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.MySql);
        IDatabaseAdapter pg = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.PostgreSql);
        IDatabaseAdapter sql = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.SqlServer);

        var cols = new List<ColumnSchema>
        {
            new() { ColumnName = "id" },
            new() { ColumnName = "name" }
        };
        var pks = new List<string> { "id" };

        (string myIgn, _) = DataImportService.BuildInsertCommandSql(mysql, "`t`", cols, pks, DuplicateHandlingMode.Ignore);
        Assert.StartsWith("INSERT IGNORE INTO", myIgn);

        (string myRep, _) = DataImportService.BuildInsertCommandSql(mysql, "`t`", cols, pks, DuplicateHandlingMode.ReplaceOrUpsert);
        Assert.StartsWith("REPLACE INTO", myRep);

        (string pgUpsert, _) = DataImportService.BuildInsertCommandSql(pg, "\"t\"", cols, pks, DuplicateHandlingMode.ReplaceOrUpsert);
        Assert.Contains("ON CONFLICT (\"id\") DO UPDATE SET", pgUpsert);

        (string sqlMerge, _) = DataImportService.BuildInsertCommandSql(sql, "\"dbo\".\"t\"", cols, pks, DuplicateHandlingMode.ReplaceOrUpsert);
        Assert.StartsWith("MERGE INTO", sqlMerge);
    }
}
