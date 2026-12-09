using System.Data.Common;
using System.Globalization;
using System.Text;

namespace ConsoleApp1;

internal static class TableDesignerSqlBuilder
{
    public static (List<string> Statements, List<string> Descriptions) BuildDesignerPlan(
        IDatabaseAdapter adapter,
        string databaseName,
        TableSchema table,
        TableStructureRequest request)
    {
        var statements = new List<string>();
        var descriptions = new List<string>();

        string currentTableName = table.TableName;
        string quotedTable = adapter.QuoteTableName(currentTableName);
        Dictionary<string, ColumnSchema> existingByName = table.Columns
            .ToDictionary(c => c.ColumnName, StringComparer.OrdinalIgnoreCase);

        // 1. Table options (Engine, TableCollation, TableComment, AutoIncrementValue)
        if (adapter.Provider == DatabaseProvider.MySql)
        {
            var tableOpts = new List<string>();
            if (!string.IsNullOrWhiteSpace(request.Engine) &&
                !string.Equals(request.Engine.Trim(), table.Engine ?? "", StringComparison.OrdinalIgnoreCase))
            {
                tableOpts.Add($"ENGINE = {SanitizeIdentifierToken(request.Engine.Trim())}");
                descriptions.Add($"Set table engine to {request.Engine.Trim()}");
            }
            if (!string.IsNullOrWhiteSpace(request.TableCollation))
            {
                tableOpts.Add($"COLLATE = {SanitizeIdentifierToken(request.TableCollation.Trim())}");
                descriptions.Add($"Set table collation to {request.TableCollation.Trim()}");
            }
            if (request.AutoIncrementValue is > 0)
            {
                tableOpts.Add($"AUTO_INCREMENT = {request.AutoIncrementValue.Value}");
                descriptions.Add($"Set AUTO_INCREMENT to {request.AutoIncrementValue.Value}");
            }
            if (request.TableComment != null &&
                !string.Equals(request.TableComment, table.Comment ?? "", StringComparison.Ordinal))
            {
                tableOpts.Add($"COMMENT = '{EscapeSqlLiteral(request.TableComment)}'");
                descriptions.Add("Update table comment");
            }
            if (tableOpts.Count > 0)
            {
                statements.Add($"ALTER TABLE {quotedTable} {string.Join(", ", tableOpts)};");
            }
        }
        else if (adapter.Provider == DatabaseProvider.PostgreSql &&
                 request.TableComment != null &&
                 !string.Equals(request.TableComment, table.Comment ?? "", StringComparison.Ordinal))
        {
            statements.Add($"COMMENT ON TABLE {quotedTable} IS '{EscapeSqlLiteral(request.TableComment)}';");
            descriptions.Add("Update table comment");
        }

        // 2. Dropped columns
        var keptOriginalNames = new HashSet<string>(
            request.Columns.Where(c => !string.IsNullOrWhiteSpace(c.OriginalName)).Select(c => c.OriginalName!),
            StringComparer.OrdinalIgnoreCase);
        foreach (ColumnSchema existing in table.Columns)
        {
            if (!keptOriginalNames.Contains(existing.ColumnName))
            {
                statements.Add($"ALTER TABLE {quotedTable} DROP COLUMN {adapter.QuoteName(existing.ColumnName)};");
                descriptions.Add($"Drop column '{existing.ColumnName}'");
            }
        }

        // 3. Added, modified, renamed, or reordered columns
        string? prevColName = null;
        for (int i = 0; i < request.Columns.Count; i++)
        {
            TableColumnDefinitionRequest colReq = request.Columns[i];
            if (string.IsNullOrWhiteSpace(colReq.ColumnName))
            {
                throw new ArgumentException("Every column must have a name.");
            }

            if (string.IsNullOrWhiteSpace(colReq.OriginalName))
            {
                string colSql = BuildColumnDefinitionSql(adapter, colReq);
                string posClause = adapter.Provider == DatabaseProvider.MySql
                    ? (prevColName == null ? " FIRST" : $" AFTER {adapter.QuoteName(prevColName)}")
                    : string.Empty;
                statements.Add($"ALTER TABLE {quotedTable} ADD COLUMN {colSql}{posClause};");
                descriptions.Add($"Add column '{colReq.ColumnName}'");
            }
            else if (existingByName.TryGetValue(colReq.OriginalName, out ColumnSchema? existing))
            {
                bool renamed = !string.Equals(existing.ColumnName, colReq.ColumnName, StringComparison.Ordinal);
                bool modified = HasColumnChanged(adapter.Provider, existing, colReq, table.Columns, i, prevColName);

                if (adapter.Provider == DatabaseProvider.MySql && (renamed || modified))
                {
                    string colSql = BuildColumnDefinitionSql(adapter, colReq);
                    string posClause = prevColName == null ? " FIRST" : $" AFTER {adapter.QuoteName(prevColName)}";
                    if (renamed)
                    {
                        statements.Add($"ALTER TABLE {quotedTable} CHANGE COLUMN {adapter.QuoteName(existing.ColumnName)} {colSql}{posClause};");
                        descriptions.Add($"Rename/update column '{existing.ColumnName}' -> '{colReq.ColumnName}'");
                    }
                    else
                    {
                        statements.Add($"ALTER TABLE {quotedTable} MODIFY COLUMN {colSql}{posClause};");
                        descriptions.Add($"Modify column '{colReq.ColumnName}'");
                    }
                }
                else
                {
                    if (renamed)
                    {
                        statements.Add(adapter.Provider == DatabaseProvider.SqlServer
                            ? $"EXEC sp_rename N'{EscapeSqlLiteral(currentTableName)}.{EscapeSqlLiteral(existing.ColumnName)}', N'{EscapeSqlLiteral(colReq.ColumnName)}', N'COLUMN';"
                            : $"ALTER TABLE {quotedTable} RENAME COLUMN {adapter.QuoteName(existing.ColumnName)} TO {adapter.QuoteName(colReq.ColumnName)};");
                        descriptions.Add($"Rename column '{existing.ColumnName}' -> '{colReq.ColumnName}'");
                    }
                    if (modified)
                    {
                        BuildNonMySqlColumnAlters(adapter, quotedTable, existing, colReq, statements, descriptions);
                    }
                }
            }

            prevColName = colReq.ColumnName;
        }

        // 4. Table rename (applied last so earlier ALTER statements target the original table name)
        if (!string.IsNullOrWhiteSpace(request.NewTableName))
        {
            string requestedNew = request.NewTableName.Trim();
            (_, string currentObjName) = adapter.SplitQualifiedName(databaseName, currentTableName);
            (_, string newObjName) = adapter.SplitQualifiedName(databaseName, requestedNew);
            if (!string.Equals(currentObjName, newObjName, StringComparison.Ordinal))
            {
                string renameSql = adapter.Provider switch
                {
                    DatabaseProvider.MySql => $"RENAME TABLE {quotedTable} TO {adapter.QuoteTableName(requestedNew)};",
                    DatabaseProvider.PostgreSql => $"ALTER TABLE {quotedTable} RENAME TO {adapter.QuoteName(newObjName)};",
                    DatabaseProvider.SqlServer => $"EXEC sp_rename N'{EscapeSqlLiteral(currentTableName)}', N'{EscapeSqlLiteral(newObjName)}';",
                    _ => throw new NotSupportedException($"Provider {adapter.Provider} does not support renaming tables.")
                };
                statements.Add(renameSql);
                descriptions.Add($"Rename table '{currentObjName}' -> '{newObjName}'");
            }
        }

        return (statements, descriptions);
    }

