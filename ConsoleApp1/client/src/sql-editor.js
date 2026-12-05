import { EditorView, minimalSetup } from "codemirror";
import { autocompletion, completionKeymap } from "@codemirror/autocomplete";
import { indentWithTab } from "@codemirror/commands";
import { sql, schemaCompletionSource, keywordCompletionSource, MySQL, PostgreSQL, MSSQL } from "@codemirror/lang-sql";
import { Compartment } from "@codemirror/state";
import { keymap } from "@codemirror/view";

const views = new WeakMap();
const sqlLanguage = new Compartment();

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

function dialectFor(provider) {
  if (provider === "SqlServer") return MSSQL;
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
      autocompletion({ override: [
        (context) => {
          const current = getContext();
          return current ? keywordCompletionSource(dialectFor(current.provider))(context) : null;
        },
        (context) => {
          const current = getContext();
          return current?.database
            ? schemaCompletionSource({ dialect: dialectFor(current.provider), schema: schemaFor(current.database) })(context)
            : null;
        },
        routineCompletionSource(() => getContext()?.database)
      ] }),
      EditorView.domEventHandlers({ keydown: (event, view) => {
        if (event.key === "Tab" && !event.shiftKey) {
          event.preventDefault();
          view.dispatch(view.state.replaceSelection("\t"));
          return true;
        }
        return false;
      } }),
      keymap.of([...completionKeymap, indentWithTab])
    ]
  });
  views.set(host, sqlEditor);
  update(host, getContext);
  return sqlEditor;
}

export function update(host, getContext) {
  const view = views.get(host);
  if (!view) return;
  const context = getContext();
  const database = context?.database;
  if (!database) return;
  view.dispatch({
    effects: sqlLanguage.reconfigure(sql({ dialect: dialectFor(context.provider), schema: schemaFor(database) }))
  });
}

export function getValue(host) {
  return views.get(host)?.state.doc.toString() || "";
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

export function destroy(host) {
  views.get(host)?.destroy();
  views.delete(host);
}
