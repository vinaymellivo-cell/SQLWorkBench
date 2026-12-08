using System.Data.Common;
using System.Text;

namespace ConsoleApp1;

/// <summary>
/// Executes single or multi-statement SQL scripts (DML, DDL, and queries) when write operations are enabled.
/// </summary>
public sealed class SqlScriptRunner(EngineConfig config)
{
    private const int MaximumReturnedRows = 1000;
    private const int CommandTimeoutSeconds = 30;
    private const int MaximumScriptLength = 100_000;

    private static readonly HashSet<string> SchemaChangeKeywords = new(StringComparer.OrdinalIgnoreCase)
    {
        "CREATE",
        "ALTER",
        "DROP",
        "TRUNCATE",
        "RENAME"
    };

    public async Task<SqlFileExecutionResult> RunScriptFileAsync(
        string? connectionName,
        string databaseName,
        Stream sqlStream,
        bool continueOnError = false,
        bool useTransaction = false,
        Action<SqlFileProgress>? onProgress = null,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(sqlStream);
        var sw = System.Diagnostics.Stopwatch.StartNew();

        try
        {
            if (!config.AllowWriteOperations)
            {
                throw new InvalidOperationException(
                    "Write and script execution are disabled by configuration (AllowWriteOperations = false).");
            }

            ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
            if (sqlStream.CanSeek && sqlStream.Length == 0)
            {
                throw new ArgumentException("The SQL file is empty.");
            }
            DatabaseProvider provider = config.ResolveProvider(connectionName);
            ValidateDatabase(databaseName);

            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
            if (adapter.IsSystemDatabase(databaseName))
            {
                throw new InvalidOperationException(
                    $"Database '{databaseName}' is a system database and cannot be modified.");
            }

            string connectionString = config.ResolveConnectionString(connectionName);
            using DbConnection connection = adapter.CreateConnection(connectionString, databaseName);
            await connection.OpenAsync(cancellationToken);

            int executed = 0;
            int failed = 0;
            int totalAffected = 0;
            bool hasSchemaChanges = false;
            string? firstError = null;
            var samples = new List<string>(5);
            long totalBytes = sqlStream.CanSeek ? sqlStream.Length : 0;
            long lastReportMs = 0;

            using DbTransaction? transaction = useTransaction && !continueOnError ? connection.BeginTransaction() : null;
            try
            {
                await foreach (string stmtSql in StreamSqlStatementsAsync(sqlStream, cancellationToken))
                {
                    cancellationToken.ThrowIfCancellationRequested();
                    if (samples.Count < 5)
                    {
                        samples.Add(stmtSql.Length > 200 ? stmtSql[..200] + "..." : stmtSql);
                    }

                    if (StartsWithSchemaChangeKeywordStatic(stmtSql))
                    {
                        hasSchemaChanges = true;
                    }

                    using DbCommand cmd = connection.CreateCommand();
                    cmd.CommandText = stmtSql;
                    cmd.Transaction = transaction;
                    cmd.CommandTimeout = 120;

                    using CancellationTokenRegistration cancelReg = cancellationToken.Register(() =>
                    {
                        try { cmd.Cancel(); } catch { }
                    });

                    try
                    {
                        int affected = await cmd.ExecuteNonQueryAsync(cancellationToken);
                        if (affected > 0) totalAffected += affected;
                        executed++;
                    }
                    catch (Exception ex) when (ex is DbException or InvalidOperationException)
                    {
                        failed++;
                        firstError ??= $"Statement #{executed + failed}: {ex.Message}";
                        if (!continueOnError)
                        {
                            throw new InvalidOperationException(firstError, ex);
                        }
                    }

                    if (onProgress != null && ((executed + failed) % 25 == 0 || sw.ElapsedMilliseconds - lastReportMs >= 400))
                    {
                        lastReportMs = sw.ElapsedMilliseconds;
                        long bytesRead = sqlStream.CanSeek ? sqlStream.Position : 0;
                        onProgress(new SqlFileProgress(executed, failed, totalAffected, bytesRead, totalBytes, sw.ElapsedMilliseconds));
                    }
                }

                if (executed == 0 && failed == 0)
                {
                    throw new ArgumentException("The SQL file does not contain any executable SQL statements.");
                }

                transaction?.Commit();
            }
            catch
            {
                try { transaction?.Rollback(); } catch { }
                throw;
            }

            return new SqlFileExecutionResult
            {
                Success = failed == 0,
                ExecutedStatements = executed,
                FailedStatements = failed,
                TotalAffectedRows = totalAffected,
                HasSchemaChanges = hasSchemaChanges,
                DurationMs = sw.ElapsedMilliseconds,
                Error = firstError,
                SampleStatements = samples
            };
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException or OperationCanceledException)
        {
            return new SqlFileExecutionResult
            {
                Success = false,
                DurationMs = sw.ElapsedMilliseconds,
                Error = ex.Message
            };
        }
    }

