using System.Data.Common;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Http.Json;

namespace ConsoleApp1;

internal static class DatabaseWebHost
{
    public static async Task RunAsync(string[] args)
    {
        string? configPath = null;
        for (int index = 0; index < args.Length; index++)
        {
            if (string.Equals(args[index], "--config", StringComparison.OrdinalIgnoreCase))
            {
                if (index + 1 >= args.Length || string.IsNullOrWhiteSpace(args[index + 1]))
                {
                    throw new ArgumentException("A configuration path must follow --config.");
                }

                configPath = args[++index];
            }
            else
            {
                throw new ArgumentException($"Unknown web option '{args[index]}'. Supported option: --config <path>.");
            }
        }

        EngineConfig config = EngineConfigLoader.Load(configPath);
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            Args = [],
            ContentRootPath = AppContext.BaseDirectory,
            WebRootPath = "wwwroot"
        });
        builder.WebHost.UseUrls("http://127.0.0.1:5080");
        builder.Services.Configure<JsonOptions>(options =>
            options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

        var app = builder.Build();
        var engine = new DatabaseEngine(config);
        var sqlRunner = new ReadOnlySqlRunner(config);

        app.UseDefaultFiles();
        app.UseStaticFiles();
        app.MapGet("/api/config", () =>
        {
            return Results.Ok(new
            {
                config.AllowWriteOperations
            });
        });
        app.MapGet("/api/connections/{connectionId}", (string connectionId) =>
        {
            RuntimeDatabaseConnection? connection = config.GetRuntimeConnection(connectionId);
            return connection == null
                ? Results.NotFound()
                : Results.Ok(new
                {
                    Provider = connection.Provider.ToString(),
                    connection.Input.Host,
                    connection.Input.Port,
                    connection.Input.Username,
                    connection.Input.DatabaseName,
                    connection.Input.IntegratedSecurity,
                    connection.Input.Encrypt,
                    connection.Input.TrustServerCertificate
                });
        });
        app.MapPost("/api/connections", (ConnectionInput input) =>
        {
            string connectionString;
            try
            {
                connectionString = input.BuildConnectionString();
                IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(input.Provider);
                using DbConnection connection = adapter.CreateConnection(connectionString);
                connection.Open();
                string serverVersion = adapter.ReadServerVersion(connection);
                List<string> databases = adapter.ReadDatabases(connection, includeSystemDatabases: false)
                    .Select(database => database.DatabaseName)
                    .ToList();
                string connectionId = config.RegisterRuntimeConnection(input.Provider, connectionString, input);

                return Results.Ok(new
                {
                    ConnectionId = connectionId,
                    Provider = input.Provider.ToString(),
                    ServerName = connection.DataSource,
                    ServerVersion = serverVersion,
                    DefaultDatabaseName = input.DatabaseName,
                    Databases = databases
                });
            }
            catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
            {
                return Results.BadRequest(new { Error = RedactPassword(ex.Message, input.Password) });
            }
        });
        app.MapPut("/api/connections/{connectionId}", (string connectionId, ConnectionInput input) =>
        {
            RuntimeDatabaseConnection? current = config.GetRuntimeConnection(connectionId);
            if (current == null)
            {
                return Results.NotFound();
            }

            try
            {
                if (string.IsNullOrEmpty(input.Password) && !input.IntegratedSecurity)
                {
                    input.Password = current.Input.Password;
                }

                string connectionString = input.BuildConnectionString();
                IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(input.Provider);
                using DbConnection connection = adapter.CreateConnection(connectionString);
                connection.Open();
                string serverVersion = adapter.ReadServerVersion(connection);
                List<string> databases = adapter.ReadDatabases(connection, includeSystemDatabases: false)
                    .Select(database => database.DatabaseName)
                    .ToList();

                if (!config.UpdateRuntimeConnection(connectionId, connectionString, input))
                {
                    return Results.NotFound();
                }

                return Results.Ok(new
                {
                    ConnectionId = connectionId,
                    Provider = input.Provider.ToString(),
                    ServerName = connection.DataSource,
                    ServerVersion = serverVersion,
                    DefaultDatabaseName = input.DatabaseName,
                    Databases = databases
                });
            }
            catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
            {
                return Results.BadRequest(new { Error = RedactPassword(ex.Message, input.Password) });
            }
        });
        app.MapDelete("/api/connections/{connectionId}", (string connectionId) =>
        {
            config.RemoveRuntimeConnection(connectionId);
            return Results.NoContent();
        });
        app.MapPost("/api/execute", (EngineRequest request) =>
        {
            if (request.Operation == EngineOperation.Refresh)
            {
                request.IncludeSystemDatabases = false;
            }

            return Results.Ok(engine.Execute(request));
        });
        app.MapPost("/api/table-rows/update", (TableRowUpdateRequest request) =>
            Results.Ok(engine.UpdateTableRow(request)));
        app.MapPost("/api/table-rows/delete", (TableRowDeleteRequest request) =>
            Results.Ok(engine.DeleteTableRow(request)));
        app.MapPost("/api/table-rows", (TableRowsRequest request) =>
            Results.Ok(engine.GetTableRows(request)));
        app.MapPost("/api/table-structure/preview", (TableStructureRequest request) =>
            Results.Ok(engine.PreviewTableStructure(request)));
        app.MapPost("/api/table-structure/apply", (TableStructureRequest request) =>
            Results.Ok(engine.ApplyTableStructure(request)));
        app.MapPost("/api/definition/apply", (DefinitionUpdateRequest request) =>
            Results.Ok(engine.ApplyDefinition(request)));
        app.MapPost("/api/query", (SqlQueryRequest request) => Results.Ok(sqlRunner.RunQuery(request)));
        app.MapPost("/api/table-details", (TableDetailsRequest request) => Results.Ok(engine.GetTableDetails(request)));
        app.MapPost("/api/er-diagram", (DatabaseDiagramRequest request) => Results.Ok(engine.GetDatabaseDiagram(request)));

        Console.WriteLine("Database UI is available at http://127.0.0.1:5080");
        await app.RunAsync();
    }

    private static string RedactPassword(string message, string? password) =>
        string.IsNullOrEmpty(password)
            ? message
            : message.Replace(password, "[redacted]", StringComparison.Ordinal);
}
