namespace ConsoleApp1;

public sealed class EngineConfig
{
    public const string ConnectionStringEnvVar = "CONSOLEAPP_CONNECTION_STRING";

    public string DefaultConnection { get; set; } = "Default";
    public Dictionary<string, string> Connections { get; set; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, DatabaseProvider> ConnectionProviders { get; set; } = new(StringComparer.OrdinalIgnoreCase);
    public string SnapshotDirectory { get; set; } = ".";
    public string SnapshotFileName { get; set; } = "server_schema.json";
    public bool IncludeSystemDatabases { get; set; }
    public MetadataCacheMode MetadataCacheMode { get; set; } = MetadataCacheMode.MemoryCache;
    public List<string> AllowedDatabases { get; set; } = [];
    public bool AllowWriteOperations { get; set; }
    public int? DefaultSelectLimit { get; set; } = 100;

    public string GetSnapshotDirectory()
    {
        string directory = Path.IsPathRooted(SnapshotDirectory)
            ? SnapshotDirectory
            : Path.Combine(AppContext.BaseDirectory, SnapshotDirectory);
        return Path.GetFullPath(directory);
    }

    public string GetSnapshotFilePath()
    {
        return Path.GetFullPath(Path.Combine(GetSnapshotDirectory(), SnapshotFileName));
    }

    public DatabaseProvider ResolveProvider(string? connectionName = null)
    {
        string key = string.IsNullOrWhiteSpace(connectionName) ? DefaultConnection : connectionName;
        return ConnectionProviders.TryGetValue(key, out DatabaseProvider provider) ? provider : DatabaseProvider.MySql;
    }

    public string ResolveConnectionString(string? connectionName = null)
    {
        if (string.IsNullOrWhiteSpace(connectionName))
        {
            string? envConnectionString = Environment.GetEnvironmentVariable(ConnectionStringEnvVar);
            if (!string.IsNullOrWhiteSpace(envConnectionString))
            {
                return envConnectionString;
            }
        }

        string key = string.IsNullOrWhiteSpace(connectionName) ? DefaultConnection : connectionName;
        if (Connections.TryGetValue(key, out string? connectionString) &&
            !string.IsNullOrWhiteSpace(connectionString))
        {
            return connectionString;
        }

        throw new InvalidOperationException(
            $"Connection '{key}' is not configured. Set it in appsettings.Local.json, appsettings.json, or the {ConnectionStringEnvVar} environment variable.");
    }
}
