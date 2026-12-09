import { EditorView, minimalSetup } from "codemirror";
import { autocompletion, completionKeymap } from "@codemirror/autocomplete";
import { indentWithTab } from "@codemirror/commands";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { sql, schemaCompletionSource, keywordCompletionSource, MySQL, PostgreSQL, MSSQL, SQLDialect } from "@codemirror/lang-sql";
import { Compartment } from "@codemirror/state";
import { keymap } from "@codemirror/view";
import { tags } from "@lezer/highlight";

const views = new WeakMap();
const activeViews = new Set();
const sqlLanguage = new Compartment();
const themeCompartment = new Compartment();
const databaseColumnCache = new WeakMap();

const darkEditorTheme = EditorView.theme({
  "&": { backgroundColor: "#0f172a", color: "#e2e8f0" },
  ".cm-content": { caretColor: "#60a5fa" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#60a5fa" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": {
    backgroundColor: "rgba(59, 130, 246, 0.35)"
  },
  ".cm-gutters": { backgroundColor: "#162032", color: "#94a3b8", borderRight: "1px solid #334155" },
  ".cm-activeLine": { backgroundColor: "rgba(148, 163, 184, 0.08)" },
  ".cm-tooltip": { backgroundColor: "#1e293b", color: "#e2e8f0", border: "1px solid #334155" },
  ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: "#2563eb", color: "#ffffff" },
  ".cm-completionDetail": { color: "#94a3b8" }
}, { dark: true });

const darkHighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: "#60a5fa", fontWeight: "600" },
  { tag: tags.string, color: "#34d399" },
  { tag: tags.number, color: "#fbbf24" },
  { tag: tags.comment, color: "#64748b", fontStyle: "italic" },
  { tag: [tags.operator, tags.punctuation], color: "#94a3b8" },
  { tag: [tags.typeName, tags.standard(tags.name)], color: "#c084fc" },
  { tag: [tags.propertyName, tags.variableName, tags.name], color: "#e2e8f0" }
]);

function isDarkModeActive() {
  return typeof document !== "undefined" && document.documentElement?.dataset?.theme === "dark";
}

function buildThemeExtension(isDark) {
  return isDark ? [darkEditorTheme, syntaxHighlighting(darkHighlightStyle)] : [];
}

const SQL_CLAUSE_STOP_WORDS = new Set([
  "WHERE", "ON", "GROUP", "ORDER", "HAVING", "LIMIT", "OFFSET", "FETCH",
  "INNER", "LEFT", "RIGHT", "FULL", "CROSS", "OUTER", "JOIN", "UNION",
  "SET", "VALUES", "SELECT", "FROM", "INTO", "AS"
]);

