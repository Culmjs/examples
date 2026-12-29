# Presence and cursors

Guide

Show who is here and where they are working, without writing any of it to the document.

Presence is short-lived state that belongs to a connection: a name, a colour, a cursor. It is not part of the document and it is never stored.

## Publish your state

presence.ts

```
session.presence.set({
  name: 'Ines',
  colour: '#1d4ed8',
  cursor: null,
})

editor.onSelectionChange(range => {
  session.presence.set({ cursor: doc.anchor('body', range.start) })
})
```

set merges into the state you published before. Lattice sends at most one update every 50 ms, and always sends the last one.

## Anchor a cursor to the text

An index such as 214 is wrong as soon as somebody types above it. doc.anchor returns a position that is tied to a character, so it moves with the text.

TypeScript

```
const at = doc.anchor('body', 214)
// later, after other people have typed
doc.resolve(at) // 231
```

## Draw the others

avatars.ts

```
session.presence.subscribe(others => {
  avatars.replaceChildren(
    ...others.map(p => avatar(p.state.name, p.state.colour)),
  )
})
```

A peer leaves the list when its connection closes, or 15 seconds after its last heartbeat.

Do not animate every update

Interpolate a remote cursor over 80 ms and it looks live. Redraw a whole avatar row on every cursor move and a large room will use a full core.

[Previous Offline first](</examples/lattice-docs/guides/offline-first>) [Next Working with conflicts](</examples/lattice-docs/guides/conflicts>)

On this page

[Publish your state](<#w-gpresenceh1>) [Anchor a cursor to the text](<#w-gpresenceh2>) [Draw the others](<#w-gpresenceh3>)
