// Nightline's local server: the built site from dist/ and a small in-memory booking API.  node server.mjs [port]
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.argv[2] ?? process.env.PORT ?? 4770)
const ROOT = fileURLToPath(new URL('./dist', import.meta.url))
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.css': 'text/css' }
const SEASON = ['2027-01-11', '2027-06-26']

const CITY = { ams: 'Amsterdam', ham: 'Hamburg', cph: 'Copenhagen', par: 'Paris', muc: 'Munich', vie: 'Vienna', vce: 'Venice', rom: 'Rome', ber: 'Berlin', waw: 'Warsaw', vno: 'Vilnius', prp: 'Perpignan', bcn: 'Barcelona', prg: 'Prague', krk: 'Krakow', bud: 'Budapest' }
// each stop: station, minutes after departure from the first stop. The return train mirrors it.
const LINES = [
  { id: 'N1', name: 'The Owl', at: 1210, back: 1185, stops: [['ams', 0], ['ham', 250], ['cph', 645]] },
  { id: 'N2', name: 'The Heron', at: 1265, back: 1160, stops: [['par', 0], ['muc', 555], ['vie', 780]] },
  { id: 'N3', name: 'The Fox', at: 1180, back: 1145, stops: [['vie', 0], ['vce', 490], ['rom', 770]] },
  { id: 'N4', name: 'The Stoat', at: 1245, back: 1100, stops: [['ber', 0], ['waw', 385], ['vno', 835]] },
  { id: 'N5', name: 'The Lynx', at: 1330, back: 1290, stops: [['par', 0], ['prp', 470], ['bcn', 605]] },
  { id: 'N6', name: 'The Moth', at: 1290, back: 1250, stops: [['prg', 0], ['krk', 430], ['bud', 680]] },
]
const CABINS = { seat: ['Reclining seat', 39], couchette: ['Couchette, 6 berths', 69], 'couchette-women': ['Couchette, women only', 69], double: ['Double sleeper', 119], single: ['Single sleeper', 169], suite: ['Suite with shower', 229] }
const MEALS = { none: 'No breakfast', continental: 'Rolls, jam and coffee', warm: 'Eggs, rye and coffee', vegan: 'Porridge, fruit and tea' }

const clock = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10)
const day = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const span = m => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
const euro = n => `€${n}`
class Refusal extends Error {}
const refuse = text => { throw new Refusal(text) }

function leg(line, from, to) {
  const a = line.stops.find(s => s[0] === from), b = line.stops.find(s => s[0] === to)
  if (!a || !b || a === b) return
  const total = line.stops.at(-1)[1]
  return a[1] < b[1] ? { dep: line.at + a[1], arr: line.at + b[1] } : { dep: line.back + total - a[1], arr: line.back + total - b[1] }
}
const reach = from => [...new Set(LINES.filter(l => l.stops.some(s => s[0] === from)).flatMap(l => l.stops.map(s => s[0])))].filter(c => c !== from)
// every fifth night the train is full, so a caller meets a refusal it can recover from
const left = (id, date) => (Date.parse(date) / 864e5 + Number(id[1])) % 5 === 0 ? 0 : 4 + ((Date.parse(date) / 864e5) * 7 + Number(id[1]) * 5) % 31
const codeOf = (l, date) => `${l.id}-${date.slice(5, 7)}${date.slice(8)}`
const berthTaken = (code, n) => (code.charCodeAt(1) * 3 + Number(code.slice(3)) + n * 7) % 5 < 2

function row(l, date, from, to) {
  const t = leg(l, from, to), n = left(l.id, date), code = codeOf(l, date)
  return {
    code, name: l.name, day: day(date), dep: clock(t.dep), arr: clock(t.arr), from: CITY[from], to: CITY[to], span: span(t.arr - t.dep),
    price: n ? `from ${euro(CABINS.seat[1])}` : 'Full', left: n ? `${n} berths left` : 'No berths left, choose another night',
    pick: n ? `Choose ${code}` : `${code} is full`, url: n ? `/go/${code}` : '/results/',
  }
}

const sessions = new Map(), bookings = new Map()
const need = (s, key, text) => s[key] ?? refuse(text)