    public static string BuildCreateTableScript(
        IDatabaseAdapter adapter,
        DbConnection connection,
        string databaseName,
        TableSchema table)
    {
        string quotedTable = adapter.QuoteTableName(table.TableName);
        if (adapter.Provider == DatabaseProvider.MySql)
        {
            using DbCommand cmd = connection.CreateCommand();
            cmd.CommandText = $"SHOW CREATE TABLE {quotedTable}";
            using DbDataReader reader = cmd.ExecuteReader();
            if (reader.Read() && reader.FieldCount >= 2 && !reader.IsDBNull(1))
            {
                return reader.GetString(1) + ";";
            }
        }

        var sb = new StringBuilder();
        sb.AppendLine($"CREATE TABLE {quotedTable} (");
        for (int i = 0; i < table.Columns.Count; i++)
        {
            ColumnSchema c = table.Columns[i];
            string typeSpec = string.IsNullOrWhiteSpace(c.ColumnType) ? c.DataType : c.ColumnType;
            string nullSpec = c.IsNullable ? "NULL" : "NOT NULL";
            string defaultSpec = !string.IsNullOrWhiteSpace(c.DefaultValue) ? $" DEFAULT {c.DefaultValue}" : string.Empty;
            string identitySpec = c.IsIdentity
                ? (adapter.Provider == DatabaseProvider.SqlServer ? " IDENTITY(1,1)" : adapter.Provider == DatabaseProvider.PostgreSql ? " GENERATED BY DEFAULT AS IDENTITY" : " AUTO_INCREMENT")
                : string.Empty;
            string comma = i < table.Columns.Count - 1 || table.Constraints.Count > 0 ? "," : string.Empty;
            sb.AppendLine($"    {adapter.QuoteName(c.ColumnName)} {typeSpec}{identitySpec} {nullSpec}{defaultSpec}{comma}");
        }

        for (int i = 0; i < table.Constraints.Count; i++)
        {
            ConstraintSchema con = table.Constraints[i];
            string cols = string.Join(", ", con.Columns.Select(adapter.QuoteName));
            string line = con.Type.ToUpperInvariant() switch
            {
                "PRIMARY KEY" => $"    CONSTRAINT {adapter.QuoteName(con.Name)} PRIMARY KEY ({cols})",
                "UNIQUE" => $"    CONSTRAINT {adapter.QuoteName(con.Name)} UNIQUE ({cols})",
                "FOREIGN KEY" => $"    CONSTRAINT {adapter.QuoteName(con.Name)} FOREIGN KEY ({cols}) REFERENCES {adapter.QuoteTableName(con.ReferencedTable ?? "")} ({string.Join(", ", con.ReferencedColumns.Select(adapter.QuoteName))})",
                _ => $"    -- {con.Type}: {con.Name}"
            };
            string comma = i < table.Constraints.Count - 1 ? "," : string.Empty;
            sb.AppendLine(line + comma);
        }

        sb.Append(");");
        return sb.ToString();
    }

