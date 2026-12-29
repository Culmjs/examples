# Harbor Symphony Hall

The box office of a concert hall. Four pages, 15 agent tools.

It shows: a seat selector island with acts, number and choice fields with limits, a reservation the visitor confirms.

    npm install
    npm run build
    node server.mjs  # http://localhost:4173

The pages call this server by its full address, so keep the port. To see the tools, start Chrome with `--enable-features=WebMCPTesting,WebMCP` and read `document.modelContext`.

The brand, its people and its prices are invented.
