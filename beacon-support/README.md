# Beacon Cloud

A support desk and incident portal. Four pages, 16 agent tools.

It shows: a full agent task: read the status, search the guides, inspect a trace, and send a ticket after the visitor confirms.

    npm install
    npm run build
    node server.mjs  # http://localhost:4310

The pages call this server by its full address, so keep the port. To see the tools, start Chrome with `--enable-features=WebMCPTesting,WebMCP` and read `document.modelContext`.

The brand, its people and its prices are invented.
