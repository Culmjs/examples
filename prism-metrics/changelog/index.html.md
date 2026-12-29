# SDK Quickstart & Release Changelog

SDK QUICKSTART & RELEASE TIMELINE

# Deploy the collector and track every release

Copy verified install commands below or read the machine-readable Markdown twins emitted via llms.txt.

```
curl -fsSL https://get.prism.example/agent.sh | sh
```

```
npm i @prism-metrics/otel-edge
```

```
prism trace tail --pop fra-02 --p99-over 2ms
```

## Recent platform releases

- v2.8.0 · Collector · 2026-12-04

  -34% ingest p99 latency

  ### Zero-copy io_uring OTLP ingest ring buffer

  Replaced per-batch protobuf allocation with pre-registered kernel ring buffers across all 42 edge PoPs, cutting ingest p99 tail spikes under burst traffic.
- v2.7.4 · SDK · 2026-11-21

  \< 18 us per span export

  ### W3C Trace Context v2 baggage propagation in Edge SDK

  Added deterministic baggage redaction rules and zero-allocation header parsing for Cloudflare Workers, Deno Deploy, and Fastly Compute runtimes.
- v2.7.0 · Query · 2026-11-08

  11x faster tag lookups

  ### TraceQL columnar bloom filters for high-cardinality tags

  Indexed tenant_id, request_id, and build_sha attributes in bloom blocks so needle-in-a-haystack trace lookups return in sub-second time across 30-day windows.
- v2.6.2 · Agent · 2026-10-25

  4.2 MB static RSS

  ### eBPF TLS 1.3 uprobes for Rust and Go HTTP/2 clients

  Automatic outbound span synthesis without code instrumentation on Linux 5.15+ kernels, preserving 4.2 MB resident memory footprint.
- v2.6.0 · Collector · 2026-10-10

  100% regional isolation

  ### Sovereign EU-only trace pinning for Frankfurt and Amsterdam

  Workspaces with EU residency enabled now enforce hardware-isolated ingestion and Parquet cold storage solely inside FRA-02 and AMS-01.
- v2.5.1 · Query · 2026-09-28

  -71% alert noise

  ### Adaptive anomaly baselines with seasonal drift detection

  Replaced static p99 alert thresholds with rolling 14-day quantile envelopes that ignore weekday deploy cycles while firing within 15 seconds on real regressions.
- v2.5.0 · SDK · 2026-09-12

  Native AI gateway spans

  ### Streaming LLM token latency spans for inference gateways

  First-class TTFT (time-to-first-token) and inter-token latency histograms built directly into @prism-metrics/otel-edge with automatic model attribution.

AI-NATIVE DOCUMENTATION · LLMS.TXT ENABLED

## Every Prism docs page ships with a clean Markdown twin

Point coding agents directly at /llms.txt or /changelog/index.html.md for deterministic, zero-JavaScript ingestion of SDK flags and release notes.

[Inspect live PoP status](</examples/prism-metrics/status>)
