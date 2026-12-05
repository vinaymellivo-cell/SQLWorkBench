namespace ConsoleApp1;

/// <summary>
/// Returns the matching <see cref="IDatabaseAdapter"/> for a configured database provider.
/// </summary>
public static class DatabaseAdapterFactory
{
    private static readonly IDatabaseAdapter MySql = new MySqlAdapter();
    private static readonly IDatabaseAdapter PostgreSql = new PostgreSqlAdapter();
    private static readonly IDatabaseAdapter SqlServer = new SqlServerAdapter();

    public static IDatabaseAdapter GetAdapter(DatabaseProvider provider) => provider switch
    {
        DatabaseProvider.MySql => MySql,
        DatabaseProvider.PostgreSql => PostgreSql,
        DatabaseProvider.SqlServer => SqlServer,
        _ => throw new ArgumentOutOfRangeException(nameof(provider), provider, "Unsupported database provider.")
    };
}
