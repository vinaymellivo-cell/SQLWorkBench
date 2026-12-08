namespace ConsoleApp1.Tests;

public sealed class TableDesignerSqlBuilderTests
{
    [Fact]
    public void BuildDesignerPlan_GeneratesMysqlRichColumnAndTableOptionsSql()
    {
        IDatabaseAdapter mysql = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.MySql);
        var table = new TableSchema
        {
            TableName = "address",
            Engine = "InnoDB",
            Comment = "",
            Columns =
            [
                new ColumnSchema { ColumnName = "id", ColumnType = "smallint unsigned", DataType = "smallint", IsIdentity = true, IsNullable = false },
                new ColumnSchema { ColumnName = "postal", ColumnType = "varchar(10)", DataType = "varchar", Length = 10, IsNullable = true }
            ]
        };

        var request = new TableStructureRequest
        {
            DatabaseName = "sakila",
            TableName = "address",
            NewTableName = "address_v2",
            TableComment = "Address master",
            Engine = "MyISAM",
            AutoIncrementValue = 500,
            Columns =
            [
                new TableColumnDefinitionRequest
                {
                    OriginalName = "id",
                    ColumnName = "id",
                    ColumnType = "int",
                    IsUnsigned = true,
                    Zerofill = true,
                    IsNullable = false,
                    DefaultMode = "AutoIncrement",
                    Comment = "PK id"
                },
                new TableColumnDefinitionRequest
                {
                    OriginalName = null,
                    ColumnName = "full_tag",
                    ColumnType = "varchar",
                    LengthOrSet = "40",
                    IsNullable = true,
                    ComputedExpression = "CONCAT(postal, '-X')",
                    Virtuality = "VIRTUAL",
                    IsInvisible = true
                }
            ]
        };

        (List<string> statements, _) = TableDesignerSqlBuilder.BuildDesignerPlan(mysql, "sakila", table, request);
        string joined = string.Join("\n", statements);

        Assert.Contains("ENGINE = MyISAM", joined);
        Assert.Contains("AUTO_INCREMENT = 500", joined);
        Assert.Contains("COMMENT = 'Address master'", joined);
        Assert.Contains("DROP COLUMN `postal`", joined);
        Assert.Contains("MODIFY COLUMN `id` int UNSIGNED ZEROFILL NOT NULL AUTO_INCREMENT COMMENT 'PK id' FIRST", joined);
        Assert.Contains("ADD COLUMN `full_tag` varchar(40) GENERATED ALWAYS AS (CONCAT(postal, '-X')) VIRTUAL NULL INVISIBLE AFTER `id`", joined);
        Assert.Contains("RENAME TABLE `address` TO `address_v2`;", joined);
    }

    [Fact]
    public void BuildDesignerPlan_SupportsPostgresAndSqlServer()
    {
        IDatabaseAdapter pg = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.PostgreSql);
        IDatabaseAdapter sql = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.SqlServer);

        var table = new TableSchema
        {
            TableName = "dbo.orders",
            Columns =
            [
                new ColumnSchema { ColumnName = "total", ColumnType = "int", DataType = "int", IsNullable = true }
            ]
        };

        (List<string> pgStmts, _) = TableDesignerSqlBuilder.BuildDesignerPlan(pg, "db", table, new TableStructureRequest
        {
            DatabaseName = "db",
            TableName = "public.orders",
            NewTableName = "public.orders_new",
            TableComment = "Orders table",
            Columns =
            [
                new TableColumnDefinitionRequest { OriginalName = "total", ColumnName = "total_amt", ColumnType = "bigint", IsNullable = false }
            ]
        });
        string pgJoined = string.Join("\n", pgStmts);
        Assert.Contains("COMMENT ON TABLE", pgJoined);
        Assert.Contains("RENAME COLUMN \"total\" TO \"total_amt\"", pgJoined);
        Assert.Contains("RENAME TO \"orders_new\"", pgJoined);

        (List<string> sqlStmts, _) = TableDesignerSqlBuilder.BuildDesignerPlan(sql, "OrdersDB", table, new TableStructureRequest
        {
            DatabaseName = "OrdersDB",
            TableName = "dbo.orders",
            Columns =
            [
                new TableColumnDefinitionRequest { OriginalName = "total", ColumnName = "total", ColumnType = "bigint", IsNullable = false }
            ]
        });
        Assert.Contains("ALTER TABLE \"dbo\".\"orders\" ALTER COLUMN \"total\" bigint NOT NULL;", sqlStmts);
    }

    [Fact]
    public void BuildDesignerPlan_FormatsTextDefaultAndOnUpdateCurrentTimestamp()
    {
        IDatabaseAdapter mysql = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.MySql);
        var table = new TableSchema
        {
            TableName = "events",
            Columns =
            [
                new ColumnSchema { ColumnName = "status", ColumnType = "varchar(20)", DataType = "varchar", Length = 20, IsNullable = false },
                new ColumnSchema { ColumnName = "updated_at", ColumnType = "timestamp", DataType = "timestamp", IsNullable = false }
            ]
        };

        (List<string> stmts, _) = TableDesignerSqlBuilder.BuildDesignerPlan(mysql, "db", table, new TableStructureRequest
        {
            DatabaseName = "db",
            TableName = "events",
            Columns =
            [
                new TableColumnDefinitionRequest
                {
                    OriginalName = "status",
                    ColumnName = "status",
                    ColumnType = "varchar",
                    LengthOrSet = "20",
                    IsNullable = false,
                    DefaultMode = "Text",
                    DefaultExpression = "it's active"
                },
                new TableColumnDefinitionRequest
                {
                    OriginalName = "updated_at",
                    ColumnName = "updated_at",
                    ColumnType = "timestamp",
                    IsNullable = false,
                    DefaultMode = "CurrentTimestamp",
                    OnUpdateCurrentTimestamp = true
                }
            ]
        });

        string joined = string.Join("\n", stmts);
        Assert.Contains("DEFAULT 'it''s active'", joined);
        Assert.Contains("DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP", joined);
    }
}
