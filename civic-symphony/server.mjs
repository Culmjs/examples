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

export async function startServer({ port = Number(process.env.PORT || 4173), host = 'localhost' } = {}) {
  const csp = await readCspHeader()
  const reservations = []
  const staticPosts = []

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${host}:${port}`)
    const pathname = url.pathname

    // Live API: Hall Status (GET /api/hall-status)
    if (req.method === 'GET' && pathname === '/api/hall-status') {
      const items =
        [
              {
                heading: "Tonight's Performance",
                summary:
                  'Opening Gala: Mahler Symphony No. 5 — Doors 6:45 PM, Downbeat 8:00 PM · Elena Rostova conducting',
                badge: 'On Schedule',
              },
              {
                heading: 'Box Office Inventory',
                summary:
                  '252 seats open across 5 tiers; Rush tickets open at 6:00 PM at Harborfront Arcade',
                badge: 'Open Now',
              },
              {
                heading: 'Auditorium Acoustics',
                summary: 'Humidity 46%, Auditorium 69°F, Aeolian-Skinner organ tuned to A=442 Hz',
                badge: 'Concert Ready',
              },
            ]
      const payload = {
        hall: 'Harbor Symphony Hall, Boston',
        updatedAt: '2026-09-18T18:15:00-04:00',
        items,
      }
      res.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      })
      res.end(JSON.stringify(payload))
      return
    }

    // Live API: Ticket Reservation Hold (POST /api/reserve)
    if (req.method === 'POST' && pathname === '/api/reserve') {
      let body = ''
      req.on('data', chunk => {
        body += chunk
      })
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}')
          const record = {
            confirmationCode: `HSH-2026-${String(reservations.length + 142).padStart(4, '0')}`,
            receivedAt: new Date().toISOString(),
            ...parsed,
          }
          reservations.push(record)
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          })
          res.end(JSON.stringify({ ok: true, reservation: record }))
        } catch {
          res.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
          res.end(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }))
        }
      })
      return
    }

    // Static form posts (e.g., newsletter preferences on /visit)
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

    // Static site files from dist/ under the built site's real CSP header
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
    reservations,
    staticPosts,
    close: () =>
      new Promise(resolveClose => {
        server.closeAllConnections()
        server.close(() => resolveClose())
      }),
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const srv = await startServer()
  console.log(`Harbor Symphony Hall server listening at ${srv.origin}`)
  console.log(`Enforcing CSP from dist/_headers (${srv.csp.length} chars)`)
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, async () => {
      await srv.close()
      process.exit(0)
    })
  }
}
