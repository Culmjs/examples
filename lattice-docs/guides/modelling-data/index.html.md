# Modelling data

Guide

Choose a type for each field by asking what should happen when two people edit it at the same time.

In a database you choose a type by what the value is. In Lattice you choose it by what a collision should do.

## Choose by collision

| When two people edit at once | Use | Example |
| --- | --- | --- |
| Keep both edits, character by character | text() | A note body |
| Keep the latest value | register() | A status, a due date |
| Keep every addition | set() | Labels, attendees |
| Add the numbers | counter() | Votes, stock received |
| Keep both items, in one order | list() | Tasks in a column |
| Decide for each key apart | map() | Settings, records by id |

## Prefer many small fields

A register holds one value and replaces it whole. If you store an address as one object in one register, a new postcode and a new street made at the same time lose one of the two.

address.ts

```
// One of the two edits is lost
const contact = shape({ address: register<Address>() })

// Both edits are kept
const contact = shape({
  address: map({
    street: register(''),
    city: register(''),
    postcode: register(''),
  }),
})
```

## Key records by id

Use a map keyed by id for records that people open one at a time, and keep the order in a separate list of ids. Moving a card then changes the list only, and never collides with an edit to the card.

board.ts

```
const board = shape({
  cards: map.of(map({ title: text(), assignee: register<string | null>(null) })),
  order: list<string>(),
})
```

A missing id is normal

One person can delete a card while another moves it. Your view must skip an id in order that has no card.

## Keep documents small enough to load

A replica loads its whole document. Split a workspace into one document for each project or page. As a guide, stay under 50,000 changes for each document, or [compact](</examples/lattice-docs/guides/offline-first#w-gofflinefirh4>) on a schedule.

[Previous Core concepts](</examples/lattice-docs/start/concepts>) [Next Offline first](</examples/lattice-docs/guides/offline-first>)

On this page

[Choose by collision](<#w-gmodellingdh1>) [Prefer many small fields](<#w-gmodellingdh2>) [Key records by id](<#w-gmodellingdh3>) [Keep documents small enough to load](<#w-gmodellingdh4>)
