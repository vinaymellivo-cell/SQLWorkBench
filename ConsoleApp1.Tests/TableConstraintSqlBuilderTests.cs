namespace ConsoleApp1.Tests;

public sealed class TableConstraintSqlBuilderTests
{
    private static TableSchema SampleTable(string name = "orders") => new()
    {
        TableName = name,
        TableType = "BASE TABLE"
    };

    [Fact]
    public void Build_GeneratesProviderSpecificConstraintOperations()
    {
        IDatabaseAdapter mysql = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.MySql);
        IDatabaseAdapter pg = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.PostgreSql);
        IDatabaseAdapter sql = DatabaseAdapterFactory.GetAdapter(DatabaseProvider.SqlServer);

        (IReadOnlyList<string> fkAdd, _) = TableConstraintSqlBuilder.Build(mysql, "sakila", SampleTable(), new TableConstraintRequest
        {
            Operation = TableConstraintOperation.Add,
            ConstraintType = TableConstraintType.ForeignKey,
            ConstraintName = "fk_orders_customer",
            Columns = ["customer_id"],
            ReferencedTable = "customer",
            ReferencedColumns = ["customer_id"],
            OnDelete = "CASCADE"
        });
        Assert.Equal("ALTER TABLE `orders` ADD CONSTRAINT `fk_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customer` (`customer_id`) ON DELETE CASCADE;", fkAdd[0]);

        (IReadOnlyList<string> mysqlDropFk, _) = TableConstraintSqlBuilder.Build(mysql, "sakila", SampleTable(), new TableConstraintRequest
        {
            Operation = TableConstraintOperation.Drop,
            ConstraintType = TableConstraintType.ForeignKey,
            ConstraintName = "fk_orders_customer"
        });
        Assert.Equal("ALTER TABLE `orders` DROP FOREIGN KEY `fk_orders_customer`;", mysqlDropFk[0]);

        (IReadOnlyList<string> pgRename, _) = TableConstraintSqlBuilder.Build(pg, "sakila", SampleTable("public.orders"), new TableConstraintRequest
        {
            Operation = TableConstraintOperation.Rename,
            ConstraintType = TableConstraintType.Check,
            ConstraintName = "chk_old",
            NewConstraintName = "chk_new"
        });
        Assert.Equal("ALTER TABLE \"public\".\"orders\" RENAME CONSTRAINT \"chk_old\" TO \"chk_new\";", pgRename[0]);

        (IReadOnlyList<string> sqlDisable, _) = TableConstraintSqlBuilder.Build(sql, "OrdersDB", SampleTable("dbo.orders"), new TableConstraintRequest
        {
            Operation = TableConstraintOperation.Disable,
            ConstraintType = TableConstraintType.ForeignKey,
            ConstraintName = "fk_orders_customer"
        });
        Assert.Equal("ALTER TABLE \"dbo\".\"orders\" NOCHECK CONSTRAINT \"fk_orders_customer\";", sqlDisable[0]);

        (IReadOnlyList<string> sqlEnable, _) = TableConstraintSqlBuilder.Build(sql, "OrdersDB", SampleTable("dbo.orders"), new TableConstraintRequest
        {
            Operation = TableConstraintOperation.Enable,
            ConstraintType = TableConstraintType.ForeignKey,
            ConstraintName = "fk_orders_customer"
        });
        Assert.Equal("ALTER TABLE \"dbo\".\"orders\" WITH CHECK CHECK CONSTRAINT \"fk_orders_customer\";", sqlEnable[0]);

        (IReadOnlyList<string> mysqlDisableCheck, _) = TableConstraintSqlBuilder.Build(mysql, "sakila", SampleTable(), new TableConstraintRequest
        {
            Operation = TableConstraintOperation.Disable,
            ConstraintType = TableConstraintType.Check,
            ConstraintName = "chk_amount"
        });
        Assert.Equal("ALTER TABLE `orders` ALTER CHECK `chk_amount` NOT ENFORCED;", mysqlDisableCheck[0]);
    }
}
