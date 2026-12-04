using MySql.Data.MySqlClient;

namespace ConsoleApp1;

internal sealed class UpdateOperationHandler(DatabaseCrudService crudService) : IEngineOperationHandler
{
    public EngineResult Handle(
        EngineRequest request,
        string connectionString,
        string? databaseName,
        MySqlConnection? existingConnection,
        MySqlTransaction? transaction)
    {
        IReadOnlyDictionary<string, object?> values = request.Values
            ?? throw new ArgumentException("Values are required for update operations.");
        DatabaseOperationResult result = crudService.Update(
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