    internal static async IAsyncEnumerable<string> StreamSqlStatementsAsync(
        Stream sqlStream,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        using var reader = new StreamReader(sqlStream, Encoding.UTF8, detectEncodingFromByteOrderMarks: true, bufferSize: 65536, leaveOpen: true);
        var current = new StringBuilder();
        string delimiter = ";";
        char quote = '\0';
        bool inBracket = false;
        string? dollarTag = null;
        bool inBlockComment = false;

        while (true)
        {
            cancellationToken.ThrowIfCancellationRequested();
            string? line = await reader.ReadLineAsync(cancellationToken);
            if (line == null) break;

            bool atTopLevel = quote == '\0' && !inBracket && dollarTag == null && !inBlockComment;
            string trimmedLine = line.Trim();

            if (atTopLevel)
            {
                if (trimmedLine.StartsWith("DELIMITER ", StringComparison.OrdinalIgnoreCase))
                {
                    string nextDelim = trimmedLine["DELIMITER ".Length..].Trim();
                    if (!string.IsNullOrEmpty(nextDelim))
                    {
                        if (current.Length > 0)
                        {
                            string flushed = current.ToString().Trim();
                            current.Clear();
                            if (flushed.Length > 0) yield return flushed;
                        }
                        delimiter = nextDelim;
                    }
                    continue;
                }

                if (delimiter == ";" && (string.Equals(trimmedLine, "GO", StringComparison.OrdinalIgnoreCase) ||
                                         string.Equals(trimmedLine, "GO;", StringComparison.OrdinalIgnoreCase)))
                {
                    if (current.Length > 0)
                    {
                        string flushed = current.ToString().Trim();
                        current.Clear();
                        if (flushed.Length > 0) yield return flushed;
                    }
                    continue;
                }
            }

            int i = 0;
            while (i < line.Length)
            {
                char ch = line[i];
                char next = i + 1 < line.Length ? line[i + 1] : '\0';

                if (inBlockComment)
                {
                    current.Append(ch);
                    if (ch == '*' && next == '/')
                    {
                        current.Append(next);
                        inBlockComment = false;
                        i += 2;
                        continue;
                    }
                    i++;
                    continue;
                }

                if (dollarTag != null)
                {
                    if (line.AsSpan(i).StartsWith(dollarTag, StringComparison.Ordinal))
                    {
                        current.Append(dollarTag);
                        i += dollarTag.Length;
                        dollarTag = null;
                        continue;
                    }
                    current.Append(ch);
                    i++;
                    continue;
                }

                if (quote != '\0')
                {
                    current.Append(ch);
                    if (ch == '\\' && quote == '\'' && next != '\0')
                    {
                        current.Append(next);
                        i += 2;
                        continue;
                    }
                    if (ch == quote)
                    {
                        if (next == quote)
                        {
                            current.Append(next);
                            i += 2;
                            continue;
                        }
                        quote = '\0';
                    }
                    i++;
                    continue;
                }

                if (inBracket)
                {
                    current.Append(ch);
                    if (ch == ']')
                    {
                        if (next == ']')
                        {
                            current.Append(next);
                            i += 2;
                            continue;
                        }
                        inBracket = false;
                    }
                    i++;
                    continue;
                }

                // Top-level comment checks
                if (ch == '-' && next == '-')
                {
                    current.Append(line.AsSpan(i));
                    break;
                }
                if (ch == '#')
                {
                    current.Append(line.AsSpan(i));
                    break;
                }
                if (ch == '/' && next == '*')
                {
                    current.Append("/*");
                    inBlockComment = true;
                    i += 2;
                    continue;
                }

                // Delimiter check
                if (line.AsSpan(i).StartsWith(delimiter, StringComparison.Ordinal))
                {
                    string stmt = current.ToString().Trim();
                    current.Clear();
                    if (stmt.Length > 0) yield return stmt;
                    i += delimiter.Length;
                    continue;
                }

                // Enter quotes / brackets / dollar-quotes
                if (ch is '\'' or '"' or '`')
                {
                    quote = ch;
                    current.Append(ch);
                    i++;
                    continue;
                }
                if (ch == '[')
                {
                    inBracket = true;
                    current.Append(ch);
                    i++;
                    continue;
                }
                if (ch == '$' && TryMatchDollarTag(line, i, out string? tag))
                {
                    dollarTag = tag;
                    current.Append(tag);
                    i += tag!.Length;
                    continue;
                }

                current.Append(ch);
                i++;
            }

            if (current.Length > 0)
            {
                current.Append('\n');
            }
        }

        string tail = current.ToString().Trim();
        if (tail.Length > 0)
        {
            yield return tail;
        }
    }

