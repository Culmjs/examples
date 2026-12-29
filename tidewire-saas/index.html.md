# Home

# Your endpoint went down. The webhooks waited.

Tidewire takes every webhook your providers send, holds it while you are offline, and replays it in order when you are back.

[Start free](</examples/tidewire-saas/pricing>) [See how it holds](</examples/tidewire-saas/product>)

## Four deliveries are waiting. Bring them in.

Every payload is kept with its headers, signature and order. When your service is back, replay one event, one customer or the whole outage.

/hooks/payments

endpoint down

02:49:31

invoice.paid

200 delivered

02:50:02

charge.refunded

503 waiting

02:50:18

order.updated

503 waiting

02:50:40

invoice.paid

503 waiting

02:51:07

customer.created

503 waiting

## An outage, start to finish

━ delivered per minute

━ held

02:13

### Everything lands

Tidewire forwards each event in about 40 ms and signs it again for you.

02:14

### Your endpoint stops answering

Three failures in a row and we stop knocking. New events are held in order, so nothing arrives half way through a deploy.

02:51

### You are back

One healthy reply and the queue drains at the speed you set.

02:58

### Slack water

All 4,112 delivered. None twice.

```
# before
https://api.yours.example/hooks/payments

# after
https://in.tidewire.example/e/payments
```

Listening for your first event

## Change one address. Nothing else moves.

Point your provider at Tidewire and tell Tidewire where you live. The original signature stays on the request, so your existing checks keep passing.

## 41,208

parcel events held for Lodebox in one night. Lost: 0.

“I found out about the outage from the replay summary, at breakfast.”

Ines Okafor-Lund, platform lead at Lodebox

[Read the story](</examples/tidewire-saas/lodebox>)
