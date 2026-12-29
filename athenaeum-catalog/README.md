# Athenaeum Public Library

A town library with a rare book room. Four pages.

It shows: nested dialogs that hide the tools behind them, lists as tools, a folio viewer with its own acts, a hold request form.

    npm install
    npm run build
    node server.mjs  # http://localhost:4173

The pages call this server by its full address, so keep the port. To see the tools, start Chrome with `--enable-features=WebMCPTesting,WebMCP` and read `document.modelContext`.

The brand, its people and its prices are invented.