function choose(s, raw) {
  const q = need(s, 'search', 'Search for a train first, on the home page.')
  const code = String(raw ?? '').trim().toUpperCase()
  const rows = departures(s), hit = rows.find(r => r.code === code)
  if (!hit) refuse(`There is no train ${code || '(blank)'} in your results. The codes are ${rows.map(r => r.code).join(', ')}.`)
  if (hit.price === 'Full') refuse(`${code} is full. These still have berths: ${rows.filter(r => r.price !== 'Full').map(r => r.code).join(', ')}.`)
  s.trip = { ...hit, party: q.party }
  delete s.cabin; delete s.berth
}
function departures(s) {
  const q = need(s, 'search', 'Search for a train first, on the home page.')
  const out = []
  for (let i = 0; i < 7; i++) {
    const date = addDays(q.date, i)
    if (date <= SEASON[1]) for (const l of LINES) if (leg(l, q.from, q.to)) out.push(row(l, date, q.from, q.to))
  }
  return out
}
function summary(s) {
  const t = need(s, 'trip', 'No train is chosen yet. Pick one on the results page.')
  const [cabin, each] = CABINS[s.cabin?.cabin] ?? ['Not chosen yet', 0]
  const bikes = s.cabin?.bikes ?? 0, total = each * t.party + bikes * 15
  return {
    train: `${t.name}, ${t.code}`, route: `${t.from} to ${t.to}`, when: `${t.day}, ${t.dep} to ${t.arr}`, party: `${t.party} ${t.party === 1 ? 'traveller' : 'travellers'}`,
    cabin, berth: s.berth ? `Berth ${s.berth}` : 'Any berth', wake: s.cabin ? `Knock ${s.cabin.wake} min before arrival` : 'No wake-up set', bikes: bikes ? `${bikes} ${bikes === 1 ? 'bicycle' : 'bicycles'}` : 'No bicycles',
    who: s.person?.name ?? 'No name yet', email: s.person?.email ?? '', breakfast: MEALS[s.person?.breakfast] ?? 'Not chosen yet', total: total ? `Total ${euro(total)}` : 'Total not known yet',
  }
}

const GET = {
  departures: s => departures(s),
  journey: s => [summary(s)],
  problem: s => [{ text: s.problem ?? 'Nothing went wrong on your last step.' }],
  berths: s => { const t = need(s, 'trip', 'No train is chosen yet.'); return Array.from({ length: 24 }, (_, i) => ({ n: i + 1, taken: berthTaken(t.code, i + 1), mine: s.berth === i + 1 })) },
  ticket: s => [need(s, 'ticket', 'No booking has been confirmed in this browser yet.')],
  booking: s => { const b = need(s, 'found', 'Find a booking first.'); return [{ ...b, status: b.cancelled ? `Cancelled. ${b.refund} goes back to your card.` : 'Confirmed' }] },
  timetable: () => {
    const out = []
    for (let i = 0; i < 14; i++) for (const l of LINES) {
      const date = addDays(SEASON[0], i), a = l.stops[0][0], b = l.stops.at(-1)[0], t = leg(l, a, b)
      out.push({ code: codeOf(l, date), line: `${l.name}, ${day(date)}`, text: `${CITY[a]} ${clock(t.dep)} to ${CITY[b]} ${clock(t.arr)}, ${span(t.arr - t.dep)}` })
    }
    return out
  },
}
const POST = {
  search(s, b) {
    const { from, to, date } = b, party = b.party ?? 1
    if (!CITY[from] || !CITY[to]) refuse('Choose a station to leave from and one to wake up in.')
    if (from === to) refuse(`You are already in ${CITY[from]}. Choose a different place to wake up in.`)
    if (!(date >= SEASON[0] && date <= SEASON[1])) refuse('This timetable runs from 11 January to 26 June 2027. Choose a night between those dates.')
    if (!(Number.isInteger(party) && party >= 1 && party <= 6)) refuse('We can book 1 to 6 travellers at a time. For more, ask for a group quote on the Help page.')
    if (!LINES.some(l => leg(l, from, to))) refuse(`No night train runs straight from ${CITY[from]} to ${CITY[to]}. From ${CITY[from]} you can wake up in ${reach(from).map(c => CITY[c]).join(', ')}.`)
    s.search = { from, to, date, party }
    delete s.trip; delete s.cabin; delete s.berth
    return { title: `${CITY[from]} to ${CITY[to]}`, note: `${party} ${party === 1 ? 'traveller' : 'travellers'}, from ${day(date)} and the six nights after` }
  },
  choose(s, b) { choose(s, b.train); return {} },
  berth(s, b) {
    const t = need(s, 'trip', 'No train is chosen yet.'), n = b.berth
    const free = Array.from({ length: 24 }, (_, i) => i + 1).filter(i => !berthTaken(t.code, i))
    if (!free.includes(n)) refuse(`Berth ${n} is taken. Free berths: ${free.join(', ')}.`)
    s.berth = n
    return [{ berth: n }]
  },
  cabin(s, b) {
    need(s, 'trip', 'No train is chosen yet. Pick one on the results page.')
    if (!CABINS[b.cabin]) refuse(`Choose a cabin: ${Object.keys(CABINS).join(', ')}.`)
    const wake = b.wake ?? 45, bikes = b.bikes ?? 0
    if (!(wake >= 15 && wake <= 90)) refuse('The wake-up knock can be 15 to 90 minutes before arrival.')
    if (!(Number.isInteger(bikes) && bikes >= 0 && bikes <= 2)) refuse('You can bring 0, 1 or 2 bicycles.')
    s.cabin = { cabin: b.cabin, wake, bikes }
    return {}
  },
  passenger(s, b) {
    need(s, 'cabin', 'Choose a cabin first.')
    const name = String(b.name ?? '').trim(), email = String(b.email ?? '').trim()
    if (!/\S+\s+\S+/.test(name)) refuse('Give the first and last name, as they are on the passport.')
    if (!/^\S+@\S+\.\S+$/.test(email)) refuse('That email address is not complete.')
    if (!/^\d{4}-\d\d-\d\d$/.test(b.born ?? '')) refuse('Give the date of birth.')
    if (Date.parse(b.born) > Date.parse('2009-06-26')) refuse('The person who books must be 18 or older.')
    s.person = { name, email, born: b.born, breakfast: MEALS[b.breakfast] ? b.breakfast : 'continental', notes: String(b.notes ?? '').slice(0, 500) }
    return {}
  },
  confirm(s) {
    need(s, 'person', 'Fill in the passenger details first.')
    const j = summary(s), ref = 'NL' + String(bookings.size + 4101)
    s.ticket = { ref, ...j, notes: s.person.notes || 'No notes for the crew', surname: s.person.name.split(/\s+/).at(-1).toLowerCase() }
    bookings.set(ref, s.ticket)
    delete s.trip; delete s.cabin; delete s.person; delete s.berth
    return { ref }
  },
  find(s, b) {
    const ref = String(b.ref ?? '').trim().toUpperCase(), hit = bookings.get(ref)
    delete s.found
    if (!hit || hit.surname !== String(b.surname ?? '').trim().toLowerCase()) refuse(`No booking ${ref} under that last name. A reference is NL and four digits, and the last name is the one on the ticket.`)
    s.found = hit
    return { ref }
  },
  change(s, b) {
    const t = need(s, 'found', 'Find a booking first.')
    if (t.cancelled) refuse('This booking is cancelled, so breakfast cannot be changed.')
    if (!MEALS[b.breakfast]) refuse(`Breakfast is one of ${Object.keys(MEALS).join(', ')}.`)
    t.breakfast = MEALS[b.breakfast]
    return {}
  },
  cancel(s) {
    const t = need(s, 'found', 'Find a booking first.')
    if (t.cancelled) refuse('This booking is already cancelled.')
    t.cancelled = true; t.refund = t.total.replace('Total ', '')
    return {}
  },
}

