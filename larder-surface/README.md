# Larder

A meal planner for a household: a week of dinners, recipes, a shopping list and a pantry.

It shows: the same documents (`src/doc.ts`) drawn in the browser and, as an MCP App, in a sandboxed frame.

    npm install
    npm run build    # type check, then dist/
    npm start        # app http://localhost:4800, chat host http://localhost:4800/host/

`PORT` and `FRAME_PORT` change the ports. The MCP server keeps its sessions in memory and has no sign-in: it is a local demo. `src/larder.ts` is the planner without Culm, `src/engine.ts` runs the app, `server/mcp.ts` is the MCP server. Photographs and fonts are listed in `assets/CREDITS.md`.

The brand, its people and its prices are invented.
