# Fernhill

A veterinary practice: public pages, a sign-in and a client area with animals, visits, records and messages. Eight pages.

It shows: live data behind a session cookie, three islands, tools for the signed-in client area.

    npm install
    npm run build
    node server.mjs  # http://localhost:4780

Sign in with `rowan@example.test` / `biscuit`, or `imogen@example.test` / `marmalade` (an empty diary). Sessions are an HttpOnly cookie and last twenty quiet minutes. Data lives in memory, so a restart resets it.

The pages call this server by its full address, so keep the port. To see the tools, start Chrome with `--enable-features=WebMCPTesting,WebMCP` and read `document.modelContext`.

The brand, its people and its prices are invented.