async function body(req) {
  let text = ''
  for await (const c of req) { text += c; if (text.length > 2e4) refuse('That is too much text.') }
  return text
}
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost'), path = url.pathname
  const send = (status, data, type = 'application/json', extra = {}) => res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...extra }).end(data)
  let sid = /(?:^|; )nl_sid=([\w-]{36})/.exec(req.headers.cookie ?? '')?.[1]
  if (!sessions.has(sid)) {
    sid = randomUUID(); sessions.set(sid, {})
    res.setHeader('Set-Cookie', `nl_sid=${sid}; Path=/; HttpOnly; SameSite=Lax`)
  }
  const s = sessions.get(sid)
  try {
    if (path.startsWith('/api/')) {
      const table = req.method === 'POST' ? POST : GET, name = path.slice(5)
      if (!Object.hasOwn(table, name)) return send(404, '{}')
      // a JSON body cannot be sent by another site's form, so a booking cannot be forged across sites
      if (req.method === 'POST' && !/^application\/json/.test(req.headers['content-type'] ?? '')) return send(415, '{}')
      let input = {}
      if (req.method === 'POST') { try { input = JSON.parse(await body(req)) ?? {} } catch (e) { if (e instanceof Refusal) throw e; refuse('The request was not readable.') } }
      const out = table[name](s, input)
      if (req.method === 'POST') delete s.problem
      return send(200, JSON.stringify(Array.isArray(out) ? { rows: out } : out))
    }
    if (path.startsWith('/go/')) {
      try { choose(s, path.slice(4)) } catch (e) { if (!(e instanceof Refusal)) throw e; s.problem = e.message; return send(303, '', 'text/plain', { Location: '/results/' }) }
      return send(303, '', 'text/plain', { Location: '/cabin/' })
    }
    if (req.method === 'POST') { await body(req); return send(303, '', 'text/plain', { Location: '/sent/' }) }
    let file = normalize(decodeURIComponent(path))
    if (!extname(file)) {
      if (!file.endsWith('/')) return send(308, '', 'text/plain', { Location: file + '/' })
      file += 'index.html'
    }
    const data = await readFile(join(ROOT, file))
    send(200, data, TYPES[extname(file)] ?? 'application/octet-stream')
  } catch (e) {
    // a short pause, so the error box hides and shows again with the new reason
    if (req.method === 'POST') await new Promise(r => setTimeout(r, 150))
    if (e instanceof Refusal) { if (req.method === 'POST') s.problem = e.message; return send(422, JSON.stringify({ message: e.message })) }
    send(e.code === 'ENOENT' || e instanceof URIError ? 404 : 500, 'Not found', 'text/plain')
    if (e.code !== 'ENOENT' && !(e instanceof URIError)) console.error(e)
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Nightline on http://localhost:${PORT}`))
