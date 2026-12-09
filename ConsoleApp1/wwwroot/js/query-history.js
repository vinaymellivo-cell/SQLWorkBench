    const queryHistoryStorageKey = 'databaseExplorer.queryHistory.v1';
    const queryHistoryUiStorageKey = 'databaseExplorer.queryHistoryUi.v1';

    let queryHistory = loadQueryHistory();
    let queryHistoryUi = loadQueryHistoryUi();
    let selectedQueryHistoryId = null;

    function loadQueryHistory() {
      try {
        const entries = JSON.parse(localStorage.getItem(queryHistoryStorageKey) || '[]');
        return Array.isArray(entries) ? entries.filter(entry => entry && typeof entry.sql === 'string') : [];
      } catch {
        return [];
      }
    }

    function loadQueryHistoryUi() {
      const defaults = { collapsed: false, height: 230 };
      try {
        const saved = JSON.parse(localStorage.getItem(queryHistoryUiStorageKey) || '{}');
        if (!saved || typeof saved !== 'object') return defaults;
        return {
          collapsed: Boolean(saved.collapsed),
          height: Math.max(120, Math.min(560, Number(saved.height) || 230))
        };
      } catch {
        return defaults;
      }
    }

    function saveQueryHistoryUi() {
      try {
        localStorage.setItem(queryHistoryUiStorageKey, JSON.stringify({
          collapsed: queryHistoryUi.collapsed,
          height: queryHistoryUi.height
        }));
      } catch { }
    }

    function recordExecutedQuery({ connectionId, databaseName, source, sql, parameters = {}, response = null, error = '', durationMs = 0, dryRun = false }) {
      if (!sql?.trim()) return;
      const connection = state.connections.find(item => item.connectionId === connectionId);
      const entry = {
        id: crypto.randomUUID(),
        executedAt: new Date().toISOString(),
        connectionId,
        provider: connection?.provider || state.provider,
        serverName: connection?.serverName || 'Unknown server',
        databaseName: databaseName || '',
        source,
        sql: sql.slice(0, 50_000),
        parameters: parameters && typeof parameters === 'object' ? parameters : {},
        success: Boolean(response?.success),
        dryRun: Boolean(dryRun),
        affectedRows: response?.affectedRows ?? null,
        error: String(error || response?.error || '').slice(0, 2000),
        durationMs: Math.max(0, Math.round(durationMs))
      };
      queryHistory.unshift(entry);
      queryHistory = queryHistory.slice(0, 250);
      selectedQueryHistoryId = entry.id;
      try {
        localStorage.setItem(queryHistoryStorageKey, JSON.stringify(queryHistory));
      } catch {
        queryHistory = queryHistory.slice(0, 75);
        try { localStorage.setItem(queryHistoryStorageKey, JSON.stringify(queryHistory)); } catch { }
      }
      refreshQueryHistoryView();
      const logWrap = document.getElementById('query-history-log-wrap');
      if (logWrap) logWrap.scrollTop = 0;
    }

    function formatHistoryTime(iso) {
      const stamp = new Date(iso);
      if (Number.isNaN(stamp.getTime())) return '--:--:--';
      return stamp.toLocaleTimeString([], { hour12: false });
    }

    function collapseSqlPreview(sql) {
      return String(sql || '').replace(/\s+/g, ' ').trim();
    }

    function getFilteredQueryHistory() {
      const filter = (document.getElementById('query-history-search')?.value || '').trim().toLowerCase();
      const statusFilter = document.getElementById('query-history-status')?.value || 'all';
      const currentDbOnly = Boolean(document.getElementById('query-history-current-db')?.checked);
      return queryHistory.filter(entry => {
        if (statusFilter === 'success' && !entry.success) return false;
        if (statusFilter === 'failed' && entry.success) return false;
        if (currentDbOnly && state.connection) {
          if (entry.connectionId !== state.connection) return false;
          if (state.database?.databaseName && entry.databaseName !== state.database.databaseName) return false;
        }
        if (!filter) return true;
        return `${entry.sql} ${entry.serverName} ${entry.databaseName} ${entry.provider} ${entry.source} ${entry.error || ''}`.toLowerCase().includes(filter);
      });
    }

    function canLoadHistoryQuery(entry) {
      if (!entry) return false;
      const connection = state.connections.find(item => item.connectionId === entry.connectionId);
      return Boolean(connection?.schema?.databases?.some(database => database.databaseName === entry.databaseName));
    }

    function normalizeHistorySqlForEditor(sql, parameters) {
      const params = parameters && typeof parameters === 'object' ? parameters : {};
      const keys = Object.keys(params);
      if (!keys.some(key => key.startsWith('@'))) {
        return { sql, parameters: params };
      }
      const normalizedParams = {};
      const replaceKeys = new Map();
      for (const [key, value] of Object.entries(params)) {
        const cleanKey = key.replace(/^@+/, '');
        normalizedParams[cleanKey] = value;
        if (key.startsWith('@') && cleanKey) replaceKeys.set(cleanKey.toLowerCase(), cleanKey);
      }
      let out = '';
      let quote = '';
      let inBracket = false;
      let lineComment = false;
      let blockComment = false;
      for (let i = 0; i < sql.length; i++) {
        const ch = sql[i];
        const next = sql[i + 1] || '';
        if (lineComment) {
          out += ch;
          if (ch === '\r' || ch === '\n') lineComment = false;
          continue;
        }
        if (blockComment) {
          out += ch;
          if (ch === '*' && next === '/') { out += next; i++; blockComment = false; }
          continue;
        }
        if (inBracket) {
          out += ch;
          if (ch === ']') {
            if (next === ']') { out += next; i++; }
            else inBracket = false;
          }
          continue;
        }
        if (quote) {
          out += ch;
          if (ch === '\\' && next) { out += next; i++; }
          else if (ch === quote) {
            if (next === quote) { out += next; i++; }
            else quote = '';
          }
          continue;
        }
        if ((ch === '-' && next === '-') || ch === '#') { lineComment = true; out += ch; continue; }
        if (ch === '/' && next === '*') { blockComment = true; out += ch; continue; }
        if (ch === '[') { inBracket = true; out += ch; continue; }
        if (ch === '\'' || ch === '"' || ch === '`') { quote = ch; out += ch; continue; }
        if (ch === '@' && /[A-Za-z_]/.test(next) && !/[A-Za-z0-9_.]/.test(sql[i - 1] || '')) {
          let end = i + 1;
          while (end < sql.length && /[A-Za-z0-9_]/.test(sql[end])) end++;
          const name = sql.slice(i + 1, end);
          if (replaceKeys.has(name.toLowerCase())) {
            out += `:${replaceKeys.get(name.toLowerCase())}`;
            i = end - 1;
            continue;
          }
        }
        out += ch;
      }
      return { sql: out, parameters: normalizedParams };
    }

    function renderQueryHistoryInspector(entry) {
      const inspector = document.getElementById('query-history-inspector');
      if (!inspector) return;
      inspector.replaceChildren();
      if (!entry) {
        const empty = document.createElement('p');
        empty.className = 'qh-empty';
        empty.textContent = queryHistory.length
          ? 'Select a query row on the left to inspect its full SQL, parameters, and actions.'
          : 'Executed queries from Query Builder, SQL Text, Data Grid, and Schema Editors appear here live.';
        inspector.append(empty);
        return;
      }

      const meta = document.createElement('div');
      meta.className = 'query-history-inspector-meta';
      const stamp = new Date(entry.executedAt);
      const statusPill = document.createElement('span');
      statusPill.className = `qh-status ${entry.dryRun ? 'dry' : (entry.success ? 'ok' : 'err')}`;
      statusPill.textContent = entry.dryRun ? 'Preview' : (entry.success ? 'OK' : 'Error');
      meta.append(statusPill);
      const details = [
        Number.isNaN(stamp.getTime()) ? '' : stamp.toLocaleString(),
        `${entry.serverName} · ${entry.provider}`,
        entry.databaseName,
        entry.source,
        `${entry.durationMs || 0} ms`,
        entry.affectedRows !== null && entry.affectedRows !== undefined ? `${entry.affectedRows} row(s)` : ''
      ].filter(Boolean);
      for (const value of details) {
        const span = document.createElement('span');
        span.textContent = value;
        meta.append(span);
      }

      const body = document.createElement('div');
      body.className = 'query-history-inspector-body';
      const sqlPre = document.createElement('pre');
      sqlPre.className = 'query-history-sql';
      sqlPre.textContent = entry.sql;
      body.append(sqlPre);

      if (entry.error) {
        const errBox = document.createElement('p');
        errBox.className = 'status error query-history-error';
        errBox.textContent = entry.error;
        body.append(errBox);
      }

      const paramEntries = entry.parameters && typeof entry.parameters === 'object' ? Object.entries(entry.parameters) : [];
      if (paramEntries.length) {
        const paramsDetails = document.createElement('details');
        paramsDetails.className = 'query-history-params';
        paramsDetails.open = true;
        const summary = document.createElement('summary');
        summary.textContent = `Parameters (${paramEntries.length})`;
        const paramsPre = document.createElement('pre');
        paramsPre.textContent = JSON.stringify(entry.parameters, null, 2);
        paramsDetails.append(summary, paramsPre);
        body.append(paramsDetails);
      }

      const actions = document.createElement('div');
      actions.className = 'query-history-inspector-actions';
      const hint = document.createElement('span');
      hint.className = 'subtle';
      hint.textContent = 'Double-click a row to load · saved in browser';
      const buttons = document.createElement('div');
      buttons.style.display = 'flex';
      buttons.style.gap = '7px';

      const copy = makeButton('Copy SQL', 'secondary qh-btn');
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(entry.sql);
          copy.textContent = 'Copied';
          setTimeout(() => { if (copy.isConnected) copy.textContent = 'Copy SQL'; }, 1400);
        } catch {
          setStatus('Clipboard access is unavailable in this browser.', 'error');
        }
      });

      const canLoad = canLoadHistoryQuery(entry);
      const load = makeButton('Load into SQL editor', 'qh-btn');
      load.disabled = !canLoad;
      load.title = canLoad
        ? 'Open the matching database session and load this query without running it.'
        : 'Reconnect to this server and refresh its schema to load this query.';
      load.addEventListener('click', () => loadHistoryQuery(entry));

      buttons.append(copy, load);
      actions.append(hint, buttons);
      inspector.append(meta, body, actions);
    }

    function selectQueryHistoryRow(entry, rowEl = null) {
      selectedQueryHistoryId = entry.id;
      const list = document.getElementById('query-history-list');
      if (list) {
        for (const row of list.querySelectorAll('tr[data-entry-id]')) {
          row.setAttribute('aria-selected', String(row.dataset.entryId === entry.id));
        }
      }
      if (rowEl) rowEl.scrollIntoView({ block: 'nearest' });
      renderQueryHistoryInspector(entry);
    }

    function renderQueryHistory() {
      const list = document.getElementById('query-history-list');
      if (!list) return;
      const entries = getFilteredQueryHistory();
      const countBadge = document.getElementById('query-history-count');
      if (countBadge) {
        countBadge.textContent = entries.length === queryHistory.length
          ? String(queryHistory.length)
          : `${entries.length} / ${queryHistory.length}`;
      }
      const latestLabel = document.getElementById('query-history-latest');
      if (latestLabel) {
        const latest = queryHistory[0];
        latestLabel.textContent = latest
          ? `${formatHistoryTime(latest.executedAt)} · ${latest.success ? 'OK' : 'ERR'} · ${latest.durationMs || 0} ms · ${collapseSqlPreview(latest.sql)}`
          : 'No queries executed yet';
      }

      if (!entries.length) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = 6;
        const empty = document.createElement('p');
        empty.className = 'qh-empty';
        empty.textContent = queryHistory.length ? 'No queries match this filter.' : 'No queries have been run yet.';
        cell.append(empty);
        row.append(cell);
        list.replaceChildren(row);
        renderQueryHistoryInspector(null);
        return;
      }

      let selectedEntry = entries.find(entry => entry.id === selectedQueryHistoryId);
      if (!selectedEntry) {
        selectedEntry = entries[0];
        selectedQueryHistoryId = selectedEntry.id;
      }

      list.replaceChildren(...entries.map((entry, index) => {
        const row = document.createElement('tr');
        row.dataset.entryId = entry.id;
        row.tabIndex = 0;
        row.setAttribute('aria-selected', String(entry.id === selectedQueryHistoryId));

        const timeCell = document.createElement('td');
        timeCell.className = 'qh-time';
        timeCell.textContent = formatHistoryTime(entry.executedAt);
        const stamp = new Date(entry.executedAt);
        if (!Number.isNaN(stamp.getTime())) timeCell.title = stamp.toLocaleString();

        const statusCell = document.createElement('td');
        const pill = document.createElement('span');
        pill.className = `qh-status ${entry.dryRun ? 'dry' : (entry.success ? 'ok' : 'err')}`;
        pill.textContent = entry.dryRun ? 'Preview' : (entry.success ? 'OK' : 'ERR');
        statusCell.append(pill);

        const durationCell = document.createElement('td');
        durationCell.className = 'qh-num';
        durationCell.textContent = `${entry.durationMs || 0} ms`;

        const rowsCell = document.createElement('td');
        rowsCell.className = 'qh-num';
        rowsCell.textContent = entry.affectedRows === null || entry.affectedRows === undefined ? '—' : String(entry.affectedRows);

        const targetCell = document.createElement('td');
        const targetText = [entry.databaseName, entry.source].filter(Boolean).join(' · ') || entry.serverName;
        targetCell.textContent = targetText;
        targetCell.title = `${entry.serverName} · ${entry.provider}${entry.databaseName ? ` / ${entry.databaseName}` : ''} (${entry.source})`;

        const sqlCell = document.createElement('td');
        sqlCell.className = 'qh-sql-cell';
        const preview = collapseSqlPreview(entry.sql);
        sqlCell.textContent = preview;
        sqlCell.title = entry.sql.slice(0, 600);

        row.append(timeCell, statusCell, durationCell, rowsCell, targetCell, sqlCell);
        row.addEventListener('click', () => selectQueryHistoryRow(entry, row));
        row.addEventListener('dblclick', () => {
          if (canLoadHistoryQuery(entry)) loadHistoryQuery(entry);
        });
        row.addEventListener('keydown', event => {
          if (event.key === 'ArrowDown' && index + 1 < entries.length) {
            event.preventDefault();
            const nextRow = row.nextElementSibling;
            if (nextRow) { nextRow.focus(); selectQueryHistoryRow(entries[index + 1], nextRow); }
          } else if (event.key === 'ArrowUp' && index > 0) {
            event.preventDefault();
            const prevRow = row.previousElementSibling;
            if (prevRow) { prevRow.focus(); selectQueryHistoryRow(entries[index - 1], prevRow); }
          } else if (event.key === 'Enter') {
            event.preventDefault();
            if (canLoadHistoryQuery(entry)) loadHistoryQuery(entry);
          }
        });
        return row;
      }));

      renderQueryHistoryInspector(selectedEntry);
    }

    function refreshQueryHistoryView() {
      const panel = document.getElementById('query-history-panel');
      if (panel && !panel.hidden) renderQueryHistory();
    }

    function syncQueryHistoryDock() {
      const panel = document.getElementById('query-history-panel');
      const resizer = document.getElementById('query-history-resizer');
      const body = document.getElementById('query-history-body');
      const controls = document.getElementById('query-history-controls');
      const latest = document.getElementById('query-history-latest');
      const toggle = document.getElementById('query-history-toggle');
      if (!panel || !resizer) return;

      const inExplorer = !appLayout.hidden;
      document.body.classList.toggle('explorer-open', inExplorer);
      panel.hidden = !inExplorer;
      resizer.hidden = !(inExplorer && !queryHistoryUi.collapsed);

      panel.classList.toggle('collapsed', queryHistoryUi.collapsed);
      const clampedHeight = Math.max(120, Math.min(560, Number(queryHistoryUi.height) || 230));
      panel.style.setProperty('--qh-height', `${clampedHeight}px`);
      if (body) body.hidden = queryHistoryUi.collapsed;
      if (controls) controls.hidden = queryHistoryUi.collapsed;
      if (latest) latest.hidden = !queryHistoryUi.collapsed;
      if (toggle) {
        toggle.textContent = queryHistoryUi.collapsed ? '▸' : '▾';
        toggle.setAttribute('aria-expanded', String(!queryHistoryUi.collapsed));
      }
      if (inExplorer) renderQueryHistory();
    }

    async function loadHistoryQuery(entry) {
      if (!canLoadHistoryQuery(entry)) return;
      let session = state.workSessions.find(item => item.connectionId === entry.connectionId && item.databaseName === entry.databaseName);
      if (session) activateWorkSession(session.id);
      else session = await createDatabaseWorkSession(entry.connectionId, entry.databaseName);
      if (!session) return;
      const normalized = normalizeHistorySqlForEditor(entry.sql, entry.parameters);
      showMode('sql');
      const activeTab = getActiveQueryTab();
      const paramsJson = JSON.stringify(normalized.parameters || {}, null, 2);
      if (activeTab && !activeTab.sql.trim() && !isQueryTabDirty(activeTab)) {
        activeTab.sql = normalized.sql;
        activeTab.prefilledSql = '';
        activeTab.parametersText = paramsJson;
        state.prefilledSql = '';
        setSqlEditorValue(normalized.sql);
        const paramsEl = document.getElementById('sql-parameters');
        if (paramsEl) paramsEl.value = paramsJson;
        renderQueryTabs(workspace);
      } else {
        createQueryTab(normalized.sql, null, paramsJson, false);
      }
      saveActiveWorkSession();
      setStatus(`Loaded a query from ${entry.serverName} · ${entry.databaseName}. It has not been run.`, 'success');
    }

    function initializeQueryHistory() {
      selectedQueryHistoryId = queryHistory[0]?.id || null;
      document.getElementById('query-history-toggle').addEventListener('click', () => {
        queryHistoryUi.collapsed = !queryHistoryUi.collapsed;
        saveQueryHistoryUi();
        syncQueryHistoryDock();
      });
      document.getElementById('query-history-search').addEventListener('input', renderQueryHistory);
      document.getElementById('query-history-status').addEventListener('change', renderQueryHistory);
      document.getElementById('query-history-current-db').addEventListener('change', renderQueryHistory);
      document.getElementById('query-history-clear').addEventListener('click', () => {
        if (!queryHistory.length) return;
        queryHistory = [];
        selectedQueryHistoryId = null;
        localStorage.removeItem(queryHistoryStorageKey);
        renderQueryHistory();
      });

      const resizer = document.getElementById('query-history-resizer');
      let resizing = false;
      resizer.addEventListener('pointerdown', event => {
        if (queryHistoryUi.collapsed) return;
        resizing = true;
        resizer.classList.add('dragging');
        resizer.setPointerCapture?.(event.pointerId);
        event.preventDefault();
      });
      window.addEventListener('pointermove', event => {
        if (!resizing) return;
        const maxHeight = Math.max(160, Math.round(window.innerHeight * 0.62));
        const nextHeight = Math.max(120, Math.min(maxHeight, Math.round(window.innerHeight - event.clientY - 14)));
        queryHistoryUi.height = nextHeight;
        document.getElementById('query-history-panel')?.style.setProperty('--qh-height', `${nextHeight}px`);
      });
      const finishResize = () => {
        if (!resizing) return;
        resizing = false;
        resizer.classList.remove('dragging');
        saveQueryHistoryUi();
      };
      window.addEventListener('pointerup', finishResize);
      window.addEventListener('pointercancel', finishResize);
      resizer.addEventListener('keydown', event => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        const maxHeight = Math.max(160, Math.round(window.innerHeight * 0.62));
        const delta = event.key === 'ArrowUp' ? 24 : -24;
        queryHistoryUi.height = Math.max(120, Math.min(maxHeight, (queryHistoryUi.height || 230) + delta));
        saveQueryHistoryUi();
        syncQueryHistoryDock();
      });

      const splitResizer = document.getElementById('query-history-split-resizer');
      const historyBody = document.getElementById('query-history-body');
      const historyPanel = document.getElementById('query-history-panel');
      if (queryHistoryUi.inspectorWidth && historyPanel) {
        historyPanel.style.setProperty('--qh-inspector-width', `${queryHistoryUi.inspectorWidth}px`);
      }
      if (splitResizer && historyBody && historyPanel) {
        let splitResizing = false;
        splitResizer.addEventListener('pointerdown', event => {
          splitResizing = true;
          splitResizer.classList.add('dragging');
          splitResizer.setPointerCapture?.(event.pointerId);
          event.preventDefault();
        });
        window.addEventListener('pointermove', event => {
          if (!splitResizing) return;
          const rect = historyBody.getBoundingClientRect();
          const maxW = Math.max(260, Math.round(rect.width - 200));
          const nextW = Math.max(220, Math.min(maxW, Math.round(rect.right - event.clientX)));
          queryHistoryUi.inspectorWidth = nextW;
          historyPanel.style.setProperty('--qh-inspector-width', `${nextW}px`);
        });
        const finishSplitResize = () => {
          if (!splitResizing) return;
          splitResizing = false;
          splitResizer.classList.remove('dragging');
          saveQueryHistoryUi();
        };
        window.addEventListener('pointerup', finishSplitResize);
        window.addEventListener('pointercancel', finishSplitResize);
      }
      syncQueryHistoryDock();
      initializeLayoutResizers();
    }
