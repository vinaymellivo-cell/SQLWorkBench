using System.Text.Json;
using ConsoleApp1;

if (args.Length > 0 && string.Equals(args[0], "--web", StringComparison.OrdinalIgnoreCase))
{
    await DatabaseWebHost.RunAsync(args.Skip(1).ToArray());
    return;
}

try
{
    CliParseResult parsed = CliRequestParser.Parse(args);
    if (parsed.ShowHelp)
    {
        Console.WriteLine(CliRequestParser.GetHelpText());
        return;
    }

    EngineConfig config = EngineConfigLoader.Load(parsed.ConfigPath);
    var engine = new DatabaseEngine(config);

    if (parsed.BatchRequest != null)
    {
        if (parsed.BatchRequest.Requests.Any(item => string.IsNullOrWhiteSpace(item.Connection)))
        {
            string? selectedConnection = CliConnectionSelector.ResolveConnection(config, null);
            foreach (EngineRequest item in parsed.BatchRequest.Requests)
            {
                if (string.IsNullOrWhiteSpace(item.Connection))
                {
                    item.Connection = selectedConnection;
                }
            }
        }

        IReadOnlyList<EngineResult> results = engine.ExecuteBatch(
            parsed.BatchRequest.Requests,
            parsed.BatchRequest.Transactional);
        EngineResultFormatter.PrintBatch(results, parsed.BatchRequest.Requests, parsed.OutputFormat);

        if (results.Any(result => !result.Success))
        {
            Environment.ExitCode = 1;
        }
        return;
    }

    EngineRequest request = parsed.SingleRequest!;
    request.Connection = CliConnectionSelector.ResolveConnection(config, request.Connection);
    if (request.Operation is EngineOperation.Inspect or EngineOperation.Refresh &&
        !args.Contains("--include-system", StringComparer.OrdinalIgnoreCase) &&
        !request.IncludeSystemDatabases)
    {
        request.IncludeSystemDatabases = config.IncludeSystemDatabases;
    }

    EngineResult singleResult = engine.Execute(request);
    EngineResultFormatter.Print(singleResult, request, parsed.OutputFormat);
    if (!singleResult.Success)
    {
        Environment.ExitCode = 1;
    }
}
catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or InvalidDataException or FileNotFoundException or JsonException)
{
    Console.Error.WriteLine(ex.Message);
    Environment.ExitCode = 1;
}
