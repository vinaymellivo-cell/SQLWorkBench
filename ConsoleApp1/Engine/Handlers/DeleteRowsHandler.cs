using System.Data.Common;

namespace ConsoleApp1;

/// <summary>
/// Handles Delete row operations across all supported database providers.
/// </summary>
internal sealed class DeleteRowsHandler(TableDataService tableDataService) : IEngineOperationHandler
{
    public EngineResult Handle(
        EngineRequest request,
        DatabaseProvider provider,
        string connectionString,
        string? databaseName,
        DbConnection? existingConnection,
        DbTransaction? transaction)
    {
        DatabaseOperationResult result = tableDataService.DeleteRows(
            provider,
            connectionString,
            databaseName!,
            request.TableName!,
            DatabaseEngine.MergeFilters(request),
            request.DryRun,
            existingConnection,
            transaction);

        return new EngineResult
        {
            Success = true,
            Operation = EngineOperation.Delete,
            DryRun = request.DryRun,
            AffectedRows = result.AffectedRows,
            GeneratedSql = result.GeneratedSql
        };
    }
}
