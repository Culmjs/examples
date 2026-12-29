# Changelog

# What changed, and why.

4.2

9 December 2026

Added

## Replay by customer

Pick one customer and replay only what they missed. Everyone else stays where they are.

\+

The CLI takes --customer

\+

Replays now show who asked for them

4.1.3

27 November 2026

Fixed

## Stale signatures on long holds

Events held for more than five minutes kept their first timestamp, and strict checks refused them. We now sign again at replay and keep the original beside it.

4.1

12 November 2026

Changed

## Three failures, not five

An endpoint pauses after three failures in a row. In our own data the fourth and fifth never succeeded, and they cost you a minute.

\+

You can still set your own number, from 1 to 20

4.0

20 October 2026

Added

## Stockholm

A second region in the EU. Workspaces can move between Frankfurt and Stockholm without a new address.

\+

Moves take about four minutes

\+

Nothing is dropped during a move

3.9.2

2 October 2026

Fixed

## Two rows for one timeout

A timeout followed by a reset was listed as two attempts. It is one, and old records are corrected.

3.9

15 September 2026

Changed

## Quieter alerts

One message when an endpoint pauses, one when it drains. The messages in between are gone.
