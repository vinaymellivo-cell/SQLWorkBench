using System.Data.Common;

namespace ConsoleApp1;

/// <summary>
/// Executes a single engine operation against any supported database provider.
/// </summary>
internal interface IEngineOperationHandler
{
    EngineResult Handle(
        EngineRequest request,
        DatabaseProvider provider,
        string connectionString,
        string? databaseName,
        DbConnection? existingConnection,
        DbTransaction? transaction);
}
