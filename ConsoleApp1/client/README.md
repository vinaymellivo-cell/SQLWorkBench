# SQL editor frontend

The browser editor uses CodeMirror 6. Its built bundle is served from `wwwroot/js/sql-editor.bundle.js`, so running the .NET app does not require Node.js.

When changing the editor source, rebuild the bundle from this directory:

```sh
npm install
npm run build
```

Commit the updated bundle with the source changes so the application can serve it directly.
