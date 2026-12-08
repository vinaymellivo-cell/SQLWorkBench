using System.Data.Common;
using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace ConsoleApp1;

internal sealed partial class DataGeneratorService(EngineConfig config, SchemaReader? schemaReader = null)
{
    private const int MaxRowsPerRequest = 10_000;
    private const int MaxParentSampleRows = 500;
    private const int CommandTimeoutSeconds = 120;

    private readonly SchemaReader _schemaReader = schemaReader ?? new SchemaReader();

    [GeneratedRegex(@"^(?:enum|set)\((.+)\)$", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex EnumSetRegex();

    public async Task<GenerateDataResult> GenerateAsync(
        GenerateDataRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var sw = Stopwatch.StartNew();

        try
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);

            if (request.RowCount is < 1 or > MaxRowsPerRequest)
            {
                throw new ArgumentOutOfRangeException(nameof(request.RowCount), $"RowCount must be between 1 and {MaxRowsPerRequest}.");
            }

            if (request.NullPercent is < 0 or > 100)
            {
                throw new ArgumentOutOfRangeException(nameof(request.NullPercent), "NullPercent must be between 0 and 100.");
            }

            if (!request.DryRun && !config.AllowWriteOperations)
            {
                throw new InvalidOperationException("Data generation is disabled by configuration (AllowWriteOperations = false).");
            }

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
                throw new InvalidOperationException($"'{table.TableName}' is a {table.TableType}; data can only be generated for base tables.");
            }

            List<string> skippedComputed = table.Columns
                .Where(c => c.IsComputed)
                .Select(c => c.ColumnName)
                .ToList();
            List<string> skippedIdentity = table.Columns
                .Where(c => !c.IsComputed && c.IsIdentity)
                .Select(c => c.ColumnName)
                .ToList();

            List<ColumnSchema> insertableColumns = table.Columns
                .Where(c => !c.IsComputed && !c.IsIdentity)
                .ToList();

            var warnings = new List<string>();
            if (skippedComputed.Count > 0)
            {
                warnings.Add($"Skipped generated/computed column(s): {string.Join(", ", skippedComputed)}.");
            }
            if (skippedIdentity.Count > 0)
            {
                warnings.Add($"Skipped identity/auto-increment column(s): {string.Join(", ", skippedIdentity)}.");
            }

            HashSet<string> primaryKeyCols = GetPrimaryKeyColumns(table);
            HashSet<string> uniqueCols = GetUniqueColumns(table, primaryKeyCols);

            using DbConnection connection = adapter.CreateConnection(connectionString, request.DatabaseName);
            await connection.OpenAsync(cancellationToken);

            Dictionary<string, FkPool> fkPools = await LoadForeignKeyPoolsAsync(
                connection, adapter, table, insertableColumns, warnings, cancellationToken);

            Dictionary<string, long> numericUniqueOffsets = await LoadNumericUniqueOffsetsAsync(
                connection, adapter, table, insertableColumns, uniqueCols, cancellationToken);

            var rng = request.Seed.HasValue ? new Random(request.Seed.Value) : new Random();
            int sampleCount = Math.Min(5, request.RowCount);
            var sampleSql = new List<string>(sampleCount);
            string quotedTable = adapter.QuoteTableName(table.TableName);

            if (request.DryRun)
            {
                for (int i = 0; i < sampleCount; i++)
                {
                    Dictionary<string, object?> row = BuildRow(
                        adapter.Provider, insertableColumns, primaryKeyCols, uniqueCols,
                        fkPools, numericUniqueOffsets, request.NullPercent, i, rng);
                    sampleSql.Add(FormatSampleInsert(adapter, quotedTable, insertableColumns, row));
                }

                return new GenerateDataResult
                {
                    Success = true,
                    DryRun = true,
                    RowsInserted = 0,
                    SkippedComputedColumns = skippedComputed,
                    SkippedIdentityColumns = skippedIdentity,
                    Warnings = warnings,
                    SampleSql = string.Join(Environment.NewLine, sampleSql),
                    DurationMs = sw.ElapsedMilliseconds
                };
            }

            int inserted = 0;
            using DbTransaction transaction = connection.BeginTransaction();
            try
            {
                using DbCommand command = CreateParameterizedInsertCommand(connection, transaction, adapter, quotedTable, insertableColumns);
                using CancellationTokenRegistration cancelReg = cancellationToken.Register(() =>
                {
                    try { command.Cancel(); } catch { }
                });

                for (int i = 0; i < request.RowCount; i++)
                {
                    cancellationToken.ThrowIfCancellationRequested();
                    Dictionary<string, object?> row = BuildRow(
                        adapter.Provider, insertableColumns, primaryKeyCols, uniqueCols,
                        fkPools, numericUniqueOffsets, request.NullPercent, i, rng);

                    if (i < sampleCount)
                    {
                        sampleSql.Add(FormatSampleInsert(adapter, quotedTable, insertableColumns, row));
                    }

                    for (int c = 0; c < insertableColumns.Count; c++)
                    {
                        ColumnSchema col = insertableColumns[c];
                        object? raw = row[col.ColumnName];
                        command.Parameters[c].Value = raw == null
                            ? DBNull.Value
                            : adapter.ConvertValueForColumn(raw, col) ?? DBNull.Value;
                    }

                    await command.ExecuteNonQueryAsync(cancellationToken);
                    inserted++;
                }

                transaction.Commit();
            }
            catch
            {
                try { transaction.Rollback(); } catch { }
                throw;
            }

            return new GenerateDataResult
            {
                Success = true,
                DryRun = false,
                RowsInserted = inserted,
                SkippedComputedColumns = skippedComputed,
                SkippedIdentityColumns = skippedIdentity,
                Warnings = warnings,
                SampleSql = string.Join(Environment.NewLine, sampleSql),
                DurationMs = sw.ElapsedMilliseconds
            };
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException or NotSupportedException or OperationCanceledException)
        {
            return new GenerateDataResult
            {
                Success = false,
                DryRun = request.DryRun,
                DurationMs = sw.ElapsedMilliseconds,
                Error = ex.Message
            };
        }
    }

    internal static Dictionary<string, object?> BuildRow(
        DatabaseProvider provider,
        IReadOnlyList<ColumnSchema> insertableColumns,
        HashSet<string> primaryKeyCols,
        HashSet<string> uniqueCols,
        Dictionary<string, FkPool> fkPools,
        Dictionary<string, long> numericUniqueOffsets,
        int nullPercent,
        int rowIndex,
        Random rng)
    {
        var values = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);

        // First assign any foreign key tuples so composite FKs stay consistent.
        var assignedFkCols = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (FkPool pool in fkPools.Values.Distinct())
        {
            bool allNullable = pool.LocalColumns.All(c => c.IsNullable && !primaryKeyCols.Contains(c.ColumnName));
            if (pool.Rows.Count == 0 || (allNullable && nullPercent > 0 && rng.Next(100) < nullPercent))
            {
                foreach (ColumnSchema col in pool.LocalColumns)
                {
                    values[col.ColumnName] = null;
                    assignedFkCols.Add(col.ColumnName);
                }
                continue;
            }

            object?[] picked = pool.Rows[rng.Next(pool.Rows.Count)];
            for (int i = 0; i < pool.LocalColumns.Count; i++)
            {
                values[pool.LocalColumns[i].ColumnName] = picked[i];
                assignedFkCols.Add(pool.LocalColumns[i].ColumnName);
            }
        }

        foreach (ColumnSchema col in insertableColumns)
        {
            if (assignedFkCols.Contains(col.ColumnName))
            {
                continue;
            }

            bool isPk = primaryKeyCols.Contains(col.ColumnName);
            bool isUnique = isPk || uniqueCols.Contains(col.ColumnName);
            if (!isPk && !isUnique && col.IsNullable && nullPercent > 0 && rng.Next(100) < nullPercent)
            {
                values[col.ColumnName] = null;
                continue;
            }

            long uniqueSeq = numericUniqueOffsets.TryGetValue(col.ColumnName, out long offset)
                ? offset + rowIndex
                : rowIndex + 1L;

            values[col.ColumnName] = GenerateTypedValue(provider, col, isUnique, uniqueSeq, rng);
        }

        return values;
    }

    internal static object GenerateTypedValue(
        DatabaseProvider provider,
        ColumnSchema col,
        bool mustBeUnique,
        long uniqueSeq,
        Random rng)
    {
        string rawType = (col.ColumnType ?? col.DataType ?? "varchar").Trim();
        string baseType = ExtractBaseType(rawType);

        // MySQL ENUM / SET
        Match enumMatch = EnumSetRegex().Match(rawType);
        if (enumMatch.Success)
        {
            List<string> allowed = ParseEnumValues(enumMatch.Groups[1].Value);
            if (allowed.Count > 0)
            {
                return allowed[(int)(mustBeUnique ? (uniqueSeq - 1) % allowed.Count : rng.Next(allowed.Count))];
            }
        }

        switch (baseType)
        {
            case "bit" when provider != DatabaseProvider.PostgreSql:
            case "bool":
            case "boolean":
                return mustBeUnique ? (uniqueSeq % 2 == 1) : rng.Next(2) == 1;

            case "tinyint":
            {
                bool unsigned = rawType.Contains("unsigned", StringComparison.OrdinalIgnoreCase) || provider == DatabaseProvider.SqlServer;
                if (unsigned)
                {
                    return (byte)(mustBeUnique ? ((uniqueSeq - 1) % 255) + 1 : rng.Next(0, 256));
                }
                return (sbyte)(mustBeUnique ? ((uniqueSeq - 1) % 127) + 1 : rng.Next(-128, 128));
            }

            case "smallint":
            case "smallserial":
            {
                bool unsigned = rawType.Contains("unsigned", StringComparison.OrdinalIgnoreCase);
                if (unsigned)
                {
                    return (ushort)(mustBeUnique ? ((uniqueSeq - 1) % 65000) + 1 : rng.Next(0, 65000));
                }
                return (short)(mustBeUnique ? ((uniqueSeq - 1) % 32000) + 1 : rng.Next(0, 32000));
            }

            case "mediumint":
                return mustBeUnique ? (int)(((uniqueSeq - 1) % 8_000_000) + 1) : rng.Next(1, 100_000);

            case "int":
            case "integer":
            case "serial":
                return mustBeUnique ? (int)Math.Min(int.MaxValue, uniqueSeq) : rng.Next(1, 100_000);

            case "bigint":
            case "bigserial":
                return mustBeUnique ? uniqueSeq : (long)rng.Next(1, 1_000_000);

            case "decimal":
            case "numeric":
            case "number":
            case "money":
            case "smallmoney":
            {
                int precision = col.Precision > 0 ? col.Precision : 10;
                int scale = col.Scale >= 0 ? Math.Min(col.Scale, Math.Max(0, precision - 1)) : 2;
                int intDigits = Math.Max(1, Math.Min(9, precision - scale));
                long maxInt = (long)Math.Pow(10, intDigits) - 1;
                long whole = mustBeUnique ? (uniqueSeq % Math.Max(1, maxInt)) : rng.NextInt64(0, Math.Max(1, Math.Min(maxInt, 10_000)));
                if (scale == 0)
                {
                    return (decimal)whole;
                }
                long fracDivisor = (long)Math.Pow(10, Math.Min(scale, 6));
                long frac = rng.NextInt64(0, fracDivisor);
                return Math.Round(whole + (decimal)frac / fracDivisor, scale);
            }

            case "float":
            case "real":
            case "double":
            case "double precision":
                return mustBeUnique ? Math.Round(uniqueSeq * 1.25, 2) : Math.Round(rng.NextDouble() * 1000.0, 2);

            case "uuid":
            case "uniqueidentifier":
                return Guid.NewGuid();

            case "date":
                return new DateTime(2020, 1, 1).AddDays(mustBeUnique ? (int)(uniqueSeq % 2000) : rng.Next(0, 2000));

            case "time":
            case "timetz":
                return TimeSpan.FromSeconds(mustBeUnique ? (uniqueSeq % 86400) : rng.Next(0, 86400));

            case "year":
                return 1970 + (int)((mustBeUnique ? uniqueSeq : rng.Next(0, 56)) % 56);

            case "timestamp":
            case "timestamptz":
                // Stay safely within MySQL TIMESTAMP range (1970-01-02 .. 2037-12-31)
                return new DateTime(2000, 1, 1, 0, 0, 0, DateTimeKind.Utc)
                    .AddMinutes(mustBeUnique ? uniqueSeq : rng.Next(0, 10_000_000));

            case "datetime":
            case "datetime2":
            case "smalldatetime":
            case "datetimeoffset":
                return new DateTime(2020, 1, 1, 0, 0, 0, DateTimeKind.Utc)
                    .AddMinutes(mustBeUnique ? uniqueSeq : rng.Next(0, 2_000_000));

            case "json":
            case "jsonb":
                return $"{{\"seq\":{uniqueSeq},\"sample\":\"{col.ColumnName}_{rng.Next(100, 999)}\"}}";

            case "binary":
            case "varbinary":
            case "bytea":
            case "blob":
            case "tinyblob":
            case "mediumblob":
            case "longblob":
            {
                int len = col.Length > 0 ? (int)Math.Min(col.Length, 16) : 8;
                byte[] bytes = new byte[len];
                rng.NextBytes(bytes);
                if (mustBeUnique && len >= 4)
                {
                    BitConverter.GetBytes((int)uniqueSeq).CopyTo(bytes, 0);
                }
                return bytes;
            }

            default:
                return GenerateStringValue(col, mustBeUnique, uniqueSeq, rng);
        }
    }

    private static string GenerateStringValue(ColumnSchema col, bool mustBeUnique, long uniqueSeq, Random rng)
    {
        int maxLen = col.Length > 0 ? (int)Math.Min(col.Length, 1024) : 64;
        if (mustBeUnique)
        {
            string seqStr = uniqueSeq.ToString(CultureInfo.InvariantCulture);
            if (maxLen <= seqStr.Length)
            {
                return seqStr[^maxLen..];
            }

            string prefix = (col.ColumnName.Length > 0 ? col.ColumnName[..Math.Min(4, col.ColumnName.Length)] : "val") + "_";
            int available = maxLen - seqStr.Length;
            string trimmedPrefix = prefix.Length > available ? prefix[..available] : prefix;
            return trimmedPrefix + seqStr;
        }

        string[] words = ["alpha", "bravo", "delta", "echo", "nova", "pulse", "terra", "zenith"];
        string baseWord = $"{words[rng.Next(words.Length)]}_{rng.Next(10, 99)}";
        return baseWord.Length > maxLen ? baseWord[..maxLen] : baseWord;
    }

    private static string ExtractBaseType(string rawType)
    {
        int paren = rawType.IndexOf('(');
        string withoutParams = paren >= 0 ? rawType[..paren] : rawType;
        string trimmed = withoutParams.Trim().ToLowerInvariant();
        if (trimmed.EndsWith(" unsigned", StringComparison.Ordinal))
        {
            trimmed = trimmed[..^" unsigned".Length].Trim();
        }
        return trimmed;
    }

    private static List<string> ParseEnumValues(string inner)
    {
        var list = new List<string>();
        bool inQuote = false;
        var current = new StringBuilder();
        for (int i = 0; i < inner.Length; i++)
        {
            char ch = inner[i];
            if (ch == '\'')
            {
                if (inQuote && i + 1 < inner.Length && inner[i + 1] == '\'')
                {
                    current.Append('\'');
                    i++;
                }
                else
                {
                    inQuote = !inQuote;
                }
            }
            else if (ch == ',' && !inQuote)
            {
                if (current.Length > 0) list.Add(current.ToString());
                current.Clear();
            }
            else if (inQuote)
            {
                current.Append(ch);
            }
        }
        if (current.Length > 0) list.Add(current.ToString());
        return list;
    }

    private static HashSet<string> GetPrimaryKeyColumns(TableSchema table)
    {
        var set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (ConstraintSchema c in table.Constraints)
        {
            if (c.Type.Contains("PRIMARY", StringComparison.OrdinalIgnoreCase))
            {
                foreach (string col in c.Columns) set.Add(col);
            }
        }
        return set;
    }

    private static HashSet<string> GetUniqueColumns(TableSchema table, HashSet<string> pkCols)
    {
        var set = new HashSet<string>(pkCols, StringComparer.OrdinalIgnoreCase);
        foreach (ConstraintSchema c in table.Constraints)
        {
            if (c.Type.Contains("UNIQUE", StringComparison.OrdinalIgnoreCase) && c.Columns.Count == 1)
            {
                set.Add(c.Columns[0]);
            }
        }
        foreach (IndexSchema idx in table.Indexes)
        {
            if (idx.IsUnique && idx.Columns.Count == 1)
            {
                set.Add(idx.Columns[0]);
            }
        }
        return set;
    }

    private static async Task<Dictionary<string, FkPool>> LoadForeignKeyPoolsAsync(
        DbConnection connection,
        IDatabaseAdapter adapter,
        TableSchema table,
        List<ColumnSchema> insertableColumns,
        List<string> warnings,
        CancellationToken cancellationToken)
    {
        var pools = new Dictionary<string, FkPool>(StringComparer.OrdinalIgnoreCase);
        Dictionary<string, ColumnSchema> colMap = insertableColumns.ToDictionary(c => c.ColumnName, StringComparer.OrdinalIgnoreCase);

        foreach (ConstraintSchema fk in table.Constraints)
        {
            if (!fk.Type.Contains("FOREIGN", StringComparison.OrdinalIgnoreCase) ||
                string.IsNullOrWhiteSpace(fk.ReferencedTable) ||
                fk.Columns.Count == 0 ||
                fk.Columns.Count != fk.ReferencedColumns.Count)
            {
                continue;
            }

            List<ColumnSchema> localCols = [];
            foreach (string colName in fk.Columns)
            {
                if (colMap.TryGetValue(colName, out ColumnSchema? col))
                {
                    localCols.Add(col);
                }
            }
            if (localCols.Count != fk.Columns.Count)
            {
                continue;
            }

            string refColsSql = string.Join(", ", fk.ReferencedColumns.Select(adapter.QuoteName));
            string refTableSql = adapter.QuoteTableName(fk.ReferencedTable);
            string sql = adapter.Provider == DatabaseProvider.SqlServer
                ? $"SELECT DISTINCT TOP ({MaxParentSampleRows}) {refColsSql} FROM {refTableSql}"
                : $"SELECT DISTINCT {refColsSql} FROM {refTableSql} LIMIT {MaxParentSampleRows}";

            var sampledRows = new List<object?[]>();
            using (DbCommand cmd = connection.CreateCommand())
            {
                cmd.CommandText = sql;
                cmd.CommandTimeout = 30;
                using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
                while (await reader.ReadAsync(cancellationToken))
                {
                    object?[] tuple = new object?[reader.FieldCount];
                    for (int i = 0; i < reader.FieldCount; i++)
                    {
                        tuple[i] = await reader.IsDBNullAsync(i, cancellationToken) ? null : reader.GetValue(i);
                    }
                    sampledRows.Add(tuple);
                }
            }

            if (sampledRows.Count == 0)
            {
                bool hasNonNullable = localCols.Any(c => !c.IsNullable);
                if (hasNonNullable)
                {
                    throw new InvalidOperationException(
                        $"Cannot generate rows for '{table.TableName}': foreign key '{fk.Name}' references '{fk.ReferencedTable}', which has 0 rows.");
                }
                warnings.Add($"Parent table '{fk.ReferencedTable}' has 0 rows; nullable FK '{fk.Name}' will be set to NULL.");
            }

            var pool = new FkPool(localCols, sampledRows);
            foreach (ColumnSchema lc in localCols)
            {
                pools[lc.ColumnName] = pool;
            }
        }

        return pools;
    }

    private static async Task<Dictionary<string, long>> LoadNumericUniqueOffsetsAsync(
        DbConnection connection,
        IDatabaseAdapter adapter,
        TableSchema table,
        List<ColumnSchema> insertableColumns,
        HashSet<string> uniqueCols,
        CancellationToken cancellationToken)
    {
        var offsets = new Dictionary<string, long>(StringComparer.OrdinalIgnoreCase);
        string quotedTable = adapter.QuoteTableName(table.TableName);

        foreach (ColumnSchema col in insertableColumns)
        {
            if (!uniqueCols.Contains(col.ColumnName))
            {
                continue;
            }

            string baseType = ExtractBaseType(col.ColumnType ?? col.DataType ?? "");
            if (baseType is not ("tinyint" or "smallint" or "mediumint" or "int" or "integer" or "bigint" or "decimal" or "numeric"))
            {
                continue;
            }

            try
            {
                using DbCommand cmd = connection.CreateCommand();
                cmd.CommandText = $"SELECT MAX({adapter.QuoteName(col.ColumnName)}) FROM {quotedTable}";
                cmd.CommandTimeout = 15;
                object? maxVal = await cmd.ExecuteScalarAsync(cancellationToken);
                long startAt = maxVal == null || maxVal == DBNull.Value
                    ? 1
                    : Convert.ToInt64(maxVal, CultureInfo.InvariantCulture) + 1;
                offsets[col.ColumnName] = Math.Max(1, startAt);
            }
            catch
            {
                offsets[col.ColumnName] = 1;
            }
        }

        return offsets;
    }

    private static DbCommand CreateParameterizedInsertCommand(
        DbConnection connection,
        DbTransaction transaction,
        IDatabaseAdapter adapter,
        string quotedTable,
        List<ColumnSchema> insertableColumns)
    {
        DbCommand cmd = connection.CreateCommand();
        cmd.Transaction = transaction;
        cmd.CommandTimeout = CommandTimeoutSeconds;

        if (insertableColumns.Count == 0)
        {
            cmd.CommandText = $"INSERT INTO {quotedTable} {adapter.BuildEmptyInsertClause()}";
            return cmd;
        }

        string colsSql = string.Join(", ", insertableColumns.Select(c => adapter.QuoteName(c.ColumnName)));
        var paramPlaceholders = new List<string>(insertableColumns.Count);
        for (int i = 0; i < insertableColumns.Count; i++)
        {
            string paramName = $"@p{i}";
            paramPlaceholders.Add(paramName);
            DbParameter p = cmd.CreateParameter();
            p.ParameterName = paramName;
            cmd.Parameters.Add(p);
        }

        cmd.CommandText = $"INSERT INTO {quotedTable} ({colsSql}) VALUES ({string.Join(", ", paramPlaceholders)})";
        return cmd;
    }

    private static string FormatSampleInsert(
        IDatabaseAdapter adapter,
        string quotedTable,
        List<ColumnSchema> insertableColumns,
        Dictionary<string, object?> row)
    {
        if (insertableColumns.Count == 0)
        {
            return $"INSERT INTO {quotedTable} {adapter.BuildEmptyInsertClause()};";
        }

        string cols = string.Join(", ", insertableColumns.Select(c => adapter.QuoteName(c.ColumnName)));
        string vals = string.Join(", ", insertableColumns.Select(c => FormatSqlLiteral(row[c.ColumnName])));
        return $"INSERT INTO {quotedTable} ({cols}) VALUES ({vals});";
    }

    private static string FormatSqlLiteral(object? value) => value switch
    {
        null or DBNull => "NULL",
        bool b => b ? "1" : "0",
        byte or sbyte or short or ushort or int or uint or long or ulong or float or double or decimal =>
            Convert.ToString(value, CultureInfo.InvariantCulture) ?? "0",
        DateTime dt => $"'{dt.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture)}'",
        TimeSpan ts => $"'{ts:hh\\:mm\\:ss}'",
        byte[] bytes => $"0x{Convert.ToHexString(bytes)}",
        _ => $"'{Convert.ToString(value, CultureInfo.InvariantCulture)?.Replace("'", "''", StringComparison.Ordinal)}'"
    };

    private void ValidateDatabase(string databaseName)
    {
        if (config.AllowedDatabases.Count > 0 &&
            !config.AllowedDatabases.Contains(databaseName, StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException($"Database '{databaseName}' is not in AllowedDatabases.");
        }
    }

    internal sealed record FkPool(List<ColumnSchema> LocalColumns, List<object?[]> Rows);
}
