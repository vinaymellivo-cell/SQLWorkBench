using System.Data.Common;
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Xml;

namespace ConsoleApp1;

internal sealed class DataExportService(EngineConfig config)
{
    private const int CommandTimeoutSeconds = 120;

    public async Task<(int RowCount, bool Truncated)> ExportToStreamAsync(
        ExportRequest request,
        Stream output,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(output);
        ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);

        DatabaseProvider provider = config.ResolveProvider(request.Connection);
        ValidateDatabase(request.DatabaseName);
        string connectionString = config.ResolveConnectionString(request.Connection);
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);

        if (adapter.IsSystemDatabase(request.DatabaseName) && !config.IncludeSystemDatabases)
        {
            throw new InvalidOperationException($"Database '{request.DatabaseName}' is a system database and cannot be exported.");
        }

        (string sql, Dictionary<string, object?> parameters) = BuildQuery(adapter, request);

        using DbConnection connection = adapter.CreateConnection(connectionString, request.DatabaseName);
        await connection.OpenAsync(cancellationToken);

        if (provider == DatabaseProvider.MySql)
        {
            adapter.SetConnectionReadOnly(connection, transaction: null);
        }

        using DbTransaction transaction = connection.BeginTransaction();
        if (provider == DatabaseProvider.PostgreSql)
        {
            adapter.SetConnectionReadOnly(connection, transaction);
        }

        using DbCommand command = connection.CreateCommand();
        command.CommandText = sql;
        command.Transaction = transaction;
        command.CommandTimeout = CommandTimeoutSeconds;

        foreach (KeyValuePair<string, object?> parameter in parameters)
        {
            DbParameter dbParameter = command.CreateParameter();
            dbParameter.ParameterName = "@" + parameter.Key;
            dbParameter.Value = JsonValueNormalizer.Normalize(parameter.Value) ?? DBNull.Value;
            command.Parameters.Add(dbParameter);
        }

        using CancellationTokenRegistration cancelRegistration = cancellationToken.Register(() =>
        {
            try { command.Cancel(); } catch { }
        });

        using DbDataReader reader = await command.ExecuteReaderAsync(cancellationToken);
        (int rowCount, bool truncated) = await WriteReaderAsync(reader, request, output, cancellationToken);

        if (provider == DatabaseProvider.SqlServer)
        {
            transaction.Rollback();
        }
        else
        {
            transaction.Commit();
        }

        return (rowCount, truncated);
    }

    public static async Task<(int RowCount, bool Truncated)> WriteReaderAsync(
        DbDataReader reader,
        ExportRequest request,
        Stream output,
        CancellationToken cancellationToken = default)
    {
        return request.Format switch
        {
            ExportFormat.Csv => await WriteCsvAsync(reader, request, output, cancellationToken),
            ExportFormat.Json => await WriteJsonAsync(reader, request, output, cancellationToken),
            ExportFormat.Xml => await WriteXmlAsync(reader, request, output, cancellationToken),
            _ => throw new ArgumentOutOfRangeException(nameof(request.Format), "Unsupported export format.")
        };
    }

    private (string Sql, Dictionary<string, object?> Parameters) BuildQuery(IDatabaseAdapter adapter, ExportRequest request)
    {
        if (request.Source == ExportSource.Table)
        {
            if (string.IsNullOrWhiteSpace(request.TableName))
            {
                throw new ArgumentException("Table name is required for table export.", nameof(request.TableName));
            }

            string quotedTable = adapter.QuoteTableName(request.TableName.Trim());
            return ($"SELECT * FROM {quotedTable}", new Dictionary<string, object?>());
        }

        if (string.IsNullOrWhiteSpace(request.Sql))
        {
            throw new ArgumentException("SQL query is required for query export.", nameof(request.Sql));
        }

        // Reuse ReadOnlySqlRunner safety validation by inspecting the query.
        string trimmed = request.Sql.Trim().TrimEnd(';').Trim();
        if (!(trimmed.StartsWith("SELECT", StringComparison.OrdinalIgnoreCase) ||
              trimmed.StartsWith("WITH", StringComparison.OrdinalIgnoreCase)))
        {
            throw new InvalidOperationException("Only read-only SELECT or WITH queries can be exported.");
        }

        return (trimmed, request.Parameters ?? new Dictionary<string, object?>());
    }

    private static async Task<(int RowCount, bool Truncated)> WriteCsvAsync(
        DbDataReader reader,
        ExportRequest request,
        Stream output,
        CancellationToken cancellationToken)
    {
        string delimiter = string.IsNullOrEmpty(request.Delimiter) ? "," : request.Delimiter;
        string quote = request.QuoteChar ?? "\"";
        string newline = request.LineEnding == "\n" ? "\n" : "\r\n";
        string nullValue = request.NullValue ?? string.Empty;

        await using var writer = new StreamWriter(output, new UTF8Encoding(encoderShouldEmitUTF8Identifier: false), bufferSize: 16384, leaveOpen: true);

        int fieldCount = reader.FieldCount;
        if (request.IncludeHeaders && fieldCount > 0)
        {
            for (int i = 0; i < fieldCount; i++)
            {
                if (i > 0) await writer.WriteAsync(delimiter);
                await writer.WriteAsync(EscapeCsvField(reader.GetName(i), delimiter, quote));
            }
            await writer.WriteAsync(newline);
        }

        int rowCount = 0;
        bool truncated = false;
        int? maxRows = request.MaxRows is > 0 ? request.MaxRows : null;

        while (await reader.ReadAsync(cancellationToken))
        {
            if (maxRows.HasValue && rowCount >= maxRows.Value)
            {
                truncated = true;
                break;
            }

            for (int i = 0; i < fieldCount; i++)
            {
                if (i > 0) await writer.WriteAsync(delimiter);
                string text = await reader.IsDBNullAsync(i, cancellationToken)
                    ? nullValue
                    : FormatScalar(reader.GetValue(i));
                await writer.WriteAsync(EscapeCsvField(text, delimiter, quote));
            }
            await writer.WriteAsync(newline);
            rowCount++;
        }

        await writer.FlushAsync(cancellationToken);
        return (rowCount, truncated);
    }

    private static string EscapeCsvField(string value, string delimiter, string quote)
    {
        if (string.IsNullOrEmpty(quote))
        {
            return value.Replace("\r", " ", StringComparison.Ordinal).Replace("\n", " ", StringComparison.Ordinal);
        }

        bool needsQuoting = value.Contains(delimiter, StringComparison.Ordinal)
            || value.Contains(quote, StringComparison.Ordinal)
            || value.Contains('\r')
            || value.Contains('\n');

        if (!needsQuoting)
        {
            return value;
        }

        return quote + value.Replace(quote, quote + quote, StringComparison.Ordinal) + quote;
    }

    private static async Task<(int RowCount, bool Truncated)> WriteJsonAsync(
        DbDataReader reader,
        ExportRequest request,
        Stream output,
        CancellationToken cancellationToken)
    {
        int fieldCount = reader.FieldCount;
        string[] names = new string[fieldCount];
        for (int i = 0; i < fieldCount; i++)
        {
            names[i] = reader.GetName(i);
        }

        int rowCount = 0;
        bool truncated = false;
        int? maxRows = request.MaxRows is > 0 ? request.MaxRows : null;

        if (request.JsonMode == JsonExportMode.Ndjson)
        {
            byte[] newline = [(byte)'\n'];
            while (await reader.ReadAsync(cancellationToken))
            {
                if (maxRows.HasValue && rowCount >= maxRows.Value)
                {
                    truncated = true;
                    break;
                }

                await using (var writer = new Utf8JsonWriter(output, new JsonWriterOptions { Indented = false }))
                {
                    WriteJsonRow(writer, reader, names, fieldCount);
                    await writer.FlushAsync(cancellationToken);
                }
                await output.WriteAsync(newline, cancellationToken);
                rowCount++;
            }

            return (rowCount, truncated);
        }

        await using var arrayWriter = new Utf8JsonWriter(output, new JsonWriterOptions { Indented = request.PrettyPrint });
        arrayWriter.WriteStartArray();

        while (await reader.ReadAsync(cancellationToken))
        {
            if (maxRows.HasValue && rowCount >= maxRows.Value)
            {
                truncated = true;
                break;
            }

            WriteJsonRow(arrayWriter, reader, names, fieldCount);
            rowCount++;

            if (rowCount % 100 == 0)
            {
                await arrayWriter.FlushAsync(cancellationToken);
            }
        }

        arrayWriter.WriteEndArray();
        await arrayWriter.FlushAsync(cancellationToken);
        return (rowCount, truncated);
    }

    private static void WriteJsonRow(Utf8JsonWriter writer, DbDataReader reader, string[] names, int fieldCount)
    {
        writer.WriteStartObject();
        for (int i = 0; i < fieldCount; i++)
        {
            writer.WritePropertyName(names[i]);
            if (reader.IsDBNull(i))
            {
                writer.WriteNullValue();
            }
            else
            {
                WriteJsonValue(writer, reader.GetValue(i));
            }
        }
        writer.WriteEndObject();
    }

    private static void WriteJsonValue(Utf8JsonWriter writer, object value)
    {
        switch (value)
        {
            case bool b:
                writer.WriteBooleanValue(b);
                break;
            case byte or sbyte or short or ushort or int or uint or long:
                writer.WriteNumberValue(Convert.ToInt64(value, CultureInfo.InvariantCulture));
                break;
            case ulong ul:
                writer.WriteNumberValue(ul);
                break;
            case float f:
                writer.WriteNumberValue(f);
                break;
            case double d:
                writer.WriteNumberValue(d);
                break;
            case decimal m:
                writer.WriteNumberValue(m);
                break;
            case DateTime dt:
                writer.WriteStringValue(dt.ToString("O", CultureInfo.InvariantCulture));
                break;
            case DateTimeOffset dto:
                writer.WriteStringValue(dto.ToString("O", CultureInfo.InvariantCulture));
                break;
            case Guid g:
                writer.WriteStringValue(g);
                break;
            case byte[] bytes:
                writer.WriteBase64StringValue(bytes);
                break;
            default:
                writer.WriteStringValue(Convert.ToString(value, CultureInfo.InvariantCulture));
                break;
        }
    }

    private static async Task<(int RowCount, bool Truncated)> WriteXmlAsync(
        DbDataReader reader,
        ExportRequest request,
        Stream output,
        CancellationToken cancellationToken)
    {
        string rootElement = SanitizeXmlName(request.RootElement, "rows");
        string rowElement = SanitizeXmlName(request.RowElement, "row");

        int fieldCount = reader.FieldCount;
        string[] colElements = new string[fieldCount];
        for (int i = 0; i < fieldCount; i++)
        {
            colElements[i] = SanitizeXmlName(reader.GetName(i), $"col_{i + 1}");
        }

        var settings = new XmlWriterSettings
        {
            Async = true,
            Indent = true,
            Encoding = new UTF8Encoding(encoderShouldEmitUTF8Identifier: false),
            OmitXmlDeclaration = !request.IncludeXmlDeclaration,
            CloseOutput = false
        };

        await using var writer = XmlWriter.Create(output, settings);
        await writer.WriteStartDocumentAsync();
        await writer.WriteStartElementAsync(null, rootElement, null);
        if (request.NullAsAttribute)
        {
            await writer.WriteAttributeStringAsync("xmlns", "xsi", null, "http://www.w3.org/2001/XMLSchema-instance");
        }

        int rowCount = 0;
        bool truncated = false;
        int? maxRows = request.MaxRows is > 0 ? request.MaxRows : null;

        while (await reader.ReadAsync(cancellationToken))
        {
            if (maxRows.HasValue && rowCount >= maxRows.Value)
            {
                truncated = true;
                break;
            }

            await writer.WriteStartElementAsync(null, rowElement, null);
            for (int i = 0; i < fieldCount; i++)
            {
                await writer.WriteStartElementAsync(null, colElements[i], null);
                if (await reader.IsDBNullAsync(i, cancellationToken))
                {
                    if (request.NullAsAttribute)
                    {
                        await writer.WriteAttributeStringAsync("xsi", "nil", "http://www.w3.org/2001/XMLSchema-instance", "true");
                    }
                }
                else
                {
                    await writer.WriteStringAsync(FormatScalar(reader.GetValue(i)));
                }
                await writer.WriteEndElementAsync();
            }
            await writer.WriteEndElementAsync();
            rowCount++;
        }

        await writer.WriteEndElementAsync();
        await writer.WriteEndDocumentAsync();
        await writer.FlushAsync();
        return (rowCount, truncated);
    }

    private static string SanitizeXmlName(string? name, string fallback)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            return fallback;
        }

        return XmlConvert.EncodeLocalName(name.Trim());
    }

    private static string FormatScalar(object value) => value switch
    {
        DateTime dt => dt.ToString("O", CultureInfo.InvariantCulture),
        DateTimeOffset dto => dto.ToString("O", CultureInfo.InvariantCulture),
        byte[] bytes => Convert.ToBase64String(bytes),
        IFormattable fmt => fmt.ToString(null, CultureInfo.InvariantCulture),
        _ => value.ToString() ?? string.Empty
    };

    private void ValidateDatabase(string databaseName)
    {
        if (config.AllowedDatabases.Count > 0 &&
            !config.AllowedDatabases.Contains(databaseName, StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException($"Database '{databaseName}' is not in AllowedDatabases.");
        }
    }
}
