using MySql.Data.MySqlClient;

namespace ConsoleApp1;

internal interface IEngineOperationHandler
{
    EngineResult Handle(
        EngineRequest request,
        string connectionString,
        string? databaseName,
        MySqlConnection? existingConnection,
        MySqlTransaction? transaction);
}
