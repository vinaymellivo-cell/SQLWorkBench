using System.Collections.Concurrent;

namespace ConsoleApp1;

/// <summary>
/// In-memory and snapshot-backed cache for database and table schemas across all supported providers.
/// </summary>
public sealed class SchemaCache(
    SchemaReader? schemaReader = null,
    MetadataCacheMode cacheMode = MetadataCacheMode.MemoryCache) : ISchemaCache
{
    private readonly SchemaReader _schemaReader = schemaReader ?? new SchemaReader();
    private readonly ConcurrentDictionary<string, TableSchema> _tableCache = new(StringComparer.OrdinalIgnoreCase);
    private readonly ConcurrentDictionary<string, DatabaseSchema> _databaseCache = new(StringComparer.OrdinalIgnoreCase);

    public TableSchema GetTable(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        bool forceReload = false)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(tableName);

        if (cacheMode == MetadataCacheMode.LiveOnly)
        {
            return _schemaReader.ReadTable(provider, connectionString, databaseName, tableName);
        }

        string cacheKey = BuildTableKey(provider, connectionString, databaseName, tableName);
        if (!forceReload && _tableCache.TryGetValue(cacheKey, out TableSchema? cached))
        {
            return cached;
        }

        if (!forceReload &&
            cacheMode == MetadataCacheMode.SnapshotThenLive &&
            _schemaReader.TryLoadTableSnapshot(provider, databaseName, tableName, out TableSchema? snapshotTable) &&
            snapshotTable != null)
        {
            _tableCache[cacheKey] = snapshotTable;
            _tableCache[BuildTableKey(provider, connectionString, databaseName, snapshotTable.TableName)] = snapshotTable;
            return snapshotTable;
        }

        TableSchema liveTable = _schemaReader.ReadTable(provider, connectionString, databaseName, tableName);
        _tableCache[cacheKey] = liveTable;
        _tableCache[BuildTableKey(provider, connectionString, databaseName, liveTable.TableName)] = liveTable;
        return liveTable;
    }

    public DatabaseSchema GetDatabase(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        bool forceReload = false)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);

        if (cacheMode == MetadataCacheMode.LiveOnly)
        {
            return _schemaReader.ReadDatabase(provider, connectionString, databaseName);
        }

        string cacheKey = BuildDatabaseKey(provider, connectionString, databaseName);
        if (!forceReload && _databaseCache.TryGetValue(cacheKey, out DatabaseSchema? cached))
        {
            return cached;
        }

        if (!forceReload &&
            cacheMode == MetadataCacheMode.SnapshotThenLive &&
            _schemaReader.TryLoadDatabaseSnapshot(provider, databaseName, out DatabaseSchema? snapshotDatabase) &&
            snapshotDatabase != null)
        {
            CacheDatabaseTables(provider, connectionString, snapshotDatabase);
            _databaseCache[cacheKey] = snapshotDatabase;
            return snapshotDatabase;
        }

        DatabaseSchema liveDatabase = _schemaReader.ReadDatabase(provider, connectionString, databaseName);
        CacheDatabaseTables(provider, connectionString, liveDatabase);
        _databaseCache[cacheKey] = liveDatabase;
        return liveDatabase;
    }

    public void ClearCache(
        DatabaseProvider? provider = null,
        string? databaseName = null,
        string? tableName = null)
    {
        if (!provider.HasValue && string.IsNullOrWhiteSpace(databaseName))
        {
            _tableCache.Clear();
            _databaseCache.Clear();
            return;
        }

        string providerPrefix = provider.HasValue ? provider.Value + "\0" : string.Empty;

        if (string.IsNullOrWhiteSpace(databaseName))
        {
            RemoveMatching(_databaseCache, key => key.StartsWith(providerPrefix, StringComparison.OrdinalIgnoreCase));
            RemoveMatching(_tableCache, key => key.StartsWith(providerPrefix, StringComparison.OrdinalIgnoreCase));
            return;
        }

        string dbSuffix = "\0" + databaseName;
        string dbSegment = "\0" + databaseName + "\0";

        RemoveMatching(_databaseCache, key =>
            key.StartsWith(providerPrefix, StringComparison.OrdinalIgnoreCase) &&
            key.EndsWith(dbSuffix, StringComparison.OrdinalIgnoreCase));

        if (string.IsNullOrWhiteSpace(tableName))
        {
            RemoveMatching(_tableCache, key =>
                key.StartsWith(providerPrefix, StringComparison.OrdinalIgnoreCase) &&
                key.Contains(dbSegment, StringComparison.OrdinalIgnoreCase));
            return;
        }

        string tableSuffix = dbSegment + tableName;
        RemoveMatching(_tableCache, key =>
            key.StartsWith(providerPrefix, StringComparison.OrdinalIgnoreCase) &&
            key.EndsWith(tableSuffix, StringComparison.OrdinalIgnoreCase));
    }

    private void CacheDatabaseTables(DatabaseProvider provider, string connectionString, DatabaseSchema database)
    {
        foreach (TableSchema table in database.Tables)
        {
            _tableCache[BuildTableKey(provider, connectionString, database.DatabaseName, table.TableName)] = table;
        }
    }

    private static void RemoveMatching<T>(ConcurrentDictionary<string, T> cache, Func<string, bool> predicate)
    {
        foreach (string key in cache.Keys)
        {
            if (predicate(key))
            {
                cache.TryRemove(key, out _);
            }
        }
    }

    private static string BuildDatabaseKey(DatabaseProvider provider, string connectionString, string databaseName)
    {
        string serverKey = DatabaseAdapterFactory.GetAdapter(provider).GetServerKey(connectionString);
        return $"{provider}\0{serverKey}\0{databaseName}";
    }

    private static string BuildTableKey(
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName)
    {
        return $"{BuildDatabaseKey(provider, connectionString, databaseName)}\0{tableName}";
    }
}
