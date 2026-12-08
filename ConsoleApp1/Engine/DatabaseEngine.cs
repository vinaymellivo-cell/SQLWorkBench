using System.Data.Common;
using System.Globalization;
using System.Text.Json;

namespace ConsoleApp1;

/// <summary>
/// Central coordinator that validates policies and runs schema or row operations across any supported database provider.
/// </summary>
public sealed class DatabaseEngine
{
    private readonly EngineConfig _config;
    private readonly SchemaReader _schemaReader;
    private readonly ISchemaCache _schemaCache;
    private readonly TableDataService _tableDataService;
    private readonly IReadOnlyDictionary<EngineOperation, IEngineOperationHandler> _handlers;
    private static readonly string[] NumericColumnTypePrefixes =
    [
        "tinyint", "smallint", "mediumint", "int", "integer", "bigint", "serial", "smallserial", "bigserial",
        "decimal", "numeric", "number", "real", "float", "double", "money", "smallmoney"
    ];

    public DatabaseEngine(
        EngineConfig config,
        SchemaReader? schemaReader = null,
        ISchemaCache? schemaCache = null,
        TableDataService? tableDataService = null)
    {
        _config = config ?? throw new ArgumentNullException(nameof(config));
        _schemaReader = schemaReader ?? new SchemaReader(
            _config.GetSnapshotDirectory(),
            _config.SnapshotFileName);
        _schemaCache = schemaCache ?? new SchemaCache(
            _schemaReader,
            _config.MetadataCacheMode);
        _tableDataService = tableDataService ?? new TableDataService(_schemaCache);

        _handlers = new Dictionary<EngineOperation, IEngineOperationHandler>
        {
            [EngineOperation.Inspect] = new InspectSchemaHandler(_schemaReader, _schemaCache, _config, saveSnapshot: false),
            [EngineOperation.Refresh] = new InspectSchemaHandler(_schemaReader, _schemaCache, _config, saveSnapshot: true),
            [EngineOperation.Select] = new ReadRowsHandler(_tableDataService, _config),
            [EngineOperation.Insert] = new InsertRowHandler(_tableDataService),
            [EngineOperation.Update] = new UpdateRowsHandler(_tableDataService),
            [EngineOperation.Delete] = new DeleteRowsHandler(_tableDataService)
        };
    }

    public EngineResult Execute(EngineRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        try
        {
            PreparedRequest prepared = PrepareAndValidate(request);
            return Dispatch(prepared, existingConnection: null, transaction: null);
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return EngineResult.Fail(request.Operation, ex.Message, request.DryRun);
        }
    }

    public IReadOnlyList<EngineResult> ExecuteBatch(
        IReadOnlyList<EngineRequest> requests,
        bool transactional = true)
    {
        ArgumentNullException.ThrowIfNull(requests);
        if (requests.Count == 0)
        {
            throw new ArgumentException("At least one request is required for batch execution.", nameof(requests));
        }

        if (!transactional || requests.All(request => request.DryRun))
        {
            var results = new List<EngineResult>(requests.Count);
            foreach (EngineRequest request in requests)
            {
                EngineResult result = Execute(request);
                results.Add(result);
                if (!result.Success)
                {
                    break;
                }
            }

            return results;
        }

        List<PreparedRequest> prepared = new(requests.Count);
        try
        {
            foreach (EngineRequest request in requests)
            {
                if (request.DryRun)
                {
                    throw new InvalidOperationException("Cannot mix DryRun and live operations inside a transactional batch.");
                }

                if (request.Operation is EngineOperation.Inspect or EngineOperation.Refresh)
                {
                    throw new InvalidOperationException("Schema Inspect/Refresh operations cannot run inside a transactional CRUD batch.");
                }

                prepared.Add(PrepareAndValidate(request));
            }
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return [EngineResult.Fail(requests[prepared.Count].Operation, ex.Message)];
        }

        DatabaseProvider provider = prepared[0].Provider;
        string connectionString = prepared[0].ConnectionString;
        string databaseName = prepared[0].DatabaseName
            ?? throw new ArgumentException("DatabaseName is required for transactional batch execution.");

        for (int i = 1; i < prepared.Count; i++)
        {
            if (prepared[i].Provider != provider ||
                !string.Equals(prepared[i].ConnectionString, connectionString, StringComparison.Ordinal) ||
                !string.Equals(prepared[i].DatabaseName, databaseName, StringComparison.OrdinalIgnoreCase))
            {
                return
                [
                    EngineResult.Fail(
                        prepared[i].Request.Operation,
                        "All operations in a transactional batch must target the same provider, connection, and database.")
                ];
            }
        }

        var batchResults = new List<EngineResult>(prepared.Count);
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        using DbConnection connection = adapter.CreateConnection(connectionString, databaseName);
        connection.Open();
        using DbTransaction transaction = connection.BeginTransaction();

        foreach (PreparedRequest item in prepared)
        {
            try
            {
                batchResults.Add(Dispatch(item, connection, transaction));
            }
            catch (Exception ex) when (IsExpectedExecutionException(ex))
            {
                transaction.Rollback();
                batchResults.Add(EngineResult.Fail(item.Request.Operation, ex.Message, item.Request.DryRun));
                return batchResults;
            }
        }

        transaction.Commit();
        return batchResults;
    }

    public EngineResult GetTableDetails(TableDetailsRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        try
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);
            DatabaseProvider provider = _config.ResolveProvider(request.Connection);
            ValidateAllowedDatabase(request.DatabaseName);

            string connectionString = _config.ResolveConnectionString(request.Connection);
            TableSchema table = _schemaReader.ReadTableDetails(
                provider,
                connectionString,
                request.DatabaseName,
                request.SchemaName,
                request.TableName);

