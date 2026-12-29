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

export async function startServer({ port = Number(process.env.PORT || 4183), host = 'localhost' } = {}) {
  const csp = await readCspHeader()
  const tourBookings = []

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${host}:${port}`)
    const pathname = url.pathname

    // Live API: Neighborhood Walkability & Shoreline Zoning Report (GET /api/neighborhood-report)
    if (req.method === 'GET' && pathname === '/api/neighborhood-report') {
      const payload = {
        brokerage: 'Harborline Realty · Seattle Architectural MLS Desk',
        updatedAt: '2026-06-01T09:30:00-07:00',
        items: [
          {
            corridor: 'Denny-Blaine & Madison Park',
            zoning: 'NR3 · Lake Washington Shoreline Residential',
            walkScore: 'Walk Score 84 · Transit 62',
            ferryTime: '14 min Downtown · Private Deep-Water Moorage',
            medianPsf: '$1,420 / sq ft',
            summary:
              'Low-density lakeside parcels with 35 ft architectural height limit, mature Douglas fir tree-canopy covenants, and direct beach park paths.',
            badge: 'Shoreline NR3',
          },
          {
            corridor: 'Bainbridge Island — Wing Point',
            zoning: 'R-2 · Kitsap Shoreline Conservancy',
            walkScore: 'Walk Score 71 · Ferry Access 96',
            ferryTime: '35 min WSF Ferry to Colman Dock',
            medianPsf: '$1,085 / sq ft',
            summary:
              'East-facing bluff estates framing the Seattle skyline and Mount Rainier, governed by 100 ft marine riparian buffers and daylight-plane setbacks.',
            badge: 'Ferry Corridor',
          },
          {
            corridor: 'Magnolia Bluff & Alki Point',
            zoning: 'NR2 · Environmentally Critical Bluff Overlay',
            walkScore: 'Walk Score 79 · Water Taxi 12 min',
            ferryTime: '12 min King County Water Taxi to Pier 50',
            medianPsf: '$1,160 / sq ft',
            summary:
              'West-facing Olympic Mountain sunset corridors engineered for steel-and-concrete cantilevered residences on deep soldier-pile piers.',
            badge: 'Olympic Axis',
          },
        ],
      }
      res.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      })
      res.end(JSON.stringify(payload))
      return
    }

    // Live API: Private Tour Booking Request (POST /api/tours)
    if (req.method === 'POST' && pathname === '/api/tours') {
      let body = ''
      req.on('data', chunk => {
        body += chunk
      })
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}')
          const record = {
            confirmationCode: `HLR-2026-${String(tourBookings.length + 301).padStart(4, '0')}`,
            receivedAt: new Date().toISOString(),
            ...parsed,
          }
          tourBookings.push(record)
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          })
          res.end(JSON.stringify({ ok: true, booking: record }))
        } catch {
          res.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
          res.end(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }))
        }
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
    tourBookings,
    close: () =>
      new Promise(resolveClose => {
        server.closeAllConnections()
        server.close(() => resolveClose())
      }),
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const srv = await startServer()
  console.log(`Harborline Realty server listening at ${srv.origin}`)
  console.log(`Enforcing CSP from dist/_headers (${srv.csp.length} chars)`)
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, async () => {
      await srv.close()
      process.exit(0)
    })
  }
}
