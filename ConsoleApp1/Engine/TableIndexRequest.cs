namespace ConsoleApp1;

public enum TableIndexOperation
{
    Add,
    Drop,
    Rename,
    Rebuild,
    Reorganize,
    Analyze
}

public sealed class TableIndexRequest
{
    public string? Connection { get; set; }
    public string DatabaseName { get; set; } = string.Empty;
    public string TableName { get; set; } = string.Empty;
    public TableIndexOperation Operation { get; set; }
    public string? IndexName { get; set; }
    public string? NewIndexName { get; set; }
    public List<string>? Columns { get; set; }
    public bool IsUnique { get; set; }
    public string? IndexType { get; set; }
    public string? WhereClause { get; set; }
}

public sealed class TableIndexResult
{
    public bool Success { get; set; }
    public bool Applied { get; set; }
    public string? Sql { get; set; }
    public int AppliedStatements { get; set; }
    public string? Description { get; set; }
    public string? Error { get; set; }
    public TableSchema? Schema { get; set; }
}

internal static class TableIndexSqlBuilder
{
    public static (IReadOnlyList<string> Statements, string Description) Build(
        IDatabaseAdapter adapter,
        string databaseName,
        TableSchema table,
        TableIndexRequest request)
    {
        string quotedTable = adapter.QuoteTableName(table.TableName);
        return request.Operation switch
        {
            TableIndexOperation.Add => BuildAdd(adapter, quotedTable, request),
            TableIndexOperation.Drop => BuildDrop(adapter, databaseName, table, quotedTable, request),
            TableIndexOperation.Rename => BuildRename(adapter, databaseName, table, quotedTable, request),
            TableIndexOperation.Rebuild => BuildRebuild(adapter, databaseName, table, quotedTable, request),
            TableIndexOperation.Reorganize => BuildReorganize(adapter, databaseName, table, quotedTable, request),
            TableIndexOperation.Analyze => BuildAnalyze(adapter, quotedTable, request),
            _ => throw new ArgumentOutOfRangeException(nameof(request.Operation), "Unsupported index operation.")
        };
    }

