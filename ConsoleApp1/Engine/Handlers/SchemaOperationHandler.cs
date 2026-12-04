using MySql.Data.MySqlClient;

namespace ConsoleApp1;

internal sealed class SchemaOperationHandler : IEngineOperationHandler
{
    private readonly DatabaseInventoryService _inventoryService;
    private readonly ISchemaMetadataProvider _metadataProvider;
    private readonly bool _saveSnapshot;

    public SchemaOperationHandler(
        DatabaseInventoryService inventoryService,
        ISchemaMetadataProvider metadataProvider,
        bool saveSnapshot)
    {
        _inventoryService = inventoryService;
        _metadataProvider = metadataProvider;
        _saveSnapshot = saveSnapshot;
    }

    public EngineResult Handle(
        EngineRequest request,
        string connectionString,
        string? databaseName,
        MySqlConnection? existingConnection,
        MySqlTransaction? transaction)
    {
        bool save = _saveSnapshot && !request.DryRun;

        if (!string.IsNullOrWhiteSpace(request.ColumnName))
        {
            if (string.IsNullOrWhiteSpace(databaseName) || string.IsNullOrWhiteSpace(request.TableName))
            {
                throw new ArgumentException("Both DatabaseName and TableName are required when ColumnName is specified.");
            }

            if (!save)
            {
                ColumnSchema column = _inventoryService.CaptureColumn(
                    connectionString, databaseName, request.TableName, request.ColumnName);
                return InspectResult(request, column);
            }

            SchemaRefreshResult<ColumnSchema> refresh = _inventoryService.Refresh(
                connectionString, databaseName, request.TableName, request.ColumnName);
            _metadataProvider.Invalidate(databaseName, request.TableName);
            return RefreshResult(refresh.Current, refresh.SnapshotPath, refresh.HasChanges, refresh.IsInitialBaseline);
        }

        if (!string.IsNullOrWhiteSpace(request.TableName))
        {
            if (!save)
            {
                TableSchema table = _inventoryService.CaptureTable(
                    connectionString, databaseName!, request.TableName);
                return InspectResult(request, table);
            }

            SchemaRefreshResult<TableSchema> refresh = _inventoryService.Refresh(
                connectionString, databaseName!, request.TableName);
            _metadataProvider.Invalidate(databaseName, refresh.Current.TableName);
            return RefreshResult(refresh.Current, refresh.SnapshotPath, refresh.HasChanges, refresh.IsInitialBaseline);
        }

        if (!string.IsNullOrWhiteSpace(databaseName))
        {
            if (!save)
            {
                DatabaseSchema database = _inventoryService.CaptureDatabase(connectionString, databaseName);
                return InspectResult(request, database);
            }

            SchemaRefreshResult<DatabaseSchema> refresh = _inventoryService.Refresh(connectionString, databaseName);
            _metadataProvider.Invalidate(refresh.Current.DatabaseName);
            return RefreshResult(refresh.Current, refresh.SnapshotPath, refresh.HasChanges, refresh.IsInitialBaseline);
        }

        if (!save)
        {
            DatabaseServer server = _inventoryService.Capture(connectionString, request.IncludeSystemDatabases);
            return InspectResult(request, server);
        }

        SchemaRefreshResult<DatabaseServer> serverRefresh = _inventoryService.Refresh(
            connectionString, request.IncludeSystemDatabases);
        _metadataProvider.Invalidate();
        return RefreshResult(
            serverRefresh.Current,
            serverRefresh.SnapshotPath,
            serverRefresh.HasChanges,
            serverRefresh.IsInitialBaseline);
    }

    private static EngineResult InspectResult(EngineRequest request, object schema) => new()
    {
        Success = true,
        Operation = request.Operation,
        DryRun = request.DryRun,
        Schema = schema
    };

    private static EngineResult RefreshResult(
        object schema,
        string snapshotPath,
        bool hasChanges,
        bool isInitialBaseline) => new()
    {
        Success = true,
        Operation = EngineOperation.Refresh,
        DryRun = false,
        Schema = schema,
        SnapshotPath = snapshotPath,
        HasChanges = hasChanges,
        IsInitialBaseline = isInitialBaseline
    };
}
