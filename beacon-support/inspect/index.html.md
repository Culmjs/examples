# Live Trace & Log Inspector — Beacon Cloud

DIAGNOSTIC ISLAND

# Live Log & Latency Trace Inspector

Hydrates over preserved Culm fallback markup (#w-\* hooks), fetches live telemetry from /api/incidents under connect-src 'self', and exposes typed analyze_traces and inspect_trace_id WebMCP acts.

READY TO HYDRATE · /API/INCIDENTS TRACE STREAM

Region: all · Threshold: >= 0 ms

Interactive region, latency, and error-only filters mount here.

P50 LATENCY

42 ms

P95 LATENCY

388 ms

5XX ERROR RATE

25.0%

MATCHED SPANS

8

Enable JavaScript to stream live request waterfall spans from /api/incidents.

```
Select any trace row or invoke inspect_trace_id to view span breakdown.
```

## Trace API Query

```
curl -sS 'http://localhost:4310/api/incidents?region=eu-west-1&minLatencyMs=200' | jq '.traces[] | {id, service, latencyMs, status}'
```
