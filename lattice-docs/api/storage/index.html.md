# Storage

API reference

The built-in adapters, and the five methods to write your own.

TypeScript

```
import { indexedDb, sqlite, memory } from '@lattice/core/storage'
```

## Adapter interface

storage.d.ts

```
interface Storage {
  load(docId: string): Promise<Uint8Array[]>
  append(docId: string, change: Uint8Array): Promise<void>
  replace(docId: string, snapshot: Uint8Array): Promise<void>
  remove(docId: string): Promise<void>
  list(): Promise<string[]>
}
```

append must be durable when its promise resolves. replace must be atomic: a crash leaves the old data or the new data, never a mix.

## indexedDb

Stores each document in its own object store. Several tabs may share one database. They tell each other about changes over a BroadcastChannel, with no trip to the relay.

## sqlite

Uses one table, changes(doc, seq, bytes), in WAL mode. It needs node:sqlite or bun:sqlite, and never a native add-on.

## memory

Keeps everything in a Map. Use it in tests.

## Encrypt at rest

Wrap any adapter with encrypted(adapter, key). It encrypts each change with AES-256-GCM before it reaches the adapter. Document ids stay readable.

TypeScript

```
const storage = encrypted(indexedDb('notes'), await loadKey())
```

[Previous Sync session](</examples/lattice-docs/api/sync>) [Next Server and errors](</examples/lattice-docs/api/server>)

On this page

[Adapter interface](<#w-astorageh1>) [indexedDb](<#w-astorageh2>) [sqlite](<#w-astorageh3>) [memory](<#w-astorageh4>) [Encrypt at rest](<#w-astorageh5>)
