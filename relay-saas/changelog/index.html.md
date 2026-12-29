# Changelog

# What changed in Relay

Dated, plain and short. Anything that can break your code is said first.

16 December 2026

API 2026-12-16

## Replay everything an endpoint missed

Pick an endpoint and a time range, and Relay sends what failed, oldest first. It goes out at the endpoint’s own rate limit, so a server that just came back is not knocked over again.

- POST /v1/endpoints/{id}/replay takes from and to
- The log marks replayed attempts
- Stop a replay at any point

2 December 2026

Node 4.0

## Node SDK 4 drops Node 18

This one breaks old code: verify() now returns a promise, because it uses Web Crypto. Add an await and you are done.

In return the package has no dependencies and runs in workers.

11 November 2026

Dashboard

## Secrets rotate without a gap

Rotate a signing secret and the old one stays valid for 24 hours. Both signatures are sent while they overlap.

## Get breaking changes by email

Only the ones that need you to do something. About four a year.

Email