    internal static string BuildFullTypeSpec(DatabaseProvider provider, TableColumnDefinitionRequest col)
    {
        string baseType = col.ColumnType.Trim();
        if (!string.IsNullOrWhiteSpace(col.LengthOrSet) && !baseType.Contains('('))
        {
            baseType = $"{baseType}({col.LengthOrSet.Trim()})";
        }

        if (provider == DatabaseProvider.MySql && IsNumericType(col.ColumnType))
        {
            if (col.IsUnsigned && !baseType.Contains("unsigned", StringComparison.OrdinalIgnoreCase))
            {
                baseType += " UNSIGNED";
            }
            if (col.Zerofill && !baseType.Contains("zerofill", StringComparison.OrdinalIgnoreCase))
            {
                baseType += " ZEROFILL";
            }
        }

        return baseType;
    }

    private static bool IsNumericType(string columnType)
    {
        string token = columnType.Trim().Split('(', ' ')[0].ToLowerInvariant();
        return token is "tinyint" or "smallint" or "mediumint" or "int" or "integer" or "bigint"
            or "decimal" or "numeric" or "float" or "double" or "real" or "bit" or "serial" or "bigserial";
    }

    private static string BuildColumnDefinitionSql(IDatabaseAdapter adapter, TableColumnDefinitionRequest col)
    {
        string typeSpec = BuildFullTypeSpec(adapter.Provider, col);
        var parts = new List<string> { adapter.QuoteName(col.ColumnName), typeSpec };

        if (!string.IsNullOrWhiteSpace(col.ComputedExpression))
        {
            if (adapter.Provider == DatabaseProvider.MySql)
            {
                string virt = string.Equals(col.Virtuality, "STORED", StringComparison.OrdinalIgnoreCase) ? "STORED" : "VIRTUAL";
                parts.Add($"GENERATED ALWAYS AS ({col.ComputedExpression.Trim()}) {virt}");
                parts.Add(col.IsNullable ? "NULL" : "NOT NULL");
            }
            else if (adapter.Provider == DatabaseProvider.PostgreSql)
            {
                parts.Add($"GENERATED ALWAYS AS ({col.ComputedExpression.Trim()}) STORED");
                parts.Add(col.IsNullable ? "NULL" : "NOT NULL");
            }
            else
            {
                // SQL Server computed column
                return $"{adapter.QuoteName(col.ColumnName)} AS ({col.ComputedExpression.Trim()})";
            }
        }
        else
        {
            if (adapter.Provider == DatabaseProvider.MySql && !string.IsNullOrWhiteSpace(col.Collation))
            {
                parts.Add($"COLLATE {SanitizeIdentifierToken(col.Collation.Trim())}");
            }

            parts.Add(col.IsNullable ? "NULL" : "NOT NULL");

            string mode = (col.DefaultMode ?? "None").Trim();
            if (string.Equals(mode, "AutoIncrement", StringComparison.OrdinalIgnoreCase))
            {
                parts.Add(adapter.Provider switch
                {
                    DatabaseProvider.MySql => "AUTO_INCREMENT",
                    DatabaseProvider.SqlServer => "IDENTITY(1,1)",
                    DatabaseProvider.PostgreSql => "GENERATED BY DEFAULT AS IDENTITY",
                    _ => "AUTO_INCREMENT"
                });
            }
            else if (string.Equals(mode, "Null", StringComparison.OrdinalIgnoreCase))
            {
                parts.Add("DEFAULT NULL");
            }
            else if (string.Equals(mode, "CurrentTimestamp", StringComparison.OrdinalIgnoreCase))
            {
                parts.Add("DEFAULT CURRENT_TIMESTAMP");
            }
            else if (string.Equals(mode, "Text", StringComparison.OrdinalIgnoreCase))
            {
                parts.Add($"DEFAULT '{EscapeSqlLiteral(col.DefaultExpression ?? string.Empty)}'");
            }
            else if (string.Equals(mode, "Expression", StringComparison.OrdinalIgnoreCase) &&
                     !string.IsNullOrWhiteSpace(col.DefaultExpression))
            {
                parts.Add($"DEFAULT {col.DefaultExpression.Trim()}");
            }

            if (adapter.Provider == DatabaseProvider.MySql && col.OnUpdateCurrentTimestamp)
            {
                parts.Add("ON UPDATE CURRENT_TIMESTAMP");
            }
        }

        if (adapter.Provider == DatabaseProvider.MySql)
        {
            if (col.IsInvisible)
            {
                parts.Add("INVISIBLE");
            }
            if (!string.IsNullOrWhiteSpace(col.Comment))
            {
                parts.Add($"COMMENT '{EscapeSqlLiteral(col.Comment)}'");
            }
        }

        return string.Join(' ', parts);
    }

