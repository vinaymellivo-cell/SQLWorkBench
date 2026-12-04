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
        var databaseService = new ProviderDatabaseService(config);
        var sqlQueryService = new SqlQueryService(config);

        app.UseDefaultFiles();
        app.UseStaticFiles();
        app.MapGet("/api/config", () => Results.Ok(new
        {
            config.DefaultConnection,
            Connections = (config.Connections.Count == 0 ? [config.DefaultConnection] : config.Connections.Keys.ToList())
                .Select(name => new
                {
                    Name = name,
                    Provider = config.ResolveProvider(name).ToString()
                }),
            config.AllowWriteOperations
        }));
        app.MapPost("/api/execute", (EngineRequest request) =>
        {
            if (request.Operation == EngineOperation.Refresh)
            {
                request.IncludeSystemDatabases = false;
            }

            return Results.Ok(config.ResolveProvider(request.Connection) == DatabaseProvider.MySql
                ? engine.Execute(request)
                : databaseService.Execute(request));
        });
        app.MapPost("/api/query", (SqlQueryRequest request) => Results.Ok(sqlQueryService.Execute(request)));
        app.MapPost("/api/table-details", (TableDetailsRequest request) => Results.Ok(databaseService.GetTableDetails(request)));
        app.MapPost("/api/er-diagram", (DatabaseDiagramRequest request) => Results.Ok(databaseService.GetDatabaseDiagram(request)));

        Console.WriteLine("Database UI is available at http://127.0.0.1:5080");
        await app.RunAsync();
    }
}
