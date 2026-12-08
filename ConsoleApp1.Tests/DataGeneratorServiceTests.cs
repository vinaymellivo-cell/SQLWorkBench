namespace ConsoleApp1.Tests;

public sealed class DataGeneratorServiceTests
{
    [Fact]
    public void BuildRow_RespectsNullPercentPrimaryKeysAndBounds()
    {
        var insertable = new List<ColumnSchema>
        {
            new() { ColumnName = "code", ColumnType = "varchar(4)", DataType = "varchar", Length = 4, IsNullable = false },
            new() { ColumnName = "rating", ColumnType = "enum('G','PG','PG-13')", DataType = "enum", IsNullable = true },
            new() { ColumnName = "price", ColumnType = "decimal(5,2)", DataType = "decimal", Precision = 5, Scale = 2, IsNullable = false },
            new() { ColumnName = "tiny_u", ColumnType = "tinyint unsigned", DataType = "tinyint", IsNullable = false },
            new() { ColumnName = "note", ColumnType = "varchar(20)", DataType = "varchar", Length = 20, IsNullable = true }
        };

        var pkCols = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "code" };
        var uniqueCols = new HashSet<string>(pkCols, StringComparer.OrdinalIgnoreCase);
        var fkPools = new Dictionary<string, DataGeneratorService.FkPool>(StringComparer.OrdinalIgnoreCase);
        var offsets = new Dictionary<string, long>(StringComparer.OrdinalIgnoreCase);
        var rng = new Random(42);

        var seenCodes = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < 1000; i++)
        {
            Dictionary<string, object?> row = DataGeneratorService.BuildRow(
                DatabaseProvider.MySql, insertable, pkCols, uniqueCols,
                fkPools, offsets, nullPercent: 100, rowIndex: i, rng);

            string? code = row["code"]?.ToString();
            Assert.NotNull(code);
            Assert.True(code!.Length <= 4, $"Expected length <= 4, got '{code}'");
            Assert.True(seenCodes.Add(code), $"Duplicate PK generated: {code}");

            // Nullable non-PK column should be null when nullPercent = 100
            Assert.Null(row["note"]);

            // NOT NULL decimal(5,2) must be <= 999.99 and non-null
            Assert.NotNull(row["price"]);
            decimal price = Assert.IsType<decimal>(row["price"]);
            Assert.InRange(price, 0m, 999.99m);

            // tinyint unsigned must be byte 0..255
            Assert.IsType<byte>(row["tiny_u"]);
        }
    }

    [Fact]
    public void GenerateTypedValue_ParsesMysqlEnumAndStaysInTimestampRange()
    {
        var enumCol = new ColumnSchema { ColumnName = "rating", ColumnType = "enum('G','PG','PG-13')", DataType = "enum" };
        var tsCol = new ColumnSchema { ColumnName = "created_at", ColumnType = "timestamp", DataType = "timestamp" };
        var rng = new Random(7);

        for (int i = 0; i < 20; i++)
        {
            string rating = Assert.IsType<string>(DataGeneratorService.GenerateTypedValue(DatabaseProvider.MySql, enumCol, false, i + 1, rng));
            Assert.Contains(rating, new[] { "G", "PG", "PG-13" });

            DateTime ts = Assert.IsType<DateTime>(DataGeneratorService.GenerateTypedValue(DatabaseProvider.MySql, tsCol, false, i + 1, rng));
            Assert.InRange(ts, new DateTime(1970, 1, 2), new DateTime(2037, 12, 31));
        }
    }
}
