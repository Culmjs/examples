import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DIST = join(ROOT, 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
}

async function readCspHeader() {
  const headersText = await readFile(join(DIST, '_headers'), 'utf8')
  const match = /Content-Security-Policy:\s*(.+)/.exec(headersText)
  if (!match) {
    throw new Error('Could not find Content-Security-Policy in dist/_headers')
  }
  return match[1].trim()
}

export async function startServer({ port = Number(process.env.PORT || 4177), host = 'localhost' } = {}) {
  const csp = await readCspHeader()
  const registrations = []
  const staticPosts = []
  const state = {
    seatPayloadOverride: null,
  }

  const defaultWorkshopSeats = () => ({
    summit: "Systems Summit '27",
    venue: 'Beurs van Berlage, Amsterdam',
    updatedAt: '2027-05-19T08:45:00+02:00',
    workshops: [
      {
        code: 'LAB-01',
        workshop: 'Deterministic Raft & Paxos Simulation',
        track: 'CONSENSUS · May 19 · 14:00 CET',
        seats: '7 of 32 seats open (Lab 2.04)',
        status: 'Filling Fast',
      },
      {
        code: 'LAB-02',
        workshop: 'Equality Saturation & E-Graph Compilers',
        track: 'COMPILERS · May 20 · 09:30 CET',
        seats: '12 of 28 seats open (Lab 3.01)',
        status: 'Open',
      },
      {
        code: 'LAB-03',
        workshop: 'Zero-Copy io_uring NVMe Storage Engine',
        track: 'STORAGE · May 20 · 14:00 CET',
        seats: '4 of 24 seats open (Lab 1.12)',
        status: 'Final Seats',
      },
      {
        code: 'LAB-04',
        workshop: 'Cranelift & WebAssembly Component JITs',
        track: 'RUNTIME · May 21 · 09:30 CET',
        seats: '18 of 36 seats open (Lab 2.08)',
        status: 'Open',
      },
    ],
  })

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${host}:${port}`)
    const pathname = url.pathname

    // Live API: Workshop Seats (GET /api/workshop-seats)
    if (req.method === 'GET' && pathname === '/api/workshop-seats') {
      const payload = state.seatPayloadOverride ?? defaultWorkshopSeats()
      res.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      })
      res.end(JSON.stringify(payload))
      return
    }

    // Live API: Summit Pass Registration (POST /api/register)
    if (req.method === 'POST' && pathname === '/api/register') {
      let body = ''
      req.on('data', chunk => {
        body += chunk
      })
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}')
          const record = {
            confirmationCode: `SS27-AMS-${String(registrations.length + 101).padStart(4, '0')}`,
            receivedAt: new Date().toISOString(),
            ...parsed,
          }
          registrations.push(record)
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          })
          res.end(JSON.stringify({ ok: true, registration: record }))
        } catch {
          res.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
          res.end(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }))
        }
      })
      return
    }

    // Static form posts (e.g., dietary preferences on /register)
    if (req.method === 'POST') {
      let body = ''
      req.on('data', chunk => {
        body += chunk
      })
      req.on('end', () => {
        staticPosts.push({ path: pathname, body })
        res.writeHead(204).end()
      })
      return
    }

    if (pathname === '/favicon.ico') {
      res.writeHead(204).end()
      return
    }

    let filePath = pathname
    if (!extname(filePath)) {
      filePath = filePath.replace(/\/?$/, '/index.html')
    }
    const resolved = resolve(DIST, filePath.replace(/^\/+/, ''))
    if (!resolved.startsWith(DIST)) {
      res.writeHead(403).end('Forbidden')
      return
    }

    try {
      const content = await readFile(resolved)
      const mime = MIME[extname(resolved)] || 'application/octet-stream'
      res.writeHead(200, {
        'content-type': mime,
        'content-security-policy': csp,
        'x-content-type-options': 'nosniff',
      })
      res.end(content)
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('Not Found')
    }
  })

  await new Promise((resolvePromise, rejectPromise) => {
    server.once('error', rejectPromise)
    server.listen(port, host, () => resolvePromise())
  })

  const addr = server.address()
  const actualPort = typeof addr === 'object' && addr ? addr.port : port
  const origin = `http://${host}:${actualPort}`

  return {
    origin,
    csp,
    registrations,
    staticPosts,
    setSeatPayloadOverride(payload) {
      state.seatPayloadOverride = payload
    },
    close: () =>
      new Promise(resolveClose => {
        server.closeAllConnections()
        server.close(() => resolveClose())
      }),
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const srv = await startServer()
  console.log(`Systems Summit '27 server listening at ${srv.origin}`)
  console.log(`Enforcing CSP from dist/_headers (${srv.csp.length} chars)`)
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, async () => {
      await srv.close()
      process.exit(0)
    })
  }
}
