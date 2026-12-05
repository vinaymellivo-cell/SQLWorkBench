using System.Data.Common;

namespace ConsoleApp1;

/// <summary>
/// Handles Insert row operations across all supported database providers.
/// </summary>
internal sealed class InsertRowHandler(TableDataService tableDataService) : IEngineOperationHandler
{
    public EngineResult Handle(
        EngineRequest request,
        DatabaseProvider provider,
        string connectionString,
        string? databaseName,
        DbConnection? existingConnection,
        DbTransaction? transaction)
    {
        IReadOnlyDictionary<string, object?> values = request.Values ?? new Dictionary<string, object?>();
        DatabaseOperationResult result = tableDataService.InsertRow(
            provider,
            connectionString,
            databaseName!,
            request.TableName!,
            values,
            request.DryRun,
            existingConnection,
            transaction);

        return new EngineResult
        {
            Success = true,
            Operation = EngineOperation.Insert,
            DryRun = request.DryRun,
            AffectedRows = result.AffectedRows,
            InsertedId = result.InsertedId,
            GeneratedSql = result.GeneratedSql
        };
    }
}
