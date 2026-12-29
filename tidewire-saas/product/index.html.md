# Product

# Kept, ordered, replayable.

Tidewire sits between the services that call you and the code that answers. It never drops an event, and it never guesses the order.

[Start free](</examples/tidewire-saas/pricing>)

## Four jobs, done in this order

The names are ours. The guarantees are in your contract.

Receive

### One address for every provider

We answer in under 40 ms with a 200, so your providers stop retrying and never switch you off.

Hold

### A queue that remembers the order

When your endpoint fails three times we pause it. New events line up behind the first one that failed, for each customer.

Replay

### One event or the whole night

Pick a window, a type or a customer. Set a rate your database can live with. Each replay carries a header so you can tell.

```
tide replay \
  --endpoint payments \
  --from 02:14 --to 02:51 \
  --rate 200/s
```

Draining 4,112 events

Prove

### Every attempt, on the record

Who paused it, who replayed it, what your service said back. Export it for the postmortem.

Replay by Mika

02:51

Endpoint healthy

02:51

Held 4,112

02:14

Paused, 3 failures

02:14

## Open any delivery and read the whole story

Body, headers and attempts sit side by side, for as long as your plan keeps them.

```
{
  "id": "evt_9QmA41",
  "type": "charge.refunded",
  "amount": 4200,
  "currency": "dkk",
  "held_for": "36m 58s"
}
```
