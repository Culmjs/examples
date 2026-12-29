# Saltmarsh

Table reservations for a small group of restaurants. Six pages.

It shows: a booking form that an agent fills and a person sends, availability by day, reusable pieces.

    npm install
    npm run build
    node server.mjs  # http://localhost:6170

The pages call this server by its full address, so keep the port. To see the tools, start Chrome with `--enable-features=WebMCPTesting,WebMCP` and read `document.modelContext`.

The brand, its people and its prices are invented.
