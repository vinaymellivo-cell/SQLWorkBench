namespace ConsoleApp1;

public sealed class DatabaseServer
{
    public string ServerName { get; set; } = string.Empty;
    public string ServerVersion { get; set; } = string.Empty;
    public DateTime SnapshotUtc { get; set; }
    public List<DatabaseSchema> Databases { get; set; } = [];
}
