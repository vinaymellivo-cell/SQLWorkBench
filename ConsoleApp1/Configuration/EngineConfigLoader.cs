using System.Text.Json;
using System.Text.Json.Serialization;

namespace ConsoleApp1;

public static class EngineConfigLoader
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        ReadCommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public static EngineConfig Load(string? configPath = null)
    {
        string baseDirectory = AppContext.BaseDirectory;
        bool explicitPath = !string.IsNullOrWhiteSpace(configPath);
        string primaryPath = explicitPath
            ? Path.GetFullPath(configPath!)
            : Path.Combine(baseDirectory, "appsettings.json");

        if (explicitPath && !File.Exists(primaryPath))
        {
            throw new FileNotFoundException($"Configuration file not found: '{primaryPath}'.", primaryPath);
        }

        var config = new EngineConfig();
        if (File.Exists(primaryPath))
        {
            ApplyFile(config, primaryPath);
        }

        if (!explicitPath)
        {
            string localOverridePath = Path.Combine(baseDirectory, "appsettings.Local.json");
            if (File.Exists(localOverridePath))
            {
                ApplyFile(config, localOverridePath);
            }
        }

        return config;
    }

    private static void ApplyFile(EngineConfig target, string filePath)
    {
        string json = File.ReadAllText(filePath);
        if (string.IsNullOrWhiteSpace(json))
        {
            return;
        }

        using JsonDocument document = JsonDocument.Parse(json, new JsonDocumentOptions
        {
            CommentHandling = JsonCommentHandling.Skip,
            AllowTrailingCommas = true
        });

        EngineConfig? parsed = document.RootElement.Deserialize<EngineConfig>(JsonOptions);
        if (parsed == null)
        {
            return;
        }

        JsonElement root = document.RootElement;
        if (HasProperty(root, nameof(EngineConfig.DefaultConnection)) && !string.IsNullOrWhiteSpace(parsed.DefaultConnection))
        {
            target.DefaultConnection = parsed.DefaultConnection;
        }

        if (HasProperty(root, nameof(EngineConfig.Connections)))
        {
            foreach (KeyValuePair<string, string> entry in parsed.Connections)
            {
                target.Connections[entry.Key] = entry.Value;
            }
        }

        if (HasProperty(root, nameof(EngineConfig.ConnectionProviders)))
        {
            foreach (KeyValuePair<string, DatabaseProvider> entry in parsed.ConnectionProviders)
            {
                target.ConnectionProviders[entry.Key] = entry.Value;
            }
        }

        if (HasProperty(root, nameof(EngineConfig.SnapshotDirectory)) && !string.IsNullOrWhiteSpace(parsed.SnapshotDirectory))
        {
            target.SnapshotDirectory = parsed.SnapshotDirectory;
        }

        if (HasProperty(root, nameof(EngineConfig.SnapshotFileName)) && !string.IsNullOrWhiteSpace(parsed.SnapshotFileName))
        {
            target.SnapshotFileName = parsed.SnapshotFileName;
        }

        if (HasProperty(root, nameof(EngineConfig.IncludeSystemDatabases)))
        {
            target.IncludeSystemDatabases = parsed.IncludeSystemDatabases;
        }

        if (HasProperty(root, nameof(EngineConfig.MetadataCacheMode)))
        {
            target.MetadataCacheMode = parsed.MetadataCacheMode;
        }

        if (HasProperty(root, nameof(EngineConfig.AllowedDatabases)))
        {
            target.AllowedDatabases = parsed.AllowedDatabases;
        }

        if (HasProperty(root, nameof(EngineConfig.AllowWriteOperations)))
        {
            target.AllowWriteOperations = parsed.AllowWriteOperations;
        }

        if (HasProperty(root, nameof(EngineConfig.DefaultSelectLimit)))
        {
            target.DefaultSelectLimit = parsed.DefaultSelectLimit;
        }
    }

    private static bool HasProperty(JsonElement element, string propertyName)
    {
        foreach (JsonProperty property in element.EnumerateObject())
        {
            if (string.Equals(property.Name, propertyName, StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }
        }

        return false;
    }
}
