import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DIST = join(ROOT, 'dist')
const PORT = Number(process.env.PORT || 4310)
const HOST = process.env.HOST || '127.0.0.1'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
}

const TRACES = [
  {
    id: 'trc_9f4a21',
    region: 'eu-west-1',
    service: 'svc-pg-pool',
    method: 'POST',
    path: '/v2/clusters/pg-prod-eu1/query',
    status: 504,
    latencyMs: 1480,
    message: 'PgBouncer wait_timeout exceeded (pool slot saturation 98/100)',
    spans: [
      { name: 'edge.tls_terminate', offsetMs: 0, durationMs: 18 },
      { name: 'edge.route_eu_west_1', offsetMs: 18, durationMs: 22 },
      { name: 'pgbouncer.acquire_slot', offsetMs: 40, durationMs: 1390 },
      { name: 'gateway.timeout_reply', offsetMs: 1430, durationMs: 50 },
    ],
  },
  {
    id: 'trc_7c2e10',
    region: 'eu-west-1',
    service: 'svc-edge-gw',
    method: 'GET',
    path: '/v2/deployments/dep_882c/logs',
    status: 502,
    latencyMs: 612,
    message: 'Upstream origin reset connection during keepalive reuse',
    spans: [
      { name: 'edge.tls_terminate', offsetMs: 0, durationMs: 14 },
      { name: 'edge.origin_dial', offsetMs: 14, durationMs: 488 },
      { name: 'edge.circuit_breaker', offsetMs: 502, durationMs: 110 },
    ],
  },
  {
    id: 'trc_5a1b94',
    region: 'eu-west-1',
    service: 'svc-pg-pool',
    method: 'GET',
    path: '/v2/clusters/pg-prod-eu1/metrics',
    status: 200,
    latencyMs: 284,
    message: 'Completed with elevated pooler queue depth (14 waiters)',
    spans: [
      { name: 'edge.tls_terminate', offsetMs: 0, durationMs: 16 },
      { name: 'pgbouncer.acquire_slot', offsetMs: 16, durationMs: 192 },
      { name: 'postgres.exec_read', offsetMs: 208, durationMs: 76 },
    ],
  },
  {
    id: 'trc_3d8f02',
    region: 'us-east-1',
    service: 'svc-workers',
    method: 'POST',
    path: '/v2/hooks/billing-dispatch',
    status: 503,
    latencyMs: 430,
    message: 'Worker isolate heap cap hit (ERR_MEM_128) while buffering payload',
    spans: [
      { name: 'edge.tls_terminate', offsetMs: 0, durationMs: 12 },
      { name: 'isolate.cold_boot', offsetMs: 12, durationMs: 11 },
      { name: 'isolate.exec_handler', offsetMs: 23, durationMs: 394 },
      { name: 'isolate.oom_abort', offsetMs: 417, durationMs: 13 },
    ],
  },
  {
    id: 'trc_2b7c48',
    region: 'us-east-1',
    service: 'svc-iam-oidc',
    method: 'POST',
    path: '/oauth2/token/introspect',
    status: 200,
    latencyMs: 24,
    message: 'JWKS signature verified from regional edge cache',
    spans: [
      { name: 'edge.tls_terminate', offsetMs: 0, durationMs: 9 },
      { name: 'iam.jwks_cache_hit', offsetMs: 9, durationMs: 4 },
      { name: 'iam.verify_ed25519', offsetMs: 13, durationMs: 11 },
    ],
  },
  {
    id: 'trc_6e0a77',
    region: 'us-west-2',
    service: 'svc-obj-store',
    method: 'PUT',
    path: '/v2/buckets/artifacts-prod/release-4.2.tar.zst',
    status: 200,
    latencyMs: 92,
    message: 'Multi-AZ object write committed across 3 Oregon zones',
    spans: [
      { name: 'edge.tls_terminate', offsetMs: 0, durationMs: 13 },
      { name: 'storage.chunk_hash', offsetMs: 13, durationMs: 28 },
      { name: 'storage.quorum_write', offsetMs: 41, durationMs: 51 },
    ],
  },
  {
    id: 'trc_4f9d33',
    region: 'ap-northeast-1',
    service: 'svc-otel-ingest',
    method: 'POST',
    path: '/v1/traces',
    status: 200,
    latencyMs: 68,
    message: 'Ingested 480 OTLP spans into Tokyo regional ring buffer',
    spans: [
      { name: 'edge.tls_terminate', offsetMs: 0, durationMs: 11 },
      { name: 'otel.protobuf_decode', offsetMs: 11, durationMs: 19 },
      { name: 'otel.wal_append', offsetMs: 30, durationMs: 38 },
    ],
  },
  {
    id: 'trc_8a3c65',
    region: 'ap-northeast-1',
    service: 'svc-workers',
    method: 'GET',
    path: '/v2/edge/session-bootstrap',
    status: 200,
    latencyMs: 31,
    message: 'Warm isolate execution completed nominal',
    spans: [
      { name: 'edge.tls_terminate', offsetMs: 0, durationMs: 10 },
      { name: 'isolate.warm_exec', offsetMs: 10, durationMs: 21 },
    ],
  },
]

