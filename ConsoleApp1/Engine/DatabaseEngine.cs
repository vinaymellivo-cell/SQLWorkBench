using System.Text.Json;
using MySql.Data.MySqlClient;

namespace ConsoleApp1;

public sealed class DatabaseEngine
{
    private readonly EngineConfig _config;
    private readonly DatabaseInventoryService _inventoryService;
    private readonly ISchemaMetadataProvider _metadataProvider;
    private readonly DatabaseCrudService _crudService;
    private readonly IReadOnlyDictionary<EngineOperation, IEngineOperationHandler> _handlers;

    public DatabaseEngine(
        EngineConfig config,
        DatabaseInventoryService? inventoryService = null,
        ISchemaMetadataProvider? metadataProvider = null,
        DatabaseCrudService? crudService = null)
    {
        _config = config ?? throw new ArgumentNullException(nameof(config));
        _inventoryService = inventoryService ?? new DatabaseInventoryService(
            _config.GetSnapshotDirectory(),
            _config.SnapshotFileName);
        _metadataProvider = metadataProvider ?? new CachedSchemaMetadataProvider(
            _inventoryService,
            _config.MetadataCacheMode);
        _crudService = crudService ?? new DatabaseCrudService(_metadataProvider);

        _handlers = new Dictionary<EngineOperation, IEngineOperationHandler>
        {
            [EngineOperation.Inspect] = new SchemaOperationHandler(_inventoryService, _metadataProvider, saveSnapshot: false),
            [EngineOperation.Refresh] = new SchemaOperationHandler(_inventoryService, _metadataProvider, saveSnapshot: true),
            [EngineOperation.Select] = new SelectOperationHandler(_crudService, _config),
            [EngineOperation.Insert] = new InsertOperationHandler(_crudService),
            [EngineOperation.Update] = new UpdateOperationHandler(_crudService),
            [EngineOperation.Delete] = new DeleteOperationHandler(_crudService)
        };
    }

    public EngineResult Execute(EngineRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        try
        {
            PreparedRequest prepared = PrepareAndValidate(request);
            return Dispatch(prepared, existingConnection: null, transaction: null);
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return EngineResult.Fail(request.Operation, ex.Message, request.DryRun);
        }
    }

    public IReadOnlyList<EngineResult> ExecuteBatch(
        IReadOnlyList<EngineRequest> requests,
        bool transactional = true)
    {
        ArgumentNullException.ThrowIfNull(requests);
        if (requests.Count == 0)
        {
            throw new ArgumentException("At least one request is required for batch execution.", nameof(requests));
        }

        if (!transactional || requests.All(request => request.DryRun))
        {
            var results = new List<EngineResult>(requests.Count);
            foreach (EngineRequest request in requests)
            {
                EngineResult result = Execute(request);
                results.Add(result);
                if (!result.Success)
                {
                    break;
                }
            }

            return results;
        }

        List<PreparedRequest> prepared = new(requests.Count);
        try
        {
            foreach (EngineRequest request in requests)
            {
                if (request.DryRun)
                {
                    throw new InvalidOperationException("Cannot mix DryRun and live operations inside a transactional batch.");
                }

                if (request.Operation is EngineOperation.Inspect or EngineOperation.Refresh)
                {
                    throw new InvalidOperationException("Schema Inspect/Refresh operations cannot run inside a transactional CRUD batch.");
                }

                prepared.Add(PrepareAndValidate(request));
            }
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return [EngineResult.Fail(requests[prepared.Count].Operation, ex.Message)];
        }

        string connectionString = prepared[0].ConnectionString;
        string databaseName = prepared[0].DatabaseName
            ?? throw new ArgumentException("DatabaseName is required for transactional batch execution.");

        for (int i = 1; i < prepared.Count; i++)
        {
            if (!string.Equals(prepared[i].ConnectionString, connectionString, StringComparison.Ordinal) ||
                !string.Equals(prepared[i].DatabaseName, databaseName, StringComparison.OrdinalIgnoreCase))
            {
                return
                [
                    EngineResult.Fail(
                        prepared[i].Request.Operation,
                        "All operations in a transactional batch must target the same connection and database.")
                ];
            }
        }

        var batchResults = new List<EngineResult>(prepared.Count);
        using MySqlConnection connection = DatabaseCrudService.CreateDatabaseConnection(connectionString, databaseName);
        connection.Open();
        using MySqlTransaction transaction = connection.BeginTransaction();

        foreach (PreparedRequest item in prepared)
        {
            try
            {
                batchResults.Add(Dispatch(item, connection, transaction));
            }
            catch (Exception ex) when (IsExpectedExecutionException(ex))
            {
                transaction.Rollback();
                batchResults.Add(EngineResult.Fail(item.Request.Operation, ex.Message, item.Request.DryRun));
                return batchResults;
            }
        }

        transaction.Commit();
        return batchResults;
    }

