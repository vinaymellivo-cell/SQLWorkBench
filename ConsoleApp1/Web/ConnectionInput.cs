using Microsoft.Data.SqlClient;
using MySql.Data.MySqlClient;
using Npgsql;

namespace ConsoleApp1;

public sealed class ConnectionInput
{
    public DatabaseProvider Provider { get; set; }
    public string Host { get; set; } = string.Empty;
    public int? Port { get; set; }
    public string? Username { get; set; }
    public string? Password { get; set; }
    public string? DatabaseName { get; set; }
    public bool IntegratedSecurity { get; set; }
    public bool Encrypt { get; set; } = true;
    public bool TrustServerCertificate { get; set; }

    public ConnectionInput Copy() => new()
    {
        Provider = Provider,
        Host = Host,
        Port = Port,
        Username = Username,
        Password = Password,
        DatabaseName = DatabaseName,
        IntegratedSecurity = IntegratedSecurity,
        Encrypt = Encrypt,
        TrustServerCertificate = TrustServerCertificate
    };

    public string BuildConnectionString()
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(Host);
        if (Port is < 1 or > 65535)
        {
            throw new ArgumentOutOfRangeException(nameof(Port), "Port must be between 1 and 65535.");
        }

        if (Provider != DatabaseProvider.SqlServer || !IntegratedSecurity)
        {
            if (string.IsNullOrWhiteSpace(Username))
            {
                throw new ArgumentException("Username is required for this authentication mode.", nameof(Username));
            }
        }

        return Provider switch
        {
            DatabaseProvider.MySql => BuildMySql(),
            DatabaseProvider.PostgreSql => BuildPostgreSql(),
            DatabaseProvider.SqlServer => BuildSqlServer(),
            _ => throw new ArgumentOutOfRangeException(nameof(Provider), "Unsupported database provider.")
        };
    }

    private string BuildMySql()
    {
        var builder = new MySqlConnectionStringBuilder
        {
            Server = Host,
            UserID = Username,
            Password = Password,
            Database = DatabaseName ?? string.Empty
        };
        if (Port.HasValue) builder.Port = (uint)Port.Value;
        builder["SslMode"] = Encrypt ? "Required" : "None";
        return builder.ConnectionString;
    }

    private string BuildPostgreSql()
    {
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = Host,
            Username = Username,
            Password = Password,
            Database = DatabaseName ?? string.Empty
        };
        if (Port.HasValue) builder.Port = Port.Value;
        builder["SSL Mode"] = Encrypt ? "Require" : "Disable";
        return builder.ConnectionString;
    }

    private string BuildSqlServer()
    {
        var builder = new SqlConnectionStringBuilder
        {
            DataSource = Port.HasValue ? $"{Host},{Port.Value}" : Host,
            InitialCatalog = DatabaseName ?? string.Empty,
            IntegratedSecurity = IntegratedSecurity,
            Encrypt = Encrypt,
            TrustServerCertificate = TrustServerCertificate
        };
        if (!IntegratedSecurity)
        {
            builder.UserID = Username;
            builder.Password = Password;
        }
        return builder.ConnectionString;
    }
}
