# Saltmarsh Weekly

A weekly magazine about coasts. 24 pages.

It shows: long articles built from pieces, a data-driven archive, and a script that adds the feed, the sitemap and social cards.

    npm install
    npm run build    # culm build, then publish.mjs
    npx serve dist   # or any static server

`publish.mjs` adds descriptions, social cards, structured data, the feed, the sitemap and the 404 page. Set `SITE_URL` to the real address. The places in the photographs are real and credited in `assets/CREDITS.md`.

To add an article: write `pages/<name>.json`, add its row to `data/articles.json` and its name to `site.json`, put its pictures in `assets/` with an 800 px copy in `assets/small/`, and change the issue line in `pages/home.json`.

The brand, its people and its prices are invented.
