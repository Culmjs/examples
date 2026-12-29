# Server and errors

API reference

Run a relay, hook into it, and look up every error code, limit and close code.

TypeScript

```
import { createServer } from '@lattice/core/server'
```

## createServer

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| storage | Storage | required | Where the relay keeps changes |
| authorize | function | required | Returns what a connection may do |
| maxDocBytes | number | 52428800 | Refuses a larger document |
| maxChangeBytes | number | 1048576 | Refuses a larger change |
| heartbeatMs | number | 15000 | Drops a silent connection after two |
| onChange | function | none | Called after a change is stored |
| onError | function | console.error | Called with every error below |

## Hooks

hooks.ts

```
createServer({
  storage,
  authorize,
  onChange({ docId, actor, change }) {
    audit.write({ docId, actor, at: change.time, message: change.message })
  },
})
```

Hooks run after the change is durable. They cannot reject it.

## Client errors

| Code | When it is thrown | What to do |
| --- | --- | --- |
| LATTICE_STALE_DRAFT | A draft was used after change returned | Read the value you need inside the function |
| LATTICE_ASYNC_CHANGE | The function given to change returned a promise | Await first, then change |
| LATTICE_SHAPE_MISMATCH | Two replicas with different shapes were merged | Migrate the older one |
| LATTICE_UNKNOWN_FIELD | A field that the shape does not name was set | Add it to the shape |
| LATTICE_BAD_VALUE | A value is not JSON, such as a Date or a function | Store a string or a number |
| LATTICE_INDEX_RANGE | A list or text index is outside the value | Clamp the index, or use doc.anchor |
| LATTICE_BAD_BYTES | Bytes given to from or merge are not a Lattice document | Check that you did not decode them as text |
| LATTICE_FUTURE_FORMAT | The bytes were written by a later major version | Upgrade this replica |
| LATTICE_MISSING_DEPS | A change arrived before the changes it depends on | Nothing. It is held until they arrive |
| LATTICE_UNKNOWN_HEADS | doc.at was given heads this replica has not seen | Merge first |
| LATTICE_COMPACTED | doc.at was given heads older than the snapshot | Keep a longer keepSince |
| LATTICE_ACTOR_REUSED | Two live replicas share an actor id | Remove the actor option |
| LATTICE_STORAGE_FULL | The device refused a write | Ask the person to free space |
| LATTICE_STORAGE_LOCKED | Another process holds the database | Retry, or open it in one process |
| LATTICE_TIMEOUT | flush waited ten seconds | Keep working. The changes are stored |
| LATTICE_CLOSED | A closed session was used | Call connect again |

## Relay errors

| Code | When it is sent | What to do |
| --- | --- | --- |
| LATTICE_UNAUTHENTICATED | authorize threw or returned nothing | Send a fresh token |
| LATTICE_FORBIDDEN | The change touches a field this person may not write | Hide the control that made it |
| LATTICE_WRONG_ACTOR | A change claims another actor | Let the relay set actor |
| LATTICE_DOC_TOO_LARGE | The document is over maxDocBytes | Compact it, or split it |
| LATTICE_CHANGE_TOO_LARGE | One change is over maxChangeBytes | Store files elsewhere and keep a link |
| LATTICE_RATE_LIMITED | More than 100 messages in one second | Raise batchMs |
| LATTICE_BAD_MESSAGE | A frame does not follow the protocol | Check for a proxy that rewrites frames |
| LATTICE_PROTOCOL_VERSION | The client speaks an older protocol | Reload the page to get the new build |
| LATTICE_BAD_SIGNATURE | A signed change does not verify | Treat the replica as compromised |
| LATTICE_UNKNOWN_DOC | The document does not exist and may not be created | Create it on the server first |
| LATTICE_DOC_DELETED | The document was removed | Delete the local copy |
| LATTICE_STORAGE_DOWN | The storage adapter rejected | Nothing. The client retries |
| LATTICE_SHUTTING_DOWN | The relay is restarting | Nothing. The client reconnects |

## Close codes

| Code | Name | Does the client retry? |
| --- | --- | --- |
| 1000 | Normal | No |
| 1001 | Relay going away | Yes, at once |
| 1006 | Connection lost | Yes, with backoff |
| 1009 | Message too large | No |
| 4401 | Not authenticated | Yes, after a new token |
| 4403 | Not allowed | No |
| 4404 | No such document | No |
| 4408 | Heartbeat missed | Yes, with backoff |
| 4409 | Actor in use | Yes, with a new actor |
| 4426 | Upgrade needed | No |
| 4429 | Too many messages | Yes, after 10 seconds |
| 4503 | Storage down | Yes, with backoff |

## Limits

| Limit | Default | Can you change it? |
| --- | --- | --- |
| Document size | 50 MB | Yes, maxDocBytes |
| Change size | 1 MB | Yes, maxChangeBytes |
| Fields in one shape | 1,024 | No |
| Nesting of types | 16 levels | No |
| Key length in map.of | 512 bytes | No |
| Connections to one document | 2,000 | No |
| Presence state | 4 kB for each person | No |
| Messages from one client | 100 each second | No |
| Actor id | 64 characters | No |
| Change message | 1,000 characters | No |

[Previous Storage](</examples/lattice-docs/api/storage>)

On this page

[createServer](<#w-aserverh1>) [Hooks](<#w-aserverh2>) [Client errors](<#w-aserverh3>) [Relay errors](<#w-aserverh4>) [Close codes](<#w-aserverh5>) [Limits](<#w-aserverh6>)
