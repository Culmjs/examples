# Beacon Cloud — Support Desk & Incident Portal

ALL CORE REGIONS OPERATIONAL · 99.994% 30D

# Beacon Cloud Support Desk & Incident Portal

Query live regional control-plane telemetry, filter 14 runnable CLI runbooks, inspect latency waterfalls, and file priority engineering tickets — built for SREs and WebMCP agents.

[Open Trace Inspector](</examples/beacon-support/inspect>) [Submit Incident Ticket](</examples/beacon-support/tickets>) [Browse 14 Runbooks](</examples/beacon-support/guides>)

CONTROL PLANE SNAPSHOT

WebMCP v1

30D UPTIME

99.99%

GLOBAL P95

24 ms

EDGE POPS

42 PoPs

AGENT TOOLS

19 Live

Advisory: eu-west-1 Postgres pooler monitoring (trc_9f4a21)

LIVE TELEMETRY · GET /API/STATUS

## Regional Control-Plane Probe

Run an on-demand status sweep across all four Beacon Cloud regions. Exposed to WebMCP agents as check_region_status (returns: text).

Live content: statusApi

CORE CONTROL PLANE & DATA SERVICES

## Service Health Matrix

Rolling 30-day availability · 60s probe cadence

- svc-edge-gw Operational

  ### Edge Gateway & Anycast TLS

  HTTP/3 QUIC and mTLS termination healthy across all edge PoPs.

  99.998% uptime P95 19 ms
- svc-pg-pool Operational

  ### Managed Postgres Clusters

  PgBouncer transaction poolers running at 41% peak headroom.

  99.992% uptime P95 31 ms
- svc-obj-store Operational

  ### Object Storage & Presigned CDN

  S3-compatible PUT/GET replication lag below 120 ms.

  99.999% uptime P95 44 ms
- svc-workers Operational

  ### Worker Isolate Runtime

  Median cold start 3.8 ms; isolate memory reclamation nominal.

  99.995% uptime P95 14 ms
- svc-iam-oidc Operational

  ### Auth, OIDC & Workload IAM

  JWKS signing keys rotated on schedule with zero validation errors.

  99.997% uptime P95 22 ms
- svc-otel-ingest Operational

  ### Observability & Trace Ingest

  OTLP gRPC pipeline ingesting 2.1M spans/sec with zero backpressure.

  99.984% uptime P95 58 ms

QUICK DIAGNOSTIC LAUNCHER

### Latency & Error Trace Analyzer

Filter live /api/incidents spans by region, latency threshold, and 5xx state via our kept diagnostic island.

[Launch Trace Inspector](</examples/beacon-support/inspect>)

### CLI Runbooks & Knowledge Base

14 tagged troubleshooting guides across Networking, Database, Auth & Workers with copyable Beacon CLI snippets.

[Open Knowledge Base](</examples/beacon-support/guides>)

### Priority Incident Ticket Desk

File a SEV-1 through SEV-4 support ticket with validated account ID, region, severity, and visitor confirmation.

[File Incident Ticket](</examples/beacon-support/tickets>)

ON-CALL ESCALATION & MODAL ISOLATION

On-Call P1 Escalation Drawer & Live SRE Bridge

Opening this drawer dynamically registers the toggle_oncall_paging WebMCP tool without requiring a viewport resize. Use it during confirmed SEV-1 outages to arm the live SRE war-room banner.

Bridge ID: warroom-eu-us-01 · Target response \<= 15m
