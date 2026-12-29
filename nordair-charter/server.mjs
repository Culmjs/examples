import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DIST = join(ROOT, 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
}

const DEPARTURES = [
  {
    flight: 'NA-104',
    sector: 'skargard',
    sectorLabel: 'Stockholm Skärgård',
    destination: 'Sandhamn (ES-SDH)',
    aircraft: 'DHC-2 SE-KNA',
    etd: '08:40',
    dock: 'Dock 01',
    status: 'BOARDING',
  },
  {
    flight: 'NA-108',
    sector: 'skargard',
    sectorLabel: 'Stockholm Skärgård',
    destination: 'Utö West Basin (ES-UTO)',
    aircraft: 'DHC-2 SE-KNA',
    etd: '09:25',
    dock: 'Dock 02',
    status: 'ON TIME',
  },
  {
    flight: 'NA-112',
    sector: 'skargard',
    sectorLabel: 'Stockholm Skärgård',
    destination: 'Nynäshamn & Vaxholm',
    aircraft: 'C208A SE-NDR',
    etd: '10:10',
    dock: 'Dock 01',
    status: 'ON TIME',
  },
  {
    flight: 'NA-206',
    sector: 'aland',
    sectorLabel: 'Åland Archipelago',
    destination: 'Mariehamn, Åland (EFMA)',
    aircraft: 'C208A SE-NDR',
    etd: '10:45',
    dock: 'Dock 03',
    status: 'GATE OPEN',
  },
  {
    flight: 'NA-214',
    sector: 'aland',
    sectorLabel: 'Åland Archipelago',
    destination: 'Kökar & Korpo (EF-KOK)',
    aircraft: 'DHC-2 SE-KNA',
    etd: '12:15',
    dock: 'Dock 02',
    status: 'ON TIME',
  },
  {
    flight: 'NA-402',
    sector: 'baltic',
    sectorLabel: 'Baltic Crossing',
    destination: 'Rīga Waterdrome (EVRA-W)',
    aircraft: 'DHC-6 SE-NAB',
    etd: '13:30',
    dock: 'Pier B',
    status: 'FLIGHT PLAN FILED',
  },
  {
    flight: 'NA-410',
    sector: 'baltic',
    sectorLabel: 'Baltic Crossing',
    destination: 'Gdańsk Bay & Klaipėda',
    aircraft: 'DHC-6 SE-NAB',
    etd: '15:00',
    dock: 'Pier B',
    status: 'SCHEDULED',
  },
]

const METAR_STATIONS = [
  {
    station: 'ESSB · Stockholm Bromma / Nybroviken',
    metar: 'ESSB 120750Z 24009KT 9999 FEW038 04/M01 Q1018 NOSIG',
    wind: 'Wind 240° 09 kt',
    seaState: 'Sea state 1 (0.2 m ripple)',
    visibility: 'Vis 10+ km CAVOK',
  },
  {
    station: 'ES-SDH · Sandhamn Outer Skärgård',
    metar: 'ESSD 120750Z 25011KT 9999 SCT042 03/M01 Q1018',
    wind: 'Wind 250° 11 kt',
    seaState: 'Sea state 2 (0.3 m chop)',
    visibility: 'Vis 10+ km',
  },
  {
    station: 'EFMA · Mariehamn, Åland',
    metar: 'EFMA 120750Z 24512KT 9999 FEW040 03/00 Q1017 NOSIG',
    wind: 'Wind 245° 12 kt',
    seaState: 'Sea state 2 (0.4 m Västerhamn)',
    visibility: 'Vis 10+ km',
  },
  {
    station: 'EVRA · Rīga Waterdrome (Daugava)',
    metar: 'EVRA 120750Z 22008KT 9999 SCT035 05/01 Q1016 NOSIG',
    wind: 'Wind 220° 08 kt',
    seaState: 'River calm (0.1 m)',
    visibility: 'Vis 10+ km',
  },
]

const VALID_ROUTES = new Set(['sandhamn', 'vaxholm', 'uto', 'mariehamn', 'kokar', 'riga', 'gdansk'])
const VALID_AIRCRAFT = new Set(['', 'dhc2-beaver', 'c208-caravan', 'dhc6-twin-otter'])

async function readCspFromHeaders() {
  try {
    const raw = await readFile(join(DIST, '_headers'), 'utf8')
    const line = raw.split(/\r?\n/).find(l => l.trim().startsWith('Content-Security-Policy:'))
    return line ? line.replace(/^\s*Content-Security-Policy:\s*/i, '').trim() : ''
  } catch {
    return ''
  }
}