    private static void BuildNonMySqlColumnAlters(
        IDatabaseAdapter adapter,
        string quotedTable,
        ColumnSchema existing,
        TableColumnDefinitionRequest colReq,
        List<string> statements,
        List<string> descriptions)
    {
        string colName = adapter.QuoteName(colReq.ColumnName);
        string typeSpec = BuildFullTypeSpec(adapter.Provider, colReq);

        if (adapter.Provider == DatabaseProvider.PostgreSql)
        {
            statements.Add($"ALTER TABLE {quotedTable} ALTER COLUMN {colName} TYPE {typeSpec};");
            if (existing.IsNullable != colReq.IsNullable)
            {
                statements.Add($"ALTER TABLE {quotedTable} ALTER COLUMN {colName} {(colReq.IsNullable ? "DROP NOT NULL" : "SET NOT NULL")};");
            }
            string mode = colReq.DefaultMode ?? "None";
            if (mode == "None")
            {
                if (!string.IsNullOrWhiteSpace(existing.DefaultValue))
                {
                    statements.Add($"ALTER TABLE {quotedTable} ALTER COLUMN {colName} DROP DEFAULT;");
                }
            }
            else if (mode == "CurrentTimestamp")
            {
                statements.Add($"ALTER TABLE {quotedTable} ALTER COLUMN {colName} SET DEFAULT CURRENT_TIMESTAMP;");
            }
            else if (mode == "Expression" && !string.IsNullOrWhiteSpace(colReq.DefaultExpression))
            {
                statements.Add($"ALTER TABLE {quotedTable} ALTER COLUMN {colName} SET DEFAULT {colReq.DefaultExpression.Trim()};");
            }
            if (colReq.Comment != null && !string.Equals(colReq.Comment, existing.Comment ?? "", StringComparison.Ordinal))
            {
                statements.Add($"COMMENT ON COLUMN {quotedTable}.{colName} IS '{EscapeSqlLiteral(colReq.Comment)}';");
            }
            descriptions.Add($"Modify column '{colReq.ColumnName}'");
        }
        else if (adapter.Provider == DatabaseProvider.SqlServer)
        {
            statements.Add($"ALTER TABLE {quotedTable} ALTER COLUMN {colName} {typeSpec} {(colReq.IsNullable ? "NULL" : "NOT NULL")};");
            descriptions.Add($"Modify column '{colReq.ColumnName}'");
        }
    }

