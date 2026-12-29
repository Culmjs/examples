// Saltmarsh's whole backend: the built site from dist/, a small JSON API and the two static form addresses, on one origin. In memory only.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = +(process.env.PORT ?? 6170)
const DIST = join(fileURLToPath(new URL('.', import.meta.url)), 'dist')
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' }
const HOUSES = {
  'lamp-room': { name: 'The Lamp Room', times: ['18.00', '20.30'], most: 6 },
  'lamp-counter': { name: 'The Lamp Room, the counter', times: ['18.00', '20.30'], most: 2 },
  rye: { name: 'Samphire & Rye', times: ['12.30', '14.15', '18.00', '20.30'], most: 9 },
  eel: { name: 'The Eel House', times: ['12.30', '14.15'], most: 8 },
}
const FIRST = '2026-12-29', LAST = '2027-03-31'
const bookings = new Map()
let next = 1042

const weekday = d => new Date(d + 'T12:00Z').getUTCDay()
const say = d => new Date(d + 'T12:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const isDay = d => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d)
/** Seats left at one sitting: a fixed pattern of what is already sold, less what this process has booked. */
function left(house, date, time) {
  const h = HOUSES[house]
  if (!h.times.includes(time) || weekday(date) === 1) return 0
  const sold = ([...(house + date + time)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) % 4) * 3
  const ours = [...bookings.values()].filter(b => b.house === house && b.date === date && b.sitting === time).reduce((n, b) => n + b.guests, 0)
  return Math.max(0, h.most - sold - ours)
}
function openDays(n) {
  const out = []
  for (let t = Date.parse(FIRST); out.length < n; t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); if (weekday(d) !== 1) out.push(d) }
  return out
}
function book(b) {
  const h = Object.hasOwn(HOUSES, b?.house) ? HOUSES[b.house] : undefined
  if (!h) return 'Choose one of our houses.'
  if (typeof b.date !== 'string' || !isDay(b.date) || b.date < FIRST || b.date > LAST) return `The book is open from ${say(FIRST)} to ${say(LAST)}.`
  if (weekday(b.date) === 1) return 'We are closed on Mondays.'
  if (!h.times.includes(b.sitting)) return `${h.name} has no ${b.sitting} sitting.`
  if (!Number.isInteger(b.guests) || b.guests < 1 || b.guests > h.most) return `${h.name} seats up to ${h.most} at one table.`
  if (left(b.house, b.date, b.sitting) < b.guests) return 'That sitting is full.'
  if (typeof b.name !== 'string' || !b.name.trim() || b.name.length > 200) return 'Give a name for the table.'
  if (typeof b.email !== 'string' || !/^\S+@\S+\.\S+$/.test(b.email) || b.email.length > 200) return 'Give an email address.'
}
const line = b => `${b.ref}: ${HOUSES[b.house].name}, ${say(b.date)}, ${b.sitting.replace('.', ':')}, table for ${b.guests}, in the name of ${b.name}.`

const json = (res, status, body) => res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(body))
const read = req => new Promise((ok, no) => { let s = ''; req.on('data', d => { s += d; if (s.length > 2e4) { no(Error('too long')); req.destroy() } }).on('end', () => ok(s)).on('error', no) })

const headers = (await readFile(join(DIST, '_headers'), 'utf8')).match(/Content-Security-Policy: (.*)/)?.[1]

createServer(async (req, res) => {
  try {
    const { pathname, searchParams } = new URL(req.url, 'http://x')
    const path = pathname.replace(/\/$/, '') || '/'
    if (req.method === 'POST') {
      const body = await read(req)
      if (path === '/api/book') {
        let b; try { b = JSON.parse(body) } catch { return json(res, 400, { message: 'Not JSON.' }) }
        const why = book(b)
        if (why) return json(res, 409, { message: why })
        const kept = { ref: `SM-${next++}`, house: b.house, date: b.date, sitting: b.sitting, guests: b.guests, seat: b.seat, name: b.name.trim(), email: b.email, notes: b.notes }
        bookings.set(kept.ref, kept)
        return json(res, 200, { ref: kept.ref })
      }
      if (path === '/private-dining' || path === '/gift-cards') {
        const f = Object.fromEntries(new URLSearchParams(body))
        // the trap field: a bot is thanked and dropped. A real desk would mail the rest on.
        if (!f.website && (!f.name || !f.email)) return res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }).end('A name and an email are needed.')
        return res.writeHead(303, { Location: '/thanks' }).end()
      }
      return res.writeHead(404).end()
    }
    if (path === '/api/availability')
      return json(res, 200, { rows: openDays(10).flatMap(d => {
        const free = Object.entries(HOUSES).map(([id, h]) => { const t = h.times.filter(x => left(id, d, x)); return t.length ? `${h.name} ${t.map(x => `${x.replace('.', ':')} (up to ${left(id, d, x)})`).join(', ')}` : '' }).filter(Boolean)
        return free.length ? [{ line: `${say(d)}: ${free.join('; ')}.` }] : []
      }) })
    // a reference is the only key a guest holds here; a real desk would also ask for the email
    if (path === '/api/booking') { const b = bookings.get(searchParams.get('ref')); return json(res, 200, { rows: b ? [{ line: line(b) }] : [] }) }
    let file = normalize(join(DIST, decodeURIComponent(path)))
    if (file !== DIST && !file.startsWith(DIST + sep)) return res.writeHead(404).end()
    if (!extname(file)) file = join(file, 'index.html')
    const data = await readFile(file).catch(() => null)
    if (!data) return res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found')
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Content-Security-Policy': headers }).end(data)
  } catch { if (!res.headersSent) res.writeHead(400).end() }
}).listen(PORT, '127.0.0.1', () => console.log(`Saltmarsh on http://localhost:${PORT}`))
