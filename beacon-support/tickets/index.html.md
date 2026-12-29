# Submit an Incident Ticket — Beacon Cloud

INCIDENT DESK · POST /API/TICKETS · CONFIRM: VISITOR

# Submit an Engineering Incident Ticket

Structured intake routed directly to regional Beacon Cloud SREs. When invoked by a WebMCP agent, inputs are validated upfront and queued for explicit visitor confirmation before dispatch.

## Incident Details

Beacon Account ID

On-Call Engineer Email

Affected Cloud Region

Incident Severity & SLA Tier

Incident Start Date (UTC)

Incident Summary

Trace IDs & Reproduction Notes (Optional)

ENTERPRISE RESPONSE COMMITMENTS

## Target Initial Engineering Response

SEV-1 · Critical Outage \<= 15 min · 24x7

SEV-2 · Major Degradation \<= 1 hour · 24x7

SEV-3 · Partial Impact \<= 4 business hrs

SEV-4 · Technical Guidance \<= 24 business hrs

## Live Ticket Queue

Queries GET /api/tickets live (WebMCP tool: list_recent_tickets).

Live content: ticketsListApi