    internal static List<QueryFilter> MergeFilters(EngineRequest request)
    {
        var merged = new List<QueryFilter>();
        if (request.Criteria != null)
        {
            foreach (KeyValuePair<string, object?> criterion in request.Criteria)
            {
                object? normalized = JsonValueNormalizer.Normalize(criterion.Value);
                merged.Add(new QueryFilter
                {
                    Column = criterion.Key,
                    Operator = normalized is null or DBNull ? FilterOperator.IsNull : FilterOperator.Eq,
                    Value = normalized
                });
            }
        }

        if (request.Filters != null)
        {
            merged.AddRange(request.Filters);
        }

        return merged;
    }

    private PreparedRequest PrepareAndValidate(EngineRequest request)
    {
        string connectionString = _config.ResolveConnectionString(request.Connection);
        string? databaseName = ResolveDatabaseName(request, connectionString);

        if (IsWriteOperation(request.Operation) && !_config.AllowWriteOperations && !request.DryRun)
        {
            throw new InvalidOperationException(
                "Write operations are disabled by configuration (AllowWriteOperations = false). Enable it in configuration or set DryRun = true.");
        }

        if (!string.IsNullOrWhiteSpace(databaseName))
        {
            ValidateDatabasePolicy(request, databaseName);
        }
        else if (IsCrudOperation(request.Operation) || !string.IsNullOrWhiteSpace(request.TableName))
        {
            throw new ArgumentException("DatabaseName (or a default database in the connection string) is required.");
        }

        if (IsCrudOperation(request.Operation) && string.IsNullOrWhiteSpace(request.TableName))
        {
            throw new ArgumentException($"TableName is required for '{request.Operation}' operations.");
        }

        if (!_handlers.ContainsKey(request.Operation))
        {
            throw new ArgumentOutOfRangeException(nameof(request), request.Operation, "Unsupported engine operation.");
        }

        return new PreparedRequest(request, connectionString, databaseName);
    }

    private EngineResult Dispatch(
        PreparedRequest prepared,
        MySqlConnection? existingConnection,
        MySqlTransaction? transaction)
    {
        IEngineOperationHandler handler = _handlers[prepared.Request.Operation];
        return handler.Handle(prepared.Request, prepared.ConnectionString, prepared.DatabaseName, existingConnection, transaction);
    }

    private void ValidateDatabasePolicy(EngineRequest request, string databaseName)
    {
        if (_config.AllowedDatabases.Count > 0 &&
            !_config.AllowedDatabases.Contains(databaseName, StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                $"Database '{databaseName}' is not in the configured AllowedDatabases list.");
        }


    }

    private static string? ResolveDatabaseName(EngineRequest request, string connectionString)
    {
        if (!string.IsNullOrWhiteSpace(request.DatabaseName))
        {
            return request.DatabaseName;
        }

        if (IsCrudOperation(request.Operation) || !string.IsNullOrWhiteSpace(request.TableName))
        {
            string? defaultDatabase = new MySqlConnectionStringBuilder(connectionString).Database;
            return string.IsNullOrWhiteSpace(defaultDatabase) ? null : defaultDatabase;
        }

        return null;
    }

    private static bool IsCrudOperation(EngineOperation operation) =>
        operation is EngineOperation.Select or EngineOperation.Insert or EngineOperation.Update or EngineOperation.Delete;

    private static bool IsWriteOperation(EngineOperation operation) =>
        operation is EngineOperation.Insert or EngineOperation.Update or EngineOperation.Delete;

    private static bool IsExpectedExecutionException(Exception ex) =>
        ex is ArgumentException
            or InvalidOperationException
            or InvalidDataException
            or FileNotFoundException
            or MySqlException
            or JsonException;

    private sealed record PreparedRequest(EngineRequest Request, string ConnectionString, string? DatabaseName);
}
