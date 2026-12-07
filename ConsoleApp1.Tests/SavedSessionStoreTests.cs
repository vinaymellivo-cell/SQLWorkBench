using Microsoft.AspNetCore.DataProtection;

namespace ConsoleApp1.Tests;

public sealed class SavedSessionStoreTests
{
    [Fact]
    public void CreateUpdateResolveDelete_EncryptsPasswordAtRestAndPreservesBlankUpdates()
    {
        string tempDir = Path.Combine(Path.GetTempPath(), "ConsoleApp1Tests_" + Guid.NewGuid().ToString("N"));
        try
        {
            var provider = new EphemeralDataProtectionProvider();
            var store = new SavedSessionStore(provider, tempDir);

            SavedSessionDto created = store.Create(new SavedSessionInput
            {
                Name = "Local MySQL",
                Folder = "Local",
                Provider = DatabaseProvider.MySql,
                Host = "localhost",
                Port = 3306,
                Username = "root",
                Password = "SuperSecretPassword!123",
                DatabaseName = "sakila",
                Encrypt = false
            });

            Assert.True(created.HasPassword);
            Assert.Equal("Local MySQL", created.Name);
            Assert.Equal("Local", created.Folder);

            string rawJson = File.ReadAllText(Path.Combine(tempDir, "sessions.json"));
            Assert.DoesNotContain("SuperSecretPassword!123", rawJson, StringComparison.Ordinal);

            ConnectionInput? resolved = store.ResolveConnectionInput(created.Id, markUsed: true);
            Assert.NotNull(resolved);
            Assert.Equal("SuperSecretPassword!123", resolved.Password);
            Assert.Equal("sakila", resolved.DatabaseName);

            SavedSessionDto? updatedBlankPassword = store.Update(created.Id, new SavedSessionInput
            {
                Name = "Local MySQL Updated",
                Folder = "Local",
                Provider = DatabaseProvider.MySql,
                Host = "127.0.0.1",
                Port = 3306,
                Username = "root",
                Password = "",
                DatabaseName = "world",
                Encrypt = false
            });

            Assert.NotNull(updatedBlankPassword);
            Assert.True(updatedBlankPassword.HasPassword);
            Assert.Equal("SuperSecretPassword!123", store.ResolveConnectionInput(created.Id)!.Password);

            SavedSessionDto? cleared = store.Update(created.Id, new SavedSessionInput
            {
                Name = "Local MySQL Updated",
                Folder = "Local",
                Provider = DatabaseProvider.MySql,
                Host = "127.0.0.1",
                Port = 3306,
                Username = "root",
                Password = "",
                ClearPassword = true,
                DatabaseName = "world",
                Encrypt = false
            });

            Assert.NotNull(cleared);
            Assert.False(cleared.HasPassword);
            Assert.Null(store.ResolveConnectionInput(created.Id)!.Password);

            Assert.True(store.Delete(created.Id));
            Assert.Empty(store.List());
        }
        finally
        {
            if (Directory.Exists(tempDir))
            {
                Directory.Delete(tempDir, recursive: true);
            }
        }
    }
}
