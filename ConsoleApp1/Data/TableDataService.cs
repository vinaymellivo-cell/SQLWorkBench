using System.Collections;
using System.Data.Common;
using System.Text;

namespace ConsoleApp1;

/// <summary>
/// Runs schema-validated SELECT, INSERT, UPDATE, and DELETE operations on any supported database provider.
/// </summary>
public sealed class TableDataService
{
    private readonly ISchemaCache _schemaCache;

    public TableDataService(ISchemaCache? schemaCache = null)
    {
        _schemaCache = schemaCache ?? new SchemaCache();
    }

    public DatabaseOperationResult ReadRows(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyList<string>? columns = null,
        IReadOnlyList<QueryFilter>? filters = null,
        IReadOnlyList<OrderByClause>? orderBy = null,
        int? limit = null,
        int? offset = null,
        bool dryRun = false,
        DbConnection? existingConnection = null,
        DbTransaction? transaction = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        if (limit.HasValue)
        {
            ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(limit.Value, 0);
        }

        if (offset.HasValue)
        {
            ArgumentOutOfRangeException.ThrowIfNegative(offset.Value);
            if (!limit.HasValue)
            {
                throw new ArgumentException("Offset requires Limit to be specified.", nameof(offset));
            }
        }

        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        TableSchema table = _schemaCache.GetTable(provider, connectionString, databaseName, tableName);
        Dictionary<string, ColumnSchema> columnLookup = BuildColumnLookup(table.Columns);

        List<string> selectedColumns = ResolveSelectedColumns(columns, table.Columns, columnLookup);
        List<ResolvedFilter> resolvedFilters = ResolveFilters(adapter, filters, columnLookup);
        List<(string ColumnName, bool Descending)> resolvedOrderBy = ResolveOrderBy(orderBy, columnLookup);

        var sql = new StringBuilder("SELECT ");
        sql.Append(string.Join(", ", selectedColumns.Select(adapter.QuoteName)))
            .Append(" FROM ")
            .Append(adapter.QuoteTableName(table.TableName));

        var parameters = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        int parameterIndex = 0;

        if (resolvedFilters.Count > 0)
        {
            AppendFilters(adapter, sql, parameters, resolvedFilters, ref parameterIndex);
        }

        if (resolvedOrderBy.Count > 0)
        {
            sql.Append(" ORDER BY ")
                .Append(string.Join(", ", resolvedOrderBy.Select(
                    clause => adapter.QuoteName(clause.ColumnName) + (clause.Descending ? " DESC" : " ASC"))));
        }

        adapter.AddRowLimitSql(sql, parameters, limit, offset, resolvedOrderBy.Count > 0);
        GeneratedSqlCommand generatedSql = BuildGeneratedSql(sql.ToString(), parameters);
        if (dryRun)
        {
            return new DatabaseOperationResult
            {
                Rows = [],
                GeneratedSql = generatedSql
            };
        }

        return ExecuteWithConnection(
            adapter,
            connectionString,
            databaseName,
            existingConnection,
            connection =>
            {
                using DbCommand command = CreateCommand(generatedSql.Sql, connection, transaction, parameters);
                using DbDataReader reader = command.ExecuteReader();

                var rows = new List<Dictionary<string, object?>>();
                while (reader.Read())
                {
                    var row = new Dictionary<string, object?>(reader.FieldCount, StringComparer.OrdinalIgnoreCase);
                    for (int i = 0; i < reader.FieldCount; i++)
                    {
                        row[reader.GetName(i)] = reader.IsDBNull(i) ? null : reader.GetValue(i);
                    }

                    rows.Add(row);
                }

                return new DatabaseOperationResult
                {
                    AffectedRows = rows.Count,
                    Rows = rows,
                    GeneratedSql = generatedSql
                };
            });
    }

    public DatabaseOperationResult InsertRow(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyDictionary<string, object?> values,
        bool dryRun = false,
        DbConnection? existingConnection = null,
        DbTransaction? transaction = null)
    {
        ArgumentNullException.ThrowIfNull(values);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);

        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        ValidateWritableDatabase(adapter, databaseName);

        TableSchema table = _schemaCache.GetTable(provider, connectionString, databaseName, tableName);
        Dictionary<string, ColumnSchema> columnLookup = BuildColumnLookup(table.Columns);
        Dictionary<string, object?> resolvedValues = ValidateValues(
            adapter,
            values,
            columnLookup,
            allowIdentityNull: true);

        // Omit null values for identity columns so the database generates them automatically.
        List<KeyValuePair<string, object?>> insertEntries = resolvedValues
            .Where(entry => !(columnLookup[entry.Key].IsIdentity && entry.Value == null))
            .ToList();

