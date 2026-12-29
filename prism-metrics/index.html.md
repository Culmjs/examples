# Edge Telemetry & Trace Observatory

EDGE TELEMETRY · v2.8 · ZERO-SAMPLING

# Sub-millisecond trace visibility across every edge node

Prism ingests 100% of OpenTelemetry spans across 42 sovereign edge PoPs with 0.74 ms global p99 latency, instant TraceQL queries, and a 4.2 MB Rust eBPF collector.

[Start free workspace](</examples/prism-metrics/pricing>) [Inspect live PoPs](</examples/prism-metrics/status>)

```
npx @prism-metrics/agent init --edge
```

TRACE 7f9c·a204 · FRA-02 → IAD-01

200 OK · 0.74 ms

edge.tls.handshake

0.14 ms

ebpf.uprobe.grpc_dispatch

0.21 ms

otlp.io_uring.ring_flush

0.39 ms

GLOBAL INGEST RATE

4.82M/s

Unfiltered OTLP spans

GLOBAL EDGE P99

0.74 ms

Wire to queryable index

CONCURRENT STREAMS

184.2k

Active gRPC & eBPF sessions

90-DAY SLA UPTIME

99.998%

Zero multi-region outages

LIVE EDGE LATENCY EXPLORER

## Inspect real-time regional latency curves

Switch edge PoPs and percentile bands below. Powered by a self-hosted JSON telemetry snapshot under strict connect-src self CSP.

Static SVG telemetry snapshot shown without JavaScript. Enable scripts to switch regions and scrub hourly buckets.

OBSERVATORY ARCHITECTURE

## Three stages from wire to root cause

### Zero-copy io_uring OTLP ingestion at the nearest PoP

Spans terminate over HTTP/3 or gRPC within 12 ms of your workloads, land in kernel ring buffers with zero heap allocation, and become queryable before the downstream response finishes.

ENGINEERED FOR INFRASTRUCTURE TEAMS

## Built to survive burst telemetry without blind spots

EBPF AGENT

4.2 MB

### Static Rust daemon footprint

Zero GC pauses and sub-1% CPU overhead on busy Kubernetes nodes, with automatic HTTP/2 and TLS 1.3 uprobes.

TAIL CAPTURE

100%

### Zero head-based sampling

Every slow checkout, failed auth handshake, and LLM timeout stays intact—never dropped before an incident starts.

SOVEREIGNTY

42 PoPs

### EU and US trace residency

Pin spans strictly to Frankfurt, Amsterdam, or Ashburn clusters with SOC 2 Type II and ISO 27001 controls.

PRODUCTION BENCHMARKS

## Trusted by latency-obsessed platform teams

KESTREL PAY · -62% MTTR

"We cut payment gateway incident triage from 18 minutes to under 6 minutes after moving off 5% sampled APM traces."

Hannah Lindqvist · VP Infrastructure

HELIOS INFERENCE · 1.8B SPANS/DAY

"Native TTFT and token-stream spans let us isolate a regional GPU router stall in Tokyo before customers filed a single ticket."

Kenji Takahashi · Principal SRE

NORDIC FREIGHT · 41% LOWER BILL

"Predictable per-span pricing with zero cardinality surcharges saved us 41% while retaining 100% of our EU customs telemetry."

Tomasz Kowalski · Head of Platform

PREDICTABLE PER-SPAN PRICING · STARTS AT $0

## Start free with 25M spans/month or scale to dedicated PoP clusters

No per-seat fees, no high-cardinality tag taxes, and instant OpenTelemetry drop-in compatibility.

[Explore pricing & SLA](</examples/prism-metrics/pricing>)
