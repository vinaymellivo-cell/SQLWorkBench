using System.Text.Json;
using System.Text.Json.Serialization;

namespace ConsoleApp1;

public static class CliRequestParser
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        ReadCommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public static CliParseResult Parse(string[] args)
    {
        ArgumentNullException.ThrowIfNull(args);

        string? configPath = null;
        string? requestFile = null;
        string? batchFile = null;
        string? connectionName = null;
        string? databaseName = null;
        string? tableName = null;
        string? columnName = null;
        EngineOperation? operation = null;
        List<string>? columns = null;
        Dictionary<string, object?>? values = null;
        Dictionary<string, object?>? criteria = null;
        List<QueryFilter>? filters = null;
        List<OrderByClause>? orderBy = null;
        int? limit = null;
        int? offset = null;
        bool? dryRun = null;
        bool? includeSystem = null;
        bool? transactionalOverride = null;
        var outputFormat = OutputFormat.Text;

        for (int i = 0; i < args.Length; i++)
        {
            string flag = args[i];
            switch (flag.ToLowerInvariant())
            {
                case "--help":
                case "-h":
                    return new CliParseResult { ShowHelp = true };

                case "--dry-run":
                    dryRun = true;
                    break;

                case "--include-system":
                    includeSystem = true;
                    break;

                case "--no-transaction":
                    transactionalOverride = false;
                    break;

                case "--config":
                    configPath = ReadValue(args, ref i, flag);
                    break;

                case "--request":
                case "-r":
                    requestFile = ReadValue(args, ref i, flag);
                    break;

                case "--batch":
                case "-b":
                    batchFile = ReadValue(args, ref i, flag);
                    break;

                case "--connection":
                    connectionName = ReadValue(args, ref i, flag);
                    break;

                case "--db":
                    databaseName = ReadValue(args, ref i, flag);
                    break;

                case "--table":
                    tableName = ReadValue(args, ref i, flag);
                    break;

                case "--column":
                    columnName = ReadValue(args, ref i, flag);
                    break;

                case "--op":
                    string opRaw = ReadValue(args, ref i, flag);
                    if (!Enum.TryParse(opRaw, ignoreCase: true, out EngineOperation parsedOp))
                    {
                        throw new ArgumentException(
                            $"Invalid operation '{opRaw}'. Valid values: {string.Join(", ", Enum.GetNames<EngineOperation>())}.");
                    }
                    operation = parsedOp;
                    break;

                case "--columns":
                    columns = ReadValue(args, ref i, flag)
                        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                        .ToList();
                    break;

                case "--values":
                    values = ParseJson<Dictionary<string, object?>>(ReadValue(args, ref i, flag), flag);
                    break;

                case "--criteria":
                    criteria = ParseJson<Dictionary<string, object?>>(ReadValue(args, ref i, flag), flag);
                    break;

                case "--filters":
                    filters = ParseJson<List<QueryFilter>>(ReadValue(args, ref i, flag), flag);
                    break;

                case "--order-by":
                    orderBy = ParseOrderBy(ReadValue(args, ref i, flag));
                    break;

                case "--limit":
                    limit = ParseInt(ReadValue(args, ref i, flag), flag);
                    break;

                case "--offset":
                    offset = ParseInt(ReadValue(args, ref i, flag), flag);
                    break;

                case "--format":
                    string formatRaw = ReadValue(args, ref i, flag);
                    if (!Enum.TryParse(formatRaw, ignoreCase: true, out OutputFormat parsedFormat))
                    {
                        throw new ArgumentException($"Invalid format '{formatRaw}'. Valid values: Text, Json.");
                    }
                    outputFormat = parsedFormat;
                    break;

                default:
                    throw new ArgumentException($"Unknown argument '{flag}'. Run with --help to see supported options.");
            }
        }

        if (!string.IsNullOrWhiteSpace(requestFile) && !string.IsNullOrWhiteSpace(batchFile))
        {
            throw new ArgumentException("Specify either --request or --batch, not both.");
        }

        if (!string.IsNullOrWhiteSpace(batchFile))
        {
            BatchJobRequest batch = LoadBatchFile(batchFile);
            if (transactionalOverride.HasValue)
            {
                batch.Transactional = transactionalOverride.Value;
            }

            foreach (EngineRequest item in batch.Requests)
            {
                ApplyOverrides(item, connectionName, databaseName, tableName, columnName, operation, dryRun, includeSystem);
            }

            return new CliParseResult
            {
                ConfigPath = configPath,
                OutputFormat = outputFormat,
                BatchRequest = batch
            };
        }

        EngineRequest request = !string.IsNullOrWhiteSpace(requestFile)
            ? LoadRequestFile(requestFile)
            : new EngineRequest { Operation = EngineOperation.Refresh };

        ApplyOverrides(
            request,
            connectionName,
            databaseName,
            tableName,
            columnName,
            operation,
            dryRun,
            includeSystem,
            columns,
            values,
            criteria,
            filters,
            orderBy,
            limit,
            offset);

        return new CliParseResult
        {
            ConfigPath = configPath,
            OutputFormat = outputFormat,
            SingleRequest = request
        };
    }

    public static string GetHelpText() => """
        Configurable Multi-Provider Database Schema & Data Engine (MySQL, PostgreSQL, SQL Server)

        Usage:
          ConsoleApp1 [options]

        Configuration & Mode:
          ConsoleApp1 --web [--config <path>]  Start local browser UI at http://127.0.0.1:5080
          --config <path>          Path to config JSON (default: appsettings.json + appsettings.Local.json)
          --connection <name>      Named connection from config (or CONSOLEAPP_CONNECTION_STRING env var)
          --request, -r <file>     Execute a single EngineRequest from a JSON file
          --batch, -b <file>       Execute a batch of EngineRequests from a JSON file
          --no-transaction         Disable single-transaction wrapping for --batch
          --format <text|json>     Output format (default: text)
          --help, -h               Show this help message

        Operation & Target:
          --op <operation>         Inspect | Refresh | Select | Insert | Update | Delete (default: Refresh)
          --db <name>              Target database name
          --table <name>           Target table name
          --column <name>          Target column name (for Inspect/Refresh)
          --dry-run                Preview generated SQL without writing changes or saving snapshots
          --include-system         Include system databases on server-level Inspect/Refresh

        Query & Mutation Parameters:
          --columns <c1,c2>        Comma-separated columns for Select
          --values <json|@file>    JSON object (or @file.json) of column values for Insert/Update
          --criteria <json|@file>  JSON object (or @file.json) of equality/null criteria
          --filters <json|@file>   JSON array (or @file.json) of {column, operator, value} filters
          --order-by <c1[:desc]>   Comma-separated sort columns (e.g. last_name:asc,actor_id:desc)
          --limit <n>              Max rows for Select
          --offset <n>             Row offset for Select (requires --limit or DefaultSelectLimit)

        Examples (Windows cmd.exe):
          ConsoleApp1 --db sakila --table actor
          ConsoleApp1 --op select --db sakila --table actor --columns actor_id,first_name --limit 5
          ConsoleApp1 --op insert --db sakila --table actor --values "{\"first_name\":\"TEST\",\"last_name\":\"USER\"}" --dry-run
          ConsoleApp1 --op delete --db sakila --table actor --criteria "{\"actor_id\":999}" --dry-run
          ConsoleApp1 --request job.json --format json
        """;

    private static EngineRequest LoadRequestFile(string path)
    {
        string fullPath = Path.GetFullPath(path);
        if (!File.Exists(fullPath))
        {
            throw new FileNotFoundException($"Request file not found: '{fullPath}'.", fullPath);
        }

        string json = File.ReadAllText(fullPath);
        return JsonSerializer.Deserialize<EngineRequest>(json, JsonOptions)
            ?? throw new InvalidDataException($"Request file '{fullPath}' is empty or invalid.");
    }

    private static BatchJobRequest LoadBatchFile(string path)
    {
        string fullPath = Path.GetFullPath(path);
        if (!File.Exists(fullPath))
        {
            throw new FileNotFoundException($"Batch file not found: '{fullPath}'.", fullPath);
        }

        string json = File.ReadAllText(fullPath);
        using JsonDocument document = JsonDocument.Parse(json, new JsonDocumentOptions
        {
            CommentHandling = JsonCommentHandling.Skip,
            AllowTrailingCommas = true
        });

        if (document.RootElement.ValueKind == JsonValueKind.Array)
        {
            List<EngineRequest> requests = document.RootElement.Deserialize<List<EngineRequest>>(JsonOptions)
                ?? throw new InvalidDataException($"Batch file '{fullPath}' is empty or invalid.");
            return new BatchJobRequest { Requests = requests };
        }

        return document.RootElement.Deserialize<BatchJobRequest>(JsonOptions)
            ?? throw new InvalidDataException($"Batch file '{fullPath}' is empty or invalid.");
    }

    private static void ApplyOverrides(
        EngineRequest target,
        string? connectionName,
        string? databaseName,
        string? tableName,
        string? columnName,
        EngineOperation? operation,
        bool? dryRun,
        bool? includeSystem,
        List<string>? columns = null,
        Dictionary<string, object?>? values = null,
        Dictionary<string, object?>? criteria = null,
        List<QueryFilter>? filters = null,
        List<OrderByClause>? orderBy = null,
        int? limit = null,
        int? offset = null)
    {
        if (!string.IsNullOrWhiteSpace(connectionName)) target.Connection = connectionName;
        if (!string.IsNullOrWhiteSpace(databaseName)) target.DatabaseName = databaseName;
        if (!string.IsNullOrWhiteSpace(tableName)) target.TableName = tableName;
        if (!string.IsNullOrWhiteSpace(columnName)) target.ColumnName = columnName;
        if (operation.HasValue) target.Operation = operation.Value;
        if (dryRun.HasValue) target.DryRun = dryRun.Value;
        if (includeSystem.HasValue) target.IncludeSystemDatabases = includeSystem.Value;
        if (columns != null) target.Columns = columns;
        if (values != null) target.Values = values;
        if (criteria != null) target.Criteria = criteria;
        if (filters != null) target.Filters = filters;
        if (orderBy != null) target.OrderBy = orderBy;
        if (limit.HasValue) target.Limit = limit;
        if (offset.HasValue) target.Offset = offset;
    }

    private static string ReadValue(string[] args, ref int index, string flag)
    {
        if (index + 1 >= args.Length)
        {
            throw new ArgumentException($"Missing value for '{flag}'.");
        }

        return args[++index];
    }

    private static T ParseJson<T>(string rawJson, string flag)
    {
        string json = rawJson;
        if (rawJson.StartsWith('@') && rawJson.Length > 1)
        {
            string fullPath = Path.GetFullPath(rawJson[1..]);
            if (!File.Exists(fullPath))
            {
                throw new FileNotFoundException($"JSON file for '{flag}' was not found: '{fullPath}'.", fullPath);
            }

            json = File.ReadAllText(fullPath);
        }

        try
        {
            return JsonSerializer.Deserialize<T>(json, JsonOptions)
                ?? throw new ArgumentException($"Value for '{flag}' cannot be null.");
        }
        catch (JsonException ex)
        {
            throw new ArgumentException($"Invalid JSON for '{flag}': {ex.Message}", ex);
        }
    }

    private static List<OrderByClause> ParseOrderBy(string raw)
    {
        var clauses = new List<OrderByClause>();
        foreach (string part in raw.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            string[] segments = part.Split(':', StringSplitOptions.TrimEntries);
            if (segments.Length > 2 || string.IsNullOrWhiteSpace(segments[0]))
            {
                throw new ArgumentException($"Invalid --order-by segment '{part}'. Expected 'column' or 'column:asc|desc'.");
            }

            bool descending = false;
            if (segments.Length == 2)
            {
                if (string.Equals(segments[1], "desc", StringComparison.OrdinalIgnoreCase))
                {
                    descending = true;
                }
                else if (!string.Equals(segments[1], "asc", StringComparison.OrdinalIgnoreCase))
                {
                    throw new ArgumentException($"Invalid sort direction '{segments[1]}' in --order-by. Use 'asc' or 'desc'.");
                }
            }

            clauses.Add(new OrderByClause { Column = segments[0], Descending = descending });
        }

        return clauses;
    }

    private static int ParseInt(string raw, string flag)
    {
        if (!int.TryParse(raw, out int value))
        {
            throw new ArgumentException($"Invalid integer value '{raw}' for '{flag}'.");
        }

        return value;
    }
}