const tickets = [
  {
    ticketId: 'BCN-4821',
    severity: 'SEV-2',
    region: 'eu-west-1',
    summary: 'Elevated PgBouncer wait queue on pg-prod-eu1 after schema rollout',
    accountId: 'Acct 482910',
    incidentDate: '2026-12-10',
    status: 'Investigating',
    email: 'sre@northstar.example',
    details: 'Related trace trc_9f4a21 showing 1390ms acquire_slot duration.',
  },
  {
    ticketId: 'BCN-4819',
    severity: 'SEV-3',
    region: 'us-east-1',
    summary: 'billing-hook worker hitting ERR_MEM_128 on large CSV webhooks',
    accountId: 'Acct 319044',
    incidentDate: '2026-12-09',
    status: 'Mitigated',
    email: 'platform@acmecloud.example',
    details: 'Trace trc_3d8f02 captured; streaming patch queued.',
  },
]

let nextTicketNumber = 4822

function percentile(values, p) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  )
  return sorted[index]
}

async function readPolicyHeader() {
  try {
    const raw = await readFile(join(DIST, '_headers'), 'utf8')
    const match = /Content-Security-Policy:\s*(.+)/i.exec(raw)
    return match ? match[1].trim() : null
  } catch {
    return null
  }
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, accept',
  })
  res.end(JSON.stringify(payload))
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', chunk => {
      raw += chunk
      if (raw.length > 64 * 1024) {
        reject(new Error('Body too large'))
      }
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
    req.on('error', reject)
  })
}