function stripIdentifierQuotes(name) {
  return String(name || "").replace(/^[`"[]|[`"\]]$/g, "");
}

function getDatabaseColumnCache(database) {
  if (!database) return null;
  let cached = databaseColumnCache.get(database);
  if (cached) return cached;

  const byName = new Map();
  const byShortName = new Map();
  const addObject = (name, columns) => {
    const cleanName = stripIdentifierQuotes(name);
    const cols = (columns || []).map((col) => ({
      label: col.columnName,
      detail: `${cleanName}${col.columnType || col.dataType ? ` · ${col.columnType || col.dataType}` : ""}`,
      type: "property",
      boost: 99
    }));
    const entry = { tableName: cleanName, columns: cols };
    byName.set(cleanName.toLowerCase(), entry);
    const dot = cleanName.lastIndexOf(".");
    const shortName = dot >= 0 ? cleanName.slice(dot + 1) : cleanName;
    if (!byShortName.has(shortName.toLowerCase())) {
      byShortName.set(shortName.toLowerCase(), entry);
    }
  };

  for (const table of database.tables || []) addObject(table.tableName, table.columns);
  for (const view of database.views || []) addObject(view.viewName, view.columns);

  cached = { byName, byShortName };
  databaseColumnCache.set(database, cached);
  return cached;
}

function getStatementSlice(docText, pos) {
  let start = 0;
  let end = docText.length;
  let quote = "";
  let inBracket = false;
  let lineComment = false;
  let blockComment = false;

  for (let i = 0; i < docText.length; i++) {
    const ch = docText[i];
    const next = docText[i + 1] || "";
    if (lineComment) {
      if (ch === "\r" || ch === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (ch === "*" && next === "/") { i++; blockComment = false; }
      continue;
    }
    if (inBracket) {
      if (ch === "]") {
        if (next === "]") i++;
        else inBracket = false;
      }
      continue;
    }
    if (quote) {
      if (ch === "\\" && next) i++;
      else if (ch === quote) {
        if (next === quote) i++;
        else quote = "";
      }
      continue;
    }
    if ((ch === "-" && next === "-") || ch === "#") { lineComment = true; continue; }
    if (ch === "/" && next === "*") { blockComment = true; i++; continue; }
    if (ch === "[") { inBracket = true; continue; }
    if (ch === "'" || ch === '"' || ch === "`") { quote = ch; continue; }
    if (ch === ";") {
      if (i < pos) start = i + 1;
      else { end = i; break; }
    }
  }
  return { text: docText.slice(start, end), offset: start };
}

function maskStringsAndComments(sqlText) {
  return sqlText
    .replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length))
    .replace(/(?:--|#)[^\r\n]*/g, (m) => " ".repeat(m.length))
    .replace(/'(?:''|\\.|[^'\\])*'/g, (m) => " ".repeat(m.length));
}

function extractFromTables(statementSql) {
  const masked = maskStringsAndComments(statementSql);
  const refs = [];
  const regex = /\b(?:FROM|JOIN)\s+((?:[`"\[]?[\w$]+[`"\]]?\.)?[`"\[]?[\w$]+[`"\]]?)(?:\s+(?:AS\s+)?([`"\[]?[\w$]+[`"\]]?))?/gi;
  let match;
  while ((match = regex.exec(masked)) !== null) {



    const rawTable = match[1].split(".").map(stripIdentifierQuotes).join(".");
    const rawAlias = match[2] ? stripIdentifierQuotes(match[2]) : "";
    const alias = rawAlias && !SQL_CLAUSE_STOP_WORDS.has(rawAlias.toUpperCase()) ? rawAlias : "";
    refs.push({ tableName: rawTable, alias });
  }
  return refs;
}

function isColumnClauseContext(maskedBeforeCursor) {
  const withoutTrailingIdent = maskedBeforeCursor.replace(/(?:[`"\[]?[\w$]+[`"\]]?\.)?[\w$]*$/, "");
  const clauseMatches = [...withoutTrailingIdent.matchAll(/\b(SELECT|FROM|JOIN|WHERE|AND|OR|ON|HAVING|SET|GROUP\s+BY|ORDER\s+BY|INTO|UPDATE)\b/gi)];
  if (!clauseMatches.length) return false;
  const lastClause = clauseMatches[clauseMatches.length - 1][1].replace(/\s+/g, " ").toUpperCase();
  if (lastClause === "FROM" || lastClause === "JOIN" || lastClause === "INTO" || lastClause === "UPDATE") {
    return false;
  }
  return ["WHERE", "AND", "OR", "ON", "HAVING", "SET", "GROUP BY", "ORDER BY"].includes(lastClause);
}

function resolveTableEntry(cache, name) {
  if (!cache || !name) return null;
  const key = name.toLowerCase();
  if (cache.byName.has(key)) return cache.byName.get(key);
  const dot = key.lastIndexOf(".");
  const shortKey = dot >= 0 ? key.slice(dot + 1) : key;
  return cache.byShortName.get(shortKey) || null;
}

function statementColumnCompletionSource(getContext) {
  return (context) => {
    const current = getContext();
    const cache = getDatabaseColumnCache(current?.database);
    if (!cache) return null;

    const docText = context.state.doc.toString();
    const { text: stmtText, offset } = getStatementSlice(docText, context.pos);
    const localPos = Math.max(0, context.pos - offset);
    const beforeCursor = stmtText.slice(0, localPos);
    const fromTables = extractFromTables(stmtText);
    if (!fromTables.length) return null;

    const maskedBefore = maskStringsAndComments(beforeCursor);
    const dotMatch = beforeCursor.match(/([`"\[]?[\w$]+[`"\]]?)\.([\w$]*)$/);
    if (dotMatch) {
      const qualifier = stripIdentifierQuotes(dotMatch[1]);
      const partial = dotMatch[2] || "";
      const ref = fromTables.find((r) =>
        (r.alias && r.alias.toLowerCase() === qualifier.toLowerCase()) ||
        r.tableName.toLowerCase() === qualifier.toLowerCase() ||
        r.tableName.split(".").pop().toLowerCase() === qualifier.toLowerCase()
      );
      const entry = resolveTableEntry(cache, ref ? ref.tableName : qualifier);
      if (!entry?.columns.length) return null;
      return {
        from: context.pos - partial.length,
        options: entry.columns,
        validFor: /^[\w$]*$/
      };
    }

    if (!isColumnClauseContext(maskedBefore)) return null;

    const wordMatch = beforeCursor.match(/[\w$]*$/);
    const word = wordMatch ? wordMatch[0] : "";
    if (!word && !context.explicit) return null;

    const seen = new Set();
    const options = [];
    for (const ref of fromTables) {
      const entry = resolveTableEntry(cache, ref.tableName);
      if (!entry) continue;
      for (const col of entry.columns) {
        const dedupKey = `${entry.tableName}.${col.label}`.toLowerCase();
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        options.push(col);
      }
    }

    if (!options.length) return null;
    return {
      from: context.pos - word.length,
      options,
      validFor: /^[\w$]*$/
    };
  };
}

function routineCompletionSource(getDatabase) {
  return (context) => {
    const word = context.matchBefore(/[\w$]+/);
    if (!word && !context.explicit) return null;
    const database = getDatabase();
    if (!database) return null;
    const routines = [...(database.functions || []), ...(database.procedures || [])];
    const options = routines.map((routine) => ({
      label: `${routine.schemaName}.${routine.name}`,
      detail: (routine.routineType || "routine").toLowerCase(),
      type: "function",
      apply: `${routine.schemaName}.${routine.name}()`
    }));
    return { from: word ? word.from : context.pos, options, validFor: /^[\w$.]*$/ };
  };
}

const HeidiMSSQL = SQLDialect.define({
  ...MSSQL.spec,
  identifierQuotes: '["',
  caseInsensitiveIdentifiers: true
});

function dialectFor(provider) {
  if (provider === "SqlServer") return HeidiMSSQL;
  if (provider === "PostgreSql") return PostgreSQL;
  return MySQL;
}

function schemaFor(database) {
  const schema = {};
  const add = (name, columns) => {
    const separator = name.lastIndexOf(".");
    const owner = separator >= 0 ? name.slice(0, separator) : database.databaseName;
    const objectName = separator >= 0 ? name.slice(separator + 1) : name;
    schema[owner] ??= {};
    schema[owner][objectName] = (columns || []).map((column) => column.columnName);
  };
  for (const table of database.tables || []) add(table.tableName, table.columns);
  for (const view of database.views || []) add(view.viewName, view.columns);
  return schema;
}

export function create(host, initialValue, getContext) {
  const sqlEditor = new EditorView({
    parent: host,
    doc: initialValue || "",
    extensions: [
      minimalSetup,
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ "aria-label": "SQL statement" }),
      sqlLanguage.of(sql({ dialect: MySQL })),
      themeCompartment.of(buildThemeExtension(isDarkModeActive())),
      autocompletion({
        override: [
          (context) => {
            const current = getContext();
            return current ? keywordCompletionSource(dialectFor(current.provider))(context) : null;
          },
          statementColumnCompletionSource(getContext),
          (context) => {
            const current = getContext();
            return current?.database
              ? schemaCompletionSource({
                dialect: dialectFor(current.provider),
                schema: schemaFor(current.database),
                defaultSchema: defaultSchemaFor(current.provider, current.database)
              })(context)
              : null;
          },
          routineCompletionSource(() => getContext()?.database)
        ]
      }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          host.dispatchEvent(new CustomEvent("sql-doc-changed", { bubbles: true }));
        }
      }),
      EditorView.domEventHandlers({
        keydown: (event, view) => {
          if ((event.key === "Enter" && (event.ctrlKey || event.metaKey)) || event.key === "F9") {
            event.preventDefault();
            host.dispatchEvent(new CustomEvent("sql-execute-shortcut", { bubbles: true }));
            return true;
          }
          if (event.key === "Tab" && !event.shiftKey) {
            event.preventDefault();
            view.dispatch(view.state.replaceSelection("\t"));
            return true;
          }
          return false;
        }
      }),
      keymap.of([...completionKeymap, indentWithTab])
    ]
  });
  views.set(host, sqlEditor);
  activeViews.add(sqlEditor);
  update(host, getContext);
  return sqlEditor;
}

function defaultSchemaFor(provider, database) {
  if (provider === "PostgreSql") return "public";
  if (provider === "SqlServer") return "dbo";
  return database?.databaseName;
}

export function update(host, getContext) {
  const view = views.get(host);
  if (!view) return;
  const context = getContext();
  const database = context?.database;
  if (!database) return;
  view.dispatch({
    effects: sqlLanguage.reconfigure(sql({
      dialect: dialectFor(context.provider),
      schema: schemaFor(database),
      defaultSchema: defaultSchemaFor(context.provider, database)
    }))
  });
}

export function getValue(host) {
  return views.get(host)?.state.doc.toString() || "";
}

export function getSelectedText(host) {
  const view = views.get(host);
  if (!view) return "";
  return view.state.selection.ranges
    .filter((range) => !range.empty)
    .map((range) => view.state.sliceDoc(range.from, range.to))
    .join("\n")
    .trim();
}

export function setValue(host, value) {
  const view = views.get(host);
  if (!view) return;
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value || "" } });
}

export function refresh(host) {
  const view = views.get(host);
  if (view) requestAnimationFrame(() => view.requestMeasure());
}

export function setTheme(isDark) {
  const ext = buildThemeExtension(Boolean(isDark));
  for (const view of activeViews) {
    view.dispatch({ effects: themeCompartment.reconfigure(ext) });
  }
}

export function destroy(host) {
  const view = views.get(host);
  if (view) activeViews.delete(view);
  view?.destroy();
  views.delete(host);
}
