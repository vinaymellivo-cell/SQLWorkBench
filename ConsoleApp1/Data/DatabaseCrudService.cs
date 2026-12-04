using System.Collections;
using System.Text;
using MySql.Data.MySqlClient;

namespace ConsoleApp1;

public sealed class DatabaseCrudService
{
    private readonly ISchemaMetadataProvider _metadataProvider;

    public DatabaseCrudService(ISchemaMetadataProvider? metadataProvider = null)
    {
        _metadataProvider = metadataProvider ?? new CachedSchemaMetadataProvider();
    }

    public DatabaseOperationResult Select(
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyList<string>? columns = null,
        IReadOnlyList<QueryFilter>? filters = null,
        IReadOnlyList<OrderByClause>? orderBy = null,
        int? limit = null,
        int? offset = null,
        bool dryRun = false,
        MySqlConnection? existingConnection = null,
        MySqlTransaction? transaction = null)
    {
        ValidateTargetDatabase(databaseName);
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

        TableSchema table = _metadataProvider.GetTableSchema(connectionString, databaseName, tableName);
        Dictionary<string, ColumnSchema> columnLookup = BuildColumnLookup(table.Columns);

        List<string> selectedColumns = ResolveSelectedColumns(columns, table.Columns, columnLookup);
        List<ResolvedFilter> resolvedFilters = ResolveFilters(filters, columnLookup);
        List<(string ColumnName, bool Descending)> resolvedOrderBy = ResolveOrderBy(orderBy, columnLookup);

        var commandText = new StringBuilder("SELECT ");
        commandText.Append(string.Join(", ", selectedColumns.Select(QuoteIdentifier)))
            .Append(" FROM ")
            .Append(QuoteIdentifier(table.TableName));

        var parameters = new List<MySqlParameter>();
        int parameterIndex = 0;

        if (resolvedFilters.Count > 0)
        {
            AppendFilters(commandText, parameters, resolvedFilters, ref parameterIndex);
        }

        if (resolvedOrderBy.Count > 0)
        {
            commandText.Append(" ORDER BY ")
                .Append(string.Join(", ", resolvedOrderBy.Select(
                    clause => QuoteIdentifier(clause.ColumnName) + (clause.Descending ? " DESC" : " ASC"))));
        }

        if (limit.HasValue)
        {
            string limitParam = "@limit";
            commandText.Append(" LIMIT ").Append(limitParam);
            parameters.Add(CreateParameter(limitParam, limit.Value));
        }

        if (offset.HasValue)
        {
            string offsetParam = "@offset";
            commandText.Append(" OFFSET ").Append(offsetParam);
            parameters.Add(CreateParameter(offsetParam, offset.Value));
        }

        GeneratedSqlCommand generatedSql = BuildGeneratedSql(commandText.ToString(), parameters);
        if (dryRun)
        {
            return new DatabaseOperationResult
            {
                Rows = [],
                GeneratedSql = generatedSql
            };
        }

        return ExecuteWithConnection(
            connectionString,
            databaseName,
            existingConnection,
            connection =>
            {
                using var command = CreateCommand(commandText.ToString(), connection, transaction, parameters);
                using var reader = command.ExecuteReader();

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

    public DatabaseOperationResult Insert(
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyDictionary<string, object?> values,
        bool dryRun = false,
        MySqlConnection? existingConnection = null,
        MySqlTransaction? transaction = null)
    {
        ArgumentNullException.ThrowIfNull(values);
        ValidateTargetDatabase(databaseName);
        ValidateWritableDatabase(databaseName);

        TableSchema table = _metadataProvider.GetTableSchema(connectionString, databaseName, tableName);
        Dictionary<string, ColumnSchema> columnLookup = BuildColumnLookup(table.Columns);
        Dictionary<string, object?> resolvedValues = ValidateValues(
            values,
            columnLookup,
            allowGenerated: false,
            allowAutoIncrementNull: true);

        foreach (ColumnSchema column in table.Columns)
        {
            if (!resolvedValues.ContainsKey(column.ColumnName) &&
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

        var commandText = new StringBuilder();
        commandText.Append("INSERT INTO ").Append(QuoteIdentifier(table.TableName));
        var parameters = new List<MySqlParameter>();

        if (resolvedValues.Count == 0)
        {
            commandText.Append(" () VALUES ()");
        }
        else
        {
            string[] columns = resolvedValues.Keys.ToArray();
            commandText.Append(" (")
                .Append(string.Join(", ", columns.Select(QuoteIdentifier)))
                .Append(") VALUES (");

            for (int i = 0; i < columns.Length; i++)
            {
                if (i > 0)
                {
                    commandText.Append(", ");
                }

                string parameterName = "@value" + i;
                commandText.Append(parameterName);
                parameters.Add(CreateParameter(parameterName, resolvedValues[columns[i]]));
            }

            commandText.Append(')');
        }

        GeneratedSqlCommand generatedSql = BuildGeneratedSql(commandText.ToString(), parameters);
        if (dryRun)
        {
            return new DatabaseOperationResult
            {
                GeneratedSql = generatedSql
            };
        }

        return ExecuteWithConnection(
            connectionString,
            databaseName,
            existingConnection,
            connection =>
            {
                using var command = CreateCommand(commandText.ToString(), connection, transaction, parameters);
                int affectedRows = command.ExecuteNonQuery();
                long? insertedId = command.LastInsertedId > 0 && table.Columns.Any(column => column.IsIdentity)
                    ? command.LastInsertedId
                    : null;

                return new DatabaseOperationResult
                {
                    AffectedRows = affectedRows,
                    InsertedId = insertedId,
                    GeneratedSql = generatedSql
                };
            });
    }

    public DatabaseOperationResult Update(
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyDictionary<string, object?> values,
        IReadOnlyDictionary<string, object?> criteria,
        bool dryRun = false,
        MySqlConnection? existingConnection = null,
        MySqlTransaction? transaction = null)
    {
        return Update(
            connectionString,
            databaseName,
            tableName,
            values,
            CriteriaToFilters(criteria),
            dryRun,
            existingConnection,
            transaction);
    }

    public DatabaseOperationResult Update(
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyDictionary<string, object?> values,
        IReadOnlyList<QueryFilter> filters,
        bool dryRun = false,
        MySqlConnection? existingConnection = null,
        MySqlTransaction? transaction = null)
    {
        ArgumentNullException.ThrowIfNull(values);
        ValidateFiltersRequired(filters);
        ValidateTargetDatabase(databaseName);
        ValidateWritableDatabase(databaseName);
        if (values.Count == 0)
        {
            throw new ArgumentException("At least one column value is required for update.", nameof(values));
        }

        TableSchema table = _metadataProvider.GetTableSchema(connectionString, databaseName, tableName);
        Dictionary<string, ColumnSchema> columnLookup = BuildColumnLookup(table.Columns);
        Dictionary<string, object?> resolvedValues = ValidateValues(
            values,
            columnLookup,
            allowGenerated: false,
            allowAutoIncrementNull: false);
        List<ResolvedFilter> resolvedFilters = ResolveFilters(filters, columnLookup);

        var commandText = new StringBuilder("UPDATE ");
        commandText.Append(QuoteIdentifier(table.TableName)).Append(" SET ");
        var parameters = new List<MySqlParameter>();
        int parameterIndex = 0;

        foreach (KeyValuePair<string, object?> value in resolvedValues)
        {
            if (parameterIndex > 0)
            {
                commandText.Append(", ");
            }

            string parameterName = "@value" + parameterIndex++;
            commandText.Append(QuoteIdentifier(value.Key)).Append(" = ").Append(parameterName);
            parameters.Add(CreateParameter(parameterName, value.Value));
        }

        AppendFilters(commandText, parameters, resolvedFilters, ref parameterIndex);
        GeneratedSqlCommand generatedSql = BuildGeneratedSql(commandText.ToString(), parameters);
        if (dryRun)
        {
            return new DatabaseOperationResult
            {
                GeneratedSql = generatedSql
            };
        }

        return ExecuteWithConnection(
            connectionString,
            databaseName,
            existingConnection,
            connection =>
            {
                using var command = CreateCommand(commandText.ToString(), connection, transaction, parameters);
                return new DatabaseOperationResult
                {
                    AffectedRows = command.ExecuteNonQuery(),
                    GeneratedSql = generatedSql
                };
            });
    }

    public DatabaseOperationResult Delete(
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyDictionary<string, object?> criteria,
        bool dryRun = false,
        MySqlConnection? existingConnection = null,
        MySqlTransaction? transaction = null)
    {
        return Delete(
            connectionString,
            databaseName,
            tableName,
            CriteriaToFilters(criteria),
            dryRun,
            existingConnection,
            transaction);
    }

    public DatabaseOperationResult Delete(
        string connectionString,
        string databaseName,
        string tableName,
        IReadOnlyList<QueryFilter> filters,
        bool dryRun = false,
        MySqlConnection? existingConnection = null,
        MySqlTransaction? transaction = null)
    {
        ValidateFiltersRequired(filters);
        ValidateTargetDatabase(databaseName);
        ValidateWritableDatabase(databaseName);

        TableSchema table = _metadataProvider.GetTableSchema(connectionString, databaseName, tableName);
        Dictionary<string, ColumnSchema> columnLookup = BuildColumnLookup(table.Columns);
        List<ResolvedFilter> resolvedFilters = ResolveFilters(filters, columnLookup);

        var commandText = new StringBuilder("DELETE FROM ");
        commandText.Append(QuoteIdentifier(table.TableName));
        var parameters = new List<MySqlParameter>();
        int parameterIndex = 0;
        AppendFilters(commandText, parameters, resolvedFilters, ref parameterIndex);

        GeneratedSqlCommand generatedSql = BuildGeneratedSql(commandText.ToString(), parameters);
        if (dryRun)
        {
            return new DatabaseOperationResult
            {
                GeneratedSql = generatedSql
            };
        }

        return ExecuteWithConnection(
            connectionString,
            databaseName,
            existingConnection,
            connection =>
            {
                using var command = CreateCommand(commandText.ToString(), connection, transaction, parameters);
                return new DatabaseOperationResult
                {
                    AffectedRows = command.ExecuteNonQuery(),
                    GeneratedSql = generatedSql
                };
            });
    }

    internal static MySqlConnection CreateDatabaseConnection(string connectionString, string databaseName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        ValidateTargetDatabase(databaseName);

        var builder = new MySqlConnectionStringBuilder(connectionString)
        {
            Database = databaseName
        };
        return new MySqlConnection(builder.ConnectionString);
    }

    private static DatabaseOperationResult ExecuteWithConnection(
        string connectionString,
        string databaseName,
        MySqlConnection? existingConnection,
        Func<MySqlConnection, DatabaseOperationResult> action)
    {
        if (existingConnection != null)
        {
            return action(existingConnection);
        }

        using MySqlConnection connection = CreateDatabaseConnection(connectionString, databaseName);
        connection.Open();
        return action(connection);
    }

    private static MySqlCommand CreateCommand(
        string sql,
        MySqlConnection connection,
        MySqlTransaction? transaction,
        IReadOnlyList<MySqlParameter> parameters)
    {
        var command = new MySqlCommand(sql, connection, transaction);
        command.Parameters.AddRange(parameters.ToArray());
        return command;
    }

    private static void ValidateTargetDatabase(string databaseName)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);

    }

    private static void ValidateWritableDatabase(string databaseName)
    {
        if (MySqlSystemDatabases.Contains(databaseName))
        {
            throw new ArgumentException("Write operations against MySQL system databases are not allowed.", nameof(databaseName));
        }
    }

    private static Dictionary<string, ColumnSchema> BuildColumnLookup(IReadOnlyList<ColumnSchema> columns)
    {
        return columns.ToDictionary(column => column.ColumnName, StringComparer.OrdinalIgnoreCase);
    }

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

        var filters = new List<QueryFilter>(criteria.Count);
        foreach (KeyValuePair<string, object?> criterion in criteria)
        {
            object? normalized = JsonValueNormalizer.Normalize(criterion.Value);
            filters.Add(new QueryFilter
            {
                Column = criterion.Key,
                Operator = normalized is null or DBNull ? FilterOperator.IsNull : FilterOperator.Eq,
                Value = normalized
            });
        }

        return filters;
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

            object? normalizedValue = JsonValueNormalizer.Normalize(filter.Value);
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
                        object? normalizedItem = JsonValueNormalizer.Normalize(item);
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
        IReadOnlyDictionary<string, object?> suppliedValues,
        IReadOnlyDictionary<string, ColumnSchema> columnLookup,
        bool allowGenerated,
        bool allowAutoIncrementNull)
    {
        var values = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);

        foreach (KeyValuePair<string, object?> value in suppliedValues)
        {
            if (string.IsNullOrWhiteSpace(value.Key) || !columnLookup.TryGetValue(value.Key, out ColumnSchema? column))
            {
                throw new ArgumentException($"Column '{value.Key}' does not exist in the target table.");
            }

            if (!allowGenerated && column.IsComputed)
            {
                throw new ArgumentException($"Generated column '{column.ColumnName}' cannot be written directly.");
            }

            object? normalizedValue = JsonValueNormalizer.Normalize(value.Value);
            bool isNullValue = normalizedValue is null or DBNull;
            if (isNullValue &&
                !column.IsNullable &&
                !(allowAutoIncrementNull && column.IsIdentity) &&
                !column.IsComputed)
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
        StringBuilder commandText,
        ICollection<MySqlParameter> parameters,
        IReadOnlyList<ResolvedFilter> filters,
        ref int parameterIndex)
    {
        commandText.Append(" WHERE ");

        for (int i = 0; i < filters.Count; i++)
        {
            if (i > 0)
            {
                commandText.Append(" AND ");
            }

            ResolvedFilter filter = filters[i];
            commandText.Append(QuoteIdentifier(filter.ColumnName));

            switch (filter.Operator)
            {
                case FilterOperator.IsNull:
                    commandText.Append(" IS NULL");
                    break;
                case FilterOperator.IsNotNull:
                    commandText.Append(" IS NOT NULL");
                    break;
                case FilterOperator.In:
                    commandText.Append(" IN (");
                    for (int itemIndex = 0; itemIndex < filter.InValues!.Count; itemIndex++)
                    {
                        if (itemIndex > 0)
                        {
                            commandText.Append(", ");
                        }

                        string inParam = "@filter" + parameterIndex++;
                        commandText.Append(inParam);
                        parameters.Add(CreateParameter(inParam, filter.InValues[itemIndex]));
                    }
                    commandText.Append(')');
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
                    string paramName = "@filter" + parameterIndex++;
                    commandText.Append(sqlOperator).Append(paramName);
                    parameters.Add(CreateParameter(paramName, filter.Value));
                    break;
            }
        }
    }

    private static GeneratedSqlCommand BuildGeneratedSql(string sql, IReadOnlyList<MySqlParameter> parameters)
    {
        var parameterValues = new Dictionary<string, object?>(parameters.Count, StringComparer.OrdinalIgnoreCase);
        foreach (MySqlParameter parameter in parameters)
        {
            parameterValues[parameter.ParameterName] = parameter.Value == DBNull.Value ? null : parameter.Value;
        }

        return new GeneratedSqlCommand
        {
            Sql = sql,
            Parameters = parameterValues
        };
    }

    private static MySqlParameter CreateParameter(string name, object? value)
    {
        return new MySqlParameter(name, value ?? DBNull.Value);
    }

    private static string QuoteIdentifier(string identifier)
    {
        return "`" + identifier.Replace("`", "``", StringComparison.Ordinal) + "`";
    }

    private sealed record ResolvedFilter(
        string ColumnName,
        FilterOperator Operator,
        object? Value,
        List<object?>? InValues);
}