export async function startServer({ port = PORT, host = HOST } = {}) {
  const cspHeader = await readPolicyHeader()

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
    const pathname = url.pathname

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET, POST, OPTIONS',
        'access-control-allow-headers': 'content-type, accept',
      })
      res.end()
      return
    }

    // Live API: Regional Status (used by Home check_region_status `returns: "text"`)
    if (pathname === '/api/status' && req.method === 'GET') {
      const checkedAt = new Date().toISOString().slice(11, 19) + ' UTC'
      return sendJson(res, 200, {
        ok: true,
        checkedAt,
        regions: [
          {
            region: 'us-east-1',
            location: 'N. Virginia (Primary Control Plane)',
            status: 'Operational',
            p95: '24 ms',
            errorRate: '0.02%',
            incidents: '0 active',
            checkedAt,
          },
          {
            region: 'eu-west-1',
            location: 'Dublin (Postgres Pooler Advisory)',
            status: 'Advisory',
            p95: '142 ms',
            errorRate: '0.18%',
            incidents: '1 advisory (trc_9f4a21)',
            checkedAt,
          },
          {
            region: 'us-west-2',
            location: 'Oregon (Object Storage & Edge)',
            status: 'Operational',
            p95: '31 ms',
            errorRate: '0.00%',
            incidents: '0 active',
            checkedAt,
          },
          {
            region: 'ap-northeast-1',
            location: 'Tokyo (Anycast Edge & Workers)',
            status: 'Operational',
            p95: '28 ms',
            errorRate: '0.01%',
            incidents: '0 active',
            checkedAt,
          },
        ],
      })
    }

    // Live API: Trace & Incident Telemetry (used by trace-inspector island `fetch: "self"`)
    if (pathname === '/api/incidents' && req.method === 'GET') {
      const region = url.searchParams.get('region') || 'all'
      const minLatencyMs = Number(url.searchParams.get('minLatencyMs') || 0)
      const onlyErrors = url.searchParams.get('onlyErrors') === 'true'

      const filtered = TRACES.filter(trace => {
        if (region && region !== 'all' && trace.region !== region) return false
        if (Number.isFinite(minLatencyMs) && trace.latencyMs < minLatencyMs) return false
        if (onlyErrors && trace.status < 500) return false
        return true
      })

      const latencies = filtered.map(t => t.latencyMs)
      const errorCount = filtered.filter(t => t.status >= 500).length
      const errorRatePct = filtered.length
        ? Number(((errorCount / filtered.length) * 100).toFixed(1))
        : 0

      return sendJson(res, 200, {
        ok: true,
        region,
        minLatencyMs,
        onlyErrors,
        count: filtered.length,
        p50Ms: percentile(latencies, 50),
        p95Ms: percentile(latencies, 95),
        errorRatePct,
        traces: filtered,
      })
    }

    // Live API: Ticket Queue List & Ticket Creation
    if (pathname === '/api/tickets' && req.method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        count: tickets.length,
        tickets,
      })
    }

    if (pathname === '/api/tickets' && req.method === 'POST') {
      let body
      try {
        body = await readJsonBody(req)
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message })
      }
      const accountNum = Number(body.accountId)
      if (
        !Number.isInteger(accountNum) ||
        accountNum < 1000 ||
        accountNum > 999999 ||
        !body.email ||
        !body.region ||
        !body.severity ||
        !body.incidentDate ||
        !body.summary
      ) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Missing or invalid ticket fields',
        })
      }
      const record = {
        ticketId: `BCN-${nextTicketNumber++}`,
        severity: String(body.severity).toUpperCase().replace('SEV', 'SEV-'),
        region: String(body.region),
        summary: String(body.summary).trim(),
        accountId: `Acct ${accountNum}`,
        incidentDate: String(body.incidentDate),
        status: 'Queued',
        email: String(body.email),
        details: String(body.details || ''),
      }
      tickets.unshift(record)
      return sendJson(res, 201, { ok: true, ticket: record })
    }

    // Static file serving from `dist/`
    if (pathname === '/favicon.ico') {
      res.writeHead(204)
      res.end()
      return
    }

    let relPath = pathname
    if (!extname(relPath)) {
      relPath = relPath.replace(/\/?$/, '/index.html')
    }
    const cleanRel = normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^\/+/, '')
    const filePath = join(DIST, cleanRel)

    try {
      const content = await readFile(filePath)
      const ext = extname(filePath)
      const headers = {
        'content-type': MIME[ext] || 'application/octet-stream',
        'x-content-type-options': 'nosniff',
      }
      if (cspHeader && (ext === '.html' || ext === '.js')) {
        headers['content-security-policy'] = cspHeader
      }
      res.writeHead(200, headers)
      res.end(content)
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('Not found')
    }
  })

  await new Promise(resolve => server.listen(port, host, resolve))
  const addr = server.address()
  const actualPort = typeof addr === 'object' && addr ? addr.port : port
  return {
    server,
    port: actualPort,
    origin: `http://localhost:${actualPort}`,
    getTickets: () => tickets,
    close: () =>
      new Promise(resolve => {
        server.closeAllConnections()
        server.close(() => resolve())
      }),
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const running = await startServer()
  console.log(`Beacon Cloud server listening on ${running.origin}`)
  const shutdown = async () => {
    await running.close()
    process.exit(0)
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}
