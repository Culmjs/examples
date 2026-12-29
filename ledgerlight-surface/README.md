# Ledgerlight

A bookkeeping copilot for a small shop. The surface runs on the server.

It shows: answers streamed as outline text, refused lines that are repaired in a second turn, a live till.

    npm install
    npm start        # http://127.0.0.1:4790
    npm test         # the books and every answer, in Node

The "model" is a script (`lib/agent.mjs`) that streams outline lines in uneven pieces and makes planned mistakes, which are struck out in the margin and written again. `lib/desk.mjs` holds the limits, the look and the text that a real model would be given. `PORT`, `PACE_MS` (a pause between pieces), `TICK_MS` and `SALES` (the live till) can be set.

The brand, its people and its prices are invented.
