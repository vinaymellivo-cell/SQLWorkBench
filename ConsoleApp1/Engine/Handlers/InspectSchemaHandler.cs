using System.Data.Common;

namespace ConsoleApp1;

/// <summary>
/// Handles Inspect and Refresh schema operations across all supported database providers.
/// </summary>
internal sealed class InspectSchemaHandler(
    SchemaReader schemaReader,
    ISchemaCache schemaCache,
    EngineConfig config,
    bool saveSnapshot) : IEngineOperationHandler
{
    public EngineResult Handle(
        EngineRequest request,
        DatabaseProvider provider,
        string connectionString,
        string? databaseName,
        DbConnection? existingConnection,
        DbTransaction? transaction)
    {
        bool save = saveSnapshot && !request.DryRun;
        string connectionKey = !string.IsNullOrWhiteSpace(request.Connection)
            ? request.Connection
            : (!string.IsNullOrWhiteSpace(config.DefaultConnection) ? config.DefaultConnection : provider.ToString());

        if (!string.IsNullOrWhiteSpace(request.ColumnName))
        {
            if (string.IsNullOrWhiteSpace(databaseName) || string.IsNullOrWhiteSpace(request.TableName))
            {
                throw new ArgumentException("Both DatabaseName and TableName are required when ColumnName is specified.");
            }

            if (!save)
            {
                ColumnSchema column = schemaReader.ReadColumn(
                    provider, connectionString, databaseName, request.TableName, request.ColumnName);
                return InspectResult(request, column);
            }

            SchemaRefreshResult<ColumnSchema> refresh = schemaReader.SaveColumnSnapshot(
                provider, connectionString, databaseName, request.TableName, request.ColumnName, connectionKey);
            schemaCache.ClearCache(provider, databaseName, request.TableName);
            return RefreshResult(refresh.Current, refresh.SnapshotPath, refresh.HasChanges, refresh.IsInitialBaseline);
        }

        if (!string.IsNullOrWhiteSpace(request.TableName))
        {
            if (!save)
            {
                TableSchema table = schemaReader.ReadTable(
                    provider, connectionString, databaseName!, request.TableName);
                return InspectResult(request, table);
            }

            SchemaRefreshResult<TableSchema> refresh = schemaReader.SaveTableSnapshot(
                provider, connectionString, databaseName!, request.TableName, connectionKey);
            schemaCache.ClearCache(provider, databaseName, refresh.Current.TableName);
            return RefreshResult(refresh.Current, refresh.SnapshotPath, refresh.HasChanges, refresh.IsInitialBaseline);
        }

        if (!string.IsNullOrWhiteSpace(databaseName))
        {
            if (!save)
            {
                DatabaseSchema database = schemaReader.ReadDatabase(provider, connectionString, databaseName);
                return InspectResult(request, database);
            }

            SchemaRefreshResult<DatabaseSchema> refresh = schemaReader.SaveDatabaseSnapshot(
                provider, connectionString, databaseName, connectionKey);
            schemaCache.ClearCache(provider, refresh.Current.DatabaseName);
            return RefreshResult(refresh.Current, refresh.SnapshotPath, refresh.HasChanges, refresh.IsInitialBaseline);
        }

        if (!save)
        {
            DatabaseServer server = schemaReader.ReadAllDatabases(
                provider, connectionString, request.IncludeSystemDatabases, config.AllowedDatabases);
            return InspectResult(request, server);
        }

        SchemaRefreshResult<DatabaseServer> serverRefresh = schemaReader.SaveServerSnapshot(
            provider, connectionString, request.IncludeSystemDatabases, config.AllowedDatabases, connectionKey);
        schemaCache.ClearCache(provider);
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
