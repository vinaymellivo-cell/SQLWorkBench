using System.Collections.Concurrent;
using System.Data.Common;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.DataProtection;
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
        string sessionStorageDir = SavedSessionStore.GetDefaultStorageDirectory();
        string keysDirectory = Path.Combine(sessionStorageDir, "keys");
        Directory.CreateDirectory(keysDirectory);
        builder.Services.AddDataProtection()
            .SetApplicationName("ConsoleApp1.DatabaseExplorer")
            .PersistKeysToFileSystem(new DirectoryInfo(keysDirectory));
        builder.Services.Configure<JsonOptions>(options =>
            options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

        var app = builder.Build();
        var sessionStore = new SavedSessionStore(
            app.Services.GetRequiredService<IDataProtectionProvider>(),
            sessionStorageDir);
        var engine = new DatabaseEngine(config);
        var sqlRunner = new ReadOnlySqlRunner(config);
        var scriptRunner = new SqlScriptRunner(config);
        var activeQueries = new ConcurrentDictionary<string, CancellationTokenSource>(StringComparer.Ordinal);

        async Task<IResult> ExecuteCancellableAsync<T>(
            string? queryId,
            CancellationToken requestAborted,
            Func<CancellationToken, T> work)
        {
            using var linkedCts = CancellationTokenSource.CreateLinkedTokenSource(requestAborted);
            bool registered = !string.IsNullOrWhiteSpace(queryId) && activeQueries.TryAdd(queryId, linkedCts);
            try
            {
                T result = await Task.Run(() => work(linkedCts.Token), CancellationToken.None);
                return Results.Ok(result);
            }
            finally
            {
                if (registered && queryId != null)
                {
                    activeQueries.TryRemove(queryId, out _);
                }
            }
        }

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
            try
            {
                return Results.Ok(OpenAndRegisterConnection(config, input));
            }
            catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
            {
                return Results.BadRequest(new { Error = RedactPassword(ex.Message, input.Password) });
            }
        });
        app.MapGet("/api/sessions", () => Results.Ok(sessionStore.List()));
        app.MapPost("/api/sessions", (SavedSessionInput input) =>
        {
            try
            {
                return Results.Ok(sessionStore.Create(input));
            }
            catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
            {
                return Results.BadRequest(new { Error = RedactPassword(ex.Message, input.Password) });
            }
        });
        app.MapPut("/api/sessions/{sessionId}", (string sessionId, SavedSessionInput input) =>
        {
            try
            {
                SavedSessionDto? updated = sessionStore.Update(sessionId, input);
                return updated == null ? Results.NotFound() : Results.Ok(updated);
            }
            catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
            {
                return Results.BadRequest(new { Error = RedactPassword(ex.Message, input.Password) });
            }
        });
        app.MapDelete("/api/sessions/{sessionId}", (string sessionId) =>
            sessionStore.Delete(sessionId) ? Results.NoContent() : Results.NotFound());
        app.MapPost("/api/sessions/{sessionId}/open", (string sessionId) =>
        {
            ConnectionInput? input = null;
            try
            {
                input = sessionStore.ResolveConnectionInput(sessionId, markUsed: true);
                if (input == null)
                {
                    return Results.NotFound();
                }

                return Results.Ok(OpenAndRegisterConnection(config, input));
            }
            catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
            {
                return Results.BadRequest(new { Error = RedactPassword(ex.Message, input?.Password) });
            }
        });
        app.MapPost("/api/sessions/test", (SessionTestRequest request) =>
        {
            ConnectionInput input = new()
            {
                Provider = request.Provider,
                Host = request.Host,
                Port = request.Port,
                Username = request.Username,
                Password = request.Password,
                DatabaseName = request.DatabaseName,
                IntegratedSecurity = request.IntegratedSecurity,
                Encrypt = request.Encrypt,
                TrustServerCertificate = request.TrustServerCertificate
            };
            try
            {
                if (string.IsNullOrEmpty(input.Password) &&
                    !input.IntegratedSecurity &&
                    !string.IsNullOrWhiteSpace(request.SessionId))
                {
                    ConnectionInput? stored = sessionStore.ResolveConnectionInput(request.SessionId);
                    if (stored != null)
                    {
                        input.Password = stored.Password;
                    }
                }

                string connectionString = input.BuildConnectionString();
                IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(input.Provider);
                using DbConnection connection = adapter.CreateConnection(connectionString);
                connection.Open();
                string serverVersion = adapter.ReadServerVersion(connection);
                return Results.Ok(new
                {
                    ServerName = connection.DataSource,
                    ServerVersion = serverVersion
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
        app.MapPost("/api/table-indexes/preview", (TableIndexRequest request) =>
            Results.Ok(engine.PreviewTableIndex(request)));
        app.MapPost("/api/table-indexes/apply", (TableIndexRequest request) =>
            Results.Ok(engine.ApplyTableIndex(request)));
        app.MapPost("/api/table-constraints/preview", (TableConstraintRequest request) =>
            Results.Ok(engine.PreviewTableConstraint(request)));
        app.MapPost("/api/table-constraints/apply", (TableConstraintRequest request) =>
            Results.Ok(engine.ApplyTableConstraint(request)));
        app.MapPost("/api/definition/apply", (DefinitionUpdateRequest request) =>
            Results.Ok(engine.ApplyDefinition(request)));
        app.MapPost("/api/query", (SqlQueryRequest request, HttpContext http) =>
            ExecuteCancellableAsync(request.QueryId, http.RequestAborted, ct => sqlRunner.RunQuery(request, ct)));
        app.MapPost("/api/sql/explain", (SqlQueryRequest request, HttpContext http) =>
            ExecuteCancellableAsync(request.QueryId, http.RequestAborted, ct => sqlRunner.ExplainQuery(request, ct)));
        app.MapPost("/api/sql/execute", (SqlQueryRequest request, HttpContext http) =>
            ExecuteCancellableAsync(request.QueryId, http.RequestAborted, ct => scriptRunner.RunScript(request, ct)));
        app.MapPost("/api/sql/cancel", (SqlCancelRequest request) =>
        {
            bool cancelled = !string.IsNullOrWhiteSpace(request.QueryId) &&
                             activeQueries.TryGetValue(request.QueryId, out CancellationTokenSource? cts) &&
                             TryCancel(cts);
            return Results.Ok(new { Cancelled = cancelled });
        });
        app.MapPost("/api/table-details", (TableDetailsRequest request) => Results.Ok(engine.GetTableDetails(request)));
        app.MapPost("/api/er-diagram", (DatabaseDiagramRequest request) => Results.Ok(engine.GetDatabaseDiagram(request)));

        Console.WriteLine("Database UI is available at http://127.0.0.1:5080");
        await app.RunAsync();
    }

    private static bool TryCancel(CancellationTokenSource cts)
    {
        try
        {
            cts.Cancel();
            return true;
        }
        catch (ObjectDisposedException)
        {
            return false;
        }
    }

    private static object OpenAndRegisterConnection(EngineConfig config, ConnectionInput input)
    {
        string connectionString = input.BuildConnectionString();
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(input.Provider);
        using DbConnection connection = adapter.CreateConnection(connectionString);
        connection.Open();
        string serverVersion = adapter.ReadServerVersion(connection);
        List<string> databases = adapter.ReadDatabases(connection, includeSystemDatabases: false)
            .Select(database => database.DatabaseName)
            .ToList();
        string connectionId = config.RegisterRuntimeConnection(input.Provider, connectionString, input);

        return new
        {
            ConnectionId = connectionId,
            Provider = input.Provider.ToString(),
            ServerName = connection.DataSource,
            ServerVersion = serverVersion,
            DefaultDatabaseName = input.DatabaseName,
            Databases = databases
        };
    }

    private sealed class SessionTestRequest
    {
        public string? SessionId { get; set; }
        public DatabaseProvider Provider { get; set; }
        public string Host { get; set; } = string.Empty;
        public int? Port { get; set; }
        public string? Username { get; set; }
        public string? Password { get; set; }
        public string? DatabaseName { get; set; }
        public bool IntegratedSecurity { get; set; }
        public bool Encrypt { get; set; } = true;
        public bool TrustServerCertificate { get; set; }
    }

    private static string RedactPassword(string message, string? password) =>
        string.IsNullOrEmpty(password)
            ? message
            : message.Replace(password, "[redacted]", StringComparison.Ordinal);
}
