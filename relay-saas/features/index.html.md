# Features

# Everything between your code and their server

You send one request. Relay does the part that used to need a queue, a cron job and someone on call.

## Twelve attempts over three days

An endpoint that times out or answers with anything but a 2xx is tried again, with more room between each attempt. If the twelfth fails, we pause the endpoint and email its owner.

Events that share a key wait for each other, so “shipped” never lands before “paid”.

1

at once

2

5 s

3

30 s

4

2 min

5

15 min

6

1 hour

7

3 hours

8

6 hours

9

12 hours

10

24 hours

11

48 hours

12

72 hours

## Every request proves who sent it

Each delivery carries a timestamp and an HMAC signature made with a secret only that endpoint has. Rotate the secret and both are accepted for a day, so nobody has to deploy at midnight.

```
POST /webhooks HTTP/1.1
Relay-Id: evt_5tR81c
Relay-Timestamp: 1798012800
Relay-Signature: v1=8f3bd1c07e…

// in your customer's handler
const event = relay.webhooks.verify(body, headers, secret)
```

## See what happened, then send it again

Search any event by customer, type or id, and read the exact request and answer of each attempt. When the endpoint is fixed, replay one event or everything it missed.

evt_5tR81c

invoice.finalized

billing.fernway.example

Retrying

Attempt 4

5.0 s

invoice.finalized

billing.fernway.example

Retrying

Attempt 3

5.0 s

## A library for the language you already use

Typed events, automatic idempotency keys and one-line signature checks. Or skip them: it is a plain JSON API.

Node

npm install @relay/node

Python

pip install relay-events

Go

go get relay.example/go

Ruby

gem install relay-events

## Test against your own machine

relay listen opens a tunnel to localhost and prints each delivery as it lands, so you can work on a handler before it has an address.

```
$ relay listen --to localhost:3000/webhooks
Ready. Forwarding events for acct_fernway

14:02:11  order.paid         200   12 ms
14:02:19  refund.created     200    9 ms
14:02:40  customer.updated   500   31 ms
```
