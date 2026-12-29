// Halyard demo backend and static host.  node server.mjs [port, default 6140]
// Serves dist/ and a small JSON API; the data is seeded, so every start shows the same board.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist')
const port = Number(process.argv[2] ?? 6140)

let seed = 7
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
const pick = (list) => list[Math.floor(rnd() * list.length)]
const lanes = [
  ['Rotterdam', 'Duisburg'], ['Antwerp', 'Lyon'], ['Hamburg', 'Prague'], ['Felixstowe', 'Leeds'], ['Gdansk', 'Warsaw'],
  ['Genoa', 'Basel'], ['Le Havre', 'Paris'], ['Rotterdam', 'Milan'], ['Hamburg', 'Vienna'], ['Antwerp', 'Cologne'],
]
const carriers = ['HLY-Road 12', 'HLY-Road 27', 'HLY-Road 31', 'Rail Shuttle 4', 'Rail Shuttle 9', 'Barge Meuse', 'Barge Elbe']
const cargo = ['Chilled produce', 'Machine parts', 'Paper reels', 'Pharma, 2 to 8 C', 'Steel coil', 'Consumer goods', 'Ceramic tile', 'Resin pellets']
const statusOf = () => { const r = rnd(); return r < 0.62 ? 'On time' : r < 0.8 ? 'At risk' : r < 0.9 ? 'Delayed' : 'Delivered' }
const day = 86400000
const start = Date.UTC(2026, 11, 23, 6)
const shipments = Array.from({ length: 180 }, (_, i) => {
  const [from, to] = pick(lanes)
  const status = statusOf()
  const eta = new Date(start + rnd() * 5 * day)
  const late = status === 'Delayed' ? 40 + Math.floor(rnd() * 300) : status === 'At risk' ? 10 + Math.floor(rnd() * 30) : 0
  return {
    id: `HLY-${4801 + i}`, dot: `/assets/dot-${{ 'On time': 'ok', 'At risk': 'warn', Delayed: 'bad', Delivered: 'done' }[status]}.svg`, from, to, status, carrier: pick(carriers), cargo: pick(cargo),
    weight: `${(4 + rnd() * 22).toFixed(1)} t`, eta: eta.toISOString().slice(5, 16).replace('T', ' '),
    delay: late ? `+${late} min` : '0 min', late,
    progress: status === 'Delivered' ? '100%' : `${10 + Math.floor(rnd() * 85)}%`,
    temp: `${(2 + rnd() * 5).toFixed(1)} C`, note: late ? pick(['Border queue at Venlo', 'Driver hours reached', 'Berth not ready', 'Reefer alarm, checked']) : 'No exceptions recorded',
  }
})
const kinds = [
  ['Critical', 'Reefer 7731 above 8 C for 12 minutes'], ['Warning', 'Barge Elbe held at lock Geesthacht'], ['Warning', 'Driver hours limit in 40 minutes, HLY-Road 27'],
  ['Info', 'Gate slot confirmed at Duisburg DIT'], ['Critical', 'Seal mismatch on HLY-4822'], ['Info', 'Rail Shuttle 9 departed Hamburg'],
  ['Warning', 'ETA moved by 35 minutes, HLY-4840'], ['Info', 'Customs release received, HLY-4817'],
]
const alerts = kinds.map(([severity, text], i) => ({ id: `A-${310 - i}`, severity, text, at: `06:${String(52 - i * 6).padStart(2, '0')}` }))
let settings = 0

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.md': 'text/markdown', '.txt': 'text/plain' }
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS' }
const api = {
  shipments(q) {
    const word = (q.get('q') ?? '').trim().toLowerCase()
    const status = q.get('status') ?? 'all'
    const sort = q.get('sort') ?? 'eta'
    const page = Math.max(1, Number(q.get('page')) || 1) - 1
    const rows = shipments
      .filter((s) => (status === 'all' || s.status.toLowerCase().replace(' ', '') === status) && (!word || `${s.id} ${s.from} ${s.to} ${s.carrier} ${s.cargo}`.toLowerCase().includes(word)))
      .sort((a, b) => (sort === 'delay' ? b.late - a.late : String(a[sort]).localeCompare(String(b[sort]))))
    return { total: rows.length, rows: rows.slice(page * 25, page * 25 + 25) }
  },
  shipment: (q) => ({ rows: shipments.filter((s) => s.id === q.get('id')) }),
  alerts: (q) => ({ rows: alerts.filter((a) => ['all', '', null].includes(q.get('severity')) || a.severity === q.get('severity')) }),
}
createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`)
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', ...cors }); res.end(body) }
  if (req.method === 'OPTIONS') return send(204, '')
  const name = url.pathname.startsWith('/api/') ? url.pathname.slice(5) : ''
  await new Promise((r) => setTimeout(r, name ? 350 : 0)) // long enough to see a loader
  if (req.method === 'POST') {
    let body = ''
    for await (const chunk of req) if ((body += chunk).length > 10000) return send(413, '{"error":"too large"}')
    let data
    try { data = JSON.parse(body) } catch { return send(400, '{"error":"not JSON"}') }
    if (name === 'incident') {
      if (typeof data?.text !== 'string' || !data.text.trim()) return send(422, '{"error":"text is required"}')
      const severity = ['Critical', 'Warning', 'Info'].includes(data.severity) ? data.severity : 'Info'
      const row = { id: `A-${311 + alerts.length - kinds.length}`, severity, text: data.text.slice(0, 200), at: new Date().toISOString().slice(11, 16) }
      alerts.unshift(row)
      return send(200, JSON.stringify({ ref: row.id, got: data }))
    }
    if (name === 'settings') return send(200, JSON.stringify({ saved: ++settings, got: data }))
    return send(404, '{"error":"no such address"}')
  }
  if (Object.hasOwn(api, name)) return send(200, JSON.stringify(api[name](url.searchParams)))
  let path = normalize(decodeURIComponent(url.pathname))
  if (path.endsWith('/')) path += 'index.html'
  for (const p of [path, `${path}/index.html`])
    try { return send(200, await readFile(join(root, p)), types[extname(p)]) } catch {}
  send(404, 'Not found', 'text/plain')
}).listen(port, '127.0.0.1', () => console.log(`Halyard on http://localhost:${port}`))
