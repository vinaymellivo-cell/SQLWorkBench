using System.Collections.Concurrent;

namespace ConsoleApp1;

public sealed class EngineConfig
{
    public const string ConnectionStringEnvVar = "CONSOLEAPP_CONNECTION_STRING";

    public string? DefaultConnection { get; set; }
    public Dictionary<string, string> Connections { get; set; } = new(StringComparer.OrdinalIgnoreCase);
    public Dictionary<string, DatabaseProvider> ConnectionProviders { get; set; } = new(StringComparer.OrdinalIgnoreCase);
    public string SnapshotDirectory { get; set; } = ".";
    public string SnapshotFileName { get; set; } = "server_schema.json";
    public bool IncludeSystemDatabases { get; set; }
    public MetadataCacheMode MetadataCacheMode { get; set; } = MetadataCacheMode.MemoryCache;
    public List<string> AllowedDatabases { get; set; } = [];
    public bool AllowWriteOperations { get; set; }
    public int? DefaultSelectLimit { get; set; } = 100;
    private readonly ConcurrentDictionary<string, RuntimeDatabaseConnection> _runtimeConnections = new(StringComparer.Ordinal);

    public string RegisterRuntimeConnection(DatabaseProvider provider, string connectionString, ConnectionInput input)
    {
        RemoveExpiredRuntimeConnections();
        DateTimeOffset now = DateTimeOffset.UtcNow;
        foreach (KeyValuePair<string, RuntimeDatabaseConnection> entry in _runtimeConnections)
        {
            if (entry.Value.ExpiresUtc > now &&
                entry.Value.Provider == provider &&
                string.Equals(entry.Value.ConnectionString, connectionString, StringComparison.OrdinalIgnoreCase))
            {
                _runtimeConnections[entry.Key] = new RuntimeDatabaseConnection(
                    provider, connectionString, input.Copy(), now.AddMinutes(30));
                return entry.Key;
            }
        }

        string id = "session-" + Guid.NewGuid().ToString("N");
        _runtimeConnections[id] = new RuntimeDatabaseConnection(provider, connectionString, input.Copy(), now.AddMinutes(30));
        return id;
    }

    public bool UpdateRuntimeConnection(string id, string connectionString, ConnectionInput input)
    {
        while (_runtimeConnections.TryGetValue(id, out RuntimeDatabaseConnection? current))
        {
            DateTimeOffset now = DateTimeOffset.UtcNow;
            if (current.ExpiresUtc <= now)
            {
                RemoveRuntimeConnection(id, current);
                return false;
            }

            RuntimeDatabaseConnection updated = new(
                input.Provider,
                connectionString,
                input.Copy(),
                now.AddMinutes(30));
            if (_runtimeConnections.TryUpdate(id, updated, current))
            {
                return true;
            }
        }

        return false;
    }

    public void RemoveRuntimeConnection(string id) => _runtimeConnections.TryRemove(id, out _);

    public RuntimeDatabaseConnection? GetRuntimeConnection(string id)
    {
        while (_runtimeConnections.TryGetValue(id, out RuntimeDatabaseConnection? connection))
        {
            DateTimeOffset now = DateTimeOffset.UtcNow;
            if (connection.ExpiresUtc <= now)
            {
                RemoveRuntimeConnection(id, connection);
                continue;
            }

            RuntimeDatabaseConnection renewed = connection with { ExpiresUtc = now.AddMinutes(30) };
            if (_runtimeConnections.TryUpdate(id, renewed, connection))
            {
                return renewed;
            }
        }

        return null;
    }

    private void RemoveExpiredRuntimeConnections()
    {
        foreach (KeyValuePair<string, RuntimeDatabaseConnection> entry in _runtimeConnections)
        {
            if (entry.Value.ExpiresUtc <= DateTimeOffset.UtcNow)
            {
                RemoveRuntimeConnection(entry.Key, entry.Value);
            }
        }
    }

    private void RemoveRuntimeConnection(string id, RuntimeDatabaseConnection expected) =>
        ((ICollection<KeyValuePair<string, RuntimeDatabaseConnection>>)_runtimeConnections)
            .Remove(new KeyValuePair<string, RuntimeDatabaseConnection>(id, expected));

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
        string? key = ResolveConnectionKey(connectionName);
        if (!string.IsNullOrWhiteSpace(key) && ConnectionProviders.TryGetValue(key, out DatabaseProvider provider))
        {
            return provider;
        }

        return !string.IsNullOrWhiteSpace(key) && GetRuntimeConnection(key) is { } runtime
            ? runtime.Provider
            : DatabaseProvider.MySql;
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

        string? key = ResolveConnectionKey(connectionName);
        if (string.IsNullOrWhiteSpace(key))
        {
            throw new InvalidOperationException(
                $"No database connection was selected. Choose a connection in the UI, pass --connection <name>, set DefaultConnection, or set the {ConnectionStringEnvVar} environment variable.");
        }

        if (Connections.TryGetValue(key, out string? connectionString) &&
            !string.IsNullOrWhiteSpace(connectionString))
        {
            return connectionString;
        }

        if (GetRuntimeConnection(key) is { } runtimeConnection)
        {
            return runtimeConnection.ConnectionString;
        }

        throw new InvalidOperationException(
            $"Connection '{key}' is not configured. Set it in appsettings.Local.json, appsettings.json, or the {ConnectionStringEnvVar} environment variable.");
    }

    private string? ResolveConnectionKey(string? connectionName)
    {
        if (!string.IsNullOrWhiteSpace(connectionName))
        {
            return connectionName;
        }

        if (!string.IsNullOrWhiteSpace(DefaultConnection))
        {
            return DefaultConnection;
        }

        return Connections.Count == 1 ? Connections.Keys.First() : null;
    }
}

public sealed record RuntimeDatabaseConnection(
    DatabaseProvider Provider,
    string ConnectionString,
    ConnectionInput Input,
    DateTimeOffset ExpiresUtc);
