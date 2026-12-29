# Starling

A free astronomy course for teenagers: a home page, a catalogue, three lessons and a logbook.

It shows: a website and surfaces together, tools for the visitor's agent, and a plug-in of its own that draws charts.

    npm install
    npm run build
    npm start        # http://127.0.0.1:4810

`plugin/` is the site's own plug-in with the block `starling.plot`: charts written in a few words (`star Sirius 83 344 11`). After an edit run `npm run plugin`. `src/tutor.mjs` is a script that stands in for a model, `src/desk.mjs` runs the surface on the server, and `islands/practice.js` draws its patches. On a static host the lessons work and the panels show their first frame only.

Stars, positions and distances are real.

The brand, its people and its prices are invented.