    private static bool TryMatchDollarTag(string line, int startIndex, out string? tag)
    {
        tag = null;
        int end = startIndex + 1;
        while (end < line.Length)
        {
            char c = line[end];
            if (c == '$')
            {
                tag = line[startIndex..(end + 1)];
                return true;
            }
            if (!(char.IsLetterOrDigit(c) || c == '_'))
            {
                return false;
            }
            end++;
        }
        return false;
    }

    private static bool StartsWithSchemaChangeKeywordStatic(string sql)
    {
        int i = 0;
        while (i < sql.Length && char.IsWhiteSpace(sql[i])) i++;
        int start = i;
        while (i < sql.Length && char.IsLetter(sql[i])) i++;
        if (i <= start) return false;
        string word = sql[start..i];
        return SchemaChangeKeywords.Contains(word);
    }

    public SqlScriptResult RunScript(SqlQueryRequest request, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        try
        {
            if (!config.AllowWriteOperations)
            {
                throw new InvalidOperationException(
                    "Write and script execution are disabled by configuration (AllowWriteOperations = false).");
            }

            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.Sql);

            DatabaseProvider provider = config.ResolveProvider(request.Connection);
            ValidateDatabase(request.DatabaseName);

            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
            if (adapter.IsSystemDatabase(request.DatabaseName))
            {
                throw new InvalidOperationException(
                    $"Database '{request.DatabaseName}' is a system database and cannot be modified.");
            }

            List<PreparedSqlStatement> statements = PrepareStatements(request.Sql, request.Parameters);
            string connectionString = config.ResolveConnectionString(request.Connection);

            using DbConnection connection = adapter.CreateConnection(connectionString, request.DatabaseName);
            connection.Open();

            using DbTransaction transaction = connection.BeginTransaction();
            var results = new List<SqlStatementResult>(statements.Count);
            int totalAffectedRows = 0;
            bool hasSchemaChanges = false;
            List<Dictionary<string, object?>>? lastRows = null;
            bool? lastTruncated = null;

            try
            {
                for (int index = 0; index < statements.Count; index++)
                {
                    cancellationToken.ThrowIfCancellationRequested();
                    PreparedSqlStatement statement = statements[index];
                    using DbCommand command = connection.CreateCommand();
                    command.CommandText = statement.Sql;
                    command.Transaction = transaction;
                    command.CommandTimeout = CommandTimeoutSeconds;

                    foreach (KeyValuePair<string, object?> parameter in statement.Parameters)
                    {
                        DbParameter dbParameter = command.CreateParameter();
                        dbParameter.ParameterName = "@" + parameter.Key;
                        dbParameter.Value = JsonValueNormalizer.Normalize(parameter.Value) ?? DBNull.Value;
                        command.Parameters.Add(dbParameter);
                    }

                    var rows = new List<Dictionary<string, object?>>();
                    bool hasResultSet;
                    bool truncated = false;
                    int affectedRows;

                    using (CancellationTokenRegistration cancelRegistration = cancellationToken.Register(() =>
                           {
                               try { command.Cancel(); } catch { }
                           }))
                    using (DbDataReader reader = command.ExecuteReader())
                    {
                        hasResultSet = reader.FieldCount > 0;
                        if (hasResultSet)
                        {
                            while (rows.Count < MaximumReturnedRows && reader.Read())
                            {
                                cancellationToken.ThrowIfCancellationRequested();
                                var row = new Dictionary<string, object?>(reader.FieldCount, StringComparer.OrdinalIgnoreCase);
                                for (int col = 0; col < reader.FieldCount; col++)
                                {
                                    row[reader.GetName(col)] = reader.IsDBNull(col) ? null : reader.GetValue(col);
                                }

                                rows.Add(row);
                            }

                            truncated = rows.Count == MaximumReturnedRows && reader.Read();
                            affectedRows = rows.Count;
                        }
                        else
                        {
                            affectedRows = Math.Max(0, reader.RecordsAffected);
                        }
                    }

                    totalAffectedRows += affectedRows;
                    hasSchemaChanges |= statement.IsSchemaChange;
                    if (hasResultSet)
                    {
                        lastRows = rows;
                        lastTruncated = truncated;
                    }

                    results.Add(new SqlStatementResult
                    {
                        Index = index + 1,
                        Sql = statement.Sql,
                        Success = true,
                        AffectedRows = affectedRows,
                        Rows = hasResultSet ? rows : null,
                        IsTruncated = truncated,
                        IsSchemaChange = statement.IsSchemaChange
                    });
                }

                transaction.Commit();
            }
            catch (Exception ex) when (ex is OperationCanceledException or ArgumentException or InvalidOperationException or DbException)
            {
                bool cancelled = ex is OperationCanceledException || cancellationToken.IsCancellationRequested;
                string message = cancelled ? "Query cancelled by user." : ex.Message;
                try
                {
                    transaction.Rollback();
                }
                catch (DbException)
                {
                }
                catch (InvalidOperationException)
                {
                }

                int failedIndex = results.Count + 1;
                string failedSql = failedIndex <= statements.Count ? statements[failedIndex - 1].Sql : string.Empty;
                results.Add(new SqlStatementResult
                {
                    Index = failedIndex,
                    Sql = failedSql,
                    Success = false,
                    Error = message
                });

                return new SqlScriptResult
                {
                    Success = false,
                    TotalAffectedRows = totalAffectedRows,
                    HasSchemaChanges = hasSchemaChanges,
                    Statements = results,
                    Error = cancelled
                        ? message
                        : (statements.Count > 1
                            ? $"Statement {failedIndex} of {statements.Count} failed: {message}"
                            : message)
                };
            }

            return new SqlScriptResult
            {
                Success = true,
                TotalAffectedRows = totalAffectedRows,
                HasSchemaChanges = hasSchemaChanges,
                Statements = results,
                Rows = lastRows,
                AffectedRows = lastRows != null ? lastRows.Count : totalAffectedRows,
                IsTruncated = lastTruncated,
                GeneratedSql = new GeneratedSqlCommand
                {
                    Sql = string.Join(";" + Environment.NewLine, statements.Select(s => s.Sql)),
                    Parameters = new Dictionary<string, object?>(request.Parameters, StringComparer.OrdinalIgnoreCase)
                }
            };
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
        {
            return new SqlScriptResult
            {
                Success = false,
                Error = ex.Message
            };
        }
    }

