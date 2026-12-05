namespace ConsoleApp1;

/// <summary>
/// Resolves or interactively prompts for which configured database connection to use in CLI mode.
/// </summary>
public static class CliConnectionSelector
{
    public static string? ResolveConnection(
        EngineConfig config,
        string? requestedConnection,
        Func<string?>? readLine = null,
        TextWriter? output = null,
        bool? isInteractive = null)
    {
        ArgumentNullException.ThrowIfNull(config);

        if (!string.IsNullOrWhiteSpace(requestedConnection))
        {
            return requestedConnection;
        }

        if (!string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(EngineConfig.ConnectionStringEnvVar)))
        {
            return null;
        }

        if (config.Connections.Count == 0)
        {
            if (!string.IsNullOrWhiteSpace(config.DefaultConnection))
            {
                return config.DefaultConnection;
            }

            throw new InvalidOperationException(
                $"No connections are configured. Add Connections in appsettings.json or set {EngineConfig.ConnectionStringEnvVar}.");
        }

        if (config.Connections.Count == 1)
        {
            return config.Connections.Keys.First();
        }

        bool interactive = isInteractive ?? !Console.IsInputRedirected;
        if (!interactive)
        {
            if (!string.IsNullOrWhiteSpace(config.DefaultConnection))
            {
                return config.DefaultConnection;
            }

            string available = string.Join(", ", config.Connections.Keys);
            throw new ArgumentException(
                $"Multiple connections are configured ({available}). Specify --connection <name> or set DefaultConnection.");
        }

        return PromptUserForConnection(config, readLine ?? Console.ReadLine, output ?? Console.Out);
    }

    private static string PromptUserForConnection(
        EngineConfig config,
        Func<string?> readLine,
        TextWriter output)
    {
        List<string> names = config.Connections.Keys.ToList();
        output.WriteLine("Select a database connection:");
        for (int index = 0; index < names.Count; index++)
        {
            string name = names[index];
            DatabaseProvider provider = config.ResolveProvider(name);
            bool isDefault = !string.IsNullOrWhiteSpace(config.DefaultConnection) &&
                string.Equals(name, config.DefaultConnection, StringComparison.OrdinalIgnoreCase);
            output.WriteLine(isDefault
                ? $"  {index + 1}. {name} ({provider}) [default]"
                : $"  {index + 1}. {name} ({provider})");
        }

        while (true)
        {
            output.Write(!string.IsNullOrWhiteSpace(config.DefaultConnection)
                ? $"Enter number (1-{names.Count}) or name [{config.DefaultConnection}]: "
                : $"Enter number (1-{names.Count}) or name: ");

            string? input = readLine();
            if (input == null)
            {
                throw new ArgumentException("No connection was selected.");
            }

            string trimmed = input.Trim();
            if (trimmed.Length == 0 && !string.IsNullOrWhiteSpace(config.DefaultConnection))
            {
                return config.DefaultConnection;
            }

            if (int.TryParse(trimmed, out int choice) && choice >= 1 && choice <= names.Count)
            {
                return names[choice - 1];
            }

            string? matchedName = names.FirstOrDefault(name =>
                string.Equals(name, trimmed, StringComparison.OrdinalIgnoreCase));
            if (matchedName != null)
            {
                return matchedName;
            }

            output.WriteLine($"Invalid choice '{trimmed}'. Try again.");
        }
    }
}
