namespace ConsoleApp1;

public enum TableConstraintOperation
{
    Add,
    Drop,
    Rename,
    Disable,
    Enable
}

public enum TableConstraintType
{
    PrimaryKey,
    Unique,
    ForeignKey,
    Check,
    Default
}

public sealed class TableConstraintRequest
{
    public string? Connection { get; set; }
    public string DatabaseName { get; set; } = string.Empty;
    public string TableName { get; set; } = string.Empty;
    public TableConstraintOperation Operation { get; set; }
    public TableConstraintType ConstraintType { get; set; }
    public string? ConstraintName { get; set; }
    public string? NewConstraintName { get; set; }
    public List<string>? Columns { get; set; }
    public string? ReferencedTable { get; set; }
    public List<string>? ReferencedColumns { get; set; }
    public string? OnDelete { get; set; }
    public string? OnUpdate { get; set; }
    public string? CheckExpression { get; set; }
    public string? DefaultExpression { get; set; }
}

public sealed class TableConstraintResult
{
    public bool Success { get; set; }
    public bool Applied { get; set; }
    public string? Sql { get; set; }
    public int AppliedStatements { get; set; }
    public string? Description { get; set; }
    public string? Error { get; set; }
    public TableSchema? Schema { get; set; }
}

internal static class TableConstraintSqlBuilder
{
    public static (IReadOnlyList<string> Statements, string Description) Build(
        IDatabaseAdapter adapter,
        string databaseName,
        TableSchema table,
        TableConstraintRequest request)
    {
        string quotedTable = adapter.QuoteTableName(table.TableName);
        return request.Operation switch
        {
            TableConstraintOperation.Add => BuildAdd(adapter, quotedTable, request),
            TableConstraintOperation.Drop => BuildDrop(adapter, quotedTable, request),
            TableConstraintOperation.Rename => BuildRename(adapter, databaseName, table, quotedTable, request),
            TableConstraintOperation.Disable => BuildToggle(adapter, quotedTable, request, enable: false),
            TableConstraintOperation.Enable => BuildToggle(adapter, quotedTable, request, enable: true),
            _ => throw new ArgumentOutOfRangeException(nameof(request.Operation), "Unsupported constraint operation.")
        };
    }