    internal static List<PreparedSqlStatement> PrepareStatements(
        string source,
        IReadOnlyDictionary<string, object?> suppliedParameters,
        int maxLength = MaximumScriptLength)
    {
        ArgumentNullException.ThrowIfNull(suppliedParameters);
        if (source.Length > maxLength)
        {
            throw new ArgumentException($"SQL script cannot exceed {maxLength:N0} characters.", nameof(source));
        }

        var parameterLookup = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        foreach (KeyValuePair<string, object?> parameter in suppliedParameters)
        {
            if (!IsParameterName(parameter.Key))
            {
                throw new ArgumentException(
                    $"Invalid SQL parameter name '{parameter.Key}'. Use letters, digits, or underscores, starting with a letter or underscore.",
                    nameof(suppliedParameters));
            }

            if (!parameterLookup.TryAdd(parameter.Key, parameter.Value))
            {
                throw new ArgumentException(
                    $"SQL parameter '{parameter.Key}' was provided more than once.",
                    nameof(suppliedParameters));
            }
        }

        var statements = new List<PreparedSqlStatement>();
        var currentSql = new StringBuilder();
        var currentParams = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        var allReferencedParams = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        char quote = '\0';
        bool inBracketIdentifier = false;
        bool lineComment = false;
        bool blockComment = false;

        void FlushStatement()
        {
            string trimmed = currentSql.ToString().Trim();
            currentSql.Clear();
            if (trimmed.Length == 0)
            {
                currentParams.Clear();
                return;
            }

            string firstKeyword = GetFirstKeyword(trimmed);
            statements.Add(new PreparedSqlStatement(
                trimmed,
                new Dictionary<string, object?>(currentParams, StringComparer.OrdinalIgnoreCase),
                SchemaChangeKeywords.Contains(firstKeyword)));
            currentParams.Clear();
        }

        for (int index = 0; index < source.Length; index++)
        {
            char current = source[index];
            char next = index + 1 < source.Length ? source[index + 1] : '\0';

            if (lineComment)
            {
                currentSql.Append(current);
                if (current is '\r' or '\n') lineComment = false;
                continue;
            }

            if (blockComment)
            {
                currentSql.Append(current);
                if (current == '*' && next == '/')
                {
                    currentSql.Append(next);
                    index++;
                    blockComment = false;
                }
                continue;
            }

            if (inBracketIdentifier)
            {
                currentSql.Append(current);
                if (current == ']')
                {
                    if (next == ']')
                    {
                        currentSql.Append(next);
                        index++;
                    }
                    else
                    {
                        inBracketIdentifier = false;
                    }
                }
                continue;
            }

            if (quote != '\0')
            {
                currentSql.Append(current);
                if (current == '\\' && next != '\0')
                {
                    currentSql.Append(next);
                    index++;
                }
                else if (current == quote)
                {
                    if (next == quote)
                    {
                        currentSql.Append(next);
                        index++;
                    }
                    else
                    {
                        quote = '\0';
                    }
                }
                continue;
            }

            if ((current == '-' && next == '-') || current == '#')
            {
                lineComment = true;
                currentSql.Append(current);
                continue;
            }

            if (current == '/' && next == '*')
            {
                blockComment = true;
                currentSql.Append(current).Append(next);
                index++;
                continue;
            }

            if (current is '\'' or '"' or '`')
            {
                quote = current;
                currentSql.Append(current);
                continue;
            }

            if (current == '[')
            {
                inBracketIdentifier = true;
                currentSql.Append(current);
                continue;
            }

            if (current == ';')
            {
                FlushStatement();
                continue;
            }

            if (current == ':' && next == ':')
            {
                currentSql.Append("::");
                index++;
                continue;
            }

            if (current == ':' && next != '=' && IsIdentifierStart(next))
            {
                int end = index + 2;
                while (end < source.Length && IsIdentifierPart(source[end])) end++;
                string name = source[(index + 1)..end];
                if (!parameterLookup.TryGetValue(name, out object? paramValue))
                {
                    throw new ArgumentException($"SQL parameter ':{name}' has no value.", nameof(suppliedParameters));
                }

                currentParams[name] = paramValue;
                allReferencedParams.Add(name);
                currentSql.Append('@').Append(name);
                index = end - 1;
                continue;
            }

            currentSql.Append(current);
        }

        if (quote != '\0' || blockComment || inBracketIdentifier)
        {
            throw new ArgumentException(
                "The SQL script contains an unterminated quoted value, identifier, or comment.",
                nameof(source));
        }

        FlushStatement();

        if (statements.Count == 0)
        {
            throw new ArgumentException("Enter at least one SQL statement.", nameof(source));
        }

        string[] unusedParameters = parameterLookup.Keys
            .Except(allReferencedParams, StringComparer.OrdinalIgnoreCase)
            .ToArray();
        if (unusedParameters.Length > 0)
        {
            throw new ArgumentException(
                $"SQL parameter(s) not used in the script: {string.Join(", ", unusedParameters)}.",
                nameof(suppliedParameters));
        }

        return statements;
    }

