# Khaneh

A courtyard hotel in Yazd. Persian at `/` (right to left) and English at `/en` (left to right), six pages each.

It shows: one design in two languages and two directions, joined by a short build script.

    npm install
    npm run build    # both languages, joined in dist/
    npx serve dist   # or any static server

Edit the Persian site here (`site.json`, `pages/`, `pieces/`, `data/`). `build.mjs` writes the English twin to `en/` from `i18n/en.json` and stops when a string has no English. `npm run dev` shows the Persian half. The photographs are of real houses in Yazd and Kashan; see `assets/CREDITS.md`. The enquiry form sends nothing.

The brand, its people and its prices are invented.
