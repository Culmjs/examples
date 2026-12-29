# Fjordline

Off-grid cabins in Western Norway. Four pages, 23 agent tools.

It shows: live weather and availability, a stay calculator with acts, a booking form.

    npm install
    npm run build
    node server.mjs  # http://localhost:4173

The pages call this server by its full address, so keep the port. To see the tools, start Chrome with `--enable-features=WebMCPTesting,WebMCP` and read `document.modelContext`.

The brand, its people and its prices are invented.
