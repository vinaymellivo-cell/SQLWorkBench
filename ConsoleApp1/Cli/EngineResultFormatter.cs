using System.Text.Json;
using System.Text.Json.Serialization;

namespace ConsoleApp1;

public static class EngineResultFormatter
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public static void Print(EngineResult result, EngineRequest request, OutputFormat format)
    {
        if (format == OutputFormat.Json)
        {
            Console.WriteLine(JsonSerializer.Serialize(result, JsonOptions));
            return;
        }

        if (!result.Success)
        {
            Console.Error.WriteLine(result.Error);
            return;
        }

        if (result.Operation is EngineOperation.Inspect or EngineOperation.Refresh)
        {
            PrintSchemaResult(result, request);
            return;
        }

        if (result.DryRun && result.GeneratedSql != null)
        {
            Console.WriteLine($"[DryRun] {result.Operation}");
            PrintGeneratedSql(result.GeneratedSql);
            return;
        }

        switch (result.Operation)
        {
            case EngineOperation.Select:
                PrintRows(result.Rows ?? []);
                break;

            case EngineOperation.Insert:
                Console.WriteLine(result.InsertedId.HasValue
                    ? $"Inserted {result.AffectedRows} row(s). InsertedId: {result.InsertedId}"
                    : $"Inserted {result.AffectedRows} row(s).");
                break;

            case EngineOperation.Update:
                Console.WriteLine($"Updated {result.AffectedRows} row(s).");
                break;

            case EngineOperation.Delete:
                Console.WriteLine($"Deleted {result.AffectedRows} row(s).");
                break;
        }
    }

    public static void PrintBatch(IReadOnlyList<EngineResult> results, IReadOnlyList<EngineRequest> requests, OutputFormat format)
    {
        if (format == OutputFormat.Json)
        {
            Console.WriteLine(JsonSerializer.Serialize(results, JsonOptions));
            return;
        }

        for (int i = 0; i < results.Count; i++)
        {
            EngineResult result = results[i];
            EngineRequest request = i < requests.Count ? requests[i] : new EngineRequest { Operation = result.Operation };
            Console.WriteLine($"--- Step {i + 1}: {result.Operation} ---");
            Print(result, request, OutputFormat.Text);
        }
    }

    private static void PrintSchemaResult(EngineResult result, EngineRequest request)
    {
        string dbPrefix = string.IsNullOrWhiteSpace(request.DatabaseName)
            ? string.Empty
            : request.DatabaseName + ".";

        switch (result.Schema)
        {
            case ColumnSchema column:
                Console.WriteLine(
                    $"Checked column {dbPrefix}{request.TableName}.{column.ColumnName} ({column.ColumnType}, Nullable={column.IsNullable}).");
                break;

            case TableSchema table:
                Console.WriteLine(
                    $"Checked table {dbPrefix}{table.TableName}: {table.Columns.Count} columns, {table.Indexes.Count} indexes, {table.Constraints.Count} constraints.");
                break;

            case DatabaseSchema database:
                Console.WriteLine(
                    $"Checked database {database.DatabaseName}: {database.Tables.Count} tables, {database.Views.Count} views.");
                break;

            case DatabaseServer server:
                Console.WriteLine($"Captured {server.Databases.Count} databases from {server.ServerName} ({server.ServerVersion}).");
                foreach (DatabaseSchema database in server.Databases)
                {
                    Console.WriteLine($"  {database.DatabaseName}: {database.Tables.Count} tables, {database.Views.Count} views");
                }
                break;
        }

        if (!string.IsNullOrWhiteSpace(result.SnapshotPath))
        {
            Console.WriteLine($"Snapshot saved to: {result.SnapshotPath}");
        }
    }

    private static void PrintGeneratedSql(GeneratedSqlCommand command)
    {
        Console.WriteLine($"SQL: {command.Sql}");
        if (command.Parameters.Count > 0)
        {
            Console.WriteLine($"Params: {JsonSerializer.Serialize(command.Parameters)}");
        }
    }

    private static void PrintRows(IReadOnlyList<Dictionary<string, object?>> rows)
    {
        Console.WriteLine($"Returned {rows.Count} row(s).");
        if (rows.Count == 0)
        {
            return;
        }

        string[] columns = rows[0].Keys.ToArray();
        int[] widths = columns.Select(column => column.Length).ToArray();

        var formattedRows = new List<string[]>(rows.Count);
        foreach (Dictionary<string, object?> row in rows)
        {
            string[] values = new string[columns.Length];
            for (int i = 0; i < columns.Length; i++)
            {
                string text = FormatCell(row.TryGetValue(columns[i], out object? val) ? val : null);
                values[i] = text;
                if (text.Length > widths[i])
                {
                    widths[i] = text.Length;
                }
            }

            formattedRows.Add(values);
        }

        Console.WriteLine(string.Join(" | ", columns.Select((c, i) => c.PadRight(widths[i]))));
        Console.WriteLine(string.Join("-+-", widths.Select(w => new string('-', w))));
        foreach (string[] row in formattedRows)
        {
            Console.WriteLine(string.Join(" | ", row.Select((cell, i) => cell.PadRight(widths[i]))));
        }
    }

    private static string FormatCell(object? value) =>
        value switch
        {
            null => "<null>",
            DateTime dt => dt.ToString("yyyy-MM-dd HH:mm:ss"),
            byte[] bytes => $"<{bytes.Length} bytes>",
            _ => Convert.ToString(value) ?? string.Empty
        };
}
