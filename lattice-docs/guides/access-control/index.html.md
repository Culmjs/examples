# Access control

Guide

Decide on the relay who may read and write, and what to do when access is taken away.

A replica on somebody's device cannot be trusted to police itself. Access is checked in one place: the relay.

## Authorize a connection

relay.ts

```
const server = createServer({
  storage,
  async authorize({ token, docId }) {
    const user = await verify(token)
    const role = await roleFor(user.id, docId)
    return {
      actor: user.id,
      read: role !== 'none',
      write: role === 'editor',
    }
  },
})
```

The function runs when a session opens and again every time the client sends a new token. Return actor to bind the connection to a person. The relay then rejects changes that claim to come from somebody else.

## Limit a write to some fields

TypeScript

```
return {
  read: true,
  write: ['comments', 'votes'],
}
```

A change that touches another field is rejected whole. The client gets LATTICE_FORBIDDEN and rolls the change back.

## Take access away

You cannot recall a copy

A person who had access holds a full replica. Removing access stops new changes in both directions. It does not delete what they already have.

For content that must become unreadable, encrypt each document with its own key and stop handing out the key. See [encryption](</examples/lattice-docs/api/storage#w-astorageh5>).

## Audit

Every change carries its actor, its time and an optional message. Write them to your own log from the onChange hook of the [server](</examples/lattice-docs/api/server#w-aserverh2>).

[Previous Working with conflicts](</examples/lattice-docs/guides/conflicts>) [Next Document](</examples/lattice-docs/api/document>)

On this page

[Authorize a connection](<#w-gaccessconth1>) [Limit a write to some fields](<#w-gaccessconth2>) [Take access away](<#w-gaccessconth3>) [Audit](<#w-gaccessconth4>)
