# Pricing & Enterprise SLAs

TRANSPARENT TELEMETRY PRICING

# Pay for ingested spans, never for cardinality

Unlimited seats, unlimited custom attributes, and automatic burst protection across every plan.

Save 20% with annual commitment

DEVELOPER

### Starter

For early edge workloads and staging clusters.

$0

/ month forever

25M OTLP spans / month

14-day hot trace retention

12 global edge PoPs

Community Slack & GitHub support

[Deploy free agent](</examples/prism-metrics/changelog>)

MOST POPULAR · ZERO-SAMPLING

### Pro

For production SaaS, APIs, and AI inference fleets.

$232

/ month · 250M spans

250M spans included ($0.80 / M extra)

30-day hot + 180-day Parquet archive

All 42 global edge PoPs & anomaly alerts

SAML SSO, Terraform & Slack routing

[Start 14-day Pro trial](</examples/prism-metrics/status>)

SOVEREIGN DEDICATED

### Enterprise

Hardware-isolated PoP clusters and custom retention SLAs.

Custom

1B+ spans / mo

Dedicated single-tenant PoP rings

EU/US strict data residency & BYOK

99.995% contractual uptime SLA

24/7 dedicated SRE Slack channel

## Plan capability matrix

| Capability | Starter | Pro | Enterprise |
| --- | --- | --- | --- |
| OTLP spans | 25M / mo | 250M / mo | 1B+ custom |
| Hot retention | 14 days | 30 days | 90-365 days |
| Edge PoPs | 12 PoPs | 42 PoPs | Dedicated |
| Residency | Nearest PoP | EU / US pin | Isolated + BYOK |
| Uptime SLA | Best effort | 99.95% | 99.995% SLA |

## Engineering & billing FAQ

How does zero-sampling pricing stay predictable during traffic spikes?

Every Pro and Enterprise workspace includes a configurable monthly soft cap and automatic edge rate-guard. You never pay surprise overages for DDoS events or runaway retry loops.

Do we have to rewrite instrumentation to migrate from Datadog or Honeycomb?

No. Point your existing OpenTelemetry Collector OTLP/gRPC exporter at ingest.prism.example:4317 with your API token, or deploy our drop-in Rust eBPF agent for uninstrumented services.

Are custom high-cardinality tags like tenant_id or user_id billed extra?

Never. Prism indexes span attributes in columnar bloom blocks rather than legacy inverted metric indexes, so arbitrary cardinality incurs zero surcharge.

Can trace payloads remain strictly inside the European Union?

Yes. Enabling EU residency pins both OTLP ingestion and long-term Parquet object storage solely to our Frankfurt (FRA-02) and Amsterdam (AMS-01) clusters.