export async function startServer({ port = 4185, host = 'localhost' } = {}) {
  const csp = await readCspFromHeaders()
  const requests = []
  const charters = []

  const sendJson = (res, status, data) => {
    const body = JSON.stringify(data)
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    })
    res.end(body)
  }

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${host}:${port}`)
    const { pathname } = url

    if (pathname === '/api/departures' && req.method === 'GET') {
      const sector = (url.searchParams.get('sector') || 'all').toLowerCase()
      requests.push({ method: 'GET', path: pathname, sector })
      const flights =
        sector === 'all' || !sector
          ? DEPARTURES
          : DEPARTURES.filter(f => f.sector === sector)
      return sendJson(res, 200, { sector, updatedAt: new Date().toISOString(), flights })
    }

    if (pathname === '/api/metar' && req.method === 'GET') {
      requests.push({ method: 'GET', path: pathname })
      return sendJson(res, 200, { issuedAt: new Date().toISOString(), stations: METAR_STATIONS })
    }

    if (pathname === '/api/charter' && req.method === 'POST') {
      let raw = ''
      for await (const chunk of req) raw += chunk.toString('utf8')
      let body
      try {
        body = JSON.parse(raw)
      } catch {
        return sendJson(res, 400, { ok: false, error: 'Malformed JSON body' })
      }
      requests.push({ method: 'POST', path: pathname, body })

      const pax = Number(body.passengers)
      const lug = Number(body.luggageKg)
      const fuel = Number(body.fuelFactor)
      const tail = Number(body.tailRef)
      const dateStr = String(body.departureDate || '')
      const aircraft = body.aircraft == null ? '' : String(body.aircraft)

      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && dateStr >= '2026-12-15' && dateStr <= '2027-06-30'
      const validLug = Number.isFinite(lug) && Math.abs(Math.round(lug * 2) - lug * 2) < 1e-6
      const validFuel = Number.isFinite(fuel) && Math.abs(Math.round(fuel * 10) - fuel * 10) < 1e-6
      const validPax = Number.isInteger(pax) && pax >= 1 && pax <= 6
      const validTail = Number.isInteger(tail) && tail >= 100 && tail <= 9999

      if (
        !body.passengerName ||
        !body.contactEmail ||
        !VALID_ROUTES.has(body.route) ||
        !VALID_AIRCRAFT.has(aircraft) ||
        !validDate ||
        !validLug ||
        !validFuel ||
        !validPax ||
        !validTail
      ) {
        return sendJson(res, 400, { ok: false, error: 'Invalid charter dispatch parameters' })
      }

      const charterRef = `NA-${dateStr.slice(0, 4)}-${tail}-${String(charters.length + 1).padStart(2, '0')}`
      const record = {
        charterRef,
        passengerName: String(body.passengerName),
        contactEmail: String(body.contactEmail),
        route: body.route,
        aircraft: aircraft || 'dispatch-assigned',
        departureDate: dateStr,
        luggageKg: lug,
        fuelFactor: fuel,
        passengers: pax,
        tailRef: tail,
        filedAt: new Date().toISOString(),
      }
      charters.push(record)
      return sendJson(res, 201, { ok: true, ...record })
    }

    if (pathname === '/api/charters' && req.method === 'GET') {
      return sendJson(res, 200, { charters })
    }

    // Serve static files from dist/
    let rel = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '')
    if (rel.endsWith('/')) rel += 'index.html'
    let full = join(DIST, rel)
    let buf
    try {
      buf = await readFile(full)
    } catch {
      try {
        full = join(DIST, rel, 'index.html')
        buf = await readFile(full)
      } catch {
        console.warn(`[404] ${req.method} ${pathname}`)
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
        res.end('Not found')
        return
      }
    }

    const ext = extname(full).toLowerCase()
    const headers = {
      'content-type': MIME[ext] || 'application/octet-stream',
      'x-content-type-options': 'nosniff',
    }
    if (ext === '.html' && csp) headers['content-security-policy'] = csp
    res.writeHead(200, headers)
    res.end(buf)
  })

  await new Promise((ok, fail) => {
    server.once('error', fail)
    server.listen(port, host, ok)
  })

  const actualPort = server.address().port
  return {
    origin: `http://${host}:${actualPort}`,
    csp,
    requests,
    charters,
    close: () => new Promise(resolve => server.close(() => resolve())),
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 4185)
  const srv = await startServer({ port })
  console.log(`NordAir Charter server listening at ${srv.origin} (serving dist/ + /api/*)`)
}
