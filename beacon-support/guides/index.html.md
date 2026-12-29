# Knowledge Base & CLI Runbooks — Beacon Cloud

KNOWLEDGE BASE · 14 RUNBOOKS · LLMS.TXT TWIN

# Troubleshooting Guides & CLI Runbooks

Filter 14 operational runbooks by cloud domain, step through pinned incident playbooks, or copy verified Beacon CLI diagnostics directly to your terminal.

PINNED INCIDENT PLAYBOOKS

## Rapid Response Deck

- PB-01 · database · eu-west-1 3 min execution

  ### EU-West Postgres Pooler Failover Runbook

  Shift read traffic to warm standby poolers and drain long-running queries when slot utilization crosses 85%.

  ```
  beacon db failover --cluster pg-prod-eu1 --mode graceful
  ```
- PB-02 · networking · global 2 min execution

  ### Edge Gateway 502/504 Origin Circuit-Breaker Reset

  Inspect unhealthy origin health-check probes and flush stale edge retry timers across affected Anycast PoPs.

  ```
  beacon edge origins reset --pool api-origin-v2 --verify
  ```
- PB-03 · auth · global 1 min execution

  ### Emergency API Token Mass Revocation

  Invalidate compromised service credentials globally and emit a signed audit transcript for security compliance.

  ```
  beacon iam token revoke-scope --env production --confirm
  ```
- PB-04 · workers · us-east-1 4 min execution

  ### Worker Isolate Cold-Start & Queue Backpressure Relief

  Pre-warm edge isolate pools and throttle DLQ redelivery while downstream database connections recover.

  ```
  beacon workers scale --service webhook-ingest --min-warm 24
  ```

## Knowledge Base Runbooks

- KB-101 · Networking SEV-1 / SEV-2 · 4 min

  ### Diagnose TLS 1.3 handshake timeouts on Edge Gateway

  Verify SNI certificate chain ordering, OCSP stapling freshness, and regional PoP fallback when clients report TLS alert 40 or 525.

  ```
  beacon net tls-probe --host api.example.dev --region eu-west-1 --trace
  ```

  Verified 2026-12-09
- KB-102 · Networking SEV-2 · 5 min

  ### Verify BGP Anycast failover and route convergence

  Inspect prefix withdrawal timing and traceroute paths across Beacon edge PoPs during scheduled carrier drains.

  ```
  beacon net anycast-status --prefix 198.51.100.0/24 --verbose
  ```

  Verified 2026-12-08
- KB-103 · Networking SEV-3 · 3 min

  ### Tune WebSocket idle keepalive timeouts behind Edge Proxy

  Prevent unexpected code 1006 disconnects by aligning application ping frames with the 90-second edge idle window.

  ```
  beacon edge config set --ws-ping-interval 30s --ws-idle-timeout 120s
  ```

  Verified 2026-12-06
- KB-104 · Networking SEV-2 · 6 min

  ### Debug PrivateLink VPC peering DNS split-horizon resolution

  Confirm internal .beacon.internal CNAME forwarding rules and security-group egress on TCP/UDP port 53.

  ```
  beacon net dns-check --vpc vpc-09ab4f --record db.prod.beacon.internal
  ```

  Verified 2026-12-04
- KB-201 · Database SEV-1 · 5 min

  ### Resolve Managed Postgres connection pool saturation (53300)

  Identify idle-in-transaction sessions exhausting PgBouncer slots and switch serverless workers to transaction pooling mode.

  ```
  beacon db pool-stats --cluster pg-prod-eu1 --top-waiters 10
  ```

  Verified 2026-12-10
- KB-202 · Database SEV-2 · 6 min

  ### Investigate read-replica WAL replication lag spikes

  Correlate bulk VACUUM or large analytical joins with WAL replay delay and configure max_standby_streaming_delay safely.

  ```
  beacon db repl-lag --cluster pg-prod-us1 --window 30m
  ```

  Verified 2026-12-09
- KB-203 · Database SEV-3 · 7 min

  ### Run zero-downtime schema migrations without lock queues

  Use lock_timeout guards, CONCURRENTLY index builds, and two-phase column drops to avoid blocking live traffic.

  ```
  beacon db migrate --cluster pg-prod-us1 --lock-timeout 2s --dry-run
  ```

  Verified 2026-12-07
- KB-204 · Database SEV-1 · 4 min

  ### Execute point-in-time recovery (PITR) to an isolated branch

  Clone a production Postgres cluster to an exact UTC second before destructive DML to extract or verify table rows.

  ```
  beacon db restore --source pg-prod-eu1 --target pg-pitr-verify --at 2026-12-10T11:42:00Z
  ```

  Verified 2026-12-05
- KB-301 · Auth & IAM SEV-2 · 4 min

  ### Fix OIDC JWT clock-skew and nbf validation rejections

  Inspect token iat/nbf claims against Beacon NTP drift thresholds and allow a bounded 30-second leeway on custom verifiers.

  ```
  beacon iam verify-jwt --issuer https://auth.beacon.example --leeway 30s
  ```

  Verified 2026-12-09
- KB-302 · Auth & IAM SEV-3 · 5 min

  ### Rotate short-lived workload identity credentials zero-downtime

  Configure dual-key JWKS overlap windows so Kubernetes and Worker workloads refresh OIDC tokens without 401 bursts.

  ```
  beacon iam keys rotate --pool prod-workers --overlap 15m
  ```

  Verified 2026-12-06
- KB-303 · Auth & IAM SEV-1 · 3 min

  ### Audit and revoke compromised scoped API tokens immediately

  Query recent edge authorization logs by token prefix, revoke globally across all PoPs within 500 ms, and export an audit bundle.

  ```
  beacon iam token revoke --prefix bcn_live_9f --export-audit ./revoke-log.json
  ```

  Verified 2026-12-08
- KB-401 · Workers SEV-2 · 5 min

  ### Diagnose Worker isolate memory ceiling exceeded (ERR_MEM_128)

  Stream large response payloads instead of buffering entire blobs in heap memory, and inspect isolate V8 heap snapshots.

  ```
  beacon workers heap-profile --service billing-hook --region us-east-1
  ```

  Verified 2026-12-10
- KB-402 · Workers SEV-2 · 4 min

  ### Replay durable queue dead-letter batches safely with idempotency

  Filter poison messages out of a DLQ by error code, rate-limit replay throughput, and verify consumer idempotency keys.

  ```
  beacon queues dlq replay --queue webhook-dispatch --rate 50/s --dry-run
  ```

  Verified 2026-12-07
- KB-403 · Workers SEV-3 · 4 min

  ### Pin outbound mTLS client certificates for upstream partner APIs

  Bind an encrypted client certificate bundle to a Worker egress policy and test mutual TLS handshake negotiation.

  ```
  beacon workers mtls test --service settlements-egress --cert-id cert_44b2
  ```

  Verified 2026-12-03

BEACON CLI · COPYABLE DIAGNOSTIC BUNDLES

## Diagnostic CLI Bundles

### Capture Regional Trace & TLS Bundle

```
# Export live 5xx traces and TLS handshake logs
beacon login --sso --org prod-core
beacon trace export \
  --region eu-west-1 \
  --min-latency 250ms \
  --status 5xx \
  --out ./beacon-diag-bundle.json
```

### Inspect Postgres Pooler & Lock Tree

````
# Inspect PgBouncer waiters & blocking PIDs (use ```json output)
beacon db pool-stats --cluster pg-prod-eu1 --format json
beacon db locks --cluster pg-prod-eu1 \
  --min-age 5s \
  --terminate-idle-tx=false
````
