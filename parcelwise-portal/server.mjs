// Parcelwise backend: serves dist/ with the policy headers the build wrote, and the JSON the live parts read and send.
// PORT (default 6180).
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DIST = process.env.DIST || join(ROOT, 'dist')
const PORT = Number(process.env.PORT || 6180)
const RATES = JSON.parse(readFileSync(join(ROOT, 'assets/rates.json'), 'utf8'))
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8' }

const STAGES = [
  ['Label created', 'The sender has booked this parcel. We have not received it yet.'],
  ['Collected', 'We have the parcel. It is on its way to the sorting hub.'],
  ['At the hub', 'Sorted and waiting for a van to your area.'],
  ['Out for delivery', 'It is on the van and will be with you today.'],
  ['Delivered', 'Handed over. Tell us if you cannot find it.'],
]
const seed = () => ({
  parcels: {
    'PW-4471-2085': { stage: 2, late: true, from: 'Fenwick & Lowe, Leeds', to: 'Flat 3, 18 Tanner Row, York', service: 'Parcelwise 48', weight: '2.4 kg', eta: 'Tuesday 22 December', revised: 'Thursday 24 December, by 6 pm' },
    'PW-9026-7713': { stage: 3, late: false, from: 'Oxbow Cycles, Bristol', to: 'Flat 3, 18 Tanner Row, York', service: 'Parcelwise 24', weight: '1.1 kg', eta: 'Today, 1:40 pm to 2:40 pm', revised: '' },
    'PW-3308-1194': { stage: 4, late: false, from: 'Marlow Paper Co., Norwich', to: 'Flat 3, 18 Tanner Row, York', service: 'Parcelwise 48', weight: '0.8 kg', eta: 'Delivered Friday 18 December, 11:06 am', revised: '' },
  },
  prefs: { place: 'door', notify: 'text', note: 'Side gate, code 4417', weekends: true, neighbour: false },
  holds: [], returns: [], messages: [], log: [],
})
let db = seed()

const SCANS = [
  ['Mon 21 Dec, 09:12', 'Leeds', 'Label printed by the sender'],
  ['Mon 21 Dec, 16:40', 'Leeds South depot', 'Collected from the sender'],
  ['Tue 22 Dec, 02:18', 'Wakefield hub', 'Sorted, then held: the York trailer was full'],
  ['Wed 23 Dec, 07:05', 'York depot', 'Loaded on van 14'],
  ['Wed 23 Dec, 13:52', 'York', 'Delivered to the front door'],
]
const clean = n => {
  const d = String(n ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^PW/, '')
  return `PW-${d.slice(0, 4)}-${d.slice(4)}`
}
const track = number => {
  const id = clean(number), p = db.parcels[id]
  if (!p) return null
  const [status, detail] = STAGES[p.stage]
  const late = p.late && p.stage < 4
  return {
    number: id, stage: String(p.stage + 1), status, detail, late: late ? 'late' : 'ontime',
    eta: late ? p.revised : p.eta, promised: p.eta, from: p.from, to: p.to, service: p.service, weight: p.weight,
    checked: new Date().toLocaleTimeString('en-GB'),
    answer: [{ line: `${id} is ${status.toLowerCase()}${late ? ' and running late' : ''}. ${detail}` }, { line: `${late ? `Promised ${p.eta}. Now expected ${p.revised}` : `Expected: ${p.eta}`}.` }],
    facts: [['From', p.from], ['To', p.to], ['Service', p.service], ['Weight', p.weight], ['Promised', p.eta]].map(([what, now]) => ({ what, now })),
    scans: SCANS.slice(0, p.stage + 1).reverse().map(([time, place, what]) => ({ time, place, what })),
  }
}
const cost = ({ method, weight, reason }) => {
  const m = RATES.methods[method]
  const kg = Number(weight)
  if (!m || !(kg > 0) || kg > RATES.maxKg) return null
  return RATES.freeReasons.includes(reason) ? 0 : Math.round((m.base + m.perKg * Math.ceil(kg)) * 100) / 100
}
const money = n => RATES.currency + n.toFixed(2)
const PLACE = { door: 'Front door', safe: 'Safe place', shop: 'ParcelShop', neighbour: 'A neighbour' }
const NOTIFY = { text: 'Text message', email: 'Email', none: 'No messages' }

