using System.Data.Common;
using Microsoft.Data.SqlClient;
using MySql.Data.MySqlClient;
using Npgsql;

namespace ConsoleApp1;

internal static class ProviderConnectionFactory
{
    public static DbConnection CreateConnection(DatabaseProvider provider, string connectionString, string? databaseName = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);

        string configuredConnectionString = string.IsNullOrWhiteSpace(databaseName)
            ? connectionString
            : WithDatabase(provider, connectionString, databaseName);

        return provider switch
        {
            DatabaseProvider.MySql => new MySqlConnection(configuredConnectionString),
            DatabaseProvider.PostgreSql => new NpgsqlConnection(configuredConnectionString),
            DatabaseProvider.SqlServer => new SqlConnection(configuredConnectionString),
            _ => throw new ArgumentOutOfRangeException(nameof(provider), provider, "Unsupported database provider.")
        };
    }

    public static string QuoteIdentifier(DatabaseProvider provider, string identifier)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(identifier);
        return provider switch
        {
            DatabaseProvider.MySql => "`" + identifier.Replace("`", "``", StringComparison.Ordinal) + "`",
            DatabaseProvider.PostgreSql or DatabaseProvider.SqlServer => "\"" + identifier.Replace("\"", "\"\"", StringComparison.Ordinal) + "\"",
            _ => throw new ArgumentOutOfRangeException(nameof(provider), provider, "Unsupported database provider.")
        };
    }

    private static string WithDatabase(DatabaseProvider provider, string connectionString, string databaseName) => provider switch
    {
        DatabaseProvider.MySql => SetMySqlDatabase(connectionString, databaseName),
        DatabaseProvider.PostgreSql => SetPostgreSqlDatabase(connectionString, databaseName),
        DatabaseProvider.SqlServer => SetSqlServerDatabase(connectionString, databaseName),
        _ => throw new ArgumentOutOfRangeException(nameof(provider), provider, "Unsupported database provider.")
    };

    private static string SetMySqlDatabase(string connectionString, string databaseName)
    {
        var builder = new MySqlConnectionStringBuilder(connectionString) { Database = databaseName };
        return builder.ConnectionString;
    }

    private static string SetPostgreSqlDatabase(string connectionString, string databaseName)
    {
        var builder = new NpgsqlConnectionStringBuilder(connectionString) { Database = databaseName };
        return builder.ConnectionString;
    }

    private static string SetSqlServerDatabase(string connectionString, string databaseName)
    {
        var builder = new SqlConnectionStringBuilder(connectionString) { InitialCatalog = databaseName };
        return builder.ConnectionString;
    }
}
