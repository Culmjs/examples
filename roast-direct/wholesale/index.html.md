# Wholesale Roastery & Pier 11 Tasting Bar

Cafe Partners & Astoria Cupping Bar · Live WebMCP Tools

# Wholesale & Cupping Bar

Query live weekly roast stock, load warehouse green-lot allocations as readable text, request a wholesale sample box, or book a guided Friday cupping at Pier 11.

Trigger-Loaded Read Form · Select Enum

## Check Live Roast-Lot Stock

Select a single-origin harvest or blend to verify availability on Thursday's 12 kg cast-iron roast run. Exposed as check_roast_stock with schema-enforced enum options.

Origin or Blend

RETURNS: TEXT · GET /api/allocations

Green-Coffee Warehouse Allocations

Live content: allocations

Live Roastery Board · GET /api/batches

## This Week's Drum Schedule

Live content: batches

Live Submit Tool · POST /api/wholesale

## Wholesale Sample Box

We ship 3 × 250g roaster's choice sample tins to Pacific Northwest cafes every Friday. Exposed as request_wholesale_sample with stepped number bounds, select enum, and weekly Friday delivery dates.

Cafe or Business Name

Buyer Email

Estimated Weekly Volume (5–500 kg)

Primary Program Focus (Optional)

First Friday Delivery Date

Program & Equipment Notes

Static Form Tool · confirm: visitor + Pre-Validation

## Book a Pier 11 Tasting

Reserve a 45-minute guided table cupping for up to 6 guests. When an AI agent invokes book_tasting_session, Culm validates fields first, then focuses the submit button for human confirmation.

Guest Name

Confirmation Email

Friday Cupping Slot

Origins You Want to Taste