const api = {
  'GET /api/track': q => track(q.number),
  'GET /api/parcels': () => ({ rows: Object.keys(db.parcels).map(n => { const t = track(n); return { number: n, from: t.from, status: t.status + (t.late === 'late' ? ', running late' : ''), eta: t.eta, url: `/track/?n=${n}` } }) }),
  'POST /api/returns': b => {
    const c = cost(b), p = db.parcels[clean(b.number)]
    if (!p || c === null) return null
    const r = { id: `RT-${7300 + db.returns.length + 1}`, parcel: clean(b.number), reason: b.reason, method: b.method, cost: money(c), how: RATES.methods[b.method].label, email: b.email }
    db.returns.push(r)
    return r
  },
  'GET /api/return': q => {
    const r = db.returns.find(r => r.id === q.id)
    return r ? { rows: [{ line: `Return ${r.id} for ${r.parcel}` }, { line: `${r.how}, label cost ${r.cost}` }, { line: `Sent to ${r.email}. Use it within 14 days.` }] } : null
  },
  'POST /api/redirect': b => {
    const p = db.parcels[clean(b.number)]
    return p && p.stage < 3 && PLACE[b.place] ? ((p.to = `${PLACE[b.place]}, York`), { ok: true }) : null
  },
  'GET /api/preferences': () => ({ rows: [
    { what: 'If I am out', now: PLACE[db.prefs.place] }, { what: 'Tell me by', now: NOTIFY[db.prefs.notify] }, { what: 'Note for the driver', now: db.prefs.note || 'None' },
    { what: 'Weekend delivery', now: db.prefs.weekends ? 'On' : 'Off' }, { what: 'Neighbours may sign', now: db.prefs.neighbour ? 'On' : 'Off' },
  ] }),
  'POST /api/preferences': b => {
    if (b.place && !PLACE[b.place] || b.notify && !NOTIFY[b.notify]) return null
    for (const k of ['place', 'notify']) if (b[k]) db.prefs[k] = b[k]
    if (typeof b.note === 'string' && b.note) db.prefs.note = b.note.slice(0, 200)
    for (const k of ['weekends', 'neighbour']) if (typeof b[k] === 'boolean') db.prefs[k] = b[k]
    return { saved: new Date().toLocaleTimeString('en-GB'), stamp: String(Date.now()) }
  },
  'POST /api/hold': b => (/^\d{4}-\d\d-\d\d$/.test(b.from) && b.to >= b.from ? (db.holds.push({ from: b.from, to: b.to }), { text: `Held from ${b.from} to ${b.to}` }) : null),
}

const headers = readFileSync(join(DIST, '_headers'), 'utf8').split('\n').reduce((rules, l) => {
  if (/^\S/.test(l)) rules.push([l.trim(), []])
  else if (l.trim()) { const i = l.indexOf(':'); rules.at(-1)[1].push([l.slice(0, i).trim(), l.slice(i + 1).trim()]) }
  return rules
}, [])
const matches = (rule, path) => rule === path || (rule.endsWith('*') && path.startsWith(rule.slice(0, -1)))
const body = async req => { let s = ''; for await (const c of req) if ((s += c).length > 1e5) throw new Error('too large'); return s }

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost'), path = url.pathname
  const json = (code, v) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(v))
  try {
    if (path.startsWith('/api/')) {
      const fn = api[`${req.method} ${path}`]
      if (!fn) return json(404, { error: 'No such address' })
      const input = req.method === 'POST' ? JSON.parse((await body(req)) || '{}') : Object.fromEntries(url.searchParams)
      db.log.push({ at: `${req.method} ${path}`, input })
      await new Promise(r => setTimeout(r, Number(process.env.DELAY ?? 350)))
      const out = fn(input)
      return out ? json(200, out) : json(req.method === 'GET' ? 404 : 422, { error: 'We could not use that' })
    }
    if (req.method === 'POST') { // the static help form
      const m = Object.fromEntries(new URLSearchParams(await body(req)))
      db.log.push({ at: `POST ${path}`, input: m })
      db.messages.push(m)
      return res.writeHead(303, { location: '/help/#sent' }).end()
    }
    let file = normalize(join(DIST, decodeURIComponent(path)))
    if (!file.startsWith(DIST)) return res.writeHead(403).end()
    if (!extname(file)) {
      if (!path.endsWith('/')) return res.writeHead(301, { location: path + '/' + url.search }).end()
      file = join(file, 'index.html')
    }
    const data = await readFile(file)
    const h = { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' }
    for (const [rule, list] of headers) if (matches(rule, path)) for (const [k, v] of list) h[k.toLowerCase()] = v
    res.writeHead(200, h).end(data)
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'EISDIR') return res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found')
    json(e instanceof SyntaxError ? 400 : 500, { error: 'Request failed' })
  }
}).listen(PORT, 'localhost', () => console.log(`Parcelwise on http://localhost:${PORT}`))
