# Vespera Apothecary

A clinical skincare maker in Paris. Four pages, 27 agent tools.

It shows: tools that read live data, filters and carousels as tools, dialogs that narrow what an agent sees, an island with its own acts.

    npm install
    npm run build
    node server.mjs  # http://localhost:4588

The pages call this server by its full address, so keep the port. To see the tools, start Chrome with `--enable-features=WebMCPTesting,WebMCP` and read `document.modelContext`.

The brand, its people and its prices are invented.
