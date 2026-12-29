# Webhooks that arrive

# Webhooks that arrive.

Post an event once. Relay signs it, delivers it to every endpoint your customers registered, and keeps trying for three days when one of them is down. [See the code](<#w-quickstart>).

[Start free](</examples/relay-saas/sign-in>)

## Event log

order.paid

api.northpier.example

Sending

Attempt 1

84 ms

invoice.finalized

billing.fernway.example

Retrying

Attempt 3

5.0 s

order.paid

hooks.oakline.example

Delivered

Attempt 1

61 ms

customer.updated

api.northpier.example

Delivered

Attempt 1

97 ms

refund.created

billing.fernway.example

Delivered

Attempt 2

112 ms

## Their server goes down for an hour. Nothing is lost.

Relay backs off: five seconds, thirty, two minutes, then longer. Twelve attempts over 72 hours. The first one that gets a 2xx ends it, and events for the same order stay in order.

## One call from your code

Name the event, name the customer, send the payload. Relay looks up their endpoints, so your code never holds a URL, a secret or a retry loop.

The idempotency key makes a double send harmless: the second call answers with the first event.

[See what each delivery carries](</examples/relay-saas/features#w-signing>)

```
import { Relay } from '@relay/node'

const relay = new Relay(process.env.RELAY_KEY)

await relay.events.send({
  type: 'order.paid',
  customer: 'cus_7Q2f',
  data: { order: 'ord_1042', total: 18900 },
  idempotencyKey: 'ord_1042-paid',
})
```

“We deleted 2,300 lines of retry code and a queue nobody wanted to own. The support tickets about missing webhooks stopped the same week.”

Ines Okafor Platform lead, Fernway

[Read their story](</examples/relay-saas/customers#w-fernway>)
