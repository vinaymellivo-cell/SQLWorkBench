using System.Collections.Concurrent;
using MySql.Data.MySqlClient;

namespace ConsoleApp1;

public sealed class CachedSchemaMetadataProvider(
    DatabaseInventoryService? inventoryService = null,
    MetadataCacheMode cacheMode = MetadataCacheMode.MemoryCache) : ISchemaMetadataProvider
{
    private readonly DatabaseInventoryService _inventoryService = inventoryService ?? new DatabaseInventoryService();
    private readonly ConcurrentDictionary<string, TableSchema> _tableCache = new(StringComparer.OrdinalIgnoreCase);
    private readonly ConcurrentDictionary<string, DatabaseSchema> _databaseCache = new(StringComparer.OrdinalIgnoreCase);

    public TableSchema GetTableSchema(
        string connectionString,
        string databaseName,
        string tableName,
        bool forceRefresh = false)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(tableName);

        if (cacheMode == MetadataCacheMode.LiveOnly)
        {
            return _inventoryService.CaptureTable(connectionString, databaseName, tableName);
        }

        string cacheKey = BuildTableKey(connectionString, databaseName, tableName);
        if (!forceRefresh && _tableCache.TryGetValue(cacheKey, out TableSchema? cached))
        {
            return cached;
        }

        if (!forceRefresh &&
            cacheMode == MetadataCacheMode.SnapshotThenLive &&
            _inventoryService.TryLoadTableSnapshot(databaseName, tableName, out TableSchema? snapshotTable) &&
            snapshotTable != null)
        {
            _tableCache[cacheKey] = snapshotTable;
            return snapshotTable;
        }

        TableSchema liveTable = _inventoryService.CaptureTable(connectionString, databaseName, tableName);
        _tableCache[cacheKey] = liveTable;
        _tableCache[BuildTableKey(connectionString, databaseName, liveTable.TableName)] = liveTable;
        return liveTable;
    }

    public DatabaseSchema GetDatabaseSchema(
        string connectionString,
        string databaseName,
        bool forceRefresh = false)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);

        if (cacheMode == MetadataCacheMode.LiveOnly)
        {
            return _inventoryService.CaptureDatabase(connectionString, databaseName);
        }

        string cacheKey = BuildDatabaseKey(connectionString, databaseName);
        if (!forceRefresh && _databaseCache.TryGetValue(cacheKey, out DatabaseSchema? cached))
        {
            return cached;
        }

        if (!forceRefresh &&
            cacheMode == MetadataCacheMode.SnapshotThenLive &&
            _inventoryService.TryLoadDatabaseSnapshot(databaseName, out DatabaseSchema? snapshotDatabase) &&
            snapshotDatabase != null)
        {
            CacheDatabaseTables(connectionString, snapshotDatabase);
            _databaseCache[cacheKey] = snapshotDatabase;
            return snapshotDatabase;
        }

        DatabaseSchema liveDatabase = _inventoryService.CaptureDatabase(connectionString, databaseName);
        CacheDatabaseTables(connectionString, liveDatabase);
        _databaseCache[cacheKey] = liveDatabase;
        return liveDatabase;
    }

    public void Invalidate(string? databaseName = null, string? tableName = null)
    {
        if (string.IsNullOrWhiteSpace(databaseName))
        {
            _tableCache.Clear();
            _databaseCache.Clear();
            return;
        }

        string dbSegment = "\0" + databaseName + "\0";
        foreach (string key in _databaseCache.Keys)
        {
            if (key.EndsWith("\0" + databaseName, StringComparison.OrdinalIgnoreCase))
            {
                _databaseCache.TryRemove(key, out _);
            }
        }

        if (string.IsNullOrWhiteSpace(tableName))
        {
            foreach (string key in _tableCache.Keys)
            {
                if (key.Contains(dbSegment, StringComparison.OrdinalIgnoreCase))
                {
                    _tableCache.TryRemove(key, out _);
                }
            }

            return;
        }

        string suffix = dbSegment + tableName;
        foreach (string key in _tableCache.Keys)
        {
            if (key.EndsWith(suffix, StringComparison.OrdinalIgnoreCase))
            {
                _tableCache.TryRemove(key, out _);
            }
        }
    }

    private void CacheDatabaseTables(string connectionString, DatabaseSchema database)
    {
        foreach (TableSchema table in database.Tables)
        {
            _tableCache[BuildTableKey(connectionString, database.DatabaseName, table.TableName)] = table;
        }
    }

    private static string BuildDatabaseKey(string connectionString, string databaseName)
    {
        var builder = new MySqlConnectionStringBuilder(connectionString);
        return $"{builder.Server}:{builder.Port}\0{databaseName}";
    }

    private static string BuildTableKey(string connectionString, string databaseName, string tableName)
    {
        return $"{BuildDatabaseKey(connectionString, databaseName)}\0{tableName}";
    }
}
