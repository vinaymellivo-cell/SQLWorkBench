namespace ConsoleApp1.Tests;

public sealed class TableIndexSqlBuilderTests
{
    private static TableSchema SampleTable(string name = "actor") => new()
    {
        TableName = name,
        TableType = "BASE TABLE"
    };

    [Fact]
    public void Build_GeneratesProviderSpecificIndexOperations()
    {
        IDatabaseAdapter mysql = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.MySql);
        IDatabaseAdapter pg = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.PostgreSql);
        IDatabaseAdapter sql = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.SqlServer);

        (IReadOnlyList<string> mysqlAdd, _) = TableIndexSqlBuilder.Build(mysql, "sakila", SampleTable(), new TableIndexRequest
        {
            Operation = TableIndexOperation.Add,
            IndexName = "idx_actor_name",
            Columns = ["first_name", "last_name"],
            IsUnique = true,
            IndexType = "BTREE"
        });
        Assert.Equal("CREATE UNIQUE INDEX `idx_actor_name` ON `actor` (`first_name`, `last_name`) USING BTREE;", mysqlAdd[0]);

        (IReadOnlyList<string> mysqlDrop, _) = TableIndexSqlBuilder.Build(mysql, "sakila", SampleTable(), new TableIndexRequest
        {
            Operation = TableIndexOperation.Drop,
            IndexName = "idx_actor_name"
        });
        Assert.Equal("DROP INDEX `idx_actor_name` ON `actor`;", mysqlDrop[0]);

        (IReadOnlyList<string> pgRebuild, _) = TableIndexSqlBuilder.Build(pg, "sakila", SampleTable("public.actor"), new TableIndexRequest
        {
            Operation = TableIndexOperation.Rebuild,
            IndexName = "idx_actor_name"
        });
        Assert.Equal("REINDEX INDEX public.idx_actor_name;", pgRebuild[0]);

        (IReadOnlyList<string> sqlReorg, _) = TableIndexSqlBuilder.Build(sql, "OrdersDB", SampleTable("dbo.actor"), new TableIndexRequest
        {
            Operation = TableIndexOperation.Reorganize,
            IndexName = "idx_actor_name"
        });
        Assert.Equal("ALTER INDEX \"idx_actor_name\" ON \"dbo\".\"actor\" REORGANIZE;", sqlReorg[0]);

        (IReadOnlyList<string> sqlRename, _) = TableIndexSqlBuilder.Build(sql, "OrdersDB", SampleTable("dbo.actor"), new TableIndexRequest
        {
            Operation = TableIndexOperation.Rename,
            IndexName = "idx_old",
            NewIndexName = "idx_new"
        });
        Assert.Equal("EXEC sp_rename N'dbo.actor.idx_old', N'idx_new', N'INDEX';", sqlRename[0]);
    }
}
