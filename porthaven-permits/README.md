# Porthaven Permits

The permits service of an invented town: a chooser, four guides, a five-page application, status and help. 17 pages.

It shows: long forms that work without JavaScript, accessible errors, pages compiled on a server with the visitor's answers.

    npm install
    npm run build
    node server.mjs  # http://127.0.0.1:4761

Use the server, not `npm run dev`, to try the forms: it keeps the answers in memory and compiles each page with them. Try the status page with `PH-2047-KESTREL` and `HARBOR`. `a11y.mjs` adds accessibility attributes and a print style.

The brand, its people and its prices are invented.