    private static (IReadOnlyList<string>, string) BuildAdd(
        IDatabaseAdapter adapter,
        string quotedTable,
        TableConstraintRequest request)
    {
        List<string> columns = (request.Columns ?? [])
            .Where(col => !string.IsNullOrWhiteSpace(col))
            .Select(col => col.Trim())
            .ToList();

        string? name = NormalizeOptional(request.ConstraintName);
        string constraintPrefix = name != null ? $"CONSTRAINT {adapter.QuoteName(name)} " : string.Empty;

        switch (request.ConstraintType)
        {
            case TableConstraintType.PrimaryKey:
            {
                if (columns.Count == 0) throw new ArgumentException("Select at least one column for the primary key.");
                string cols = string.Join(", ", columns.Select(adapter.QuoteName));
                return ([$"ALTER TABLE {quotedTable} ADD {constraintPrefix}PRIMARY KEY ({cols});"],
                    $"Add PRIMARY KEY{(name != null ? $" '{name}'" : "")} on ({string.Join(", ", columns)})");
            }
            case TableConstraintType.Unique:
            {
                if (columns.Count == 0) throw new ArgumentException("Select at least one column for the unique constraint.");
                string cols = string.Join(", ", columns.Select(adapter.QuoteName));
                return ([$"ALTER TABLE {quotedTable} ADD {constraintPrefix}UNIQUE ({cols});"],
                    $"Add UNIQUE constraint{(name != null ? $" '{name}'" : "")} on ({string.Join(", ", columns)})");
            }
            case TableConstraintType.ForeignKey:
            {
                if (columns.Count == 0) throw new ArgumentException("Select at least one local column for the foreign key.");
                if (string.IsNullOrWhiteSpace(request.ReferencedTable))
                {
                    throw new ArgumentException("Referenced table is required for a foreign key.");
                }

                List<string> refCols = (request.ReferencedColumns ?? [])
                    .Where(col => !string.IsNullOrWhiteSpace(col))
                    .Select(col => col.Trim())
                    .ToList();
                if (refCols.Count == 0)
                {
                    throw new ArgumentException("Select at least one referenced column for the foreign key.");
                }

                string localCols = string.Join(", ", columns.Select(adapter.QuoteName));
                string quotedRefTable = adapter.QuoteTableName(request.ReferencedTable.Trim());
                string quotedRefCols = string.Join(", ", refCols.Select(adapter.QuoteName));
                string onDelete = ValidateReferentialAction(request.OnDelete, "ON DELETE");
                string onUpdate = ValidateReferentialAction(request.OnUpdate, "ON UPDATE");

                return ([$"ALTER TABLE {quotedTable} ADD {constraintPrefix}FOREIGN KEY ({localCols}) REFERENCES {quotedRefTable} ({quotedRefCols}){onDelete}{onUpdate};"],
                    $"Add FOREIGN KEY{(name != null ? $" '{name}'" : "")} ({string.Join(", ", columns)}) -> {request.ReferencedTable.Trim()}");
            }
            case TableConstraintType.Check:
            {
                if (string.IsNullOrWhiteSpace(request.CheckExpression))
                {
                    throw new ArgumentException("Check expression is required (e.g. age >= 0).");
                }

                string expr = request.CheckExpression.Trim();
                return ([$"ALTER TABLE {quotedTable} ADD {constraintPrefix}CHECK ({expr});"],
                    $"Add CHECK constraint{(name != null ? $" '{name}'" : "")} ({expr})");
            }
            case TableConstraintType.Default:
            {
                if (columns.Count != 1)
                {
                    throw new ArgumentException("Select exactly one column for a DEFAULT constraint.");
                }
                if (string.IsNullOrWhiteSpace(request.DefaultExpression))
                {
                    throw new ArgumentException("Default expression is required (e.g. 0 or CURRENT_TIMESTAMP).");
                }

                string col = columns[0];
                string expr = request.DefaultExpression.Trim();
                string sql = adapter.Provider == DatabaseProvider.SqlServer
                    ? $"ALTER TABLE {quotedTable} ADD {constraintPrefix}DEFAULT ({expr}) FOR {adapter.QuoteName(col)};"
                    : $"ALTER TABLE {quotedTable} ALTER COLUMN {adapter.QuoteName(col)} SET DEFAULT {expr};";
                return ([sql], $"Set DEFAULT ({expr}) on column '{col}'");
            }
            default:
                throw new ArgumentOutOfRangeException(nameof(request.ConstraintType), "Unsupported constraint type.");
        }
    }

    private static (IReadOnlyList<string>, string) BuildDrop(
        IDatabaseAdapter adapter,
        string quotedTable,
        TableConstraintRequest request)
    {
        string name = RequireConstraintName(request.ConstraintName);
        string sql;
        if (adapter.Provider == DatabaseProvider.MySql)
        {
            sql = request.ConstraintType switch
            {
                TableConstraintType.PrimaryKey => $"ALTER TABLE {quotedTable} DROP PRIMARY KEY;",
                TableConstraintType.ForeignKey => $"ALTER TABLE {quotedTable} DROP FOREIGN KEY {adapter.QuoteName(name)};",
                TableConstraintType.Check => $"ALTER TABLE {quotedTable} DROP CHECK {adapter.QuoteName(name)};",
                TableConstraintType.Unique => $"ALTER TABLE {quotedTable} DROP INDEX {adapter.QuoteName(name)};",
                _ => throw new NotSupportedException("Dropping DEFAULT constraints by name is not supported in MySQL; use Edit columns instead.")
            };
        }
        else
        {
            sql = $"ALTER TABLE {quotedTable} DROP CONSTRAINT {adapter.QuoteName(name)};";
        }

        return ([sql], $"Drop constraint '{name}'");
    }

