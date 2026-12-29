# Document

API reference

Create a replica, change it, read it, and move through its history.

TypeScript

```
import { createDoc } from '@lattice/core'
```

## createDoc

Creates a replica of a shape. The replica is empty until you change it, merge into it or load it.

TypeScript

```
function createDoc<S extends Shape>(shape: S, options?: DocOptions): Doc<S>
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| id | string | random | Names the document for storage and sync |
| actor | string | random | Names this replica. Never reuse one that is live |
| from | Uint8Array | none | Bytes from save() to start from |
| clock | () => number | Date.now | Time stamped on changes, for display only |

## doc.change

Runs a function on a draft and commits what it did as one change.

TypeScript

```
doc.change(d => { d.title.insert(0, 'Draft: ') }, { message: 'Mark as draft' })
```

The function must be synchronous. If it throws, nothing is committed. An empty change is not recorded, and change returns null.

Do not keep the draft

A draft is dead after the function returns. Using it later throws LATTICE_STALE_DRAFT.

## doc.read

Returns the current value as frozen plain data. Unchanged parts keep their identity between reads, so === is a safe way to skip a render.

## doc.subscribe

TypeScript

```
const stop = doc.subscribe(d => d.items.length, n => {
  counter.textContent = String(n)
})
```

Calls the listener when the selected value changes, for local and remote changes alike. Returns a function that stops it.

## doc.merge

Merges another replica, or bytes from save(). Returns the number of changes that were new.

## doc.heads

Returns the ids of the latest changes as a sorted array.

## doc.at

Returns a read-only view of the document at earlier heads.

TypeScript

```
const before = doc.at(lastSeen).read()
const now = doc.read()
```

## doc.save

Returns the whole document as a Uint8Array. The format is versioned, and every later release can read it.

[Previous Access control](</examples/lattice-docs/guides/access-control>) [Next Types](</examples/lattice-docs/api/types>)

On this page

[createDoc](<#w-adocumenth1>) [doc.change](<#w-adocumenth2>) [doc.read](<#w-adocumenth3>) [doc.subscribe](<#w-adocumenth4>) [doc.merge](<#w-adocumenth5>) [doc.heads](<#w-adocumenth6>) [doc.at](<#w-adocumenth7>) [doc.save](<#w-adocumenth8>)
