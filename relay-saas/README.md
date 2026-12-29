# Relay

The marketing site of a webhook service, with a sign-in page. Six pages.

It shows: menus and dialogs, reusable pieces, and `host.mjs`, which compiles the site from Node and handles its forms.

    npm install
    npm run dev      # preview with live reload
    npm run host     # http://127.0.0.1:6110, with a stand-in for the sign-in service

`npm run dev` and `npm run build` treat the folder as a static site. `host.mjs` compiles the same folder through `@culmjs/core` and tells each form where to post.

The brand, its people and its prices are invented.
