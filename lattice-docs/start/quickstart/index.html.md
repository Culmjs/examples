# Quickstart

Getting started

Build a shared checklist that keeps working offline and catches up when the connection returns.

You will build a checklist that two people can edit at once. It takes about ten minutes. You need Node 20 and an empty folder with the package [installed](</examples/lattice-docs/start/installation>).

## Describe the document

A shape names every field and the way concurrent edits to that field combine.

src/checklist.ts

```
import { shape, list, map, register, text } from '@lattice/core'

export const checklist = shape({
  title: text(),
  items: list(map({
    label: text(),
    done: register(false),
  })),
})
```

The title and labels are text, so two people typing in one line keep both edits. done is a register: the last write wins, which is what people expect of a checkbox.

## Start a relay

The relay stores changes and passes them on. It never resolves a conflict, because replicas do that themselves.

relay.ts

```
import { createServer } from '@lattice/core/server'
import { sqlite } from '@lattice/core/storage'

const server = createServer({
  storage: sqlite('./lattice.db'),
  authorize: () => ({ read: true, write: true }),
})

server.listen(8787)
```

This relay lets anyone write

authorize returns full access so the example is short. Read [Access control](</examples/lattice-docs/guides/access-control>) before you put a relay on a public address.

## Connect the page

src/main.ts

```
import { createDoc } from '@lattice/core'
import { connect } from '@lattice/core/sync'
import { indexedDb } from '@lattice/core/storage'
import { checklist } from './checklist'

const doc = createDoc(checklist, { id: 'groceries' })
const session = connect(doc, {
  url: 'ws://localhost:8787',
  storage: indexedDb('checklists'),
})

doc.subscribe(render)
await session.ready
```

session.ready resolves when the local copy has loaded. It does not wait for the network, so the page is useful on a train.

## Make a change

Every edit goes through change. The function gets a draft that you mutate as a plain object.

TypeScript

```
doc.change(d => {
  d.items.push({ label: 'Oat milk', done: false })
})
```

## See it converge

1. Open the page in two windows.
1. Stop the relay.
1. Add a different item in each window.
1. Start the relay again.

Both windows show both items, in the same order, within one round trip. Read [Core concepts](</examples/lattice-docs/start/concepts>) to learn why the order is the same.

[Previous Installation](</examples/lattice-docs/start/installation>) [Next Core concepts](</examples/lattice-docs/start/concepts>)

On this page

[Describe the document](<#w-squickstarth1>) [Start a relay](<#w-squickstarth2>) [Connect the page](<#w-squickstarth3>) [Make a change](<#w-squickstarth4>) [See it converge](<#w-squickstarth5>)