        foreach (ColumnSchema column in table.Columns)
        {
            if (!insertEntries.Any(entry => string.Equals(entry.Key, column.ColumnName, StringComparison.OrdinalIgnoreCase)) &&
                !column.IsNullable &&
                column.DefaultValue == null &&
                !column.IsIdentity &&
                !column.IsComputed)
            {
                throw new ArgumentException(
                    $"Required column '{column.ColumnName}' has no value, default, or auto-increment behavior.",
                    nameof(values));
            }
        }

        var sql = new StringBuilder("INSERT INTO ");
        sql.Append(adapter.QuoteTableName(table.TableName));
        var parameters = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);

        if (insertEntries.Count == 0)
        {
            sql.Append(adapter.BuildEmptyInsertClause());
        }
        else
        {
            sql.Append(" (")
                .Append(string.Join(", ", insertEntries.Select(entry => adapter.QuoteName(entry.Key))))
                .Append(") VALUES (");

            for (int i = 0; i < insertEntries.Count; i++)
            {
                if (i > 0)
                {
                    sql.Append(", ");
                }

                string parameterName = "value" + i;
                sql.Append('@').Append(parameterName);
                parameters[parameterName] = insertEntries[i].Value;
            }

            sql.Append(')');
        }

        GeneratedSqlCommand generatedSql = BuildGeneratedSql(sql.ToString(), parameters);
        if (dryRun)
        {
            return new DatabaseOperationResult
            {
                GeneratedSql = generatedSql
            };
        }

        return ExecuteWithConnection(
            adapter,
            connectionString,
            databaseName,
            existingConnection,
            connection =>
            {
                using DbCommand command = CreateCommand(generatedSql.Sql, connection, transaction, parameters);
                (int affectedRows, long? insertedId) = adapter.ExecuteInsert(command, table);
                return new DatabaseOperationResult
                {
                    AffectedRows = affectedRows,
                    InsertedId = insertedId,
                    GeneratedSql = generatedSql
                };
            });
    }

    public DatabaseOperationResult UpdateRows(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyDictionary<string, object?> values,
        IReadOnlyDictionary<string, object?> criteria,
        bool dryRun = false,
        DbConnection? existingConnection = null,
        DbTransaction? transaction = null)
    {
        return UpdateRows(
            provider,
            connectionString,
            databaseName,
            tableName,
            values,
            CriteriaToFilters(criteria),
            dryRun,
            existingConnection,
            transaction);
    }

    public DatabaseOperationResult UpdateRows(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyDictionary<string, object?> values,
        IReadOnlyList<QueryFilter> filters,
        bool dryRun = false,
        DbConnection? existingConnection = null,
        DbTransaction? transaction = null)
    {
        ArgumentNullException.ThrowIfNull(values);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        ValidateFiltersRequired(filters);
        if (values.Count == 0)
        {
            throw new ArgumentException("At least one column value is required for update.", nameof(values));
        }

        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        ValidateWritableDatabase(adapter, databaseName);

        TableSchema table = _schemaCache.GetTable(provider, connectionString, databaseName, tableName);
        Dictionary<string, ColumnSchema> columnLookup = BuildColumnLookup(table.Columns);
        Dictionary<string, object?> resolvedValues = ValidateValues(
            adapter,
            values,
            columnLookup,
            allowIdentityNull: false);
        List<ResolvedFilter> resolvedFilters = ResolveFilters(adapter, filters, columnLookup);

        var sql = new StringBuilder("UPDATE ");
        sql.Append(adapter.QuoteTableName(table.TableName)).Append(" SET ");
        var parameters = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        int parameterIndex = 0;

        foreach (KeyValuePair<string, object?> entry in resolvedValues)
        {
            if (parameterIndex > 0)
            {
                sql.Append(", ");
            }

            string parameterName = "value" + parameterIndex++;
            sql.Append(adapter.QuoteName(entry.Key)).Append(" = @").Append(parameterName);
            parameters[parameterName] = entry.Value;
        }

        AppendFilters(adapter, sql, parameters, resolvedFilters, ref parameterIndex);
        GeneratedSqlCommand generatedSql = BuildGeneratedSql(sql.ToString(), parameters);
        if (dryRun)
        {
            return new DatabaseOperationResult
            {
                GeneratedSql = generatedSql
            };
        }

        return ExecuteWithConnection(
            adapter,
            connectionString,
            databaseName,
            existingConnection,
            connection =>
            {
                using DbCommand command = CreateCommand(generatedSql.Sql, connection, transaction, parameters);
                return new DatabaseOperationResult
                {
                    AffectedRows = command.ExecuteNonQuery(),
                    GeneratedSql = generatedSql
                };
            });
    }

    public DatabaseOperationResult DeleteRows(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyDictionary<string, object?> criteria,
        bool dryRun = false,
        DbConnection? existingConnection = null,
        DbTransaction? transaction = null)
    {
        return DeleteRows(
            provider,
            connectionString,
            databaseName,
            tableName,
            CriteriaToFilters(criteria),
            dryRun,
            existingConnection,
            transaction);
    }

    public DatabaseOperationResult DeleteRows(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyList<QueryFilter> filters,
        bool dryRun = false,
        DbConnection? existingConnection = null,
        DbTransaction? transaction = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        ValidateFiltersRequired(filters);

        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        ValidateWritableDatabase(adapter, databaseName);

        TableSchema table = _schemaCache.GetTable(provider, connectionString, databaseName, tableName);
        Dictionary<string, ColumnSchema> columnLookup = BuildColumnLookup(table.Columns);
        List<ResolvedFilter> resolvedFilters = ResolveFilters(adapter, filters, columnLookup);

        var sql = new StringBuilder("DELETE FROM ");
        sql.Append(adapter.QuoteTableName(table.TableName));
        var parameters = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        int parameterIndex = 0;
        AppendFilters(adapter, sql, parameters, resolvedFilters, ref parameterIndex);

        GeneratedSqlCommand generatedSql = BuildGeneratedSql(sql.ToString(), parameters);
        if (dryRun)
        {
            return new DatabaseOperationResult
            {
                GeneratedSql = generatedSql
            };
        }

        return ExecuteWithConnection(
            adapter,
            connectionString,
            databaseName,
            existingConnection,
            connection =>
            {
                using DbCommand command = CreateCommand(generatedSql.Sql, connection, transaction, parameters);
                return new DatabaseOperationResult
                {
                    AffectedRows = command.ExecuteNonQuery(),
                    GeneratedSql = generatedSql
                };
            });
    }

    private static DatabaseOperationResult ExecuteWithConnection(
        IDatabaseAdapter adapter,
        string connectionString,
        string databaseName,
        DbConnection? existingConnection,
        Func<DbConnection, DatabaseOperationResult> action)
    {
        if (existingConnection != null)
        {
            return action(existingConnection);
        }

        using DbConnection connection = adapter.CreateConnection(connectionString, databaseName);
        connection.Open();
        return action(connection);
    }

    private static DbCommand CreateCommand(
        string sql,
        DbConnection connection,
        DbTransaction? transaction,
        IReadOnlyDictionary<string, object?> parameters)
    {
        DbCommand command = connection.CreateCommand();
        command.CommandText = sql;
        command.Transaction = transaction;

        foreach (KeyValuePair<string, object?> entry in parameters)
        {
            DbParameter parameter = command.CreateParameter();
            parameter.ParameterName = entry.Key.StartsWith('@') ? entry.Key : "@" + entry.Key;
            parameter.Value = entry.Value ?? DBNull.Value;
            command.Parameters.Add(parameter);
        }

        return command;
    }

    private static void ValidateWritableDatabase(IDatabaseAdapter adapter, string databaseName)
    {
        if (adapter.IsSystemDatabase(databaseName))
        {
            throw new ArgumentException(
                $"Write operations against {adapter.Provider} system database '{databaseName}' are not allowed.",
                nameof(databaseName));
        }
    }

    private static Dictionary<string, ColumnSchema> BuildColumnLookup(IReadOnlyList<ColumnSchema> columns) =>
        columns.ToDictionary(column => column.ColumnName, StringComparer.OrdinalIgnoreCase);

    private static List<string> ResolveSelectedColumns(
        IReadOnlyList<string>? requestedColumns,
        IReadOnlyList<ColumnSchema> tableColumns,
        IReadOnlyDictionary<string, ColumnSchema> columnLookup)
    {
        if (requestedColumns == null || requestedColumns.Count == 0)
        {
            return tableColumns.Select(column => column.ColumnName).ToList();
        }

        var resolved = new List<string>(requestedColumns.Count);
        foreach (string columnName in requestedColumns)
        {
            if (string.IsNullOrWhiteSpace(columnName) || !columnLookup.TryGetValue(columnName, out ColumnSchema? column))
            {
                throw new ArgumentException($"Column '{columnName}' does not exist in the target table.");
            }

            resolved.Add(column.ColumnName);
        }

        return resolved;
    }

    private static List<(string ColumnName, bool Descending)> ResolveOrderBy(
        IReadOnlyList<OrderByClause>? orderBy,
        IReadOnlyDictionary<string, ColumnSchema> columnLookup)
    {
        if (orderBy == null || orderBy.Count == 0)
        {
            return [];
        }

        var resolved = new List<(string, bool)>(orderBy.Count);
        foreach (OrderByClause clause in orderBy)
        {
            if (string.IsNullOrWhiteSpace(clause.Column) || !columnLookup.TryGetValue(clause.Column, out ColumnSchema? column))
            {
                throw new ArgumentException($"OrderBy column '{clause.Column}' does not exist in the target table.");
            }

            resolved.Add((column.ColumnName, clause.Descending));
        }

        return resolved;
    }

    private static List<QueryFilter> CriteriaToFilters(IReadOnlyDictionary<string, object?> criteria)
    {
        ArgumentNullException.ThrowIfNull(criteria);
        if (criteria.Count == 0)
        {
            throw new ArgumentException("Update and delete operations require at least one match criterion.", nameof(criteria));
        }

        return criteria.Select(criterion =>
        {
            object? normalized = JsonValueNormalizer.Normalize(criterion.Value);
            return new QueryFilter
            {
                Column = criterion.Key,
                Operator = normalized is null or DBNull ? FilterOperator.IsNull : FilterOperator.Eq,
                Value = normalized
            };
        }).ToList();
    }

    private static void ValidateFiltersRequired(IReadOnlyList<QueryFilter>? filters)
    {
        ArgumentNullException.ThrowIfNull(filters);
        if (filters.Count == 0)
        {
            throw new ArgumentException("Update and delete operations require at least one filter condition.", nameof(filters));
        }
    }

    private static List<ResolvedFilter> ResolveFilters(
        IDatabaseAdapter adapter,
        IReadOnlyList<QueryFilter>? filters,
        IReadOnlyDictionary<string, ColumnSchema> columnLookup)
    {
        if (filters == null || filters.Count == 0)
        {
            return [];
        }

        var resolved = new List<ResolvedFilter>(filters.Count);
        foreach (QueryFilter filter in filters)
        {
            if (string.IsNullOrWhiteSpace(filter.Column) || !columnLookup.TryGetValue(filter.Column, out ColumnSchema? column))
            {
                throw new ArgumentException($"Filter column '{filter.Column}' does not exist in the target table.");
            }

            object? normalizedValue = adapter.ConvertValueForColumn(filter.Value, column);
            if (normalizedValue is DBNull)
            {
                normalizedValue = null;
            }

            switch (filter.Operator)
            {
                case FilterOperator.IsNull:
                case FilterOperator.IsNotNull:
                    resolved.Add(new ResolvedFilter(column.ColumnName, filter.Operator, null, null));
                    break;

                case FilterOperator.Eq:
                    resolved.Add(normalizedValue == null
                        ? new ResolvedFilter(column.ColumnName, FilterOperator.IsNull, null, null)
                        : new ResolvedFilter(column.ColumnName, FilterOperator.Eq, normalizedValue, null));
                    break;

                case FilterOperator.Neq:
                    resolved.Add(normalizedValue == null
                        ? new ResolvedFilter(column.ColumnName, FilterOperator.IsNotNull, null, null)
                        : new ResolvedFilter(column.ColumnName, FilterOperator.Neq, normalizedValue, null));
                    break;

                case FilterOperator.In:
                    if (normalizedValue is not IEnumerable enumerable || normalizedValue is string)
                    {
                        throw new ArgumentException($"Filter on '{column.ColumnName}' with operator 'In' requires a list of values.");
                    }

                    var items = new List<object?>();
                    foreach (object? item in enumerable)
                    {
                        object? normalizedItem = adapter.ConvertValueForColumn(item, column);
                        if (normalizedItem is null or DBNull)
                        {
                            throw new ArgumentException($"Filter on '{column.ColumnName}' with operator 'In' cannot contain NULL values.");
                        }

                        items.Add(normalizedItem);
                    }

                    if (items.Count == 0)
                    {
                        throw new ArgumentException($"Filter on '{column.ColumnName}' with operator 'In' requires at least one value.");
                    }

                    resolved.Add(new ResolvedFilter(column.ColumnName, FilterOperator.In, null, items));
                    break;

                case FilterOperator.Gt:
                case FilterOperator.Gte:
                case FilterOperator.Lt:
                case FilterOperator.Lte:
                case FilterOperator.Like:
                    if (normalizedValue == null)
                    {
                        throw new ArgumentException($"Filter on '{column.ColumnName}' with operator '{filter.Operator}' requires a non-null value.");
                    }

                    resolved.Add(new ResolvedFilter(column.ColumnName, filter.Operator, normalizedValue, null));
                    break;

                default:
                    throw new ArgumentOutOfRangeException(nameof(filters), filter.Operator, "Unsupported filter operator.");
            }
        }

        return resolved;
    }

    private static Dictionary<string, object?> ValidateValues(
        IDatabaseAdapter adapter,
        IReadOnlyDictionary<string, object?> suppliedValues,
        IReadOnlyDictionary<string, ColumnSchema> columnLookup,
        bool allowIdentityNull)
    {
        var values = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);

        foreach (KeyValuePair<string, object?> entry in suppliedValues)
        {
            if (string.IsNullOrWhiteSpace(entry.Key) || !columnLookup.TryGetValue(entry.Key, out ColumnSchema? column))
            {
                throw new ArgumentException($"Column '{entry.Key}' does not exist in the target table.");
            }

            object? normalizedValue = adapter.ConvertValueForColumn(entry.Value, column);
            bool isNullValue = normalizedValue is null or DBNull;

            if (column.IsComputed || (column.IsIdentity && !(allowIdentityNull && isNullValue)))
            {
                throw new ArgumentException($"Column '{column.ColumnName}' is generated by the database and cannot be assigned.");
            }

            if (isNullValue &&
                !column.IsNullable &&
                !(allowIdentityNull && column.IsIdentity))
            {
                throw new ArgumentException($"Column '{column.ColumnName}' does not allow NULL.");
            }

            if (!values.TryAdd(column.ColumnName, isNullValue ? null : normalizedValue))
            {
                throw new ArgumentException($"Column '{column.ColumnName}' was specified more than once.");
            }
        }

        return values;
    }

    private static void AppendFilters(
        IDatabaseAdapter adapter,
        StringBuilder sql,
        IDictionary<string, object?> parameters,
        IReadOnlyList<ResolvedFilter> filters,
        ref int parameterIndex)
    {
        sql.Append(" WHERE ");

        for (int i = 0; i < filters.Count; i++)
        {
            if (i > 0)
            {
                sql.Append(" AND ");
            }

            ResolvedFilter filter = filters[i];
            sql.Append(adapter.QuoteName(filter.ColumnName));

            switch (filter.Operator)
            {
                case FilterOperator.IsNull:
                    sql.Append(" IS NULL");
                    break;

                case FilterOperator.IsNotNull:
                    sql.Append(" IS NOT NULL");
                    break;

                case FilterOperator.In:
                    sql.Append(" IN (");
                    for (int itemIndex = 0; itemIndex < filter.InValues!.Count; itemIndex++)
                    {
                        if (itemIndex > 0)
                        {
                            sql.Append(", ");
                        }

                        string inParam = "filter" + parameterIndex++;
                        sql.Append('@').Append(inParam);
                        parameters[inParam] = filter.InValues[itemIndex];
                    }
                    sql.Append(')');
                    break;

                default:
                    string sqlOperator = filter.Operator switch
                    {
                        FilterOperator.Eq => " = ",
                        FilterOperator.Neq => " <> ",
                        FilterOperator.Gt => " > ",
                        FilterOperator.Gte => " >= ",
                        FilterOperator.Lt => " < ",
                        FilterOperator.Lte => " <= ",
                        FilterOperator.Like => " LIKE ",
                        _ => throw new ArgumentOutOfRangeException(nameof(filters), filter.Operator, "Unsupported filter operator.")
                    };
                    string paramName = "filter" + parameterIndex++;
                    sql.Append(sqlOperator).Append('@').Append(paramName);
                    parameters[paramName] = filter.Value;
                    break;
            }
        }
    }

    private static GeneratedSqlCommand BuildGeneratedSql(
        string sql,
        IReadOnlyDictionary<string, object?> parameters)
    {
        var formatted = new Dictionary<string, object?>(parameters.Count, StringComparer.OrdinalIgnoreCase);
        foreach (KeyValuePair<string, object?> parameter in parameters)
        {
            string key = parameter.Key.StartsWith('@') ? parameter.Key : "@" + parameter.Key;
            formatted[key] = parameter.Value == DBNull.Value ? null : parameter.Value;
        }

        return new GeneratedSqlCommand
        {
            Sql = sql,
            Parameters = formatted
        };
    }

    private sealed record ResolvedFilter(
        string ColumnName,
        FilterOperator Operator,
        object? Value,
        List<object?>? InValues);
}
