using MySql.Data.MySqlClient;

namespace ConsoleApp1;

internal sealed class InsertOperationHandler : IEngineOperationHandler
{
    private readonly DatabaseCrudService _crudService;

    public InsertOperationHandler(DatabaseCrudService crudService)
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
        IReadOnlyDictionary<string, object?> values = request.Values ?? new Dictionary<string, object?>();
        DatabaseOperationResult result = _crudService.Insert(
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
