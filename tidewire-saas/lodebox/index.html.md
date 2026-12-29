# How Lodebox kept 41,000 parcels moving

# How Lodebox kept 41,000 parcels moving with its own servers dark

Lodebox runs 2,300 parcel lockers in Denmark and Sweden. On a Friday in November its message broker stopped for four hours. Every door still opened on Saturday.

41,208

events held between 23:04 and 03:12

11 min

to replay all of them, in order

0

parcels handed out twice

A locker door opens because of a webhook. The carrier scans a parcel, Lodebox hears about it, and the customer gets a code. Lose the first message and the parcel sits behind a door nobody can open.

At 23:04 the broker behind that first message ran out of disk. The on-call engineer was asleep, and the phone that should have woken them was the one thing in the building on silent.

## Nobody was there, and nothing was lost

Tidewire saw three failures and paused the endpoint. For the next four hours it answered every carrier with a 200 and wrote the events down in the order they came.

Deliveries an hour, in thousands. Magenta is the hold and the replay.

“I found out about the outage from the replay summary, at breakfast. I had to read it twice, because it said there was nothing to do.”

Ines Okafor-Lund, platform lead

## The slow way back

A full replay at top speed would have knocked the broker over again. Lodebox had set 60 events a second in the spring, after a smaller incident, and forgotten about it. The queue drained in eleven minutes.

They have changed one thing since. The phone is no longer on silent.

[Start free](</examples/tidewire-saas/pricing>) [See how a hold works](</examples/tidewire-saas/product>)
