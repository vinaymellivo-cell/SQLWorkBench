using System.Data.Common;

namespace ConsoleApp1;

/// <summary>
/// Handles Select row queries across all supported database providers.
/// </summary>
internal sealed class ReadRowsHandler(TableDataService tableDataService, EngineConfig config) : IEngineOperationHandler
{
    public EngineResult Handle(
        EngineRequest request,
        DatabaseProvider provider,
        string connectionString,
        string? databaseName,
        DbConnection? existingConnection,
        DbTransaction? transaction)
    {
        int? limit = request.Limit ?? config.DefaultSelectLimit;
        DatabaseOperationResult result = tableDataService.ReadRows(
            provider,
            connectionString,
            databaseName!,
            request.TableName!,
            request.Columns,
            DatabaseEngine.MergeFilters(request),
            request.OrderBy,
            limit,
            request.Offset,
            request.DryRun,
            existingConnection,
            transaction);

        return new EngineResult
        {
            Success = true,
            Operation = EngineOperation.Select,
            DryRun = request.DryRun,
            AffectedRows = result.AffectedRows,
            Rows = result.Rows,
            GeneratedSql = result.GeneratedSql
        };
    }
}
