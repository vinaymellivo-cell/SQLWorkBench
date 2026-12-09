    const state = { config: null, connection: null, activeConnectionId: null, editingConnectionId: null, connections: [], provider: 'MySql', database: null, table: null, view: null, routine: null, schema: null, selectedButton: null, prefilledSql: '', diagramResizeObserver: null, workSessions: [], activeWorkSessionId: null };

    const tree = document.getElementById('tree');
    const statusBox = document.getElementById('status');
    const connectScreen = document.getElementById('connect-screen');
    const appLayout = document.getElementById('app-layout');
    let workspace = document.getElementById('workspace');
    let operation = document.getElementById('builder-operation');
    let resultSection = document.getElementById('result-section');
    let resultBox = document.getElementById('result-view');
    const workspaceTemplate = workspace.cloneNode(true);
    const resultSectionTemplate = resultSection.cloneNode(true);
    let connectionActivationSequence = 0;
    let hasOperationResult = false;
    let tableDataState = createTableDataState();
    let tableNavHistory = [];

    function createTableDataState() {
      return { tableName: null, page: 0, pageSize: 100, hasMore: false, loaded: false, entries: [], filters: [] };
    }

    function getSqlEditorValue(root = workspace) {
      const host = root?.querySelector('#sql-editor');
      return host ? SqlEditorBundle.getValue(host) : '';
    }

    function getSqlSelection(root = workspace) {
      const host = root?.querySelector('#sql-editor');
      return host && typeof SqlEditorBundle.getSelectedText === 'function'
        ? SqlEditorBundle.getSelectedText(host)
        : '';
    }

    function setSqlEditorValue(value, root = workspace) {
      const host = root?.querySelector('#sql-editor');
      if (host) SqlEditorBundle.setValue(host, value);
    }

    function getWorkspaceSqlContext(root) {
      const session = state.workSessions.find(item => item.workspace === root);
      const connectionId = session?.connectionId || (root === workspace ? state.connection : null);
      const connection = state.connections.find(item => item.connectionId === connectionId);
      const databaseName = session?.databaseName || (root === workspace ? state.database?.databaseName : null);
      const database = session?.schema?.databases?.find(item => item.databaseName === databaseName) ||
        (root === workspace ? state.database : null);
      return { provider: connection?.provider || state.provider, database };
    }

    function syncSqlTargetSelectors() {
      const connSelect = document.getElementById('sql-target-connection');
      const dbSelect = document.getElementById('sql-target-database');
      if (!connSelect || !dbSelect) return;

      const session = getActiveWorkSession();
      const activeConnectionId = session?.connectionId || state.connection || state.activeConnectionId || '';
      const activeDatabaseName = session?.databaseName || state.database?.databaseName || '';

      connSelect.replaceChildren();
      for (const conn of state.connections) {
        const option = document.createElement('option');
        option.value = conn.connectionId;
        option.textContent = `${conn.serverName} · ${conn.provider}`;
        connSelect.append(option);
      }
      if (activeConnectionId && state.connections.some(c => c.connectionId === activeConnectionId)) {
        connSelect.value = activeConnectionId;
      }

      const selectedConn = state.connections.find(c => c.connectionId === connSelect.value);
      const dbNames = selectedConn?.schema?.databases?.map(d => d.databaseName) || selectedConn?.databaseNames || [];
      dbSelect.replaceChildren();
      for (const dbName of dbNames) {
        const option = document.createElement('option');
        option.value = dbName;
        option.textContent = dbName;
        dbSelect.append(option);
      }
      if (activeDatabaseName && dbNames.includes(activeDatabaseName)) {
        dbSelect.value = activeDatabaseName;
      }
      connSelect.disabled = state.connections.length === 0;
      dbSelect.disabled = dbNames.length === 0;
    }

    async function switchSqlTargetContext(root, targetConnectionId, targetDatabaseName = null) {
      const connection = state.connections.find(item => item.connectionId === targetConnectionId);
      if (!connection) return;
      if (!connection.schema) {
        await refreshConnection(targetConnectionId);
      }
      const databases = connection.schema?.databases || [];
      const targetDatabase = (targetDatabaseName && databases.find(d => d.databaseName === targetDatabaseName))
        || databases[0]
        || null;

      if (targetDatabase) {
        await ensureWorkSessionFor(connection.connectionId, targetDatabase.databaseName);
        setStatus(`Target set to ${connection.serverName} · ${targetDatabase.databaseName}.`, 'success');
        return;
      }

      state.connection = connection.connectionId;
      state.activeConnectionId = connection.connectionId;
      state.provider = connection.provider;
      state.schema = connection.schema || null;
      state.database = null;
      state.table = null;
      updateWorkspaceSqlEditor(workspace);
      syncSqlTargetSelectors();
    }

    function updateWorkspaceSqlEditor(root = workspace) {
      const host = root?.querySelector('#sql-editor');
      if (host) SqlEditorBundle.update(host, () => getWorkspaceSqlContext(root));
      syncSqlTargetSelectors();
    }

    function setStatus(message, kind = '') {
      statusBox.textContent = message;
      statusBox.className = `status ${kind}`;
    }

    function setConnectionStatus(message, kind = '') {
      const box = document.getElementById('connect-status');
      box.textContent = message;
      box.className = `status ${kind}`;
      box.hidden = !message;
    }

    function syncWorkspaceSplitState() {
      const contentEl = document.querySelector('.content');
      const mode = activeWorkspaceMode();
      const resizer = document.getElementById('workspace-resizer');
      const resultEl = document.getElementById('result-section');
      const splitActive = Boolean(hasOperationResult && resultEl && !resultEl.hidden && (mode === 'sql' || mode === 'builder'));
      if (contentEl) {
        contentEl.classList.toggle('workspace-open', !workspace.hidden);
        contentEl.classList.toggle('sql-focused', mode === 'sql');
        contentEl.classList.toggle('builder-focused', mode === 'builder');
        contentEl.classList.toggle('has-result', splitActive);
      }
      if (resizer) resizer.hidden = !splitActive;
    }

    function clearOperationResult() {
      hasOperationResult = false;
      document.getElementById('result-section').hidden = true;
      syncWorkspaceSplitState();
      resultBox.className = 'result';
      resultBox.textContent = 'No operation run yet.';
    }

    function showConnectionScreen(canCancel = false) {
      connectScreen.hidden = false;
      appLayout.hidden = true;
      const hdr = document.getElementById('workbench-header');
      if (hdr) hdr.hidden = true;
      document.getElementById('cancel-connect').hidden = !canCancel;
      setConnectionStatus('');
      syncQueryHistoryDock();
      if (typeof loadSavedSessions === 'function') {
        loadSavedSessions();
      }
      document.getElementById('connect-provider').focus();
    }

    function showExplorer(serverName, provider) {
      connectScreen.hidden = true;
      appLayout.hidden = false;
      const hdr = document.getElementById('workbench-header');
      if (hdr) hdr.hidden = false;
      document.getElementById('cancel-connect').hidden = true;
      renderTree();
      syncSqlTargetSelectors();
      syncQueryHistoryDock();
    }

    function persistConnectionSessions() {
      sessionStorage.setItem('dbConnectionSessions', JSON.stringify({
        activeConnectionId: state.activeConnectionId,
        connections: state.connections.map(({ connectionId, provider, serverName, label, databaseNames, expanded }) => ({ connectionId, provider, serverName, label, databaseNames, expanded }))
      }));
    }

    function saveActiveConnectionState() {
      const current = state.connections.find(item => item.connectionId === state.activeConnectionId);
      if (!current) return;
      current.schema = state.schema;
      current.databaseName = state.database?.databaseName || null;
      current.tableName = state.table?.tableName || null;
      current.viewName = state.view?.viewName || null;
      current.label = `${current.serverName} · ${current.provider}`;
      persistConnectionSessions();
    }

    function activeWorkspaceMode() {
      if (!workspace.querySelector('#sql-workspace').hidden) return 'sql';
      if (!workspace.querySelector('#table-data-workspace').hidden) return 'data';
      if (!workspace.querySelector('#table-details-workspace').hidden) return 'details';
      if (!workspace.querySelector('#er-diagram-workspace').hidden) return 'diagram';
      return 'builder';
    }

    function makeQueryTab(number = 1, sql = '', savedSql = '') {
      return {
        id: crypto.randomUUID(),
        number,
        title: `Query ${number}`,
        sql,
        savedSql,
        prefilledSql: '',
        parametersText: '{}',
        resultResponse: null,
        hasResult: false
      };
    }

    function getActiveWorkSession() {
      return state.workSessions.find(item => item.id === state.activeWorkSessionId) || null;
    }

    function getActiveQueryTab(session = getActiveWorkSession()) {
      if (!session) return null;
      if (!Array.isArray(session.queryTabs) || !session.queryTabs.length) {
        const first = makeQueryTab(1);
        session.queryTabs = [first];
        session.activeQueryTabId = first.id;
      }
      return session.queryTabs.find(t => t.id === session.activeQueryTabId) || session.queryTabs[0];
    }

    function isQueryTabDirty(tab) {
      if (!tab) return false;
      const text = tab.sql || '';
      return Boolean(text.trim() && text !== (tab.savedSql || '') && text !== (tab.prefilledSql || ''));
    }

    function syncParamsButtonIndicator() {
      const btn = document.getElementById('wb-params');
      const tab = getActiveQueryTab();
      const raw = (tab ? tab.parametersText : document.getElementById('sql-parameters')?.value) || '{}';
      let hasParams = false;
      try {
        const parsed = JSON.parse(raw);
        hasParams = Boolean(parsed && typeof parsed === 'object' && !Array.isArray(parsed) && Object.keys(parsed).length > 0);
      } catch {
        hasParams = raw.trim() !== '' && raw.trim() !== '{}';
      }
      if (btn) btn.classList.toggle('active', hasParams);
    }

    function saveActiveQueryTab() {
      const tab = getActiveQueryTab();
      if (!tab) return;
      tab.sql = getSqlEditorValue(workspace);
      const paramsEl = document.getElementById('sql-parameters');
      if (paramsEl) tab.parametersText = paramsEl.value || '{}';
    }

    function renderQueryTabs(root = workspace) {
      const bar = root?.querySelector('#query-tabs-bar');
      if (!bar) return;
      const session = state.workSessions.find(item => item.workspace === root) || getActiveWorkSession();
      if (!session) { bar.replaceChildren(); return; }
      const activeTab = getActiveQueryTab(session);
      bar.replaceChildren();
      for (const tab of session.queryTabs) {
        const item = document.createElement('div');
        item.className = `query-tab${tab.id === activeTab?.id ? ' active' : ''}`;
        item.setAttribute('role', 'presentation');
        const dirty = isQueryTabDirty(tab);
        const selectBtn = makeButton(`${tab.title}${dirty ? ' *' : ''}`, 'query-tab-select');
        selectBtn.setAttribute('role', 'tab');
        selectBtn.setAttribute('aria-selected', String(tab.id === activeTab?.id));
        selectBtn.title = dirty ? `${tab.title} (unsaved changes)` : tab.title;
        selectBtn.addEventListener('click', () => activateQueryTab(tab.id));
        const closeBtn = makeButton('×', 'query-tab-close');
        closeBtn.setAttribute('aria-label', `Close ${tab.title}`);
        closeBtn.addEventListener('click', event => {
          event.stopPropagation();
          requestCloseQueryTab(tab.id);
        });
        item.append(selectBtn, closeBtn);
        bar.append(item);
      }
      syncParamsButtonIndicator();
    }

    function activateQueryTab(tabId) {
      const session = getActiveWorkSession();
      if (!session) return;
      if (session.activeQueryTabId === tabId) return;
      saveActiveQueryTab();
      const target = session.queryTabs.find(t => t.id === tabId);
      if (!target) return;
      session.activeQueryTabId = target.id;
      state.prefilledSql = target.prefilledSql || '';
      setSqlEditorValue(target.sql || '', workspace);
      const paramsEl = document.getElementById('sql-parameters');
      if (paramsEl) paramsEl.value = target.parametersText || '{}';
      if (target.hasResult && target.resultResponse) {
        renderResult(target.resultResponse);
      } else {
        clearOperationResult();
      }
      renderQueryTabs(workspace);
    }

    function createQueryTab(initialSql = '', titleOverride = null, parametersText = '{}', isSaved = false) {
      const session = getActiveWorkSession();
      if (!session) return null;
      saveActiveQueryTab();
      const nextNumber = Math.max(0, ...(session.queryTabs || []).map(t => t.number || 0)) + 1;
      const tab = makeQueryTab(nextNumber, initialSql, isSaved ? initialSql : '');
      if (titleOverride) tab.title = titleOverride;
      tab.parametersText = parametersText || '{}';
      session.queryTabs.push(tab);
      session.activeQueryTabId = tab.id;
      state.prefilledSql = '';
      setSqlEditorValue(tab.sql, workspace);
      const paramsEl = document.getElementById('sql-parameters');
      if (paramsEl) paramsEl.value = tab.parametersText;
      clearOperationResult();
      renderQueryTabs(workspace);
      return tab;
    }

    let pendingCloseQueryTabId = null;
    function requestCloseQueryTab(tabId) {
      const session = getActiveWorkSession();
      if (!session) return;
      if (session.activeQueryTabId === tabId) saveActiveQueryTab();
      const tab = session.queryTabs.find(t => t.id === tabId);
      if (!tab) return;
      if (!isQueryTabDirty(tab)) {
        closeQueryTabConfirmed(tabId);
        return;
      }
      pendingCloseQueryTabId = tabId;
      const msg = document.getElementById('unsaved-query-message');
      if (msg) msg.textContent = `Save changes to "${tab.title}" before closing?`;
      document.getElementById('unsaved-query-dialog')?.showModal();
    }

    function closeQueryTabConfirmed(tabId) {
      const session = getActiveWorkSession();
      if (!session) return;
      const idx = session.queryTabs.findIndex(t => t.id === tabId);
      if (idx < 0) return;
      const wasActive = session.activeQueryTabId === tabId;
      session.queryTabs.splice(idx, 1);
      if (!session.queryTabs.length) {
        const fresh = makeQueryTab(1);
        session.queryTabs.push(fresh);
        session.activeQueryTabId = fresh.id;
        state.prefilledSql = '';
        setSqlEditorValue('', workspace);
        const paramsEl = document.getElementById('sql-parameters');
        if (paramsEl) paramsEl.value = '{}';
        clearOperationResult();
        renderQueryTabs(workspace);
        return;
      }
      if (wasActive) {
        const next = session.queryTabs[Math.min(idx, session.queryTabs.length - 1)];
        session.activeQueryTabId = next.id;
        state.prefilledSql = next.prefilledSql || '';
        setSqlEditorValue(next.sql || '', workspace);
        const paramsEl = document.getElementById('sql-parameters');
        if (paramsEl) paramsEl.value = next.parametersText || '{}';
        if (next.hasResult && next.resultResponse) renderResult(next.resultResponse);
        else clearOperationResult();
      }
      renderQueryTabs(workspace);
    }

    function saveActiveWorkSession() {
      const session = state.workSessions.find(item => item.id === state.activeWorkSessionId);
      if (!session) return;
      saveActiveQueryTab();
      session.connectionId = state.connection;
      session.provider = state.provider;
      session.schema = state.schema;
      session.databaseName = state.database?.databaseName || session.databaseName;
      session.tableName = state.table?.tableName || null;
      session.viewName = state.view?.viewName || null;
      session.routineKey = state.routine ? `${state.routine.schemaName}.${state.routine.specificName}.${state.routine.routineType}` : null;
      session.mode = activeWorkspaceMode();
      session.hasOperationResult = hasOperationResult;
      session.prefilledSql = state.prefilledSql;
      session.sqlText = getSqlEditorValue(workspace);
      session.tableDataState = tableDataState;
      session.targetTitle = document.getElementById('target-title').textContent;
      session.targetDescription = document.getElementById('target-description').textContent;
      session.workspace = workspace;
      session.resultSection = resultSection;
      const connection = state.connections.find(item => item.connectionId === session.connectionId);
      session.serverName = connection?.serverName || session.serverName;
    }

    function activeWorkSessionContextIsValid() {
      const session = state.workSessions.find(item => item.id === state.activeWorkSessionId);
      if (!session) return true;
      if (state.connection !== session.connectionId || state.database?.databaseName !== session.databaseName) {
        setStatus(`This workspace is bound to ${session.databaseName} on ${session.serverName}. Switch to its session tab before running an operation.`, 'error');
        return false;
      }
      return true;
    }

    function detachWorkSession(session) {
      if (session?.workspace?.isConnected) session.workspace.remove();
      if (session?.resultSection?.isConnected) session.resultSection.remove();
    }

    function attachWorkSession(session) {
      workspace = session.workspace;
      resultSection = session.resultSection;
      operation = workspace.querySelector('#builder-operation');
      resultBox = resultSection.querySelector('#result-view');
      tableDataState = session.tableDataState || createTableDataState();
      document.getElementById('target-description').after(workspace);
      const wsResizer = document.getElementById('workspace-resizer');
      if (wsResizer) {
        workspace.after(wsResizer);
        wsResizer.after(resultSection);
      } else {
        workspace.after(resultSection);
      }
      const activeTab = getActiveQueryTab(session);
      if (activeTab) {
        setSqlEditorValue(activeTab.sql || '', workspace);
        const paramsEl = document.getElementById('sql-parameters');
        if (paramsEl) paramsEl.value = activeTab.parametersText || '{}';
      } else if (session.sqlText !== undefined) {
        setSqlEditorValue(session.sqlText, workspace);
      }
      renderQueryTabs(workspace);
      updateWorkspaceSqlEditor(workspace);
      updateTableDataButton();
    }

    function renderWorkSessionTabs() {
      const tabBar = document.getElementById('session-tabs');
      if (tabBar) {
        tabBar.replaceChildren();
        tabBar.hidden = true;
      }
    }

    async function ensureWorkSessionFor(connectionId, databaseName) {
      const active = getActiveWorkSession();
      if (active && active.connectionId === connectionId && active.databaseName === databaseName) {
        return active;
      }
      const existing = state.workSessions.find(item => item.connectionId === connectionId && item.databaseName === databaseName);
      if (existing) {
        activateWorkSession(existing.id);
        return existing;
      }
      return await createDatabaseWorkSession(connectionId, databaseName);
    }

    function makeWorkSession(connection, database, workspaceNode = null, resultNode = null) {
      const existingNumbers = state.workSessions.filter(item =>
        item.connectionId === connection.connectionId && item.databaseName === database.databaseName
      ).map(item => item.number);
      const number = Math.max(0, ...existingNumbers) + 1;
      return {
        id: crypto.randomUUID(),
        number,
        connectionId: connection.connectionId,
        provider: connection.provider,
        serverName: connection.serverName,
        databaseName: database.databaseName,
        tableName: null,
        viewName: null,
        routineKey: null,
        mode: 'builder',
        sqlText: '',
        targetTitle: database.databaseName,
        targetDescription: 'Choose a base table, then add columns, joins, filters, and subqueries from the schema.',
        prefilledSql: '',
        schema: connection.schema,
        tableDataState: createTableDataState(),
        workspace: workspaceNode || workspaceTemplate.cloneNode(true),
        resultSection: resultNode || resultSectionTemplate.cloneNode(true),
        hasOperationResult: false,
        queryTabs: [makeQueryTab(1)],
        activeQueryTabId: null
      };
    }

    async function createDatabaseWorkSession(connectionId, databaseName) {
      const connection = state.connections.find(item => item.connectionId === connectionId);
      const database = connection?.schema?.databases?.find(item => item.databaseName === databaseName);
      if (!connection || !database) {
        setStatus(`Could not create a session for ${databaseName}: refresh the server schema first.`, 'error');
        return;
      }

      if (state.activeWorkSessionId) {
        saveActiveWorkSession();
        const previous = state.workSessions.find(item => item.id === state.activeWorkSessionId);
        detachWorkSession(previous);
      }

      const useCurrentWorkspace = state.workSessions.length === 0;
      const session = makeWorkSession(connection, database,
        useCurrentWorkspace ? workspace : null,
        useCurrentWorkspace ? resultSection : null);
      state.workSessions.push(session);
      state.activeWorkSessionId = session.id;
      if (!useCurrentWorkspace) bindWorkspaceEvents(session.workspace);
      attachWorkSession(session);
      state.connection = connection.connectionId;
      state.activeConnectionId = connection.connectionId;
      state.provider = connection.provider;
      state.schema = connection.schema;
      state.database = database;
      state.table = null;
      state.view = null;
      state.routine = null;
      updateWorkspaceSqlEditor(workspace);
      state.selectedButton = null;
      state.prefilledSql = '';
      hasOperationResult = false;
      operation.value = 'Select';
      updateOperationFields();
      clearCrudRows();
      const firstTab = getActiveQueryTab(session);
      if (firstTab) session.activeQueryTabId = firstTab.id;
      setSqlEditorValue('');
      const paramsEl = document.getElementById('sql-parameters');
      if (paramsEl) paramsEl.value = '{}';
      renderQueryTabs(workspace);
      resultBox.className = 'result';
      resultBox.textContent = 'No operation run yet.';
      resultSection.hidden = true;
      document.getElementById('target-title').textContent = database.databaseName;
      document.getElementById('target-description').textContent = 'Choose a base table, then add columns, joins, filters, and subqueries from the schema.';
      workspace.hidden = false;
      updateTableDataButton();
      renderBuilder();
      showMode('db');
      saveActiveConnectionState();
      showExplorer(connection.serverName, connection.provider);
      renderWorkSessionTabs();
      setStatus(`Session ${session.number} created for ${database.databaseName}.`, 'success');
      refreshQueryHistoryView();
      loadDatabaseOverview();
      return session;
    }

    function activateWorkSession(sessionId) {
      if (sessionId === state.activeWorkSessionId) return;
      const session = state.workSessions.find(item => item.id === sessionId);
      const connection = state.connections.find(item => item.connectionId === session?.connectionId);
      if (!session || !connection) {
        setStatus('This session’s server connection is no longer available.', 'error');
        return;
      }
      if (state.activeWorkSessionId) {
        saveActiveWorkSession();
        detachWorkSession(state.workSessions.find(item => item.id === state.activeWorkSessionId));
      } else {
        workspace.remove();
        resultSection.remove();
      }
      state.activeWorkSessionId = session.id;
      state.connection = connection.connectionId;
      state.activeConnectionId = connection.connectionId;
      state.provider = connection.provider;
      state.schema = connection.schema;
      session.schema = connection.schema;
      state.prefilledSql = session.prefilledSql || '';
      state.database = state.schema?.databases?.find(item => item.databaseName === session.databaseName) || null;
      state.table = state.database?.tables?.find(item => item.tableName === session.tableName) || null;
      state.view = state.database?.views?.find(item => item.viewName === session.viewName) || null;
      state.routine = [...(state.database?.procedures || []), ...(state.database?.functions || [])]
        .find(item => `${item.schemaName}.${item.specificName}.${item.routineType}` === session.routineKey) || null;
      state.selectedButton = null;
      hasOperationResult = session.hasOperationResult;
      attachWorkSession(session);
      document.getElementById('target-title').textContent = session.targetTitle || (state.table
        ? `${state.database.databaseName}.${state.table.tableName}`
        : session.databaseName);
      document.getElementById('target-description').textContent = session.targetDescription || (state.table
        ? `${state.table.columns.length} columns · ${state.table.tableType || 'table'} · SQL mode supports joins and subqueries.`
        : 'Choose a base table, then add columns, joins, filters, and subqueries from the schema.');
      workspace.hidden = false;
      saveActiveConnectionState();
      showExplorer(connection.serverName, connection.provider);
      renderWorkSessionTabs();
      setStatus(`Viewing ${session.databaseName} · session ${session.number}.`);
      refreshQueryHistoryView();
    }

    function closeWorkSession(sessionId) {
      const session = state.workSessions.find(item => item.id === sessionId);
      if (!session) return;
      if (session.id === state.activeWorkSessionId) {
        saveActiveWorkSession();
        detachWorkSession(session);
        state.activeWorkSessionId = null;
      }
      state.workSessions = state.workSessions.filter(item => item.id !== sessionId);
      renderWorkSessionTabs();
      if (state.workSessions.length) {
        activateWorkSession(state.workSessions[0].id);
        return;
      }
      workspace = workspaceTemplate.cloneNode(true);
      resultSection = resultSectionTemplate.cloneNode(true);
      bindWorkspaceEvents(workspace);
      operation = workspace.querySelector('#builder-operation');
      resultBox = resultSection.querySelector('#result-view');
      document.getElementById('target-description').after(workspace);
      const wsResizer = document.getElementById('workspace-resizer');
      if (wsResizer) {
        workspace.after(wsResizer);
        wsResizer.after(resultSection);
      } else {
        workspace.after(resultSection);
      }
      state.database = null;
      state.table = null;
      state.view = null;
      state.routine = null;
      state.selectedButton = null;
      hasOperationResult = false;
      workspace.hidden = true;
      resultSection.hidden = true;
      document.getElementById('target-title').textContent = 'Select a database';
      document.getElementById('target-description').textContent = 'Choose a database or table from the server hierarchy.';
      setStatus('All work sessions are closed. Choose a database to begin.');
      refreshQueryHistoryView();
    }

    async function activateConnection(connectionId) {
      if (connectionId === state.activeConnectionId) return;
      saveActiveConnectionState();
      const connection = state.connections.find(item => item.connectionId === connectionId);
      if (!connection) return;
      const activationSequence = ++connectionActivationSequence;
      try {
        const sessionInfo = await api(`/api/connections/${encodeURIComponent(connectionId)}`);
        if (activationSequence !== connectionActivationSequence) return;
        connection.provider = sessionInfo.provider;
      } catch {
        if (activationSequence !== connectionActivationSequence) return;
        state.connections = state.connections.filter(item => item.connectionId !== connectionId);
        persistConnectionSessions();
        renderTree();
        const activeStillAvailable = state.connections.some(item => item.connectionId === state.activeConnectionId);
        if (!activeStillAvailable && state.connections.length) {
          state.activeConnectionId = null;
          state.connection = null;
          activateConnection(state.connections[0].connectionId);
        } else if (!state.connections.length) {
          state.activeConnectionId = null;
          state.connection = null;
          showConnectionScreen(false);
          setConnectionStatus(`The connection to ${connection.serverName} expired. Add it again to reconnect.`, 'error');
        } else {
          setStatus(`The connection to ${connection.serverName} expired and was closed.`, 'error');
        }
        return;
      }
      state.activeConnectionId = connection.connectionId;
      state.connection = connection.connectionId;
      state.provider = connection.provider;
      state.schema = connection.schema || null;
      state.database = null;
      state.table = null;
      state.view = null;
      state.routine = null;
      state.selectedButton = null;
      state.prefilledSql = '';
      operation.value = 'Select';
      setSqlEditorValue('');
      clearCrudRows();
      updateOperationFields();
      const runBuilderBtn = document.getElementById('run-builder');
      if (runBuilderBtn) runBuilderBtn.disabled = false;
      setToolbarRunningState(false);
      showMode('builder');
      workspace.hidden = true;
      clearOperationResult();
      document.getElementById('refresh').disabled = false;
      showExplorer(connection.serverName, connection.provider);
      persistConnectionSessions();

      if (!state.schema) {
        await refreshSchema();
        return;
      }

      renderTree();
      document.getElementById('target-title').textContent = 'Select a database';
      document.getElementById('target-description').textContent = 'Use a database menu to create a session before opening its workspace.';
      setStatus(`Viewing ${connection.serverName}.`);
    }

    function closeConnection(connectionId, event) {
      event.stopPropagation();
      const sessionsForConnection = state.workSessions.filter(item => item.connectionId === connectionId);
      for (const session of sessionsForConnection) closeWorkSession(session.id);
      const closingActive = connectionId === state.activeConnectionId;
      api(`/api/connections/${encodeURIComponent(connectionId)}`, null, 'DELETE').catch(() => { });
      state.connections = state.connections.filter(item => item.connectionId !== connectionId);
      renderTree();
      if (!closingActive) {
        persistConnectionSessions();
        return;
      }

      state.activeConnectionId = null;
      state.connection = null;
      state.schema = null;
      state.database = null;
      state.table = null;
      state.view = null;
      state.routine = null;
      persistConnectionSessions();
      if (state.connections.length) {
        activateConnection(state.connections[0].connectionId);
      } else {
        renderTree();
        showConnectionScreen(false);

      }
    }

    function formatResultCell(value) {
      if (value === null || value === undefined) return 'NULL';
      if (typeof value === 'object') return JSON.stringify(value);
      return String(value);
    }

    function updateSqlHelpText() {
      const help = document.getElementById('sql-help-text');
      if (!help) return;
      if (state.config?.allowWriteOperations) {
        help.textContent = 'Scripts & DDL · Select statement(s) or press Ctrl+Enter / F9';
      } else {
        help.textContent = 'Read-only SELECT/WITH · Ctrl+Enter / F9';
      }
    }

    function renderRowsTable(rows) {
      const columns = [...new Set(rows.flatMap(row => Object.keys(row)))];
      if (!columns.length) {
        const message = document.createElement('p');
        message.className = 'subtle';
        message.textContent = 'The query returned no rows.';
        return message;
      }
      const wrapper = document.createElement('div');
      wrapper.className = 'result-table-wrap';
      const table = document.createElement('table');
      table.className = 'result-table';
      const head = document.createElement('thead');
      const headerRow = document.createElement('tr');
      for (const column of columns) {
        const heading = document.createElement('th');
        heading.textContent = column;
        headerRow.append(heading);
      }
      head.append(headerRow);
      table.append(head);
      const body = document.createElement('tbody');
      for (const row of rows) {
        const tableRow = document.createElement('tr');
        for (const column of columns) {
          const cell = document.createElement('td');
          cell.textContent = formatResultCell(row[column]);
          tableRow.append(cell);
        }
        body.append(tableRow);
      }
      table.append(body);
      wrapper.append(table);
      return wrapper;
    }

    function appendRawJsonDetails(response, exportContext = null) {
      const bar = document.createElement('div');
      bar.className = 'result-meta-bar';
      const details = document.createElement('details');
      details.className = 'result-json-details';
      const summary = document.createElement('summary');
      summary.textContent = 'Show raw JSON response';
      const raw = document.createElement('pre');
      raw.className = 'result';
      raw.textContent = JSON.stringify(response, null, 2);
      details.append(summary, raw);
      bar.append(details);

      if (exportContext) {
        const btns = document.createElement('div');
        btns.style.display = 'inline-flex';
        btns.style.gap = '6px';

        const colStatsBtn = makeButton('Column stats…', 'secondary');
        colStatsBtn.style.minHeight = '30px';
        colStatsBtn.style.padding = '4px 10px';
        colStatsBtn.style.fontSize = '12px';
        colStatsBtn.addEventListener('click', () => openColumnStatsDialog(exportContext()));

        const exportBtn = makeButton('Export…', 'secondary');
        exportBtn.style.minHeight = '30px';
        exportBtn.style.padding = '4px 10px';
        exportBtn.style.fontSize = '12px';
        exportBtn.addEventListener('click', () => openExportDialog(exportContext()));
        btns.append(colStatsBtn, exportBtn);
        bar.append(btns);
      }

      resultBox.append(bar);
    }


    function formatStatementTabLabel(stmt) {
      const sql = String(stmt.sql || '');
      const match = sql.match(/\b(?:FROM|INTO|UPDATE|TABLE)\s+(?:[`"\[]?([\w$]+)[`"\]]?\.)?[`"\[]?([\w$]+)[`"\]]?/i);
      const name = match ? (match[2] || match[1]) : `Result ${stmt.index}`;
      if (stmt.error) return `${name} (Error)`;
      if (Array.isArray(stmt.rows)) {
        const colCount = new Set(stmt.rows.flatMap(row => Object.keys(row))).size;
        return `${name} (${stmt.rows.length}r × ${colCount}c)`;
      }
      return `${name} (${stmt.affectedRows ?? 0} affected)`;
    }

    function renderStatementDetail(container, stmt) {
      container.replaceChildren();
      const meta = document.createElement('div');
      meta.className = 'result-tab-meta';
      const pill = document.createElement('span');
      pill.className = `qh-status ${stmt.success ? 'ok' : 'err'}`;
      pill.textContent = stmt.success ? 'OK' : 'Error';
      const count = document.createElement('span');
      count.className = 'subtle';
      count.textContent = Array.isArray(stmt.rows)
        ? `${stmt.rows.length} row(s) returned${stmt.isTruncated ? ' (capped at 1,000)' : ''}`
        : `${stmt.affectedRows ?? 0} row(s) affected`;
      const sqlPreview = document.createElement('span');
      sqlPreview.className = 'script-statement-sql';
      sqlPreview.textContent = collapseSqlPreview(stmt.sql);
      sqlPreview.title = stmt.sql;
      meta.append(pill, count, sqlPreview);
      container.append(meta);

      if (stmt.error) {
        const err = document.createElement('p');
        err.className = 'status error';
        err.textContent = stmt.error;
        container.append(err);
      } else if (Array.isArray(stmt.rows)) {
        container.append(renderRowsTable(stmt.rows));
      } else {
        const msg = document.createElement('p');
        msg.className = 'subtle';
        msg.textContent = `Statement ${stmt.index} completed: ${stmt.affectedRows ?? 0} row(s) affected.`;
        container.append(msg);
      }
    }

    function renderResult(response) {
      hasOperationResult = true;
      const currentMode = document.getElementById('table-details-workspace').hidden
        ? (document.getElementById('er-diagram-workspace').hidden ? '' : 'diagram')
        : 'details';
      document.getElementById('result-section').hidden = currentMode !== '';
      syncWorkspaceSplitState();
      resultBox.replaceChildren();
      resultBox.className = '';

      if (Array.isArray(response?.statements) && response.statements.length > 0) {
        if (response.statements.length === 1) {
          const stmt = response.statements[0];
          if (stmt.error) {
            const err = document.createElement('p');
            err.className = 'status error';
            err.textContent = stmt.error;
            resultBox.append(err);
          } else if (Array.isArray(stmt.rows)) {
            resultBox.append(renderRowsTable(stmt.rows));
          } else {
            const msg = document.createElement('p');
            msg.className = 'subtle';
            msg.textContent = `Statement completed: ${stmt.affectedRows ?? 0} row(s) affected.`;
            resultBox.append(msg);
          }
        } else {
          const tabBar = document.createElement('div');
          tabBar.className = 'result-tabs';
          tabBar.setAttribute('role', 'tablist');
          const panel = document.createElement('div');
          panel.className = 'result-tab-panel';
          panel.setAttribute('role', 'tabpanel');

          const failedIdx = response.statements.findIndex(stmt => !stmt.success);
          let activeIdx = failedIdx >= 0 ? failedIdx : 0;

          const tabButtons = response.statements.map((stmt, idx) => {
            const tab = document.createElement('button');
            tab.type = 'button';
            tab.className = `result-tab${stmt.error ? ' error' : ''}`;
            tab.setAttribute('role', 'tab');
            tab.title = stmt.sql;
            tab.textContent = formatStatementTabLabel(stmt);
            tab.addEventListener('click', () => {
              activeIdx = idx;
              syncTabs();
            });
            tabBar.append(tab);
            return tab;
          });

          const syncTabs = () => {
            tabButtons.forEach((tab, idx) => {
              const isActive = idx === activeIdx;
              tab.classList.toggle('active', isActive);
              tab.setAttribute('aria-selected', String(isActive));
            });
            renderStatementDetail(panel, response.statements[activeIdx]);
          };

          syncTabs();
          resultBox.append(tabBar, panel);
        }
        appendRawJsonDetails(response, () => {
          const stmts = response.statements;
          const activeTab = resultBox.querySelector('.result-tab.active');
          const idx = activeTab ? Array.from(resultBox.querySelectorAll('.result-tab')).indexOf(activeTab) : 0;
          const stmt = stmts[Math.max(0, idx)] || stmts[0];
          return {
            rows: Array.isArray(stmt?.rows) ? stmt.rows : [],
            sql: stmt?.sql || getSqlEditorValue(workspace),
            tableName: state.table?.tableName || null,
            suggestedName: 'query_export'
          };
        });
        return;
      }

      const rows = response?.rows;
      if (!Array.isArray(rows)) {
        resultBox.className = 'result';
        resultBox.textContent = JSON.stringify(response, null, 2);
        return;
      }

      resultBox.append(renderRowsTable(rows));
      appendRawJsonDetails(response, () => ({
        rows,
        sql: getSqlEditorValue(workspace),
        tableName: state.table?.tableName || null,
        suggestedName: state.table?.tableName || 'query_export'
      }));
    }

    const activeCancelableQueries = { sql: null, builder: null };

    function setToolbarRunningState(isRunning) {
      const execBtn = document.getElementById('wb-execute');
      const explainBtn = document.getElementById('wb-explain');
      const stopBtn = document.getElementById('wb-stop');
      if (execBtn) execBtn.disabled = isRunning;
      if (explainBtn) explainBtn.disabled = isRunning;
      if (stopBtn) stopBtn.disabled = !isRunning;
    }

    function cancelActiveQuery() {
      const active = activeCancelableQueries.sql || activeCancelableQueries.builder;
      if (!active) return;
      const stopBtn = document.getElementById('wb-stop');
      if (stopBtn) stopBtn.disabled = true;
      setStatus('Cancelling query…');
      api('/api/sql/cancel', { queryId: active.queryId }).catch(() => { });
      active.controller.abort();
    }

    async function api(path, body, method, signal = null) {
      const options = body ? {
        method: method || 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      } : method ? { method } : {};
      if (signal) options.signal = signal;
      const response = await fetch(path, Object.keys(options).length ? options : undefined);
      if (!response.ok) {
        let message = await response.text();
        try { message = JSON.parse(message).error || message; } catch { }
        throw new Error(message || `Request failed (${response.status}).`);
      }
      if (response.status === 204) return null;
      return response.json();
    }


    function initializeLayoutResizers() {
      const layoutUiKey = 'databaseExplorer.layoutUi.v1';
      let layoutUi = { sidebarWidth: 300, workspaceHeightPx: null };
      try {
        const saved = JSON.parse(localStorage.getItem(layoutUiKey) || '{}');
        if (saved && typeof saved === 'object') {
          if (Number(saved.sidebarWidth) >= 180) layoutUi.sidebarWidth = Number(saved.sidebarWidth);
          if (Number(saved.workspaceHeightPx) >= 150) layoutUi.workspaceHeightPx = Number(saved.workspaceHeightPx);
        }
      } catch { }

      const saveLayoutUi = () => {
        try { localStorage.setItem(layoutUiKey, JSON.stringify(layoutUi)); } catch { }
      };

      const layoutEl = document.getElementById('app-layout');
      const contentEl = document.querySelector('.content');
      if (layoutEl) layoutEl.style.setProperty('--sidebar-width', `${layoutUi.sidebarWidth}px`);
      if (contentEl && layoutUi.workspaceHeightPx) {
        contentEl.style.setProperty('--workspace-pane-height', `${layoutUi.workspaceHeightPx}px`);
      }

      const sidebarResizer = document.getElementById('sidebar-resizer');
      if (sidebarResizer) {
        let draggingSidebar = false;
        sidebarResizer.addEventListener('pointerdown', event => {
          draggingSidebar = true;
          sidebarResizer.classList.add('dragging');
          sidebarResizer.setPointerCapture?.(event.pointerId);
          event.preventDefault();
        });
        window.addEventListener('pointermove', event => {
          if (!draggingSidebar || !layoutEl) return;
          const rect = layoutEl.getBoundingClientRect();
          const maxSidebar = Math.max(240, Math.round(rect.width * 0.55));
          const nextWidth = Math.max(180, Math.min(maxSidebar, Math.round(event.clientX - rect.left - 18)));
          layoutUi.sidebarWidth = nextWidth;
          layoutEl.style.setProperty('--sidebar-width', `${nextWidth}px`);
        });
        const finishSidebar = () => {
          if (!draggingSidebar) return;
          draggingSidebar = false;
          sidebarResizer.classList.remove('dragging');
          saveLayoutUi();
        };
        window.addEventListener('pointerup', finishSidebar);
        window.addEventListener('pointercancel', finishSidebar);
        sidebarResizer.addEventListener('keydown', event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          const delta = event.key === 'ArrowRight' ? 24 : -24;
          layoutUi.sidebarWidth = Math.max(180, Math.min(600, (layoutUi.sidebarWidth || 300) + delta));
          layoutEl?.style.setProperty('--sidebar-width', `${layoutUi.sidebarWidth}px`);
          saveLayoutUi();
        });
      }

      const wsResizer = document.getElementById('workspace-resizer');
      if (wsResizer) {
        let draggingWs = false;
        wsResizer.addEventListener('pointerdown', event => {
          draggingWs = true;
          wsResizer.classList.add('dragging');
          wsResizer.setPointerCapture?.(event.pointerId);
          event.preventDefault();
        });
        window.addEventListener('pointermove', event => {
          if (!draggingWs || !contentEl || !workspace) return;
          const wsTop = workspace.getBoundingClientRect().top;
          const contentBottom = contentEl.getBoundingClientRect().bottom;
          const maxWs = Math.max(180, Math.round(contentBottom - wsTop - 130));
          const nextHeight = Math.max(150, Math.min(maxWs, Math.round(event.clientY - wsTop)));
          layoutUi.workspaceHeightPx = nextHeight;
          contentEl.style.setProperty('--workspace-pane-height', `${nextHeight}px`);
          const host = workspace.querySelector('#sql-editor');
          if (host) SqlEditorBundle.refresh(host);
        });
        const finishWs = () => {
          if (!draggingWs) return;
          draggingWs = false;
          wsResizer.classList.remove('dragging');
          saveLayoutUi();
        };
        window.addEventListener('pointerup', finishWs);
        window.addEventListener('pointercancel', finishWs);
        wsResizer.addEventListener('keydown', event => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          const current = workspace?.getBoundingClientRect().height || 260;
          const delta = event.key === 'ArrowDown' ? 24 : -24;
          layoutUi.workspaceHeightPx = Math.max(150, Math.min(650, Math.round(current + delta)));
          contentEl?.style.setProperty('--workspace-pane-height', `${layoutUi.workspaceHeightPx}px`);
          saveLayoutUi();
        });
      }
    }

    function renderMetadataTable(headers, rows) {
      const wrapper = document.createElement('div');
      wrapper.className = 'result-table-wrap';
      const table = document.createElement('table');
      table.className = 'result-table';
      const head = document.createElement('thead');
      const headerRow = document.createElement('tr');
      for (const header of headers) {
        const cell = document.createElement('th');
        cell.textContent = header;
        headerRow.append(cell);
      }
      head.append(headerRow);
      table.append(head);
      const body = document.createElement('tbody');
      for (const row of rows) {
        const tableRow = document.createElement('tr');
        for (const value of row) {
          const cell = document.createElement('td');
          cell.textContent = value === null || value === undefined || value === '' ? '—' : String(value);
          tableRow.append(cell);
        }
        body.append(tableRow);
      }
      table.append(body);
      wrapper.append(table);
      return wrapper;
    }

    function renderTableDetails(tableSchema, supportedTypes = []) {
      const content = document.getElementById('table-details-content');
      content.replaceChildren();
      const heading = document.createElement('h2');
      heading.textContent = `${tableSchema.tableName} · ${tableSchema.tableType || 'table'}`;
      content.append(heading);

      const columnsRows = (tableSchema.columns || []).map(column => [
        column.columnName,
        column.columnType || column.dataType,
        column.length > 0 ? column.length : `${column.precision || 0}, ${column.scale || 0}`,
        column.isNullable ? 'Yes' : 'No',
        column.defaultValue,
        column.isIdentity ? 'Yes' : 'No',
        column.isComputed ? 'Yes' : 'No'
      ]);
      const constraintRows = (tableSchema.constraints || []).map(constraint => [
        constraint.name,
        constraint.type,
        (constraint.columns || []).join(', '),
        constraint.referencedTable ? `${constraint.referencedTable} (${(constraint.referencedColumns || []).join(', ')})` : ''
      ]);
      const indexRows = (tableSchema.indexes || []).map(index => [
        index.name,
        index.indexType,
        index.isUnique ? 'Yes' : 'No',
        (index.columns || []).join(', ')
      ]);

      const tabs = [
        {
          id: 'columns',
          label: `Basic (${columnsRows.length})`,
          emptyText: 'No columns found.',
          headers: ['Name', 'Type', 'Length / precision', 'Nullable', 'Default', 'Identity', 'Computed'],
          rows: columnsRows
        },
        {
          id: 'options',
          label: 'Options',
          emptyText: '',
          headers: [],
          rows: []
        },
        {
          id: 'indexes',
          label: `Indexes (${indexRows.length})`,
          emptyText: 'No indexes found.',
          headers: ['Name', 'Type', 'Unique', 'Columns'],
          rows: indexRows
        },
        {
          id: 'constraints',
          label: `Constraints (${constraintRows.length})`,
          emptyText: 'No constraints found.',
          headers: ['Name', 'Type', 'Columns', 'References'],
          rows: constraintRows
        },
        {
          id: 'create-code',
          label: 'CREATE code',
          emptyText: '',
          headers: [],
          rows: []
        },
        {
          id: 'alter-code',
          label: 'ALTER code',
          emptyText: '',
          headers: [],
          rows: []
        }
      ];

      // Initialize designer draft state for this table
      const splitColType = col => {
        const raw = String(col.columnType || col.dataType || 'varchar');
        const unsigned = /\bunsigned\b/i.test(raw);
        const zerofill = /\bzerofill\b/i.test(raw);
        const stripped = raw.replace(/\bunsigned\b/ig, '').replace(/\bzerofill\b/ig, '').trim();
        const m = stripped.match(/^([^(]+)\((.+)\)$/);
        if (m) return { baseType: m[1].trim(), lengthOrSet: m[2].trim(), unsigned, zerofill };
        let len = '';
        if (col.length > 0) len = String(col.length);
        else if (col.precision > 0 && /decimal|numeric/i.test(stripped)) len = `${col.precision},${col.scale || 0}`;
        return { baseType: stripped, lengthOrSet: len, unsigned, zerofill };
      };
      const inferDefaultMode = col => {
        if (col.isIdentity) return { mode: 'AutoIncrement', expr: '' };
        const d = col.defaultValue;
        if (d === null || d === undefined || d === '') return { mode: 'None', expr: '' };
        if (/^null$/i.test(d)) return { mode: 'Null', expr: '' };
        if (/^current_timestamp(\(\))?$/i.test(d)) return { mode: 'CurrentTimestamp', expr: '' };
        return { mode: 'Expression', expr: d };
      };

      const designerState = {
        newTableName: tableSchema.tableName || '',
        tableComment: tableSchema.comment || '',
        engine: tableSchema.engine || '',
        tableCollation: '',
        autoIncrementValue: '',
        selectedRowIdx: 0,
        columns: (tableSchema.columns || []).map(col => {
          const parsed = splitColType(col);
          const def = inferDefaultMode(col);
          return {
            originalName: col.columnName,
            columnName: col.columnName,
            columnType: parsed.baseType,
            lengthOrSet: parsed.lengthOrSet,
            isUnsigned: parsed.unsigned,
            isNullable: Boolean(col.isNullable),
            zerofill: parsed.zerofill,
            defaultMode: def.mode,
            defaultExpression: def.expr,
            onUpdateCurrentTimestamp: false,
            comment: col.comment || '',
            collation: col.collation || '',
            computedExpression: col.computedDefinition || '',
            virtuality: col.isComputed ? 'VIRTUAL' : '',
            isInvisible: false
          };
        })
      };

      const buildDesignerRequest = () => ({
        connection: state.connection,
        databaseName: state.database?.databaseName || state.database,
        tableName: tableSchema.tableName,
        newTableName: designerState.newTableName.trim() || tableSchema.tableName,
        tableComment: designerState.tableComment,
        engine: designerState.engine || null,
        tableCollation: designerState.tableCollation || null,
        autoIncrementValue: designerState.autoIncrementValue ? Number(designerState.autoIncrementValue) : null,
        columns: designerState.columns.map(c => ({ ...c }))
      });

      if (!tabs.some(tab => tab.id === state.structureSubTab)) {
        state.structureSubTab = 'columns';
      }

      const subtabsRow = document.createElement('div');
      subtabsRow.className = 'structure-subtabs-row builder-wide';

      const subtabsNav = document.createElement('div');
      subtabsNav.className = 'structure-subtabs';
      subtabsNav.setAttribute('role', 'tablist');
      subtabsNav.setAttribute('aria-label', 'Table structure sections');

      const panelHost = document.createElement('section');
      panelHost.className = 'builder-section builder-wide';

      const addIndexBtn = makeButton('+ Add index', 'secondary');
      const rebuildAllBtn = makeButton('Rebuild all', 'secondary');
      const analyzeBtn = makeButton('Analyze / Stats', 'secondary');
      const addConstraintBtn = makeButton('+ Add constraint', 'secondary');
      [addIndexBtn, rebuildAllBtn, analyzeBtn, addConstraintBtn].forEach(btn => {
        btn.disabled = !state.config?.allowWriteOperations;
        if (btn.disabled) btn.title = 'Enable AllowWriteOperations in configuration to alter table schema.';
      });

      const tabActions = document.createElement('div');
      tabActions.className = 'structure-tab-actions';
      tabActions.append(addConstraintBtn, addIndexBtn, rebuildAllBtn, analyzeBtn);

      let indexWorkflowHost = null;
      const runIndexPreviewOrApply = async (payload, apply = false) => {
        const endpoint = apply ? '/api/table-indexes/apply' : '/api/table-indexes/preview';
        const dbName = state.database?.databaseName || state.database;
        const startedAt = performance.now();
        const res = await api(endpoint, {
          connection: state.connection,
          databaseName: dbName,
          tableName: tableSchema.tableName,
          ...payload
        });
        if (apply && res?.sql) {
          recordExecutedQuery({
            connectionId: state.connection,
            databaseName: dbName,
            source: 'Index manager',
            sql: res.sql,
            response: res,
            error: res.success ? '' : (res.error || 'Index operation failed.'),
            durationMs: performance.now() - startedAt
          });
        }
        if (!res.success) {
          throw new Error(res.error || 'Index operation failed.');
        }
        return res;
      };

      const showIndexPreviewBox = (payload, titleText) => {
        if (!indexWorkflowHost) return;
        indexWorkflowHost.replaceChildren();
        const box = document.createElement('div');
        box.className = 'index-panel';
        const title = document.createElement('strong');
        title.textContent = titleText;
        const pre = document.createElement('pre');
        pre.className = 'index-sql-preview';
        pre.textContent = 'Generating SQL preview…';
        const msg = document.createElement('div');
        msg.className = 'subtle';
        const btnRow = document.createElement('div');
        btnRow.className = 'index-action-bar';
        const applyBtn = makeButton('Apply to database', '');
        const cancelBtn = makeButton('Cancel', 'secondary');
        applyBtn.disabled = true;
        cancelBtn.addEventListener('click', () => indexWorkflowHost.replaceChildren());
        applyBtn.addEventListener('click', async () => {
          applyBtn.disabled = true;
          try {
            const applied = await runIndexPreviewOrApply(payload, true);
            setStatus(applied.description ? `${applied.description} applied.` : 'Index change applied.', 'success');
            if (applied.schema) {
              renderTableDetails(applied.schema, supportedTypes);
            } else {
              await showTableDetails(state.database, state.table);
            }
          } catch (err) {
            msg.textContent = err.message;
            msg.style.color = '#b42318';
            applyBtn.disabled = false;
          }
        });
        btnRow.append(applyBtn, cancelBtn);
        box.append(title, pre, msg, btnRow);
        indexWorkflowHost.append(box);

        runIndexPreviewOrApply(payload, false).then(preview => {
          pre.textContent = preview.sql || '';
          msg.textContent = preview.description || '';
          applyBtn.disabled = !state.config?.allowWriteOperations;
        }).catch(err => {
          pre.textContent = '';
          msg.textContent = err.message;
          msg.style.color = '#b42318';
        });
      };

      const showAddIndexPanel = () => {
        if (!indexWorkflowHost) return;
        indexWorkflowHost.replaceChildren();
        const box = document.createElement('div');
        box.className = 'index-panel';

        const grid = document.createElement('div');
        grid.className = 'index-panel-grid';

        const nameField = document.createElement('div');
        nameField.className = 'field';
        const nameLabel = document.createElement('label');
        nameLabel.textContent = 'Index name';
        const nameInput = document.createElement('input');
        nameInput.placeholder = `idx_${tableSchema.tableName}_col`;
        nameField.append(nameLabel, nameInput);

        const typeField = document.createElement('div');
        typeField.className = 'field';
        const typeLabel = document.createElement('label');
        typeLabel.textContent = 'Index type';
        const typeSelect = document.createElement('select');
        const typeOptions = state.provider === 'PostgreSql'
          ? ['', 'btree', 'hash', 'gin', 'gist']
          : state.provider === 'SqlServer'
            ? ['', 'NONCLUSTERED', 'CLUSTERED']
            : ['', 'BTREE', 'HASH'];
        typeOptions.forEach(optVal => {
          const opt = document.createElement('option');
          opt.value = optVal;
          opt.textContent = optVal || 'Provider default';
          typeSelect.append(opt);
        });
        typeField.append(typeLabel, typeSelect);

        const uniqueField = document.createElement('div');
        uniqueField.className = 'field';
        const uniqueLabel = document.createElement('label');
        uniqueLabel.style.display = 'inline-flex';
        uniqueLabel.style.alignItems = 'center';
        uniqueLabel.style.gap = '6px';
        uniqueLabel.style.cursor = 'pointer';
        const uniqueCheck = document.createElement('input');
        uniqueCheck.type = 'checkbox';
        uniqueCheck.style.width = 'auto';
        uniqueLabel.append(uniqueCheck, document.createTextNode('Unique index'));
        uniqueField.append(uniqueLabel);

        grid.append(nameField, typeField, uniqueField);
        if (state.provider === 'PostgreSql' || state.provider === 'SqlServer') {
          const whereField = document.createElement('div');
          whereField.className = 'field';
          const whereLabel = document.createElement('label');
          whereLabel.textContent = 'Filter WHERE (optional)';
          const whereInput = document.createElement('input');
          whereInput.placeholder = 'e.g. active = 1';
          whereField.append(whereLabel, whereInput);
          grid.append(whereField);
          box._whereInput = whereInput;
        }

        const colsLabel = document.createElement('label');
        colsLabel.textContent = 'Columns (in index key order)';
        const colsPicker = document.createElement('div');
        colsPicker.className = 'index-cols-picker';
        const selectedCols = [];
        (tableSchema.columns || []).forEach(col => {
          const lbl = document.createElement('label');
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.value = col.columnName;
          cb.addEventListener('change', () => {
            if (cb.checked) {
              if (!selectedCols.includes(col.columnName)) selectedCols.push(col.columnName);
            } else {
              const idx = selectedCols.indexOf(col.columnName);
              if (idx >= 0) selectedCols.splice(idx, 1);
            }
          });
          lbl.append(cb, document.createTextNode(col.columnName));
          colsPicker.append(lbl);
        });

        const pre = document.createElement('pre');
        pre.className = 'index-sql-preview';
        pre.hidden = true;
        const msg = document.createElement('div');
        msg.className = 'subtle';

        const btnRow = document.createElement('div');
        btnRow.className = 'index-action-bar';
        const previewBtn = makeButton('Preview SQL', 'secondary');
        const createBtn = makeButton('Create index', '');
        const cancelBtn = makeButton('Cancel', 'secondary');

        const buildPayload = () => ({
          operation: 'Add',
          indexName: nameInput.value.trim(),
          columns: [...selectedCols],
          isUnique: uniqueCheck.checked,
          indexType: typeSelect.value || null,
          whereClause: box._whereInput ? box._whereInput.value.trim() || null : null
        });

        previewBtn.addEventListener('click', async () => {
          msg.textContent = '';
          try {
            const preview = await runIndexPreviewOrApply(buildPayload(), false);
            pre.textContent = preview.sql || '';
            pre.hidden = false;
            msg.textContent = preview.description || '';
            msg.style.color = '';
          } catch (err) {
            pre.hidden = true;
            msg.textContent = err.message;
            msg.style.color = '#b42318';
          }
        });

        createBtn.addEventListener('click', async () => {
          createBtn.disabled = true;
          msg.textContent = '';
          try {
            const applied = await runIndexPreviewOrApply(buildPayload(), true);
            setStatus(applied.description ? `${applied.description} created.` : 'Index created.', 'success');
            if (applied.schema) {
              renderTableDetails(applied.schema, supportedTypes);
            } else {
              await showTableDetails(state.database, state.table);
            }
          } catch (err) {
            msg.textContent = err.message;
            msg.style.color = '#b42318';
            createBtn.disabled = false;
          }
        });

        cancelBtn.addEventListener('click', () => indexWorkflowHost.replaceChildren());
        btnRow.append(previewBtn, createBtn, cancelBtn);
        box.append(grid, colsLabel, colsPicker, pre, msg, btnRow);
        indexWorkflowHost.append(box);
        nameInput.focus();
      };

      let constraintWorkflowHost = null;
      const mapConstraintTypeEnum = typeText => {
        const t = String(typeText || '').toUpperCase();
        if (t.includes('PRIMARY')) return 'PrimaryKey';
        if (t.includes('FOREIGN')) return 'ForeignKey';
        if (t.includes('UNIQUE')) return 'Unique';
        if (t.includes('CHECK')) return 'Check';
        if (t.includes('DEFAULT')) return 'Default';
        return 'Check';
      };

      const runConstraintPreviewOrApply = async (payload, apply = false) => {
        const endpoint = apply ? '/api/table-constraints/apply' : '/api/table-constraints/preview';
        const dbName = state.database?.databaseName || state.database;
        const startedAt = performance.now();
        const res = await api(endpoint, {
          connection: state.connection,
          databaseName: dbName,
          tableName: tableSchema.tableName,
          ...payload
        });
        if (apply && res?.sql) {
          recordExecutedQuery({
            connectionId: state.connection,
            databaseName: dbName,
            source: 'Constraint manager',
            sql: res.sql,
            response: res,
            error: res.success ? '' : (res.error || 'Constraint operation failed.'),
            durationMs: performance.now() - startedAt
          });
        }
        if (!res.success) {
          throw new Error(res.error || 'Constraint operation failed.');
        }
        return res;
      };

      const showConstraintPreviewBox = (payload, titleText) => {
        if (!constraintWorkflowHost) return;
        constraintWorkflowHost.replaceChildren();
        const box = document.createElement('div');
        box.className = 'index-panel';
        const title = document.createElement('strong');
        title.textContent = titleText;
        const pre = document.createElement('pre');
        pre.className = 'index-sql-preview';
        pre.textContent = 'Generating SQL preview…';
        const msg = document.createElement('div');
        msg.className = 'subtle';
        const btnRow = document.createElement('div');
        btnRow.className = 'index-action-bar';
        const applyBtn = makeButton('Apply to database', '');
        const cancelBtn = makeButton('Cancel', 'secondary');
        applyBtn.disabled = true;
        cancelBtn.addEventListener('click', () => constraintWorkflowHost.replaceChildren());
        applyBtn.addEventListener('click', async () => {
          applyBtn.disabled = true;
          try {
            const applied = await runConstraintPreviewOrApply(payload, true);
            setStatus(applied.description ? `${applied.description} applied.` : 'Constraint change applied.', 'success');
            if (applied.schema) {
              renderTableDetails(applied.schema, supportedTypes);
            } else {
              await showTableDetails(state.database, state.table);
            }
          } catch (err) {
            msg.textContent = err.message;
            msg.style.color = '#b42318';
            applyBtn.disabled = false;
          }
        });
        btnRow.append(applyBtn, cancelBtn);
        box.append(title, pre, msg, btnRow);
        constraintWorkflowHost.append(box);

        runConstraintPreviewOrApply(payload, false).then(preview => {
          pre.textContent = preview.sql || '';
          msg.textContent = preview.description || '';
          applyBtn.disabled = !state.config?.allowWriteOperations;
        }).catch(err => {
          pre.textContent = '';
          msg.textContent = err.message;
          msg.style.color = '#b42318';
        });
      };

      const showAddConstraintPanel = () => {
        if (!constraintWorkflowHost) return;
        constraintWorkflowHost.replaceChildren();
        const box = document.createElement('div');
        box.className = 'index-panel';

        const grid = document.createElement('div');
        grid.className = 'index-panel-grid';

        const typeField = document.createElement('div');
        typeField.className = 'field';
        const typeLabel = document.createElement('label');
        typeLabel.textContent = 'Constraint type';
        const typeSelect = document.createElement('select');
        [
          ['ForeignKey', 'FOREIGN KEY'],
          ['Unique', 'UNIQUE'],
          ['Check', 'CHECK'],
          ['PrimaryKey', 'PRIMARY KEY'],
          ['Default', 'DEFAULT']
        ].forEach(([val, lbl]) => {
          const opt = document.createElement('option');
          opt.value = val;
          opt.textContent = lbl;
          typeSelect.append(opt);
        });
        typeField.append(typeLabel, typeSelect);

        const nameField = document.createElement('div');
        nameField.className = 'field';
        const nameLabel = document.createElement('label');
        nameLabel.textContent = 'Constraint name';
        const nameInput = document.createElement('input');
        nameInput.placeholder = `fk_${tableSchema.tableName}_...`;
        nameField.append(nameLabel, nameInput);

        grid.append(typeField, nameField);

        const colsWrap = document.createElement('div');
        const colsLabel = document.createElement('label');
        colsLabel.textContent = 'Columns';
        const colsPicker = document.createElement('div');
        colsPicker.className = 'index-cols-picker';
        const selectedCols = [];
        (tableSchema.columns || []).forEach(col => {
          const lbl = document.createElement('label');
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.value = col.columnName;
          cb.addEventListener('change', () => {
            if (cb.checked) {
              if (!selectedCols.includes(col.columnName)) selectedCols.push(col.columnName);
            } else {
              const idx = selectedCols.indexOf(col.columnName);
              if (idx >= 0) selectedCols.splice(idx, 1);
            }
          });
          lbl.append(cb, document.createTextNode(col.columnName));
          colsPicker.append(lbl);
        });
        colsWrap.append(colsLabel, colsPicker);

        const fkGrid = document.createElement('div');
        fkGrid.className = 'index-panel-grid';
        const refTableField = document.createElement('div');
        refTableField.className = 'field';
        const refTableLabel = document.createElement('label');
        refTableLabel.textContent = 'Referenced table';
        const refTableInput = document.createElement('input');
        refTableInput.setAttribute('list', 'constraint-ref-tables-list');
        refTableInput.placeholder = 'e.g. country';
        const refDatalist = document.createElement('datalist');
        refDatalist.id = 'constraint-ref-tables-list';
        (state.database?.tables || []).forEach(t => {
          const opt = document.createElement('option');
          opt.value = t.tableName;
          refDatalist.append(opt);
        });
        refTableField.append(refTableLabel, refTableInput, refDatalist);

        const refColsField = document.createElement('div');
        refColsField.className = 'field';
        const refColsLabel = document.createElement('label');
        refColsLabel.textContent = 'Referenced columns (comma-separated)';
        const refColsInput = document.createElement('input');
        refColsInput.placeholder = 'e.g. country_id';
        refColsField.append(refColsLabel, refColsInput);

        const onDeleteField = document.createElement('div');
        onDeleteField.className = 'field';
        const onDeleteLabel = document.createElement('label');
        onDeleteLabel.textContent = 'ON DELETE';
        const onDeleteSelect = document.createElement('select');
        ['', 'RESTRICT', 'CASCADE', 'SET NULL', 'NO ACTION'].forEach(v => {
          const opt = document.createElement('option');
          opt.value = v;
          opt.textContent = v || 'Default';
          onDeleteSelect.append(opt);
        });
        onDeleteField.append(onDeleteLabel, onDeleteSelect);

        const onUpdateField = document.createElement('div');
        onUpdateField.className = 'field';
        const onUpdateLabel = document.createElement('label');
        onUpdateLabel.textContent = 'ON UPDATE';
        const onUpdateSelect = document.createElement('select');
        ['', 'RESTRICT', 'CASCADE', 'SET NULL', 'NO ACTION'].forEach(v => {
          const opt = document.createElement('option');
          opt.value = v;
          opt.textContent = v || 'Default';
          onUpdateSelect.append(opt);
        });
        onUpdateField.append(onUpdateLabel, onUpdateSelect);

        fkGrid.append(refTableField, refColsField, onDeleteField, onUpdateField);

        const exprField = document.createElement('div');
        exprField.className = 'field';
        const exprLabel = document.createElement('label');
        exprLabel.textContent = 'Expression';
        const exprInput = document.createElement('input');
        exprInput.placeholder = 'e.g. age >= 0';
        exprField.append(exprLabel, exprInput);

        const syncConstraintTypeFields = () => {
          const t = typeSelect.value;
          colsWrap.hidden = t === 'Check';
          fkGrid.hidden = t !== 'ForeignKey';
          exprField.hidden = t !== 'Check' && t !== 'Default';
          if (t === 'Check') {
            exprLabel.textContent = 'CHECK expression';
            exprInput.placeholder = 'e.g. amount > 0';
            nameInput.placeholder = `chk_${tableSchema.tableName}_...`;
          } else if (t === 'Default') {
            exprLabel.textContent = 'DEFAULT expression';
            exprInput.placeholder = 'e.g. 0 or CURRENT_TIMESTAMP';
            nameInput.placeholder = `df_${tableSchema.tableName}_...`;
          } else if (t === 'Unique') {
            nameInput.placeholder = `uq_${tableSchema.tableName}_...`;
          } else if (t === 'PrimaryKey') {
            nameInput.placeholder = `pk_${tableSchema.tableName}`;
          } else {
            nameInput.placeholder = `fk_${tableSchema.tableName}_...`;
          }
        };
        typeSelect.addEventListener('change', syncConstraintTypeFields);
        syncConstraintTypeFields();

        const pre = document.createElement('pre');
        pre.className = 'index-sql-preview';
        pre.hidden = true;
        const msg = document.createElement('div');
        msg.className = 'subtle';

        const btnRow = document.createElement('div');
        btnRow.className = 'index-action-bar';
        const previewBtn = makeButton('Preview SQL', 'secondary');
        const createBtn = makeButton('Create constraint', '');
        const cancelBtn = makeButton('Cancel', 'secondary');

        const buildPayload = () => ({
          operation: 'Add',
          constraintType: typeSelect.value,
          constraintName: nameInput.value.trim() || null,
          columns: [...selectedCols],
          referencedTable: refTableInput.value.trim() || null,
          referencedColumns: refColsInput.value.split(',').map(s => s.trim()).filter(Boolean),
          onDelete: onDeleteSelect.value || null,
          onUpdate: onUpdateSelect.value || null,
          checkExpression: typeSelect.value === 'Check' ? exprInput.value.trim() || null : null,
          defaultExpression: typeSelect.value === 'Default' ? exprInput.value.trim() || null : null
        });

        previewBtn.addEventListener('click', async () => {
          msg.textContent = '';
          try {
            const preview = await runConstraintPreviewOrApply(buildPayload(), false);
            pre.textContent = preview.sql || '';
            pre.hidden = false;
            msg.textContent = preview.description || '';
            msg.style.color = '';
          } catch (err) {
            pre.hidden = true;
            msg.textContent = err.message;
            msg.style.color = '#b42318';
          }
        });

        createBtn.addEventListener('click', async () => {
          createBtn.disabled = true;
          msg.textContent = '';
          try {
            const applied = await runConstraintPreviewOrApply(buildPayload(), true);
            setStatus(applied.description ? `${applied.description} created.` : 'Constraint created.', 'success');
            if (applied.schema) {
              renderTableDetails(applied.schema, supportedTypes);
            } else {
              await showTableDetails(state.database, state.table);
            }
          } catch (err) {
            msg.textContent = err.message;
            msg.style.color = '#b42318';
            createBtn.disabled = false;
          }
        });

        cancelBtn.addEventListener('click', () => constraintWorkflowHost.replaceChildren());
        btnRow.append(previewBtn, createBtn, cancelBtn);
        box.append(grid, colsWrap, fkGrid, exprField, pre, msg, btnRow);
        constraintWorkflowHost.append(box);
        nameInput.focus();
      };

      addConstraintBtn.addEventListener('click', showAddConstraintPanel);
      addIndexBtn.addEventListener('click', showAddIndexPanel);
      rebuildAllBtn.addEventListener('click', () =>
        showIndexPreviewBox({ operation: 'Rebuild' }, `Rebuild all indexes on ${tableSchema.tableName}`));
      analyzeBtn.addEventListener('click', () =>
        showIndexPreviewBox({ operation: 'Analyze' }, `Update index statistics for ${tableSchema.tableName}`));

      const renderActiveStructureTab = () => {
        const activeTab = tabs.find(tab => tab.id === state.structureSubTab) || tabs[0];
        subtabsNav.querySelectorAll('.structure-subtab').forEach(btn => {
          const isActive = btn.dataset.tabId === activeTab.id;
          btn.classList.toggle('active', isActive);
          btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        addConstraintBtn.hidden = activeTab.id !== 'constraints';
        addIndexBtn.hidden = activeTab.id !== 'indexes';
        rebuildAllBtn.hidden = activeTab.id !== 'indexes';
        analyzeBtn.hidden = activeTab.id !== 'indexes';

        panelHost.replaceChildren();
        if (activeTab.id === 'constraints') {
          constraintWorkflowHost = document.createElement('div');
          panelHost.append(constraintWorkflowHost);
          const constraints = tableSchema.constraints || [];
          if (constraints.length) {
            const wrapper = document.createElement('div');
            wrapper.className = 'result-table-wrap';
            const table = document.createElement('table');
            table.className = 'result-table';
            const thead = document.createElement('thead');
            const hr = document.createElement('tr');
            ['Name', 'Type', 'Columns', 'References', 'Actions'].forEach(col => {
              const th = document.createElement('th');
              th.textContent = col;
              hr.append(th);
            });
            thead.append(hr);
            const tbody = document.createElement('tbody');
            constraints.forEach(constraint => {
              const tr = document.createElement('tr');
              const refText = constraint.referencedTable
                ? `${constraint.referencedTable} (${(constraint.referencedColumns || []).join(', ')})`
                : '';
              [constraint.name, constraint.type, (constraint.columns || []).join(', '), refText].forEach(val => {
                const td = document.createElement('td');
                td.textContent = val || '—';
                tr.append(td);
              });
              const actionTd = document.createElement('td');
              const rowBtns = document.createElement('div');
              rowBtns.className = 'index-row-actions';
              const allowWrite = Boolean(state.config?.allowWriteOperations);
              const cType = mapConstraintTypeEnum(constraint.type);

              const makeRowAction = (label, onClick) => {
                const b = makeButton(label, 'secondary');
                b.disabled = !allowWrite;
                if (!allowWrite) b.title = 'Enable AllowWriteOperations in configuration to alter constraints.';
                b.addEventListener('click', onClick);
                return b;
              };

              rowBtns.append(
                makeRowAction('Rename', () => {
                  const newName = prompt(`Rename constraint "${constraint.name}" to:`, constraint.name);
                  if (!newName || newName.trim() === constraint.name) return;
                  showConstraintPreviewBox(
                    { operation: 'Rename', constraintType: cType, constraintName: constraint.name, newConstraintName: newName.trim() },
                    `Rename constraint ${constraint.name} to ${newName.trim()}`);
                }),
                makeRowAction('Disable', () =>
                  showConstraintPreviewBox(
                    { operation: 'Disable', constraintType: cType, constraintName: constraint.name },
                    `Disable constraint ${constraint.name}`)),
                makeRowAction('Enable', () =>
                  showConstraintPreviewBox(
                    { operation: 'Enable', constraintType: cType, constraintName: constraint.name },
                    `Enable constraint ${constraint.name}`)),
                makeRowAction('Drop', () =>
                  showConstraintPreviewBox(
                    { operation: 'Drop', constraintType: cType, constraintName: constraint.name },
                    `Drop constraint ${constraint.name}`))
              );
              actionTd.append(rowBtns);
              tr.append(actionTd);
              tbody.append(tr);
            });
            table.append(thead, tbody);
            wrapper.append(table);
            panelHost.append(wrapper);

            const dbNameForIdx = state.database?.databaseName || state.database;
            if (dbNameForIdx) {
              const idxStarted = performance.now();
              api('/api/table-index-stats', {
                connection: state.connection,
                databaseName: dbNameForIdx,
                tableName: tableSchema.tableName
              }).then(statsRes => {
                if (statsRes?.executedSql) {
                  recordExecutedQuery({
                    connectionId: state.connection,
                    databaseName: dbNameForIdx,
                    source: 'Index statistics',
                    sql: statsRes.executedSql,
                    response: { success: Boolean(statsRes.success), affectedRows: statsRes.indexes?.length ?? 0 },
                    error: statsRes.error || '',
                    durationMs: performance.now() - idxStarted
                  });
                }
                const map = new Map((statsRes?.indexes || []).map(s => [String(s.indexName || '').toLowerCase(), s]));
                for (const [idxKey, cells] of statCellsByIndex.entries()) {
                  const s = map.get(idxKey);
                  if (!s) {
                    cells.scansTd.textContent = '—';
                    cells.sizeTd.textContent = '—';
                    cells.fragTd.textContent = '—';
                    continue;
                  }
                  cells.scansTd.replaceChildren();
                  if (s.cardinalityOrScans === 0 && state.provider !== 'MySql') {
                    const pill = document.createElement('span');
                    pill.className = 'idx-stat-warn';
                    pill.textContent = '0 (unused)';
                    cells.scansTd.append(pill);
                  } else {
                    cells.scansTd.textContent = s.detail || (s.cardinalityOrScans ?? '—');
                  }
                  cells.sizeTd.textContent = formatObjectSize(s.sizeBytes);
                  cells.fragTd.replaceChildren();
                  if (s.fragmentationPercent !== null && s.fragmentationPercent !== undefined) {
                    if (s.fragmentationPercent > 30) {
                      const pill = document.createElement('span');
                      pill.className = 'idx-stat-warn';
                      pill.textContent = `${s.fragmentationPercent}%`;
                      cells.fragTd.append(pill);
                    } else {
                      cells.fragTd.textContent = `${s.fragmentationPercent}%`;
                    }
                  } else {
                    cells.fragTd.textContent = '—';
                  }
                }
              }).catch(() => {
                for (const cells of statCellsByIndex.values()) {
                  cells.scansTd.textContent = '—';
                  cells.sizeTd.textContent = '—';
                  cells.fragTd.textContent = '—';
                }
              });
            }
          } else {
            const empty = document.createElement('p');
            empty.className = 'subtle';
            empty.textContent = activeTab.emptyText;
            panelHost.append(empty);
          }
          return;
        }
        if (activeTab.id === 'indexes') {
          indexWorkflowHost = document.createElement('div');
          panelHost.append(indexWorkflowHost);
          const indexes = tableSchema.indexes || [];
          if (indexes.length) {
            const wrapper = document.createElement('div');
            wrapper.className = 'result-table-wrap';
            const table = document.createElement('table');
            table.className = 'result-table';
            const thead = document.createElement('thead');
            const hr = document.createElement('tr');
            ['Name', 'Type', 'Unique', 'Columns', 'Cardinality / Scans', 'Size', 'Frag %', 'Actions'].forEach(col => {
              const th = document.createElement('th');
              th.textContent = col;
              hr.append(th);
            });
            thead.append(hr);
            const tbody = document.createElement('tbody');
            const statCellsByIndex = new Map();
            indexes.forEach(index => {
              const tr = document.createElement('tr');
              [index.name, index.indexType, index.isUnique ? 'Yes' : 'No', (index.columns || []).join(', ')].forEach(val => {
                const td = document.createElement('td');
                td.textContent = val || '—';
                tr.append(td);
              });
              const scansTd = document.createElement('td');
              scansTd.textContent = '…';
              const sizeTd = document.createElement('td');
              sizeTd.textContent = '…';
              const fragTd = document.createElement('td');
              fragTd.textContent = '…';
              statCellsByIndex.set(String(index.name || '').toLowerCase(), { scansTd, sizeTd, fragTd });
              tr.append(scansTd, sizeTd, fragTd);
              const actionTd = document.createElement('td');
              const rowBtns = document.createElement('div');
              rowBtns.className = 'index-row-actions';
              const allowWrite = Boolean(state.config?.allowWriteOperations);
              const isPrimaryMySql = state.provider === 'MySql' && String(index.name || '').toUpperCase() === 'PRIMARY';

              const makeRowAction = (label, onClick, disabled = false, title = '') => {
                const b = makeButton(label, 'secondary');
                b.disabled = !allowWrite || disabled;
                if (!allowWrite) b.title = 'Enable AllowWriteOperations in configuration to manage indexes.';
                else if (title) b.title = title;
                b.addEventListener('click', onClick);
                return b;
              };

              rowBtns.append(
                makeRowAction('Rebuild', () =>
                  showIndexPreviewBox({ operation: 'Rebuild', indexName: index.name }, `Rebuild index ${index.name}`)),
                makeRowAction('Rebase', () =>
                  showIndexPreviewBox({ operation: 'Reorganize', indexName: index.name }, `Reorganize / rebase ${index.name}`)),
                makeRowAction('Rename', () => {
                  const newName = prompt(`Rename index "${index.name}" to:`, index.name);
                  if (!newName || newName.trim() === index.name) return;
                  showIndexPreviewBox({ operation: 'Rename', indexName: index.name, newIndexName: newName.trim() },
                    `Rename index ${index.name} to ${newName.trim()}`);
                }, isPrimaryMySql, isPrimaryMySql ? 'PRIMARY key index cannot be renamed in MySQL.' : ''),
                makeRowAction('Drop', () =>
                  showIndexPreviewBox({ operation: 'Drop', indexName: index.name }, `Drop index ${index.name}`),
                isPrimaryMySql, isPrimaryMySql ? 'PRIMARY key index is managed via table constraints.' : '')
              );
              actionTd.append(rowBtns);
              tr.append(actionTd);
              tbody.append(tr);
            });
            table.append(thead, tbody);
            wrapper.append(table);
            panelHost.append(wrapper);

            const dbNameForIdx = state.database?.databaseName || state.database;
            if (dbNameForIdx) {
              const idxStarted = performance.now();
              api('/api/table-index-stats', {
                connection: state.connection,
                databaseName: dbNameForIdx,
                tableName: tableSchema.tableName
              }).then(statsRes => {
                if (statsRes?.executedSql) {
                  recordExecutedQuery({
                    connectionId: state.connection,
                    databaseName: dbNameForIdx,
                    source: 'Index statistics',
                    sql: statsRes.executedSql,
                    response: { success: Boolean(statsRes.success), affectedRows: statsRes.indexes?.length ?? 0 },
                    error: statsRes.error || '',
                    durationMs: performance.now() - idxStarted
                  });
                }
                const map = new Map((statsRes?.indexes || []).map(s => [String(s.indexName || '').toLowerCase(), s]));
                for (const [idxKey, cells] of statCellsByIndex.entries()) {
                  const s = map.get(idxKey);
                  if (!s) {
                    cells.scansTd.textContent = '—';
                    cells.sizeTd.textContent = '—';
                    cells.fragTd.textContent = '—';
                    continue;
                  }
                  cells.scansTd.replaceChildren();
                  if (s.cardinalityOrScans === 0 && state.provider !== 'MySql') {
                    const pill = document.createElement('span');
                    pill.className = 'idx-stat-warn';
                    pill.textContent = '0 (unused)';
                    cells.scansTd.append(pill);
                  } else {
                    cells.scansTd.textContent = s.detail || (s.cardinalityOrScans ?? '—');
                  }
                  cells.sizeTd.textContent = formatObjectSize(s.sizeBytes);
                  cells.fragTd.replaceChildren();
                  if (s.fragmentationPercent !== null && s.fragmentationPercent !== undefined) {
                    if (s.fragmentationPercent > 30) {
                      const pill = document.createElement('span');
                      pill.className = 'idx-stat-warn';
                      pill.textContent = `${s.fragmentationPercent}%`;
                      cells.fragTd.append(pill);
                    } else {
                      cells.fragTd.textContent = `${s.fragmentationPercent}%`;
                    }
                  } else {
                    cells.fragTd.textContent = '—';
                  }
                }
              }).catch(() => {
                for (const cells of statCellsByIndex.values()) {
                  cells.scansTd.textContent = '—';
                  cells.sizeTd.textContent = '—';
                  cells.fragTd.textContent = '—';
                }
              });
            }
          } else {
            const empty = document.createElement('p');
            empty.className = 'subtle';
            empty.textContent = activeTab.emptyText;
            panelHost.append(empty);
          }
          return;
        }

        if (activeTab.id === 'columns') {
          const isMySql = state.provider === 'MySql';
          const allowWrite = Boolean(state.config?.allowWriteOperations);

          const metaGrid = document.createElement('div');
          metaGrid.className = 'designer-meta-grid';
          const nameField = document.createElement('div');
          nameField.className = 'field';
          const nameLbl = document.createElement('label');
          nameLbl.textContent = 'Table name';
          const nameInp = document.createElement('input');
          nameInp.value = designerState.newTableName;
          nameInp.addEventListener('input', e => { designerState.newTableName = e.target.value; });
          nameField.append(nameLbl, nameInp);

          const cmtField = document.createElement('div');
          cmtField.className = 'field';
          const cmtLbl = document.createElement('label');
          cmtLbl.textContent = 'Comment';
          const cmtInp = document.createElement('input');
          cmtInp.value = designerState.tableComment;
          cmtInp.placeholder = 'Optional table comment';
          cmtInp.addEventListener('input', e => { designerState.tableComment = e.target.value; });
          cmtField.append(cmtLbl, cmtInp);
          metaGrid.append(nameField, cmtField);

          const tb = document.createElement('div');
          tb.className = 'designer-toolbar';
          const addColBtn = makeButton('+ Add', 'secondary');
          const removeColBtn = makeButton('Remove', 'secondary');
          const upBtn = makeButton('▲ Up', 'secondary');
          const downBtn = makeButton('▼ Down', 'secondary');
          const previewAlterBtn = makeButton('Preview ALTER code', '');

          const gridWrap = document.createElement('div');
          gridWrap.className = 'designer-grid-wrap';

          const renderDesignerGrid = () => {
            gridWrap.replaceChildren();
            const tbl = document.createElement('table');
            tbl.className = 'designer-table';
            const thead = document.createElement('thead');
            const hr = document.createElement('tr');
            const headers = [
              'Name', 'Datatype', 'Length / Set',
              ...(isMySql ? ['Unsigned'] : []),
              'Allow NULL',
              ...(isMySql ? ['Zerofill'] : []),
              'Default', 'Comment', 'Collation', 'Expression',
              ...(isMySql ? ['Virtuality', 'Invisible'] : [])
            ];
            headers.forEach(h => {
              const th = document.createElement('th');
              th.textContent = h;
              hr.append(th);
            });
            thead.append(hr);

            const tbody = document.createElement('tbody');
            const providerBaseTypes = state.provider === 'PostgreSql'
              ? ['smallint', 'integer', 'bigint', 'serial', 'bigserial', 'decimal', 'numeric', 'real', 'double precision', 'boolean', 'char', 'varchar', 'text', 'bytea', 'date', 'timestamp', 'timestamptz', 'time', 'interval', 'uuid', 'json', 'jsonb']
              : state.provider === 'SqlServer'
                ? ['bit', 'tinyint', 'smallint', 'int', 'bigint', 'decimal', 'numeric', 'float', 'real', 'money', 'char', 'varchar', 'text', 'nchar', 'nvarchar', 'ntext', 'binary', 'varbinary', 'date', 'datetime', 'datetime2', 'smalldatetime', 'time', 'uniqueidentifier', 'xml']
                : ['tinyint', 'smallint', 'mediumint', 'int', 'bigint', 'decimal', 'numeric', 'float', 'double', 'bit', 'boolean', 'char', 'varchar', 'tinytext', 'text', 'mediumtext', 'longtext', 'binary', 'varbinary', 'tinyblob', 'blob', 'mediumblob', 'longblob', 'date', 'datetime', 'timestamp', 'time', 'year', 'json', 'enum', 'set', 'geometry', 'point'];
            const allBaseTypes = [...providerBaseTypes];
            supportedTypes.forEach(t => {
              const base = String(t).replace(/\s*\(.*\)$/, '').trim().toLowerCase();
              if (base && !allBaseTypes.some(x => x.toLowerCase() === base)) allBaseTypes.push(base);
            });

            designerState.columns.forEach((col, idx) => {
              const tr = document.createElement('tr');
              if (idx === designerState.selectedRowIdx) tr.className = 'selected-row';
              tr.addEventListener('click', () => {
                designerState.selectedRowIdx = idx;
                tbody.querySelectorAll('tr').forEach((r, rIdx) => r.classList.toggle('selected-row', rIdx === idx));
              });

              const mkInput = (val, onChange, width = '110px', list = null) => {
                const inp = document.createElement('input');
                inp.value = val ?? '';
                inp.style.width = width;
                if (list) inp.setAttribute('list', list);
                inp.addEventListener('input', e => onChange(e.target.value));
                return inp;
              };
              const mkCheck = (checked, onChange) => {
                const cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.checked = Boolean(checked);
                cb.addEventListener('change', e => onChange(e.target.checked));
                return cb;
              };
              const mkSelect = (val, opts, onChange, width = '120px') => {
                const sel = document.createElement('select');
                sel.style.width = width;
                opts.forEach(([v, lbl]) => {
                  const o = document.createElement('option');
                  o.value = v;
                  o.textContent = lbl;
                  sel.append(o);
                });
                sel.value = val ?? opts[0][0];
                sel.addEventListener('change', e => onChange(e.target.value));
                return sel;
              };

              const formatDefaultBadge = colItem => {
                const m = colItem.defaultMode || 'None';
                const suffix = isMySql && colItem.onUpdateCurrentTimestamp ? ' · ON UPDATE' : '';
                if (m === 'AutoIncrement') return { text: (isMySql ? 'AUTO_INCREMENT' : 'IDENTITY') + suffix, cls: 'def-ai' };
                if (m === 'Null') return { text: 'NULL' + suffix, cls: 'def-null' };
                if (m === 'CurrentTimestamp') return { text: 'CURRENT_TIMESTAMP' + suffix, cls: 'def-expr' };
                if (m === 'Text') return { text: `'${colItem.defaultExpression || ''}'` + suffix, cls: 'def-text' };
                if (m === 'Expression') return { text: (colItem.defaultExpression || 'Expression') + suffix, cls: 'def-expr' };
                return { text: (suffix ? 'On update' : 'No default'), cls: suffix ? 'def-expr' : 'def-none' };
              };

              const defBadge = formatDefaultBadge(col);
              const defBtn = document.createElement('button');
              defBtn.type = 'button';
              defBtn.className = `designer-default-btn ${defBadge.cls}`;
              defBtn.textContent = defBadge.text;
              defBtn.title = `Edit default for ${col.columnName}: ${defBadge.text}`;
              defBtn.addEventListener('click', () => {
                openDefaultPickerDialog(col, isMySql, () => {
                  const updated = formatDefaultBadge(col);
                  defBtn.className = `designer-default-btn ${updated.cls}`;
                  defBtn.textContent = updated.text;
                  defBtn.title = `Edit default for ${col.columnName}: ${updated.text}`;
                });
              });

              const curType = (col.columnType || '').trim();
              const typeOpts = [...allBaseTypes];
              if (curType && !typeOpts.some(x => x.toLowerCase() === curType.toLowerCase())) {
                typeOpts.unshift(curType);
              }
              const matchedType = typeOpts.find(x => x.toLowerCase() === curType.toLowerCase()) || curType;
              const applyNewDataType = nextType => {
                col.columnType = nextType;
                const token = String(nextType || '').trim().split(/[\s(]/)[0].toLowerCase();
                if (!/^(tinyint|smallint|mediumint|int|integer|bigint|decimal|numeric|float|double|real|bit|serial|bigserial)$/.test(token)) {
                  col.isUnsigned = false;
                  col.zerofill = false;
                }
                if (!/^(tinyint|smallint|mediumint|int|integer|bigint|float|double|serial|bigserial)$/.test(token) && col.defaultMode === 'AutoIncrement') {
                  col.defaultMode = 'None';
                }
                renderDesignerGrid();
              };
              const typeCtrl = mkSelect(
                matchedType,
                [...typeOpts.map(t => [t, t]), ['__custom__', 'Custom…']],
                v => {
                  if (v === '__custom__') {
                    const custom = prompt('Enter custom data type:', col.columnType || '');
                    if (custom !== null && custom.trim()) {
                      applyNewDataType(custom.trim());
                    } else {
                      typeCtrl.value = matchedType;
                    }
                  } else {
                    applyNewDataType(v);
                  }
                },
                '118px'
              );

              const cells = [
                mkInput(col.columnName, v => { col.columnName = v; }, '130px'),
                typeCtrl,
                mkInput(col.lengthOrSet, v => { col.lengthOrSet = v; }, '85px'),
                ...(isMySql ? [mkCheck(col.isUnsigned, v => { col.isUnsigned = v; })] : []),
                mkCheck(col.isNullable, v => { col.isNullable = v; }),
                ...(isMySql ? [mkCheck(col.zerofill, v => { col.zerofill = v; })] : []),
                defBtn,
                mkInput(col.comment, v => { col.comment = v; }, '130px'),
                mkInput(col.collation, v => { col.collation = v; }, '125px'),
                mkInput(col.computedExpression, v => { col.computedExpression = v; }, '135px'),
                ...(isMySql ? [
                  mkSelect(col.virtuality || 'VIRTUAL', [['VIRTUAL', 'VIRTUAL'], ['STORED', 'STORED']], v => { col.virtuality = v; }, '90px'),
                  mkCheck(col.isInvisible, v => { col.isInvisible = v; })
                ] : [])
              ];

              cells.forEach(ctrl => {
                const td = document.createElement('td');
                td.append(ctrl);
                tr.append(td);
              });
              tbody.append(tr);
            });

            tbl.append(thead, tbody);
            gridWrap.append(tbl);
          };

          addColBtn.addEventListener('click', () => {
            designerState.columns.push({
              originalName: null,
              columnName: `col_${designerState.columns.length + 1}`,
              columnType: 'varchar',
              lengthOrSet: '100',
              isUnsigned: false,
              isNullable: true,
              zerofill: false,
              defaultMode: 'None',
              defaultExpression: '',
              onUpdateCurrentTimestamp: false,
              comment: '',
              collation: '',
              computedExpression: '',
              virtuality: 'VIRTUAL',
              isInvisible: false
            });
            designerState.selectedRowIdx = designerState.columns.length - 1;
            renderDesignerGrid();
          });
          removeColBtn.addEventListener('click', () => {
            if (designerState.columns.length <= 1) return;
            designerState.columns.splice(designerState.selectedRowIdx, 1);
            designerState.selectedRowIdx = Math.max(0, Math.min(designerState.selectedRowIdx, designerState.columns.length - 1));
            renderDesignerGrid();
          });
          upBtn.addEventListener('click', () => {
            const idx = designerState.selectedRowIdx;
            if (idx <= 0) return;
            const [item] = designerState.columns.splice(idx, 1);
            designerState.columns.splice(idx - 1, 0, item);
            designerState.selectedRowIdx = idx - 1;
            renderDesignerGrid();
          });
          downBtn.addEventListener('click', () => {
            const idx = designerState.selectedRowIdx;
            if (idx < 0 || idx >= designerState.columns.length - 1) return;
            const [item] = designerState.columns.splice(idx, 1);
            designerState.columns.splice(idx + 1, 0, item);
            designerState.selectedRowIdx = idx + 1;
            renderDesignerGrid();
          });
          previewAlterBtn.addEventListener('click', () => {
            state.structureSubTab = 'alter-code';
            renderActiveStructureTab();
          });
          if (!allowWrite) {
            previewAlterBtn.title = 'Preview ALTER SQL (execution requires AllowWriteOperations = true).';
          }

          tb.append(addColBtn, removeColBtn, upBtn, downBtn, previewAlterBtn);
          renderDesignerGrid();
          panelHost.append(metaGrid, tb, gridWrap);
          return;
        }

        if (activeTab.id === 'options') {
          const box = document.createElement('div');
          box.className = 'index-panel';
          const grid = document.createElement('div');
          grid.className = 'index-panel-grid';

          const mkOptField = (label, value, placeholder, onInput) => {
            const f = document.createElement('div');
            f.className = 'field';
            const l = document.createElement('label');
            l.textContent = label;
            const i = document.createElement('input');
            i.value = value ?? '';
            i.placeholder = placeholder;
            i.addEventListener('input', e => onInput(e.target.value));
            f.append(l, i);
            return f;
          };

          grid.append(
            mkOptField('Engine (MySQL)', designerState.engine, 'InnoDB, MyISAM...', v => { designerState.engine = v; }),
            mkOptField('Table collation (MySQL)', designerState.tableCollation, 'utf8mb4_0900_ai_ci', v => { designerState.tableCollation = v; }),
            mkOptField('Auto-increment value', designerState.autoIncrementValue, 'Next ID', v => { designerState.autoIncrementValue = v; })
          );

          const btn = makeButton('Preview ALTER code', '');
          btn.addEventListener('click', () => {
            state.structureSubTab = 'alter-code';
            renderActiveStructureTab();
          });
          box.append(grid, btn);
          panelHost.append(box);
          return;
        }

        if (activeTab.id === 'create-code') {
          const pre = document.createElement('pre');
          pre.className = 'index-sql-preview';
          pre.textContent = 'Loading CREATE TABLE script…';
          const copyBtn = makeButton('Copy SQL', 'secondary');
          copyBtn.style.marginBottom = '8px';
          copyBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(pre.textContent || '');
            setStatus('Copied CREATE TABLE script to clipboard.', 'success');
          });
          panelHost.append(copyBtn, pre);
          const dbName = state.database?.databaseName || state.database;
          api('/api/table-ddl', { connection: state.connection, databaseName: dbName, tableName: tableSchema.tableName })
            .then(res => { pre.textContent = res.success ? (res.sql || '') : (res.error || 'Could not generate CREATE script.'); })
            .catch(err => { pre.textContent = err.message; });
          return;
        }

        if (activeTab.id === 'alter-code') {
          const box = document.createElement('div');
          box.className = 'index-panel';
          const pre = document.createElement('pre');
          pre.className = 'index-sql-preview';
          pre.textContent = 'Generating ALTER TABLE preview…';
          const msg = document.createElement('div');
          msg.className = 'subtle';
          const btnRow = document.createElement('div');
          btnRow.className = 'index-action-bar';
          const applyBtn = makeButton('Apply to database', '');
          const discardBtn = makeButton('Discard changes', 'secondary');
          applyBtn.disabled = true;

          const reqPayload = buildDesignerRequest();
          api('/api/table-designer/preview', reqPayload).then(res => {
            if (!res.success) {
              pre.textContent = '';
              msg.textContent = res.error || 'Could not preview ALTER changes.';
              msg.style.color = '#b42318';
              return;
            }
            if (!res.sql) {
              pre.textContent = '-- No pending table or column changes.';
              msg.textContent = 'Edit table name, comment, options, or columns in Basic / Options first.';
              return;
            }
            pre.textContent = res.sql;
            msg.textContent = (res.changes || []).join(' · ');
            applyBtn.disabled = !state.config?.allowWriteOperations;
          }).catch(err => {
            pre.textContent = '';
            msg.textContent = err.message;
            msg.style.color = '#b42318';
          });

          discardBtn.addEventListener('click', () => {
            state.structureSubTab = 'columns';
            renderTableDetails(tableSchema, supportedTypes);
          });

          applyBtn.addEventListener('click', async () => {
            applyBtn.disabled = true;
            const startedAt = performance.now();
            try {
              const applied = await api('/api/table-designer/apply', reqPayload);
              if (applied?.sql) {
                recordExecutedQuery({
                  connectionId: state.connection,
                  databaseName: reqPayload.databaseName,
                  source: 'Table designer',
                  sql: applied.sql,
                  response: { success: Boolean(applied.success), affectedRows: applied.appliedStatements || 0 },
                  error: applied.error || '',
                  durationMs: performance.now() - startedAt
                });
              }
              if (!applied.success) throw new Error(applied.error || 'Failed to apply table changes.');
              setStatus('Table changes applied.', 'success');
              state.structureSubTab = 'columns';
              if (applied.schema) {
                if (state.table) state.table.tableName = applied.schema.tableName;
                renderTableDetails(applied.schema, supportedTypes);
              }
              await refreshSchema();
            } catch (err) {
              msg.textContent = err.message;
              msg.style.color = '#b42318';
              applyBtn.disabled = false;
            }
          });

          btnRow.append(applyBtn, discardBtn);
          box.append(pre, msg, btnRow);
          panelHost.append(box);
          return;
        }

        if (activeTab.rows.length) {
          panelHost.append(renderMetadataTable(activeTab.headers, activeTab.rows));
        } else {
          const empty = document.createElement('p');
          empty.className = 'subtle';
          empty.textContent = activeTab.emptyText;
          panelHost.append(empty);
        }
      };

      tabs.forEach(tab => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'structure-subtab';
        btn.dataset.tabId = tab.id;
        btn.setAttribute('role', 'tab');
        btn.textContent = tab.label;
        btn.addEventListener('click', () => {
          state.structureSubTab = tab.id;
          renderActiveStructureTab();
        });
        subtabsNav.append(btn);
      });

      subtabsRow.append(subtabsNav, tabActions);
      content.append(subtabsRow, panelHost);
      renderActiveStructureTab();
    }

    function columnTypeSpec(column) {
      let type = column.columnType || column.dataType || '';
      if (type.includes('(')) return type;
      const normalized = type.toLowerCase();
      if (['char', 'nchar', 'varchar', 'nvarchar', 'character', 'character varying', 'binary', 'varbinary'].includes(normalized)) {
        if (column.length > 0) return `${type}(${column.length})`;
        if (column.length === -1 && ['varchar', 'nvarchar', 'varbinary'].includes(normalized)) return `${type}(max)`;
      }
      if (['decimal', 'numeric'].includes(normalized) && column.precision > 0) return `${type}(${column.precision},${column.scale})`;
      return type;
    }

    function makeStructureColumnRow(tableSchema, supportedTypes, definition = null) {
      const row = document.createElement('tr');
      const existing = definition?.originalName ? tableSchema.columns.find(column => column.columnName === definition.originalName) : null;
      row.dataset.originalName = definition?.originalName || '';
      const nameCell = document.createElement('td');
      const name = document.createElement('input');
      name.value = definition?.columnName ?? existing?.columnName ?? '';
      name.placeholder = 'Column name';
      name.setAttribute('aria-label', 'Column name');
      nameCell.append(name);
      const typeCell = document.createElement('td');
      const typeSelect = makeSelect([]);
      const currentType = definition?.columnType || (existing ? columnTypeSpec(existing) : supportedTypes[0] || '');
      const typeValues = [...supportedTypes];
      if (currentType && !typeValues.some(type => type.toLowerCase() === currentType.toLowerCase())) typeValues.unshift(currentType);
      typeSelect.replaceChildren(...typeValues.map(type => {
        const option = document.createElement('option'); option.value = type; option.textContent = type; return option;
      }));
      typeSelect.value = currentType;
      typeCell.append(typeSelect);
      const nullableCell = document.createElement('td');
      const nullable = document.createElement('input');
      nullable.type = 'checkbox';
      nullable.style.width = 'auto';
      nullable.checked = definition?.isNullable ?? existing?.isNullable ?? true;
      nullable.setAttribute('aria-label', 'Nullable');
      nullableCell.append(nullable);
      const actionCell = document.createElement('td');
      const remove = makeButton('Remove', 'secondary');
      remove.title = 'Remove this column from the proposed table structure';
      remove.addEventListener('click', () => row.remove());
      actionCell.append(remove);
      row.append(nameCell, typeCell, nullableCell, actionCell);
      return row;
    }

    function readTableStructureRequest(root) {
      const request = {
        connection: state.connection,
        databaseName: state.database.databaseName,
        tableName: state.table.tableName,
        columns: []
      };
      for (const row of root.querySelectorAll('#table-structure-rows tr')) {
        const [name, type, nullable] = row.querySelectorAll('input:not([type="checkbox"]), select, input[type="checkbox"]');
        request.columns.push({
          originalName: row.dataset.originalName || null,
          columnName: name.value.trim(),
          columnType: type.value,
          isNullable: nullable.checked
        });
      }
      return request;
    }

    function renderTableStructureEditor(tableSchema, supportedTypes) {
      const content = document.getElementById('table-details-content');
      content.replaceChildren();
      const heading = document.createElement('h2');
      heading.textContent = `Edit columns · ${tableSchema.tableName}`;
      const help = document.createElement('p');
      help.className = 'sql-help builder-wide';
      help.textContent = 'Add, rename, change the type or nullability, or remove columns, including columns used by keys and constraints. Changes stay in this editor until you save. Save shows the SQL preview; select Save to database to apply it, or Discard to reload the original structure. The database validates each change and returns any rule violations. Defaults and direct constraint editing are not part of this editor. Providers may apply DDL statements one at a time.';
      const toolbar = document.createElement('div');
      toolbar.className = 'builder-actions builder-wide';
      const add = makeButton('Add column', 'secondary');
      toolbar.append(add);
      const wrapper = document.createElement('div');
      wrapper.className = 'data-grid-wrap builder-wide';
      const table = document.createElement('table');
      table.className = 'data-grid';
      const head = document.createElement('thead');
      const header = document.createElement('tr');
      for (const label of ['Column name', 'Type', 'Nullable', 'Action']) {
        const th = document.createElement('th'); th.textContent = label; header.append(th);
      }
      head.append(header);
      const body = document.createElement('tbody');
      body.id = 'table-structure-rows';
      for (const column of tableSchema.columns || []) {
        body.append(makeStructureColumnRow(tableSchema, supportedTypes, {
          originalName: column.columnName,
          columnName: column.columnName,
          columnType: columnTypeSpec(column),
          isNullable: column.isNullable
        }));
      }
      table.append(head, body);
      wrapper.append(table);
      const previewPanel = document.createElement('section');
      previewPanel.className = 'builder-section builder-wide';
      previewPanel.id = 'table-structure-preview';
      previewPanel.hidden = true;
      const previewHeading = document.createElement('h3');
      previewHeading.textContent = 'SQL preview';
      const changeList = document.createElement('ul');
      changeList.id = 'table-structure-changes';
      const sql = document.createElement('pre');
      sql.className = 'result';
      sql.id = 'table-structure-sql';
      previewPanel.append(previewHeading, changeList, sql);
      const footer = document.createElement('div');
      footer.className = 'structure-footer builder-wide';
      const discard = makeButton('Cancel', 'secondary');
      const save = makeButton('Save', '');
      save.disabled = true;



      footer.append(discard, save);
      content.append(heading, help, toolbar, wrapper, previewPanel, footer);
      let hasDraftChanges = false;
      let pendingStructureRequest = null;
      let pendingConnectionId = null;
      let pendingSessionId = null;
      const invalidatePreview = () => {
        previewPanel.hidden = true;
        pendingStructureRequest = null;
        save.textContent = 'Save';
      };
      const markDraftChanged = () => {
        hasDraftChanges = true;
        save.disabled = false;
        discard.disabled = false;
        discard.textContent = 'Discard';


        invalidatePreview();
      };
      body.addEventListener('input', markDraftChanged);
      body.addEventListener('change', markDraftChanged);
      body.addEventListener('click', event => {
        if (event.target.closest('button')) markDraftChanged();
      });
      add.addEventListener('click', () => {
        body.append(makeStructureColumnRow(tableSchema, supportedTypes));
        markDraftChanged();
      });
      discard.addEventListener('click', () => showTableDetails(state.database, state.table));
      save.addEventListener('click', async () => {
        if (pendingStructureRequest) {
          await applyTableStructureChanges(pendingStructureRequest, pendingConnectionId, pendingSessionId, save);
          return;
        }
        const request = readTableStructureRequest(workspace);
        const connectionId = state.connection;
        const sessionId = state.activeWorkSessionId;

        try {
          save.disabled = true;
          const result = await api('/api/table-structure/preview', request);
          if (state.connection !== connectionId || state.activeWorkSessionId !== sessionId) return;
          if (!result.success) throw new Error(result.error || 'Could not build a structure change preview.');
          previewPanel.hidden = false;
          changeList.replaceChildren(...(result.changes || []).map(change => {
            const item = document.createElement('li'); item.textContent = change; return item;
          }));
          sql.textContent = result.sql || 'No structural changes detected.';
          hasDraftChanges = Boolean(result.sql);
          pendingStructureRequest = result.sql ? request : null;
          pendingConnectionId = connectionId;
          pendingSessionId = sessionId;

          save.textContent = result.sql ? 'Save to database' : 'Save';
          save.disabled = !result.sql;
          setStatus(result.sql ? 'Review the generated SQL, then save it to the database.' : 'The table structure has no changes.', 'success');
        } catch (error) {
          save.disabled = !hasDraftChanges;
          setStatus(error.message, 'error');
        } finally {
          if (hasDraftChanges && previewPanel.hidden) save.disabled = false;
        }
      });
    }

    async function applyTableStructureChanges(request, connectionId, sessionId, saveButton) {





      saveButton.disabled = true;
      const historyStarted = performance.now();
      const historyDatabaseName = request.databaseName || state.database?.databaseName || '';
      try {
        const result = await api('/api/table-structure/apply', request);
        if (result.sql) {
          recordExecutedQuery({
            connectionId, databaseName: historyDatabaseName, source: 'Structure Editor',
            sql: result.sql, response: { success: result.success, affectedRows: result.appliedStatements ?? null, error: result.error || '' },
            durationMs: performance.now() - historyStarted
          });
        }
        if (state.connection !== connectionId || state.activeWorkSessionId !== sessionId) return;
        if (!result.success) throw new Error(result.error || 'Could not apply the table structure changes.');
        if (!result.applied) return;
        const database = state.schema?.databases?.find(item => item.databaseName === state.database.databaseName);
        if (database && result.schema) {
          const index = database.tables.findIndex(item => item.tableName === state.table.tableName);
          if (index >= 0) database.tables[index] = result.schema;
          state.database = database;
          state.table = result.schema;
          const connection = state.connections.find(item => item.connectionId === connectionId);
          if (connection) connection.schema = state.schema;
          tableDataState = createTableDataState();
          const activeSession = state.workSessions.find(item => item.id === sessionId);
          for (const session of state.workSessions.filter(item => item.connectionId === connectionId && item.databaseName === database.databaseName)) {
            session.schema = state.schema;
            if (session.tableName === result.schema.tableName) {
              session.tableDataState = session === activeSession ? tableDataState : createTableDataState();
            }
          }
          updateWorkspaceSqlEditor(workspace);
          saveActiveConnectionState();
          renderTree();
          await showTableDetails(database, result.schema);
          setStatus(`Structure updated for ${result.schema.tableName}.`, 'success');
        }
      } catch (error) {
        setStatus(error.message, 'error');
      } finally {
        if (saveButton.isConnected) saveButton.disabled = false;
      }
    }

    function tablePrimaryKeyColumns() {
      return (state.table?.columns || []).filter(column => column.isPrimaryKey);
    }

    function tableDataEntryKey(row) {
      return JSON.stringify(tablePrimaryKeyColumns().map(column => row[column.columnName]));
    }

    function tableEntryValue(entry, column) {
      return Object.prototype.hasOwnProperty.call(entry.pending, column.columnName)
        ? entry.pending[column.columnName]
        : entry.original[column.columnName];
    }

    function tableEntryDirty(entry) {
      return entry.isNew || Object.keys(entry.pending).length > 0;
    }

    function tableValuesEqual(left, right) {
      if (Object.is(left, right)) return true;
      return left != null && right != null && String(left) === String(right);
    }

    function isTableCellEditable(column, isNew = false) {
      return tablePrimaryKeyColumns().length > 0 && state.config?.allowWriteOperations &&
        (isNew || !column.isPrimaryKey) && !column.isIdentity && !column.isComputed && !isBinaryTableColumn(column);
    }

    function isBinaryTableColumn(column) {
      const type = (column.dataType || column.columnType || '').toLowerCase();
      return /\b(binary|varbinary|image|blob|bytea)\b/.test(type) ||
        (state.provider === 'SqlServer' && type === 'timestamp');
    }

    function parseTableCellValue(raw, column) {
      const type = (column.dataType || column.columnType || '').toLowerCase();
      if (raw === '' && column.isNullable && /^(tinyint|smallint|mediumint|int|integer|bigint|serial|smallserial|bigserial|decimal|numeric|number|real|float|double|money|smallmoney|bit|bool|boolean|date|time|timestamp|datetime|uuid|uniqueidentifier)/.test(type)) return null;
      if (raw === '' && column.isNullable) return '';
      if (/^(tinyint|smallint|mediumint|int|integer|bigint|serial|smallserial|bigserial)$/.test(type)) {
        if (!/^[+-]?\d+$/.test(raw)) throw new Error(`${column.columnName} must be a whole number.`);
        if (type === 'bigint' || type === 'bigserial') return raw;
        const number = Number(raw);
        if (!Number.isSafeInteger(number)) return raw;
        return number;
      }
      if (/^(decimal|numeric|number|real|float|double|money|smallmoney)$/.test(type)) {
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)) throw new Error(`${column.columnName} must be a valid number.`);
        return raw;
      }
      if (/^(bit|bool|boolean)$/.test(type)) return raw === true || raw === 'true';
      return raw;
    }

    function updateTableDataToolbar() {
      const canEdit = tablePrimaryKeyColumns().length > 0 && Boolean(state.config?.allowWriteOperations);
      const dirty = tableDataState.entries.some(tableEntryDirty);
      const warning = workspace.querySelector('#table-data-warning');
      warning.hidden = canEdit;
      warning.textContent = tablePrimaryKeyColumns().length === 0
        ? 'This table has no primary key. Rows are read-only so edits cannot accidentally target the wrong record.'
        : 'Write operations are disabled by server configuration. The table is read-only.';
      workspace.querySelector('#table-data-new-row').disabled = !canEdit;
      workspace.querySelector('#table-data-delete').disabled = !canEdit || !tableDataState.entries.some(entry => entry.selectedForDelete);
      workspace.querySelector('#table-data-save').disabled = !canEdit || !dirty;
      workspace.querySelector('#table-data-discard').disabled = !dirty;
      workspace.querySelector('#table-data-count').textContent = `${tableDataState.entries.length} row(s) · page ${tableDataState.page + 1}`;
      workspace.querySelector('#table-data-previous').disabled = tableDataState.page === 0;
      workspace.querySelector('#table-data-next').disabled = !tableDataState.hasMore;
      workspace.querySelector('#table-data-page').textContent = `Page ${tableDataState.page + 1}`;
    }

    function commitTableCellEdit(entry, column, raw, isNull = false) {
      try {
        const value = isNull ? null : parseTableCellValue(raw, column);
        if (entry.isNew) {
          entry.pending[column.columnName] = value;
        } else if (tableValuesEqual(value, entry.original[column.columnName])) {
          delete entry.pending[column.columnName];
        } else {
          entry.pending[column.columnName] = value;
        }
        renderTableDataGrid();
      } catch (error) {
        setStatus(error.message, 'error');
        renderTableDataGrid();
      }
    }

    let activeFkPopover = null;
    let activeFkPicker = null;

    function closeFkPopover() {
      if (activeFkPopover) {
        activeFkPopover.cleanup();
        activeFkPopover = null;
      }
    }

    function closeFkPicker() {
      if (activeFkPicker) {
        activeFkPicker.cleanup();
        activeFkPicker = null;
      }
    }

    function positionFloatingOverlay(panel, anchorEl) {
      const rect = anchorEl.getBoundingClientRect();
      const pad = 8;
      document.body.append(panel);
      const panelRect = panel.getBoundingClientRect();
      let left = rect.left;
      if (left + panelRect.width > window.innerWidth - pad) {
        left = Math.max(pad, window.innerWidth - panelRect.width - pad);
      }
      let top = rect.bottom + 6;
      if (top + panelRect.height > window.innerHeight - pad) {
        top = Math.max(pad, rect.top - panelRect.height - 6);
      }
      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
    }

    function renderTableDataFkBar() {
      const bar = workspace.querySelector('#table-data-fk-bar');
      if (!bar) return;
      bar.replaceChildren();
      const filters = tableDataState.filters || [];
      if (!tableNavHistory.length && !filters.length) {
        bar.hidden = true;
        return;
      }
      bar.hidden = false;
      if (tableNavHistory.length) {
        const prev = tableNavHistory[tableNavHistory.length - 1];
        const backBtn = makeButton(`← Back to ${prev.tableName}`, 'secondary');
        backBtn.addEventListener('click', () => navigateTableHistoryBack());
        bar.append(backBtn);
      }
      for (let i = 0; i < filters.length; i++) {
        const f = filters[i];
        const chip = document.createElement('span');
        chip.className = 'fk-filter-chip';
        chip.textContent = `Filtered: ${f.column} = ${f.value}`;
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.title = 'Clear filter';
        clearBtn.setAttribute('aria-label', 'Clear filter');
        clearBtn.textContent = '×';
        clearBtn.addEventListener('click', () => {
          tableDataState.filters = (tableDataState.filters || []).filter((_, idx) => idx !== i);
          tableDataState.page = 0;
          loadTableData();
        });
        chip.append(clearBtn);
        bar.append(chip);
      }
    }

    async function jumpToForeignKeyTable(column, value) {
      if (!state.connection || !state.database || !state.table) return;
      closeFkPopover();
      closeFkPicker();
      tableNavHistory.push({
        connectionId: state.connection,
        databaseName: state.database.databaseName,
        tableName: state.table.tableName,
        page: tableDataState.page,
        filters: [...(tableDataState.filters || [])]
      });
      const targetTable = column.foreignKeyTable;
      const targetCol = column.foreignKeyColumn;
      const targetDb = state.database.databaseName;
      const connId = state.connection;
      await selectTableInConnection(connId, targetDb, targetTable, false);
      if (state.table?.tableName !== targetTable) return;
      tableDataState = createTableDataState();
      tableDataState.tableName = targetTable;
      tableDataState.page = 0;
      tableDataState.filters = [{ column: targetCol, operator: 'Eq', value: String(value) }];
      const session = state.workSessions.find(item => item.id === state.activeWorkSessionId);
      if (session) session.tableDataState = tableDataState;
      openTableData();
    }

    async function navigateTableHistoryBack() {
      if (!tableNavHistory.length) return;
      closeFkPopover();
      closeFkPicker();
      const prev = tableNavHistory.pop();
      await selectTableInConnection(prev.connectionId, prev.databaseName, prev.tableName, false);
      if (state.table?.tableName !== prev.tableName) return;
      tableDataState = createTableDataState();
      tableDataState.tableName = prev.tableName;
      tableDataState.page = prev.page || 0;
      tableDataState.filters = prev.filters || [];
      const session = state.workSessions.find(item => item.id === state.activeWorkSessionId);
      if (session) session.tableDataState = tableDataState;
      openTableData();
    }

    async function showFkQuickPeek(column, value, anchorEl) {
      closeFkPopover();
      const popover = document.createElement('div');
      popover.className = 'fk-popover';
      const head = document.createElement('div');
      head.className = 'fk-popover-head';
      const title = document.createElement('span');
      title.textContent = `${column.foreignKeyTable} (${column.foreignKeyColumn} = ${value})`;
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'secondary';
      closeBtn.textContent = '×';
      closeBtn.style.padding = '1px 7px';
      closeBtn.addEventListener('click', closeFkPopover);
      head.append(title, closeBtn);

      const body = document.createElement('div');
      body.className = 'fk-popover-body';
      body.textContent = 'Loading referenced row…';

      const foot = document.createElement('div');
      foot.className = 'fk-popover-foot';
      const jumpBtn = makeButton(`Open in ${column.foreignKeyTable}`, 'primary');
      jumpBtn.addEventListener('click', () => jumpToForeignKeyTable(column, value));
      foot.append(jumpBtn);

      popover.append(head, body, foot);
      positionFloatingOverlay(popover, anchorEl);

      const onOutside = event => {
        if (!popover.contains(event.target) && !anchorEl.contains(event.target)) {
          closeFkPopover();
        }
      };
      const onKey = event => {
        if (event.key === 'Escape') closeFkPopover();
      };
      setTimeout(() => {
        document.addEventListener('mousedown', onOutside);
        document.addEventListener('keydown', onKey);
      }, 0);

      activeFkPopover = {
        cleanup: () => {
          document.removeEventListener('mousedown', onOutside);
          document.removeEventListener('keydown', onKey);
          popover.remove();
        }
      };

      try {
        const res = await api('/api/fk-lookup', {
          connection: state.connection,
          databaseName: state.database.databaseName,
          tableName: column.foreignKeyTable,
          keyColumn: column.foreignKeyColumn,
          keyValue: String(value)
        });
        if (!popover.isConnected) return;
        if (!res.success) throw new Error(res.errorMessage || 'Lookup failed.');
        if (!res.peekRow) {
          body.textContent = 'No matching referenced row found.';
          return;
        }
        const tbl = document.createElement('table');
        tbl.className = 'fk-popover-table';
        for (const [k, v] of Object.entries(res.peekRow.row || {})) {
          const tr = document.createElement('tr');
          const th = document.createElement('th');
          th.textContent = k;
          const td = document.createElement('td');
          td.textContent = v == null ? 'NULL' : formatResultCell(v);
          if (v == null) td.className = 'subtle';
          tr.append(th, td);
          tbl.append(tr);
        }
        body.replaceChildren(tbl);
      } catch (error) {
        if (popover.isConnected) body.textContent = error.message;
      }
    }

    function openFkPicker(column, anchorEl, onSelect, onClose) {
      closeFkPicker();
      const picker = document.createElement('div');
      picker.className = 'fk-picker-popover';
      const searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.placeholder = `Search ${column.foreignKeyTable}…`;
      searchInput.setAttribute('aria-label', `Search ${column.foreignKeyTable}`);

      const list = document.createElement('div');
      list.className = 'fk-picker-list';
      list.textContent = 'Loading…';

      picker.append(searchInput, list);
      positionFloatingOverlay(picker, anchorEl);

      let closed = false;
      const dismiss = (notifyClose = true) => {
        if (closed) return;
        closed = true;
        document.removeEventListener('mousedown', onOutside);
        document.removeEventListener('keydown', onKey);
        picker.remove();
        activeFkPicker = null;
        if (notifyClose && typeof onClose === 'function') onClose();
      };
      const onOutside = event => {
        if (!picker.contains(event.target) && !anchorEl.contains(event.target)) {
          dismiss(true);
        }
      };
      const onKey = event => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          dismiss(true);
        }
      };
      setTimeout(() => {
        document.addEventListener('mousedown', onOutside);
        document.addEventListener('keydown', onKey);
      }, 0);

      activeFkPicker = { cleanup: () => dismiss(false) };

      let reqToken = 0;
      const runSearch = async term => {
        const myToken = ++reqToken;
        list.textContent = 'Searching…';
        try {
          const res = await api('/api/fk-lookup', {
            connection: state.connection,
            databaseName: state.database.databaseName,
            tableName: column.foreignKeyTable,
            keyColumn: column.foreignKeyColumn,
            search: term || '',
            limit: 25
          });
          if (closed || myToken !== reqToken) return;
          if (!res.success) throw new Error(res.errorMessage || 'Lookup failed.');
          list.replaceChildren();
          if (!res.items || !res.items.length) {
            const empty = document.createElement('div');
            empty.className = 'subtle';
            empty.style.padding = '6px';
            empty.textContent = 'No matching rows.';
            list.append(empty);
            return;
          }
          for (const item of res.items) {
            const opt = document.createElement('button');
            opt.type = 'button';
            opt.className = 'fk-picker-option';
            const keySpan = document.createElement('span');
            keySpan.className = 'fk-picker-key';
            keySpan.textContent = item.keyValue;
            const lblSpan = document.createElement('span');
            lblSpan.className = 'fk-picker-label';
            lblSpan.textContent = item.displayLabel !== item.keyValue ? item.displayLabel : '';
            opt.append(keySpan, lblSpan);
            opt.addEventListener('click', () => {
              dismiss(false);
              onSelect(item.keyValue);
            });
            list.append(opt);
          }
        } catch (error) {
          if (!closed && myToken === reqToken) list.textContent = error.message;
        }
      };

      let timer = null;
      searchInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => runSearch(searchInput.value), 180);
      });
      searchInput.focus();
      runSearch('');
    }

    function beginTableCellEdit(entry, column, cell) {
      if (!isTableCellEditable(column)) return;
      const current = tableEntryValue(entry, column);
      cell.replaceChildren();
      const type = (column.dataType || column.columnType || '').toLowerCase();
      let editor;
      if (/^(bit|bool|boolean)$/.test(type)) {
        editor = makeSelect([['true', 'true'], ['false', 'false']]);
        editor.value = String(current ?? false);
      } else {
        editor = document.createElement('input');
        editor.type = 'text';
        if (/^(tinyint|smallint|mediumint|int|integer|bigint|serial|smallserial|bigserial|decimal|numeric|number|real|float|double|money|smallmoney)$/.test(type)) editor.inputMode = 'decimal';
        editor.value = current == null ? '' : String(current);
      }
      editor.setAttribute('aria-label', `Edit ${column.columnName}`);
      if (column.isForeignKey) {
        const wrap = document.createElement('div');
        wrap.className = 'fk-edit-wrap';
        wrap.append(editor);
        const pickBtn = document.createElement('button');
        pickBtn.type = 'button';
        pickBtn.className = 'fk-picker-btn';
        pickBtn.textContent = '🔍';
        pickBtn.title = `Pick from ${column.foreignKeyTable}`;
        pickBtn.addEventListener('mousedown', event => event.preventDefault());
        wrap.append(pickBtn);
        cell.append(wrap);
        let pickerActive = false;
        let completed = false;
        const finish = cancel => {
          if (completed || pickerActive) return;
          completed = true;
          closeFkPicker();
          if (!cancel) commitTableCellEdit(entry, column, editor.value);
          else renderTableDataGrid();
        };
        pickBtn.addEventListener('click', () => {
          pickerActive = true;
          openFkPicker(
            column,
            pickBtn,
            selectedKey => {
              pickerActive = false;
              editor.value = selectedKey;
              finish(false);
            },
            () => {
              pickerActive = false;
              editor.focus();
            }
          );
        });
        if (column.isNullable) {
          const nullButton = makeButton('NULL', 'secondary');
          nullButton.className = 'null-cell secondary';
          nullButton.addEventListener('mousedown', event => event.preventDefault());
          nullButton.addEventListener('click', () => { completed = true; closeFkPicker(); commitTableCellEdit(entry, column, '', true); });
          wrap.append(nullButton);
        }
        editor.addEventListener('keydown', event => {
          if (event.key === 'Enter') { event.preventDefault(); finish(false); }
          if (event.key === 'Escape') { event.preventDefault(); finish(true); }
        });
        editor.addEventListener('blur', () => {
          setTimeout(() => { if (!pickerActive) finish(false); }, 0);
        });
        editor.focus();
        if (editor.select) editor.select();
        return;
      }
      cell.append(editor);
      if (column.isNullable) {
        const nullButton = makeButton('NULL', 'secondary');
        nullButton.className = 'null-cell secondary';
        nullButton.addEventListener('mousedown', event => event.preventDefault());
        nullButton.addEventListener('click', () => commitTableCellEdit(entry, column, '', true));
        cell.append(nullButton);
      }
      let completed = false;
      const finish = cancel => {
        if (completed) return;
        completed = true;
        if (!cancel) commitTableCellEdit(entry, column, editor.value);
        else renderTableDataGrid();
      };
      editor.addEventListener('keydown', event => {
        if (event.key === 'Enter') { event.preventDefault(); finish(false); }
        if (event.key === 'Escape') { event.preventDefault(); finish(true); }
      });
      editor.addEventListener('blur', () => finish(false), { once: true });
      editor.focus();
      if (editor.select) editor.select();
    }

    function renderTableDataGrid() {
      renderTableDataFkBar();
      const host = workspace.querySelector('#table-data-grid');
      host.replaceChildren();
      if (!tableDataState.entries.length) {
        const empty = document.createElement('p');
        empty.className = 'subtle';
        empty.textContent = 'No rows on this page. Use New row to insert a record.';
        host.append(empty);
        updateTableDataToolbar();
        return;
      }
      const wrapper = document.createElement('div');
      wrapper.className = 'data-grid-wrap';
      const grid = document.createElement('table');
      grid.className = 'data-grid';
      const head = document.createElement('thead');
      const header = document.createElement('tr');
      const selectHeading = document.createElement('th');
      selectHeading.className = 'row-select';
      const selectAll = document.createElement('input');
      selectAll.type = 'checkbox';
      selectAll.className = 'row-select';
      selectAll.style.width = 'auto';
      selectAll.title = 'Select all rows on this page';
      selectAll.setAttribute('aria-label', 'Select all rows');
      const hasPk = tablePrimaryKeyColumns().length > 0;
      const selectableEntries = tableDataState.entries.filter(e => e.isNew || hasPk);
      const syncSelectAllState = () => {
        if (!selectableEntries.length) {
          selectAll.disabled = true;
          selectAll.checked = false;
          selectAll.indeterminate = false;
          return;
        }
        const checkedCount = selectableEntries.filter(e => e.selectedForDelete).length;
        selectAll.checked = checkedCount === selectableEntries.length;
        selectAll.indeterminate = checkedCount > 0 && checkedCount < selectableEntries.length;
      };
      selectAll.addEventListener('change', () => {
        const nextChecked = selectAll.checked;
        selectableEntries.forEach(e => { e.selectedForDelete = nextChecked; });
        body.querySelectorAll('input.row-select').forEach(cb => {
          if (!cb.disabled) cb.checked = nextChecked;
        });
        syncSelectAllState();
        updateTableDataToolbar();
      });
      syncSelectAllState();
      selectHeading.append(selectAll);
      header.append(selectHeading);
      for (const column of state.table.columns || []) {
        const th = document.createElement('th');
        th.textContent = `${column.columnName}${column.isPrimaryKey ? ' 🔑' : ''}`;
        if (column.isForeignKey && column.foreignKeyTable) {
          const fkBadge = document.createElement('span');
          fkBadge.className = 'fk-badge';
          fkBadge.textContent = 'FK';
          fkBadge.title = `References ${column.foreignKeyTable}.${column.foreignKeyColumn || ''}`;
          th.append(fkBadge);
        }
        th.title = column.isForeignKey && column.foreignKeyTable
          ? `${column.columnType || column.dataType || ''} — FK → ${column.foreignKeyTable}.${column.foreignKeyColumn || ''}`
          : (column.columnType || column.dataType || '');
        header.append(th);
      }
      head.append(header);
      grid.append(head);
      const body = document.createElement('tbody');
      for (const entry of tableDataState.entries) {
        const tr = document.createElement('tr');
        if (entry.isNew) tr.className = 'new-row';
        const selectCell = document.createElement('td');
        selectCell.className = 'row-select';
        const select = document.createElement('input');
        select.type = 'checkbox';
        select.className = 'row-select';
        select.style.width = 'auto';
        select.checked = Boolean(entry.selectedForDelete);
        select.disabled = !entry.isNew && tablePrimaryKeyColumns().length === 0;
        select.setAttribute('aria-label', 'Select row');
        select.addEventListener('change', () => {
          entry.selectedForDelete = select.checked;
          syncSelectAllState();
          updateTableDataToolbar();
        });
        selectCell.append(select);
        tr.append(selectCell);
        for (const column of state.table.columns || []) {
          const value = tableEntryValue(entry, column);
          const td = document.createElement('td');
          const editable = isTableCellEditable(column, entry.isNew);
          if (entry.isNew && editable) {
            const type = (column.dataType || column.columnType || '').toLowerCase();
            let input;
            if (/^(bit|bool|boolean)$/.test(type)) {
              input = makeSelect([['', '(choose)'], ['true', 'true'], ['false', 'false']]);
            } else {
              input = document.createElement('input');
              input.type = 'text';
              if (/^(tinyint|smallint|mediumint|int|integer|bigint|serial|smallserial|bigserial|decimal|numeric|number|real|float|double|money|smallmoney)$/.test(type)) input.inputMode = 'decimal';
            }
            input.value = value == null ? '' : String(value);
            input.setAttribute('aria-label', `New ${column.columnName}`);
            input.addEventListener('change', () => {
              try { entry.pending[column.columnName] = parseTableCellValue(input.value, column); updateTableDataToolbar(); }
              catch (error) { setStatus(error.message, 'error'); }
            });
            if (column.isForeignKey && column.foreignKeyTable) {
              const wrap = document.createElement('div');
              wrap.className = 'fk-edit-wrap';
              wrap.append(input);
              const pickBtn = document.createElement('button');
              pickBtn.type = 'button';
              pickBtn.className = 'fk-picker-btn';
              pickBtn.textContent = '🔍';
              pickBtn.title = `Pick from ${column.foreignKeyTable}`;
              pickBtn.addEventListener('click', () => {
                openFkPicker(column, pickBtn, selectedKey => {
                  input.value = selectedKey;
                  try { entry.pending[column.columnName] = parseTableCellValue(selectedKey, column); updateTableDataToolbar(); }
                  catch (error) { setStatus(error.message, 'error'); }
                });
              });
              wrap.append(pickBtn);
              td.append(wrap);
            } else {
              td.append(input);
            }
            if (column.isNullable) {
              const nullButton = makeButton('NULL', 'secondary');
              nullButton.className = 'null-cell secondary';
              nullButton.addEventListener('mousedown', event => event.preventDefault());
              nullButton.addEventListener('click', () => {
                input.value = '';
                entry.pending[column.columnName] = null;
                updateTableDataToolbar();
              });
              td.append(nullButton);
            }
          } else {
            const display = document.createElement('button');
            display.type = 'button';
            display.className = `cell-value${value == null ? ' null-value' : ''}`;
            display.textContent = entry.isNew && (column.isIdentity || column.isComputed)
              ? 'Generated by database'
              : value == null ? 'NULL' : formatResultCell(value);
            display.title = editable ? 'Double-click or press F2 to edit' : (column.isComputed ? 'Computed column' : column.isIdentity ? 'Identity column' : column.isPrimaryKey ? 'Primary key' : 'Read-only');
            if (editable) {
              display.addEventListener('dblclick', () => beginTableCellEdit(entry, column, td));
              display.addEventListener('keydown', event => {
                if (event.key === 'F2') { event.preventDefault(); beginTableCellEdit(entry, column, td); }
              });
            }
            if (column.isForeignKey && column.foreignKeyTable && value != null && !(entry.isNew && (column.isIdentity || column.isComputed))) {
              const fkWrap = document.createElement('div');
              fkWrap.className = 'data-cell-fk';
              const jumpBtn = document.createElement('button');
              jumpBtn.type = 'button';
              jumpBtn.className = 'fk-jump-btn';
              jumpBtn.textContent = '↗';
              jumpBtn.title = `Peek ${column.foreignKeyTable}.${column.foreignKeyColumn || ''} (Ctrl+Click to jump)`;
              jumpBtn.addEventListener('click', event => {
                event.stopPropagation();
                if (event.ctrlKey || event.metaKey) jumpToForeignKeyTable(column, value);
                else showFkQuickPeek(column, value, jumpBtn);
              });
              fkWrap.append(display, jumpBtn);
              td.append(fkWrap);
            } else {
              td.append(display);
            }
          }
          if (entry.pending && Object.prototype.hasOwnProperty.call(entry.pending, column.columnName)) td.classList.add('dirty-cell');
          tr.append(td);
        }
        body.append(tr);
      }
      grid.append(body);
      wrapper.append(grid);
      host.append(wrapper);
      updateTableDataToolbar();
    }

    async function loadTableData() {
      if (!activeWorkSessionContextIsValid() || !state.database || !state.table) return;
      const connectionId = state.connection;
      const workSessionId = state.activeWorkSessionId;
      const databaseName = state.database.databaseName;
      const tableName = state.table.tableName;
      if (tableDataState.tableName !== tableName) {
        tableDataState = createTableDataState();
        tableDataState.tableName = tableName;
      }
      const primaryKeys = tablePrimaryKeyColumns();
      setStatus(`Loading rows from ${tableName}…`);
      workspace.querySelector('#table-data-refresh').disabled = true;
      const historyStarted = performance.now();
      try {
        const response = await api('/api/table-rows', {
          connection: connectionId, databaseName, tableName,
          limit: tableDataState.pageSize + 1,
          offset: tableDataState.page * tableDataState.pageSize,
          filters: tableDataState.filters || []
        });
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId || state.table?.tableName !== tableName) return;
        if (response.generatedSql?.sql) {
          recordExecutedQuery({
            connectionId, databaseName, source: 'Data Grid',
            sql: response.generatedSql.sql, parameters: response.generatedSql.parameters || {},
            response, durationMs: performance.now() - historyStarted
          });
        }
        if (!response.success) throw new Error(response.error || 'Could not load table rows.');
        tableDataState.hasMore = (response.rows || []).length > tableDataState.pageSize;
        const rows = (response.rows || []).slice(0, tableDataState.pageSize);
        tableDataState.entries = rows.map(row => ({
          id: crypto.randomUUID(), original: row, pending: {}, keyValues: Object.fromEntries(primaryKeys.map(column => [column.columnName, row[column.columnName]])), isNew: false, selectedForDelete: false
        }));
        tableDataState.loaded = true;
        const session = state.workSessions.find(item => item.id === workSessionId);
        if (session) session.tableDataState = tableDataState;
        renderTableDataGrid();
        setStatus(`Loaded ${rows.length} row(s) from ${tableName}.`, 'success');
      } catch (error) {
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        setStatus(error.message, 'error');
        workspace.querySelector('#table-data-grid').textContent = error.message;
      } finally {
        workspace.querySelector('#table-data-refresh').disabled = false;
      }
    }

    function openTableData() {
      if (!activeWorkSessionContextIsValid() || !state.database || !state.table || state.view || state.routine) return;
      updateTableDataButton();
      workspace.hidden = false;
      document.getElementById('target-title').textContent = `${state.database.databaseName}.${state.table.tableName}`;
      document.getElementById('target-description').textContent = 'Edit table rows in the grid. Double-click a cell or press F2; save changes when ready.';
      showMode('data');
      if (tableDataState.tableName !== state.table.tableName || !tableDataState.loaded) loadTableData();
      else renderTableDataGrid();
    }

    async function saveTableDataChanges() {
      if (!activeWorkSessionContextIsValid()) return;
      if (!tablePrimaryKeyColumns().length) { setStatus('Inline editing requires a primary key.', 'error'); return; }
      if (!state.config?.allowWriteOperations) { setStatus('Write operations are disabled by server configuration.', 'error'); return; }
      const connectionId = state.connection;
      const workSessionId = state.activeWorkSessionId;
      const databaseName = state.database.databaseName;
      const tableName = state.table.tableName;
      const pendingEntries = tableDataState.entries.filter(tableEntryDirty);
      let saved = 0;
      const saveButton = workspace.querySelector('#table-data-save');
      saveButton.disabled = true;
      const historyStarted = performance.now();
      const historyDatabaseName = request.databaseName || state.database?.databaseName || '';
      try {
        for (const entry of pendingEntries) {
          const entryStarted = performance.now();
          let response;
          if (entry.isNew) {
            response = await api('/api/execute', {
              operation: 'Insert', connection: connectionId, databaseName, tableName,
              values: entry.pending
            });
          } else {
            const changedColumns = Object.keys(entry.pending);
            response = await api('/api/table-rows/update', {
              connection: connectionId, databaseName, tableName,
              keyValues: entry.keyValues,
              originalValues: Object.fromEntries(changedColumns.map(name => [name, entry.original[name]])),
              values: Object.fromEntries(changedColumns.map(name => [name, entry.pending[name]]))
            });
          }
          if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
          if (response.generatedSql?.sql) {
            recordExecutedQuery({
              connectionId, databaseName,
              source: entry.isNew ? 'Data Grid (Insert)' : 'Data Grid (Update)',
              sql: response.generatedSql.sql, parameters: response.generatedSql.parameters || {},
              response, durationMs: performance.now() - entryStarted
            });
          }
          if (!response.success) throw new Error(response.error || 'Could not save row changes.');
          if (entry.isNew) tableDataState.entries = tableDataState.entries.filter(item => item !== entry);
          else { entry.original = { ...entry.original, ...entry.pending }; entry.pending = {}; entry.selectedForDelete = false; }
          saved++;
        }
        tableDataState.loaded = false;
        await loadTableData();
        setStatus(`${saved} row change(s) saved.`, 'success');
      } catch (error) {
        renderTableDataGrid();
        setStatus(saved ? `${saved} row change(s) saved. Remaining changes were kept: ${error.message}` : error.message, 'error');
      } finally {
        saveButton.disabled = false;
      }
    }

    async function deleteSelectedTableRows() {
      if (!activeWorkSessionContextIsValid()) return;
      const selected = tableDataState.entries.filter(entry => entry.selectedForDelete);
      if (!selected.length) return;
      const existing = selected.filter(entry => !entry.isNew);

      if (!existing.length) {
        tableDataState.entries = tableDataState.entries.filter(entry => !entry.selectedForDelete);
        renderTableDataGrid();
        return;
      }
      const otherPending = tableDataState.entries.some(entry => !selected.includes(entry) && tableEntryDirty(entry));

      if (otherPending) tableDataState.entries = tableDataState.entries.filter(entry => selected.includes(entry));
      const connectionId = state.connection;
      const workSessionId = state.activeWorkSessionId;
      let deleted = 0;
      try {
        tableDataState.entries = tableDataState.entries.filter(entry => !entry.isNew || !entry.selectedForDelete);
        for (const entry of existing) {
          const entryStarted = performance.now();
          const response = await api('/api/table-rows/delete', {
            connection: connectionId,
            databaseName: state.database.databaseName,
            tableName: state.table.tableName,
            keyValues: entry.keyValues
          });
          if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
          if (response.generatedSql?.sql) {
            recordExecutedQuery({
              connectionId, databaseName: state.database.databaseName,
              source: 'Data Grid (Delete)',
              sql: response.generatedSql.sql, parameters: response.generatedSql.parameters || {},
              response, durationMs: performance.now() - entryStarted
            });
          }
          if (!response.success) throw new Error(response.error || 'Could not delete the selected row.');
          tableDataState.entries = tableDataState.entries.filter(item => item !== entry);
          deleted++;
        }
        tableDataState.loaded = false;
        await loadTableData();
        setStatus(`${deleted} row(s) deleted.`, 'success');
      } catch (error) {
        renderTableDataGrid();
        setStatus(deleted ? `${deleted} row(s) deleted. Remaining selected rows were kept: ${error.message}` : error.message, 'error');
      }
    }

    function renderViewDetails(view) {
      const content = document.getElementById('table-details-content');
      content.replaceChildren();

      const columnsSection = document.createElement('section');
      columnsSection.className = 'builder-section builder-wide';
      const columnsHeading = document.createElement('h3');
      columnsHeading.textContent = 'Columns';
      columnsSection.append(columnsHeading);
      if ((view.columns || []).length) {
        columnsSection.append(renderMetadataTable(
          ['Name', 'Type', 'Length / precision', 'Nullable', 'Default'],
          view.columns.map(column => [
            column.columnName,
            column.columnType || column.dataType,
            column.length > 0 ? column.length : `${column.precision || 0}, ${column.scale || 0}`,
            column.isNullable ? 'Yes' : 'No',
            column.defaultValue
          ])));
      } else {
        const empty = document.createElement('p');
        empty.className = 'subtle';
        empty.textContent = 'No column metadata is available for this view.';
        columnsSection.append(empty);
      }
      content.append(columnsSection);

      const definitionSection = document.createElement('section');
      definitionSection.className = 'builder-section builder-wide';
      const definitionHeading = document.createElement('h3');
      definitionHeading.textContent = 'View definition';
      definitionSection.append(definitionHeading);
      renderEditableDefinition(definitionSection, 'view', view);
      content.append(definitionSection);
    }

    function showViewDetails(database, view) {
      if (!activeWorkSessionContextIsValid()) return;
      state.database = database;
      state.table = null;
      state.view = view;
      state.routine = null;
      updateTableDataButton();
      saveActiveConnectionState();
      workspace.hidden = false;
      document.getElementById('target-title').textContent = `${database.databaseName}.${view.viewName}`;
      document.getElementById('target-description').textContent = `${(view.columns || []).length} columns · View structure from the selected database.`;
      showMode('details');
      renderViewDetails(view);
      setStatus(`Loaded structure for ${view.viewName}.`, 'success');
    }

    function showRoutineDetails(database, routine) {
      if (!activeWorkSessionContextIsValid()) return;
      state.database = database;
      state.table = null;
      state.view = null;
      state.routine = routine;
      updateTableDataButton();
      saveActiveConnectionState();
      workspace.hidden = false;
      document.getElementById('target-title').textContent = `${routine.schemaName}.${routine.name}`;
      document.getElementById('target-description').textContent = `${routine.routineType.toLowerCase()}${routine.returnType ? ` · returns ${routine.returnType}` : ''}`;
      showMode('details');

      const content = document.getElementById('table-details-content');
      content.replaceChildren();
      const parameters = document.createElement('section');
      parameters.className = 'builder-section builder-wide';
      const heading = document.createElement('h3');
      heading.textContent = 'Parameters';
      parameters.append(heading);
      if (routine.parameters?.length) {
        parameters.append(renderMetadataTable(['Position', 'Name', 'Type', 'Mode'], routine.parameters.map(parameter =>
          [parameter.ordinalPosition, parameter.name || '(return value)', parameter.dataType, parameter.mode])));
      } else {
        const empty = document.createElement('p');
        empty.className = 'subtle';
        empty.textContent = 'This routine has no parameters.';
        parameters.append(empty);
      }
      const definitionSection = document.createElement('section');
      definitionSection.className = 'builder-section builder-wide';
      const definitionHeading = document.createElement('h3');
      definitionHeading.textContent = 'Definition';
      definitionSection.append(definitionHeading);
      renderEditableDefinition(definitionSection,
        String(routine.routineType).toLowerCase() === 'function' ? 'function' : 'procedure', routine);
      content.append(parameters, definitionSection);
      setStatus(routine.isNew ? `Creating new ${routine.routineType.toLowerCase()}.` : `Loaded ${routine.routineType.toLowerCase()} ${routine.name}.`, 'success');
    }

    function buildNewRoutineTemplate(database, routineType) {
      const isFunc = String(routineType).toLowerCase() === 'function';
      const dbName = database?.databaseName || '';
      const name = isFunc ? 'new_function' : 'new_procedure';
      let definition = '';
      if (state.provider === 'PostgreSql') {
        definition = isFunc
          ? `CREATE OR REPLACE FUNCTION ${quoteTriggerIdent(name)}(p_id integer)\nRETURNS integer\nLANGUAGE plpgsql\nAS $$\nBEGIN\n  RETURN p_id;\nEND;\n$$;`
          : `CREATE OR REPLACE PROCEDURE ${quoteTriggerIdent(name)}(p_id integer)\nLANGUAGE plpgsql\nAS $$\nBEGIN\n  -- procedure body\nEND;\n$$;`;
      } else if (state.provider === 'SqlServer') {
        definition = isFunc
          ? `CREATE OR ALTER FUNCTION dbo.${quoteTriggerIdent(name)}(@id INT)\nRETURNS INT\nAS\nBEGIN\n  RETURN @id;\nEND;`
          : `CREATE OR ALTER PROCEDURE dbo.${quoteTriggerIdent(name)}\n  @id INT\nAS\nBEGIN\n  SET NOCOUNT ON;\nEND;`;
      } else {
        definition = isFunc
          ? `CREATE FUNCTION ${quoteTriggerIdent(name)}(p_id INT)\nRETURNS INT\nDETERMINISTIC\nBEGIN\n  RETURN p_id;\nEND`
          : `CREATE PROCEDURE ${quoteTriggerIdent(name)}()\nBEGIN\n  SELECT 1;\nEND`;
      }
      return {
        schemaName: dbName,
        name,
        specificName: name,
        routineType: isFunc ? 'FUNCTION' : 'PROCEDURE',
        returnType: isFunc ? 'INT' : null,
        definition,
        parameters: [],
        isNew: true
      };
    }

    function showNewTableBuilder(database) {
      if (!activeWorkSessionContextIsValid()) return;
      state.database = database;
      state.table = null;
      state.view = null;
      state.routine = null;
      state.trigger = null;
      updateTableDataButton();
      saveActiveConnectionState();
      workspace.hidden = false;
      document.getElementById('target-title').textContent = `${database.databaseName}.(new table)`;
      document.getElementById('target-description').textContent = 'Define columns and create a new table.';
      showMode('details');

      const content = document.getElementById('table-details-content');
      content.replaceChildren();

      const section = document.createElement('section');
      section.className = 'builder-section builder-wide';

      const nameField = document.createElement('div');
      nameField.className = 'trigger-field';
      nameField.style.maxWidth = '340px';
      nameField.style.marginBottom = '12px';
      const nameLbl = document.createElement('label');
      nameLbl.textContent = 'Table name';
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.value = 'new_table';
      nameInput.placeholder = 'e.g. customers';
      nameField.append(nameLbl, nameInput);

      const colsState = [
        { name: 'id', type: state.provider === 'PostgreSql' ? 'SERIAL' : 'INT', pk: true, nullable: false, autoInc: state.provider !== 'PostgreSql' },
        { name: 'name', type: 'VARCHAR(100)', pk: false, nullable: false, autoInc: false }
      ];

      const colsWrap = document.createElement('div');
      const previewPre = document.createElement('pre');
      previewPre.className = 'index-sql-preview';
      previewPre.style.marginTop = '12px';

      const buildCreateTableSql = () => {
        const tbl = quoteTriggerIdent(nameInput.value.trim() || 'new_table');
        const pkCols = [];
        const lines = colsState
          .filter(c => c.name.trim())
          .map(c => {
            const qCol = quoteTriggerIdent(c.name.trim());
            const nullSql = c.nullable ? 'NULL' : 'NOT NULL';
            let autoSql = '';
            if (c.autoInc) {
              if (state.provider === 'MySql') autoSql = ' AUTO_INCREMENT';
              else if (state.provider === 'SqlServer') autoSql = ' IDENTITY(1,1)';
            }
            if (c.pk) pkCols.push(qCol);
            return `  ${qCol} ${c.type.trim() || 'VARCHAR(100)'} ${nullSql}${autoSql}`;
          });
        if (pkCols.length) lines.push(`  PRIMARY KEY (${pkCols.join(', ')})`);
        return `CREATE TABLE ${tbl} (\n${lines.join(',\n')}\n);`;
      };

      const renderColsTable = () => {
        colsWrap.replaceChildren();
        const tbl = document.createElement('table');
        tbl.className = 'data-grid';
        const thead = document.createElement('thead');
        thead.innerHTML = '<tr><th>Column</th><th>Type</th><th>PK</th><th>Null</th><th>Auto</th><th></th></tr>';
        const tbody = document.createElement('tbody');
        colsState.forEach((col, idx) => {
          const tr = document.createElement('tr');
          const tdName = document.createElement('td');
          const inpName = document.createElement('input');
          inpName.type = 'text';
          inpName.value = col.name;
          inpName.addEventListener('input', () => { col.name = inpName.value; previewPre.textContent = buildCreateTableSql(); });
          tdName.append(inpName);

          const tdType = document.createElement('td');
          const providerTypes = state.provider === 'PostgreSql'
            ? ['SERIAL', 'BIGSERIAL', 'INTEGER', 'BIGINT', 'SMALLINT', 'NUMERIC(10,2)', 'DOUBLE PRECISION', 'BOOLEAN', 'VARCHAR(50)', 'VARCHAR(100)', 'VARCHAR(255)', 'TEXT', 'DATE', 'TIMESTAMP', 'TIMESTAMPTZ', 'UUID', 'JSONB', 'BYTEA']
            : state.provider === 'SqlServer'
              ? ['INT', 'BIGINT', 'SMALLINT', 'TINYINT', 'DECIMAL(10,2)', 'FLOAT', 'BIT', 'NVARCHAR(50)', 'NVARCHAR(100)', 'NVARCHAR(255)', 'NVARCHAR(MAX)', 'VARCHAR(100)', 'DATE', 'DATETIME2', 'UNIQUEIDENTIFIER', 'VARBINARY(MAX)']
              : ['INT', 'BIGINT', 'SMALLINT', 'TINYINT', 'DECIMAL(10,2)', 'FLOAT', 'DOUBLE', 'BOOLEAN', 'VARCHAR(50)', 'VARCHAR(100)', 'VARCHAR(255)', 'CHAR(10)', 'TEXT', 'MEDIUMTEXT', 'LONGTEXT', 'DATE', 'DATETIME', 'TIMESTAMP', 'TIME', 'JSON', 'BLOB'];
          const isPreset = providerTypes.includes(col.type);
          const selType = makeSelect([...providerTypes.map(t => [t, t]), ['__custom__', 'Custom…']]);
          selType.value = isPreset ? col.type : '__custom__';
          const customInp = document.createElement('input');
          customInp.type = 'text';
          customInp.value = col.type;
          customInp.placeholder = 'e.g. ENUM(\'a\',\'b\')';
          customInp.style.marginTop = '4px';
          customInp.hidden = isPreset;
          selType.addEventListener('change', () => {
            if (selType.value === '__custom__') {
              customInp.hidden = false;
              customInp.focus();
            } else {
              customInp.hidden = true;
              col.type = selType.value;
              customInp.value = col.type;
              previewPre.textContent = buildCreateTableSql();
            }
          });
          customInp.addEventListener('input', () => {
            col.type = customInp.value;
            previewPre.textContent = buildCreateTableSql();
          });
          tdType.append(selType, customInp);

          const tdPk = document.createElement('td');
          tdPk.style.textAlign = 'center';
          const chkPk = document.createElement('input');
          chkPk.type = 'checkbox';
          chkPk.style.width = 'auto';
          chkPk.checked = col.pk;
          chkPk.addEventListener('change', () => { col.pk = chkPk.checked; if (col.pk) { col.nullable = false; chkNull.checked = false; } previewPre.textContent = buildCreateTableSql(); });
          tdPk.append(chkPk);

          const tdNull = document.createElement('td');
          tdNull.style.textAlign = 'center';
          const chkNull = document.createElement('input');
          chkNull.type = 'checkbox';
          chkNull.style.width = 'auto';
          chkNull.checked = col.nullable;
          chkNull.addEventListener('change', () => { col.nullable = chkNull.checked; previewPre.textContent = buildCreateTableSql(); });
          tdNull.append(chkNull);

          const tdAuto = document.createElement('td');
          tdAuto.style.textAlign = 'center';
          const chkAuto = document.createElement('input');
          chkAuto.type = 'checkbox';
          chkAuto.style.width = 'auto';
          chkAuto.checked = col.autoInc;
          chkAuto.addEventListener('change', () => { col.autoInc = chkAuto.checked; previewPre.textContent = buildCreateTableSql(); });
          tdAuto.append(chkAuto);

          const tdDel = document.createElement('td');
          const delBtn = makeButton('×', 'secondary');
          delBtn.disabled = colsState.length <= 1;
          delBtn.addEventListener('click', () => { colsState.splice(idx, 1); renderColsTable(); previewPre.textContent = buildCreateTableSql(); });
          tdDel.append(delBtn);

          tr.append(tdName, tdType, tdPk, tdNull, tdAuto, tdDel);
          tbody.append(tr);
        });
        tbl.append(thead, tbody);
        colsWrap.append(tbl);
        previewPre.textContent = buildCreateTableSql();
      };

      renderColsTable();
      nameInput.addEventListener('input', () => { previewPre.textContent = buildCreateTableSql(); });

      const addColBtn = makeButton('+ Add column', 'secondary');
      addColBtn.style.marginTop = '8px';
      addColBtn.addEventListener('click', () => {
        colsState.push({ name: `col_${colsState.length + 1}`, type: 'VARCHAR(100)', pk: false, nullable: true, autoInc: false });
        renderColsTable();
      });

      const footer = document.createElement('div');
      footer.className = 'structure-footer';
      const createBtn = makeButton('Create table', '');
      createBtn.addEventListener('click', async () => {
        const tblName = nameInput.value.trim();
        if (!tblName) { setStatus('Enter a table name.', 'error'); return; }
        const sql = buildCreateTableSql();
        try {
          createBtn.disabled = true;
          const res = await api('/api/sql/execute', {
            connection: state.connection,
            databaseName: database.databaseName,
            sql
          });
          if (!res.success) throw new Error(res.error || 'Could not create table.');
          await activateConnection(state.connection);
          await selectTableInConnection(state.connection, database.databaseName, tblName, true);
          setStatus(`Created table ${tblName}.`, 'success');
        } catch (error) {
          setStatus(error.message, 'error');
        } finally {
          createBtn.disabled = false;
        }
      });
      footer.append(createBtn);

      section.append(nameField, colsWrap, addColBtn, previewPre, footer);
      content.append(section);
      setStatus(`Creating new table in ${database.databaseName}.`, 'success');
    }

    function quoteTriggerIdent(name) {
      if (!name) return '';
      if (state.provider === 'MySql') return '`' + String(name).replace(/`/g, '``') + '`';
      if (state.provider === 'SqlServer') return '[' + String(name).replace(/]/g, ']]') + ']';
      return '"' + String(name).replace(/"/g, '""') + '"';
    }

    function buildTriggerDdl(opts, originalTrigger = null) {
      const name = (opts.name || '').trim();
      const tableName = (opts.tableName || '').trim();
      const timing = (opts.timing || 'AFTER').trim();
      const event = (opts.event || 'INSERT').trim();
      const definer = (opts.definer || '').trim();
      const statement = (opts.statement || '').trim() || 'BEGIN\n\nEND';
      const qName = quoteTriggerIdent(name);
      const qTable = quoteTriggerIdent(tableName);

      let dropPrefix = '';
      if (originalTrigger?.name) {
        const qOrig = quoteTriggerIdent(originalTrigger.name);
        if (state.provider === 'PostgreSql') {
          const qOrigTable = quoteTriggerIdent(originalTrigger.tableName || tableName);
          dropPrefix = `DROP TRIGGER IF EXISTS ${qOrig} ON ${qOrigTable};\n`;
        } else {
          dropPrefix = `DROP TRIGGER IF EXISTS ${qOrig};\n`;
        }
      }

      if (state.provider === 'SqlServer') {
        const header = originalTrigger?.name ? 'ALTER TRIGGER' : 'CREATE TRIGGER';
        return `${header} ${qName}\nON ${qTable}\n${timing} ${event}\nAS\n${statement}`;
      }

      if (state.provider === 'PostgreSql') {
        return `${dropPrefix}CREATE TRIGGER ${qName}\n${timing} ${event} ON ${qTable}\nFOR EACH ROW\n${statement}`;
      }

      let definerClause = '';
      if (definer) {
        const parts = definer.split('@');
        definerClause = parts.length === 2
          ? `DEFINER=${quoteTriggerIdent(parts[0])}@${quoteTriggerIdent(parts[1])} `
          : `DEFINER=${quoteTriggerIdent(definer)} `;
      }
      return `${dropPrefix}CREATE ${definerClause}TRIGGER ${qName}\n${timing} ${event} ON ${qTable}\nFOR EACH ROW\n${statement}`;
    }

    function showTriggerDetails(database, trigger, isNew = false) {
      if (!activeWorkSessionContextIsValid()) return;
      state.database = database;
      state.table = null;
      state.view = null;
      state.routine = null;
      state.trigger = isNew ? null : trigger;
      updateTableDataButton();
      saveActiveConnectionState();
      workspace.hidden = false;
      const defaultTable = database.tables?.[0]?.tableName || '';
      const initial = isNew
        ? {
            name: '',
            definer: state.provider === 'MySql' ? 'root@localhost' : '',
            tableName: defaultTable,
            timing: 'AFTER',
            event: 'INSERT',
            statement: 'BEGIN\n  \nEND'
          }
        : {
            name: trigger.name || '',
            definer: trigger.definer || '',
            tableName: trigger.tableName || defaultTable,
            timing: (trigger.timing || 'AFTER').toUpperCase(),
            event: (trigger.event || 'INSERT').toUpperCase(),
            statement: trigger.statement || 'BEGIN\n\nEND'
          };

      document.getElementById('target-title').textContent = isNew
        ? `${database.databaseName}.(new trigger)`
        : `${trigger.schemaName ? `${trigger.schemaName}.` : ''}${trigger.name}`;
      document.getElementById('target-description').textContent = isNew
        ? 'Create a new database trigger.'
        : `trigger · ${initial.timing} ${initial.event} ON ${initial.tableName}`;
      showMode('details');

      const content = document.getElementById('table-details-content');
      content.replaceChildren();

      const section = document.createElement('section');
      section.className = 'builder-section builder-wide';

      const tabBar = document.createElement('div');
      tabBar.className = 'definition-tabs';
      const optionsTabBtn = makeButton('Options', 'secondary');
      const codeTabBtn = makeButton('CREATE code', 'secondary');
      tabBar.append(optionsTabBtn, codeTabBtn);

      const optionsPanel = document.createElement('div');
      const codePanel = document.createElement('div');

      const grid = document.createElement('div');
      grid.className = 'trigger-options-grid';

      const nameField = document.createElement('div');
      nameField.className = 'trigger-field';
      const nameLbl = document.createElement('label');
      nameLbl.textContent = 'Name';
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.value = initial.name;
      nameInput.placeholder = 'e.g. ins_film';
      nameField.append(nameLbl, nameInput);

      const definerField = document.createElement('div');
      definerField.className = 'trigger-field';
      const definerLbl = document.createElement('label');
      definerLbl.textContent = 'Definer';
      const definerInput = document.createElement('input');
      definerInput.type = 'text';
      definerInput.value = initial.definer;
      definerInput.placeholder = 'e.g. root@localhost';
      definerField.append(definerLbl, definerInput);
      if (state.provider !== 'MySql') definerField.hidden = true;

      const tableField = document.createElement('div');
      tableField.className = 'trigger-field';
      const tableLbl = document.createElement('label');
      tableLbl.textContent = 'On table';
      const tableSelect = makeSelect((database.tables || []).map(t => [t.tableName, t.tableName]));
      if (initial.tableName) tableSelect.value = initial.tableName;
      tableField.append(tableLbl, tableSelect);

      const eventField = document.createElement('div');
      eventField.className = 'trigger-field';
      const eventLbl = document.createElement('label');
      eventLbl.textContent = 'Event';
      const eventRow = document.createElement('div');
      eventRow.className = 'trigger-event-row';
      const timingOptions = state.provider === 'SqlServer'
        ? [['AFTER', 'AFTER'], ['INSTEAD OF', 'INSTEAD OF']]
        : [['BEFORE', 'BEFORE'], ['AFTER', 'AFTER'], ['INSTEAD OF', 'INSTEAD OF']];
      const timingSelect = makeSelect(timingOptions);
      timingSelect.value = initial.timing;
      const manipSelect = makeSelect([['INSERT', 'INSERT'], ['UPDATE', 'UPDATE'], ['DELETE', 'DELETE']]);
      manipSelect.value = initial.event;
      eventRow.append(timingSelect, manipSelect);
      eventField.append(eventLbl, eventRow);

      grid.append(nameField, definerField, tableField, eventField);

      const stmtField = document.createElement('div');
      stmtField.className = 'trigger-field';
      const stmtLbl = document.createElement('label');
      stmtLbl.textContent = 'Trigger statement (e.g. BEGIN ... END)';
      const stmtEditor = document.createElement('textarea');
      stmtEditor.className = 'trigger-statement-editor';
      stmtEditor.value = initial.statement;
      stmtField.append(stmtLbl, stmtEditor);

      optionsPanel.append(grid, stmtField);

      const codeEditor = document.createElement('textarea');
      codeEditor.className = 'definition-code-editor';
      let customCodeEdited = false;
      const syncCodeFromOptions = () => {
        if (customCodeEdited) return;
        codeEditor.value = buildTriggerDdl({
          name: nameInput.value,
          definer: definerInput.value,
          tableName: tableSelect.value,
          timing: timingSelect.value,
          event: manipSelect.value,
          statement: stmtEditor.value
        }, isNew ? null : trigger);
      };
      syncCodeFromOptions();
      if (!isNew && trigger.createSql && !trigger.statement) {
        codeEditor.value = trigger.createSql;
      }
      codePanel.append(codeEditor);

      const activateTab = tab => {
        const isOptions = tab === 'options';
        optionsPanel.hidden = !isOptions;
        codePanel.hidden = isOptions;
        optionsTabBtn.className = isOptions ? '' : 'secondary';
        codeTabBtn.className = isOptions ? 'secondary' : '';
      };
      optionsTabBtn.addEventListener('click', () => activateTab('options'));
      codeTabBtn.addEventListener('click', () => {
        syncCodeFromOptions();
        activateTab('code');
      });
      activateTab('options');

      const footer = document.createElement('div');
      footer.className = 'structure-footer';
      const discardBtn = makeButton('Discard', 'secondary');
      const saveBtn = makeButton('Save', '');
      saveBtn.disabled = !isNew;

      const updateDirty = () => {
        const hasChanges = isNew
          ? Boolean(nameInput.value.trim() && tableSelect.value && stmtEditor.value.trim())
          : (customCodeEdited ||
              nameInput.value !== initial.name ||
              definerInput.value !== initial.definer ||
              tableSelect.value !== initial.tableName ||
              timingSelect.value !== initial.timing ||
              manipSelect.value !== initial.event ||
              stmtEditor.value !== initial.statement);
        saveBtn.disabled = !hasChanges || !codeEditor.value.trim();
      };

      [nameInput, definerInput, tableSelect, timingSelect, manipSelect, stmtEditor].forEach(el => {
        el.addEventListener('input', () => { customCodeEdited = false; syncCodeFromOptions(); updateDirty(); });
        el.addEventListener('change', () => { customCodeEdited = false; syncCodeFromOptions(); updateDirty(); });
      });
      codeEditor.addEventListener('input', () => { customCodeEdited = true; updateDirty(); });

      discardBtn.addEventListener('click', () => showTriggerDetails(database, trigger, isNew));

      const applyTriggerSql = async (sql, nextName, wasDropped = false) => {
        const connectionId = state.connection;
        const sessionId = state.activeWorkSessionId;
        const historyStarted = performance.now();
        const response = await api('/api/definition/apply', {
          connection: connectionId,
          databaseName: database.databaseName,
          objectType: 'trigger',
          schemaName: trigger?.schemaName || database.databaseName,
          objectName: nextName || trigger?.name || 'trigger',
          sql
        });
        if (state.connection !== connectionId || state.activeWorkSessionId !== sessionId) return;
        recordExecutedQuery({
          connectionId, databaseName: database.databaseName,
          source: 'Definition (trigger)',
          sql,
          response: { success: Boolean(response.success && response.applied), affectedRows: null, error: response.error || '' },
          durationMs: performance.now() - historyStarted
        });
        if (!response.success || !response.applied || !response.schema) {
          throw new Error(response.error || 'Could not apply trigger DDL.');
        }
        const connection = state.connections.find(item => item.connectionId === connectionId);
        const updatedDatabase = response.schema;
        if (connection?.schema?.databases) {
          const idx = connection.schema.databases.findIndex(item => item.databaseName === updatedDatabase.databaseName);
          if (idx >= 0) connection.schema.databases[idx] = updatedDatabase;
        }
        if (state.connection === connectionId) {
          state.schema = connection?.schema || state.schema;
          state.database = updatedDatabase;
          renderTree();
          if (wasDropped) {
            state.trigger = null;
            showDatabaseOverview(updatedDatabase);
          } else {
            const saved = (updatedDatabase.triggers || []).find(t => t.name === nextName);
            state.trigger = saved || null;
            if (saved) showTriggerDetails(updatedDatabase, saved, false);
          }
          saveActiveConnectionState();
          saveActiveWorkSession();
        }
        persistConnectionSessions();
      };

      saveBtn.addEventListener('click', async () => {
        try {
          if (!customCodeEdited) syncCodeFromOptions();
          const nextName = nameInput.value.trim() || trigger?.name || '';
          await applyTriggerSql(codeEditor.value, nextName, false);
          setStatus(`Saved trigger ${nextName}.`, 'success');
        } catch (error) {
          setStatus(error.message, 'error');
        }
      });

      footer.append(discardBtn);
      if (!isNew && trigger?.name) {
        const dropBtn = makeButton('Drop trigger', 'danger');
        dropBtn.addEventListener('click', async () => {
          if (!confirm(`Drop trigger "${trigger.name}"?`)) return;
          try {
            const dropSql = state.provider === 'PostgreSql'
              ? `DROP TRIGGER IF EXISTS ${quoteTriggerIdent(trigger.name)} ON ${quoteTriggerIdent(trigger.tableName)};`
              : `DROP TRIGGER IF EXISTS ${quoteTriggerIdent(trigger.name)};`;
            await applyTriggerSql(dropSql, trigger.name, true);
            setStatus(`Dropped trigger ${trigger.name}.`, 'success');
          } catch (error) {
            setStatus(error.message, 'error');
          }
        });
        footer.append(dropBtn);
      }
      footer.append(saveBtn);

      section.append(tabBar, optionsPanel, codePanel, footer);
      content.append(section);
      setStatus(isNew ? 'Creating new trigger.' : `Loaded trigger ${trigger.name}.`, 'success');
    }

    function editableDefinitionSql(objectType, object) {
      const source = object.definition || '';
      if (!source) return '';
      if (state.provider === 'SqlServer') {
        return source.replace(/^(\s*)CREATE\s+(VIEW|PROC(?:EDURE)?|FUNCTION)\b/i, '$1CREATE OR ALTER $2');
      }
      if (objectType === 'view') {
        if (/^\s*CREATE\b/i.test(source)) return source;
        return `CREATE OR REPLACE VIEW ${quoteSqlPath(object.viewName)} AS\n${source.trim().replace(/;\s*$/, '')};`;
      }
      return source;
    }

    function formatDefinitionSql(source) {
      const tokens = [];
      let index = 0, leadingSpace = false;
      while (index < source.length) {
        const character = source[index];
        if (/\s/.test(character)) { leadingSpace = true; index++; continue; }
        const start = index;
        let kind = 'symbol';
        if ((character === '-' && source[index + 1] === '-') || (character === '#' && state.provider === 'MySql')) {
          kind = 'opaque';
          index += character === '#' ? 1 : 2;
          while (index < source.length && source[index] !== '\n') index++;
        } else if (character === '/' && source[index + 1] === '*') {
          kind = 'opaque'; index += 2;
          while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) index++;
          index = Math.min(source.length, index + 2);
        } else if (character === '$') {
          const delimiter = /^\$[A-Za-z_0-9]*\$/.exec(source.slice(index))?.[0];
          if (delimiter) {
            kind = 'opaque';
            const end = source.indexOf(delimiter, index + delimiter.length);
            index = end < 0 ? source.length : end + delimiter.length;
          } else index++;
        } else if (character === '\'' || character === '"' || character === '`' || character === '[') {
          kind = 'opaque';
          const close = character === '[' ? ']' : character;
          index++;
          while (index < source.length) {
            if (source[index] === close) {
              if (source[index + 1] === close) { index += 2; continue; }
              index++; break;
            }
            if (source[index] === '\\' && character === '\'' && index + 1 < source.length) index += 2;
            else index++;
          }
        } else if (/[A-Za-z_@]/.test(character) || /[0-9]/.test(character)) {
          kind = 'word'; index++;
          while (index < source.length && /[A-Za-z0-9_$@]/.test(source[index])) index++;
        } else {
          const pair = source.slice(index, index + 2);
          index += ['<=', '>=', '<>', '!=', '||', '::', ':=', '=>'].includes(pair) ? 2 : 1;
        }
        tokens.push({ text: source.slice(start, index), kind, leadingSpace });
        leadingSpace = false;
      }

      const keywords = new Set(('CREATE OR ALTER REPLACE ALGORITHM DEFINER SQL SECURITY INVOKER VIEW PROCEDURE FUNCTION AS SELECT DISTINCT FROM JOIN LEFT RIGHT INNER OUTER CROSS FULL ON WHERE GROUP BY HAVING ORDER LIMIT OFFSET UNION ALL CASE WHEN THEN ELSE END ASC DESC AND OR IS NOT NULL LIKE IN EXISTS USING RETURNS LANGUAGE BEGIN DECLARE SET RETURNING WITH CHECK OPTION').split(' '));
      const clauses = new Set(['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'UNION', 'RETURNING', 'BEGIN', 'DECLARE']);
      const joins = new Set(['JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'FULL JOIN', 'CROSS JOIN', 'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN']);
      let output = '', depth = 0, seenTopLevelSelect = false;
      const activeQueryDepths = new Set();
      const newLine = indent => {
        output = output.trimEnd();
        if (output && !output.endsWith('\n')) output += '\n';
        output += ' '.repeat(Math.max(0, indent) * 4);
      };
      const lineHasText = () => output.slice(output.lastIndexOf('\n') + 1).trim().length > 0;
      for (let tokenIndex = 0; tokenIndex < tokens.length; tokenIndex++) {
        const token = tokens[tokenIndex];
        const upper = token.kind === 'word' ? token.text.toUpperCase() : token.text;
        const next = tokens[tokenIndex + 1]?.kind === 'word' ? tokens[tokenIndex + 1].text.toUpperCase() : '';
        const afterNext = tokens[tokenIndex + 2]?.kind === 'word' ? tokens[tokenIndex + 2].text.toUpperCase() : '';
        let clause = upper, consumed = 0;
        if (upper === 'SELECT' && depth === 0) seenTopLevelSelect = true;
        if (upper === 'SELECT' && depth > 0) activeQueryDepths.add(depth);
        if ((upper === 'GROUP' || upper === 'ORDER') && next === 'BY') { clause += ' BY'; consumed = 1; }
        else if (['LEFT', 'RIGHT', 'FULL'].includes(upper) && next === 'OUTER' && afterNext === 'JOIN') { clause += ' OUTER JOIN'; consumed = 2; }
        else if (['LEFT', 'RIGHT', 'INNER', 'FULL', 'CROSS'].includes(upper) && next === 'JOIN') { clause += ' JOIN'; consumed = 1; }
        const inQuery = depth === 0 || activeQueryDepths.has(depth) || upper === 'SELECT';
        if (inQuery && (clauses.has(clause) || joins.has(clause) || (upper === 'ON' && lineHasText()))) newLine(depth === 0 ? 0 : depth);
        else if (inQuery && (depth > 0 || seenTopLevelSelect) && ['AND', 'OR'].includes(upper) && lineHasText()) newLine(depth + 1);

        if (token.text === ',') {
          output = output.trimEnd() + ',';
          if (depth === 0 || activeQueryDepths.has(depth)) newLine(depth + 1); else output += ' ';
        } else if (token.text === ';') {
          output = output.trimEnd() + ';'; newLine(0);
        } else if (token.text === '(') {
          if (token.leadingSpace && output && !/[\s.(]$/.test(output)) output += ' ';
          output += '('; depth++;
        } else if (token.text === ')') {
          activeQueryDepths.delete(depth);
          depth = Math.max(0, depth - 1); output = output.trimEnd() + ')';
        } else if (token.text === '.') {
          output = output.trimEnd() + '.';
        } else {
          const text = consumed ? clause : token.kind === 'word' && keywords.has(upper) ? upper : token.text;
          if (token.leadingSpace && output && !/[\s.(]$/.test(output)) output += ' ';
          output += text;
          if (token.kind === 'opaque' && (/^--/.test(token.text) || /^#/.test(token.text))) newLine(depth);
        }
        tokenIndex += consumed;
      }
      return output.trim();
    }

    function alterDefinitionSql(objectType, object) {
      const createSql = editableDefinitionSql(objectType, object);
      if (!createSql) return '';
      if (state.provider === 'SqlServer') {
        return createSql.replace(/(^|\n)(\s*)CREATE(?:\s+OR\s+ALTER)?\s+(VIEW|PROC(?:EDURE)?|FUNCTION)\b/i, '$1$2ALTER $3');
      }
      if (state.provider === 'MySql') {
        if (objectType === 'view') {
          if (/^\s*CREATE\s+OR\s+REPLACE\s+VIEW\b/i.test(createSql)) {
            return createSql.replace(/^(\s*)CREATE\s+OR\s+REPLACE\s+VIEW\b/i, '$1ALTER VIEW');
          }
          return createSql.replace(/^(\s*)CREATE\b/i, '$1ALTER');
        }
        const routineType = objectType === 'function' ? 'FUNCTION' : 'PROCEDURE';
        const qualifiedName = quoteSqlPath(object.schemaName ? `${object.schemaName}.${object.name}` : object.name);
        return `DROP ${routineType} IF EXISTS ${qualifiedName};\n${createSql}`;
      }
      // PostgreSQL replaces view and routine definitions through CREATE OR REPLACE.
      return createSql;
    }

    function renderEditableDefinition(section, objectType, object) {
      const createSql = editableDefinitionSql(objectType, object);
      const alterSql = alterDefinitionSql(objectType, object);
      const definition = document.createElement('pre');
      definition.className = 'result';
      definition.textContent = createSql || 'The provider did not return a definition.';
      section.append(definition);
      const edit = makeButton('Edit statement', 'secondary');
      edit.disabled = !state.config?.allowWriteOperations;
      edit.title = edit.disabled ? 'Enable AllowWriteOperations in server configuration to edit database definitions.' : '';
      section.append(edit);
      const openEditor = () => {
        const help = document.createElement('p');
        help.className = 'sql-help';
        help.textContent = state.provider === 'MySql' && objectType !== 'view'
          ? 'Edit the replacement statement. MySQL replaces stored routines with DROP followed by CREATE; those statements are separate and a failed CREATE can leave the routine missing.'
          : 'Edit the provider-specific ALTER or replacement statement. Parameter edits can be applied to its code before saving. The database validates the statement when it runs.';
        const tabs = document.createElement('div');
        tabs.className = 'definition-tabs';
        const panels = document.createElement('div');
        const createPanel = document.createElement('section');
        const createCode = document.createElement('textarea');
        createCode.className = 'definition-code';
        createCode.readOnly = true;
        createCode.spellcheck = false;
        createCode.value = formatDefinitionSql(createSql);
        createPanel.append(createCode);
        const alterPanel = document.createElement('section');
        const codeEditor = document.createElement('textarea');
        codeEditor.className = 'definition-code';
        codeEditor.spellcheck = false;
        const initialAlterCode = formatDefinitionSql(alterSql);
        codeEditor.value = initialAlterCode;
        alterPanel.append(codeEditor);

        const existingDefaults = routineParameterDefaults(createSql, objectType);
        let parameterRows = (object.parameters || []).map((parameter, index) => ({
          name: parameter.name || '',
          dataType: parameter.dataType || '',
          mode: String(parameter.mode || 'IN').toUpperCase(),
          defaultValue: existingDefaults[index] || ''
        }));
        const parameterPanel = document.createElement('section');
        const parameterTable = document.createElement('table');
        parameterTable.className = 'definition-parameters';
        const parameterHead = document.createElement('thead');
        const parameterHeader = document.createElement('tr');
        for (const label of ['#', 'Name', 'Mode', 'Data type', 'Default', '']) {
          const cell = document.createElement('th'); cell.textContent = label; parameterHeader.append(cell);
        }
        parameterHead.append(parameterHeader);
        const parameterBody = document.createElement('tbody');
        parameterTable.append(parameterHead, parameterBody);
        const parameterActions = document.createElement('div');
        parameterActions.className = 'builder-actions';
        const addParameter = makeButton('Add parameter', 'secondary');
        const applyParameters = makeButton('Update ALTER code');
        parameterActions.append(addParameter, applyParameters);
        parameterPanel.append(parameterTable, parameterActions);
        const parameterError = document.createElement('p');
        parameterError.className = 'status error';
        parameterError.hidden = true;
        parameterPanel.append(parameterError);

        function renderParameters() {
          parameterBody.replaceChildren();
          parameterRows.forEach((parameter, index) => {
            const row = document.createElement('tr');
            const number = document.createElement('td'); number.textContent = String(index + 1); row.append(number);
            const nameCell = document.createElement('td');
            const nameInput = document.createElement('input'); nameInput.value = parameter.name; nameInput.setAttribute('aria-label', 'Parameter name');
            nameInput.addEventListener('input', () => { parameter.name = nameInput.value; });
            nameCell.append(nameInput); row.append(nameCell);
            const modeCell = document.createElement('td');
            const modeSelect = document.createElement('select');
            for (const mode of ['IN', 'OUT', 'INOUT']) { const option = document.createElement('option'); option.value = mode; option.textContent = mode; modeSelect.append(option); }
            modeSelect.value = parameter.mode; modeSelect.addEventListener('change', () => { parameter.mode = modeSelect.value; });
            modeCell.append(modeSelect); row.append(modeCell);
            const typeCell = document.createElement('td');
            const typeInput = document.createElement('input'); typeInput.value = parameter.dataType; typeInput.setAttribute('aria-label', 'Parameter data type');
            typeInput.addEventListener('input', () => { parameter.dataType = typeInput.value; });
            typeCell.append(typeInput); row.append(typeCell);
            const defaultCell = document.createElement('td');
            const defaultInput = document.createElement('input'); defaultInput.value = parameter.defaultValue; defaultInput.placeholder = '(optional)'; defaultInput.setAttribute('aria-label', 'Parameter default expression');
            defaultInput.addEventListener('input', () => { parameter.defaultValue = defaultInput.value; });
            defaultCell.append(defaultInput); row.append(defaultCell);
            const actionCell = document.createElement('td');
            const remove = makeButton('Remove', 'secondary');
            remove.addEventListener('click', () => { parameterRows.splice(index, 1); renderParameters(); });
            actionCell.append(remove); row.append(actionCell);
            parameterBody.append(row);
          });
        }
        renderParameters();
        addParameter.addEventListener('click', () => {
          const index = parameterRows.length + 1;
          const defaultType = state.provider === 'SqlServer' ? 'nvarchar(255)' : state.provider === 'PostgreSql' ? 'text' : 'varchar(255)';
          parameterRows.push({ name: `p_parameter_${index}`, dataType: defaultType, mode: 'IN', defaultValue: '' });
          renderParameters();
        });
        applyParameters.addEventListener('click', () => {
          try {
            codeEditor.value = rewriteRoutineParameters(codeEditor.value, objectType, parameterRows);
            parameterError.hidden = true;
            codeEditor.dispatchEvent(new Event('input'));
            setStatus('Parameter list applied to ALTER code. Review the script before saving.', 'success');
          } catch (error) {
            parameterError.textContent = error.message;
            parameterError.hidden = false;
          }
        });

        if (objectType !== 'view') panels.append(parameterPanel);
        panels.append(createPanel, alterPanel);
        const tabSpecs = objectType === 'view'
          ? [['CREATE code', createPanel], ['ALTER code', alterPanel]]
          : [['Parameters', parameterPanel], ['CREATE code', createPanel], ['ALTER code', alterPanel]];
        const tabButtons = [];
        function activateDefinitionTab(panel) {
          for (const candidate of [parameterPanel, createPanel, alterPanel]) candidate.hidden = candidate !== panel;
          for (const [button, candidate] of tabButtons) button.classList.toggle('active', candidate === panel);
        }
        for (const [label, panel] of tabSpecs) {
          const tab = makeButton(label, 'secondary');
          tab.addEventListener('click', () => activateDefinitionTab(panel));
          tabs.append(tab);
          tabButtons.push([tab, panel]);
        }
        activateDefinitionTab(alterPanel);
        const footer = document.createElement('div');
        footer.className = 'structure-footer';
        const discard = makeButton('Cancel', 'secondary');
        const save = makeButton('Save', '');
        save.disabled = true;

        save.disabled = !codeEditor.value.trim() || (!object.isNew && codeEditor.value === initialAlterCode);
        codeEditor.addEventListener('input', () => {
          save.disabled = !codeEditor.value.trim() || (!object.isNew && codeEditor.value === initialAlterCode);
        });
        discard.addEventListener('click', () => {

          if (state.view) showViewDetails(state.database, state.view);
          else if (state.routine) showRoutineDetails(state.database, state.routine);
        });
        save.addEventListener('click', async () => {
          const connectionId = state.connection;
          const sessionId = state.activeWorkSessionId;

          let historyStarted = 0, historyDatabaseName = '', definitionSql = '';
          try {

            historyStarted = performance.now();
            historyDatabaseName = state.database.databaseName;
            definitionSql = codeEditor.value;
            const response = await api('/api/definition/apply', {
              connection: connectionId,
              databaseName: state.database.databaseName,
              objectType,
              schemaName: object.schemaName || '',
              objectName: object.viewName || object.name,
              specificName: object.specificName || null,
              sql: codeEditor.value
            });
            if (state.connection !== connectionId || state.activeWorkSessionId !== sessionId) return;
            recordExecutedQuery({
              connectionId, databaseName: historyDatabaseName,
              source: `Definition (${objectType})`,
              sql: definitionSql,
              response: { success: Boolean(response.success && response.applied), affectedRows: null, error: response.error || '' },
              durationMs: performance.now() - historyStarted
            });
            if (!response.success || !response.applied || !response.schema) {
              throw new Error(response.error || 'Could not save the definition.');
            }
            const connection = state.connections.find(item => item.connectionId === connectionId);
            const updatedDatabase = response.schema;
            if (connection?.schema?.databases) {
              const index = connection.schema.databases.findIndex(item => item.databaseName === updatedDatabase.databaseName);
              if (index >= 0) connection.schema.databases[index] = updatedDatabase;
            }
            if (state.connection === connectionId) {
              state.schema = connection?.schema || state.schema;
              state.database = updatedDatabase;
              renderTree();
              if (objectType === 'view') {
                state.view = updatedDatabase.views?.find(item => item.viewName === object.viewName) || null;
                if (state.view) showViewDetails(updatedDatabase, state.view);
              } else {
                const routines = [...(updatedDatabase.procedures || []), ...(updatedDatabase.functions || [])];
                state.routine = routines.find(item => item.specificName === object.specificName &&
                  item.routineType === object.routineType && item.schemaName === object.schemaName)
                  || routines.find(item => item.routineType === object.routineType && item.name === object.name)
                  || null;
                if (state.routine) showRoutineDetails(updatedDatabase, state.routine);
              }
              saveActiveConnectionState();
              saveActiveWorkSession();
            }
            persistConnectionSessions();
            setStatus(`Saved definition for ${object.viewName || `${object.schemaName}.${object.name}`}.`, 'success');
          } catch (error) {
            setStatus(error.message, 'error');
          } finally {
            if (save.isConnected) save.disabled = !codeEditor.value.trim() || codeEditor.value === initialAlterCode;
          }
        });
        footer.append(discard, save);
        edit.remove();
        definition.replaceWith(help, tabs, panels, footer);
      };
      if (state.config?.allowWriteOperations) {
        openEditor();
      } else {
        edit.addEventListener('click', openEditor);
      }
    }

    function rewriteRoutineParameters(sql, objectType, parameters) {
      if (objectType === 'view') throw new Error('Views do not support parameters.');
      let replacementPrefix = '';
      if (state.provider === 'MySql' && /^\s*DROP\s+/i.test(sql)) {
        const separator = sql.indexOf(';');
        if (separator < 0) throw new Error('The MySQL DROP statement must end with a semicolon before CREATE.');
        replacementPrefix = sql.slice(0, separator + 1) + '\n';
        sql = sql.slice(separator + 1);
      }
      const objectKeyword = objectType === 'function' ? /\bFUNCTION\b/i : /\b(?:PROCEDURE|PROC)\b/i;
      const keywordMatch = objectKeyword.exec(sql);
      if (!keywordMatch) throw new Error('Could not find the routine declaration in the CREATE code.');
      let nameStart = keywordMatch.index + keywordMatch[0].length;
      while (/\s/.test(sql[nameStart] || '')) nameStart++;
      let nameEnd = nameStart;
      let quote = '';
      while (nameEnd < sql.length) {
        const character = sql[nameEnd];
        if (quote) {
          if ((quote === ']' && character === ']') || (quote !== ']' && character === quote)) {
            if (sql[nameEnd + 1] === character) { nameEnd += 2; continue; }
            quote = '';
          }
          nameEnd++;
          continue;
        }
        if (character === '[' || character === '`' || character === '"') { quote = character === '[' ? ']' : character; nameEnd++; continue; }
        if (/\s|\(/.test(character)) break;
        nameEnd++;
      }
      if (nameEnd === nameStart) throw new Error('Could not read the routine name from the CREATE code.');
      let signatureStart = nameEnd;
      while (/\s/.test(sql[signatureStart] || '')) signatureStart++;
      const declarations = parameters.map(parameter => {
        if (!parameter.name.trim() || !parameter.dataType.trim()) throw new Error('Every parameter needs a name and data type.');
        const name = state.provider === 'SqlServer' && !parameter.name.trim().startsWith('@') ? `@${parameter.name.trim()}` : parameter.name.trim();
        const defaultValue = parameter.defaultValue?.trim();
        if (state.provider === 'SqlServer') return `${name} ${parameter.dataType.trim()}${defaultValue ? ` = ${defaultValue}` : ''}${parameter.mode === 'OUT' || parameter.mode === 'INOUT' ? ' OUTPUT' : ''}`;
        return `${parameter.mode} ${name} ${parameter.dataType.trim()}${defaultValue ? ` DEFAULT ${defaultValue}` : ''}`;
      });
      const rendered = declarations.join(', ');
      if (sql[signatureStart] === '(') {
        let depth = 0, close = -1, quoteChar = '';
        for (let index = signatureStart; index < sql.length; index++) {
          const character = sql[index];
          if (quoteChar) {
            if (character === quoteChar && sql[index + 1] === quoteChar) { index++; continue; }
            if (character === quoteChar) quoteChar = '';
            continue;
          }
          if (character === '\'' || character === '"' || character === '`') { quoteChar = character; continue; }
          if (character === '(') depth++;
          else if (character === ')' && --depth === 0) { close = index; break; }
        }
        if (close < 0) throw new Error('Could not find the end of the routine parameter list.');
        return replacementPrefix + sql.slice(0, signatureStart + 1) + rendered + sql.slice(close);
      }
      if (state.provider !== 'SqlServer' || objectType !== 'procedure') {
        throw new Error('Could not locate the routine parameter list in this CREATE statement.');
      }
      const remainder = sql.slice(signatureStart);
      const asMatch = /\bAS\b/i.exec(remainder);
      if (!asMatch) throw new Error('Could not find AS after the stored procedure parameters.');
      const withMatch = /\bWITH\b/i.exec(remainder.slice(0, asMatch.index));
      const options = withMatch ? remainder.slice(withMatch.index, asMatch.index) : '';
      return replacementPrefix + sql.slice(0, signatureStart) + (rendered ? `${rendered}\n` : '') + options + remainder.slice(asMatch.index);
    }

    function routineParameterDefaults(sql, objectType) {
      if (!sql || objectType === 'view') return [];
      const kind = objectType === 'function' ? /\bFUNCTION\b/i : /\b(?:PROCEDURE|PROC)\b/i;
      const match = kind.exec(sql);
      if (!match) return [];
      let nameStart = match.index + match[0].length;
      while (/\s/.test(sql[nameStart] || '')) nameStart++;
      let nameEnd = nameStart, quote = '';
      while (nameEnd < sql.length) {
        const character = sql[nameEnd];
        if (quote) {
          if (character === quote) {
            if (sql[nameEnd + 1] === character) { nameEnd += 2; continue; }
            quote = '';
          }
          nameEnd++;
          continue;
        }
        if (character === '[' || character === '`' || character === '"') { quote = character === '[' ? ']' : character; nameEnd++; continue; }
        if (/\s|\(/.test(character)) break;
        nameEnd++;
      }
      let start = nameEnd;
      while (/\s/.test(sql[start] || '')) start++;
      let declarations = '';
      if (sql[start] === '(') {
        let depth = 0, quoteChar = '';
        for (let index = start; index < sql.length; index++) {
          const character = sql[index];
          if (quoteChar) {
            if (character === quoteChar && sql[index + 1] === quoteChar) { index++; continue; }
            if (character === quoteChar) quoteChar = '';
            continue;
          }
          if (character === '\'' || character === '"' || character === '`') { quoteChar = character; continue; }
          if (character === '(') depth++;
          else if (character === ')' && --depth === 0) { declarations = sql.slice(start + 1, index); break; }
        }
      } else if (state.provider === 'SqlServer' && objectType === 'procedure') {
        const remainder = sql.slice(start);
        const asMatch = /\bAS\b/i.exec(remainder);
        if (asMatch) declarations = remainder.slice(0, asMatch.index);
      }
      const parts = [];
      let partStart = 0, depth = 0, quoteChar = '';
      for (let index = 0; index <= declarations.length; index++) {
        const character = declarations[index] || ',';
        if (quoteChar) {
          if (character === quoteChar && declarations[index + 1] === quoteChar) { index++; continue; }
          if (character === quoteChar) quoteChar = '';
          continue;
        }
        if (character === '\'' || character === '"' || character === '`') { quoteChar = character; continue; }
        if (character === '(') depth++;
        else if (character === ')') depth--;
        else if (character === ',' && depth === 0) { parts.push(declarations.slice(partStart, index)); partStart = index + 1; }
      }
      return parts.map(part => {
        const defaultMatch = /\bDEFAULT\s+([\s\S]+)$/i.exec(part) || /\s=\s*([\s\S]+)$/.exec(part);
        const value = defaultMatch?.[1]?.trim() || '';
        return state.provider === 'SqlServer' ? value.replace(/\s+(?:OUT|OUTPUT)\s*$/i, '') : value;
      });
    }

    async function showTableDetails(database, table) {
      if (!activeWorkSessionContextIsValid()) return;
      state.database = database;
      state.table = table;
      state.view = null;
      state.routine = null;
      updateTableDataButton();
      saveActiveConnectionState();
      const connectionId = state.connection;
      const workSessionId = state.activeWorkSessionId;
      workspace.hidden = false;
      document.getElementById('target-title').textContent = `${database.databaseName}.${table.tableName}`;
      document.getElementById('target-description').textContent = 'Table metadata from the selected database.';
      showMode('details');
      const content = document.getElementById('table-details-content');
      content.replaceChildren();
      const loading = document.createElement('p');
      loading.className = 'subtle';
      loading.textContent = 'Loading table metadata…';
      content.append(loading);
      setStatus(`Loading details for ${table.tableName}…`);
      try {
        const separator = table.tableName.lastIndexOf('.');
        const schemaName = state.provider === 'MySql' || separator < 0 ? null : table.tableName.slice(0, separator);
        const tableName = schemaName ? table.tableName.slice(separator + 1) : table.tableName;
        const response = await api('/api/table-details', {
          connection: connectionId,
          databaseName: database.databaseName,
          schemaName,
          tableName
        });
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        if (!response.success) throw new Error(response.error || 'Could not load table details.');
        renderTableDetails(response.schema, response.supportedColumnTypes || []);
        setStatus(`Loaded metadata for ${table.tableName}.`, 'success');
      } catch (error) {
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        content.replaceChildren();
        const message = document.createElement('p');
        message.className = 'status error';
        message.textContent = error.message;
        content.append(message);
        setStatus(error.message, 'error');
      }
    }

    function renderErDiagram(database) {
      const content = document.getElementById('er-diagram-content');
      if (state.diagramResizeObserver) state.diagramResizeObserver.disconnect();
      content.replaceChildren();

      if (!database.tables?.length) {
        const empty = document.createElement('p');
        empty.className = 'subtle';
        empty.textContent = 'This database has no tables to diagram.';
        content.append(empty);
        return;
      }

      const scroll = document.createElement('div');
      scroll.className = 'er-diagram-scroll';
      const canvas = document.createElement('div');
      canvas.className = 'er-diagram-canvas';
      const relationshipsSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      relationshipsSvg.classList.add('er-relationships');
      relationshipsSvg.setAttribute('aria-label', 'Straight foreign-key connectors point from foreign keys to referenced tables.');
      const definitions = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
      marker.setAttribute('id', 'er-arrowhead');
      marker.setAttribute('viewBox', '0 0 10 10');
      marker.setAttribute('refX', '9');
      marker.setAttribute('refY', '5');
      marker.setAttribute('markerWidth', '7');
      marker.setAttribute('markerHeight', '7');
      marker.setAttribute('orient', 'auto-start-reverse');
      const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      arrow.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
      arrow.setAttribute('fill', '#2459d3');
      marker.append(arrow);
      definitions.append(marker);
      relationshipsSvg.append(definitions);

      const tables = document.createElement('div');
      tables.className = 'er-diagram-tables';
      canvas.append(relationshipsSvg, tables);
      scroll.append(canvas);
      content.append(scroll);

      const tableByName = new Map();
      const tablesByLeafName = new Map();
      const tableElements = new Map();
      database.tables.forEach((table, index) => {
        const tableKey = table.tableName.toLocaleLowerCase();
        tableByName.set(tableKey, table);
        const leafName = table.tableName.split('.').pop().toLocaleLowerCase();
        const sameNameTables = tablesByLeafName.get(leafName) || [];
        sameNameTables.push(table);
        tablesByLeafName.set(leafName, sameNameTables);

        const card = document.createElement('article');
        card.className = 'er-table-card';
        card.id = `er-table-${index}`;
        const title = document.createElement('div');
        title.className = 'er-table-title';
        title.textContent = table.tableName;
        card.append(title);

        for (const column of table.columns || []) {
          const row = document.createElement('div');
          row.className = 'er-column';
          const name = document.createElement('span');
          name.className = 'er-column-name';
          name.textContent = column.columnName;
          if (column.isPrimaryKey) {
            const primaryKey = document.createElement('span');
            primaryKey.className = 'er-key';
            primaryKey.textContent = 'PK';
            name.append(primaryKey);
          }
          if (column.isForeignKey) {
            const foreignKey = document.createElement('span');
            foreignKey.className = 'er-key';
            foreignKey.textContent = 'FK';
            name.append(foreignKey);
          }
          const type = document.createElement('span');
          type.className = 'er-column-type';
          type.textContent = column.columnType || column.dataType || '';
          row.append(name, type);
          card.append(row);
        }
        tables.append(card);
        tableElements.set(tableKey, card);
      });

      const relationships = [];
      for (const source of database.tables) {
        for (const constraint of source.constraints || []) {
          if (!constraint.referencedTable || !constraint.type?.toLocaleUpperCase().includes('FOREIGN KEY')) continue;
          if (constraint.referencedDatabase && constraint.referencedDatabase.toLocaleLowerCase() !== database.databaseName.toLocaleLowerCase()) continue;
          const referencedName = constraint.referencedTable.toLocaleLowerCase();
          const exactTarget = tableByName.get(referencedName);
          const sameNameTables = tablesByLeafName.get(referencedName.split('.').pop()) || [];
          const target = exactTarget || (sameNameTables.length === 1 ? sameNameTables[0] : null);
          const sourceElement = tableElements.get(source.tableName.toLocaleLowerCase());
          const targetElement = target ? tableElements.get(target.tableName.toLocaleLowerCase()) : null;
          if (sourceElement && targetElement) relationships.push({ source: sourceElement, target: targetElement, constraint });
        }
      }

      const drawRelationships = () => {
        const width = Math.max(canvas.clientWidth, tables.scrollWidth);
        const height = Math.max(canvas.clientHeight, tables.scrollHeight);
        relationshipsSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        relationshipsSvg.replaceChildren(definitions);
        const bounds = canvas.getBoundingClientRect();

        for (const relationship of relationships) {
          const source = relationship.source.getBoundingClientRect();
          const target = relationship.target.getBoundingClientRect();
          const sameTable = relationship.source === relationship.target;
          let x1;
          let y1;
          let x2;
          let y2;
          if (sameTable) {
            x1 = source.right - bounds.left;
            y1 = source.top + 16 - bounds.top;
            x2 = source.right - bounds.left;
            y2 = source.top + 46 - bounds.top;
          } else {
            const sourceCenterX = source.left + source.width / 2;
            const sourceCenterY = source.top + source.height / 2;
            const targetCenterX = target.left + target.width / 2;
            const targetCenterY = target.top + target.height / 2;
            const horizontal = Math.abs(targetCenterX - sourceCenterX) >= Math.abs(targetCenterY - sourceCenterY);
            if (horizontal) {
              const sourceOnLeft = sourceCenterX <= targetCenterX;
              x1 = (sourceOnLeft ? source.right : source.left) - bounds.left;
              y1 = sourceCenterY - bounds.top;
              x2 = (sourceOnLeft ? target.left : target.right) - bounds.left;
              y2 = targetCenterY - bounds.top;
            } else {
              const sourceAbove = sourceCenterY <= targetCenterY;
              x1 = sourceCenterX - bounds.left;
              y1 = (sourceAbove ? source.bottom : source.top) - bounds.top;
              x2 = targetCenterX - bounds.left;
              y2 = (sourceAbove ? target.top : target.bottom) - bounds.top;
            }
          }

          const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          line.setAttribute('x1', String(x1));
          line.setAttribute('y1', String(y1));
          line.setAttribute('x2', String(x2));
          line.setAttribute('y2', String(y2));
          const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
          title.textContent = `${relationship.constraint.name}: ${relationship.source.querySelector('.er-table-title').textContent}.${(relationship.constraint.columns || []).join(', ')} references ${relationship.target.querySelector('.er-table-title').textContent}.${(relationship.constraint.referencedColumns || []).join(', ')}`;
          line.append(title);
          relationshipsSvg.append(line);
        }
      };

      state.diagramResizeObserver = new ResizeObserver(() => requestAnimationFrame(drawRelationships));
      state.diagramResizeObserver.observe(canvas);
      state.diagramResizeObserver.observe(tables);
      requestAnimationFrame(drawRelationships);
    }

    async function showErDiagram(database) {
      if (!activeWorkSessionContextIsValid()) return;
      state.database = database;
      state.table = database.tables?.[0] || null;
      saveActiveConnectionState();
      const databaseNode = Array.from(tree.querySelectorAll('details[data-connection-id][data-database-name]'))
        .find(node => node.dataset.connectionId === state.connection && node.dataset.databaseName === database.databaseName);
      if (databaseNode) {
        databaseNode.open = true;
        databaseNode.parentElement.open = true;
      }
      const connectionId = state.connection;
      const workSessionId = state.activeWorkSessionId;
      workspace.hidden = false;
      document.getElementById('er-diagram-mode').hidden = false;
      document.getElementById('target-title').textContent = `${database.databaseName} · ER Diagram`;
      document.getElementById('target-description').textContent = 'Tables and declared foreign-key relationships in this database.';
      showMode('diagram');
      const content = document.getElementById('er-diagram-content');
      const loading = document.createElement('p');
      loading.className = 'subtle';
      loading.textContent = 'Loading database relationships…';
      content.replaceChildren(loading);
      setStatus(`Loading ER diagram for ${database.databaseName}…`);
      try {
        const response = await api('/api/er-diagram', {
          connection: connectionId,
          databaseName: database.databaseName
        });
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        if (!response.success) throw new Error(response.error || 'Could not load the ER diagram.');
        renderErDiagram(response.schema);
        setStatus(`Loaded ER diagram for ${database.databaseName}.`, 'success');
      } catch (error) {
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        content.replaceChildren();
        const message = document.createElement('p');
        message.className = 'status error';
        message.textContent = error.message;
        content.append(message);
        setStatus(error.message, 'error');
      }
    }

    function makeButton(text, className = 'tree-item', onClick = null) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      button.textContent = text;
      if (onClick) button.addEventListener('click', onClick);
      return button;
    }

    function makeDatabaseMenu(connectionId, databaseName) {
      const menu = document.createElement('details');
      menu.className = 'database-menu';
      const summary = document.createElement('summary');
      summary.textContent = '⋮';
      summary.setAttribute('aria-label', `Options for ${databaseName}`);
      summary.title = 'Database options';
      menu.append(summary);
      const items = document.createElement('div');
      items.className = 'database-menu-items';
      items.setAttribute('role', 'menu');
      menu.addEventListener('toggle', () => {
        if (!menu.open) return;
        requestAnimationFrame(() => {
          if (!menu.open || !menu.isConnected) return;
          const anchor = summary.getBoundingClientRect();
          const bounds = items.getBoundingClientRect();
          const top = Math.max(8, Math.min(anchor.bottom + 3, window.innerHeight - bounds.height - 8));
          const left = Math.max(8, Math.min(anchor.right - bounds.width, window.innerWidth - bounds.width - 8));
          items.style.top = `${top}px`;
          items.style.left = `${left}px`;
        });
      });
      const createSession = makeButton('Create session', 'server-menu-item');
      createSession.setAttribute('role', 'menuitem');
      createSession.addEventListener('click', event => {
        event.stopPropagation();
        menu.open = false;
        createDatabaseWorkSession(connectionId, databaseName);
      });
      items.append(createSession);
      menu.append(items);
      return menu;
    }

    function tableHasPendingChanges() {
      return tableDataState.entries.some(entry => entry.isNew || Object.keys(entry.pending || {}).length > 0 || entry.selectedForDelete);
    }

    function updateTableDataButton() {
      const button = workspace.querySelector('#table-data-mode');
      if (button) {
        const isBaseTable = state.table && !state.view && !state.routine &&
          (!state.table.tableType || state.table.tableType.toUpperCase().includes('TABLE'));
        button.hidden = !isBaseTable;
      }
      const detailsBtn = workspace.querySelector('#table-details-mode');
      if (detailsBtn) {
        detailsBtn.hidden = !(state.table || state.view || state.routine);
      }
    }

    function selectTable(database, table, button) {



      if (state.database?.databaseName !== database.databaseName || state.table?.tableName !== table.tableName) {
        clearCrudRows();
        clearOperationResult();
        tableDataState = createTableDataState();
        const session = state.workSessions.find(item => item.id === state.activeWorkSessionId);
        if (session) session.tableDataState = tableDataState;
      }
      if (state.selectedButton) state.selectedButton.classList.remove('selected');
      state.selectedButton = button;
      if (button) button.classList.add('selected');
      state.database = database;
      state.table = table;
      state.view = null;
      state.routine = null;
      updateTableDataButton();
      saveActiveConnectionState();
      document.getElementById('target-title').textContent = `${database.databaseName}.${table.tableName}`;
      document.getElementById('target-description').textContent = `${table.columns.length} columns · ${table.tableType || 'table'} · SQL mode supports joins and subqueries.`;
      workspace.hidden = false;
      const sqlText = getSqlEditorValue();
      if (!sqlText.trim() || sqlText === state.prefilledSql) {
        const limitClause = state.provider === 'SqlServer'
          ? 'ORDER BY (SELECT 1)\nOFFSET 0 ROWS FETCH NEXT 100 ROWS ONLY'
          : 'LIMIT 100';
        state.prefilledSql = `SELECT *\nFROM ${quoteSqlPath(table.tableName)}\n${limitClause}`;
        setSqlEditorValue(state.prefilledSql);
        const activeTab = getActiveQueryTab();
        if (activeTab) {
          activeTab.sql = state.prefilledSql;
          activeTab.prefilledSql = state.prefilledSql;
          renderQueryTabs(workspace);
        }
      }
      renderBuilder();
      showMode('builder');
      updateOperationFields();
    }

    const treeIcons = {
      server: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="2.5" width="12" height="4.5" rx="1"/><rect x="2" y="9" width="12" height="4.5" rx="1"/><circle cx="4.5" cy="4.75" r=".6" fill="currentColor"/><circle cx="4.5" cy="11.25" r=".6" fill="currentColor"/></svg>',
      db: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><ellipse cx="8" cy="4" rx="5" ry="2"/><path d="M3 4v8c0 1.1 2.24 2 5 2s5-.9 5-2V4"/><path d="M3 8c0 1.1 2.24 2 5 2s5-.9 5-2"/></svg>',
      folder: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M1.5 3.5A1.5 1.5 0 0 1 3 2h3.1l1.4 1.5H13A1.5 1.5 0 0 1 14.5 5v7.5A1.5 1.5 0 0 1 13 14H3a1.5 1.5 0 0 1-1.5-1.5v-9z" opacity=".88"/></svg>',
      table: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><rect x="2" y="2.5" width="12" height="11" rx="1.2"/><path d="M2 6h12M6.5 6v7.5"/></svg>',
      view: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><path d="M1.5 8s2.4-4 6.5-4 6.5 4 6.5 4-2.4 4-6.5 4-6.5-4-6.5-4z"/><circle cx="8" cy="8" r="1.8"/></svg>',
      routine: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9 3.5 7 12.5"/></svg>',
      diagram: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><rect x="1.8" y="2" width="4.5" height="3.8" rx=".8"/><rect x="9.7" y="2" width="4.5" height="3.8" rx=".8"/><rect x="5.75" y="10.2" width="4.5" height="3.8" rx=".8"/><path d="M6.3 3.9h3.4M8 5.8v4.4"/></svg>',
      column: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><path d="M4 3v10M8 5h5M8 8h4M8 11h5"/></svg>',
      info: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><circle cx="8" cy="8" r="5.5"/><path d="M8 7.2v3.6M8 5.2v.2"/></svg>'
    };

    function makeTreeIcon(kind) {
      const span = document.createElement('span');
      span.className = `tree-icon ${kind}`;
      span.setAttribute('aria-hidden', 'true');
      span.innerHTML = treeIcons[kind] || '';
      return span;
    }

    function populateTreeSummary(summary, iconKind, label, { count = null, pill = null } = {}) {
      summary.replaceChildren(makeTreeIcon(iconKind));
      const name = document.createElement('span');
      name.className = 'tree-name';
      name.textContent = label;
      summary.append(name);
      if (pill) {
        const badge = document.createElement('span');
        badge.className = 'tree-provider-pill';
        badge.textContent = pill;
        summary.append(badge);
      } else if (count !== null && count !== undefined) {
        const badge = document.createElement('span');
        badge.className = 'tree-count';
        badge.textContent = String(count);
        summary.append(badge);
      }
    }

    function makeTreeActionButton(iconKind, label, onClick = null, extraClass = '') {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `tree-item${extraClass ? ` ${extraClass}` : ''}`;
      button.append(makeTreeIcon(iconKind));
      const name = document.createElement('span');
      name.className = 'tree-name';
      name.textContent = label;
      button.append(name);
      if (onClick) button.addEventListener('click', onClick);
      return button;
    }

    function makeColumnTreeRow(column) {
      const row = document.createElement('div');
      row.className = 'tree-item muted';
      const typeText = column.columnType || column.dataType || '';
      row.title = `${column.columnName} · ${typeText}${column.isPrimaryKey ? ' (Primary Key)' : ''}`;
      row.append(makeTreeIcon('column'));
      const name = document.createElement('span');
      name.className = 'tree-name';
      name.textContent = column.columnName;
      row.append(name);
      if (column.isPrimaryKey) {
        const pk = document.createElement('span');
        pk.className = 'tree-badge';
        pk.textContent = 'PK';
        row.append(pk);
      }
      if (typeText) {
        const meta = document.createElement('span');
        meta.className = 'tree-meta';
        meta.textContent = typeText;
        row.append(meta);
      }
      return row;
    }

    function createViewsGroup(views, onViewSelected = null, openByDefault = false) {
      const group = document.createElement('details');
      group.className = 'views-group';
      group.open = openByDefault;
      const summary = document.createElement('summary');
      summary.className = 'tree-label';
      populateTreeSummary(summary, 'folder', 'Views', { count: views.length });
      group.append(summary);
      for (const view of views) {
        const item = onViewSelected
          ? makeTreeActionButton('view', view.viewName, () => onViewSelected(view))
          : makeTreeActionButton('view', view.viewName, null, 'muted');
        group.append(item);
      }
      return group;
    }

    function createRoutineGroup(title, routines, onRoutineSelected, openByDefault = false, onNewRoutine = null) {
      if (!routines?.length && !onNewRoutine) return null;
      const group = document.createElement('details');
      group.open = openByDefault;
      const summary = document.createElement('summary');
      summary.className = 'tree-label';
      populateTreeSummary(summary, 'folder', title, { count: routines?.length || 0 });
      group.append(summary);
      if (onNewRoutine) {
        const addLabel = title === 'Functions' ? '+ New function' : '+ New stored procedure';
        group.append(makeTreeActionButton('add', addLabel, onNewRoutine));
      }
      for (const routine of routines || []) {
        group.append(makeTreeActionButton('routine', `${routine.schemaName}.${routine.name}`, () => onRoutineSelected(routine)));
      }
      return group;
    }

    function createTriggersGroup(triggers, onTriggerSelected, onNewTrigger, openByDefault = false) {
      const group = document.createElement('details');
      group.open = openByDefault;
      const summary = document.createElement('summary');
      summary.className = 'tree-label';
      populateTreeSummary(summary, 'folder', 'Triggers', { count: triggers?.length || 0 });
      group.append(summary);
      group.append(makeTreeActionButton('add', '+ New trigger', onNewTrigger));
      for (const trigger of triggers || []) {
        const btn = makeTreeActionButton('routine', trigger.name, () => onTriggerSelected(trigger));
        btn.title = `${trigger.timing} ${trigger.event} ON ${trigger.tableName}`;
        group.append(btn);
      }
      return group;
    }

    function renderSingleServerTree(server) {
      tree.replaceChildren();
      const root = document.createElement('details');
      root.open = true;
      const rootSummary = document.createElement('summary');
      rootSummary.textContent = `${server.serverName || 'Database server'} · ${server.serverVersion || 'version unknown'}`;
      root.append(rootSummary);

      for (const database of server.databases || []) {
        const databaseNode = document.createElement('details');
        const databaseSummary = document.createElement('summary');
        databaseSummary.textContent = database.databaseName;
        databaseNode.append(databaseSummary);
        const requireSession = () => setStatus(`Use the database menu to create a session for ${database.databaseName}.`);
        const diagramButton = makeButton('ER Diagram', 'tree-item', requireSession);
        databaseNode.append(diagramButton);

        const tablesGroup = document.createElement('details');
        tablesGroup.className = 'tables-group';
        const tablesHeading = document.createElement('summary');
        tablesHeading.className = 'tree-label';
        tablesHeading.textContent = 'Tables';
        tablesGroup.append(tablesHeading);
        databaseNode.append(tablesGroup);
        for (const table of database.tables || []) {
          const tableNode = document.createElement('details');
          const summary = document.createElement('summary');
          summary.textContent = table.tableName;
          summary.addEventListener('click', event => {
            event.preventDefault();
            tableNode.open = !tableNode.open;
            requireSession();
          });
          tableNode.append(summary);
          const detailsButton = makeButton('Table details', 'tree-item');
          detailsButton.addEventListener('click', requireSession);
          tableNode.append(detailsButton);
          const columns = document.createElement('div');
          for (const column of table.columns || []) {
            columns.append(makeButton(`${column.columnName}  ·  ${column.columnType || column.dataType}`, 'tree-item muted'));
          }
          tableNode.append(columns);
          tablesGroup.append(tableNode);
        }

        if ((database.views || []).length) {
          databaseNode.append(createViewsGroup(database.views));
        }
        root.append(databaseNode);
      }
      tree.append(root);
      if (!server.databases?.length) {
        const empty = document.createElement('p');
        empty.className = 'subtle';
        empty.textContent = 'No databases returned. Check the connection and permissions.';
        tree.append(empty);
      }
    }

    async function selectDatabaseInConnection(connectionId, databaseName) {
      const connection = state.connections.find(item => item.connectionId === connectionId);
      if (connection && !connection.schema) {
        await refreshConnection(connectionId);
        const loadedDatabase = tree.querySelector(`details[data-connection-id="${CSS.escape(connectionId)}"][data-database-name="${CSS.escape(databaseName)}"]`);
        if (loadedDatabase) {
          loadedDatabase.open = true;
          loadedDatabase.parentElement.open = true;
        }
      }
      await ensureWorkSessionFor(connectionId, databaseName);
      const active = getActiveWorkSession();
      if (active && !active.tableName && !active.viewName && !active.routineKey) {
        showMode('db');
        loadDatabaseOverview();
      }
    }

    async function selectTableInConnection(connectionId, databaseName, tableName, details = false) {
      const session = await ensureWorkSessionFor(connectionId, databaseName);
      if (!session) return;
      const switchingConnection = state.connection !== connectionId;
      if (state.connection !== connectionId) await activateConnection(connectionId);
      if (state.connection !== connectionId) return;
      const database = state.schema?.databases?.find(item => item.databaseName === databaseName);
      const table = database?.tables?.find(item => item.tableName === tableName);
      if (!database || !table) return;
      if (details) {
        await showTableDetails(database, table);
        return;
      }
      const summary = Array.from(tree.querySelectorAll('summary[data-table-name]'))
        .find(item => item.dataset.connectionId === connectionId &&
          item.dataset.databaseName === databaseName && item.dataset.tableName === tableName);
      if (switchingConnection && summary) {
        summary.parentElement.open = true;
        summary.parentElement.parentElement.open = true;
        summary.parentElement.parentElement.parentElement.open = true;
      }
      selectTable(database, table, summary || null);
    }

    async function selectViewInConnection(connectionId, databaseName, viewName) {
      const session = await ensureWorkSessionFor(connectionId, databaseName);
      if (!session) return;
      if (state.connection !== connectionId) await activateConnection(connectionId);
      if (state.connection !== connectionId || !activeWorkSessionContextIsValid()) return;
      const database = state.schema?.databases?.find(item => item.databaseName === databaseName);
      const view = database?.views?.find(item => item.viewName === viewName);
      if (database && view) showViewDetails(database, view);
    }

    async function selectRoutineInConnection(connectionId, databaseName, routine) {
      const session = await ensureWorkSessionFor(connectionId, databaseName);
      if (!session) return;
      if (state.connection !== connectionId) await activateConnection(connectionId);
      if (state.connection !== connectionId || !activeWorkSessionContextIsValid()) return;
      const database = state.schema?.databases?.find(item => item.databaseName === databaseName);
      if (database) showRoutineDetails(database, routine);
    }

    async function openNewRoutineInConnection(connectionId, databaseName, routineType) {
      const session = await ensureWorkSessionFor(connectionId, databaseName);
      if (!session) return;
      if (state.connection !== connectionId) await activateConnection(connectionId);
      if (state.connection !== connectionId || !activeWorkSessionContextIsValid()) return;
      const database = state.schema?.databases?.find(item => item.databaseName === databaseName);
      if (database) showRoutineDetails(database, buildNewRoutineTemplate(database, routineType));
    }

    async function openNewTableInConnection(connectionId, databaseName) {
      const session = await ensureWorkSessionFor(connectionId, databaseName);
      if (!session) return;
      if (state.connection !== connectionId) await activateConnection(connectionId);
      if (state.connection !== connectionId || !activeWorkSessionContextIsValid()) return;
      const database = state.schema?.databases?.find(item => item.databaseName === databaseName);
      if (database) showNewTableBuilder(database);
    }

    async function selectTriggerInConnection(connectionId, databaseName, trigger, isNew = false) {
      const session = await ensureWorkSessionFor(connectionId, databaseName);
      if (!session) return;
      if (state.connection !== connectionId) await activateConnection(connectionId);
      if (state.connection !== connectionId || !activeWorkSessionContextIsValid()) return;
      const database = state.schema?.databases?.find(item => item.databaseName === databaseName);
      if (database) showTriggerDetails(database, trigger, isNew);
    }

    async function showDiagramInConnection(connectionId, databaseName) {
      const session = await ensureWorkSessionFor(connectionId, databaseName);
      if (!session) return;
      if (state.connection !== connectionId) await activateConnection(connectionId);
      if (state.connection !== connectionId) return;
      const database = state.schema?.databases?.find(item => item.databaseName === databaseName);
      if (database) await showErDiagram(database);
    }

    function renderTree() {
      tree.replaceChildren();
      if (!state.connections.length) {
        const empty = document.createElement('p');
        empty.className = 'subtle';
        empty.textContent = 'Add a server to browse its databases and tables.';
        tree.append(empty);
        return;
      }

      const filter = (document.getElementById('tree-filter')?.value || '').trim().toLowerCase();
      let matchedAny = false;

      for (const connection of state.connections) {
        const serverNode = document.createElement('details');
        serverNode.className = `server-node${connection.connectionId === state.activeConnectionId ? ' active' : ''}`;
        serverNode.open = Boolean(filter) || (connection.expanded ?? connection.connectionId === state.activeConnectionId);
        serverNode.addEventListener('toggle', () => {
          if (!filter) {
            connection.expanded = serverNode.open;
            persistConnectionSessions();
          }
        });
        const serverSummary = document.createElement('summary');
        serverSummary.dataset.connectionId = connection.connectionId;
        populateTreeSummary(serverSummary, 'server', connection.serverName, { pill: connection.provider });
        serverSummary.title = `${connection.serverName} · ${connection.provider}`;
        serverSummary.addEventListener('click', () => {
          const activeSession = state.workSessions.find(item => item.id === state.activeWorkSessionId);
          if ((!activeSession || activeSession.connectionId === connection.connectionId) &&
            connection.connectionId !== state.activeConnectionId) activateConnection(connection.connectionId);
        });
        serverNode.append(serverSummary);
        const serverMenu = document.createElement('details');
        serverMenu.className = 'server-menu';
        const serverMenuSummary = document.createElement('summary');
        serverMenuSummary.textContent = '⋮';
        serverMenuSummary.setAttribute('aria-label', `Options for ${connection.serverName}`);
        serverMenuSummary.title = 'Server options';
        serverMenu.append(serverMenuSummary);
        const serverMenuItems = document.createElement('div');
        serverMenuItems.className = 'server-menu-items';
        serverMenuItems.setAttribute('role', 'menu');
        serverMenu.addEventListener('toggle', () => {
          if (!serverMenu.open) return;
          requestAnimationFrame(() => {
            if (!serverMenu.open || !serverMenu.isConnected) return;
            const anchor = serverMenuSummary.getBoundingClientRect();
            const menu = serverMenuItems.getBoundingClientRect();
            const top = Math.max(8, Math.min(anchor.bottom + 3, window.innerHeight - menu.height - 8));
            const left = Math.max(8, Math.min(anchor.right - menu.width, window.innerWidth - menu.width - 8));
            serverMenuItems.style.top = `${top}px`;
            serverMenuItems.style.left = `${left}px`;
          });
        });
        const addServerMenuItem = (label, className, action) => {
          const item = makeButton(label, `server-menu-item${className ? ` ${className}` : ''}`);
          item.setAttribute('role', 'menuitem');
          item.addEventListener('click', event => {
            event.stopPropagation();
            serverMenu.open = false;
            action(event);
          });
          serverMenuItems.append(item);
        };
        addServerMenuItem('Host statistics', '', () => {
          activateConnection(connection.connectionId).then(() => {
            showMode('server');
            loadServerStats();
          });
        });
        addServerMenuItem('Refresh', '', () => refreshConnection(connection.connectionId));
        addServerMenuItem('Edit config', '', () => editConnection(connection.connectionId));
        addServerMenuItem('Disconnect', 'disconnect', event => closeConnection(connection.connectionId, event));
        serverMenu.append(serverMenuItems);
        serverNode.append(serverMenu);

        const databases = connection.schema?.databases;
        if (databases?.length) {
          let serverHasMatch = false;
          for (const database of databases) {
            const dbMatches = !filter || database.databaseName.toLowerCase().includes(filter);
            const allTables = database.tables || [];
            const matchingTables = !filter || dbMatches
              ? allTables
              : allTables.filter(table =>
                table.tableName.toLowerCase().includes(filter) ||
                (table.columns || []).some(column => column.columnName.toLowerCase().includes(filter)));
            const allViews = database.views || [];
            const matchingViews = !filter || dbMatches
              ? allViews
              : allViews.filter(view => view.viewName.toLowerCase().includes(filter));
            const allProcedures = database.procedures || [];
            const matchingProcedures = !filter || dbMatches
              ? allProcedures
              : allProcedures.filter(r => `${r.schemaName}.${r.name}`.toLowerCase().includes(filter));
            const allFunctions = database.functions || [];
            const matchingFunctions = !filter || dbMatches
              ? allFunctions
              : allFunctions.filter(r => `${r.schemaName}.${r.name}`.toLowerCase().includes(filter));
            const allTriggers = database.triggers || [];
            const matchingTriggers = !filter || dbMatches
              ? allTriggers
              : allTriggers.filter(t => `${t.name} ${t.tableName}`.toLowerCase().includes(filter));

            const hasObjectMatches = matchingTables.length || matchingViews.length || matchingProcedures.length || matchingFunctions.length || matchingTriggers.length;
            if (filter && !dbMatches && !hasObjectMatches) continue;
            serverHasMatch = true;
            matchedAny = true;

            const databaseNode = document.createElement('details');
            databaseNode.className = 'database-node';
            databaseNode.dataset.connectionId = connection.connectionId;
            databaseNode.dataset.databaseName = database.databaseName;
            databaseNode.open = Boolean(filter) || (connection.connectionId === state.activeConnectionId &&
              database.databaseName === connection.databaseName);
            const databaseSummary = document.createElement('summary');
            populateTreeSummary(databaseSummary, 'db', database.databaseName, { count: allTables.length });
            databaseSummary.title = database.databaseName;
            databaseSummary.addEventListener('click', () => {
              requestAnimationFrame(() => {
                if (databaseNode.open) selectDatabaseInConnection(connection.connectionId, database.databaseName);
              });
            });
            databaseNode.append(databaseSummary);
            databaseNode.append(makeDatabaseMenu(connection.connectionId, database.databaseName));
            databaseNode.append(makeTreeActionButton('diagram', 'ER Diagram', () =>
              showDiagramInConnection(connection.connectionId, database.databaseName)));

            const tablesGroup = document.createElement('details');
            tablesGroup.className = 'tables-group';
            tablesGroup.open = Boolean(filter && matchingTables.length) ||
              (connection.connectionId === state.activeConnectionId && database.databaseName === connection.databaseName);
            const tablesHeading = document.createElement('summary');
            tablesHeading.className = 'tree-label';
            populateTreeSummary(tablesHeading, 'folder', 'Tables', { count: matchingTables.length });
            tablesGroup.append(tablesHeading);
            tablesGroup.append(makeTreeActionButton('add', '+ New table', () =>
              openNewTableInConnection(connection.connectionId, database.databaseName)));
            databaseNode.append(tablesGroup);
            for (const table of matchingTables) {
              const columnMatched = Boolean(filter && !table.tableName.toLowerCase().includes(filter) &&
                (table.columns || []).some(column => column.columnName.toLowerCase().includes(filter)));
              const tableNode = document.createElement('details');
              tableNode.open = columnMatched || (connection.connectionId === state.activeConnectionId &&
                database.databaseName === connection.databaseName && table.tableName === connection.tableName);
              const summary = document.createElement('summary');
              summary.dataset.connectionId = connection.connectionId;
              summary.dataset.databaseName = database.databaseName;
              summary.dataset.tableName = table.tableName;
              populateTreeSummary(summary, 'table', table.tableName, { count: (table.columns || []).length });
              summary.title = `${table.tableName} (${(table.columns || []).length} columns)`;
              if (tableNode.open && !columnMatched) {
                summary.classList.add('selected');
                state.selectedButton = summary;
              }
              summary.addEventListener('click', event => {
                event.preventDefault();
                tableNode.open = !tableNode.open;
                selectTableInConnection(connection.connectionId, database.databaseName, table.tableName);
              });
              tableNode.append(summary);
              tableNode.append(makeTreeActionButton('info', 'Table details', () =>
                selectTableInConnection(connection.connectionId, database.databaseName, table.tableName, true)));
              const columns = document.createElement('div');
              columns.className = 'tree-columns';
              for (const column of table.columns || []) {
                columns.append(makeColumnTreeRow(column));
              }
              tableNode.append(columns);
              tablesGroup.append(tableNode);
            }

            if (matchingViews.length) {
              databaseNode.append(createViewsGroup(matchingViews, view =>
                selectViewInConnection(connection.connectionId, database.databaseName, view.viewName), Boolean(filter)));
            }
            if (!filter || matchingProcedures.length || dbMatches) {
              const proceduresGroup = createRoutineGroup('Stored Procedures', matchingProcedures,
                routine => selectRoutineInConnection(connection.connectionId, database.databaseName, routine),
                Boolean(filter && matchingProcedures.length),
                () => openNewRoutineInConnection(connection.connectionId, database.databaseName, 'PROCEDURE'));
              if (proceduresGroup) databaseNode.append(proceduresGroup);
            }
            if (!filter || matchingFunctions.length || dbMatches) {
              const functionsGroup = createRoutineGroup('Functions', matchingFunctions,
                routine => selectRoutineInConnection(connection.connectionId, database.databaseName, routine),
                Boolean(filter && matchingFunctions.length),
                () => openNewRoutineInConnection(connection.connectionId, database.databaseName, 'FUNCTION'));
              if (functionsGroup) databaseNode.append(functionsGroup);
            }
            if (!filter || matchingTriggers.length || dbMatches) {
              const triggersGroup = createTriggersGroup(
                matchingTriggers,
                trigger => selectTriggerInConnection(connection.connectionId, database.databaseName, trigger, false),
                () => selectTriggerInConnection(connection.connectionId, database.databaseName, null, true),
                Boolean(filter && matchingTriggers.length));
              databaseNode.append(triggersGroup);
            }
            serverNode.append(databaseNode);
          }
          if (filter && !serverHasMatch) continue;
        } else if (connection.databaseNames?.length) {
          const matchingNames = filter
            ? connection.databaseNames.filter(name => name.toLowerCase().includes(filter))
            : connection.databaseNames;
          if (filter && !matchingNames.length) continue;
          matchedAny = true;
          for (const databaseName of matchingNames) {
            const databaseNode = document.createElement('details');
            const databaseSummary = document.createElement('summary');
            populateTreeSummary(databaseSummary, 'db', databaseName);
            databaseSummary.addEventListener('click', () => {
              requestAnimationFrame(() => {
                if (databaseNode.open) selectDatabaseInConnection(connection.connectionId, databaseName);
              });
            });
            databaseNode.append(databaseSummary);
            const hint = document.createElement('div');
            hint.className = 'tree-item muted';
            hint.textContent = 'Select to load tables';
            databaseNode.append(hint);
            serverNode.append(databaseNode);
          }
        } else {
          matchedAny = true;
          serverNode.append(makeTreeActionButton('db', 'Load databases', () => activateConnection(connection.connectionId)));
        }
        tree.append(serverNode);
      }

      if (filter && !matchedAny) {
        const empty = document.createElement('p');
        empty.className = 'subtle';
        empty.style.padding = '8px 6px';
        empty.textContent = 'No matching databases, tables, views, or columns.';
        tree.append(empty);
      }
    }

    async function refreshSchema() {
      if (!state.connection) {
        setStatus('Select a database connection first.', 'error');
        return;
      }
      await refreshConnection(state.connection, document.getElementById('refresh'));
    }

    async function refreshConnection(connectionId, button = null) {
      const connection = state.connections.find(item => item.connectionId === connectionId);
      if (!connection) return;
      const isIconButton = Boolean(button?.querySelector('svg'));
      const buttonText = !isIconButton ? button?.textContent : null;
      if (button) {
        button.disabled = true;
        if (isIconButton) button.classList.add('spinning');
        else button.textContent = 'Refreshing…';
      }
      setStatus(`Refreshing ${connection.serverName} (${connection.provider})…`);
      try {
        const response = await api('/api/execute', {
          operation: 'Refresh',
          connection: connectionId
        });
        if (!response.success) throw new Error(response.error || 'Schema refresh failed.');
        if (!state.connections.some(item => item.connectionId === connectionId)) return;
        connection.schema = response.schema;
        connection.databaseNames = response.schema?.databases?.map(database => database.databaseName) || connection.databaseNames;
        if (state.connection === connectionId) {
          state.schema = response.schema;
          if (state.activeWorkSessionId) {
            state.database = response.schema?.databases?.find(database => database.databaseName === state.database?.databaseName) || null;
            state.table = state.database?.tables?.find(table => table.tableName === state.table?.tableName) || null;
            saveActiveWorkSession();
          }
          saveActiveConnectionState();
        }
        persistConnectionSessions();
        renderTree();
        setStatus(`${connection.serverName}: schema refreshed${response.isInitialBaseline ? ' (initial snapshot)' : response.hasChanges ? ' (changes detected)' : ''}.`, 'success');
        refreshQueryHistoryView();
        syncSqlTargetSelectors();
      } catch (error) {
        setStatus(`Could not refresh ${connection.serverName}: ${error.message}`, 'error');
      } finally {
        if (button) {
          button.disabled = false;
          if (isIconButton) button.classList.remove('spinning');
          else button.textContent = buttonText;
        }
      }
    }

    function showMode(mode) {
      if (mode !== 'diagram' && state.diagramResizeObserver) {
        state.diagramResizeObserver.disconnect();
        state.diagramResizeObserver = null;
      }
      document.getElementById('server-stats-workspace').hidden = mode !== 'server';
      document.getElementById('db-overview-workspace').hidden = mode !== 'db';
      document.getElementById('builder-workspace').hidden = mode !== 'builder';
      document.getElementById('sql-workspace').hidden = mode !== 'sql';
      document.getElementById('table-data-workspace').hidden = mode !== 'data';
      document.getElementById('table-details-workspace').hidden = mode !== 'details';
      document.getElementById('er-diagram-workspace').hidden = mode !== 'diagram';
      document.getElementById('result-section').hidden = !hasOperationResult || mode === 'details' || mode === 'data' || mode === 'diagram' || mode === 'db' || mode === 'server';
      document.getElementById('server-stats-mode').classList.toggle('secondary', mode !== 'server');
      document.getElementById('db-overview-mode').classList.toggle('secondary', mode !== 'db');
      document.getElementById('builder-mode').classList.toggle('secondary', mode !== 'builder');
      document.getElementById('sql-mode').classList.toggle('secondary', mode !== 'sql');
      document.getElementById('table-data-mode').classList.toggle('secondary', mode !== 'data');
      document.getElementById('table-details-mode').classList.toggle('secondary', mode !== 'details');
      document.getElementById('er-diagram-mode').classList.toggle('secondary', mode !== 'diagram');
      syncWorkspaceSplitState();
      if (mode === 'sql') {
        syncSqlTargetSelectors(workspace);
        const host = workspace.querySelector('#sql-editor');
        if (host) SqlEditorBundle.refresh(host);
      }
    }

    function makeField(labelText, control) {
      const wrapper = document.createElement('div');
      const label = document.createElement('label');
      label.textContent = labelText;
      wrapper.append(label, control);
      return wrapper;
    }

    function makeSelect(options) {
      const select = document.createElement('select');
      for (const [value, text] of options) {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = text;
        select.append(option);
      }
      return select;
    }

    function databaseTables() {
      return state.database?.tables || [];
    }

    function qualifiedColumns() {
      const tables = [state.table, ...Array.from(document.querySelectorAll('#join-rows select[data-role="join-table"]'))
        .map(select => databaseTables().find(table => table.tableName === select.value)).filter(Boolean)];
      return tables.flatMap(table => (table.columns || []).map(column => ({
        tableName: table.tableName,
        columnName: column.columnName,
        label: `${table.tableName}.${column.columnName}`
      })));
    }

    function getSchemaColumn(tableName, columnName) {
      const table = databaseTables().find(item => item.tableName === tableName);
      return table?.columns?.find(column => column.columnName === columnName);
    }

    function getQualifiedSchemaColumn(selection) {
      for (const table of databaseTables()) {
        const column = table.columns?.find(item => `${table.tableName}.${item.columnName}` === selection);
        if (column) return column;
      }
      return undefined;
    }

    function getDateTimeInputType(column) {
      const dataType = (column?.dataType || '').toLowerCase();
      const sqlType = `${dataType} ${column?.columnType || ''}`.toLowerCase();
      if (state.provider === 'SqlServer' && dataType === 'timestamp') return 'text';
      if (sqlType.includes('datetime') || sqlType.includes('timestamp')) return 'datetime-local';
      if (sqlType.includes('date')) return 'date';
      if (sqlType.includes('time')) return 'time';
      return 'text';
    }

    function configureValueInput(input, column, operator) {
      input.type = operator === 'IN' ? 'text' : getDateTimeInputType(column);
      input.placeholder = operator === 'IN' ? 'Enter values (comma-separated or JSON)' : 'Enter a value';
    }

    function formatObjectSize(bytes) {
      if (bytes === null || bytes === undefined) return '—';
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    function formatObjectDate(iso) {
      if (!iso) return '—';
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '—';
      return d.toISOString().replace('T', ' ').slice(0, 19);
    }

    function renderDatabaseOverview(objects) {
      const countsHost = workspace.querySelector('#db-overview-counts');
      const storageHost = workspace.querySelector('#db-storage-summary');
      const tableHost = workspace.querySelector('#db-overview-table-host');
      const filterInput = workspace.querySelector('#db-overview-filter');
      if (!countsHost || !tableHost) return;

      const list = Array.isArray(objects) ? objects : [];
      if (storageHost) {
        storageHost.replaceChildren();
        const tableObjs = list.filter(o => o.type === 'Table');
        const totalSize = tableObjs.reduce((acc, o) => acc + (Number(o.sizeBytes) || 0), 0);
        const totalRows = tableObjs.reduce((acc, o) => acc + (Number(o.rows) || 0), 0);
        const topTables = [...tableObjs]
          .filter(o => (o.sizeBytes || 0) > 0)
          .sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0))
          .slice(0, 4);

        const makeCard = (label, valueText) => {
          const card = document.createElement('div');
          card.className = 'stats-kpi-card';
          const lbl = document.createElement('div');
          lbl.className = 'stats-kpi-label';
          lbl.textContent = label;
          const val = document.createElement('div');
          val.className = 'stats-kpi-value';
          val.textContent = valueText;
          card.append(lbl, val);
          return card;
        };

        storageHost.append(
          makeCard('Total storage', formatObjectSize(totalSize)),
          makeCard('Total rows', totalRows.toLocaleString()),
          makeCard('Total objects', list.length.toLocaleString())
        );

        if (topTables.length) {
          const topCard = document.createElement('div');
          topCard.className = 'stats-kpi-card';
          topCard.style.gridColumn = 'span 2';
          const lbl = document.createElement('div');
          lbl.className = 'stats-kpi-label';
          lbl.textContent = 'Largest tables';
          const bars = document.createElement('div');
          bars.className = 'db-top-tables';
          topTables.forEach(t => {
            const pct = totalSize > 0 ? Math.max(2, Math.round((t.sizeBytes / totalSize) * 100)) : 0;
            const row = document.createElement('div');
            row.className = 'db-top-row';
            const nameEl = document.createElement('span');
            nameEl.textContent = t.name;
            nameEl.style.overflow = 'hidden';
            nameEl.style.textOverflow = 'ellipsis';
            nameEl.style.whiteSpace = 'nowrap';
            const barBg = document.createElement('div');
            barBg.className = 'db-top-bar-bg';
            const barFill = document.createElement('div');
            barFill.className = 'db-top-bar-fill';
            barFill.style.width = `${pct}%`;
            barBg.append(barFill);
            const sizeEl = document.createElement('span');
            sizeEl.textContent = formatObjectSize(t.sizeBytes);
            sizeEl.style.textAlign = 'right';
            row.append(nameEl, barBg, sizeEl);
            bars.append(row);
          });
          topCard.append(lbl, bars);
          storageHost.append(topCard);
        }
      }
      const countByType = type => list.filter(o => o.type === type).length;
      countsHost.replaceChildren();
      [
        ['Tables', countByType('Table')],
        ['Views', countByType('View')],
        ['Procedures', countByType('Procedure')],
        ['Functions', countByType('Function')],
        ['Triggers', countByType('Trigger')]
      ].forEach(([label, count]) => {
        const pill = document.createElement('span');
        pill.className = 'db-overview-pill';
        pill.textContent = `${label}: ${count}`;
        countsHost.append(pill);
      });

      const filter = (filterInput?.value || '').trim().toLowerCase();
      const filtered = filter
        ? list.filter(o => o.name.toLowerCase().includes(filter) || o.type.toLowerCase().includes(filter) || (o.comment || '').toLowerCase().includes(filter))
        : list;

      tableHost.replaceChildren();
      if (!filtered.length) {
        const empty = document.createElement('p');
        empty.className = 'subtle';
        empty.textContent = list.length ? 'No objects match your filter.' : 'No tables, views, or routines found in this database.';
        tableHost.append(empty);
        return;
      }

      const wrapper = document.createElement('div');
      wrapper.className = 'result-table-wrap';
      const table = document.createElement('table');
      table.className = 'result-table';
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      ['Name', 'Rows', 'Size', 'Created', 'Updated', 'Engine', 'Comment', 'Type'].forEach(col => {
        const th = document.createElement('th');
        th.textContent = col;
        hr.append(th);
      });
      thead.append(hr);

      const tbody = document.createElement('tbody');
      filtered.forEach(obj => {
        const tr = document.createElement('tr');
        tr.className = 'db-overview-row';
        tr.title = `Click to open ${obj.type.toLowerCase()} ${obj.name}`;
        [
          obj.name,
          obj.rows !== null && obj.rows !== undefined ? Number(obj.rows).toLocaleString() : '—',
          formatObjectSize(obj.sizeBytes),
          formatObjectDate(obj.created),
          formatObjectDate(obj.updated),
          obj.engine || '—',
          obj.comment || '—',
          obj.type
        ].forEach(val => {
          const td = document.createElement('td');
          td.textContent = val;
          tr.append(td);
        });
        tr.addEventListener('click', () => {
          const dbName = state.database?.databaseName || state.database;
          if (!dbName) return;
          if (obj.type === 'Table') {
            selectTableInConnection(state.connection, dbName, obj.name, false);
          } else if (obj.type === 'View') {
            selectViewInConnection(state.connection, dbName, obj.name);
          } else if (obj.type === 'Trigger') {
            const trigger = (state.database?.triggers || []).find(t => t.name === obj.name);
            if (trigger) selectTriggerInConnection(state.connection, dbName, trigger, false);
          } else {
            const routines = obj.type === 'Function' ? (state.database?.functions || []) : (state.database?.procedures || []);
            const routine = routines.find(r => (r.name || r.routineName) === obj.name);
            if (routine) selectRoutineInConnection(state.connection, dbName, routine);
          }
        });
        tbody.append(tr);
      });
      table.append(thead, tbody);
      wrapper.append(table);
      tableHost.append(wrapper);
    }

    async function loadDatabaseOverview() {
      const dbName = state.database?.databaseName || state.database;
      const tableHost = workspace.querySelector('#db-overview-table-host');
      if (!dbName || !tableHost) return;
      tableHost.textContent = 'Loading database objects…';
      const startedAt = performance.now();
      try {
        const res = await api('/api/database-objects', { connection: state.connection, databaseName: dbName });
        if (Array.isArray(res?.executedSql) && res.executedSql.length) {
          recordExecutedQuery({
            connectionId: state.connection,
            databaseName: dbName,
            source: 'Database overview',
            sql: res.executedSql.join(';\n\n'),
            response: { success: Boolean(res.success), affectedRows: res.objects?.length ?? 0 },
            error: res.error || '',
            durationMs: performance.now() - startedAt
          });
        }
        if (!res.success) throw new Error(res.error || 'Could not load database objects.');
        state.lastDatabaseObjects = res.objects || [];
        renderDatabaseOverview(state.lastDatabaseObjects);
      } catch (err) {
        tableHost.textContent = err.message;
      }
    }

    let activeServerStatsTab = 'processes';
    let lastServerStatsData = null;
    let serverStatsTimer = null;

    function renderServerStats() {
      const kpis = workspace.querySelector('#server-stats-kpis');
      const host = workspace.querySelector('#server-stats-table-host');
      const filter = (workspace.querySelector('#server-stats-filter')?.value || '').trim().toLowerCase();
      if (!kpis || !host || !lastServerStatsData) return;

      const s = lastServerStatsData.summary || {};
      kpis.replaceChildren();
      [
        ['Server version', s.version || '—'],
        ['Uptime', s.uptime || '—'],
        ['Active connections', s.activeConnections ?? '—'],
        ['Total queries / tx', s.totalQueries !== null && s.totalQueries !== undefined ? Number(s.totalQueries).toLocaleString() : '—'],
        ['Cache hit ratio', s.cacheHitRatio || '—']
      ].forEach(([lbl, val]) => {
        const card = document.createElement('div');
        card.className = 'stats-kpi-card';
        const l = document.createElement('div');
        l.className = 'stats-kpi-label';
        l.textContent = lbl;
        const v = document.createElement('div');
        v.className = 'stats-kpi-value';
        v.textContent = String(val);
        card.append(l, v);
        kpis.append(card);
      });

      host.replaceChildren();
      if (activeServerStatsTab === 'processes') {
        const procs = (lastServerStatsData.processes || []).filter(p =>
          !filter ||
          String(p.user || '').toLowerCase().includes(filter) ||
          String(p.databaseName || '').toLowerCase().includes(filter) ||
          String(p.info || '').toLowerCase().includes(filter) ||
          String(p.state || '').toLowerCase().includes(filter));
        if (!procs.length) {
          host.textContent = 'No active processes match.';
          return;
        }
        const wrap = document.createElement('div');
        wrap.className = 'result-table-wrap';
        const table = document.createElement('table');
        table.className = 'result-table';
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        ['ID', 'User', 'Host', 'Database', 'Command', 'Time (s)', 'State', 'Query / Info', 'Action'].forEach(c => {
          const th = document.createElement('th');
          th.textContent = c;
          hr.append(th);
        });
        thead.append(hr);
        const tbody = document.createElement('tbody');
        procs.forEach(p => {
          const tr = document.createElement('tr');
          [p.id, p.user, p.host, p.databaseName, p.command, p.timeSeconds, p.state, p.info].forEach(val => {
            const td = document.createElement('td');
            td.textContent = val === null || val === undefined || val === '' ? '—' : String(val);
            tr.append(td);
          });
          const actTd = document.createElement('td');
          const killBtn = makeButton('Kill', 'danger');
          killBtn.style.minHeight = '26px';
          killBtn.style.padding = '2px 8px';
          killBtn.style.fontSize = '11px';
          killBtn.disabled = !state.config?.allowWriteOperations;
          killBtn.title = killBtn.disabled ? 'Enable AllowWriteOperations to kill server processes.' : `Terminate process ${p.id}`;
          killBtn.addEventListener('click', async () => {
            if (!confirm(`Kill process/session ${p.id}?`)) return;
            const res = await api('/api/server-stats/kill', { connection: state.connection, processId: p.id });
            if (!res.success) setStatus(res.error || 'Failed to kill process.', 'error');
            else {
              setStatus(`Process ${p.id} terminated.`, 'success');
              await loadServerStats();
            }
          });
          actTd.append(killBtn);
          tr.append(actTd);
          tbody.append(tr);
        });
        table.append(thead, tbody);
        wrap.append(table);
        host.append(wrap);
        return;
      }

      const rows = (activeServerStatsTab === 'status'
        ? (lastServerStatsData.statusCounters || [])
        : (lastServerStatsData.variables || []))
        .filter(item => !filter || item.name.toLowerCase().includes(filter) || item.value.toLowerCase().includes(filter))
        .map(item => [item.name, item.value]);
      if (!rows.length) {
        host.textContent = 'No entries available for this provider or filter.';
        return;
      }
      host.append(renderMetadataTable(['Name', 'Value'], rows));
    }

    async function loadServerStats() {
      const host = workspace.querySelector('#server-stats-table-host');
      if (!state.connection || !host) return;
      if (!lastServerStatsData) host.textContent = 'Loading server statistics…';
      const startedAt = performance.now();
      try {
        const res = await api('/api/server-stats', { connection: state.connection });
        if (Array.isArray(res?.executedSql) && res.executedSql.length) {
          recordExecutedQuery({
            connectionId: state.connection,
            databaseName: '',
            source: 'Host statistics',
            sql: res.executedSql.join(';\n\n'),
            response: { success: Boolean(res.success), affectedRows: res.processes?.length ?? 0 },
            error: res.error || '',
            durationMs: performance.now() - startedAt
          });
        }
        if (!res.success) throw new Error(res.error || 'Could not load server statistics.');
        lastServerStatsData = res;
        renderServerStats();
      } catch (err) {
        host.textContent = err.message;
      }
    }

    let colStatsContext = { rows: [], tableName: null };

    function computeGridColumnStats(rows, colName) {
      let total = rows.length;
      let nonNull = 0;
      const distinct = new Set();
      const nums = [];
      let minStr = null;
      let maxStr = null;

      for (const r of rows) {
        const v = r[colName];
        if (v === null || v === undefined) continue;
        nonNull++;
        const s = String(v);
        distinct.add(s);
        if (typeof v === 'number' && !Number.isNaN(v)) {
          nums.push(v);
        } else if (s !== '' && !Number.isNaN(Number(s))) {
          nums.push(Number(s));
        }
        if (minStr === null || s < minStr) minStr = s;
        if (maxStr === null || s > maxStr) maxStr = s;
      }

      const allNumeric = nonNull > 0 && nums.length === nonNull;
      const sum = allNumeric ? nums.reduce((a, b) => a + b, 0) : null;
      const avg = allNumeric ? sum / nums.length : null;
      const min = allNumeric ? Math.min(...nums) : minStr;
      const max = allNumeric ? Math.max(...nums) : maxStr;

      return {
        totalRows: total,
        nonNullCount: nonNull,
        nullCount: total - nonNull,
        distinctCount: distinct.size,
        minValue: min ?? '—',
        maxValue: max ?? '—',
        avgValue: avg !== null ? Number(avg.toFixed(4)) : '—',
        sumValue: sum !== null ? Number(sum.toFixed(4)) : '—'
      };
    }

    function renderColumnStatsCards(stats) {
      const kpis = document.getElementById('col-stats-kpis');
      if (!kpis) return;
      kpis.replaceChildren();
      const nullPct = stats.totalRows > 0 ? `${((stats.nullCount / stats.totalRows) * 100).toFixed(1)}%` : '0%';
      const pairs = [
        ['Total rows', stats.totalRows.toLocaleString()],
        ['Non-null', stats.nonNullCount.toLocaleString()],
        ['Nulls', `${stats.nullCount.toLocaleString()} (${nullPct})`],
        ['Distinct', stats.distinctCount.toLocaleString()],
        ['Min', stats.minValue ?? '—'],
        ['Max', stats.maxValue ?? '—'],
        ['Average', stats.avgValue ?? '—']
      ];
      if (stats.sumValue !== undefined) pairs.push(['Sum', stats.sumValue]);
      pairs.forEach(([lbl, val]) => {
        const card = document.createElement('div');
        card.className = 'stats-kpi-card';
        const l = document.createElement('div');
        l.className = 'stats-kpi-label';
        l.textContent = lbl;
        const v = document.createElement('div');
        v.className = 'stats-kpi-value';
        v.textContent = String(val);
        card.append(l, v);
        kpis.append(card);
      });
    }

    function openColumnStatsDialog(ctx) {
      const dialog = document.getElementById('column-stats-dialog');
      const select = document.getElementById('col-stats-select');
      const fullBtn = document.getElementById('col-stats-full-btn');
      const statusEl = document.getElementById('col-stats-status');
      if (!dialog || !select) return;

      colStatsContext = {
        rows: Array.isArray(ctx?.rows) ? ctx.rows : [],
        tableName: ctx?.tableName || null
      };
      const cols = Array.from(new Set(colStatsContext.rows.flatMap(r => Object.keys(r))));
      select.replaceChildren(...cols.map(c => {
        const o = document.createElement('option');
        o.value = c;
        o.textContent = c;
        return o;
      }));
      statusEl.hidden = true;
      fullBtn.hidden = !colStatsContext.tableName;
      if (cols.length) {
        renderColumnStatsCards(computeGridColumnStats(colStatsContext.rows, cols[0]));
      } else {
        document.getElementById('col-stats-kpis').replaceChildren();
      }
      dialog.showModal();
    }

    (() => {
      const dialog = document.getElementById('column-stats-dialog');
      if (!dialog) return;
      document.getElementById('col-stats-close')?.addEventListener('click', () => dialog.close());
      document.getElementById('col-stats-select')?.addEventListener('change', e => {
        document.getElementById('col-stats-status').hidden = true;
        renderColumnStatsCards(computeGridColumnStats(colStatsContext.rows, e.target.value));
      });
      document.getElementById('col-stats-full-btn')?.addEventListener('click', async () => {
        const col = document.getElementById('col-stats-select').value;
        const dbName = state.database?.databaseName || state.database || '';
        const statusEl = document.getElementById('col-stats-status');
        if (!col || !colStatsContext.tableName || !dbName) return;
        statusEl.hidden = false;
        statusEl.className = 'status';
        statusEl.textContent = `Computing full-table stats for ${col}…`;
        const startedAt = performance.now();
        try {
          const res = await api('/api/column-stats', {
            connection: state.connection,
            databaseName: dbName,
            tableName: colStatsContext.tableName,
            columnName: col
          });
          if (res?.executedSql) {
            recordExecutedQuery({
              connectionId: state.connection,
              databaseName: dbName,
              source: 'Column statistics',
              sql: res.executedSql,
              response: { success: Boolean(res.success), affectedRows: 1 },
              error: res.error || '',
              durationMs: performance.now() - startedAt
            });
          }
          if (!res.success) throw new Error(res.error || 'Could not compute column stats.');
          renderColumnStatsCards(res);
          statusEl.className = 'status success';
          statusEl.textContent = `Exact full-table statistics for ${colStatsContext.tableName}.${col}.`;
        } catch (err) {
          statusEl.className = 'status error';
          statusEl.textContent = err.message;
        }
      });
    })();

    let defaultPickerState = { col: null, isMySql: false, onCommit: null };

    function openDefaultPickerDialog(col, isMySql, onCommit) {
      const dialog = document.getElementById('default-picker-dialog');
      if (!dialog) return;
      defaultPickerState = { col, isMySql, onCommit };

      const typeLower = String(col.columnType || '').toLowerCase();
      const isInt = /\b(tinyint|smallint|mediumint|int|integer|bigint|serial)\b/.test(typeLower);
      const isTemporal = /\b(datetime|timestamp)\b/.test(typeLower);

      document.getElementById('default-picker-col-info').textContent =
        `Column: ${col.columnName} (${col.columnType || 'unknown'}${col.isNullable ? ', NULL allowed' : ', NOT NULL'})`;
      document.getElementById('default-picker-ai-text').textContent = isMySql ? 'AUTO_INCREMENT' : 'IDENTITY';

      const nullRadio = document.getElementById('default-picker-null-radio');
      const nullLbl = document.getElementById('default-picker-null-lbl');
      nullRadio.disabled = !col.isNullable;
      nullLbl.classList.toggle('disabled', !col.isNullable);
      nullLbl.title = col.isNullable ? '' : 'Enable "Allow NULL" first to use NULL as default.';

      const aiRadio = document.getElementById('default-picker-ai-radio');
      const aiLbl = document.getElementById('default-picker-ai-lbl');
      aiRadio.disabled = !isInt;
      aiLbl.classList.toggle('disabled', !isInt);
      aiLbl.title = isInt ? '' : 'Auto-increment is only supported on integer columns.';

      const onUpdateRow = document.getElementById('default-picker-onupdate-row');
      const onUpdateCheck = document.getElementById('default-picker-onupdate');
      onUpdateRow.hidden = !(isMySql && isTemporal);
      onUpdateCheck.checked = Boolean(col.onUpdateCurrentTimestamp);

      const textInp = document.getElementById('default-picker-text');
      const exprInp = document.getElementById('default-picker-expr');
      let initialMode = col.defaultMode || 'None';
      if (initialMode === 'CurrentTimestamp') {
        initialMode = 'Expression';
        exprInp.value = 'CURRENT_TIMESTAMP';
      } else if (initialMode === 'Text') {
        textInp.value = col.defaultExpression || '';
        exprInp.value = '';
      } else if (initialMode === 'Expression') {
        exprInp.value = col.defaultExpression || '';
        textInp.value = '';
      } else {
        textInp.value = '';
        exprInp.value = '';
      }

      const targetRadio = dialog.querySelector(`input[name="def-mode"][value="${initialMode}"]`);
      if (targetRadio && !targetRadio.disabled) targetRadio.checked = true;
      else dialog.querySelector('input[name="def-mode"][value="None"]').checked = true;

      const presetsHost = document.getElementById('default-picker-presets');
      presetsHost.replaceChildren();
      const presets = isTemporal
        ? ['CURRENT_TIMESTAMP', 'CURRENT_DATE']
        : isInt
          ? ['0', '1']
          : state.provider === 'SqlServer'
            ? ['NEWID()', 'GETDATE()', "''", '0']
            : state.provider === 'PostgreSql'
              ? ['gen_random_uuid()', 'CURRENT_TIMESTAMP', "''", '0']
              : ['CURRENT_TIMESTAMP', 'UUID()', "''", '0'];
      presets.forEach(p => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'default-preset-chip';
        chip.textContent = p;
        chip.addEventListener('click', () => {
          dialog.querySelector('input[name="def-mode"][value="Expression"]').checked = true;
          exprInp.value = p;
          syncDefaultPickerPreview();
        });
        presetsHost.append(chip);
      });

      syncDefaultPickerPreview();
      dialog.showModal();
    }

    function syncDefaultPickerPreview() {
      const dialog = document.getElementById('default-picker-dialog');
      const preview = document.getElementById('default-picker-preview');
      if (!dialog || !preview) return;
      const mode = dialog.querySelector('input[name="def-mode"]:checked')?.value || 'None';
      const textVal = document.getElementById('default-picker-text').value;
      const exprVal = document.getElementById('default-picker-expr').value.trim();
      const onUpdate = !document.getElementById('default-picker-onupdate-row').hidden &&
        document.getElementById('default-picker-onupdate').checked;

      let sql = '';
      if (mode === 'None') sql = '-- No default clause';
      else if (mode === 'Null') sql = 'DEFAULT NULL';
      else if (mode === 'AutoIncrement') sql = defaultPickerState.isMySql ? 'AUTO_INCREMENT' : 'IDENTITY(1,1)';
      else if (mode === 'Text') sql = `DEFAULT '${textVal.replace(/'/g, "''")}'`;
      else if (mode === 'Expression') sql = exprVal ? `DEFAULT ${exprVal}` : '-- Enter an expression';
      if (onUpdate) sql += (sql.startsWith('--') ? 'ON UPDATE CURRENT_TIMESTAMP' : ' ON UPDATE CURRENT_TIMESTAMP');
      preview.textContent = sql;
    }

    (() => {
      const dialog = document.getElementById('default-picker-dialog');
      if (!dialog) return;
      dialog.querySelectorAll('input[name="def-mode"], #default-picker-onupdate').forEach(el =>
        el.addEventListener('change', syncDefaultPickerPreview));
      document.getElementById('default-picker-text').addEventListener('input', () => {
        dialog.querySelector('input[name="def-mode"][value="Text"]').checked = true;
        syncDefaultPickerPreview();
      });
      document.getElementById('default-picker-expr').addEventListener('input', () => {
        dialog.querySelector('input[name="def-mode"][value="Expression"]').checked = true;
        syncDefaultPickerPreview();
      });
      const close = () => dialog.close();
      document.getElementById('default-picker-close').addEventListener('click', close);
      document.getElementById('default-picker-cancel').addEventListener('click', close);
      document.getElementById('default-picker-ok').addEventListener('click', () => {
        const { col, isMySql, onCommit } = defaultPickerState;
        if (!col) { close(); return; }
        const mode = dialog.querySelector('input[name="def-mode"]:checked')?.value || 'None';
        const textVal = document.getElementById('default-picker-text').value;
        const exprVal = document.getElementById('default-picker-expr').value.trim();
        const onUpdate = isMySql && !document.getElementById('default-picker-onupdate-row').hidden &&
          document.getElementById('default-picker-onupdate').checked;

        if (mode === 'Expression' && /^current_timestamp(\(\))?$/i.test(exprVal)) {
          col.defaultMode = 'CurrentTimestamp';
          col.defaultExpression = '';
        } else if (mode === 'Text') {
          col.defaultMode = 'Text';
          col.defaultExpression = textVal;
        } else if (mode === 'Expression') {
          col.defaultMode = 'Expression';
          col.defaultExpression = exprVal;
        } else {
          col.defaultMode = mode;
          col.defaultExpression = '';
        }
        col.onUpdateCurrentTimestamp = onUpdate;
        close();
        if (onCommit) onCommit();
      });
    })();

    function renderBuilder() {
      if (!state.database) return;
      const baseTable = document.getElementById('base-table');
      const currentTable = state.table?.tableName || '';
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = '-- Select a table --';
      baseTable.replaceChildren(placeholder, ...databaseTables().map(table => {
        const option = document.createElement('option'); option.value = table.tableName; option.textContent = table.tableName; return option;
      }));
      baseTable.value = (currentTable && databaseTables().some(table => table.tableName === currentTable)) ? currentTable : '';
      state.table = databaseTables().find(table => table.tableName === baseTable.value) || null;
      const selected = new Set(Array.from(document.querySelectorAll('#select-columns input:checked')).map(input => input.value));
      document.getElementById('select-columns').replaceChildren();
      if (!state.table) return;
      const tables = [state.table, ...Array.from(document.querySelectorAll('#join-rows select[data-role="join-table"]'))
        .map(select => databaseTables().find(table => table.tableName === select.value)).filter(Boolean)];
      for (const table of tables) {
        for (const column of table.columns || []) {
          const wrapper = document.createElement('label');
          wrapper.style.fontWeight = '400';
          const checkbox = document.createElement('input');
          checkbox.type = 'checkbox';
          checkbox.value = `${table.tableName}.${column.columnName}`;
          checkbox.checked = selected.has(checkbox.value) || (selected.size === 0 && table.tableName === state.table.tableName);
          checkbox.style.width = 'auto';
          checkbox.style.marginRight = '6px';
          wrapper.append(checkbox, document.createTextNode(`${table.tableName}.${column.columnName}`));
          document.getElementById('select-columns').append(wrapper);
        }
      }
      const choices = qualifiedColumns().map(column => [column.label, column.label]);
      for (const filterSelect of document.querySelectorAll('#filter-rows select[data-role="filter-column"]')) {
        const current = filterSelect.value;
        filterSelect.replaceChildren(...choices.map(([value, text]) => {
          const option = document.createElement('option'); option.value = value; option.textContent = text; return option;
        }));
        if (choices.some(([value]) => value === current)) filterSelect.value = current;
      }
      for (const id of ['group-rows', 'order-rows']) {
        for (const select of document.querySelectorAll(`#${id} select[data-role="schema-column"]`)) {
          const current = select.value;
          select.replaceChildren(...choices.map(([value, text]) => {
            const option = document.createElement('option'); option.value = value; option.textContent = text; return option;
          }));
          if (choices.some(([value]) => value === current)) select.value = current;
        }
      }
    }

    function addJoinRow() {
      const row = document.createElement('div');
      row.className = 'builder-row';
      const tables = databaseTables().filter(table => table.tableName !== state.table?.tableName);
      const tableSelect = makeSelect(tables.map(table => [table.tableName, table.tableName]));
      tableSelect.dataset.role = 'join-table';
      const typeSelect = makeSelect([['INNER JOIN', 'INNER JOIN'], ['LEFT JOIN', 'LEFT JOIN'], ['RIGHT JOIN', 'RIGHT JOIN']]);
      const localSelect = makeSelect([]);
      const remoteSelect = makeSelect([]);
      const remove = makeButton('Remove');
      remove.addEventListener('click', () => { row.remove(); renderBuilder(); });
      function updateJoinColumns() {
        const localTable = [state.table, ...Array.from(document.querySelectorAll('#join-rows select[data-role="join-table"]'))
          .map(select => databaseTables().find(table => table.tableName === select.value)).filter(Boolean)]
          .find(table => table.tableName === localSelect.dataset.table) || state.table;
        const remoteTable = databaseTables().find(table => table.tableName === tableSelect.value);
        const currentLocal = localSelect.value;
        const currentRemote = remoteSelect.value;
        localSelect.replaceChildren(...(localTable?.columns || []).map(column => {
          const option = document.createElement('option'); option.value = column.columnName; option.textContent = `${localTable.tableName}.${column.columnName}`; return option;
        }));
        remoteSelect.replaceChildren(...(remoteTable?.columns || []).map(column => {
          const option = document.createElement('option'); option.value = column.columnName; option.textContent = `${remoteTable.tableName}.${column.columnName}`; return option;
        }));
        if (currentLocal) localSelect.value = currentLocal;
        if (currentRemote) remoteSelect.value = currentRemote;
        remoteSelect.dataset.table = remoteTable?.tableName || '';
        renderBuilder();
      }
      localSelect.dataset.table = state.table.tableName;
      tableSelect.addEventListener('change', updateJoinColumns);
      localSelect.addEventListener('focus', () => {
        const source = localSelect.dataset.table;
        const sourceSchema = databaseTables().find(table => table.tableName === source) || state.table;
        localSelect.replaceChildren(...(sourceSchema?.columns || []).map(column => {
          const option = document.createElement('option'); option.value = column.columnName; option.textContent = `${sourceSchema.tableName}.${column.columnName}`; return option;
        }));
      });
      row.append(makeField('Join type', typeSelect), makeField('Table', tableSelect), makeField('Left column', localSelect), makeField('Right column', remoteSelect), remove);
      document.getElementById('join-rows').append(row);
      updateJoinColumns();
    }

    function createConditionRow({ containerId, includeAggregate = false, operators }) {
      const row = document.createElement('div');
      row.className = `builder-row ${includeAggregate ? 'having-row' : 'filter-row'}`;

      const connectorSelect = makeSelect([['AND', 'AND'], ['OR', 'OR']]);
      connectorSelect.dataset.role = 'condition-connector';

      let aggregateSelect = null;
      if (includeAggregate) {
        aggregateSelect = makeSelect([
          ['', 'Column value'],
          ['COUNT', 'COUNT(...)'],
          ['COUNT_DISTINCT', 'COUNT(DISTINCT ...)'],
          ['SUM', 'SUM(...)'],
          ['AVG', 'AVG(...)'],
          ['MIN', 'MIN(...)'],
          ['MAX', 'MAX(...)']
        ]);
        aggregateSelect.dataset.role = 'condition-aggregate';
      }

      const columnSelect = makeSelect(qualifiedColumns().map(column => [column.label, column.label]));
      columnSelect.dataset.role = includeAggregate ? 'having-column' : 'filter-column';

      const operatorSelect = makeSelect(operators);
      operatorSelect.dataset.role = 'condition-operator';

      const sourceSelect = makeSelect([['value', 'Value'], ['subquery', 'Subquery (SELECT)']]);
      sourceSelect.dataset.role = 'condition-source';

      const value = document.createElement('input');
      value.dataset.role = 'condition-value';

      const subquery = document.createElement('textarea');
      subquery.dataset.role = 'condition-subquery';
      subquery.placeholder = includeAggregate
        ? 'SELECT AVG(cnt) FROM ...'
        : 'SELECT customer_id FROM orders WHERE total > :minimumTotal';

      const updateFilterValueInput = () => {
        if (includeAggregate && aggregateSelect?.value) {
          value.type = 'text';
          value.placeholder = operatorSelect.value === 'IN' || operatorSelect.value === 'NOT IN'
            ? 'JSON array, e.g. [1, 2]'
            : 'Number or :param';
          return;
        }
        const column = getQualifiedSchemaColumn(columnSelect.value);
        const isInOp = operatorSelect.value === 'IN' || operatorSelect.value === 'NOT IN';
        configureValueInput(value, column, isInOp ? 'IN' : '');
        if (isInOp) value.placeholder = 'JSON array, e.g. [1, 2]';
      };

      const sourceField = makeField('Compare to', sourceSelect);
      const valueField = makeField('Value', value);
      const subqueryField = makeField('Subquery SELECT', subquery);

      const syncInputs = () => {
        const isNullOp = operatorSelect.value === 'IS NULL' || operatorSelect.value === 'IS NOT NULL';
        const isSubquery = !isNullOp && sourceSelect.value === 'subquery';
        sourceField.hidden = isNullOp;
        valueField.hidden = isNullOp || isSubquery;
        subqueryField.hidden = !isSubquery;
        updateFilterValueInput();
      };

      columnSelect.addEventListener('change', updateFilterValueInput);
      aggregateSelect?.addEventListener('change', updateFilterValueInput);
      operatorSelect.addEventListener('change', syncInputs);
      sourceSelect.addEventListener('change', syncInputs);
      syncInputs();

      const remove = makeButton('Remove', '');
      remove.addEventListener('click', () => row.remove());

      const fields = [makeField('Combine with previous', connectorSelect)];
      if (aggregateSelect) fields.push(makeField('Aggregate', aggregateSelect));
      fields.push(
        makeField('Column', columnSelect),
        makeField('Operator', operatorSelect),
        sourceField,
        valueField,
        subqueryField,
        remove
      );
      row.append(...fields);
      document.getElementById(containerId).append(row);
    }

    function addFilterRow() {
      createConditionRow({
        containerId: 'filter-rows',
        includeAggregate: false,
        operators: [
          ['=', '='], ['<>', '<>'], ['>', '>'], ['>=', '>='], ['<', '<'], ['<=', '<='],
          ['LIKE', 'LIKE'], ['IN', 'IN'], ['NOT IN', 'NOT IN'], ['IS NULL', 'IS NULL'], ['IS NOT NULL', 'IS NOT NULL']
        ]
      });
    }

    function addHavingRow() {
      createConditionRow({
        containerId: 'having-rows',
        includeAggregate: true,
        operators: [
          ['=', '='], ['<>', '<>'], ['>', '>'], ['>=', '>='], ['<', '<'], ['<=', '<='],
          ['IN', 'IN'], ['NOT IN', 'NOT IN']
        ]
      });
    }

    function addColumnRow(containerId, role, direction = false) {
      const row = document.createElement('div');
      row.className = 'builder-row';
      const columnSelect = makeSelect(qualifiedColumns().map(column => [column.label, column.label]));
      columnSelect.dataset.role = 'schema-column';
      row.append(makeField('Column', columnSelect));
      if (direction) row.append(makeField('Direction', makeSelect([['ASC', 'Ascending'], ['DESC', 'Descending']])));
      const remove = makeButton('Remove');
      remove.addEventListener('click', () => row.remove());
      row.append(remove);
      document.getElementById(containerId).append(row);
    }

    function quoteSqlIdentifier(identifier) {
      if (state.provider === 'MySql') return '`' + identifier.replaceAll('`', '``') + '`';
      return '"' + identifier.replaceAll('"', '""') + '"';
    }

    function quoteSqlPath(identifier) {
      return identifier.split('.').map(quoteSqlIdentifier).join('.');
    }

    function builderColumnSql(value) {
      const parts = value.split('.');
      const columnName = parts.pop();
      return `${parts.map(quoteSqlIdentifier).join('.')}.${quoteSqlIdentifier(columnName)}`;
    }

    function buildBuilderQuery() {
      const selectedColumns = Array.from(document.querySelectorAll('#select-columns input:checked')).map(input => builderColumnSql(input.value));
      if (!selectedColumns.length) throw new Error('Select at least one result column.');
      if (!state.table) throw new Error('Select a base table from the hierarchy first.');
      const sql = [`SELECT ${selectedColumns.join(', ')}`, `FROM ${quoteSqlPath(state.table.tableName)}`];
      for (const row of document.querySelectorAll('#join-rows .builder-row')) {
        const [type, table, left, right] = Array.from(row.querySelectorAll('select'));
        if (!table.value || !left.value || !right.value) throw new Error('Complete every join table and column.');
        sql.push(`${type.value} ${quoteSqlPath(table.value)} ON ${quoteSqlPath(state.table.tableName)}.${quoteSqlIdentifier(left.value)} = ${quoteSqlPath(table.value)}.${quoteSqlIdentifier(right.value)}`);
      }

      const values = parseJsonObject('builder-parameters', 'Parameter values');
      const paramState = { index: 0 };

      const formatConditionExpression = (columnName, aggregate) => {
        const colSql = builderColumnSql(columnName);
        if (!aggregate) return colSql;
        if (aggregate === 'COUNT_DISTINCT') return `COUNT(DISTINCT ${colSql})`;
        return `${aggregate}(${colSql})`;
      };

      const buildConditionClauses = (selector, prefix, clauseLabel) => {
        const clauses = [];
        for (const [rowIndex, row] of Array.from(document.querySelectorAll(selector)).entries()) {
          const connector = row.querySelector('[data-role="condition-connector"]');
          const aggregate = row.querySelector('[data-role="condition-aggregate"]');
          const column = row.querySelector('[data-role="filter-column"], [data-role="having-column"]');
          const operator = row.querySelector('[data-role="condition-operator"]');
          const source = row.querySelector('[data-role="condition-source"]');
          const value = row.querySelector('[data-role="condition-value"]');
          const subquery = row.querySelector('[data-role="condition-subquery"]');
          if (!column?.value) throw new Error(`Choose a column for each ${clauseLabel} filter.`);
          const expression = formatConditionExpression(column.value, aggregate?.value || '');
          const addCondition = condition => clauses.push(`${rowIndex === 0 ? '' : `${connector.value} `}${condition}`);

          if (operator.value === 'IS NULL' || operator.value === 'IS NOT NULL') {
            addCondition(`${expression} ${operator.value}`);
          } else if (source?.value === 'subquery') {
            const nestedQuery = subquery.value.trim();
            if (!/^(?:select|with)\b/i.test(nestedQuery)) {
              throw new Error(`A ${clauseLabel} subquery must start with SELECT or WITH.`);
            }
            addCondition(`${expression} ${operator.value} (${nestedQuery})`);
          } else {
            let filterValue = value.value;
            if (!filterValue) throw new Error(`Enter a value for ${clauseLabel} filter ${column.value}.`);
            if (operator.value === 'IN' || operator.value === 'NOT IN') {
              try { filterValue = JSON.parse(filterValue); } catch { throw new Error(`${operator.value} filter values must be a JSON array.`); }
              if (!Array.isArray(filterValue) || filterValue.length === 0) throw new Error(`${operator.value} requires a non-empty JSON array.`);
              const parameters = filterValue.map(item => {
                let name;
                do { name = `${prefix}${paramState.index++}`; } while (Object.hasOwn(values, name));
                values[name] = item;
                return `:${name}`;
              });
              addCondition(`${expression} ${operator.value} (${parameters.join(', ')})`);
            } else {
              let name;
              do { name = `${prefix}${paramState.index++}`; } while (Object.hasOwn(values, name));
              try { filterValue = JSON.parse(filterValue); } catch { }
              values[name] = filterValue;
              addCondition(`${expression} ${operator.value} :${name}`);
            }
          }
        }
        return clauses;
      };

      const where = buildConditionClauses('#filter-rows .builder-row', 'filter', 'WHERE');
      if (where.length) sql.push(`WHERE ${where.join(' ')}`);

      const group = Array.from(document.querySelectorAll('#group-rows select[data-role="schema-column"]')).map(select => select.value).filter(Boolean);
      if (group.length) sql.push(`GROUP BY ${group.map(builderColumnSql).join(', ')}`);

      const having = buildConditionClauses('#having-rows .builder-row', 'having', 'HAVING');
      if (having.length) sql.push(`HAVING ${having.join(' ')}`);

      const orderRows = Array.from(document.querySelectorAll('#order-rows .builder-row'));
      if (orderRows.length) {
        const order = orderRows.map(row => {
          const selects = row.querySelectorAll('select');
          return `${builderColumnSql(selects[0].value)} ${selects[1].value}`;
        });
        sql.push(`ORDER BY ${order.join(', ')}`);
      }
      const limit = Number(document.getElementById('builder-limit').value) || 100;
      if (limit < 1 || limit > 1000) throw new Error('Row limit must be between 1 and 1,000.');
      if (state.provider === 'SqlServer') {
        if (!orderRows.length) sql.push('ORDER BY (SELECT 1)');
        sql.push(`OFFSET 0 ROWS FETCH NEXT ${limit} ROWS ONLY`);
      } else {
        sql.push(`LIMIT ${limit}`);
      }
      return { sql: sql.join('\n'), parameters: values };
    }

    async function runBuilderQuery() {
      if (!activeWorkSessionContextIsValid()) return;
      if (!state.database || !state.table) {
        setStatus('Select a table from the hierarchy first.', 'error');
        return;
      }
      const connectionId = state.connection;
      const workSessionId = state.activeWorkSessionId;
      const historyDatabaseName = state.database.databaseName;
      const historyStarted = performance.now();
      const queryId = crypto.randomUUID();
      const controller = new AbortController();
      activeCancelableQueries.builder = { queryId, controller };
      let query = null, historyRecorded = false;
      const button = document.getElementById('run-builder');
      if (button) button.disabled = true;
      setToolbarRunningState(true);
      setStatus('Building and running read-only query…');
      try {
        query = buildBuilderQuery();
        const response = await api('/api/query', {
          connection: connectionId,
          databaseName: historyDatabaseName,
          sql: query.sql,
          parameters: query.parameters,
          queryId
        }, 'POST', controller.signal);
        recordExecutedQuery({
          connectionId, databaseName: historyDatabaseName, source: 'Query Builder', sql: query.sql,
          parameters: query.parameters, response, durationMs: performance.now() - historyStarted
        });
        historyRecorded = true;
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        renderResult(response);
        if (!response.success) throw new Error(response.error || 'Query failed.');
        setStatus(`Query completed: ${response.affectedRows} row(s) returned${response.isTruncated ? ' (result capped at 1,000 rows)' : ''}.`, 'success');
      } catch (error) {
        const message = error.name === 'AbortError' ? 'Query cancelled by user.' : error.message;
        if (query && !historyRecorded) recordExecutedQuery({
          connectionId, databaseName: historyDatabaseName, source: 'Query Builder',
          sql: query.sql, parameters: query.parameters, error: message, durationMs: performance.now() - historyStarted
        });
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        setStatus(message, 'error');
      } finally {
        activeCancelableQueries.builder = null;
        if (button) button.disabled = false;
        setToolbarRunningState(false);
      }
    }

    function clearCrudRows() {
      document.getElementById('crud-value-rows').replaceChildren();
      document.getElementById('crud-filter-rows').replaceChildren();
    }

    function updateOperationFields() {
      const selected = operation.value;
      const isSelect = selected === 'Select';
      document.getElementById('select-builder-fields').hidden = !isSelect;
      document.getElementById('crud-builder-fields').hidden = isSelect;
      document.getElementById('crud-values-field').hidden = selected !== 'Insert' && selected !== 'Update';
      document.getElementById('crud-filters-field').hidden = selected === 'Insert';
      document.getElementById('builder-dry-run-label').hidden = isSelect;
      document.getElementById('write-warning').hidden = isSelect || Boolean(state.config?.allowWriteOperations);
      document.getElementById('run-builder').textContent = isSelect ? 'Run SELECT' : `Run ${selected.toUpperCase()}`;

      if (!isSelect && state.table) {
        const valueRows = document.getElementById('crud-value-rows');
        const filterRows = document.getElementById('crud-filter-rows');
        if ((selected === 'Insert' || selected === 'Update') && valueRows.childElementCount === 0) addCrudValueRow();
        if ((selected === 'Update' || selected === 'Delete') && filterRows.childElementCount === 0) addCrudFilterRow();
      }
    }

    function crudWritableColumns() {
      return (state.table?.columns || []).filter(column => !column.isComputed && !column.isIdentity);
    }

    function addCrudValueRow() {
      const row = document.createElement('div');
      row.className = 'builder-row';
      const columns = crudWritableColumns();
      const columnSelect = makeSelect(columns.map(column => [column.columnName, `${column.columnName} · ${column.columnType || column.dataType}`]));
      columnSelect.dataset.role = 'crud-value-column';
      const value = document.createElement('input');
      value.title = 'Enter a value directly. Text does not need JSON quotes.';
      const updateValueInput = () => configureValueInput(value, getSchemaColumn(state.table.tableName, columnSelect.value));
      updateValueInput();
      columnSelect.addEventListener('change', updateValueInput);
      const remove = makeButton('Remove');
      remove.addEventListener('click', () => row.remove());
      row.append(makeField('Column', columnSelect), makeField('New value', value), remove);
      document.getElementById('crud-value-rows').append(row);
    }

    function addCrudFilterRow() {
      const row = document.createElement('div');
      row.className = 'builder-row';
      const columns = (state.table?.columns || []).map(column => [column.columnName, `${column.columnName} · ${column.columnType || column.dataType}`]);
      const columnSelect = makeSelect(columns);
      columnSelect.dataset.role = 'crud-filter-column';
      const operatorSelect = makeSelect([
        ['Eq', 'Equals'], ['Neq', 'Not equal'], ['Gt', 'Greater than'], ['Gte', 'Greater than or equal'],
        ['Lt', 'Less than'], ['Lte', 'Less than or equal'], ['Like', 'Like'], ['In', 'In list'],
        ['IsNull', 'Is null'], ['IsNotNull', 'Is not null']
      ]);
      const value = document.createElement('input');
      const updateFilterValueInput = () => {
        configureValueInput(value, getSchemaColumn(state.table.tableName, columnSelect.value), operatorSelect.value === 'In' ? 'IN' : '');
        if (operatorSelect.value === 'In') value.placeholder = 'Comma-separated values';
      };
      updateFilterValueInput();
      const remove = makeButton('Remove');
      remove.addEventListener('click', () => row.remove());
      columnSelect.addEventListener('change', updateFilterValueInput);
      operatorSelect.addEventListener('change', () => {
        value.hidden = operatorSelect.value === 'IsNull' || operatorSelect.value === 'IsNotNull';
        updateFilterValueInput();
      });
      row.append(makeField('Column', columnSelect), makeField('Operator', operatorSelect), makeField('Match value', value), remove);
      document.getElementById('crud-filter-rows').append(row);
    }

    function parseCrudValue(raw, label) {
      if (raw === '') throw new Error(`Enter a value for ${label}.`);
      try { return JSON.parse(raw); }
      catch { return raw; }
    }

    function buildCrudRequest() {
      const request = {
        connection: state.connection,
        operation: operation.value,
        databaseName: state.database.databaseName,
        tableName: state.table.tableName,
        dryRun: operation.value !== 'Select' && document.getElementById('dry-run').checked
      };
      if (operation.value === 'Insert' || operation.value === 'Update') {
        const values = {};
        const assignedColumns = new Set();
        for (const row of document.querySelectorAll('#crud-value-rows .builder-row')) {
          const column = row.querySelector('select').value;
          const raw = row.querySelector('input').value;
          if (!raw.trim()) continue;
          const normalizedColumn = column.toLowerCase();
          if (assignedColumns.has(normalizedColumn)) throw new Error(`Column '${column}' has more than one value.`);
          assignedColumns.add(normalizedColumn);
          values[column] = parseCrudValue(raw, column);
        }
        if (operation.value === 'Update' && Object.keys(values).length === 0) {
          throw new Error('Add at least one column value to update.');
        }
        request.values = values;
      }
      if (operation.value !== 'Insert') {
        const filters = [];
        for (const row of document.querySelectorAll('#crud-filter-rows .builder-row')) {
          const controls = row.querySelectorAll('select, input');
          const [column, filterOperator, value] = controls;
          const filter = { column: column.value, operator: filterOperator.value };
          if (filterOperator.value !== 'IsNull' && filterOperator.value !== 'IsNotNull') {
            const raw = value.value.trim();
            if (filterOperator.value === 'In') {
              const items = raw.split(',').map(item => item.trim()).filter(Boolean);
              if (items.length === 0) throw new Error(`Enter one or more comma-separated values for '${column.value}'.`);
              filter.value = items.map(item => parseCrudValue(item, column.value));
            } else {
              filter.value = parseCrudValue(raw, column.value);
            }
          }
          filters.push(filter);
        }
        if ((operation.value === 'Update' || operation.value === 'Delete') && filters.length === 0) {
          throw new Error(`${operation.value} requires at least one match filter.`);
        }
        if (filters.length) request.filters = filters;
        if (operation.value === 'Select') request.limit = Number(document.getElementById('limit').value) || 100;
      }
      return request;
    }

    function parseJsonObject(id, label) {
      let value;
      try { value = JSON.parse(document.getElementById(id).value || '{}'); }
      catch { throw new Error(`${label} must be valid JSON.`); }
      if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error(`${label} must be a JSON object.`);
      return value;
    }

    async function saveSqlToFile() {
      if (!activeWorkSessionContextIsValid()) return false;
      let sqlText = '';
      const mode = activeWorkspaceMode();
      const activeTab = getActiveQueryTab();
      if (mode === 'builder' && operation.value === 'Select') {
        try {
          sqlText = buildBuilderQuery().sql;
        } catch (error) {
          setStatus(error.message, 'error');
          return false;
        }
      } else {
        sqlText = getSqlEditorValue();
      }
      if (!sqlText.trim()) {
        setStatus('There is no SQL query to save.', 'error');
        return false;
      }

      const baseName = (activeTab?.title?.replace(/\.sql$/i, '') || state.table?.tableName || state.database?.databaseName || 'query').replace(/[^\w.-]+/g, '_');
      const suggestedName = `${baseName}.sql`;

      if (typeof window.showSaveFilePicker === 'function') {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName,
            types: [{
              description: 'SQL Files',
              accept: { 'application/sql': ['.sql'], 'text/plain': ['.txt'] }
            }]
          });
          const writable = await handle.createWritable();
          await writable.write(sqlText);
          await writable.close();
          if (activeTab && mode !== 'builder') {
            activeTab.sql = sqlText;
            activeTab.savedSql = sqlText;
            activeTab.prefilledSql = '';
            activeTab.title = handle.name;
            activeTab.fileHandle = handle;
            renderQueryTabs(workspace);
          }
          setStatus(`Saved query to ${handle.name}.`, 'success');
          return true;
        } catch (error) {
          if (error.name === 'AbortError') {
            setStatus('Save cancelled.');
            return false;
          }
          setStatus(error.message || 'Could not save the SQL file.', 'error');
          return false;
        }
      }

      const blob = new Blob([sqlText], { type: 'application/sql;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = suggestedName;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      if (activeTab && mode !== 'builder') {
        activeTab.sql = sqlText;
        activeTab.savedSql = sqlText;
        activeTab.prefilledSql = '';
        renderQueryTabs(workspace);
      }
      setStatus(`Downloaded ${suggestedName}.`, 'success');
      return true;
    }

    async function runSqlQuery(explain = false) {
      if (!activeWorkSessionContextIsValid()) return;
      if (!state.database) {
        setStatus('Select a database from the hierarchy first.', 'error');
        return;
      }
      const connectionId = state.connection;
      const workSessionId = state.activeWorkSessionId;
      const historyDatabaseName = state.database.databaseName;
      const historyStarted = performance.now();
      const allowWrites = Boolean(state.config?.allowWriteOperations);
      const endpoint = explain ? '/api/sql/explain' : (allowWrites ? '/api/sql/execute' : '/api/query');
      const source = explain ? 'Explain' : 'SQL Text';
      const queryId = crypto.randomUUID();
      const controller = new AbortController();
      activeCancelableQueries.sql = { queryId, controller };
      let sql = '', parameters = {}, historyRecorded = false;
      setToolbarRunningState(true);
      setStatus(explain ? 'Generating execution plan…' : (allowWrites ? 'Running SQL script…' : 'Running read-only SQL query…'));
      try {
        parameters = parseJsonObject('sql-parameters', 'Parameters');
        sql = getSqlSelection() || getSqlEditorValue();
        const response = await api(endpoint, {
          connection: connectionId,
          databaseName: historyDatabaseName,
          sql,
          parameters,
          queryId
        }, 'POST', controller.signal);
        recordExecutedQuery({
          connectionId, databaseName: historyDatabaseName, source, sql, parameters, response,
          durationMs: performance.now() - historyStarted
        });
        historyRecorded = true;
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        renderResult(response);
        const activeTab = getActiveQueryTab();
        if (activeTab) {
          activeTab.resultResponse = response;
          activeTab.hasResult = true;
        }
        if (!response.success) throw new Error(response.error || (explain ? 'Explain failed.' : 'SQL query failed.'));
        if (!explain && response.hasSchemaChanges) {
          await refreshConnection(connectionId);
        }
        if (explain) {
          setStatus(`Execution plan generated: ${response.affectedRows ?? response.rows?.length ?? 0} row(s).`, 'success');
        } else if (Array.isArray(response.statements) && response.statements.length > 1) {
          setStatus(`Script completed: ${response.statements.length} statement(s), ${response.totalAffectedRows ?? 0} total row(s).`, 'success');
        } else if (Array.isArray(response.rows)) {
          setStatus(`Query completed: ${response.affectedRows ?? response.rows.length} row(s) returned${response.isTruncated ? ' (result capped at 1,000 rows)' : ''}.`, 'success');
        } else {
          setStatus(`Statement completed: ${response.affectedRows ?? 0} row(s) affected.`, 'success');
        }
      } catch (error) {
        const message = error.name === 'AbortError' ? 'Query cancelled by user.' : error.message;
        if (sql && !historyRecorded) recordExecutedQuery({
          connectionId, databaseName: historyDatabaseName, source, sql,
          parameters, error: message, durationMs: performance.now() - historyStarted
        });
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        setStatus(message, 'error');
      } finally {
        activeCancelableQueries.sql = null;
        setToolbarRunningState(false);
      }
    }

    async function runOperation() {
      if (!activeWorkSessionContextIsValid()) return;
      if (!state.database || !state.table) {
        setStatus('Select a table from the hierarchy first.', 'error');
        return;
      }
      const connectionId = state.connection;
      const workSessionId = state.activeWorkSessionId;
      const historyDatabaseName = state.database.databaseName;
      const historyStarted = performance.now();
      const runButton = document.getElementById('run-builder');
      runButton.disabled = true;
      setStatus('Running operation…');
      try {
        const request = buildCrudRequest();
        const response = await api('/api/execute', request);
        if (response.generatedSql?.sql) {
          recordExecutedQuery({
            connectionId, databaseName: historyDatabaseName, source: request.dryRun ? `Query Builder (${request.operation} preview)` : `Query Builder (${request.operation})`,
            sql: response.generatedSql.sql, parameters: response.generatedSql.parameters || {}, response,
            dryRun: request.dryRun,
            durationMs: performance.now() - historyStarted
          });
        }
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        renderResult(response);
        if (!response.success) throw new Error(response.error || 'Operation failed.');
        setStatus(`${operation.value} completed successfully.`, 'success');
      } catch (error) {
        if (state.connection !== connectionId || state.activeWorkSessionId !== workSessionId) return;
        setStatus(error.message, 'error');
      } finally {
        runButton.disabled = false;
      }
    }

    document.getElementById('refresh').addEventListener('click', refreshSchema);
    document.getElementById('tree-filter')?.addEventListener('input', renderTree);
    bindWorkspaceEvents(workspace);
    function bindWorkspaceEvents(root) {
      const find = id => root.querySelector(`#${id}`);
      const sqlEditorHost = find('sql-editor');
      if (sqlEditorHost && !sqlEditorHost.dataset.editorMounted) {
        SqlEditorBundle.create(sqlEditorHost, '', () => getWorkspaceSqlContext(root));
        sqlEditorHost.dataset.editorMounted = 'true';
        sqlEditorHost.addEventListener('sql-execute-shortcut', () => runSqlQuery(false));
        sqlEditorHost.addEventListener('sql-doc-changed', () => {
          const tab = getActiveQueryTab();
          if (!tab) return;
          tab.sql = getSqlEditorValue(root);
          renderQueryTabs(root);
        });
      }
      if (!state.config?.allowWriteOperations) {
        find('dry-run').checked = true;
        find('dry-run').disabled = true;
      }
      updateSqlHelpText(root);
      find('builder-operation').addEventListener('change', updateOperationFields);
      find('run-builder').addEventListener('click', () => {
        if (operation.value === 'Select') runBuilderQuery();
        else runOperation();
      });
      find('add-query-tab')?.addEventListener('click', () => {
        createQueryTab('');
        root.querySelector('#sql-editor')?.focus();
      });
      find('wb-clear-result')?.addEventListener('click', () => {
        clearOperationResult();
        setStatus('Result pane cleared.');
      });
      find('add-crud-value').addEventListener('click', addCrudValueRow);
      find('add-crud-filter').addEventListener('click', addCrudFilterRow);
      find('add-join').addEventListener('click', addJoinRow);
      find('add-filter').addEventListener('click', addFilterRow);
      find('add-group').addEventListener('click', () => addColumnRow('group-rows', 'schema-column'));
      find('add-having').addEventListener('click', addHavingRow);
      find('add-order').addEventListener('click', () => addColumnRow('order-rows', 'schema-column', true));
      find('base-table').addEventListener('change', () => {
        state.table = databaseTables().find(table => table.tableName === find('base-table').value) || null;
        state.view = null;
        tableDataState = createTableDataState();
        const session = state.workSessions.find(item => item.id === state.activeWorkSessionId);
        if (session) session.tableDataState = tableDataState;
        updateTableDataButton();
        saveActiveConnectionState();
        clearCrudRows();
        find('join-rows').replaceChildren();
        find('filter-rows').replaceChildren();
        find('group-rows').replaceChildren();
        find('having-rows').replaceChildren();
        find('order-rows').replaceChildren();
        renderBuilder();
      });
      find('server-stats-mode').addEventListener('click', () => {
        showMode('server');
        loadServerStats();
      });
      workspace.querySelectorAll('[data-srv-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeServerStatsTab = btn.dataset.srvTab;
          workspace.querySelectorAll('[data-srv-tab]').forEach(b => b.classList.toggle('active', b === btn));
          renderServerStats();
        });
      });
      find('server-stats-refresh').addEventListener('click', loadServerStats);
      find('server-stats-filter').addEventListener('input', renderServerStats);
      find('server-stats-autorefresh').addEventListener('change', e => {
        if (serverStatsTimer) {
          clearInterval(serverStatsTimer);
          serverStatsTimer = null;
        }
        if (e.target.checked) {
          serverStatsTimer = setInterval(() => {
            if (!document.getElementById('server-stats-workspace').hidden) loadServerStats();
          }, 5000);
        }
      });
      find('db-overview-mode').addEventListener('click', () => {
        showMode('db');
        loadDatabaseOverview();
      });
      find('db-overview-refresh').addEventListener('click', loadDatabaseOverview);
      find('db-overview-filter').addEventListener('input', () => renderDatabaseOverview(state.lastDatabaseObjects || []));
      find('builder-mode').addEventListener('click', () => showMode('builder'));
      find('sql-mode').addEventListener('click', () => showMode('sql'));
      find('table-data-mode').addEventListener('click', openTableData);
      find('table-details-mode').addEventListener('click', () => {
        if (state.database && state.routine) showRoutineDetails(state.database, state.routine);
        else if (state.database && state.view) showViewDetails(state.database, state.view);
        else if (state.database && state.table) showTableDetails(state.database, state.table);
      });
      find('er-diagram-mode').addEventListener('click', () => {
        if (state.database) showErDiagram(state.database);
      });
      find('table-data-refresh').addEventListener('click', () => {

        tableDataState.entries = [];
        tableDataState.loaded = false;
        loadTableData();
      });
      find('table-data-new-row').addEventListener('click', () => {
        if (!tablePrimaryKeyColumns().length || !state.config?.allowWriteOperations) {
          setStatus('Inline editing requires a primary key and enabled write operations.', 'error');
          return;
        }
        tableDataState.entries.push({ id: crypto.randomUUID(), original: {}, pending: {}, keyValues: {}, isNew: true, selectedForDelete: false });
        renderTableDataGrid();
      });
      find('table-data-delete').addEventListener('click', deleteSelectedTableRows);
      find('table-data-save').addEventListener('click', saveTableDataChanges);
      find('table-data-discard').addEventListener('click', () => {
        tableDataState.entries = [];
        tableDataState.loaded = false;
        loadTableData();
      });
      find('table-data-export').addEventListener('click', () => {
        const rows = (tableDataState.entries || [])
          .filter(e => !e.selectedForDelete)
          .map(e => ({ ...e.original, ...e.pending }));
        openExportDialog({
          rows,
          tableName: tableDataState.tableName || state.table?.tableName || null,
          sql: '',
          suggestedName: tableDataState.tableName || state.table?.tableName || 'table_export'
        });
      });
      find('table-data-import').addEventListener('click', () => {
        window.openImportDialog?.(tableDataState.tableName || state.table?.tableName || null);
      });
      find('table-data-generate').addEventListener('click', () => {
        openGenerateDataDialog(tableDataState.tableName || state.table?.tableName || null);
      });
      find('table-data-colstats').addEventListener('click', () => {
        const rows = (tableDataState.entries || [])
          .filter(e => !e.selectedForDelete)
          .map(e => ({ ...e.original, ...e.pending }));
        openColumnStatsDialog({
          rows,
          tableName: tableDataState.tableName || state.table?.tableName || null
        });
      });
      find('table-data-previous').addEventListener('click', () => {

        tableDataState.page = Math.max(0, tableDataState.page - 1);
        tableDataState.entries = [];
        tableDataState.loaded = false;
        loadTableData();
      });
      find('table-data-next').addEventListener('click', () => {

        tableDataState.page++;
        tableDataState.entries = [];
        tableDataState.loaded = false;
        loadTableData();
      });
    }
    updateOperationFields();
    initializeQueryHistory();
    (function initializeWorkbenchToolbar() {
      document.getElementById('wb-execute')?.addEventListener('click', () => {
        const mode = activeWorkspaceMode();
        if (mode === 'builder') {
          if (operation.value === 'Select') runBuilderQuery();
          else runOperation();
        } else if (mode === 'data') {
          loadTableData();
        } else {
          if (mode !== 'sql') showMode('sql');
          runSqlQuery(false);
        }
      });
      document.getElementById('wb-stop')?.addEventListener('click', cancelActiveQuery);
      document.getElementById('wb-explain')?.addEventListener('click', () => {
        const mode = activeWorkspaceMode();
        if (mode === 'builder' && operation.value === 'Select') {
          try {
            const query = buildBuilderQuery();
            showMode('sql');
            setSqlEditorValue(query.sql);
            const paramsEl = document.getElementById('sql-parameters');
            if (paramsEl) paramsEl.value = JSON.stringify(query.parameters || {}, null, 2);
            const tab = getActiveQueryTab();
            if (tab) {
              tab.sql = query.sql;
              tab.parametersText = JSON.stringify(query.parameters || {}, null, 2);
              renderQueryTabs(workspace);
            }
            runSqlQuery(true);
          } catch (error) {
            setStatus(error.message, 'error');
          }
          return;
        }
        if (mode !== 'sql') showMode('sql');
        runSqlQuery(true);
      });
      document.getElementById('wb-refresh')?.addEventListener('click', refreshSchema);
    async function openSqlFile() {
      if (!activeWorkSessionContextIsValid()) return;
      if (typeof window.showOpenFilePicker === 'function') {
        try {
          const [handle] = await window.showOpenFilePicker({
            multiple: false,
            types: [{
              description: 'SQL Files',
              accept: { 'application/sql': ['.sql'], 'text/plain': ['.txt', '.ddl'] }
            }]
          });
          if (!handle) return;
          const file = await handle.getFile();
          await handleSelectedSqlFile(file, handle);
          return;
        } catch (error) {
          if (error?.name === 'AbortError') return;
        }
      }

      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.sql,.txt,.ddl,text/plain,application/sql';
      input.addEventListener('change', async () => {
        const file = input.files?.[0];
        if (file) await handleSelectedSqlFile(file, null);
      });
      input.click();
    }

    let pendingLargeSqlFile = null;

    async function handleSelectedSqlFile(file, fileHandle = null) {
      const largeThresholdBytes = 2 * 1024 * 1024;
      if (file.size > largeThresholdBytes) {
        pendingLargeSqlFile = { file, fileHandle };
        const mb = (file.size / (1024 * 1024)).toFixed(2);
        document.getElementById('load-sql-file-message').textContent =
          `"${file.name}" is ${mb} MB. Running it directly on the server avoids slowing down the browser editor. How would you like to proceed?`;
        document.getElementById('load-sql-continue-on-error').checked = false;
        const runBtn = document.getElementById('load-sql-file-run');
        runBtn.disabled = !state.config?.allowWriteOperations;
        runBtn.title = runBtn.disabled ? 'Enable AllowWriteOperations in configuration to run SQL files.' : '';
        document.getElementById('load-sql-file-dialog')?.showModal();
        return;
      }

      await loadSqlFileIntoEditor(file, fileHandle);
    }

    async function loadSqlFileIntoEditor(file, fileHandle = null) {
      try {
        const text = await file.text();
        showMode('sql');
        const created = createQueryTab(text, file.name, '{}', true);
        if (created && fileHandle) created.fileHandle = fileHandle;
        setStatus(`Loaded ${file.name} (${text.length.toLocaleString()} chars).`, 'success');
      } catch (error) {
        setStatus(error.message || `Could not read ${file.name}.`, 'error');
      }
    }

    async function executeSqlFileOnServer(file, continueOnError = false) {
      if (!activeWorkSessionContextIsValid()) return;
      const dbName = state.database?.databaseName || state.database || '';
      if (!dbName) {
        setStatus('Select a target database before running a SQL file.', 'error');
        return;
      }
      const queryId = crypto.randomUUID();
      activeCancelableQueries.sql = queryId;
      setToolbarRunningState(true);
      setStatus(`Executing ${file.name} on ${dbName}…`);
      try {
        formData.append('connection', state.connection || '');
        formData.append('databaseName', dbName);
        formData.append('queryId', queryId);
        formData.append('continueOnError', continueOnError ? 'true' : 'false');

        const resp = await fetch('/api/sql/execute-file', { method: 'POST', body: formData });
        const result = await resp.json();
        if (!resp.ok) throw new Error(result.error || result.Error || `Request failed (${resp.status}).`);

        const sampleSql = Array.isArray(result.sampleStatements) && result.sampleStatements.length
          ? `-- Executed file: ${file.name} (${result.executedStatements} statement(s))\n${result.sampleStatements.join('\n')}`
          : `-- Executed file: ${file.name}`;
        recordExecutedQuery({
          connectionId: state.connection,
          databaseName: dbName,
          source: 'SQL file',
          sql: sampleSql,
          response: { success: result.success, affectedRows: result.totalAffectedRows, error: result.error },
          error: result.error || '',
          durationMs: result.durationMs || 0
        });

        if (!result.success) {
          throw new Error(result.error || 'SQL file execution failed.');
        }

        renderResult({
          success: true,
          executedStatements: result.executedStatements,
          totalAffectedRows: result.totalAffectedRows,
          durationMs: result.durationMs
        });
        setStatus(
          `Executed ${file.name}: ${result.executedStatements} statement(s), ${result.totalAffectedRows} row(s) affected in ${result.durationMs} ms.`,
          'success');
        if (result.hasSchemaChanges) {
          await refreshSchema();
        }
      } catch (error) {
        setStatus(error.message || 'SQL file execution failed.', 'error');
      } finally {
        if (activeCancelableQueries.sql === queryId) activeCancelableQueries.sql = null;
        setToolbarRunningState(false);
      }
    }


    document.getElementById('wb-open')?.addEventListener('click', () => window.openImportDialog?.());
    document.getElementById('wb-run-file')?.addEventListener('click', () => window.openImportDialog?.(null, 'Sql'));
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey && event.key.toLowerCase() === 'o') {
        if (document.getElementById('app-layout')?.hidden) return;
        event.preventDefault();
        window.openImportDialog?.(null, 'Sql');
        return;
      }
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'o') {
        if (document.getElementById('app-layout')?.hidden) return;
        event.preventDefault();
        window.openImportDialog?.();
      }
    });
    document.getElementById('app-layout')?.addEventListener('dragover', event => {
      if (event.dataTransfer?.types?.includes('Files')) {
        event.preventDefault();
      }
    });
    document.getElementById('app-layout')?.addEventListener('drop', async event => {
      const file = event.dataTransfer?.files?.[0];
      if (!file || !/\.(sql|txt|ddl)$/i.test(file.name)) return;
      event.preventDefault();
      await handleSelectedSqlFile(file, null);
    });

      document.getElementById('wb-save')?.addEventListener('click', saveSqlToFile);
      document.getElementById('wb-params')?.addEventListener('click', () => {
        const tab = getActiveQueryTab();
        const paramsEl = document.getElementById('sql-parameters');
        if (tab && paramsEl) paramsEl.value = tab.parametersText || '{}';
        document.getElementById('sql-params-dialog')?.showModal();
        paramsEl?.focus();
      });
      document.getElementById('wb-clear-result')?.addEventListener('click', () => {
        clearOperationResult();
        setStatus('Result pane cleared.');
      });
      document.getElementById('sql-target-connection')?.addEventListener('change', event => {
        switchSqlTargetContext(workspace, event.target.value, null);
      });
      document.getElementById('sql-target-database')?.addEventListener('change', event => {
        const connId = document.getElementById('sql-target-connection')?.value || state.connection;
        switchSqlTargetContext(workspace, connId, event.target.value);
      });
    })();
    (function initializeSqlDialogs() {
      const paramsDialog = document.getElementById('sql-params-dialog');
      const paramsEl = document.getElementById('sql-parameters');
      const commitParams = () => {
        const tab = getActiveQueryTab();
        if (tab && paramsEl) tab.parametersText = paramsEl.value || '{}';
        syncParamsButtonIndicator();
      };
      document.getElementById('sql-params-close')?.addEventListener('click', () => {
        commitParams();
        paramsDialog?.close();
      });
      document.getElementById('sql-params-done')?.addEventListener('click', () => {
        try {
          parseJsonObject('sql-parameters', 'Parameters');
          commitParams();
          paramsDialog?.close();
        } catch (error) {
          setStatus(error.message, 'error');
        }
      });
      document.getElementById('sql-params-clear')?.addEventListener('click', () => {
        if (paramsEl) paramsEl.value = '{}';
        commitParams();
      });
      paramsDialog?.addEventListener('click', event => {
        if (event.target === paramsDialog) { commitParams(); paramsDialog.close(); }
      });

      const unsavedDialog = document.getElementById('unsaved-query-dialog');
      document.getElementById('unsaved-query-cancel')?.addEventListener('click', () => {
        pendingCloseQueryTabId = null;
        unsavedDialog?.close();
      });
      document.getElementById('unsaved-query-discard')?.addEventListener('click', () => {
        const tabId = pendingCloseQueryTabId;
        pendingCloseQueryTabId = null;
        unsavedDialog?.close();
        if (tabId) closeQueryTabConfirmed(tabId);
      });
      document.getElementById('unsaved-query-save')?.addEventListener('click', async () => {
        const tabId = pendingCloseQueryTabId;
        unsavedDialog?.close();
        if (!tabId) return;
        const session = getActiveWorkSession();
        if (session && session.activeQueryTabId !== tabId) activateQueryTab(tabId);
        const saved = await saveSqlToFile();
        pendingCloseQueryTabId = null;
        if (saved) closeQueryTabConfirmed(tabId);
      });
    })();
    function updateConnectionFields() {
      const sqlServer = document.getElementById('connect-provider').value === 'SqlServer';
      document.getElementById('integrated-auth-row').hidden = !sqlServer;
      document.getElementById('trust-cert-row').hidden = !sqlServer;
      const integrated = sqlServer && document.getElementById('connect-integrated').checked;
      document.getElementById('credential-fields').hidden = integrated;
      document.getElementById('connect-username').required = !integrated;
    }
    function resetConnectionFormMode() {
      state.editingConnectionId = null;
      state.selectedSavedSessionId = null;
      state.selectedSavedSessionHasPassword = false;
      state.sessionFormDirty = false;
      document.getElementById('session-meta-row').hidden = false;
      document.getElementById('save-session-btn').hidden = false;
      document.getElementById('connect-session-name').value = '';
      document.getElementById('connect-session-folder').value = '';
      document.getElementById('connect-provider').value = 'MySql';
      document.getElementById('connect-host').value = '';
      document.getElementById('connect-port').value = '';
      document.getElementById('connect-database').value = '';
      document.getElementById('connect-username').value = '';
      document.getElementById('connect-password').value = '';
      document.getElementById('connect-clear-password').checked = false;
      document.getElementById('saved-password-note').hidden = true;
      document.getElementById('connect-integrated').checked = false;
      document.getElementById('connect-encrypt').checked = true;
      document.getElementById('connect-trust-cert').checked = false;
      document.getElementById('session-delete').disabled = true;
      updateConnectionFields();
      document.getElementById('connection-form-title').textContent = 'Connect to a database';
      document.getElementById('connection-form-help').textContent = 'Select a saved session on the left (double-click to open) or enter new server details.';
      document.getElementById('connect-button').textContent = 'Open';
      renderSavedSessionsTree();
    }

    function readSessionFormInput() {
      const provider = document.getElementById('connect-provider').value;
      const integratedSecurity = provider === 'SqlServer' && document.getElementById('connect-integrated').checked;
      const portValue = document.getElementById('connect-port').value;
      return {
        name: document.getElementById('connect-session-name').value.trim(),
        folder: document.getElementById('connect-session-folder').value.trim() || null,
        provider,
        host: document.getElementById('connect-host').value.trim(),
        port: portValue ? Number(portValue) : null,
        databaseName: document.getElementById('connect-database').value.trim() || null,
        username: integratedSecurity ? null : document.getElementById('connect-username').value,
        password: integratedSecurity ? null : document.getElementById('connect-password').value,
        clearPassword: document.getElementById('connect-clear-password').checked,
        integratedSecurity,
        encrypt: document.getElementById('connect-encrypt').checked,
        trustServerCertificate: document.getElementById('connect-trust-cert').checked
      };
    }

    function providerBadgeLabel(provider) {
      if (provider === 'PostgreSql') return 'PGSQL';
      if (provider === 'SqlServer') return 'SQLSRV';
      return 'MYSQL';
    }

    function renderSavedSessionsTree() {
      const container = document.getElementById('session-tree');
      if (!container) return;
      const filter = (document.getElementById('session-filter')?.value || '').trim().toLowerCase();
      const sessions = (state.savedSessions || []).filter(item => {
        if (!filter) return true;
        return item.name.toLowerCase().includes(filter)
          || (item.folder || '').toLowerCase().includes(filter)
          || item.host.toLowerCase().includes(filter)
          || item.provider.toLowerCase().includes(filter);
      });
      container.replaceChildren();
      if (!sessions.length) {
        const empty = document.createElement('div');
        empty.className = 'session-empty';
        empty.textContent = (state.savedSessions || []).length
          ? 'No saved sessions match your filter.'
          : 'No saved sessions yet. Fill in the form and click Save to store encrypted credentials.';
        container.appendChild(empty);
        return;
      }

      const groups = new Map();
      sessions.forEach(item => {
        const key = item.folder || '';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(item);
      });

      for (const [folder, items] of groups.entries()) {
        if (folder) {
          const head = document.createElement('div');
          head.className = 'session-folder-head';
          head.textContent = folder;
          container.appendChild(head);
        }
        items.forEach(item => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'session-item' + (state.selectedSavedSessionId === item.id ? ' active' : '');
          btn.setAttribute('role', 'option');
          btn.setAttribute('aria-selected', state.selectedSavedSessionId === item.id ? 'true' : 'false');

          const main = document.createElement('div');
          main.className = 'session-item-main';
          const nameEl = document.createElement('span');
          nameEl.className = 'session-item-name';
          nameEl.textContent = item.name;
          const subEl = document.createElement('span');
          subEl.className = 'session-item-sub';
          subEl.textContent = `${item.host}${item.port ? ':' + item.port : ''}${item.databaseName ? ' · ' + item.databaseName : ''}`;
          main.append(nameEl, subEl);

          const badge = document.createElement('span');
          badge.className = 'session-badge';
          badge.textContent = providerBadgeLabel(item.provider);

          btn.append(main, badge);
          btn.addEventListener('click', () => selectSavedSession(item.id));
          btn.addEventListener('dblclick', () => openSavedSession(item.id));
          container.appendChild(btn);
        });
      }
    }

    async function loadSavedSessions() {
      try {
        state.savedSessions = await api('/api/sessions');
        renderSavedSessionsTree();
      } catch {
        state.savedSessions = [];
        renderSavedSessionsTree();
      }
    }

    function selectSavedSession(sessionId) {
      const item = (state.savedSessions || []).find(s => s.id === sessionId);
      if (!item) return;
      state.editingConnectionId = null;
      state.selectedSavedSessionId = item.id;
      state.selectedSavedSessionHasPassword = Boolean(item.hasPassword);
      state.sessionFormDirty = false;
      document.getElementById('session-meta-row').hidden = false;
      document.getElementById('save-session-btn').hidden = false;
      document.getElementById('connect-session-name').value = item.name;
      document.getElementById('connect-session-folder').value = item.folder || '';
      document.getElementById('connect-provider').value = item.provider;
      document.getElementById('connect-host').value = item.host;
      document.getElementById('connect-port').value = item.port || '';
      document.getElementById('connect-database').value = item.databaseName || '';
      document.getElementById('connect-username').value = item.username || '';
      document.getElementById('connect-password').value = '';
      document.getElementById('connect-clear-password').checked = false;
      document.getElementById('saved-password-note').hidden = !item.hasPassword || item.integratedSecurity;
      document.getElementById('connect-integrated').checked = item.integratedSecurity;
      document.getElementById('connect-encrypt').checked = item.encrypt;
      document.getElementById('connect-trust-cert').checked = item.trustServerCertificate;
      document.getElementById('session-delete').disabled = false;
      updateConnectionFields();
      document.getElementById('connection-form-title').textContent = item.name;
      document.getElementById('connection-form-help').textContent = 'Click Open to connect, or edit settings and Save.';
      document.getElementById('connect-button').textContent = 'Open';
      setConnectionStatus('');
      renderSavedSessionsTree();
    }

    async function saveCurrentSession(silent = false) {
      const input = readSessionFormInput();
      if (!input.name) {
        input.name = input.host ? `${input.host} (${input.provider})` : '';
        document.getElementById('connect-session-name').value = input.name;
      }
      const isUpdate = Boolean(state.selectedSavedSessionId);
      const path = isUpdate
        ? `/api/sessions/${encodeURIComponent(state.selectedSavedSessionId)}`
        : '/api/sessions';
      const saved = await api(path, input, isUpdate ? 'PUT' : 'POST');
      await loadSavedSessions();
      selectSavedSession(saved.id);
      if (!silent) {
        setConnectionStatus(`Saved session "${saved.name}" with encrypted credentials.`, 'success');
      }
      return saved;
    }

    async function applyConnectedServer(connected) {
      saveActiveConnectionState();
      const newConnection = {
        connectionId: connected.connectionId,
        provider: connected.provider,
        serverName: connected.serverName,
        label: `${connected.serverName} · ${connected.provider}`,
        schema: null,
        databaseName: null,
        tableName: null
      };
      newConnection.databaseNames = connected.databases;
      newConnection.expanded = true;
      const sameLabelCount = state.connections.filter(item =>
        item.connectionId !== connected.connectionId && item.label === newConnection.label).length;
      if (sameLabelCount) newConnection.label += ` (${sameLabelCount + 1})`;
      const existingConnection = state.connections.find(item => item.connectionId === connected.connectionId);
      if (existingConnection) Object.assign(existingConnection, newConnection);
      else state.connections.push(newConnection);
      const activeWorkSession = state.workSessions.find(item => item.id === state.activeWorkSessionId);
      const keepWorkspace = Boolean(activeWorkSession);
      if (keepWorkspace && activeWorkSession.connectionId === connected.connectionId) {
        state.provider = connected.provider;
        activeWorkSession.provider = connected.provider;
      }
      resetConnectionFormMode();
      persistConnectionSessions();
      document.getElementById('refresh').disabled = false;
      document.getElementById('connect-password').value = '';
      if (keepWorkspace) {
        const activeConnection = state.connections.find(item => item.connectionId === state.connection);
        showExplorer(activeConnection?.serverName || connected.serverName, state.provider);
        setStatus(`Connected to ${connected.serverName} (${connected.serverVersion}). ${connected.databases.length} database(s) available.`,
          'success');
        await refreshConnection(connected.connectionId);
      } else {
        state.activeConnectionId = newConnection.connectionId;
        state.connection = connected.connectionId;
        state.provider = connected.provider;
        state.database = null;
        state.table = null;
        state.schema = null;
        state.prefilledSql = '';
        operation.value = 'Select';
        updateOperationFields();
        showMode('builder');
        clearOperationResult();
        workspace.hidden = true;
        tree.replaceChildren();

        showExplorer(connected.serverName, connected.provider);
        setStatus(`Connected to ${connected.serverName} (${connected.serverVersion}). ${connected.databases.length} database(s) available. Refreshing schema…`, 'success');
        await refreshSchema();
      }
    }

    async function openSavedSession(sessionId) {
      selectSavedSession(sessionId);
      const button = document.getElementById('connect-button');
      button.disabled = true;
      setConnectionStatus('Opening saved session…');
      try {
        const connected = await api(`/api/sessions/${encodeURIComponent(sessionId)}/open`, {}, 'POST');
        await applyConnectedServer(connected);
      } catch (error) {
        setConnectionStatus(error.message, 'error');
      } finally {
        button.disabled = false;
      }
    }

    async function editConnection(connectionId) {
      try {
        const connection = await api(`/api/connections/${encodeURIComponent(connectionId)}`);
        state.editingConnectionId = connectionId;
        state.selectedSavedSessionId = null;
        state.selectedSavedSessionHasPassword = false;
        document.getElementById('session-meta-row').hidden = true;
        document.getElementById('save-session-btn').hidden = true;
        document.getElementById('saved-password-note').hidden = true;
        document.getElementById('connect-provider').value = connection.provider;
        document.getElementById('connect-host').value = connection.host;
        document.getElementById('connect-port').value = connection.port || '';
        document.getElementById('connect-database').value = connection.databaseName || '';
        document.getElementById('connect-username').value = connection.username || '';
        document.getElementById('connect-password').value = '';
        document.getElementById('connect-integrated').checked = connection.integratedSecurity;
        document.getElementById('connect-encrypt').checked = connection.encrypt;
        document.getElementById('connect-trust-cert').checked = connection.trustServerCertificate;
        updateConnectionFields();
        document.getElementById('connection-form-title').textContent = 'Edit server connection';
        document.getElementById('connection-form-help').textContent = 'Update this server’s settings. Leave Password blank to keep the current password.';
        document.getElementById('connect-button').textContent = 'Save changes';
        showConnectionScreen(true);
      } catch (error) {
        setStatus(error.message, 'error');
      }
    }
    document.getElementById('connect-provider').addEventListener('change', updateConnectionFields);
    updateConnectionFields();
    document.getElementById('connect-integrated').addEventListener('change', event => {
      updateConnectionFields();
    });
    document.getElementById('add-server').addEventListener('click', () => {
      resetConnectionFormMode();
      showConnectionScreen(state.connections.length > 0);
    });
    document.getElementById('cancel-connect').addEventListener('click', () => {
      resetConnectionFormMode();
      const active = state.connections.find(item => item.connectionId === state.activeConnectionId);
      if (active) showExplorer(active.serverName, state.provider);
    });
    document.getElementById('session-filter').addEventListener('input', renderSavedSessionsTree);
    document.getElementById('session-new').addEventListener('click', () => {
      resetConnectionFormMode();
      setConnectionStatus('');
      document.getElementById('connect-session-name').focus();
    });
    document.getElementById('session-delete').addEventListener('click', async () => {
      if (!state.selectedSavedSessionId) return;
      const item = (state.savedSessions || []).find(s => s.id === state.selectedSavedSessionId);
      if (!confirm(`Delete saved session "${item?.name || 'selected'}"?`)) return;
      try {
        await api(`/api/sessions/${encodeURIComponent(state.selectedSavedSessionId)}`, undefined, 'DELETE');
        resetConnectionFormMode();
        await loadSavedSessions();
        setConnectionStatus('Saved session deleted.', 'success');
      } catch (error) {
        setConnectionStatus(error.message, 'error');
      }
    });
    document.getElementById('save-session-btn').addEventListener('click', async () => {
      const btn = document.getElementById('save-session-btn');
      btn.disabled = true;
      try {
        await saveCurrentSession(false);
      } catch (error) {
        setConnectionStatus(error.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
    document.getElementById('test-session-btn').addEventListener('click', async () => {
      const btn = document.getElementById('test-session-btn');
      btn.disabled = true;
      const input = readSessionFormInput();
      setConnectionStatus(`Testing ${input.provider} connection…`);
      try {
        const res = await api('/api/sessions/test', {
          sessionId: state.selectedSavedSessionId || null,
          ...input
        });
        setConnectionStatus(`Connection succeeded: ${res.serverName} (${res.serverVersion}).`, 'success');
      } catch (error) {
        setConnectionStatus(error.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
    document.getElementById('connection-form').addEventListener('input', () => {
      if (state.selectedSavedSessionId) state.sessionFormDirty = true;
    });
    document.getElementById('connection-form').addEventListener('change', () => {
      if (state.selectedSavedSessionId) state.sessionFormDirty = true;
    });
    document.getElementById('connection-form').addEventListener('submit', async event => {
      event.preventDefault();
      const button = document.getElementById('connect-button');
      const input = readSessionFormInput();
      button.disabled = true;
      setConnectionStatus(`Connecting to ${input.provider}…`);
      try {
        const editingConnectionId = state.editingConnectionId;
        if (editingConnectionId) {
          const connected = await api(`/api/connections/${encodeURIComponent(editingConnectionId)}`, input, 'PUT');
          await applyConnectedServer(connected);
          return;
        }

        if (state.selectedSavedSessionId) {
          if (state.sessionFormDirty) {
            await saveCurrentSession(true);
          }
          const connected = await api(`/api/sessions/${encodeURIComponent(state.selectedSavedSessionId)}/open`, {}, 'POST');
          await applyConnectedServer(connected);
          return;
        }

        if (input.name) {
          const saved = await saveCurrentSession(true);
          const connected = await api(`/api/sessions/${encodeURIComponent(saved.id)}/open`, {}, 'POST');
          await applyConnectedServer(connected);
          return;
        }

        const connected = await api('/api/connections', input, 'POST');
        await applyConnectedServer(connected);
      } catch (error) {
        setConnectionStatus(error.message, 'error');
      } finally {
        button.disabled = false;
      }
    });

    api('/api/config').then(config => {
      state.config = config;
      document.getElementById('refresh').disabled = true;


      document.getElementById('write-warning').hidden = Boolean(config.allowWriteOperations) || operation.value === 'Select';
      updateSqlHelpText(workspace);
      if (!config.allowWriteOperations) {
        document.getElementById('dry-run').checked = true;
        document.getElementById('dry-run').disabled = true;
      }

      loadSavedSessions();
      const cachedSessions = sessionStorage.getItem('dbConnectionSessions');
      const legacySession = sessionStorage.getItem('dbConnectionSession');
      let saved = { activeConnectionId: null, connections: [] };
      try {
        if (cachedSessions) saved = JSON.parse(cachedSessions);
        else if (legacySession) {
          const previous = JSON.parse(legacySession);
          saved = { activeConnectionId: previous.connectionId, connections: [previous] };
          sessionStorage.removeItem('dbConnectionSession');
        }
      } catch {
        sessionStorage.removeItem('dbConnectionSessions');
        sessionStorage.removeItem('dbConnectionSession');
        return;
      }
      if (!saved.connections?.length) return;

      return Promise.all(saved.connections.map(async connection => {
        try {
          const sessionInfo = await api(`/api/connections/${encodeURIComponent(connection.connectionId)}`);
          return { ...connection, provider: sessionInfo.provider, label: `${connection.serverName} · ${sessionInfo.provider}`, schema: null, databaseName: null, tableName: null };
        } catch {
          return null;
        }
      })).then(connections => {
        state.connections = connections.filter(Boolean);
        if (!state.connections.length) {
          sessionStorage.removeItem('dbConnectionSessions');
          showConnectionScreen(false);
          setConnectionStatus('Your previous connections expired. Enter the server details again.', 'error');
          return;
        }
        const selected = state.connections.find(item => item.connectionId === saved.activeConnectionId) || state.connections[0];
        state.activeConnectionId = null;
        renderTree();
        return activateConnection(selected.connectionId);
      });
    }).catch(error => setConnectionStatus(error.message, 'error'));

    function applyTheme(theme) {
      const next = theme === 'dark' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('dbExplorerTheme', next); } catch { }
      const label = next === 'dark' ? '☀️ Light' : '🌙 Dark';
      const title = next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
      for (const id of ['theme-toggle-wb', 'theme-toggle-connect']) {
        const btn = document.getElementById(id);
        if (btn) { btn.textContent = label; btn.title = title; }
      }
      if (typeof SqlEditorBundle !== 'undefined' && typeof SqlEditorBundle.setTheme === 'function') {
        SqlEditorBundle.setTheme(next === 'dark');
      }
    }

    function toggleTheme() {
      const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    }

    document.getElementById('theme-toggle-wb')?.addEventListener('click', toggleTheme);
    document.getElementById('theme-toggle-connect')?.addEventListener('click', toggleTheme);
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
