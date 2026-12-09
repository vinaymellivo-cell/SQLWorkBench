    let exportContextState = { rows: [], sql: '', tableName: null, suggestedName: 'export', format: 'Csv' };

    function getExportOptionsFromUi() {
      const format = exportContextState.format || 'Csv';
      return {
        sourceMode: document.getElementById('export-source').value,
        format,
        filename: document.getElementById('export-filename').value.trim() || `export.${format.toLowerCase()}`,
        delimiter: document.getElementById('export-csv-delimiter').value,
        quoteChar: document.getElementById('export-csv-quote').value,
        includeHeaders: document.getElementById('export-csv-headers').checked,
        nullValue: document.getElementById('export-csv-null').value,
        lineEnding: document.getElementById('export-csv-eol').value === 'lf' ? '\n' : '\r\n',
        prettyPrint: document.getElementById('export-json-pretty').checked,
        jsonMode: document.getElementById('export-json-mode').value,
        rootElement: document.getElementById('export-xml-root').value.trim() || 'rows',
        rowElement: document.getElementById('export-xml-row').value.trim() || 'row',
        includeXmlDeclaration: document.getElementById('export-xml-decl').checked,
        nullAsAttribute: document.getElementById('export-xml-nil').checked
      };
    }

    function formatGridRowsCsv(rows, opts) {
      if (!rows.length) return '';
      const cols = Array.from(new Set(rows.flatMap(r => Object.keys(r))));
      const esc = val => {
        const str = val === null || val === undefined ? (opts.nullValue ?? '') : String(val);
        if (!opts.quoteChar) return str.replace(/[\r\n]+/g, ' ');
        if (str.includes(opts.delimiter) || str.includes(opts.quoteChar) || str.includes('\r') || str.includes('\n')) {
          return opts.quoteChar + str.split(opts.quoteChar).join(opts.quoteChar + opts.quoteChar) + opts.quoteChar;
        }
        return str;
      };
      const lines = [];
      if (opts.includeHeaders) lines.push(cols.map(esc).join(opts.delimiter));
      for (const row of rows) {
        lines.push(cols.map(c => esc(row[c])).join(opts.delimiter));
      }
      return lines.join(opts.lineEnding) + opts.lineEnding;
    }

    function formatGridRowsJson(rows, opts) {
      if (opts.jsonMode === 'Ndjson') {
        return rows.map(r => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : '');
      }
      return JSON.stringify(rows, null, opts.prettyPrint ? 2 : 0);
    }

    function sanitizeXmlTag(name, fallback) {
      const cleaned = String(name || '').trim().replace(/[^a-zA-Z0-9_.-]/g, '_');
      if (!cleaned || /^[^a-zA-Z_]/.test(cleaned)) return fallback;
      return cleaned;
    }

    function escapeXmlText(val) {
      return String(val)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    }

    function formatGridRowsXml(rows, opts) {
      const rootTag = sanitizeXmlTag(opts.rootElement, 'rows');
      const rowTag = sanitizeXmlTag(opts.rowElement, 'row');
      const cols = Array.from(new Set(rows.flatMap(r => Object.keys(r))));
      const lines = [];
      if (opts.includeXmlDeclaration) lines.push('<?xml version="1.0" encoding="utf-8"?>');
      lines.push(`<${rootTag}${opts.nullAsAttribute ? ' xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"' : ''}>`);
      for (const row of rows) {
        lines.push(`  <${rowTag}>`);
        for (const col of cols) {
          const tag = sanitizeXmlTag(col, 'column');
          const v = row[col];
          if (v === null || v === undefined) {
            lines.push(opts.nullAsAttribute ? `    <${tag} xsi:nil="true" />` : `    <${tag} />`);
          } else {
            lines.push(`    <${tag}>${escapeXmlText(v)}</${tag}>`);
          }
        }
        lines.push(`  </${rowTag}>`);
      }
      lines.push(`</${rootTag}>`);
      return lines.join('\n');
    }

    function formatGridRows(rows, opts) {
      if (opts.format === 'Json') return formatGridRowsJson(rows, opts);
      if (opts.format === 'Xml') return formatGridRowsXml(rows, opts);
      return formatGridRowsCsv(rows, opts);
    }

    function buildServerExportPayload(opts, maxRows = null) {
      return {
        connection: state.connection,
        databaseName: state.database?.databaseName || state.database || '',
        source: opts.sourceMode === 'table' ? 'Table' : 'Query',
        tableName: exportContextState.tableName || state.table?.tableName || null,
        sql: exportContextState.sql || getSqlEditorValue(workspace),
        parameters: parseParametersSafely(),
        format: opts.format,
        maxRows,
        delimiter: opts.delimiter,
        quoteChar: opts.quoteChar,
        includeHeaders: opts.includeHeaders,
        nullValue: opts.nullValue,
        lineEnding: opts.lineEnding,
        prettyPrint: opts.prettyPrint,
        jsonMode: opts.jsonMode,
        rootElement: opts.rootElement,
        rowElement: opts.rowElement,
        includeXmlDeclaration: opts.includeXmlDeclaration,
        nullAsAttribute: opts.nullAsAttribute
      };
    }

    function parseParametersSafely() {
      try {
        const raw = document.getElementById('sql-parameters')?.value || '{}';
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    }

    async function refreshExportPreview() {
      const previewBox = document.getElementById('export-preview-box');
      const statusEl = document.getElementById('export-dialog-status');
      const metaEl = document.getElementById('export-preview-meta');
      const opts = getExportOptionsFromUi();
      statusEl.hidden = true;

      if (opts.sourceMode === 'grid') {
        const sample = (exportContextState.rows || []).slice(0, 20);
        previewBox.textContent = formatGridRows(sample, opts) || '(No rows in current grid)';
        metaEl.textContent = `Preview (${sample.length} of ${(exportContextState.rows || []).length} loaded rows)`;
        return;
      }

      previewBox.textContent = 'Generating preview…';
      try {
        const res = await api('/api/export/preview', buildServerExportPayload(opts, 20));
        if (!res.success) throw new Error(res.error || 'Could not generate preview.');
        previewBox.textContent = res.previewText || '(Empty result)';
        metaEl.textContent = res.truncated ? `Preview (first ${res.rowCount} rows)` : `Preview (${res.rowCount} rows)`;
      } catch (err) {
        previewBox.textContent = '';
        statusEl.hidden = false;
        statusEl.className = 'status error';
        statusEl.textContent = err.message;
      }
    }

    function openExportDialog(ctx) {
      exportContextState = {
        rows: Array.isArray(ctx?.rows) ? ctx.rows : [],
        sql: ctx?.sql || '',
        tableName: ctx?.tableName || null,
        suggestedName: ctx?.suggestedName || ctx?.tableName || 'export',
        format: exportContextState.format || 'Csv'
      };
      const dialog = document.getElementById('export-data-dialog');
      const sourceSel = document.getElementById('export-source');
      const gridOpt = sourceSel.querySelector('option[value="grid"]');
      const tableOpt = sourceSel.querySelector('option[value="table"]');
      const queryOpt = sourceSel.querySelector('option[value="query"]');
      gridOpt.disabled = !exportContextState.rows.length;
      tableOpt.disabled = !exportContextState.tableName;
      queryOpt.disabled = !exportContextState.sql?.trim();

      if (exportContextState.rows.length) sourceSel.value = 'grid';
      else if (exportContextState.tableName) sourceSel.value = 'table';
      else sourceSel.value = 'query';

      const ext = exportContextState.format.toLowerCase();
      document.getElementById('export-filename').value = `${exportContextState.suggestedName}.${ext}`;
      document.getElementById('export-xml-root').value = sanitizeXmlTag(exportContextState.tableName || 'rows', 'rows');
      document.getElementById('export-dialog-status').hidden = true;
      dialog.showModal();
      refreshExportPreview();
    }

    async function saveBlobToPc(blob, filename, format) {
      const mime = format === 'Json' ? 'application/json' : format === 'Xml' ? 'application/xml' : 'text/csv';
      const ext = '.' + format.toLowerCase();
      if (typeof window.showSaveFilePicker === 'function') {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: filename,
            types: [{ description: `${format} file`, accept: { [mime]: [ext] } }]
          });
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          return;
        } catch (err) {
          if (err?.name === 'AbortError') return;
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function openGenerateDataDialog(tableName) {
      const dialog = document.getElementById('generate-data-dialog');
      if (!dialog || !tableName) return;
      const dbName = state.database?.databaseName || state.database || '';
      dialog.dataset.tableName = tableName;
      document.getElementById('generate-target-label').textContent = `Target table: ${dbName}.${tableName}`;
      document.getElementById('generate-warnings-box').hidden = true;
      document.getElementById('generate-preview-box').hidden = true;
      document.getElementById('generate-dialog-status').hidden = true;
      const runBtn = document.getElementById('generate-run-btn');
      runBtn.disabled = !state.config?.allowWriteOperations;
      runBtn.title = runBtn.disabled ? 'Enable AllowWriteOperations in configuration to insert generated rows.' : '';
      dialog.showModal();
    }

    (() => {
      const dialog = document.getElementById('generate-data-dialog');
      if (!dialog) return;
      document.getElementById('generate-dialog-close').addEventListener('click', () => dialog.close());

      const runGenerate = async dryRun => {
        const tableName = dialog.dataset.tableName;
        const dbName = state.database?.databaseName || state.database || '';
        const rowCount = Number(document.getElementById('generate-row-count').value || 100);
        const nullPercent = Number(document.getElementById('generate-null-percent').value || 0);
        const seedVal = document.getElementById('generate-seed').value;
        const statusEl = document.getElementById('generate-dialog-status');
        const warningsEl = document.getElementById('generate-warnings-box');
        const previewEl = document.getElementById('generate-preview-box');
        const previewBtn = document.getElementById('generate-preview-btn');
        const runBtn = document.getElementById('generate-run-btn');

        previewBtn.disabled = true;
        runBtn.disabled = true;
        statusEl.hidden = false;
        statusEl.className = 'status';
        statusEl.textContent = dryRun ? 'Generating SQL preview…' : `Generating ${rowCount} row(s)…`;
        try {
          const res = await api('/api/generate-data', {
            connection: state.connection,
            databaseName: dbName,
            tableName,
            rowCount,
            nullPercent,
            dryRun,
            seed: seedVal !== '' ? Number(seedVal) : null
          });
          if (!res.success) throw new Error(res.error || 'Data generation failed.');

          if (Array.isArray(res.warnings) && res.warnings.length) {
            warningsEl.hidden = false;
            warningsEl.textContent = res.warnings.join(' ');
          } else {
            warningsEl.hidden = true;
          }

          if (res.sampleSql) {
            previewEl.hidden = false;
            previewEl.textContent = res.sampleSql;
          }

          statusEl.className = 'status success';
          if (dryRun) {
            statusEl.textContent = `Dry run succeeded in ${res.durationMs} ms. Showing sample INSERT statements below.`;
          } else {
            statusEl.textContent = `Inserted ${res.rowsInserted} row(s) into ${tableName} in ${res.durationMs} ms.`;
            if (res.sampleSql) {
              recordExecutedQuery({
                connectionId: state.connection,
                databaseName: dbName,
                source: 'Generate data',
                sql: `-- Generated ${res.rowsInserted} row(s) into ${tableName}\n${res.sampleSql}`,
                response: { success: true, affectedRows: res.rowsInserted },
                durationMs: res.durationMs
              });
            }
            if (typeof loadTableData === 'function' && !document.getElementById('table-data-workspace').hidden) {
              tableDataState.entries = [];
              tableDataState.loaded = false;
              await loadTableData();
            }
          }
        } catch (err) {
          statusEl.className = 'status error';
          statusEl.textContent = err.message;
        } finally {
          previewBtn.disabled = false;
          runBtn.disabled = !state.config?.allowWriteOperations;
        }
      };

      document.getElementById('generate-preview-btn').addEventListener('click', () => runGenerate(true));
      document.getElementById('generate-run-btn').addEventListener('click', () => runGenerate(false));
    })();

    (() => {
      const dialog = document.getElementById('export-data-dialog');
      if (!dialog) return;
      const syncFormatTabs = format => {
        exportContextState.format = format;
        dialog.querySelectorAll('.export-format-tab').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.exportFormat === format);
        });
        document.getElementById('export-opts-csv').hidden = format !== 'Csv';
        document.getElementById('export-opts-json').hidden = format !== 'Json';
        document.getElementById('export-opts-xml').hidden = format !== 'Xml';
        const fnInput = document.getElementById('export-filename');
        const base = (fnInput.value || 'export').replace(/\.(csv|json|xml)$/i, '');
        fnInput.value = `${base}.${format.toLowerCase()}`;
        refreshExportPreview();
      };
      dialog.querySelectorAll('.export-format-tab').forEach(btn => {
        btn.addEventListener('click', () => syncFormatTabs(btn.dataset.exportFormat));
      });
      document.getElementById('export-dialog-close').addEventListener('click', () => dialog.close());
      document.getElementById('export-refresh-preview').addEventListener('click', refreshExportPreview);
      dialog.querySelectorAll('select, input').forEach(el => {
        if (el.id !== 'export-filename') el.addEventListener('change', refreshExportPreview);
      });
      document.getElementById('export-copy-btn').addEventListener('click', async () => {
        const statusEl = document.getElementById('export-dialog-status');
        const opts = getExportOptionsFromUi();
        try {
          let text;
          if (opts.sourceMode === 'grid') {
            text = formatGridRows(exportContextState.rows || [], opts);
          } else {
            const resp = await fetch('/api/export', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(buildServerExportPayload(opts, null))
            });
            if (!resp.ok) throw new Error(await resp.text() || 'Export failed.');
            text = await resp.text();
          }
          await navigator.clipboard.writeText(text);
          statusEl.hidden = false;
          statusEl.className = 'status success';
          statusEl.textContent = 'Copied exported data to clipboard.';
        } catch (err) {
          statusEl.hidden = false;
          statusEl.className = 'status error';
          statusEl.textContent = err.message;
        }
      });
      document.getElementById('export-download-btn').addEventListener('click', async () => {
        const statusEl = document.getElementById('export-dialog-status');
        const opts = getExportOptionsFromUi();
        const btn = document.getElementById('export-download-btn');
        btn.disabled = true;
        statusEl.hidden = true;
        try {
          let blob;
          if (opts.sourceMode === 'grid') {
            const text = formatGridRows(exportContextState.rows || [], opts);
            const mime = opts.format === 'Json' ? 'application/json' : opts.format === 'Xml' ? 'application/xml' : 'text/csv';
            blob = new Blob([text], { type: `${mime};charset=utf-8` });
          } else {
            const resp = await fetch('/api/export', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(buildServerExportPayload(opts, null))
            });
            if (!resp.ok) throw new Error(await resp.text() || 'Export failed.');
            blob = await resp.blob();
          }
          await saveBlobToPc(blob, opts.filename, opts.format);
          statusEl.hidden = false;
          statusEl.className = 'status success';
          statusEl.textContent = `Exported ${opts.filename}.`;
        } catch (err) {
          statusEl.hidden = false;
          statusEl.className = 'status error';
          statusEl.textContent = err.message;
        } finally {
          btn.disabled = false;
        }
      });
    })();

    (() => {
      const dialog = document.getElementById('load-sql-file-dialog');
      if (!dialog) return;
      const closeDialog = () => {
        pendingLargeSqlFile = null;
        dialog.close();
      };
      document.getElementById('load-sql-file-close')?.addEventListener('click', closeDialog);
      document.getElementById('load-sql-file-cancel')?.addEventListener('click', closeDialog);
      document.getElementById('load-sql-file-editor')?.addEventListener('click', async () => {
        const pending = pendingLargeSqlFile;
        closeDialog();
        if (pending) await loadSqlFileIntoEditor(pending.file, pending.fileHandle);
      });
      document.getElementById('load-sql-file-run')?.addEventListener('click', async () => {
        const pending = pendingLargeSqlFile;
        const coe = document.getElementById('load-sql-continue-on-error').checked;
        closeDialog();
        if (pending) await executeSqlFileOnServer(pending.file, coe);
      });
    })();

    (() => {
      const dialog = document.getElementById('execute-sql-file-dialog');
      if (!dialog) return;
      let selectedFile = null;
      let activeQueryId = null;

      const fileInfoEl = document.getElementById('exec-sql-file-info');
      const progressBar = document.getElementById('exec-sql-progress');
      const progressText = document.getElementById('exec-sql-progress-text');
      const statusEl = document.getElementById('exec-sql-status');
      const runBtn = document.getElementById('exec-sql-run-btn');
      const stopBtn = document.getElementById('exec-sql-stop-btn');
      const chooseBtn = document.getElementById('exec-sql-choose-btn');

      const formatBytes = bytes => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
      };

      const setSelectedFile = file => {
        selectedFile = file;
        if (!file) {
          fileInfoEl.textContent = 'No file selected';
          runBtn.disabled = true;
          return;
        }
        fileInfoEl.textContent = `${file.name} (${formatBytes(file.size)})`;
        runBtn.disabled = !state.config?.allowWriteOperations;
        runBtn.title = runBtn.disabled ? 'Enable AllowWriteOperations in configuration to run SQL files.' : '';
      };

      window.openExecuteSqlFileDialog = () => {
        if (!activeWorkSessionContextIsValid()) return;
        const dbName = state.database?.databaseName || state.database || '';
        document.getElementById('exec-sql-target-label').textContent = dbName
          ? `Target database: ${dbName}`
          : 'Select a target database first.';
        statusEl.hidden = true;
        progressBar.hidden = true;
        progressBar.value = 0;
        progressText.textContent = '';
        stopBtn.hidden = true;
        setSelectedFile(selectedFile);
        dialog.showModal();
      };

      document.getElementById('exec-sql-file-close')?.addEventListener('click', () => dialog.close());
      chooseBtn?.addEventListener('click', async () => {
        if (typeof window.showOpenFilePicker === 'function') {
          try {
            const [handle] = await window.showOpenFilePicker({
              multiple: false,
              types: [{ description: 'SQL Files', accept: { 'application/sql': ['.sql'], 'text/plain': ['.txt', '.ddl'] } }]
            });
            if (handle) setSelectedFile(await handle.getFile());
            return;
          } catch (err) {
            if (err?.name === 'AbortError') return;
          }
        }
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.sql,.txt,.ddl,text/plain,application/sql';
        input.addEventListener('change', () => {
          if (input.files?.[0]) setSelectedFile(input.files[0]);
        });
        input.click();
      });

      stopBtn?.addEventListener('click', async () => {
        if (!activeQueryId) return;
        stopBtn.disabled = true;
        try {
          await api('/api/sql/cancel', { queryId: activeQueryId });
          progressText.textContent = 'Cancelling execution…';
        } catch { }
      });

      runBtn?.addEventListener('click', async () => {
        if (!selectedFile) return;
        const dbName = state.database?.databaseName || state.database || '';
        if (!dbName) {
          statusEl.hidden = false;
          statusEl.className = 'status error';
          statusEl.textContent = 'Select a target database before executing a SQL file.';
          return;
        }

        const queryId = crypto.randomUUID();
        activeQueryId = queryId;
        runBtn.disabled = true;
        chooseBtn.disabled = true;
        stopBtn.hidden = false;
        stopBtn.disabled = false;
        statusEl.hidden = true;
        progressBar.hidden = false;
        progressBar.value = 0;
        progressText.textContent = `Uploading and streaming ${selectedFile.name}…`;

        try {
          const formData = new FormData();
          formData.append('file', selectedFile, selectedFile.name);
          formData.append('connection', state.connection || '');
          formData.append('databaseName', dbName);
          formData.append('queryId', queryId);
          formData.append('continueOnError', document.getElementById('exec-sql-continue-on-error').checked ? 'true' : 'false');
          formData.append('useTransaction', document.getElementById('exec-sql-use-tx').checked ? 'true' : 'false');
          formData.append('streamProgress', 'true');

          const resp = await fetch('/api/sql/execute-file', { method: 'POST', body: formData });
          if (!resp.ok || !resp.body) {
            throw new Error(await resp.text() || `Request failed (${resp.status}).`);
          }

          const reader = resp.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let finalResult = null;

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let nl;
            while ((nl = buffer.indexOf('\n')) >= 0) {
              const line = buffer.slice(0, nl).trim();
              buffer = buffer.slice(nl + 1);
              if (!line) continue;
              const evt = JSON.parse(line);
              if (evt.type === 'progress' && evt.progress) {
                const p = evt.progress;
                if (p.totalBytes > 0) {
                  progressBar.value = Math.min(100, Math.round((p.bytesRead / p.totalBytes) * 100));
                }
                progressText.textContent = `${p.executedStatements.toLocaleString()} statement(s) executed` +
                  (p.failedStatements ? `, ${p.failedStatements} failed` : '') +
                  ` (${p.elapsedMs} ms)…`;
              } else if (evt.type === 'done') {
                finalResult = evt.result;
              }
            }
          }

          if (!finalResult) throw new Error('No completion response received from server.');
          progressBar.value = 100;

          const sampleSql = Array.isArray(finalResult.sampleStatements) && finalResult.sampleStatements.length
            ? `-- Executed file: ${selectedFile.name} (${finalResult.executedStatements} statement(s))\n${finalResult.sampleStatements.join('\n')}`
            : `-- Executed file: ${selectedFile.name}`;
          recordExecutedQuery({
            connectionId: state.connection,
            databaseName: dbName,
            source: 'Execute SQL file',
            sql: sampleSql,
            response: { success: finalResult.success, affectedRows: finalResult.totalAffectedRows, error: finalResult.error },
            error: finalResult.error || '',
            durationMs: finalResult.durationMs || 0
          });

          if (!finalResult.success) {
            throw new Error(finalResult.error || 'SQL file execution failed.');
          }

          progressText.textContent = `Completed ${finalResult.executedStatements.toLocaleString()} statement(s), ${finalResult.totalAffectedRows.toLocaleString()} row(s) affected in ${finalResult.durationMs} ms.`;
          statusEl.hidden = false;
          statusEl.className = 'status success';
          statusEl.textContent = `Successfully executed ${selectedFile.name}.`;
          if (finalResult.hasSchemaChanges) {
            await refreshSchema();
          }
        } catch (err) {
          statusEl.hidden = false;
          statusEl.className = 'status error';
          statusEl.textContent = err.message;
        } finally {
          activeQueryId = null;
          runBtn.disabled = !state.config?.allowWriteOperations || !selectedFile;
          chooseBtn.disabled = false;
          stopBtn.hidden = true;
        }
      });
    })();

    (() => {
      const dialog = document.getElementById('import-data-dialog');
      if (!dialog) return;
      let selectedFile = null;
      let activeFormat = 'Csv';
      let importCols = [];
      let selectedColIdx = 0;
      let activeQueryId = null;

      const fileInfoEl = document.getElementById('import-file-info');
      const dbSel = document.getElementById('import-database');
      const tableSel = document.getElementById('import-table');
      const colsHost = document.getElementById('import-cols-list');
      const previewHost = document.getElementById('import-preview-host');
      const progressBar = document.getElementById('import-progress');
      const progressText = document.getElementById('import-progress-text');
      const statusEl = document.getElementById('import-dialog-status');
      const loadEditorBtn = document.getElementById('import-load-editor-btn');
      const previewBtn = document.getElementById('import-preview-btn');
      const stopBtn = document.getElementById('import-stop-btn');
      const runBtn = document.getElementById('import-run-btn');
      const chooseBtn = document.getElementById('import-choose-btn');

      const syncFormatTabs = format => {
        activeFormat = format;
        dialog.querySelectorAll('[data-import-format]').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.importFormat === format);
        });
        document.getElementById('import-opts-csv').hidden = format !== 'Csv';
        document.getElementById('import-opts-json').hidden = format !== 'Json';
        document.getElementById('import-opts-sql').hidden = format !== 'Sql';
        document.getElementById('import-dest-box').hidden = format === 'Sql';
        previewBtn.hidden = format === 'Sql';
        loadEditorBtn.hidden = format !== 'Sql';
      };

      dialog.querySelectorAll('[data-import-format]').forEach(btn => {
        btn.addEventListener('click', () => syncFormatTabs(btn.dataset.importFormat));
      });

      const renderColsList = () => {
        colsHost.replaceChildren();
        importCols.forEach((col, idx) => {
          const row = document.createElement('div');
          row.className = 'index-col-item' + (idx === selectedColIdx ? ' selected' : '');
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = col.checked;
          cb.addEventListener('click', event => event.stopPropagation());
          cb.addEventListener('change', () => { col.checked = cb.checked; });
          const span = document.createElement('span');
          span.textContent = col.name;
          row.append(cb, span);
          row.addEventListener('click', () => { selectedColIdx = idx; renderColsList(); });
          colsHost.append(row);
        });
      };

      const loadTableColsForImport = tableName => {
        const db = state.schema?.databases?.find(d => d.databaseName === dbSel.value);
        const tbl = db?.tables?.find(t => t.tableName === tableName);
        importCols = (tbl?.columns || []).map(c => ({ name: c.columnName, checked: true }));
        selectedColIdx = 0;
        renderColsList();
      };

      const populateImportTargets = () => {
        const dbs = state.schema?.databases || [];
        dbSel.replaceChildren();
        dbs.forEach(d => {
          const opt = document.createElement('option');
          opt.value = d.databaseName;
          opt.textContent = d.databaseName;
          dbSel.append(opt);
        });
        const activeDb = state.database?.databaseName || dbs[0]?.databaseName || '';
        if (activeDb) dbSel.value = activeDb;
        const refreshTables = () => {
          const db = dbs.find(d => d.databaseName === dbSel.value);
          tableSel.replaceChildren();
          (db?.tables || []).forEach(t => {
            const opt = document.createElement('option');
            opt.value = t.tableName;
            opt.textContent = t.tableName;
            tableSel.append(opt);
          });
          if (state.table?.tableName && Array.from(tableSel.options).some(o => o.value === state.table.tableName)) {
            tableSel.value = state.table.tableName;
          }
          loadTableColsForImport(tableSel.value);
        };
        dbSel.onchange = refreshTables;
        tableSel.onchange = () => loadTableColsForImport(tableSel.value);
        refreshTables();
      };

      document.getElementById('import-col-up')?.addEventListener('click', () => {
        if (selectedColIdx <= 0 || selectedColIdx >= importCols.length) return;
        [importCols[selectedColIdx - 1], importCols[selectedColIdx]] = [importCols[selectedColIdx], importCols[selectedColIdx - 1]];
        selectedColIdx--;
        renderColsList();
      });
      document.getElementById('import-col-down')?.addEventListener('click', () => {
        if (selectedColIdx < 0 || selectedColIdx >= importCols.length - 1) return;
        [importCols[selectedColIdx + 1], importCols[selectedColIdx]] = [importCols[selectedColIdx], importCols[selectedColIdx + 1]];
        selectedColIdx++;
        renderColsList();
      });
      document.getElementById('import-col-all')?.addEventListener('click', () => {
        const allChecked = importCols.every(c => c.checked);
        importCols.forEach(c => { c.checked = !allChecked; });
        renderColsList();
      });

      const buildImportOptionsPayload = () => ({
        connection: state.connection,
        databaseName: dbSel.value,
        tableName: tableSel.value,
        format: activeFormat,
        encoding: document.getElementById('import-encoding').value,
        ignoreFirstLines: Number(document.getElementById('import-csv-ignore').value || 0),
        fieldSeparator: document.getElementById('import-csv-delim').value,
        enclosedBy: document.getElementById('import-csv-quote').value,
        escapedBy: document.getElementById('import-csv-escape').value,
        nullText: document.getElementById('import-csv-null').value,
        lineTerminator: document.getElementById('import-csv-eol').value,
        useHeaderMapping: document.getElementById('import-csv-header').checked,
        localFormattedNumbers: document.getElementById('import-csv-localnum').checked,
        duplicateHandling: document.getElementById('import-dup-mode').value,
        columns: importCols.filter(c => c.checked).map(c => c.name),
        truncateBeforeImport: document.getElementById('import-truncate').checked,
        lowPriority: document.getElementById('import-lowprio').checked,
        continueOnError: document.getElementById('import-sql-coe').checked,
        wrapInTransaction: document.getElementById('import-sql-tx').checked
      });

      const setImportFile = (file, forcedFormat = null) => {
        selectedFile = file;
        fileInfoEl.textContent = file ? `${file.name} (${(file.size / 1024).toFixed(1)} KB)` : 'No file selected';
        if (file) {
          if (forcedFormat) {
            syncFormatTabs(forcedFormat);
          } else if (/\.(json|ndjson)$/i.test(file.name)) {
            syncFormatTabs('Json');
          } else if (/\.(sql|ddl)$/i.test(file.name)) {
            syncFormatTabs('Sql');
          } else {
            syncFormatTabs('Csv');
          }
          const baseFileName = file.name.replace(/\.(csv|tsv|txt|json|ndjson|sql|ddl)$/i, '').toLowerCase();
          const matchingOpt = Array.from(tableSel.options).find(o => o.value.toLowerCase() === baseFileName);
          if (matchingOpt && tableSel.value !== matchingOpt.value) {
            tableSel.value = matchingOpt.value;
            loadTableColsForImport(tableSel.value);
          }
        }
        runBtn.disabled = !state.config?.allowWriteOperations || !selectedFile;
      };

      window.openImportDialog = (file = null, format = null, targetTableName = null) => {
        if (typeof file === 'string') {
          targetTableName = file;
          file = null;
        }
        if (!state.connection || !state.schema) {
          setStatus('Connect to a server first.', 'error');
          return;
        }
        populateImportTargets();
        if (targetTableName && Array.from(tableSel.options).some(o => o.value === targetTableName)) {
          tableSel.value = targetTableName;
          loadTableColsForImport(targetTableName);
        }
        previewHost.replaceChildren();
        statusEl.hidden = true;
        progressBar.hidden = true;
        progressText.textContent = '';
        setImportFile(file, format || (file ? null : 'Csv'));
        dialog.showModal();
      };

      document.getElementById('import-dialog-close').addEventListener('click', () => dialog.close());
      loadEditorBtn.addEventListener('click', async () => {
        if (!selectedFile) return;
        await loadSqlFileIntoEditor(selectedFile, null);
        dialog.close();
      });

      chooseBtn.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.csv,.tsv,.txt,.json,.ndjson,.sql,.ddl';
        input.addEventListener('change', () => {
          if (input.files?.[0]) setImportFile(input.files[0]);
        });
        input.click();
      });

      document.getElementById('import-preview-btn').addEventListener('click', async () => {
        if (!selectedFile) return;
        previewHost.textContent = 'Generating preview…';
        statusEl.hidden = true;
        try {
          const fd = new FormData();
          fd.append('file', selectedFile, selectedFile.name);
          fd.append('options', JSON.stringify(buildImportOptionsPayload()));
          const resp = await fetch('/api/import/preview', { method: 'POST', body: fd });
          const res = await resp.json();
          if (!res.success) throw new Error(res.error || 'Preview failed.');
          previewHost.replaceChildren();
          if ((res.previewRows || []).length) {
            previewHost.append(renderMetadataTable(res.previewColumns, res.previewRows));
          } else {
            previewHost.textContent = 'No rows parsed with current settings.';
          }
        } catch (err) {
          previewHost.replaceChildren();
          statusEl.hidden = false;
          statusEl.className = 'status error';
          statusEl.textContent = err.message;
        }
      });

      stopBtn.addEventListener('click', async () => {
        if (!activeQueryId) return;
        stopBtn.disabled = true;
        try { await api('/api/sql/cancel', { queryId: activeQueryId }); } catch { }
      });

      runBtn.addEventListener('click', async () => {
        if (!selectedFile) return;
        const opts = buildImportOptionsPayload();
        const queryId = crypto.randomUUID();
        activeQueryId = queryId;
        runBtn.disabled = true;
        stopBtn.hidden = false;
        stopBtn.disabled = false;
        statusEl.hidden = true;
        progressBar.hidden = false;
        progressBar.value = 0;
        progressText.textContent = `Importing ${selectedFile.name}…`;

        try {
          const fd = new FormData();
          fd.append('file', selectedFile, selectedFile.name);
          fd.append('options', JSON.stringify(opts));
          fd.append('queryId', queryId);
          fd.append('streamProgress', 'true');

          const resp = await fetch('/api/import', { method: 'POST', body: fd });
          if (!resp.ok || !resp.body) throw new Error(await resp.text() || `Request failed (${resp.status}).`);

          const reader = resp.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let finalResult = null;
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let nl;
            while ((nl = buffer.indexOf('\n')) >= 0) {
              const line = buffer.slice(0, nl).trim();
              buffer = buffer.slice(nl + 1);
              if (!line) continue;
              const evt = JSON.parse(line);
              if (evt.type === 'progress' && evt.progress) {
                const p = evt.progress;
                if (p.totalBytes > 0) progressBar.value = Math.min(100, Math.round((p.bytesRead / p.totalBytes) * 100));
                progressText.textContent = `${p.executedStatements.toLocaleString()} row(s)/stmt(s) imported (${p.elapsedMs} ms)…`;
              } else if (evt.type === 'done') {
                finalResult = evt.result;
              }
            }
          }

          if (!finalResult) throw new Error('No completion response received.');
          progressBar.value = 100;

          recordExecutedQuery({
            connectionId: state.connection,
            databaseName: opts.databaseName,
            source: `Import (${opts.format})`,
            sql: finalResult.sampleSql || `-- Imported ${selectedFile.name} into ${opts.tableName || opts.databaseName}`,
            response: { success: finalResult.success, affectedRows: finalResult.rowsImported, error: finalResult.error },
            error: finalResult.error || '',
            durationMs: finalResult.durationMs || 0
          });

          if (!finalResult.success) throw new Error(finalResult.error || 'Import failed.');

          progressText.textContent = `Imported ${finalResult.rowsImported.toLocaleString()} row(s)` +
            (finalResult.rowsSkipped ? `, skipped ${finalResult.rowsSkipped.toLocaleString()}` : '') +
            ` in ${finalResult.durationMs} ms.`;
          statusEl.hidden = false;
          statusEl.className = 'status success';
          statusEl.textContent = `Import completed for ${selectedFile.name}.`;

          if (finalResult.hasSchemaChanges) await refreshSchema();
          if (typeof loadTableData === 'function' && !document.getElementById('table-data-workspace').hidden) {
            tableDataState.entries = [];
            tableDataState.loaded = false;
            await loadTableData();
          }
          if (!document.getElementById('import-keep-open').checked) {
            setTimeout(() => { if (dialog.open) dialog.close(); }, 900);
          }
        } catch (err) {
          statusEl.hidden = false;
          statusEl.className = 'status error';
          statusEl.textContent = err.message;
        } finally {
          activeQueryId = null;
          runBtn.disabled = !state.config?.allowWriteOperations || !selectedFile;
          stopBtn.hidden = true;
        }
      });
    })();
