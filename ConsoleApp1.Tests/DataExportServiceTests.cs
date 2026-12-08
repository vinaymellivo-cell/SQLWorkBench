using System.Data;
using System.Text;
using System.Text.Json;
using System.Xml.Linq;

namespace ConsoleApp1.Tests;

public sealed class DataExportServiceTests
{
    private static DataTable BuildSampleTable()
    {
        var table = new DataTable();
        table.Columns.Add("id", typeof(int));
        table.Columns.Add("actor name", typeof(string));
        table.Columns.Add("active", typeof(bool));
        table.Columns.Add("notes", typeof(string));

        table.Rows.Add(1, "Alice, \"Wonder\"", true, "Line1\nLine2");
        table.Rows.Add(2, "Bob <Smith> & Co", false, DBNull.Value);
        return table;
    }

    [Fact]
    public async Task WriteReaderAsync_FormatsCsvWithProperEscapingAndNulls()
    {
        using DataTable table = BuildSampleTable();
        using var reader = table.CreateDataReader();
        using var ms = new MemoryStream();

        var request = new ExportRequest
        {
            Format = ExportFormat.Csv,
            Delimiter = ",",
            QuoteChar = "\"",
            IncludeHeaders = true,
            NullValue = "NULL",
            LineEnding = "\n"
        };

        (int count, bool truncated) = await DataExportService.WriteReaderAsync(reader, request, ms);
        string csv = Encoding.UTF8.GetString(ms.ToArray());

        Assert.Equal(2, count);
        Assert.False(truncated);
        Assert.Equal(
            "id,actor name,active,notes\n" +
            "1,\"Alice, \"\"Wonder\"\"\",True,\"Line1\nLine2\"\n" +
            "2,Bob <Smith> & Co,False,NULL\n",
            csv);
    }

    [Fact]
    public async Task WriteReaderAsync_FormatsJsonArrayAndNdjson()
    {
        using DataTable table = BuildSampleTable();
        using var reader = table.CreateDataReader();
        using var ms = new MemoryStream();

        (int count, _) = await DataExportService.WriteReaderAsync(reader, new ExportRequest
        {
            Format = ExportFormat.Json,
            JsonMode = JsonExportMode.Array,
            PrettyPrint = true
        }, ms);

        Assert.Equal(2, count);
        using JsonDocument doc = JsonDocument.Parse(ms.ToArray());
        Assert.Equal(JsonValueKind.Array, doc.RootElement.ValueKind);
        Assert.Equal(1, doc.RootElement[0].GetProperty("id").GetInt32());
        Assert.True(doc.RootElement[0].GetProperty("active").GetBoolean());
        Assert.Equal(JsonValueKind.Null, doc.RootElement[1].GetProperty("notes").ValueKind);

        using var reader2 = table.CreateDataReader();
        using var ms2 = new MemoryStream();
        await DataExportService.WriteReaderAsync(reader2, new ExportRequest
        {
            Format = ExportFormat.Json,
            JsonMode = JsonExportMode.Ndjson
        }, ms2);

        string[] lines = Encoding.UTF8.GetString(ms2.ToArray()).Split('\n', StringSplitOptions.RemoveEmptyEntries);
        Assert.Equal(2, lines.Length);
    }

    [Fact]
    public async Task WriteReaderAsync_FormatsValidXmlWithEscapingAndXsiNil()
    {
        using DataTable table = BuildSampleTable();
        using var reader = table.CreateDataReader();
        using var ms = new MemoryStream();

        (int count, _) = await DataExportService.WriteReaderAsync(reader, new ExportRequest
        {
            Format = ExportFormat.Xml,
            RootElement = "actors",
            RowElement = "actor",
            IncludeXmlDeclaration = true,
            NullAsAttribute = true
        }, ms);

        Assert.Equal(2, count);
        XDocument xml = XDocument.Parse(Encoding.UTF8.GetString(ms.ToArray()));
        Assert.Equal("actors", xml.Root?.Name.LocalName);
        List<XElement> rows = xml.Root!.Elements("actor").ToList();
        Assert.Equal(2, rows.Count);
        Assert.Equal("Bob <Smith> & Co", rows[1].Element("actor_x0020_name")?.Value);
        XNamespace xsi = "http://www.w3.org/2001/XMLSchema-instance";
        Assert.Equal("true", rows[1].Element("notes")?.Attribute(xsi + "nil")?.Value);
    }
}
