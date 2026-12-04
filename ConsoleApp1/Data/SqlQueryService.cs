using System.Data.Common;
using System.Text;

namespace ConsoleApp1;

public sealed class SqlQueryService(EngineConfig config)
{
    private const int MaximumReturnedRows = 1000;
    private const int CommandTimeoutSeconds = 15;

    public EngineResult Execute(SqlQueryRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        try
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.Sql);
            DatabaseProvider provider = config.ResolveProvider(request.Connection);
            ValidateDatabase(request.DatabaseName);

            (string sql, Dictionary<string, object?> parameters) = PrepareQuery(request.Sql, request.Parameters);
            string connectionString = config.ResolveConnectionString(request.Connection);
            using DbConnection connection = ProviderConnectionFactory.CreateConnection(provider, connectionString, request.DatabaseName);
            connection.Open();
            if (provider == DatabaseProvider.MySql)
            {
                using DbCommand readOnlyCommand = connection.CreateCommand();
                readOnlyCommand.CommandText = "SET TRANSACTION READ ONLY";
                readOnlyCommand.ExecuteNonQuery();
            }

            using DbTransaction transaction = connection.BeginTransaction();
            if (provider == DatabaseProvider.PostgreSql)
            {
                using DbCommand readOnlyCommand = connection.CreateCommand();
                readOnlyCommand.Transaction = transaction;
                readOnlyCommand.CommandText = "SET TRANSACTION READ ONLY";
                readOnlyCommand.ExecuteNonQuery();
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

            var rows = new List<Dictionary<string, object?>>();
            bool truncated;
            using (DbDataReader reader = command.ExecuteReader())
            {
                while (rows.Count < MaximumReturnedRows && reader.Read())
                {
                    var row = new Dictionary<string, object?>(reader.FieldCount, StringComparer.OrdinalIgnoreCase);
                    for (int index = 0; index < reader.FieldCount; index++)
                    {
                        row[reader.GetName(index)] = reader.IsDBNull(index) ? null : reader.GetValue(index);
                    }

                    rows.Add(row);
                }

                truncated = rows.Count == MaximumReturnedRows && reader.Read();
            }

            transaction.Commit();
            return new EngineResult
            {
                Success = true,
                Operation = EngineOperation.Select,
                Rows = rows,
                AffectedRows = rows.Count,
                IsTruncated = truncated,
                GeneratedSql = new GeneratedSqlCommand
                {
                    Sql = sql,
                    Parameters = parameters
                }
            };
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
        {
            return EngineResult.Fail(EngineOperation.Select, ex.Message);
        }
    }