            return new EngineResult
            {
                Success = true,
                Operation = EngineOperation.Inspect,
                Schema = table,
                SupportedColumnTypes = DatabaseAdapterFactory.GetAdapter(provider).GetColumnTypeOptions()
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return EngineResult.Fail(EngineOperation.Inspect, ex.Message);
        }
    }

    public TableStructureResult PreviewTableStructure(TableStructureRequest request)
    {
        try
        {
            TableStructurePlan plan = BuildTableStructurePlan(request);
            return new TableStructureResult
            {
                Success = true,
                Sql = string.Join(Environment.NewLine, plan.Statements),
                Changes = plan.Descriptions
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return new TableStructureResult { Success = false, Error = ex.Message };
        }
    }

    public TableStructureResult ApplyTableStructure(TableStructureRequest request)
    {
        int appliedStatements = 0;
        TableStructurePlan? plan = null;
        try
        {
            if (!_config.AllowWriteOperations)
            {
                throw new InvalidOperationException("Table structure changes are disabled by configuration (AllowWriteOperations = false).");
            }

            plan = BuildTableStructurePlan(request);
            if (plan.Statements.Count == 0)
            {
                return new TableStructureResult { Success = true, Applied = true, Changes = [] };
            }

            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(plan.Provider);
            if (adapter.IsSystemDatabase(plan.DatabaseName))
            {
                throw new InvalidOperationException($"Database '{plan.DatabaseName}' is a system database and cannot be altered.");
            }

            using (DbConnection connection = adapter.CreateConnection(plan.ConnectionString, plan.DatabaseName))
            {
                connection.Open();
                foreach (string statement in plan.Statements)
                {
                    using DbCommand command = connection.CreateCommand();
                    command.CommandText = statement;
                    command.ExecuteNonQuery();
                    appliedStatements++;
                }
            }

            _schemaCache.ClearCache(plan.Provider, plan.DatabaseName, plan.Table.TableName);
            TableSchema refreshed = _schemaReader.ReadTable(
                plan.Provider, plan.ConnectionString, plan.DatabaseName, plan.Table.TableName);
            return new TableStructureResult
            {
                Success = true,
                Applied = true,
                Sql = string.Join(Environment.NewLine, plan.Statements),
                AppliedStatements = appliedStatements,
                Changes = plan.Descriptions,
                Schema = refreshed
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            if (plan != null && appliedStatements > 0)
            {
                _schemaCache.ClearCache(plan.Provider, plan.DatabaseName, plan.Table.TableName);
            }

            return new TableStructureResult
            {
                Success = false,
                Sql = plan != null ? string.Join(Environment.NewLine, plan.Statements) : null,
                AppliedStatements = appliedStatements,
                Changes = plan?.Descriptions ?? [],
                Error = appliedStatements > 0
                    ? $"The database applied {appliedStatements} statement(s) before failing. Refresh the schema and review the table. {ex.Message}"
                    : ex.Message
            };
        }
    }

    public TableIndexResult PreviewTableIndex(TableIndexRequest request)
    {
        try
        {
            (IReadOnlyList<string> statements, string description, _, _, _, _) = BuildTableIndexPlan(request);
            return new TableIndexResult
            {
                Success = true,
                Sql = string.Join(Environment.NewLine, statements),
                Description = description
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return new TableIndexResult { Success = false, Error = ex.Message };
        }
    }

    public TableIndexResult ApplyTableIndex(TableIndexRequest request)
    {
        int appliedStatements = 0;
        IReadOnlyList<string> statements = [];
        string? description = null;
        DatabaseProvider provider = default;
        string connectionString = string.Empty;
        string databaseName = string.Empty;
        string tableName = string.Empty;
        bool hasPlan = false;

        try
        {
            if (!_config.AllowWriteOperations)
            {
                throw new InvalidOperationException("Index changes are disabled by configuration (AllowWriteOperations = false).");
            }

            (statements, description, provider, connectionString, databaseName, tableName) = BuildTableIndexPlan(request);
            hasPlan = true;

            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
            if (adapter.IsSystemDatabase(databaseName))
            {
                throw new InvalidOperationException($"Database '{databaseName}' is a system database and cannot be altered.");
            }

            using (DbConnection connection = adapter.CreateConnection(connectionString, databaseName))
            {
                connection.Open();
                foreach (string statement in statements)
                {
                    using DbCommand command = connection.CreateCommand();
                    command.CommandText = statement;
                    command.ExecuteNonQuery();
                    appliedStatements++;
                }
            }

            _schemaCache.ClearCache(provider, databaseName, tableName);
            TableSchema refreshed = _schemaReader.ReadTable(provider, connectionString, databaseName, tableName);
            return new TableIndexResult
            {
                Success = true,
                Applied = true,
                Sql = string.Join(Environment.NewLine, statements),
                AppliedStatements = appliedStatements,
                Description = description,
                Schema = refreshed
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            if (hasPlan && appliedStatements > 0)
            {
                _schemaCache.ClearCache(provider, databaseName, tableName);
            }

            return new TableIndexResult
            {
                Success = false,
                Sql = statements.Count > 0 ? string.Join(Environment.NewLine, statements) : null,
                AppliedStatements = appliedStatements,
                Description = description,
                Error = ex.Message
            };
        }
    }

    private (IReadOnlyList<string> Statements, string Description, DatabaseProvider Provider, string ConnectionString, string DatabaseName, string TableName)
        BuildTableIndexPlan(TableIndexRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);

        DatabaseProvider provider = _config.ResolveProvider(request.Connection);
        ValidateAllowedDatabase(request.DatabaseName);
        string connectionString = _config.ResolveConnectionString(request.Connection);
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        TableSchema table = _schemaCache.GetTable(provider, connectionString, request.DatabaseName, request.TableName, forceReload: true);
        if (!IsBaseTable(table))
        {
            throw new InvalidOperationException("Only base table indexes can be modified.");
        }

        (IReadOnlyList<string> statements, string description) = TableIndexSqlBuilder.Build(adapter, request.DatabaseName, table, request);
        return (statements, description, provider, connectionString, request.DatabaseName, table.TableName);
    }

    public TableConstraintResult PreviewTableConstraint(TableConstraintRequest request)
    {
        try
        {
            (IReadOnlyList<string> statements, string description, _, _, _, _) = BuildTableConstraintPlan(request);
            return new TableConstraintResult
            {
                Success = true,
                Sql = string.Join(Environment.NewLine, statements),
                Description = description
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return new TableConstraintResult { Success = false, Error = ex.Message };
        }
    }

    public TableConstraintResult ApplyTableConstraint(TableConstraintRequest request)
    {
        int appliedStatements = 0;
        IReadOnlyList<string> statements = [];
        string? description = null;
        DatabaseProvider provider = default;
        string connectionString = string.Empty;
        string databaseName = string.Empty;
        string tableName = string.Empty;
        bool hasPlan = false;

        try
        {
            if (!_config.AllowWriteOperations)
            {
                throw new InvalidOperationException("Constraint changes are disabled by configuration (AllowWriteOperations = false).");
            }

            (statements, description, provider, connectionString, databaseName, tableName) = BuildTableConstraintPlan(request);
            hasPlan = true;

            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
            if (adapter.IsSystemDatabase(databaseName))
            {
                throw new InvalidOperationException($"Database '{databaseName}' is a system database and cannot be altered.");
            }

            using (DbConnection connection = adapter.CreateConnection(connectionString, databaseName))
            {
                connection.Open();
                foreach (string statement in statements)
                {
                    using DbCommand command = connection.CreateCommand();
                    command.CommandText = statement;
                    command.ExecuteNonQuery();
                    appliedStatements++;
                }
            }

            _schemaCache.ClearCache(provider, databaseName, tableName);
            TableSchema refreshed = _schemaReader.ReadTable(provider, connectionString, databaseName, tableName);
            return new TableConstraintResult
            {
                Success = true,
                Applied = true,
                Sql = string.Join(Environment.NewLine, statements),
                AppliedStatements = appliedStatements,
                Description = description,
                Schema = refreshed
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            if (hasPlan && appliedStatements > 0)
            {
                _schemaCache.ClearCache(provider, databaseName, tableName);
            }

            return new TableConstraintResult
            {
                Success = false,
                Sql = statements.Count > 0 ? string.Join(Environment.NewLine, statements) : null,
                AppliedStatements = appliedStatements,
                Description = description,
                Error = ex.Message
            };
        }
    }

    private (IReadOnlyList<string> Statements, string Description, DatabaseProvider Provider, string ConnectionString, string DatabaseName, string TableName)
        BuildTableConstraintPlan(TableConstraintRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);

        DatabaseProvider provider = _config.ResolveProvider(request.Connection);
        ValidateAllowedDatabase(request.DatabaseName);
        string connectionString = _config.ResolveConnectionString(request.Connection);
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        TableSchema table = _schemaCache.GetTable(provider, connectionString, request.DatabaseName, request.TableName, forceReload: true);
        if (!IsBaseTable(table))
        {
            throw new InvalidOperationException("Only base table constraints can be modified.");
        }

        (IReadOnlyList<string> statements, string description) = TableConstraintSqlBuilder.Build(adapter, request.DatabaseName, table, request);
        return (statements, description, provider, connectionString, request.DatabaseName, table.TableName);
    }

    public DatabaseObjectsResult GetDatabaseObjects(DatabaseObjectsRequest request)
    {
        try
        {
            ArgumentNullException.ThrowIfNull(request);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);

            DatabaseProvider provider = _config.ResolveProvider(request.Connection);
            ValidateAllowedDatabase(request.DatabaseName);
            string connectionString = _config.ResolveConnectionString(request.Connection);
            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);

            var items = new List<DatabaseObjectSummary>();
            var executedSql = new List<string>();
            using DbConnection connection = adapter.CreateConnection(connectionString, request.DatabaseName);
            connection.Open();

            if (provider == DatabaseProvider.MySql)
            {
                using (DbCommand cmd = connection.CreateCommand())
                {
                    cmd.CommandText = @"
                        SELECT TABLE_NAME, TABLE_TYPE, TABLE_ROWS,
                               COALESCE(DATA_LENGTH, 0) + COALESCE(INDEX_LENGTH, 0),
                               CREATE_TIME, UPDATE_TIME, ENGINE, TABLE_COMMENT
                        FROM information_schema.TABLES
                        WHERE TABLE_SCHEMA = @db
                        ORDER BY TABLE_NAME";
                    DbParameter p = cmd.CreateParameter();
                    p.ParameterName = "@db";
                    p.Value = request.DatabaseName;
                    cmd.Parameters.Add(p);
                    executedSql.Add(cmd.CommandText.Trim());

                    using DbDataReader reader = cmd.ExecuteReader();
                    while (reader.Read())
                    {
                        string tableType = reader.IsDBNull(1) ? "BASE TABLE" : reader.GetString(1);
                        bool isView = tableType.Contains("VIEW", StringComparison.OrdinalIgnoreCase);
                        items.Add(new DatabaseObjectSummary
                        {
                            Name = reader.GetString(0),
                            Type = isView ? "View" : "Table",
                            Rows = isView || reader.IsDBNull(2) ? null : Convert.ToInt64(reader.GetValue(2)),
                            SizeBytes = isView || reader.IsDBNull(3) ? null : Convert.ToInt64(reader.GetValue(3)),
                            Created = reader.IsDBNull(4) ? null : Convert.ToDateTime(reader.GetValue(4)),
                            Updated = reader.IsDBNull(5) ? null : Convert.ToDateTime(reader.GetValue(5)),
                            Engine = reader.IsDBNull(6) ? null : reader.GetString(6),
                            Comment = reader.IsDBNull(7) ? null : reader.GetString(7)
                        });
                    }
                }

                using (DbCommand cmd = connection.CreateCommand())
                {
                    cmd.CommandText = @"
                        SELECT ROUTINE_NAME, ROUTINE_TYPE, CREATED, LAST_ALTERED, ROUTINE_COMMENT
                        FROM information_schema.ROUTINES
                        WHERE ROUTINE_SCHEMA = @db
                        ORDER BY ROUTINE_NAME";
                    DbParameter p = cmd.CreateParameter();
                    p.ParameterName = "@db";
                    p.Value = request.DatabaseName;
                    cmd.Parameters.Add(p);
                    executedSql.Add(cmd.CommandText.Trim());

                    using DbDataReader reader = cmd.ExecuteReader();
                    while (reader.Read())
                    {
                        string rType = reader.IsDBNull(1) ? "PROCEDURE" : reader.GetString(1);
                        items.Add(new DatabaseObjectSummary
                        {
                            Name = reader.GetString(0),
                            Type = string.Equals(rType, "FUNCTION", StringComparison.OrdinalIgnoreCase) ? "Function" : "Procedure",
                            Created = reader.IsDBNull(2) ? null : Convert.ToDateTime(reader.GetValue(2)),
                            Updated = reader.IsDBNull(3) ? null : Convert.ToDateTime(reader.GetValue(3)),
                            Comment = reader.IsDBNull(4) ? null : reader.GetString(4)
                        });
                    }
                }

                using (DbCommand cmd = connection.CreateCommand())
                {
                    cmd.CommandText = @"
                        SELECT TRIGGER_NAME, CREATED, EVENT_OBJECT_TABLE, ACTION_TIMING, EVENT_MANIPULATION
                        FROM information_schema.TRIGGERS
                        WHERE TRIGGER_SCHEMA = @db
                        ORDER BY TRIGGER_NAME";
                    DbParameter p = cmd.CreateParameter();
                    p.ParameterName = "@db";
                    p.Value = request.DatabaseName;
                    cmd.Parameters.Add(p);
                    executedSql.Add(cmd.CommandText.Trim());

                    using DbDataReader reader = cmd.ExecuteReader();
                    while (reader.Read())
                    {
                        string tbl = reader.IsDBNull(2) ? "" : reader.GetString(2);
                        string timing = reader.IsDBNull(3) ? "" : reader.GetString(3);
                        string ev = reader.IsDBNull(4) ? "" : reader.GetString(4);
                        items.Add(new DatabaseObjectSummary
                        {
                            Name = reader.GetString(0),
                            Type = "Trigger",
                            Created = reader.IsDBNull(1) ? null : Convert.ToDateTime(reader.GetValue(1)),
                            Comment = $"{timing} {ev} ON {tbl}".Trim()
                        });
                    }
                }
            }
            else if (provider == DatabaseProvider.SqlServer)
            {
                using DbCommand cmd = connection.CreateCommand();
                cmd.CommandText = @"
                    SELECT s.name + '.' + o.name AS ObjectName,
                           o.type,
                           o.create_date,
                           o.modify_date,
                           p.row_count,
                           p.size_bytes
                    FROM sys.objects o
                    JOIN sys.schemas s ON o.schema_id = s.schema_id
                    OUTER APPLY (
                        SELECT SUM(CASE WHEN idx.index_id IN (0, 1) THEN part.rows ELSE 0 END) AS row_count,
                               SUM(au.total_pages) * 8192 AS size_bytes
                        FROM sys.partitions part
                        JOIN sys.indexes idx ON part.object_id = idx.object_id AND part.index_id = idx.index_id
                        JOIN sys.allocation_units au ON part.partition_id = au.container_id
                        WHERE part.object_id = o.object_id AND o.type = 'U'
                    ) p
                    WHERE o.is_ms_shipped = 0
                      AND o.type IN ('U', 'V', 'P', 'FN', 'IF', 'TF')
                    ORDER BY s.name, o.name";
                executedSql.Add(cmd.CommandText.Trim());

                using DbDataReader reader = cmd.ExecuteReader();
                while (reader.Read())
                {
                    string code = reader.GetString(1).Trim();
                    string typeLabel = code switch
                    {
                        "U" => "Table",
                        "V" => "View",
                        "P" => "Procedure",
                        _ => "Function"
                    };
                    items.Add(new DatabaseObjectSummary
                    {
                        Name = reader.GetString(0),
                        Type = typeLabel,
                        Created = reader.IsDBNull(2) ? null : reader.GetDateTime(2),
                        Updated = reader.IsDBNull(3) ? null : reader.GetDateTime(3),
                        Rows = code == "U" && !reader.IsDBNull(4) ? Convert.ToInt64(reader.GetValue(4)) : null,
                        SizeBytes = code == "U" && !reader.IsDBNull(5) ? Convert.ToInt64(reader.GetValue(5)) : null
                    });
                }
            }
            else if (provider == DatabaseProvider.PostgreSql)
            {
                using (DbCommand cmd = connection.CreateCommand())
                {
                    cmd.CommandText = @"
                        SELECT n.nspname || '.' || c.relname,
                               c.relkind::text,
                               CASE WHEN c.relkind IN ('r','p') THEN GREATEST(c.reltuples::bigint, 0) ELSE NULL END,
                               CASE WHEN c.relkind IN ('r','p','m') THEN pg_total_relation_size(c.oid) ELSE NULL END,
                               obj_description(c.oid, 'pg_class')
                        FROM pg_class c
                        JOIN pg_namespace n ON n.oid = c.relnamespace
                        WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
                          AND c.relkind IN ('r', 'p', 'v', 'm')
                        ORDER BY 1";
                    executedSql.Add(cmd.CommandText.Trim());
                    using DbDataReader reader = cmd.ExecuteReader();
                    while (reader.Read())
                    {
                        string kind = reader.GetString(1);
                        bool isView = kind is "v" or "m";
                        items.Add(new DatabaseObjectSummary
                        {
                            Name = reader.GetString(0),
                            Type = isView ? "View" : "Table",
                            Rows = reader.IsDBNull(2) ? null : reader.GetInt64(2),
                            SizeBytes = reader.IsDBNull(3) ? null : reader.GetInt64(3),
                            Comment = reader.IsDBNull(4) ? null : reader.GetString(4)
                        });
                    }
                }

                using (DbCommand cmd = connection.CreateCommand())
                {
                    cmd.CommandText = @"
                        SELECT n.nspname || '.' || p.proname,
                               p.prokind::text,
                               obj_description(p.oid, 'pg_proc')
                        FROM pg_proc p
                        JOIN pg_namespace n ON n.oid = p.pronamespace
                        WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
                        ORDER BY 1";
                    executedSql.Add(cmd.CommandText.Trim());
                    using DbDataReader reader = cmd.ExecuteReader();
                    while (reader.Read())
                    {
                        string kind = reader.GetString(1);
                        items.Add(new DatabaseObjectSummary
                        {
                            Name = reader.GetString(0),
                            Type = kind == "p" ? "Procedure" : "Function",
                            Comment = reader.IsDBNull(2) ? null : reader.GetString(2)
                        });
                    }
                }
            }

            items.Sort((a, b) => string.Compare(a.Name, b.Name, StringComparison.OrdinalIgnoreCase));
            return new DatabaseObjectsResult { Success = true, Objects = items, ExecutedSql = executedSql };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return new DatabaseObjectsResult { Success = false, Error = ex.Message };
        }
    }

    public TableStructureResult GetTableCreateScript(TableDetailsRequest request)
    {
        try
        {
            ArgumentNullException.ThrowIfNull(request);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);

            DatabaseProvider provider = _config.ResolveProvider(request.Connection);
            ValidateAllowedDatabase(request.DatabaseName);
            string connectionString = _config.ResolveConnectionString(request.Connection);
            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
            TableSchema table = _schemaCache.GetTable(provider, connectionString, request.DatabaseName, request.TableName, forceReload: false);

            using DbConnection connection = adapter.CreateConnection(connectionString, request.DatabaseName);
            connection.Open();
            string sql = TableDesignerSqlBuilder.BuildCreateTableScript(adapter, connection, request.DatabaseName, table);
            return new TableStructureResult { Success = true, Sql = sql };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return new TableStructureResult { Success = false, Error = ex.Message };
        }
    }

    public TableStructureResult PreviewTableDesigner(TableStructureRequest request)
    {
        try
        {
            (List<string> statements, List<string> descriptions, _, _, _, _) = BuildTableDesignerPlan(request);
            return new TableStructureResult
            {
                Success = true,
                Sql = string.Join(Environment.NewLine, statements),
                Changes = descriptions
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return new TableStructureResult { Success = false, Error = ex.Message };
        }
    }

    public TableStructureResult ApplyTableDesigner(TableStructureRequest request)
    {
        int appliedStatements = 0;
        List<string> statements = [];
        List<string> descriptions = [];
        DatabaseProvider provider = default;
        string connectionString = string.Empty;
        string databaseName = string.Empty;
        string tableName = string.Empty;
        bool hasPlan = false;

        try
        {
            if (!_config.AllowWriteOperations)
            {
                throw new InvalidOperationException("Table structure changes are disabled by configuration (AllowWriteOperations = false).");
            }

            (statements, descriptions, provider, connectionString, databaseName, tableName) = BuildTableDesignerPlan(request);
            hasPlan = true;
            if (statements.Count == 0)
            {
                return new TableStructureResult { Success = true, Applied = true, Changes = [] };
            }

            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
            if (adapter.IsSystemDatabase(databaseName))
            {
                throw new InvalidOperationException($"Database '{databaseName}' is a system database and cannot be altered.");
            }

            using (DbConnection connection = adapter.CreateConnection(connectionString, databaseName))
            {
                connection.Open();
                foreach (string statement in statements)
                {
                    using DbCommand command = connection.CreateCommand();
                    command.CommandText = statement;
                    command.ExecuteNonQuery();
                    appliedStatements++;
                }
            }

            string finalTableName = !string.IsNullOrWhiteSpace(request.NewTableName) ? request.NewTableName.Trim() : tableName;
            _schemaCache.ClearCache(provider, databaseName, tableName);
            _schemaCache.ClearCache(provider, databaseName, finalTableName);
            TableSchema refreshed = _schemaReader.ReadTable(provider, connectionString, databaseName, finalTableName);
            return new TableStructureResult
            {
                Success = true,
                Applied = true,
                Sql = string.Join(Environment.NewLine, statements),
                AppliedStatements = appliedStatements,
                Changes = descriptions,
                Schema = refreshed
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            if (hasPlan && appliedStatements > 0)
            {
                _schemaCache.ClearCache(provider, databaseName, tableName);
            }

            return new TableStructureResult
            {
                Success = false,
                Sql = statements.Count > 0 ? string.Join(Environment.NewLine, statements) : null,
                AppliedStatements = appliedStatements,
                Changes = descriptions,
                Error = ex.Message
            };
        }
    }

    private (List<string> Statements, List<string> Descriptions, DatabaseProvider Provider, string ConnectionString, string DatabaseName, string TableName)
        BuildTableDesignerPlan(TableStructureRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);

        DatabaseProvider provider = _config.ResolveProvider(request.Connection);
        ValidateAllowedDatabase(request.DatabaseName);
        string connectionString = _config.ResolveConnectionString(request.Connection);
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        TableSchema table = _schemaCache.GetTable(provider, connectionString, request.DatabaseName, request.TableName, forceReload: true);
        if (!IsBaseTable(table))
        {
            throw new InvalidOperationException("Only base tables can be altered in the Table Designer.");
        }

        (List<string> statements, List<string> descriptions) = TableDesignerSqlBuilder.BuildDesignerPlan(adapter, request.DatabaseName, table, request);
        return (statements, descriptions, provider, connectionString, request.DatabaseName, table.TableName);
    }

    public DefinitionUpdateResult ApplyDefinition(DefinitionUpdateRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        bool droppedBeforeCreate = false;
        try
        {
            if (!_config.AllowWriteOperations)
            {
                throw new InvalidOperationException("Definition changes are disabled by configuration (AllowWriteOperations = false).");
            }

            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.ObjectName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.Sql);
            if (request.ObjectType is not ("view" or "procedure" or "function" or "trigger"))
            {
                throw new ArgumentException("ObjectType must be view, procedure, function, or trigger.", nameof(request.ObjectType));
            }
            if (request.Sql.Length > 100_000)
            {
                throw new ArgumentException("Definition statements cannot exceed 100,000 characters.", nameof(request.Sql));
            }

            if (!StartsWithDefinitionDdl(request.Sql, request.ObjectType))
            {
                throw new ArgumentException("Enter a CREATE or ALTER statement. DROP is also allowed only for the selected object type (VIEW, PROCEDURE, FUNCTION, or TRIGGER).", nameof(request.Sql));
            }

            DatabaseProvider provider = _config.ResolveProvider(request.Connection);
            ValidateAllowedDatabase(request.DatabaseName);
            IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
            if (adapter.IsSystemDatabase(request.DatabaseName))
            {
                throw new InvalidOperationException($"Database '{request.DatabaseName}' is a system database and cannot be altered.");
            }

            string connectionString = _config.ResolveConnectionString(request.Connection);
            using (DbConnection connection = adapter.CreateConnection(connectionString, request.DatabaseName))
            {
                connection.Open();
                string statement = request.Sql.Trim();
                if (statement.StartsWith("DROP ", StringComparison.OrdinalIgnoreCase))
                {
                    int separator = statement.IndexOf(';');
                    string remainder = separator >= 0 ? statement[(separator + 1)..].Trim() : string.Empty;
                    if (string.IsNullOrWhiteSpace(remainder))
                    {
                        if (request.ObjectType != "trigger")
                        {
                            throw new ArgumentException("A DROP definition must be followed by a CREATE or ALTER statement.", nameof(request.Sql));
                        }
                        ExecuteDefinitionStatement(connection, statement);
                    }
                    else
                    {
                        if (!StartsWithCreateOrAlter(remainder))
                        {
                            throw new ArgumentException("A DROP definition must be followed by a CREATE or ALTER statement.", nameof(request.Sql));
                        }

                        ExecuteDefinitionStatement(connection, statement[..(separator + 1)]);
                        droppedBeforeCreate = true;
                        ExecuteDefinitionStatement(connection, remainder);
                    }
                }
                else
                {
                    ExecuteDefinitionStatement(connection, statement);
                }
            }

            _schemaCache.ClearCache(provider, request.DatabaseName);
            DatabaseSchema refreshed = _schemaReader.ReadDatabase(provider, connectionString, request.DatabaseName);
            return new DefinitionUpdateResult { Success = true, Applied = true, Schema = refreshed };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return new DefinitionUpdateResult
            {
                Success = false,
                Error = droppedBeforeCreate
                    ? $"The DROP succeeded, but the replacement definition failed. The previous object may no longer exist. {ex.Message}"
                    : ex.Message
            };
        }
    }

    private static void ExecuteDefinitionStatement(DbConnection connection, string statement)
    {
        using DbCommand command = connection.CreateCommand();
        command.CommandText = statement;
        command.CommandTimeout = 30;
        command.ExecuteNonQuery();
    }

    private static bool StartsWithDefinitionDdl(string sql, string objectType)
    {
        string[] tokens = sql.TrimStart().Split((char[]?)null, 2, StringSplitOptions.RemoveEmptyEntries);
        if (StartsWithCreateOrAlter(sql)) return true;
        if (tokens.Length < 2 || !string.Equals(tokens[0], "DROP", StringComparison.OrdinalIgnoreCase)) return false;
        string expectedObjectType = objectType switch
        {
            "view" => "VIEW",
            "procedure" => "PROCEDURE",
            "function" => "FUNCTION",
            "trigger" => "TRIGGER",
            _ => string.Empty
        };
        return string.Equals(tokens[1], expectedObjectType, StringComparison.OrdinalIgnoreCase);
    }

    private static bool StartsWithCreateOrAlter(string sql)
    {
        string[] tokens = sql.TrimStart().Split((char[]?)null, 2, StringSplitOptions.RemoveEmptyEntries);
        return tokens.Length > 0 &&
            (string.Equals(tokens[0], "CREATE", StringComparison.OrdinalIgnoreCase) ||
             string.Equals(tokens[0], "ALTER", StringComparison.OrdinalIgnoreCase));
    }

    private TableStructurePlan BuildTableStructurePlan(TableStructureRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);
        ArgumentNullException.ThrowIfNull(request.Columns);
        if (request.Columns.Count == 0)
        {
            throw new ArgumentException("A table must keep at least one column.", nameof(request.Columns));
        }

        DatabaseProvider provider = _config.ResolveProvider(request.Connection);
        ValidateAllowedDatabase(request.DatabaseName);
        string connectionString = _config.ResolveConnectionString(request.Connection);
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        TableSchema table = _schemaCache.GetTable(provider, connectionString, request.DatabaseName, request.TableName, forceReload: true);
        if (!IsBaseTable(table)) throw new InvalidOperationException("Only base table columns can be edited.");

        Dictionary<string, ColumnSchema> currentColumns = table.Columns.ToDictionary(column => column.ColumnName, StringComparer.OrdinalIgnoreCase);
        var seenOriginalNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var seenNewNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var representedColumns = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var changes = new List<TableColumnChange>();
        var descriptions = new List<string>();
        IReadOnlyList<string> supportedTypes = adapter.GetColumnTypeOptions();

        foreach (TableColumnDefinitionRequest definition in request.Columns)
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(definition.ColumnName);
            ArgumentException.ThrowIfNullOrWhiteSpace(definition.ColumnType);
            if (!seenNewNames.Add(definition.ColumnName))
            {
                throw new ArgumentException($"Column name '{definition.ColumnName}' is duplicated.");
            }

            if (string.IsNullOrWhiteSpace(definition.OriginalName))
            {
                if (currentColumns.ContainsKey(definition.ColumnName))
                {
                    throw new ArgumentException($"Column '{definition.ColumnName}' already exists.");
                }

                if (!supportedTypes.Contains(definition.ColumnType, StringComparer.OrdinalIgnoreCase))
                {
                    throw new ArgumentException($"Type '{definition.ColumnType}' is not supported for {provider}.");
                }

                changes.Add(new TableColumnChange(TableColumnChangeKind.Add, null, definition.ColumnName, definition.ColumnType, definition.IsNullable));
                descriptions.Add($"Add column {definition.ColumnName} ({definition.ColumnType}, {(definition.IsNullable ? "nullable" : "not null")})");
                continue;
            }

            if (!seenOriginalNames.Add(definition.OriginalName) || !currentColumns.TryGetValue(definition.OriginalName, out ColumnSchema? current))
            {
                throw new ArgumentException($"Original column '{definition.OriginalName}' is missing or duplicated.");
            }

            representedColumns.Add(current.ColumnName);
            string currentType = ColumnTypeFormatter.Format(current);
            bool renamed = !string.Equals(current.ColumnName, definition.ColumnName, StringComparison.OrdinalIgnoreCase);
            bool typeChanged = !string.Equals(currentType, definition.ColumnType, StringComparison.OrdinalIgnoreCase);
            bool nullableChanged = current.IsNullable != definition.IsNullable;
            if (typeChanged && !supportedTypes.Contains(definition.ColumnType, StringComparer.OrdinalIgnoreCase))
            {
                throw new ArgumentException($"Type '{definition.ColumnType}' is not supported for {provider}.");
            }

            if (renamed)
            {
                if (currentColumns.ContainsKey(definition.ColumnName))
                {
                    throw new ArgumentException($"Column name '{definition.ColumnName}' is already in use.");
                }

                changes.Add(new TableColumnChange(TableColumnChangeKind.Rename, current.ColumnName, definition.ColumnName, currentType, current.IsNullable));
                descriptions.Add($"Rename column {current.ColumnName} to {definition.ColumnName}");
            }

            if (typeChanged || nullableChanged)
            {
                changes.Add(new TableColumnChange(TableColumnChangeKind.Modify, current.ColumnName, definition.ColumnName, definition.ColumnType, definition.IsNullable));
                descriptions.Add($"Alter column {definition.ColumnName} to {definition.ColumnType} {(definition.IsNullable ? "NULL" : "NOT NULL")}");
            }
        }

        foreach (ColumnSchema current in table.Columns.Where(column => !representedColumns.Contains(column.ColumnName)))
        {
            changes.Add(new TableColumnChange(TableColumnChangeKind.Drop, current.ColumnName, current.ColumnName, ColumnTypeFormatter.Format(current), current.IsNullable));
            descriptions.Add($"Drop column {current.ColumnName}");
        }

        if (table.Columns.Count + changes.Count(change => change.Kind == TableColumnChangeKind.Add) - changes.Count(change => change.Kind == TableColumnChangeKind.Drop) < 1)
        {
            throw new ArgumentException("A table must keep at least one column.");
        }

        // Apply additions and renames before changes, and drops last so names remain addressable.
        TableColumnChange[] orderedChanges = changes
            .OrderBy(change => change.Kind == TableColumnChangeKind.Drop ? 1 : 0)
            .ToArray();
        List<string> statements = orderedChanges
            .SelectMany(change => adapter.BuildTableColumnChangeSql(table, change))
            .ToList();
        return new TableStructurePlan(provider, connectionString, request.DatabaseName, table, statements, descriptions);
    }

    public IReadOnlyList<string> GetSupportedColumnTypes(string? connection) =>
        DatabaseAdapterFactory.GetAdapter(_config.ResolveProvider(connection)).GetColumnTypeOptions();

    private sealed record TableStructurePlan(
        DatabaseProvider Provider,
        string ConnectionString,
        string DatabaseName,
        TableSchema Table,
        List<string> Statements,
        List<string> Descriptions);

    public EngineResult UpdateTableRow(TableRowUpdateRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        try
        {
            ArgumentNullException.ThrowIfNull(request.KeyValues);
            ArgumentNullException.ThrowIfNull(request.OriginalValues);
            ArgumentNullException.ThrowIfNull(request.Values);
            (DatabaseProvider provider, string connectionString, TableSchema table, List<QueryFilter> keyFilters) =
                ResolveTableRowKey(request.Connection, request.DatabaseName, request.TableName, request.KeyValues);
            if (request.Values.Count == 0)
            {
                throw new ArgumentException("At least one changed value is required.", nameof(request.Values));
            }

            Dictionary<string, ColumnSchema> columns = table.Columns.ToDictionary(
                column => column.ColumnName,
                StringComparer.OrdinalIgnoreCase);
            foreach (string name in request.Values.Keys)
            {
                if (!columns.TryGetValue(name, out ColumnSchema? column))
                {
                    throw new ArgumentException($"Column '{name}' does not exist in table '{table.TableName}'.");
                }

                if (column.IsPrimaryKey || column.IsIdentity || column.IsComputed)
                {
                    throw new InvalidOperationException($"Column '{name}' is not editable in the data grid.");
                }

                if (!request.OriginalValues.ContainsKey(name))
                {
                    throw new ArgumentException($"The original value for '{name}' is required to detect concurrent changes.");
                }

                object? originalValue = JsonValueNormalizer.Normalize(request.OriginalValues[name]);
                keyFilters.Add(new QueryFilter
                {
                    Column = name,
                    Operator = originalValue is null or DBNull ? FilterOperator.IsNull : FilterOperator.Eq,
                    Value = originalValue
                });
            }

            EngineResult result = Execute(new EngineRequest
            {
                Connection = request.Connection,
                DatabaseName = request.DatabaseName,
                TableName = request.TableName,
                Operation = EngineOperation.Update,
                Values = request.Values,
                Filters = keyFilters
            });
            if (!result.Success) return result;
            if (result.AffectedRows != 1)
            {
                return EngineResult.Fail(
                    EngineOperation.Update,
                    result.AffectedRows == 0
                        ? "The row changed or was deleted after it was loaded. Refresh the grid and reapply your edit."
                        : $"The row update matched {result.AffectedRows} rows; exactly one row was expected.");
            }

            return result;
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return EngineResult.Fail(EngineOperation.Update, ex.Message);
        }
    }

    public EngineResult GetTableRows(TableRowsRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);
        try
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);
            ArgumentOutOfRangeException.ThrowIfLessThan(request.Limit, 1);
            ArgumentOutOfRangeException.ThrowIfGreaterThan(request.Limit, 501);
            ArgumentOutOfRangeException.ThrowIfNegative(request.Offset);
            DatabaseProvider provider = _config.ResolveProvider(request.Connection);
            ValidateAllowedDatabase(request.DatabaseName);
            string connectionString = _config.ResolveConnectionString(request.Connection);
            TableSchema table = _schemaCache.GetTable(provider, connectionString, request.DatabaseName, request.TableName);
            if (!IsBaseTable(table))
            {
                throw new InvalidOperationException("The data grid is available for base tables only.");
            }
            List<ColumnSchema> primaryKey = table.Columns.Where(column => column.IsPrimaryKey).ToList();
            DatabaseOperationResult result = _tableDataService.ReadRows(
                provider,
                connectionString,
                request.DatabaseName,
                request.TableName,
                table.Columns.Select(column => column.ColumnName).ToArray(),
                filters: request.Filters,
                orderBy: primaryKey.Select(column => new OrderByClause { Column = column.ColumnName }).ToArray(),
                limit: request.Limit,
                offset: request.Offset);

            List<Dictionary<string, object?>> rows = result.Rows ?? [];
            foreach (Dictionary<string, object?> row in rows)
            {
                foreach (ColumnSchema column in table.Columns.Where(IsNumericColumn))
                {
                    if (row.TryGetValue(column.ColumnName, out object? value) && value is not null)
                    {
                        // Keep exact numeric text in JSON; JavaScript numbers lose precision for large IDs and decimals.
                        row[column.ColumnName] = Convert.ToString(value, CultureInfo.InvariantCulture);
                    }
                }
            }

            return new EngineResult
            {
                Success = true,
                Operation = EngineOperation.Select,
                AffectedRows = result.AffectedRows,
                Rows = rows,
                GeneratedSql = result.GeneratedSql
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return EngineResult.Fail(EngineOperation.Select, ex.Message);
        }
    }

    private static bool IsNumericColumn(ColumnSchema column)
    {
        string type = (column.DataType.Length > 0 ? column.DataType : column.ColumnType).ToLowerInvariant();
        return NumericColumnTypePrefixes.Any(prefix =>
            type.StartsWith(prefix, StringComparison.Ordinal) &&
            (type.Length == prefix.Length || !char.IsLetter(type[prefix.Length])));
    }

    public EngineResult DeleteTableRow(TableRowDeleteRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        try
        {
            List<QueryFilter> keyFilters = ResolveTableRowKey(
                request.Connection, request.DatabaseName, request.TableName, request.KeyValues).Filters;
            EngineResult result = Execute(new EngineRequest
            {
                Connection = request.Connection,
                DatabaseName = request.DatabaseName,
                TableName = request.TableName,
                Operation = EngineOperation.Delete,
                Filters = keyFilters
            });
            if (!result.Success) return result;
            if (result.AffectedRows != 1)
            {
                return EngineResult.Fail(
                    EngineOperation.Delete,
                    result.AffectedRows == 0
                        ? "The row was already changed or deleted. Refresh the grid before deleting it."
                        : $"The row deletion matched {result.AffectedRows} rows; exactly one row was expected.");
            }

            return result;
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return EngineResult.Fail(EngineOperation.Delete, ex.Message);
        }
    }

    private (DatabaseProvider Provider, string ConnectionString, TableSchema Table, List<QueryFilter> Filters)
        ResolveTableRowKey(
            string? connection,
            string? databaseName,
            string? tableName,
            IReadOnlyDictionary<string, object?> keyValues)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(databaseName);
        ArgumentException.ThrowIfNullOrWhiteSpace(tableName);
        ArgumentNullException.ThrowIfNull(keyValues);
        DatabaseProvider provider = _config.ResolveProvider(connection);
        ValidateAllowedDatabase(databaseName);
        string connectionString = _config.ResolveConnectionString(connection);
        TableSchema table = _schemaCache.GetTable(provider, connectionString, databaseName, tableName);
        if (!IsBaseTable(table))
        {
            throw new InvalidOperationException("Inline row editing is available for base tables only.");
        }
        ColumnSchema[] primaryKey = table.Columns.Where(column => column.IsPrimaryKey).ToArray();
        if (primaryKey.Length == 0)
        {
            throw new InvalidOperationException("Inline row editing requires a primary key. This table is read-only in the data grid.");
        }

        if (keyValues.Count != primaryKey.Length || primaryKey.Any(column => !keyValues.ContainsKey(column.ColumnName)))
        {
            throw new ArgumentException("The complete primary key is required to target exactly one row.", nameof(keyValues));
        }

        List<QueryFilter> filters = primaryKey.Select(column =>
        {
            object? value = JsonValueNormalizer.Normalize(keyValues[column.ColumnName]);
            if (value is null or DBNull)
            {
                throw new ArgumentException($"Primary-key value '{column.ColumnName}' cannot be null.", nameof(keyValues));
            }

            return new QueryFilter { Column = column.ColumnName, Operator = FilterOperator.Eq, Value = value };
        }).ToList();

        return (provider, connectionString, table, filters);
    }

    private static bool IsBaseTable(TableSchema table) =>
        string.IsNullOrWhiteSpace(table.TableType) ||
        table.TableType.Contains("TABLE", StringComparison.OrdinalIgnoreCase);

    public EngineResult GetDatabaseDiagram(DatabaseDiagramRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        try
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            DatabaseProvider provider = _config.ResolveProvider(request.Connection);
            ValidateAllowedDatabase(request.DatabaseName);

            string connectionString = _config.ResolveConnectionString(request.Connection);
            DatabaseSchema database = _schemaReader.ReadDatabaseDiagram(
                provider,
                connectionString,
                request.DatabaseName);

            return new EngineResult
            {
                Success = true,
                Operation = EngineOperation.Inspect,
                Schema = database
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return EngineResult.Fail(EngineOperation.Inspect, ex.Message);
        }
    }

    internal static List<QueryFilter> MergeFilters(EngineRequest request)
    {
        var merged = new List<QueryFilter>();
        if (request.Criteria != null)
        {
            foreach (KeyValuePair<string, object?> criterion in request.Criteria)
            {
                object? normalized = JsonValueNormalizer.Normalize(criterion.Value);
                merged.Add(new QueryFilter
                {
                    Column = criterion.Key,
                    Operator = normalized is null or DBNull ? FilterOperator.IsNull : FilterOperator.Eq,
                    Value = normalized
                });
            }
        }

        if (request.Filters != null)
        {
            merged.AddRange(request.Filters);
        }

        return merged;
    }

    private PreparedRequest PrepareAndValidate(EngineRequest request)
    {
        DatabaseProvider provider = _config.ResolveProvider(request.Connection);
        IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
        string connectionString = _config.ResolveConnectionString(request.Connection);
        string? databaseName = ResolveDatabaseName(request, adapter, connectionString);

        if (IsWriteOperation(request.Operation) && !_config.AllowWriteOperations && !request.DryRun)
        {
            throw new InvalidOperationException(
                "Write operations are disabled by configuration (AllowWriteOperations = false). Enable it in configuration or set DryRun = true.");
        }

        if (!string.IsNullOrWhiteSpace(databaseName))
        {
            ValidateDatabasePolicy(request, adapter, databaseName);
        }
        else if (IsCrudOperation(request.Operation) || !string.IsNullOrWhiteSpace(request.TableName))
        {
            throw new ArgumentException("DatabaseName (or a default database in the connection string) is required.");
        }

        if (IsCrudOperation(request.Operation) && string.IsNullOrWhiteSpace(request.TableName))
        {
            throw new ArgumentException($"TableName is required for '{request.Operation}' operations.");
        }

        if (!_handlers.ContainsKey(request.Operation))
        {
            throw new ArgumentOutOfRangeException(nameof(request), request.Operation, "Unsupported engine operation.");
        }

        return new PreparedRequest(request, provider, connectionString, databaseName);
    }

    private EngineResult Dispatch(
        PreparedRequest prepared,
        DbConnection? existingConnection,
        DbTransaction? transaction)
    {
        IEngineOperationHandler handler = _handlers[prepared.Request.Operation];
        return handler.Handle(
            prepared.Request,
            prepared.Provider,
            prepared.ConnectionString,
            prepared.DatabaseName,
            existingConnection,
            transaction);
    }

    private void ValidateDatabasePolicy(EngineRequest request, IDatabaseAdapter adapter, string databaseName)
    {
        ValidateAllowedDatabase(databaseName);

        if (IsWriteOperation(request.Operation) &&
            !request.DryRun &&
            adapter.IsSystemDatabase(databaseName))
        {
            throw new InvalidOperationException(
                $"Database '{databaseName}' is a {adapter.Provider} system database and is read-only.");
        }
    }

    private void ValidateAllowedDatabase(string databaseName)
    {
        if (_config.AllowedDatabases.Count > 0 &&
            !_config.AllowedDatabases.Contains(databaseName, StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                $"Database '{databaseName}' is not in the configured AllowedDatabases list.");
        }
    }

    private static string? ResolveDatabaseName(
        EngineRequest request,
        IDatabaseAdapter adapter,
        string connectionString)
    {
        if (!string.IsNullOrWhiteSpace(request.DatabaseName))
        {
            return request.DatabaseName;
        }

        if (IsCrudOperation(request.Operation) || !string.IsNullOrWhiteSpace(request.TableName))
        {
            return adapter.GetDefaultDatabaseName(connectionString);
        }

        return null;
    }

    private static bool IsCrudOperation(EngineOperation operation) =>
        operation is EngineOperation.Select or EngineOperation.Insert or EngineOperation.Update or EngineOperation.Delete;

    private static bool IsWriteOperation(EngineOperation operation) =>
        operation is EngineOperation.Insert or EngineOperation.Update or EngineOperation.Delete;

    public FkLookupResult LookupForeignKey(FkLookupRequest request)
    {
        ArgumentNullException.ThrowIfNull(request);

        try
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(request.DatabaseName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.TableName);
            ArgumentException.ThrowIfNullOrWhiteSpace(request.KeyColumn);

            DatabaseProvider provider = _config.ResolveProvider(request.Connection);
            ValidateAllowedDatabase(request.DatabaseName);
            string connectionString = _config.ResolveConnectionString(request.Connection);
            TableSchema table = _schemaCache.GetTable(provider, connectionString, request.DatabaseName, request.TableName);

            ColumnSchema keyCol = table.Columns.FirstOrDefault(
                c => string.Equals(c.ColumnName, request.KeyColumn, StringComparison.OrdinalIgnoreCase))
                ?? throw new InvalidOperationException($"Column '{request.KeyColumn}' was not found on table '{table.TableName}'.");

            List<string> displayColumns = SelectFkDisplayColumns(table, keyCol.ColumnName);

            if (!string.IsNullOrEmpty(request.KeyValue))
            {
                DatabaseOperationResult peekResult = _tableDataService.ReadRows(
                    provider,
                    connectionString,
                    request.DatabaseName,
                    table.TableName,
                    table.Columns.Select(c => c.ColumnName).ToArray(),
                    filters: [new QueryFilter { Column = keyCol.ColumnName, Operator = FilterOperator.Eq, Value = request.KeyValue }],
                    limit: 1);

                List<Dictionary<string, object?>> peekRows = peekResult.Rows ?? [];
                NormalizeNumericColumns(peekRows, table.Columns);
                FkLookupItem? peekItem = peekRows.Count > 0
                    ? ToFkLookupItem(peekRows[0], keyCol.ColumnName, displayColumns)
                    : null;

                return new FkLookupResult
                {
                    Success = true,
                    TableName = table.TableName,
                    KeyColumn = keyCol.ColumnName,
                    DisplayColumns = displayColumns,
                    PeekRow = peekItem
                };
            }

            int limit = Math.Clamp(request.Limit <= 0 ? 25 : request.Limit, 1, 50);
            string[] selectCols = new[] { keyCol.ColumnName }.Concat(displayColumns).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
            List<Dictionary<string, object?>> rows;

            if (string.IsNullOrWhiteSpace(request.Search))
            {
                DatabaseOperationResult listResult = _tableDataService.ReadRows(
                    provider,
                    connectionString,
                    request.DatabaseName,
                    table.TableName,
                    selectCols,
                    orderBy: [new OrderByClause { Column = keyCol.ColumnName }],
                    limit: limit);
                rows = listResult.Rows ?? [];
            }
            else
            {
                IDatabaseAdapter adapter = DatabaseAdapterFactory.GetAdapter(provider);
                rows = QueryFkSearchRows(
                    adapter,
                    provider,
                    connectionString,
                    request.DatabaseName,
                    table.TableName,
                    keyCol.ColumnName,
                    selectCols,
                    displayColumns,
                    request.Search.Trim(),
                    limit);
            }

            NormalizeNumericColumns(rows, table.Columns);

            return new FkLookupResult
            {
                Success = true,
                TableName = table.TableName,
                KeyColumn = keyCol.ColumnName,
                DisplayColumns = displayColumns,
                Items = rows.Select(r => ToFkLookupItem(r, keyCol.ColumnName, displayColumns)).ToList()
            };
        }
        catch (Exception ex) when (IsExpectedExecutionException(ex))
        {
            return new FkLookupResult
            {
                Success = false,
                ErrorMessage = ex.Message,
                TableName = request.TableName ?? string.Empty,
                KeyColumn = request.KeyColumn ?? string.Empty
            };
        }
    }

    private static List<string> SelectFkDisplayColumns(TableSchema table, string keyColumnName)
    {
        string[] preferredTokens = ["name", "title", "label", "code", "email", "slug", "description"];
        var nonKey = table.Columns
            .Where(c => !string.Equals(c.ColumnName, keyColumnName, StringComparison.OrdinalIgnoreCase))
            .ToList();

        var selected = new List<string>();
        foreach (ColumnSchema col in nonKey)
        {
            if (preferredTokens.Any(tok => col.ColumnName.Contains(tok, StringComparison.OrdinalIgnoreCase)))
            {
                selected.Add(col.ColumnName);
                if (selected.Count >= 3) return selected;
            }
        }

        foreach (ColumnSchema col in nonKey)
        {
            if (selected.Contains(col.ColumnName, StringComparer.OrdinalIgnoreCase)) continue;
            string type = (col.DataType.Length > 0 ? col.DataType : col.ColumnType).ToLowerInvariant();
            if (type.Contains("char") || type.Contains("text") || type.Contains("string"))
            {
                selected.Add(col.ColumnName);
                if (selected.Count >= 3) return selected;
            }
        }

        return selected;
    }

    private static void NormalizeNumericColumns(List<Dictionary<string, object?>> rows, IReadOnlyList<ColumnSchema> columns)
    {
        List<ColumnSchema> numericCols = columns.Where(IsNumericColumn).ToList();
        foreach (Dictionary<string, object?> row in rows)
        {
            foreach (ColumnSchema column in numericCols)
            {
                if (row.TryGetValue(column.ColumnName, out object? value) && value is not null)
                {
                    row[column.ColumnName] = Convert.ToString(value, CultureInfo.InvariantCulture);
                }
            }
        }
    }

    private static FkLookupItem ToFkLookupItem(
        Dictionary<string, object?> row,
        string keyColumnName,
        IReadOnlyList<string> displayColumns)
    {
        string keyVal = row.TryGetValue(keyColumnName, out object? kv) && kv is not null
            ? Convert.ToString(kv, CultureInfo.InvariantCulture) ?? string.Empty
            : string.Empty;

        var labelParts = new List<string>();
        foreach (string col in displayColumns)
        {
            if (row.TryGetValue(col, out object? dv) && dv is not null)
            {
                string text = Convert.ToString(dv, CultureInfo.InvariantCulture) ?? string.Empty;
                if (!string.IsNullOrWhiteSpace(text))
                {
                    labelParts.Add(text);
                }
            }
        }

        return new FkLookupItem
        {
            KeyValue = keyVal,
            DisplayLabel = labelParts.Count > 0 ? string.Join(" ", labelParts) : keyVal,
            Row = row
        };
    }

    private static List<Dictionary<string, object?>> QueryFkSearchRows(
        IDatabaseAdapter adapter,
        DatabaseProvider provider,
        string connectionString,
        string databaseName,
        string tableName,
        string keyColumnName,
        string[] selectColumns,
        IReadOnlyList<string> displayColumns,
        string search,
        int limit)
    {
        string castType = provider switch
        {
            DatabaseProvider.PostgreSql => "TEXT",
            DatabaseProvider.SqlServer => "NVARCHAR(255)",
            _ => "CHAR"
        };
        string likeOp = provider == DatabaseProvider.PostgreSql ? "ILIKE" : "LIKE";

        var searchCols = new[] { keyColumnName }.Concat(displayColumns).Distinct(StringComparer.OrdinalIgnoreCase);
        string whereClause = string.Join(" OR ", searchCols.Select(
            c => $"CAST({adapter.QuoteName(c)} AS {castType}) {likeOp} @search"));

        var sql = new System.Text.StringBuilder("SELECT ");
        sql.Append(string.Join(", ", selectColumns.Select(adapter.QuoteName)))
            .Append(" FROM ")
            .Append(adapter.QuoteTableName(tableName))
            .Append(" WHERE (")
            .Append(whereClause)
            .Append(") ORDER BY ")
            .Append(adapter.QuoteName(keyColumnName));

        var parameters = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase)
        {
            ["search"] = $"%{search}%"
        };
        adapter.AddRowLimitSql(sql, parameters, limit, offset: null, hasOrderBy: true);

        using DbConnection connection = adapter.CreateConnection(connectionString, databaseName);
        connection.Open();
        using DbCommand command = connection.CreateCommand();
        command.CommandText = sql.ToString();
        foreach (KeyValuePair<string, object?> param in parameters)
        {
            DbParameter dbParam = command.CreateParameter();
            dbParam.ParameterName = $"@{param.Key}";
            dbParam.Value = param.Value ?? DBNull.Value;
            command.Parameters.Add(dbParam);
        }

        var rows = new List<Dictionary<string, object?>>();
        using DbDataReader reader = command.ExecuteReader();
        while (reader.Read())
        {
            var row = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
            for (int i = 0; i < reader.FieldCount; i++)
            {
                row[reader.GetName(i)] = reader.IsDBNull(i) ? null : reader.GetValue(i);
            }
            rows.Add(row);
        }

        return rows;
    }

    private static bool IsExpectedExecutionException(Exception ex) =>
        ex is ArgumentException
            or InvalidOperationException
            or InvalidDataException
            or FileNotFoundException
            or DbException
            or IOException
            or UnauthorizedAccessException
            or JsonException;

    private sealed record PreparedRequest(
        EngineRequest Request,
        DatabaseProvider Provider,
        string ConnectionString,
        string? DatabaseName);
}

public sealed class DatabaseObjectsRequest
{
    public string? Connection { get; set; }
    public string DatabaseName { get; set; } = string.Empty;
}

public sealed class DatabaseObjectSummary
{
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = "Table";
    public long? Rows { get; set; }
    public long? SizeBytes { get; set; }
    public DateTime? Created { get; set; }
    public DateTime? Updated { get; set; }
    public string? Engine { get; set; }
    public string? Comment { get; set; }
}

public sealed class DatabaseObjectsResult
{
    public bool Success { get; set; }
    public List<DatabaseObjectSummary> Objects { get; set; } = [];
    public List<string> ExecutedSql { get; set; } = [];
    public string? Error { get; set; }
}
