# Tide & Ember Roasters

A specialty coffee shop. Four pages, 31 agent tools.

It shows: tools from filters, forms, live data, popovers and a cart island, and a tasting the visitor confirms.

    npm install
    npm run dev          # the site
    node mock-api.mjs    # in a second terminal: its API on http://localhost:4399

`npm run dev` serves the site; `node mock-api.mjs` is the shop API that it calls. To see the tools, start Chrome with `--enable-features=WebMCPTesting,WebMCP` and read `document.modelContext`.

The brand, its people and its prices are invented.