    private static (IReadOnlyList<string>, string) BuildRename(
        IDatabaseAdapter adapter,
        string databaseName,
        TableSchema table,
        string quotedTable,
        TableConstraintRequest request)
    {
        string oldName = RequireConstraintName(request.ConstraintName);
        if (string.IsNullOrWhiteSpace(request.NewConstraintName))
        {
            throw new ArgumentException("New constraint name is required.", nameof(request.NewConstraintName));
        }

        string newName = request.NewConstraintName.Trim();
        string sql = adapter.Provider switch
        {
            DatabaseProvider.PostgreSql => $"ALTER TABLE {quotedTable} RENAME CONSTRAINT {adapter.QuoteName(oldName)} TO {adapter.QuoteName(newName)};",
            DatabaseProvider.SqlServer => BuildSqlServerRename(adapter, databaseName, table.TableName, oldName, newName),
            DatabaseProvider.MySql => request.ConstraintType == TableConstraintType.Unique
                ? $"ALTER TABLE {quotedTable} RENAME INDEX {adapter.QuoteName(oldName)} TO {adapter.QuoteName(newName)};"
                : throw new NotSupportedException("MySQL only supports renaming UNIQUE constraints directly; FOREIGN KEY and CHECK constraints must be dropped and recreated."),
            _ => throw new NotSupportedException($"Provider {adapter.Provider} does not support renaming constraints.")
        };

        return ([sql], $"Rename constraint '{oldName}' to '{newName}'");
    }

    private static string BuildSqlServerRename(
        IDatabaseAdapter adapter,
        string databaseName,
        string tableName,
        string oldName,
        string newName)
    {
        (string schemaName, _) = adapter.SplitQualifiedName(databaseName, tableName);
        string qualifiedOld = string.IsNullOrWhiteSpace(schemaName)
            ? oldName
            : $"{schemaName}.{oldName}";
        return $"EXEC sp_rename N'{EscapeSqlLiteral(qualifiedOld)}', N'{EscapeSqlLiteral(newName)}', N'OBJECT';";
    }

    private static (IReadOnlyList<string>, string) BuildToggle(
        IDatabaseAdapter adapter,
        string quotedTable,
        TableConstraintRequest request,
        bool enable)
    {
        string name = RequireConstraintName(request.ConstraintName);
        string verb = enable ? "Enable" : "Disable";

        string sql = adapter.Provider switch
        {
            DatabaseProvider.SqlServer => enable
                ? $"ALTER TABLE {quotedTable} WITH CHECK CHECK CONSTRAINT {adapter.QuoteName(name)};"
                : $"ALTER TABLE {quotedTable} NOCHECK CONSTRAINT {adapter.QuoteName(name)};",
            DatabaseProvider.MySql => request.ConstraintType == TableConstraintType.Check
                ? $"ALTER TABLE {quotedTable} ALTER CHECK {adapter.QuoteName(name)} {(enable ? "ENFORCED" : "NOT ENFORCED")};"
                : throw new NotSupportedException("MySQL only supports per-constraint Enable/Disable for CHECK constraints."),
            DatabaseProvider.PostgreSql => throw new NotSupportedException(
                "PostgreSQL does not support toggling enforcement on individual constraints without dropping/recreating them (or disabling all table triggers for foreign keys)."),
            _ => throw new NotSupportedException($"Provider {adapter.Provider} does not support toggling constraint enforcement.")
        };

        return ([sql], $"{verb} constraint '{name}'");
    }

    private static string ValidateReferentialAction(string? action, string keyword)
    {
        if (string.IsNullOrWhiteSpace(action))
        {
            return string.Empty;
        }

        string normalized = action.Trim().ToUpperInvariant();
        if (normalized is not ("CASCADE" or "SET NULL" or "SET DEFAULT" or "RESTRICT" or "NO ACTION"))
        {
            throw new ArgumentException($"Unsupported referential action '{action}'.");
        }

        return $" {keyword} {normalized}";
    }

    private static string RequireConstraintName(string? name)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new ArgumentException("Select a constraint first.", nameof(name));
        }

        return name.Trim();
    }

    private static string EscapeSqlLiteral(string value) => value.Replace("'", "''", StringComparison.Ordinal);

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