    private static bool HasColumnChanged(
        DatabaseProvider provider,
        ColumnSchema existing,
        TableColumnDefinitionRequest req,
        List<ColumnSchema> existingOrder,
        int targetIndex,
        string? prevColName)
    {
        string existingType = string.IsNullOrWhiteSpace(existing.ColumnType) ? existing.DataType : existing.ColumnType;
        string requestedType = BuildFullTypeSpec(provider, req);
        if (!string.Equals(NormalizeType(existingType), NormalizeType(requestedType), StringComparison.OrdinalIgnoreCase)) return true;
        if (existing.IsNullable != req.IsNullable) return true;
        if (!string.Equals(existing.Comment ?? "", req.Comment ?? "", StringComparison.Ordinal)) return true;
        if (!string.Equals(existing.Collation ?? "", req.Collation ?? "", StringComparison.OrdinalIgnoreCase)) return true;
        if (!string.Equals(existing.ComputedDefinition ?? "", req.ComputedExpression ?? "", StringComparison.Ordinal)) return true;

        string expectedDefaultMode = existing.IsIdentity
            ? "AutoIncrement"
            : string.Equals(existing.DefaultValue, "NULL", StringComparison.OrdinalIgnoreCase)
                ? "Null"
                : string.Equals(existing.DefaultValue, "CURRENT_TIMESTAMP", StringComparison.OrdinalIgnoreCase)
                    ? "CurrentTimestamp"
                    : !string.IsNullOrWhiteSpace(existing.DefaultValue) ? "Expression" : "None";
        if (!string.Equals(expectedDefaultMode, req.DefaultMode ?? "None", StringComparison.OrdinalIgnoreCase)) return true;
        if (req.OnUpdateCurrentTimestamp) return true;
        if (expectedDefaultMode == "Expression" && !string.Equals(existing.DefaultValue ?? "", req.DefaultExpression ?? "", StringComparison.Ordinal)) return true;

        if (provider == DatabaseProvider.MySql)
        {
            int existingIdx = existingOrder.FindIndex(c => string.Equals(c.ColumnName, existing.ColumnName, StringComparison.OrdinalIgnoreCase));
            string? existingPrev = existingIdx > 0 ? existingOrder[existingIdx - 1].ColumnName : null;
            if (!string.Equals(existingPrev, prevColName, StringComparison.OrdinalIgnoreCase)) return true;
        }

        return false;
    }

    private static string NormalizeType(string typeSpec) =>
        string.Join(' ', typeSpec.Split(' ', StringSplitOptions.RemoveEmptyEntries)).Trim();

    private static string SanitizeIdentifierToken(string token)
    {
        foreach (char ch in token)
        {
            if (!(char.IsLetterOrDigit(ch) || ch == '_'))
            {
                throw new ArgumentException($"Invalid SQL identifier token '{token}'.");
            }
        }
        return token;
    }

    private static string EscapeSqlLiteral(string value) => value.Replace("'", "''", StringComparison.Ordinal);
}
