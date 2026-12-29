# Home

# Two people edit. Both edits survive.

Lattice is an open-source sync library for apps that work offline and are edited by more than one person. It keeps a full copy on every device and merges them without asking you to resolve anything.

[Start with the quickstart](</examples/lattice-docs/start/quickstart>) [Read the API](</examples/lattice-docs/api/document>)

## Merge is one line

Change two copies in any order, on any device, for as long as you like. Merge them once or a hundred times. The result is the same.

[See how the order is chosen](</examples/lattice-docs/guides/conflicts#w-gconflictsh2>)

merge.ts

```
const a = createDoc(notes)
const b = createDoc(notes)

a.change(d => d.tags.add('draft'))
b.change(d => d.tags.add('urgent'))

a.merge(b)
b.merge(a)

a.read().tags // ['draft', 'urgent']
b.read().tags // ['draft', 'urgent']
```

## Built for the bad connection

### Edits never wait

A change is written to memory and to the device first. The network carries it when it can.

[Offline first](</examples/lattice-docs/guides/offline-first>)

### Every replica agrees

Merge is commutative, associative and idempotent, so late and repeated messages do no harm.

[Core concepts](</examples/lattice-docs/start/concepts>)

### You choose the collision

Text keeps both edits. A register keeps the last. A counter adds. You pick one for each field.

[Modelling data](</examples/lattice-docs/guides/modelling-data>)

### Losing values stay readable

When a register has to choose, the other value is kept and one call returns it.

[Working with conflicts](</examples/lattice-docs/guides/conflicts>)

### People can see each other

Names, colours and cursors travel beside the document and are never stored in it.

[Presence and cursors](</examples/lattice-docs/guides/presence>)

### The relay decides who writes

Authorize a whole document or single fields, in one function on your own server.

[Access control](</examples/lattice-docs/guides/access-control>)

14.2 kB

min + gzip, with no dependencies

0

merge conflicts to resolve in code

50 ms

between presence updates

MIT

licensed, client and relay
