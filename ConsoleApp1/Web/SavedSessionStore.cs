using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.DataProtection;

namespace ConsoleApp1;

public sealed class SavedSessionInput
{
    public string Name { get; set; } = string.Empty;
    public string? Folder { get; set; }
    public DatabaseProvider Provider { get; set; }
    public string Host { get; set; } = string.Empty;
    public int? Port { get; set; }
    public string? Username { get; set; }
    public string? Password { get; set; }
    public bool ClearPassword { get; set; }
    public string? DatabaseName { get; set; }
    public bool IntegratedSecurity { get; set; }
    public bool Encrypt { get; set; } = true;
    public bool TrustServerCertificate { get; set; }
}

public sealed record SavedSessionDto(
    string Id,
    string Name,
    string? Folder,
    DatabaseProvider Provider,
    string Host,
    int? Port,
    string? Username,
    bool HasPassword,
    string? DatabaseName,
    bool IntegratedSecurity,
    bool Encrypt,
    bool TrustServerCertificate,
    DateTimeOffset CreatedUtc,
    DateTimeOffset? LastUsedUtc);

internal sealed class SavedSessionRecord
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Folder { get; set; }
    public DatabaseProvider Provider { get; set; }
    public string Host { get; set; } = string.Empty;
    public int? Port { get; set; }
    public string? Username { get; set; }
    public string? EncryptedPassword { get; set; }
    public string? DatabaseName { get; set; }
    public bool IntegratedSecurity { get; set; }
    public bool Encrypt { get; set; } = true;
    public bool TrustServerCertificate { get; set; }
    public DateTimeOffset CreatedUtc { get; set; }
    public DateTimeOffset? LastUsedUtc { get; set; }
}

internal sealed class SavedSessionStore
{
    private const string ProtectorPurpose = "ConsoleApp1.SavedSessions.Password.v1";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly string _filePath;
    private readonly IDataProtector _protector;
    private readonly Lock _gate = new();

    public SavedSessionStore(IDataProtectionProvider dataProtectionProvider, string? storageDirectory = null)
    {
        string directory = string.IsNullOrWhiteSpace(storageDirectory)
            ? GetDefaultStorageDirectory()
            : storageDirectory;
        Directory.CreateDirectory(directory);
        _filePath = Path.Combine(directory, "sessions.json");
        _protector = dataProtectionProvider.CreateProtector(ProtectorPurpose);
    }

    public static string GetDefaultStorageDirectory()
    {
        string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string root = string.IsNullOrWhiteSpace(localAppData)
            ? AppContext.BaseDirectory
            : localAppData;
        return Path.Combine(root, "ConsoleApp1");
    }

    public IReadOnlyList<SavedSessionDto> List()
    {
        lock (_gate)
        {
            return LoadUnsafe()
                .OrderBy(item => item.Folder ?? string.Empty, StringComparer.OrdinalIgnoreCase)
                .ThenBy(item => item.Name, StringComparer.OrdinalIgnoreCase)
                .Select(ToDto)
                .ToList();
        }
    }

    public SavedSessionDto Create(SavedSessionInput input)
    {
        ValidateInput(input);
        lock (_gate)
        {
            List<SavedSessionRecord> records = LoadUnsafe();
            var record = new SavedSessionRecord
            {
                Id = "sess-" + Guid.NewGuid().ToString("N")[..12],
                Name = input.Name.Trim(),
                Folder = NormalizeOptional(input.Folder),
                Provider = input.Provider,
                Host = input.Host.Trim(),
                Port = input.Port,
                Username = NormalizeOptional(input.Username),
                EncryptedPassword = ProtectPassword(input.IntegratedSecurity ? null : input.Password),
                DatabaseName = NormalizeOptional(input.DatabaseName),
                IntegratedSecurity = input.Provider == DatabaseProvider.SqlServer && input.IntegratedSecurity,
                Encrypt = input.Encrypt,
                TrustServerCertificate = input.Provider == DatabaseProvider.SqlServer && input.TrustServerCertificate,
                CreatedUtc = DateTimeOffset.UtcNow
            };
            records.Add(record);
            SaveUnsafe(records);
            return ToDto(record);
        }
    }

