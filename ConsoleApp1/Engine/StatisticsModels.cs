namespace ConsoleApp1;

public sealed class ServerStatsRequest
{
    public string? Connection { get; set; }
}

public sealed class KillProcessRequest
{
    public string? Connection { get; set; }
    public long ProcessId { get; set; }
}

public sealed class ServerProcessInfo
{
    public long Id { get; set; }
    public string? User { get; set; }
    public string? Host { get; set; }
    public string? DatabaseName { get; set; }
    public string? Command { get; set; }
    public double? TimeSeconds { get; set; }
    public string? State { get; set; }
    public string? Info { get; set; }
}

public sealed class ServerKeyValueStat
{
    public string Name { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
}

public sealed class ServerStatsSummary
{
    public string? Version { get; set; }
    public string? Uptime { get; set; }
    public long? ActiveConnections { get; set; }
    public long? TotalQueries { get; set; }
    public string? CacheHitRatio { get; set; }
}

public sealed class ServerStatsResult
{
    public bool Success { get; set; }
    public ServerStatsSummary Summary { get; set; } = new();
    public List<ServerProcessInfo> Processes { get; set; } = [];
    public List<ServerKeyValueStat> StatusCounters { get; set; } = [];
    public List<ServerKeyValueStat> Variables { get; set; } = [];
    public List<string> ExecutedSql { get; set; } = [];
    public string? Error { get; set; }
}

public sealed class TableIndexStatsRequest
{
    public string? Connection { get; set; }
    public string DatabaseName { get; set; } = string.Empty;
    public string TableName { get; set; } = string.Empty;
}

public sealed class IndexUsageStat
{
    public string IndexName { get; set; } = string.Empty;
    public long? CardinalityOrScans { get; set; }
    public long? SizeBytes { get; set; }
    public double? FragmentationPercent { get; set; }
    public string? Detail { get; set; }
}

public sealed class TableIndexStatsResult
{
    public bool Success { get; set; }
    public List<IndexUsageStat> Indexes { get; set; } = [];
    public string? ExecutedSql { get; set; }
    public string? Error { get; set; }
}

public sealed class ColumnStatsRequest
{
    public string? Connection { get; set; }
    public string DatabaseName { get; set; } = string.Empty;
    public string TableName { get; set; } = string.Empty;
    public string ColumnName { get; set; } = string.Empty;
}

public sealed class ColumnStatsResult
{
    public bool Success { get; set; }
    public long TotalRows { get; set; }
    public long NonNullCount { get; set; }
    public long NullCount { get; set; }
    public long DistinctCount { get; set; }
    public string? MinValue { get; set; }
    public string? MaxValue { get; set; }
    public string? AvgValue { get; set; }
    public string? ExecutedSql { get; set; }
    public string? Error { get; set; }
}