    private void ValidateDatabase(string databaseName)
    {
        if (config.AllowedDatabases.Count > 0 &&
            !config.AllowedDatabases.Contains(databaseName, StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                $"Database '{databaseName}' is not in the configured AllowedDatabases list.");
        }
    }

    private static string GetFirstKeyword(string sql)
    {
        int index = 0;
        while (index < sql.Length)
        {
            while (index < sql.Length && char.IsWhiteSpace(sql[index])) index++;
            if (index + 1 < sql.Length && sql[index] == '-' && sql[index + 1] == '-')
            {
                index += 2;
                while (index < sql.Length && sql[index] is not '\r' and not '\n') index++;
                continue;
            }

            if (index < sql.Length && sql[index] == '#')
            {
                while (index < sql.Length && sql[index] is not '\r' and not '\n') index++;
                continue;
            }

            if (index + 1 < sql.Length && sql[index] == '/' && sql[index + 1] == '*')
            {
                int end = sql.IndexOf("*/", index + 2, StringComparison.Ordinal);
                if (end < 0) return string.Empty;
                index = end + 2;
                continue;
            }

            break;
        }

        int start = index;
        while (index < sql.Length && char.IsLetter(sql[index])) index++;
        return sql[start..index];
    }

    private static bool IsParameterName(string name) =>
        name.Length > 0 && IsIdentifierStart(name[0]) && name.All(IsIdentifierPart);

