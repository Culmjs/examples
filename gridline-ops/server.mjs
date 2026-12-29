// Serves dist/ on SITE_PORT and the small depot API the pages call on API_PORT. `--fail` and `--empty` show those states.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const [SITE, API] = [+(process.env.SITE_PORT ?? 4710), +(process.env.API_PORT ?? 4711)]
const mode = process.argv.includes('--fail') ? 'fail' : process.argv.includes('--empty') ? 'empty' : 'ok'
const root = join(import.meta.dirname, 'dist')
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain', '.md': 'text/markdown' }

const events = [
  ['14:09', 'N03', 'Bus 104 plugged in at 38%', '118 kW'],
  ['14:07', 'H02', 'Bus 203 finished at 95%', '0 kW'],
  ['14:02', 'N08', 'Bus 108 left at 91%', '0 kW'],
  ['13:58', 'M01', 'Bus 302 finished at 90%', '0 kW'],
  ['13:52', 'H04', 'Lost contact during a session', 'No data'],
  ['13:49', 'N06', 'Bus 117 stopped, battery too warm', '0 kW'],
].map(([at, charger, text, kw]) => ({ at, charger, text, kw }))

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))
  const file = join(root, path.endsWith('/') ? path + 'index.html' : extname(path) ? path : path + '/index.html')
  if (!file.startsWith(root)) return res.writeHead(403).end()
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body)
  } catch {
    res.writeHead(404).end('Not found')
  }
}).listen(SITE, '127.0.0.1')

createServer((req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://x')
  const head = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'content-type': 'application/json' }
  if (req.method === 'OPTIONS') return res.writeHead(204, head).end()
  req.resume()
  const send = (code, body) => setTimeout(() => res.writeHead(code, head).end(JSON.stringify(body)), 350)
  if (mode === 'fail') return send(503, { error: 'gateway' })
  if (pathname === '/telemetry') return send(200, mode === 'empty' ? { events: [], note: 'No charger events yet today' } : { events, note: 'Six events since 13:45' })
  if (req.method === 'POST' && ['/windows', '/settings'].includes(pathname)) return send(200, { ok: true })
  send(404, { error: 'unknown' })
}).listen(API, 'localhost')
console.log(`Gridline on http://127.0.0.1:${SITE}, depot API on http://localhost:${API} (${mode})`)
