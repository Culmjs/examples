# Customers

# Three teams that stopped writing retry code

A billing product, a warehouse network and a two-person shop. Different volumes, the same pager that went quiet.

[Fernway](<#w-fernway>)

[Northpier](<#w-northpier>)

[Oakline](<#w-oakline>)

Fernway

Invoicing for agencies

2.1 million events a month

On Relay since March 2026

## Missing webhooks went from a weekly ticket to none

Fernway tells 1,400 agencies when an invoice is paid. Their own sender gave up after three tries, so a customer’s ten-minute deploy could lose a payment notice for good.

They moved one event type in an afternoon and the rest over two weeks. “We deleted 2,300 lines of retry code and a queue nobody wanted to own,” says platform lead Ines Okafor.

Northpier

Warehouse network

38 million events a month

On Relay since November 2025

## Stock counts that stay in order

Every pallet scan in 31 warehouses becomes an event. Northpier sends them with the pallet as the key, so partners never see a pallet leave before it arrives.

When a partner’s system was down for nine hours in May, 412,000 scans waited and then went out in order. Nobody at Northpier had to do anything.

Oakline

Furniture made to order

3,200 events a month

On Relay since June 2026

## Two people, no queue, no server to watch

Oakline sells tables and builds its own shop software. Relay tells the workshop, the courier and the accountant when an order moves.

“I wrote the integration while a coat of oil dried,” says co-founder Tomas Reyes. They are still on the free plan.
