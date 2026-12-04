using MySql.Data.MySqlClient;

namespace ConsoleApp1;

internal sealed class DeleteOperationHandler : IEngineOperationHandler
{
    private readonly DatabaseCrudService _crudService;

    public DeleteOperationHandler(DatabaseCrudService crudService)
    {
        _crudService = crudService;
    }

    public EngineResult Handle(
        EngineRequest request,
        string connectionString,
        string? databaseName,
        MySqlConnection? existingConnection,
        MySqlTransaction? transaction)
    {
        DatabaseOperationResult result = _crudService.Delete(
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
