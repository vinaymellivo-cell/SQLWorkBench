using System.Data.Common;
using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.Json;

namespace ConsoleApp1;

internal sealed class DataImportService(EngineConfig config, SchemaReader? schemaReader = null)
{
    private const int PreviewRowLimit = 10;
    private readonly SchemaReader _schemaReader = schemaReader ?? new SchemaReader();
    private readonly SqlScriptRunner _scriptRunner = new(config);

    public async Task<ImportDataResult> ImportAsync(
        ImportDataRequest request,
        Stream fileStream,
        Action<SqlFileProgress>? onProgress = null,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(fileStream);
        var sw = Stopwatch.StartNew();

        try
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            if (!request.DryRunPreview && !config.AllowWriteOperations)
            {
                throw new InvalidOperationException("Data import is disabled by configuration (AllowWriteOperations = false).");
            }

            if (fileStream.CanSeek && fileStream.Length == 0)
            {
                throw new ArgumentException("The selected import file is empty.");
            }

            if (request.Format == ImportFormat.Sql)
            {
                if (request.DryRunPreview)
                {
                    var previewStmts = new List<string>();
                    await foreach (string s in SqlScriptRunner.StreamSqlStatementsAsync(fileStream, cancellationToken))
                    {
                        previewStmts.Add(s);
                        if (previewStmts.Count >= PreviewRowLimit) break;
                    }
                    return new ImportDataResult
                    {
                        Success = true,
                        PreviewColumns = ["Statement #", "SQL"],
                        PreviewRows = previewStmts.Select((s, i) => new List<string?> { (i + 1).ToString(), s.Length > 240 ? s[..240] + "..." : s }).ToList(),
                        SampleSql = string.Join("\n", previewStmts.Take(5)),
                        DurationMs = sw.ElapsedMilliseconds
                    };
                }

                SqlFileExecutionResult sqlRes = await _scriptRunner.RunScriptFileAsync(
                    request.Connection,
                    request.DatabaseName,
                    fileStream,
                    request.ContinueOnError,
                    request.UseTransaction,
                    onProgress,
                    cancellationToken);

                return new ImportDataResult
                {
                    Success = sqlRes.Success,
                    RowsImported = sqlRes.ExecutedStatements,
                    FailedRows = sqlRes.FailedStatements,
                    DurationMs = sqlRes.DurationMs,
                    HasSchemaChanges = sqlRes.HasSchemaChanges,
                    SampleSql = string.Join("\n", sqlRes.SampleStatements),
                    Error = sqlRes.Error
                };
            }

            ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);
            DatabaseProvider provider = config.ResolveProvider(request.Connection);
            ValidateDatabase(request.DatabaseName);
            string connectionString = config.ResolveConnectionString(request.Connection);
            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);

            if (adapter.IsSystemDatabase(request.DatabaseName) && !config.IncludeSystemDatabases)
            {
                throw new InvalidOperationException($"Database '{request.DatabaseName}' is a system database and cannot be modified.");
            }

            TableSchema table = _schemaReader.ReadTable(provider, connectionString, request.DatabaseName, request.TableName);
            if (!string.Equals(table.TableType, "BASE TABLE", StringComparison.OrdinalIgnoreCase))
            {
                throw new InvalidOperationException($"'{table.TableName}' is a {table.TableType}; data can only be imported into base tables.");
            }

            Encoding encoding = ResolveEncoding(request.EncodingName);
            var warnings = new List<string>();

            Dictionary<string, ColumnSchema> colLookup = table.Columns.ToDictionary(c => c.ColumnName, StringComparer.OrdinalIgnoreCase);
            List<ColumnSchema> targetCols = (request.TargetColumns.Count > 0
                    ? request.TargetColumns.Where(c => colLookup.ContainsKey(c)).Select(c => colLookup[c])
                    : table.Columns.Where(c => !c.IsComputed))
                .Where(c => !c.IsComputed)
                .ToList();

            if (targetCols.Count == 0)
            {
                throw new ArgumentException("Select at least one non-computed destination column.");
            }

            List<string> pkCols = GetPrimaryKeyColumns(table);

            if (request.DryRunPreview)
            {
                (List<string> cols, List<List<string?>> rows) = await ReadPreviewRowsAsync(
                    request, fileStream, encoding, targetCols, cancellationToken);
                return new ImportDataResult
                {
                    Success = true,
                    PreviewColumns = cols,
                    PreviewRows = rows,
                    Warnings = warnings,
                    DurationMs = sw.ElapsedMilliseconds
                };
            }

            using DbConnection connection = adapter.CreateConnection(connectionString, request.DatabaseName);
            await connection.OpenAsync(cancellationToken);

            string quotedTable = adapter.QuoteTableName(table.TableName);
            if (request.TruncateBeforeImport)
            {
                using DbCommand truncCmd = connection.CreateCommand();
                truncCmd.CommandText = $"TRUNCATE TABLE {quotedTable};";
                await truncCmd.ExecuteNonQueryAsync(cancellationToken);
            }

            (string sqlTemplate, bool catchDuplicates) = BuildInsertCommandSql(adapter, quotedTable, targetCols, pkCols, request.DuplicateMode);

            int imported = 0;
            int skipped = 0;
            int failed = 0;
            long totalBytes = fileStream.CanSeek ? fileStream.Length : 0;
            long lastReportMs = 0;

            using DbTransaction transaction = connection.BeginTransaction();
            try
            {
                using DbCommand cmd = connection.CreateCommand();
                cmd.CommandText = sqlTemplate;
                cmd.Transaction = transaction;
                cmd.CommandTimeout = 120;
                for (int i = 0; i < targetCols.Count; i++)
                {
                    DbParameter p = cmd.CreateParameter();
                    p.ParameterName = $"@p{i}";
                    cmd.Parameters.Add(p);
                }

                await foreach (Dictionary<string, string?> rowMap in StreamInputRowsAsync(request, fileStream, encoding, targetCols, cancellationToken))
                {
                    cancellationToken.ThrowIfCancellationRequested();
                    for (int i = 0; i < targetCols.Count; i++)
                    {
                        ColumnSchema col = targetCols[i];
                        rowMap.TryGetValue(col.ColumnName, out string? rawVal);
                        object? converted = ConvertImportedValue(adapter, col, rawVal, request);
                        cmd.Parameters[i].Value = converted ?? DBNull.Value;
                    }

                    try
                    {
                        int affected = await cmd.ExecuteNonQueryAsync(cancellationToken);
                        if (affected > 0) imported++;
                        else skipped++;
                    }
                    catch (DbException) when (catchDuplicates)
                    {
                        skipped++;
                    }
                    catch (DbException ex) when (request.ContinueOnError)
                    {
                        failed++;
                        if (warnings.Count < 10) warnings.Add($"Row {imported + skipped + failed}: {ex.Message}");
                    }

                    if (request.LowPriority && (imported + skipped) % 200 == 0)
                    {
                        await Task.Delay(10, cancellationToken);
                    }

                    if (onProgress != null && ((imported + skipped + failed) % 25 == 0 || sw.ElapsedMilliseconds - lastReportMs >= 400))
                    {
                        lastReportMs = sw.ElapsedMilliseconds;
                        long pos = fileStream.CanSeek ? fileStream.Position : 0;
                        onProgress(new SqlFileProgress(imported, failed, imported, pos, totalBytes, sw.ElapsedMilliseconds));
                    }
                }

                transaction.Commit();
            }
            catch
            {
                try { transaction.Rollback(); } catch { }
                throw;
            }

            return new ImportDataResult
            {
                Success = failed == 0,
                RowsImported = imported,
                RowsSkipped = skipped,
                FailedRows = failed,
                DurationMs = sw.ElapsedMilliseconds,
                Warnings = warnings,
                SampleSql = sqlTemplate
            };
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException or JsonException or OperationCanceledException)
        {
            return new ImportDataResult
            {
                Success = false,
                DurationMs = sw.ElapsedMilliseconds,
                Error = ex.Message
            };
        }
    }

    internal static (string Sql, bool CatchDuplicateExceptions) BuildInsertCommandSql(
        IDatabaseAdapter adapter,
        string quotedTable,
        IReadOnlyList<ColumnSchema> targetCols,
        IReadOnlyList<string> pkCols,
        DuplicateHandlingMode mode)
    {
        string colsSql = string.Join(", ", targetCols.Select(c => adapter.QuoteName(c.ColumnName)));
        string paramsSql = string.Join(", ", targetCols.Select((_, i) => $"@p{i}"));

        if (mode == DuplicateHandlingMode.Insert)
        {
            return ($"INSERT INTO {quotedTable} ({colsSql}) VALUES ({paramsSql});", false);
        }

        if (mode == DuplicateHandlingMode.Ignore)
        {
            return adapter.Provider switch
            {
                DatabaseProvider.MySql => ($"INSERT IGNORE INTO {quotedTable} ({colsSql}) VALUES ({paramsSql});", false),
                DatabaseProvider.PostgreSql => ($"INSERT INTO {quotedTable} ({colsSql}) VALUES ({paramsSql}) ON CONFLICT DO NOTHING;", false),
                DatabaseProvider.SqlServer => ($"INSERT INTO {quotedTable} ({colsSql}) VALUES ({paramsSql});", true),
                _ => ($"INSERT INTO {quotedTable} ({colsSql}) VALUES ({paramsSql});", true)
            };
        }

        // ReplaceOrUpsert
        if (adapter.Provider == DatabaseProvider.MySql)
        {
            return ($"REPLACE INTO {quotedTable} ({colsSql}) VALUES ({paramsSql});", false);
        }

        if (pkCols.Count == 0 || !pkCols.All(pk => targetCols.Any(c => string.Equals(c.ColumnName, pk, StringComparison.OrdinalIgnoreCase))))
        {
            throw new InvalidOperationException("REPLACE / UPSERT requires the destination table's PRIMARY KEY column(s) to be included in TargetColumns.");
        }

        if (adapter.Provider == DatabaseProvider.PostgreSql)
        {
            string conflictCols = string.Join(", ", pkCols.Select(adapter.QuoteName));
            List<string> nonPk = targetCols
                .Where(c => !pkCols.Contains(c.ColumnName, StringComparer.OrdinalIgnoreCase))
                .Select(c => $"{adapter.QuoteName(c.ColumnName)} = EXCLUDED.{adapter.QuoteName(c.ColumnName)}")
                .ToList();
            string updateClause = nonPk.Count > 0 ? $"DO UPDATE SET {string.Join(", ", nonPk)}" : "DO NOTHING";
            return ($"INSERT INTO {quotedTable} ({colsSql}) VALUES ({paramsSql}) ON CONFLICT ({conflictCols}) {updateClause};", false);
        }

        // SQL Server MERGE
        var sourceAliases = targetCols.Select((c, i) => $"@p{i} AS {adapter.QuoteName(c.ColumnName)}");
        string onClause = string.Join(" AND ", pkCols.Select(pk => $"target.{adapter.QuoteName(pk)} = source.{adapter.QuoteName(pk)}"));
        List<string> setClauses = targetCols
            .Where(c => !pkCols.Contains(c.ColumnName, StringComparer.OrdinalIgnoreCase))
            .Select(c => $"target.{adapter.QuoteName(c.ColumnName)} = source.{adapter.QuoteName(c.ColumnName)}")
            .ToList();
        string whenMatched = setClauses.Count > 0 ? $" WHEN MATCHED THEN UPDATE SET {string.Join(", ", setClauses)}" : string.Empty;
        string sourceCols = string.Join(", ", targetCols.Select(c => $"source.{adapter.QuoteName(c.ColumnName)}"));
        string mergeSql = $"MERGE INTO {quotedTable} AS target USING (SELECT {string.Join(", ", sourceAliases)}) AS source ON ({onClause}){whenMatched} WHEN NOT MATCHED THEN INSERT ({colsSql}) VALUES ({sourceCols});";
        return (mergeSql, false);
    }

    internal static async IAsyncEnumerable<Dictionary<string, string?>> StreamInputRowsAsync(
        ImportDataRequest request,
        Stream fileStream,
        Encoding encoding,
        IReadOnlyList<ColumnSchema> targetCols,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        if (request.Format == ImportFormat.Json)
        {
            await foreach (Dictionary<string, string?> row in StreamJsonRowsAsync(fileStream, encoding, cancellationToken))
            {
                yield return row;
            }
            yield break;
        }

        // CSV
        using var reader = new StreamReader(fileStream, encoding, detectEncodingFromByteOrderMarks: true, bufferSize: 65536, leaveOpen: true);
        string delimiter = string.IsNullOrEmpty(request.Delimiter) ? "," : request.Delimiter;
        char? quote = string.IsNullOrEmpty(request.QuoteChar) ? null : request.QuoteChar[0];
        char? escape = string.IsNullOrEmpty(request.EscapeChar) ? quote : request.EscapeChar[0];

        int lineIndex = 0;
        string[]? headerCols = null;
        int linesToSkip = request.UseHeaderMapping
            ? Math.Max(1, request.IgnoreFirstLines)
            : request.IgnoreFirstLines;

        await foreach (List<string> fields in ReadCsvRecordsAsync(reader, delimiter, quote, escape, cancellationToken))
        {
            if (lineIndex == 0 && request.UseHeaderMapping)
            {
                headerCols = fields.ToArray();
            }

            if (lineIndex < linesToSkip)
            {
                lineIndex++;
                continue;
            }
            lineIndex++;

            var map = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);
            if (headerCols != null && request.UseHeaderMapping)
            {
                for (int i = 0; i < Math.Min(headerCols.Length, fields.Count); i++)
                {
                    map[headerCols[i].Trim()] = fields[i];
                }
            }
            else
            {
                for (int i = 0; i < Math.Min(targetCols.Count, fields.Count); i++)
                {
                    map[targetCols[i].ColumnName] = fields[i];
                }
            }

            yield return map;
        }
    }

    private static async Task<(List<string> Columns, List<List<string?>> Rows)> ReadPreviewRowsAsync(
        ImportDataRequest request,
        Stream fileStream,
        Encoding encoding,
        IReadOnlyList<ColumnSchema> targetCols,
        CancellationToken cancellationToken)
    {
        List<string> colNames = targetCols.Select(c => c.ColumnName).ToList();
        var previewRows = new List<List<string?>>();

        await foreach (Dictionary<string, string?> map in StreamInputRowsAsync(request, fileStream, encoding, targetCols, cancellationToken))
        {
            var row = new List<string?>(colNames.Count);
            foreach (string col in colNames)
            {
                map.TryGetValue(col, out string? v);
                row.Add(v);
            }
            previewRows.Add(row);
            if (previewRows.Count >= PreviewRowLimit) break;
        }

        return (colNames, previewRows);
    }

    private static async IAsyncEnumerable<List<string>> ReadCsvRecordsAsync(
        StreamReader reader,
        string delimiter,
        char? quote,
        char? escape,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken)
    {
        var fields = new List<string>();
        var current = new StringBuilder();
        bool inQuotes = false;

        while (true)
        {
            cancellationToken.ThrowIfCancellationRequested();
            string? line = await reader.ReadLineAsync(cancellationToken);
            if (line == null)
            {
                if (current.Length > 0 || fields.Count > 0)
                {
                    fields.Add(current.ToString());
                    yield return fields;
                }
                yield break;
            }

            if (!inQuotes && string.IsNullOrEmpty(line) && fields.Count == 0)
            {
                continue;
            }

            int i = 0;
            while (i < line.Length)
            {
                char ch = line[i];
                char next = i + 1 < line.Length ? line[i + 1] : '\0';

                if (inQuotes)
                {
                    if (escape.HasValue && ch == escape.Value && next != '\0' && (next == quote || next == escape))
                    {
                        current.Append(next);
                        i += 2;
                        continue;
                    }
                    if (quote.HasValue && ch == quote.Value)
                    {
                        if (next == quote.Value)
                        {
                            current.Append(next);
                            i += 2;
                            continue;
                        }
                        inQuotes = false;
                        i++;
                        continue;
                    }
                    current.Append(ch);
                    i++;
                }
                else
                {
                    if (quote.HasValue && ch == quote.Value && current.Length == 0)
                    {
                        inQuotes = true;
                        i++;
                        continue;
                    }
                    if (line.AsSpan(i).StartsWith(delimiter, StringComparison.Ordinal))
                    {
                        fields.Add(current.ToString());
                        current.Clear();
                        i += delimiter.Length;
                        continue;
                    }
                    current.Append(ch);
                    i++;
                }
            }

            if (inQuotes)
            {
                current.Append('\n');
            }
            else
            {
                fields.Add(current.ToString());
                current.Clear();
                yield return fields;
                fields = [];
            }
        }
    }

    private static async IAsyncEnumerable<Dictionary<string, string?>> StreamJsonRowsAsync(
        Stream fileStream,
        Encoding encoding,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken)
    {
        using var reader = new StreamReader(fileStream, encoding, detectEncodingFromByteOrderMarks: true, bufferSize: 65536, leaveOpen: true);
        string content = await reader.ReadToEndAsync(cancellationToken);
        string trimmed = content.Trim();
        if (string.IsNullOrEmpty(trimmed)) yield break;

        if (trimmed.StartsWith('['))
        {
            using JsonDocument doc = JsonDocument.Parse(trimmed);
            foreach (JsonElement elem in doc.RootElement.EnumerateArray())
            {
                if (elem.ValueKind == JsonValueKind.Object)
                {
                    yield return JsonElementToMap(elem);
                }
            }
            yield break;
        }

        // NDJSON
        using var lineReader = new StringReader(trimmed);
        while (lineReader.ReadLine() is { } line)
        {
            string l = line.Trim();
            if (string.IsNullOrEmpty(l)) continue;
            using JsonDocument doc = JsonDocument.Parse(l);
            if (doc.RootElement.ValueKind == JsonValueKind.Object)
            {
                yield return JsonElementToMap(doc.RootElement);
            }
        }
    }

    private static Dictionary<string, string?> JsonElementToMap(JsonElement elem)
    {
        var map = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);
        foreach (JsonProperty prop in elem.EnumerateObject())
        {
            map[prop.Name] = prop.Value.ValueKind == JsonValueKind.Null
                ? null
                : prop.Value.ValueKind == JsonValueKind.String
                    ? prop.Value.GetString()
                    : prop.Value.GetRawText();
        }
        return map;
    }

    internal static object? ConvertImportedValue(
        IDatabaseAdapter adapter,
        ColumnSchema col,
        string? raw,
        ImportDataRequest request)
    {
        if (raw == null || string.Equals(raw, request.NullText, StringComparison.Ordinal))
        {
            return null;
        }

        string valueToConvert = raw;
        if (request.LocalFormattedNumbers)
        {
            string baseType = (col.DataType ?? col.ColumnType ?? "").ToLowerInvariant();
            if (baseType is "decimal" or "numeric" or "float" or "double" or "real" or "money" &&
                decimal.TryParse(raw, NumberStyles.Number, CultureInfo.GetCultureInfo("de-DE"), out decimal dec))
            {
                valueToConvert = dec.ToString(CultureInfo.InvariantCulture);
            }
        }

        return adapter.ConvertValueForColumn(valueToConvert, col);
    }

    private static Encoding ResolveEncoding(string? encodingName)
    {
        if (string.IsNullOrWhiteSpace(encodingName)) return Encoding.UTF8;
        return encodingName.Trim().ToLowerInvariant() switch
        {
            "utf-8" or "utf8" => Encoding.UTF8,
            "utf-16" or "utf16" => Encoding.Unicode,
            "latin1" or "iso-8859-1" or "windows-1252" => Encoding.Latin1,
            "ascii" => Encoding.ASCII,
            _ => Encoding.UTF8
        };
    }

    private static List<string> GetPrimaryKeyColumns(TableSchema table)
    {
        foreach (ConstraintSchema c in table.Constraints)
        {
            if (c.Type.Contains("PRIMARY", StringComparison.OrdinalIgnoreCase) && c.Columns.Count > 0)
            {
                return c.Columns.ToList();
            }
        }
        return [];
    }

    private void ValidateDatabase(string databaseName)
    {
        if (config.AllowedDatabases.Count > 0 &&
            !config.AllowedDatabases.Contains(databaseName, StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException($"Database '{databaseName}' is not in AllowedDatabases.");
        }
    }
}