    private static bool IsIdentifierStart(char value) => char.IsLetter(value) || value == '_';

    private static bool IsIdentifierPart(char value) => char.IsLetterOrDigit(value) || value == '_';

    internal sealed record PreparedSqlStatement(
        string Sql,
        Dictionary<string, object?> Parameters,
        bool IsSchemaChange);
}

public sealed class SqlScriptResult
{
    public bool Success { get; init; }
    public int TotalAffectedRows { get; init; }
    public bool HasSchemaChanges { get; init; }
    public List<SqlStatementResult> Statements { get; init; } = [];
    public List<Dictionary<string, object?>>? Rows { get; init; }
    public int? AffectedRows { get; init; }
    public bool? IsTruncated { get; init; }
    public GeneratedSqlCommand? GeneratedSql { get; init; }
    public string? Error { get; init; }
}

public sealed class SqlStatementResult
{
    public int Index { get; init; }
    public string Sql { get; init; } = string.Empty;
    public bool Success { get; init; }
    public int AffectedRows { get; init; }
    public List<Dictionary<string, object?>>? Rows { get; init; }
    public bool IsTruncated { get; init; }
    public bool IsSchemaChange { get; init; }
    public string? Error { get; init; }
}

public sealed class SqlFileExecutionResult
{
    public bool Success { get; init; }
    public int ExecutedStatements { get; init; }
    public int FailedStatements { get; init; }
    public int TotalAffectedRows { get; init; }
    public bool HasSchemaChanges { get; init; }
    public long DurationMs { get; init; }
    public string? Error { get; init; }
    public List<string> SampleStatements { get; init; } = [];
}

public sealed record SqlFileProgress(
    int ExecutedStatements,
    int FailedStatements,
    int TotalAffectedRows,
    long BytesRead,
    long TotalBytes,
    long ElapsedMs);