    private static (IReadOnlyList<string>, string) BuildAdd(
        IDatabaseAdapter adapter,
        string quotedTable,
        TableIndexRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.IndexName))
        {
            throw new ArgumentException("Index name is required.", nameof(request.IndexName));
        }

        List<string> columns = (request.Columns ?? [])
            .Where(col => !string.IsNullOrWhiteSpace(col))
            .Select(col => col.Trim())
            .ToList();
        if (columns.Count == 0)
        {
            throw new ArgumentException("Select at least one column for the index.", nameof(request.Columns));
        }

        string indexName = request.IndexName.Trim();
        string quotedIndex = adapter.QuoteName(indexName);
        string uniqueSql = request.IsUnique ? "UNIQUE " : string.Empty;
        string quotedCols = string.Join(", ", columns.Select(adapter.QuoteName));
        string? indexType = NormalizeOptional(request.IndexType);
        string? where = NormalizeOptional(request.WhereClause);

        string sql = adapter.Provider switch
        {
            DatabaseProvider.MySql => indexType != null
                ? $"CREATE {uniqueSql}INDEX {quotedIndex} ON {quotedTable} ({quotedCols}) USING {ValidateIndexType(indexType)};"
                : $"CREATE {uniqueSql}INDEX {quotedIndex} ON {quotedTable} ({quotedCols});",
            DatabaseProvider.PostgreSql => BuildPostgresCreateIndex(uniqueSql, quotedIndex, quotedTable, quotedCols, indexType, where),
            DatabaseProvider.SqlServer => BuildSqlServerCreateIndex(uniqueSql, quotedIndex, quotedTable, quotedCols, indexType, where),
            _ => throw new NotSupportedException($"Provider {adapter.Provider} does not support index creation.")
        };

        return ([sql], $"Create {(request.IsUnique ? "unique " : "")}index '{indexName}' on ({string.Join(", ", columns)})");
    }

    private static string BuildPostgresCreateIndex(
        string uniqueSql,
        string quotedIndex,
        string quotedTable,
        string quotedCols,
        string? indexType,
        string? where)
    {
        string usingClause = indexType != null ? $" USING {ValidateIndexType(indexType)}" : string.Empty;
        string whereClause = where != null ? $" WHERE {where}" : string.Empty;
        return $"CREATE {uniqueSql}INDEX {quotedIndex} ON {quotedTable}{usingClause} ({quotedCols}){whereClause};";
    }

    private static string BuildSqlServerCreateIndex(
        string uniqueSql,
        string quotedIndex,
        string quotedTable,
        string quotedCols,
        string? indexType,
        string? where)
    {
        string kind = string.Empty;
        if (indexType != null)
        {
            string normalized = indexType.ToUpperInvariant();
            if (normalized is not ("CLUSTERED" or "NONCLUSTERED"))
            {
                throw new ArgumentException("SQL Server index type must be CLUSTERED or NONCLUSTERED.");
            }
            kind = normalized + " ";
        }

        string whereClause = where != null ? $" WHERE {where}" : string.Empty;
        return $"CREATE {uniqueSql}{kind}INDEX {quotedIndex} ON {quotedTable} ({quotedCols}){whereClause};";
    }

    private static (IReadOnlyList<string>, string) BuildDrop(
        IDatabaseAdapter adapter,
        string databaseName,
        TableSchema table,
        string quotedTable,
        TableIndexRequest request)
    {
        string indexName = RequireIndexName(request.IndexName);
        if (adapter.Provider == DatabaseProvider.MySql && string.Equals(indexName, "PRIMARY", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("PRIMARY key index cannot be dropped via Drop Index; alter the primary key constraint instead.");
        }

        string sql = adapter.Provider switch
        {
            DatabaseProvider.MySql => $"DROP INDEX {adapter.QuoteName(indexName)} ON {quotedTable};",
            DatabaseProvider.PostgreSql => $"DROP INDEX {QualifyPostgresIndex(adapter, databaseName, table.TableName, indexName)};",
            DatabaseProvider.SqlServer => $"DROP INDEX {adapter.QuoteName(indexName)} ON {quotedTable};",
            _ => throw new NotSupportedException($"Provider {adapter.Provider} does not support dropping indexes.")
        };

        return ([sql], $"Drop index '{indexName}'");
    }

    private static (IReadOnlyList<string>, string) BuildRename(
        IDatabaseAdapter adapter,
        string databaseName,
        TableSchema table,
        string quotedTable,
        TableIndexRequest request)
    {
        string indexName = RequireIndexName(request.IndexName);
        if (string.IsNullOrWhiteSpace(request.NewIndexName))
        {
            throw new ArgumentException("New index name is required.", nameof(request.NewIndexName));
        }

        string newName = request.NewIndexName.Trim();
        string sql = adapter.Provider switch
        {
            DatabaseProvider.MySql => $"ALTER TABLE {quotedTable} RENAME INDEX {adapter.QuoteName(indexName)} TO {adapter.QuoteName(newName)};",
            DatabaseProvider.PostgreSql => $"ALTER INDEX {QualifyPostgresIndex(adapter, databaseName, table.TableName, indexName)} RENAME TO {adapter.QuoteName(newName)};",
            DatabaseProvider.SqlServer => $"EXEC sp_rename N'{EscapeSqlLiteral(table.TableName)}.{EscapeSqlLiteral(indexName)}', N'{EscapeSqlLiteral(newName)}', N'INDEX';",
            _ => throw new NotSupportedException($"Provider {adapter.Provider} does not support renaming indexes.")
        };

        return ([sql], $"Rename index '{indexName}' to '{newName}'");
    }

    private static (IReadOnlyList<string>, string) BuildRebuild(
        IDatabaseAdapter adapter,
        string databaseName,
        TableSchema table,
        string quotedTable,
        TableIndexRequest request)
    {
        string? indexName = NormalizeOptional(request.IndexName);
        string sql = adapter.Provider switch
        {
            DatabaseProvider.MySql => $"OPTIMIZE TABLE {quotedTable};",
            DatabaseProvider.PostgreSql => indexName != null
                ? $"REINDEX INDEX {QualifyPostgresIndex(adapter, databaseName, table.TableName, indexName)};"
                : $"REINDEX TABLE {quotedTable};",
            DatabaseProvider.SqlServer => $"ALTER INDEX {(indexName != null ? adapter.QuoteName(indexName) : "ALL")} ON {quotedTable} REBUILD;",
            _ => throw new NotSupportedException($"Provider {adapter.Provider} does not support rebuilding indexes.")
        };

        string target = indexName != null ? $"index '{indexName}'" : $"all indexes on '{table.TableName}'";
        return ([sql], $"Rebuild {target}");
    }

    private static (IReadOnlyList<string>, string) BuildReorganize(
        IDatabaseAdapter adapter,
        string databaseName,
        TableSchema table,
        string quotedTable,
        TableIndexRequest request)
    {
        string? indexName = NormalizeOptional(request.IndexName);
        string sql = adapter.Provider switch
        {
            DatabaseProvider.MySql => $"ALTER TABLE {quotedTable} FORCE;",
            DatabaseProvider.PostgreSql => indexName != null
                ? $"CLUSTER {quotedTable} USING {adapter.QuoteName(indexName)};"
                : throw new ArgumentException("Select an index to rebase/cluster the table on in PostgreSQL."),
            DatabaseProvider.SqlServer => $"ALTER INDEX {(indexName != null ? adapter.QuoteName(indexName) : "ALL")} ON {quotedTable} REORGANIZE;",
            _ => throw new NotSupportedException($"Provider {adapter.Provider} does not support reorganizing indexes.")
        };

        string target = indexName != null ? $"index '{indexName}'" : $"all indexes on '{table.TableName}'";
        return ([sql], $"Reorganize / rebase {target}");
    }

    private static (IReadOnlyList<string>, string) BuildAnalyze(
        IDatabaseAdapter adapter,
        string quotedTable,
        TableIndexRequest request)
    {
        string? indexName = NormalizeOptional(request.IndexName);
        string sql = adapter.Provider switch
        {
            DatabaseProvider.MySql => $"ANALYZE TABLE {quotedTable};",
            DatabaseProvider.PostgreSql => $"ANALYZE {quotedTable};",
            DatabaseProvider.SqlServer => indexName != null
                ? $"UPDATE STATISTICS {quotedTable} {adapter.QuoteName(indexName)};"
                : $"UPDATE STATISTICS {quotedTable};",
            _ => throw new NotSupportedException($"Provider {adapter.Provider} does not support updating index statistics.")
        };

        string target = indexName != null ? $"index '{indexName}'" : $"table '{quotedTable}'";
        return ([sql], $"Update statistics for {target}");
    }

    private static string QualifyPostgresIndex(IDatabaseAdapter adapter, string databaseName, string tableName, string indexName)
    {
        (string schemaName, _) = adapter.SplitQualifiedName(databaseName, tableName);
        return adapter.QualifyObjectName(schemaName, indexName);
    }

    private static string RequireIndexName(string? indexName)
    {
        if (string.IsNullOrWhiteSpace(indexName))
        {
            throw new ArgumentException("Select an index first.", nameof(indexName));
        }

        return indexName.Trim();
    }

    private static string ValidateIndexType(string indexType)
    {
        foreach (char ch in indexType)
        {
            if (!char.IsLetterOrDigit(ch) && ch != '_')
            {
                throw new ArgumentException($"Invalid index type '{indexType}'.");
            }
        }

        return indexType.ToUpperInvariant();
    }

    private static string EscapeSqlLiteral(string value) => value.Replace("'", "''", StringComparison.Ordinal);

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
