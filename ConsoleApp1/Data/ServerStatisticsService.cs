using System.Data.Common;
using System.Globalization;

namespace ConsoleApp1;

internal sealed class ServerStatisticsService(EngineConfig config)
{
    public async Task<ServerStatsResult> GetServerStatsAsync(
        ServerStatsRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            ArgumentNullException.ThrowIfNull(request);
            DatabaseProvider provider = config.ResolveProvider(request.Connection);
            string connectionString = config.ResolveConnectionString(request.Connection);
            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);

            using DbConnection connection = adapter.CreateConnection(connectionString);
            await connection.OpenAsync(cancellationToken);

            var result = new ServerStatsResult { Success = true };
            result.Summary.Version = adapter.ReadServerVersion(connection);

            if (provider == DatabaseProvider.MySql)
            {
                await LoadMySqlServerStatsAsync(connection, result, cancellationToken);
            }
            else if (provider == DatabaseProvider.SqlServer)
            {
                await LoadSqlServerStatsAsync(connection, result, cancellationToken);
            }
            else if (provider == DatabaseProvider.PostgreSql)
            {
                await LoadPostgreSqlStatsAsync(connection, result, cancellationToken);
            }

            return result;
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
        {
            return new ServerStatsResult { Success = false, Error = ex.Message };
        }
    }

    public async Task<(bool Success, string? Error)> KillProcessAsync(
        KillProcessRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            if (!config.AllowWriteOperations)
            {
                return (false, "Killing processes is disabled by configuration (AllowWriteOperations = false).");
            }

            if (request.ProcessId <= 0)
            {
                return (false, "Process ID must be a positive integer.");
            }

            DatabaseProvider provider = config.ResolveProvider(request.Connection);
            string connectionString = config.ResolveConnectionString(request.Connection);
            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);

            using DbConnection connection = adapter.CreateConnection(connectionString);
            await connection.OpenAsync(cancellationToken);

            using DbCommand cmd = connection.CreateCommand();
            cmd.CommandText = BuildKillProcessSql(provider, request.ProcessId);
            await cmd.ExecuteNonQueryAsync(cancellationToken);
            return (true, null);
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
        {
            return (false, ex.Message);
        }
    }

    internal static string BuildKillProcessSql(DatabaseProvider provider, long processId) => provider switch
    {
        DatabaseProvider.MySql => $"KILL {processId};",
        DatabaseProvider.SqlServer => $"KILL {processId};",
        DatabaseProvider.PostgreSql => $"SELECT pg_terminate_backend({processId});",
        _ => throw new NotSupportedException($"Provider {provider} does not support killing processes.")
    };

    public async Task<TableIndexStatsResult> GetTableIndexStatsAsync(
        TableIndexStatsRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            ArgumentNullException.ThrowIfNull(request);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);

            DatabaseProvider provider = config.ResolveProvider(request.Connection);
            ValidateDatabase(request.DatabaseName);
            string connectionString = config.ResolveConnectionString(request.Connection);
            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);

            using DbConnection connection = adapter.CreateConnection(connectionString, request.DatabaseName);
            await connection.OpenAsync(cancellationToken);

            var stats = new List<IndexUsageStat>();
            (string schemaName, string objectName) = adapter.SplitQualifiedName(request.DatabaseName, request.TableName);

            if (provider == DatabaseProvider.MySql)
            {
                using DbCommand cmd = connection.CreateCommand();
                cmd.CommandText = @"
                    SELECT INDEX_NAME, MAX(CARDINALITY), GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX SEPARATOR ', ')
                    FROM information_schema.STATISTICS
                    WHERE TABLE_SCHEMA = @db AND TABLE_NAME = @tbl
                    GROUP BY INDEX_NAME
                    ORDER BY INDEX_NAME";
                AddParam(cmd, "@db", request.DatabaseName);
                AddParam(cmd, "@tbl", objectName);
                string executedSql = cmd.CommandText.Trim();
                using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
                while (await reader.ReadAsync(cancellationToken))
                {
                    stats.Add(new IndexUsageStat
                    {
                        IndexName = reader.GetString(0),
                        CardinalityOrScans = reader.IsDBNull(1) ? null : Convert.ToInt64(reader.GetValue(1)),
                        Detail = reader.IsDBNull(2) ? null : $"Cardinality ({reader.GetString(2)})"
                    });
                }
                return new TableIndexStatsResult { Success = true, Indexes = stats, ExecutedSql = executedSql };
            }
            else if (provider == DatabaseProvider.SqlServer)
            {
                using DbCommand cmd = connection.CreateCommand();
                cmd.CommandText = @"
                    SELECT i.name,
                           COALESCE(u.user_seeks, 0) + COALESCE(u.user_scans, 0) + COALESCE(u.user_lookups, 0) AS total_reads,
                           sz.size_bytes,
                           ps.avg_fragmentation_in_percent,
                           COALESCE(u.user_updates, 0) AS updates
                    FROM sys.indexes i
                    JOIN sys.tables t ON i.object_id = t.object_id
                    JOIN sys.schemas s ON t.schema_id = s.schema_id
                    LEFT JOIN sys.dm_db_index_usage_stats u
                      ON u.object_id = i.object_id AND u.index_id = i.index_id AND u.database_id = DB_ID()
                    OUTER APPLY (
                        SELECT SUM(au.total_pages) * 8192 AS size_bytes
                        FROM sys.partitions p
                        JOIN sys.allocation_units au ON p.partition_id = au.container_id
                        WHERE p.object_id = i.object_id AND p.index_id = i.index_id
                    ) sz
                    OUTER APPLY (
                        SELECT TOP 1 avg_fragmentation_in_percent
                        FROM sys.dm_db_index_physical_stats(DB_ID(), i.object_id, i.index_id, NULL, 'LIMITED')
                    ) ps
                    WHERE s.name = @schema AND t.name = @tbl AND i.name IS NOT NULL
                    ORDER BY i.name";
                AddParam(cmd, "@schema", schemaName);
                AddParam(cmd, "@tbl", objectName);
                string executedSql = cmd.CommandText.Trim();
                using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
                while (await reader.ReadAsync(cancellationToken))
                {
                    long reads = reader.IsDBNull(1) ? 0 : Convert.ToInt64(reader.GetValue(1));
                    long updates = reader.IsDBNull(4) ? 0 : Convert.ToInt64(reader.GetValue(4));
                    stats.Add(new IndexUsageStat
                    {
                        IndexName = reader.GetString(0),
                        CardinalityOrScans = reads,
                        SizeBytes = reader.IsDBNull(2) ? null : Convert.ToInt64(reader.GetValue(2)),
                        FragmentationPercent = reader.IsDBNull(3) ? null : Math.Round(Convert.ToDouble(reader.GetValue(3)), 1),
                        Detail = $"{reads} reads / {updates} writes"
                    });
                }
                return new TableIndexStatsResult { Success = true, Indexes = stats, ExecutedSql = executedSql };
            }
            else if (provider == DatabaseProvider.PostgreSql)
            {
                using DbCommand cmd = connection.CreateCommand();
                cmd.CommandText = @"
                    SELECT indexrelname, idx_scan, pg_relation_size(indexrelid)
                    FROM pg_stat_user_indexes
                    WHERE schemaname = @schema AND relname = @tbl
                    ORDER BY indexrelname";
                AddParam(cmd, "@schema", schemaName);
                AddParam(cmd, "@tbl", objectName);
                string executedSql = cmd.CommandText.Trim();
                using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
                while (await reader.ReadAsync(cancellationToken))
                {
                    long scans = reader.IsDBNull(1) ? 0 : reader.GetInt64(1);
                    stats.Add(new IndexUsageStat
                    {
                        IndexName = reader.GetString(0),
                        CardinalityOrScans = scans,
                        SizeBytes = reader.IsDBNull(2) ? null : reader.GetInt64(2),
                        Detail = $"{scans} index scans"
                    });
                }
                return new TableIndexStatsResult { Success = true, Indexes = stats, ExecutedSql = executedSql };
            }

            return new TableIndexStatsResult { Success = true, Indexes = stats };
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
        {
            return new TableIndexStatsResult { Success = false, Error = ex.Message };
        }
    }

    public async Task<ColumnStatsResult> GetColumnStatsAsync(
        ColumnStatsRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            ArgumentNullException.ThrowIfNull(request);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.ColumnName);

            DatabaseProvider provider = config.ResolveProvider(request.Connection);
            ValidateDatabase(request.DatabaseName);
            string connectionString = config.ResolveConnectionString(request.Connection);
            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);

            string quotedTable = adapter.QuoteTableName(request.TableName.Trim());
            string quotedCol = adapter.QuoteName(request.ColumnName.Trim());

            using DbConnection connection = adapter.CreateConnection(connectionString, request.DatabaseName);
            await connection.OpenAsync(cancellationToken);

            // Query base aggregates first (always works for any comparable data type).
            long totalRows = 0;
            long nonNull = 0;
            long distinct = 0;
            string? minVal = null;
            string? maxVal = null;
            string? avgVal = null;

            string baseSql;
            using (DbCommand cmd = connection.CreateCommand())
            {
                baseSql = $"SELECT COUNT(*), COUNT({quotedCol}), COUNT(DISTINCT {quotedCol}), MIN({quotedCol}), MAX({quotedCol}) FROM {quotedTable}";
                cmd.CommandText = baseSql;
                cmd.CommandTimeout = 30;
                using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
                if (await reader.ReadAsync(cancellationToken))
                {
                    totalRows = Convert.ToInt64(reader.GetValue(0), CultureInfo.InvariantCulture);
                    nonNull = Convert.ToInt64(reader.GetValue(1), CultureInfo.InvariantCulture);
                    distinct = Convert.ToInt64(reader.GetValue(2), CultureInfo.InvariantCulture);
                    minVal = reader.IsDBNull(3) ? null : Convert.ToString(reader.GetValue(3), CultureInfo.InvariantCulture);
                    maxVal = reader.IsDBNull(4) ? null : Convert.ToString(reader.GetValue(4), CultureInfo.InvariantCulture);
                }
            }

            // Try numeric AVG separately so string/date columns don't fail the whole query.
            string? avgSql = null;
            try
            {
                using DbCommand avgCmd = connection.CreateCommand();
                string avgExpr = provider == DatabaseProvider.SqlServer
                    ? $"AVG(CAST({quotedCol} AS FLOAT))"
                    : $"AVG({quotedCol})";
                avgSql = $"SELECT {avgExpr} FROM {quotedTable}";
                avgCmd.CommandText = avgSql;
                avgCmd.CommandTimeout = 15;
                object? avgObj = await avgCmd.ExecuteScalarAsync(cancellationToken);
                if (avgObj != null && avgObj != DBNull.Value)
                {
                    double d = Convert.ToDouble(avgObj, CultureInfo.InvariantCulture);
                    avgVal = Math.Round(d, 4).ToString(CultureInfo.InvariantCulture);
                }
            }
            catch
            {
                avgVal = null;
                avgSql = null;
            }

            return new ColumnStatsResult
            {
                Success = true,
                TotalRows = totalRows,
                NonNullCount = nonNull,
                NullCount = Math.Max(0, totalRows - nonNull),
                DistinctCount = distinct,
                MinValue = minVal,
                MaxValue = maxVal,
                AvgValue = avgVal,
                ExecutedSql = avgSql != null ? $"{baseSql};\n{avgSql};" : $"{baseSql};"
            };
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException or DbException)
        {
            return new ColumnStatsResult { Success = false, Error = ex.Message };
        }
    }

    private static async Task LoadMySqlServerStatsAsync(
        DbConnection connection,
        ServerStatsResult result,
        CancellationToken cancellationToken)
    {
        using (DbCommand cmd = connection.CreateCommand())
        {
            cmd.CommandText = "SHOW FULL PROCESSLIST";
            result.ExecutedSql.Add(cmd.CommandText);
            using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                result.Processes.Add(new ServerProcessInfo
                {
                    Id = Convert.ToInt64(reader.GetValue(0)),
                    User = reader.IsDBNull(1) ? null : reader.GetValue(1).ToString(),
                    Host = reader.IsDBNull(2) ? null : reader.GetValue(2).ToString(),
                    DatabaseName = reader.IsDBNull(3) ? null : reader.GetValue(3).ToString(),
                    Command = reader.IsDBNull(4) ? null : reader.GetValue(4).ToString(),
                    TimeSeconds = reader.IsDBNull(5) ? null : Convert.ToDouble(reader.GetValue(5)),
                    State = reader.IsDBNull(6) ? null : reader.GetValue(6).ToString(),
                    Info = reader.IsDBNull(7) ? null : reader.GetValue(7).ToString()
                });
            }
        }

        using (DbCommand cmd = connection.CreateCommand())
        {
            cmd.CommandText = "SHOW GLOBAL STATUS";
            result.ExecutedSql.Add(cmd.CommandText);
            using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                result.StatusCounters.Add(new ServerKeyValueStat
                {
                    Name = reader.GetValue(0)?.ToString() ?? "",
                    Value = reader.IsDBNull(1) ? "" : reader.GetValue(1)?.ToString() ?? ""
                });
            }
        }

        using (DbCommand cmd = connection.CreateCommand())
        {
            cmd.CommandText = "SHOW GLOBAL VARIABLES";
            result.ExecutedSql.Add(cmd.CommandText);
            using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                result.Variables.Add(new ServerKeyValueStat
                {
                    Name = reader.GetValue(0)?.ToString() ?? "",
                    Value = reader.IsDBNull(1) ? "" : reader.GetValue(1)?.ToString() ?? ""
                });
            }
        }

        Dictionary<string, string> map = result.StatusCounters.ToDictionary(s => s.Name, s => s.Value, StringComparer.OrdinalIgnoreCase);
        if (map.TryGetValue("Uptime", out string? up) && long.TryParse(up, out long upSec))
        {
            result.Summary.Uptime = FormatUptime(upSec);
        }
        if (map.TryGetValue("Threads_connected", out string? conn) && long.TryParse(conn, out long tc))
        {
            result.Summary.ActiveConnections = tc;
        }
        if (map.TryGetValue("Questions", out string? q) && long.TryParse(q, out long qc))
        {
            result.Summary.TotalQueries = qc;
        }
        if (map.TryGetValue("Innodb_buffer_pool_reads", out string? readsStr) &&
            map.TryGetValue("Innodb_buffer_pool_read_requests", out string? reqStr) &&
            double.TryParse(readsStr, out double reads) &&
            double.TryParse(reqStr, out double reqs) && reqs > 0)
        {
            double ratio = Math.Max(0, (1.0 - reads / reqs) * 100.0);
            result.Summary.CacheHitRatio = $"{ratio:F2}%";
        }
    }

    private static async Task LoadSqlServerStatsAsync(
        DbConnection connection,
        ServerStatsResult result,
        CancellationToken cancellationToken)
    {
        using (DbCommand cmd = connection.CreateCommand())
        {
            cmd.CommandText = @"
                SELECT s.session_id,
                       s.login_name,
                       s.host_name,
                       DB_NAME(s.database_id),
                       COALESCE(r.command, s.status),
                       CAST(COALESCE(r.total_elapsed_time, 0) / 1000.0 AS FLOAT),
                       s.status,
                       t.text
                FROM sys.dm_exec_sessions s
                LEFT JOIN sys.dm_exec_requests r ON s.session_id = r.session_id
                OUTER APPLY sys.dm_exec_sql_text(r.sql_handle) t
                WHERE s.is_user_process = 1
                ORDER BY s.session_id";
            result.ExecutedSql.Add(cmd.CommandText.Trim());
            using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                result.Processes.Add(new ServerProcessInfo
                {
                    Id = Convert.ToInt64(reader.GetValue(0)),
                    User = reader.IsDBNull(1) ? null : reader.GetString(1),
                    Host = reader.IsDBNull(2) ? null : reader.GetString(2),
                    DatabaseName = reader.IsDBNull(3) ? null : reader.GetString(3),
                    Command = reader.IsDBNull(4) ? null : reader.GetString(4),
                    TimeSeconds = reader.IsDBNull(5) ? null : Convert.ToDouble(reader.GetValue(5)),
                    State = reader.IsDBNull(6) ? null : reader.GetString(6),
                    Info = reader.IsDBNull(7) ? null : reader.GetString(7)
                });
            }
        }

        using (DbCommand cmd = connection.CreateCommand())
        {
            cmd.CommandText = @"
                SELECT DATEDIFF(SECOND, sqlserver_start_time, GETDATE()),
                       (SELECT COUNT(*) FROM sys.dm_exec_sessions WHERE is_user_process = 1),
                       (SELECT cntr_value FROM sys.dm_os_performance_counters WHERE counter_name = 'Batch Requests/sec' AND instance_name = ''),
                       (SELECT CAST(a.cntr_value * 100.0 / NULLIF(b.cntr_value, 0) AS FLOAT)
                        FROM sys.dm_os_performance_counters a
                        JOIN sys.dm_os_performance_counters b ON a.object_name = b.object_name
                        WHERE a.counter_name = 'Buffer cache hit ratio' AND b.counter_name = 'Buffer cache hit ratio base')
                FROM sys.dm_os_sys_info";
            result.ExecutedSql.Add(cmd.CommandText.Trim());
            using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
            if (await reader.ReadAsync(cancellationToken))
            {
                if (!reader.IsDBNull(0)) result.Summary.Uptime = FormatUptime(Convert.ToInt64(reader.GetValue(0)));
                if (!reader.IsDBNull(1)) result.Summary.ActiveConnections = Convert.ToInt64(reader.GetValue(1));
                if (!reader.IsDBNull(2)) result.Summary.TotalQueries = Convert.ToInt64(reader.GetValue(2));
                if (!reader.IsDBNull(3)) result.Summary.CacheHitRatio = $"{Convert.ToDouble(reader.GetValue(3)):F2}%";
            }
        }

        using (DbCommand cmd = connection.CreateCommand())
        {
            cmd.CommandText = @"
                SELECT TOP 200 counter_name + CASE WHEN instance_name <> '' THEN ' (' + instance_name + ')' ELSE '' END,
                       CAST(cntr_value AS NVARCHAR(64))
                FROM sys.dm_os_performance_counters
                ORDER BY counter_name";
            result.ExecutedSql.Add(cmd.CommandText.Trim());
            using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                result.StatusCounters.Add(new ServerKeyValueStat
                {
                    Name = reader.GetString(0).Trim(),
                    Value = reader.IsDBNull(1) ? "" : reader.GetString(1)
                });
            }
        }

        using (DbCommand cmd = connection.CreateCommand())
        {
            cmd.CommandText = "SELECT name, CAST(value_in_use AS NVARCHAR(64)) FROM sys.configurations ORDER BY name";
            result.ExecutedSql.Add(cmd.CommandText);
            using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                result.Variables.Add(new ServerKeyValueStat
                {
                    Name = reader.GetString(0),
                    Value = reader.IsDBNull(1) ? "" : reader.GetString(1)
                });
            }
        }
    }

    private static async Task LoadPostgreSqlStatsAsync(
        DbConnection connection,
        ServerStatsResult result,
        CancellationToken cancellationToken)
    {
        using (DbCommand cmd = connection.CreateCommand())
        {
            cmd.CommandText = @"
                SELECT pid, usename, COALESCE(client_addr::text, 'local'), datname, wait_event_type,
                       EXTRACT(EPOCH FROM (now() - query_start))::float8, state, query
                FROM pg_stat_activity
                ORDER BY pid";
            result.ExecutedSql.Add(cmd.CommandText.Trim());
            using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                result.Processes.Add(new ServerProcessInfo
                {
                    Id = reader.GetInt32(0),
                    User = reader.IsDBNull(1) ? null : reader.GetString(1),
                    Host = reader.IsDBNull(2) ? null : reader.GetString(2),
                    DatabaseName = reader.IsDBNull(3) ? null : reader.GetString(3),
                    Command = reader.IsDBNull(4) ? null : reader.GetString(4),
                    TimeSeconds = reader.IsDBNull(5) ? null : Math.Round(reader.GetDouble(5), 2),
                    State = reader.IsDBNull(6) ? null : reader.GetString(6),
                    Info = reader.IsDBNull(7) ? null : reader.GetString(7)
                });
            }
        }

        using (DbCommand cmd = connection.CreateCommand())
        {
            cmd.CommandText = @"
                SELECT EXTRACT(EPOCH FROM (now() - pg_postmaster_start_time()))::bigint,
                       (SELECT count(*) FROM pg_stat_activity),
                       (SELECT sum(xact_commit + xact_rollback)::bigint FROM pg_stat_database),
                       (SELECT round(sum(blks_hit) * 100.0 / NULLIF(sum(blks_hit + blks_read), 0), 2)::float8 FROM pg_stat_database)";
            result.ExecutedSql.Add(cmd.CommandText.Trim());
            using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
            if (await reader.ReadAsync(cancellationToken))
            {
                if (!reader.IsDBNull(0)) result.Summary.Uptime = FormatUptime(reader.GetInt64(0));
                if (!reader.IsDBNull(1)) result.Summary.ActiveConnections = reader.GetInt64(1);
                if (!reader.IsDBNull(2)) result.Summary.TotalQueries = reader.GetInt64(2);
                if (!reader.IsDBNull(3)) result.Summary.CacheHitRatio = $"{reader.GetDouble(3):F2}%";
            }
        }

        using (DbCommand cmd = connection.CreateCommand())
        {
            cmd.CommandText = "SELECT name, setting || COALESCE(' ' || unit, '') FROM pg_settings ORDER BY name";
            result.ExecutedSql.Add(cmd.CommandText);
            using DbDataReader reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                result.Variables.Add(new ServerKeyValueStat
                {
                    Name = reader.GetString(0),
                    Value = reader.IsDBNull(1) ? "" : reader.GetString(1)
                });
            }
        }
    }

    private static string FormatUptime(long totalSeconds)
    {
        TimeSpan ts = TimeSpan.FromSeconds(Math.Max(0, totalSeconds));
        return ts.Days > 0
            ? $"{ts.Days}d {ts.Hours}h {ts.Minutes}m"
            : $"{ts.Hours}h {ts.Minutes}m {ts.Seconds}s";
    }

    private static void AddParam(DbCommand cmd, string name, object value)
    {
        DbParameter p = cmd.CreateParameter();
        p.ParameterName = name;
        p.Value = value;
        cmd.Parameters.Add(p);
    }

    private void ValidateDatabase(string databaseName)
    {
        if (config.AllowedDatabases.Count > 0 &&
            !config.AllowedDatabases.Contains(databaseName, StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException($"Database '{databaseName}' is not in AllowedDatabases.");
        }
    }
}
