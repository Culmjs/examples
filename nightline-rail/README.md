# Nightline

A sleeper-train operator. Ten pages.

It shows: a booking journey that a person or their agent can complete, two islands, a cookie that holds the journey.

    npm install
    npm run build
    node server.mjs  # http://localhost:4770

Open it as `localhost`: the pages call that address, and the journey lives in a cookie.

The pages call this server by its full address, so keep the port. To see the tools, start Chrome with `--enable-features=WebMCPTesting,WebMCP` and read `document.modelContext`.

The brand, its people and its prices are invented.