    public SavedSessionDto? Update(string id, SavedSessionInput input)
    {
        ValidateInput(input);
        lock (_gate)
        {
            List<SavedSessionRecord> records = LoadUnsafe();
            SavedSessionRecord? existing = records.FirstOrDefault(item => string.Equals(item.Id, id, StringComparison.Ordinal));
            if (existing == null)
            {
                return null;
            }

            bool integrated = input.Provider == DatabaseProvider.SqlServer && input.IntegratedSecurity;
            existing.Name = input.Name.Trim();
            existing.Folder = NormalizeOptional(input.Folder);
            existing.Provider = input.Provider;
            existing.Host = input.Host.Trim();
            existing.Port = input.Port;
            existing.Username = integrated ? null : NormalizeOptional(input.Username);
            existing.DatabaseName = NormalizeOptional(input.DatabaseName);
            existing.IntegratedSecurity = integrated;
            existing.Encrypt = input.Encrypt;
            existing.TrustServerCertificate = input.Provider == DatabaseProvider.SqlServer && input.TrustServerCertificate;

            if (integrated || input.ClearPassword)
            {
                existing.EncryptedPassword = null;
            }
            else if (!string.IsNullOrEmpty(input.Password))
            {
                existing.EncryptedPassword = ProtectPassword(input.Password);
            }

            SaveUnsafe(records);
            return ToDto(existing);
        }
    }

    public bool Delete(string id)
    {
        lock (_gate)
        {
            List<SavedSessionRecord> records = LoadUnsafe();
            int removed = records.RemoveAll(item => string.Equals(item.Id, id, StringComparison.Ordinal));
            if (removed == 0)
            {
                return false;
            }

            SaveUnsafe(records);
            return true;
        }
    }

    public ConnectionInput? ResolveConnectionInput(string id, bool markUsed = false)
    {
        lock (_gate)
        {
            List<SavedSessionRecord> records = LoadUnsafe();
            SavedSessionRecord? record = records.FirstOrDefault(item => string.Equals(item.Id, id, StringComparison.Ordinal));
            if (record == null)
            {
                return null;
            }

            string? password = UnprotectPassword(record.EncryptedPassword);
            if (markUsed)
            {
                record.LastUsedUtc = DateTimeOffset.UtcNow;
                SaveUnsafe(records);
            }

            return new ConnectionInput
            {
                Provider = record.Provider,
                Host = record.Host,
                Port = record.Port,
                Username = record.Username,
                Password = password,
                DatabaseName = record.DatabaseName,
                IntegratedSecurity = record.IntegratedSecurity,
                Encrypt = record.Encrypt,
                TrustServerCertificate = record.TrustServerCertificate
            };
        }
    }

    private static void ValidateInput(SavedSessionInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Name))
        {
            throw new ArgumentException("Session name is required.", nameof(input.Name));
        }

        if (string.IsNullOrWhiteSpace(input.Host))
        {
            throw new ArgumentException("Server address is required.", nameof(input.Host));
        }

        if (input.Port is < 1 or > 65535)
        {
            throw new ArgumentOutOfRangeException(nameof(input.Port), "Port must be between 1 and 65535.");
        }

        if (input.Provider != DatabaseProvider.SqlServer || !input.IntegratedSecurity)
        {
            if (string.IsNullOrWhiteSpace(input.Username))
            {
                throw new ArgumentException("Username is required for this authentication mode.", nameof(input.Username));
            }
        }
    }

    private string? ProtectPassword(string? password) =>
        string.IsNullOrEmpty(password) ? null : _protector.Protect(password);

    private string? UnprotectPassword(string? encryptedPassword)
    {
        if (string.IsNullOrEmpty(encryptedPassword))
        {
            return null;
        }

        try
        {
            return _protector.Unprotect(encryptedPassword);
        }
        catch (CryptographicException ex)
        {
            throw new InvalidOperationException(
                "Saved password could not be decrypted with the current Data Protection keys. Re-enter the password and save the session again.",
                ex);
        }
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static SavedSessionDto ToDto(SavedSessionRecord record) => new(
        record.Id,
        record.Name,
        record.Folder,
        record.Provider,
        record.Host,
        record.Port,
        record.Username,
        !string.IsNullOrEmpty(record.EncryptedPassword),
        record.DatabaseName,
        record.IntegratedSecurity,
        record.Encrypt,
        record.TrustServerCertificate,
        record.CreatedUtc,
        record.LastUsedUtc);

    private List<SavedSessionRecord> LoadUnsafe()
    {
        if (!File.Exists(_filePath))
        {
            return [];
        }

        string json = File.ReadAllText(_filePath);
        if (string.IsNullOrWhiteSpace(json))
        {
            return [];
        }

        return JsonSerializer.Deserialize<List<SavedSessionRecord>>(json, JsonOptions) ?? [];
    }

    private void SaveUnsafe(List<SavedSessionRecord> records)
    {
        string tempPath = _filePath + ".tmp";
        string json = JsonSerializer.Serialize(records, JsonOptions);
        File.WriteAllText(tempPath, json);
        File.Move(tempPath, _filePath, overwrite: true);
    }
}
