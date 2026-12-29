// Zero-dependency local mock roastery API for Tide & Ember Roasters
// Run standalone: `node mock-api.mjs` (listens on http://localhost:4399)
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'

const BATCHES = [
  { batchId: 'B-209', coffee: 'Huila Pink Bourbon (Colombia)', roastDate: 'Thu · 12 kg', bagsLeft: '18 bags left', cupping: '89.5', status: 'In Stock' },
  { batchId: 'B-210', coffee: 'Yirgacheffe Worka Sakaro (Ethiopia)', roastDate: 'Thu · 12 kg', bagsLeft: '11 bags left', cupping: '90.2', status: 'Low Stock' },
  { batchId: 'B-211', coffee: 'Tide Line Espresso Blend', roastDate: 'Mon & Thu', bagsLeft: '42 bags left', cupping: '87.8', status: 'In Stock' },
  { batchId: 'B-212', coffee: 'Nyeri Kamwangi AA (Kenya)', roastDate: 'Tue · 12 kg', bagsLeft: '9 bags left', cupping: '91.0', status: 'Reserve' },
  { batchId: 'B-213', coffee: 'Huehuetenango El Injerto (Guatemala)', roastDate: 'Wed · 12 kg', bagsLeft: '26 bags left', cupping: '88.4', status: 'In Stock' },
]

const ALLOCATIONS = [
  { lotCode: 'LOT-09', farm: 'Finca La Palma · Huila Pink Bourbon', sacks: '14 jute sacks (980 kg)', cupping: '89.5', arrival: 'Pier 11 Vault' },
  { lotCode: 'LOT-11', farm: 'Worka Sakaro Co-op · Gedeb Natural', sacks: '9 jute sacks (540 kg)', cupping: '90.2', arrival: 'Pier 11 Vault' },
  { lotCode: 'LOT-14', farm: 'Kamwangi Factory · Kirinyaga SL28 AA', sacks: '6 GrainPro bags (360 kg)', cupping: '91.0', arrival: 'Arrived Dec 4' },
]

export function startMockApi(port = Number(process.env.PORT || 4399)) {
  const calls = []
  const inquiries = []

  const server = createServer((req, res) => {
    res.setHeader('access-control-allow-origin', '*')
    res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS')
    res.setHeader('access-control-allow-headers', 'Content-Type, Authorization')

    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      return void res.end()
    }

    const url = new URL(req.url || '/', `http://localhost:${port}`)
    const sendJson = (code, data) => {
      res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(data))
    }

    if (req.method === 'GET' && url.pathname === '/api/batches') {
      calls.push({ method: 'GET', path: url.pathname + url.search })
      return sendJson(200, { batches: BATCHES })
    }

    if (req.method === 'GET' && url.pathname === '/api/allocations') {
      calls.push({ method: 'GET', path: url.pathname + url.search })
      return sendJson(200, { allocations: ALLOCATIONS })
    }

    if (req.method === 'GET' && url.pathname === '/api/stock') {
      const origin = (url.searchParams.get('origin') || '').trim().toLowerCase()
      calls.push({ method: 'GET', path: url.pathname + url.search, origin })
      const matches = origin
        ? BATCHES.filter(b => b.coffee.toLowerCase().includes(origin))
        : BATCHES
      if (!matches.length) {
        return sendJson(404, { ok: false, query: origin, message: 'No active roast batch matches that origin.' })
      }
      return sendJson(200, { ok: true, query: origin, count: matches.length, matches })
    }

    if (req.method === 'POST' && url.pathname === '/api/wholesale') {
      let raw = ''
      req.on('data', c => (raw += c))
      req.on('end', () => {
        let body = null
        try { body = JSON.parse(raw || '{}') } catch {}
        const record = { id: `WH-${1001 + inquiries.length}`, receivedAt: new Date().toISOString(), body }
        inquiries.push(record)
        calls.push({ method: 'POST', path: url.pathname, body })
        sendJson(201, { ok: true, ...record })
      })
      return
    }

    sendJson(404, { ok: false, error: 'Not found' })
  })

  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address()
      const actualPort = typeof addr === 'object' && addr ? addr.port : port
      resolve({
        url: `http://localhost:${actualPort}`,
        port: actualPort,
        calls,
        inquiries,
        close: () => new Promise(r => { server.closeAllConnections?.(); server.close(() => r()) }),
      })
    })
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const api = await startMockApi()
  console.log(`Tide & Ember mock roastery API listening on ${api.url}`)
  console.log('Endpoints: GET /api/batches, GET /api/stock?origin=huila, POST /api/wholesale')
}
