using System.Data.Common;

namespace ConsoleApp1;

/// <summary>
/// Handles Update row operations across all supported database providers.
/// </summary>
internal sealed class UpdateRowsHandler(TableDataService tableDataService) : IEngineOperationHandler
{
    public EngineResult Handle(
        EngineRequest request,
        DatabaseProvider provider,
        string connectionString,
        string? databaseName,
        DbConnection? existingConnection,
        DbTransaction? transaction)
    {
        IReadOnlyDictionary<string, object?> values = request.Values
            ?? throw new ArgumentException("Values are required for update operations.");
        DatabaseOperationResult result = tableDataService.UpdateRows(
            provider,
            connectionString,
            databaseName!,
            request.TableName!,
            values,
            DatabaseEngine.MergeFilters(request),
            request.DryRun,
            existingConnection,
            transaction);

        return new EngineResult
        {
            Success = true,
            Operation = EngineOperation.Update,
            DryRun = request.DryRun,
            AffectedRows = result.AffectedRows,
            GeneratedSql = result.GeneratedSql
        };
    }
}
