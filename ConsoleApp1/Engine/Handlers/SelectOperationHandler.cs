using MySql.Data.MySqlClient;

namespace ConsoleApp1;

internal sealed class SelectOperationHandler(DatabaseCrudService crudService, EngineConfig config) : IEngineOperationHandler
{
    public EngineResult Handle(
        EngineRequest request,
        string connectionString,
        string? databaseName,
        MySqlConnection? existingConnection,
        MySqlTransaction? transaction)
    {
        int? limit = request.Limit ?? config.DefaultSelectLimit;
        DatabaseOperationResult result = crudService.Select(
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