    private void ValidateDatabase(string databaseName)
    {
        if (config.AllowedDatabases.Count > 0 &&
            !config.AllowedDatabases.Contains(databaseName, StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException($"Database '{databaseName}' is not in the configured AllowedDatabases list.");
        }

    }

    private static (string Sql, Dictionary<string, object?> Parameters) PrepareQuery(
        string source,
        IReadOnlyDictionary<string, object?> suppliedParameters)
    {
        ArgumentNullException.ThrowIfNull(suppliedParameters);
        if (source.Length > 20_000)
        {
            throw new ArgumentException("SQL query cannot exceed 20,000 characters.", nameof(source));
        }

        string sql = source.Trim();
        if (sql.EndsWith(';'))
        {
            sql = sql[..^1].TrimEnd();
        }

        string firstKeyword = GetFirstKeyword(sql);
        if (!string.Equals(firstKeyword, "SELECT", StringComparison.OrdinalIgnoreCase))
        {
            throw new ArgumentException("Only SELECT queries are supported. Subqueries are allowed.", nameof(source));
        }

        var parameterLookup = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        foreach (KeyValuePair<string, object?> parameter in suppliedParameters)
        {
            if (!IsParameterName(parameter.Key))
            {
                throw new ArgumentException($"Invalid SQL parameter name '{parameter.Key}'. Use letters, digits, or underscores, starting with a letter or underscore.", nameof(suppliedParameters));
            }

            if (!parameterLookup.TryAdd(parameter.Key, parameter.Value))
            {
                throw new ArgumentException($"SQL parameter '{parameter.Key}' was provided more than once.", nameof(suppliedParameters));
            }
        }

        var translated = new StringBuilder(sql.Length);
        var referencedParameters = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var keywords = new List<string>();
        char quote = '\0';
        bool lineComment = false;
        bool blockComment = false;

        for (int index = 0; index < sql.Length; index++)
        {
            char current = sql[index];
            char next = index + 1 < sql.Length ? sql[index + 1] : '\0';

            if (lineComment)
            {
                translated.Append(current);
                if (current is '\r' or '\n') lineComment = false;
                continue;
            }

            if (blockComment)
            {
                translated.Append(current);
                if (current == '*' && next == '/')
                {
                    translated.Append(next);
                    index++;
                    blockComment = false;
                }
                continue;
            }

            if (quote != '\0')
            {
                translated.Append(current);
                if (current == '\\' && next != '\0')
                {
                    translated.Append(next);
                    index++;
                }
                else if (current == quote)
                {
                    if (next == quote)
                    {
                        translated.Append(next);
                        index++;
                    }
                    else
                    {
                        quote = '\0';
                    }
                }
                continue;
            }

            if (current == '-' && next == '-' || current == '#')
            {
                lineComment = true;
                translated.Append(current);
                continue;
            }

            if (current == '/' && next == '*')
            {
                blockComment = true;
                translated.Append(current).Append(next);
                index++;
                continue;
            }

            if (current is '\'' or '"' or '`')
            {
                quote = current;
                translated.Append(current);
                continue;
            }

            if (current == ';')
            {
                throw new ArgumentException("Only one SQL statement is allowed.", nameof(source));
            }

            if (current == ':' && next != ':' && next != '=' && IsIdentifierStart(next))
            {
                int end = index + 2;
                while (end < sql.Length && IsIdentifierPart(sql[end])) end++;
                string name = sql[(index + 1)..end];
                if (!parameterLookup.ContainsKey(name))
                {
                    throw new ArgumentException($"SQL parameter ':{name}' has no value.", nameof(suppliedParameters));
                }

                referencedParameters.Add(name);
                translated.Append('@').Append(name);
                index = end - 1;
                continue;
            }

            if (char.IsLetter(current) || current == '_')
            {
                int end = index + 1;
                while (end < sql.Length && (char.IsLetterOrDigit(sql[end]) || sql[end] == '_')) end++;
                keywords.Add(sql[index..end]);
                translated.Append(sql, index, end - index);
                index = end - 1;
                continue;
            }

            translated.Append(current);
        }

        if (quote != '\0' || blockComment)
        {
            throw new ArgumentException("The SQL query contains an unterminated quoted value or comment.", nameof(source));
        }

        if (keywords.Contains("INTO", StringComparer.OrdinalIgnoreCase))
        {
            throw new ArgumentException("SELECT INTO is not allowed in read-only queries.", nameof(source));
        }

        for (int index = 0; index < keywords.Count; index++)
        {
            if (string.Equals(keywords[index], "FOR", StringComparison.OrdinalIgnoreCase) &&
                index + 1 < keywords.Count &&
                string.Equals(keywords[index + 1], "UPDATE", StringComparison.OrdinalIgnoreCase))
            {
                throw new ArgumentException("Locking reads are not allowed in read-only queries.", nameof(source));
            }

            if (string.Equals(keywords[index], "LOCK", StringComparison.OrdinalIgnoreCase) &&
                index + 3 < keywords.Count &&
                string.Equals(keywords[index + 1], "IN", StringComparison.OrdinalIgnoreCase) &&
                string.Equals(keywords[index + 2], "SHARE", StringComparison.OrdinalIgnoreCase) &&
                string.Equals(keywords[index + 3], "MODE", StringComparison.OrdinalIgnoreCase))
            {
                throw new ArgumentException("Locking reads are not allowed in read-only queries.", nameof(source));
            }
        }

        string[] unusedParameters = parameterLookup.Keys
            .Except(referencedParameters, StringComparer.OrdinalIgnoreCase)
            .ToArray();
        if (unusedParameters.Length > 0)
        {
            throw new ArgumentException($"SQL parameter(s) not used in the query: {string.Join(", ", unusedParameters)}.", nameof(suppliedParameters));
        }

        return (translated.ToString(), parameterLookup);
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
}
