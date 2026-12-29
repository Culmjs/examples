import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DEFAULT_DIST = join(ROOT, 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
}

const SEASONAL_DATA = {
  summer: {
    factor: 1.15,
    windows: {
      skygge: 'Jul 12 – Jul 28',
      varde: 'Jul 04 – Jul 19',
      lyng: 'Aug 02 – Aug 16',
      bre: 'Jul 18 – Aug 04',
      mose: 'Jul 09 – Jul 25',
      nord: 'Aug 05 – Aug 22',
    },
  },
  autumn: {
    factor: 1.0,
    windows: {
      skygge: 'Sep 14 – Oct 08',
      varde: 'Sep 20 – Oct 12',
      lyng: 'Sep 11 – Oct 02',
      bre: 'Oct 01 – Oct 19',
      mose: 'Sep 16 – Oct 14',
      nord: 'Oct 04 – Oct 24',
    },
  },
  winter: {
    factor: 0.92,
    windows: {
      skygge: 'Dec 10 – Jan 18',
      varde: 'Dec 06 – Jan 24',
      lyng: 'Jan 08 – Feb 14',
      bre: 'Dec 15 – Feb 02',
      mose: 'Jan 04 – Feb 19',
      nord: 'Dec 18 – Jan 29',
    },
  },
  spring: {
    factor: 0.96,
    windows: {
      skygge: 'Apr 06 – May 12',
      varde: 'Apr 14 – May 18',
      lyng: 'Apr 20 – May 26',
      bre: 'May 01 – May 28',
      mose: 'Apr 10 – May 15',
      nord: 'Apr 24 – May 30',
    },
  },
}

function initialInventory() {
  return [
    { slug: 'skygge', cabin: 'Skygge Pavilion', region: 'Sognefjord', baseNok: 4200, maxGuests: 4, nightsLeft: 6 },
    { slug: 'varde', cabin: 'Varde Lookout', region: 'Aurland Highland', baseNok: 3600, maxGuests: 3, nightsLeft: 9 },
    { slug: 'lyng', cabin: 'Lyng Boathouse', region: 'Hardangerfjord', baseNok: 4800, maxGuests: 4, nightsLeft: 4 },
    { slug: 'bre', cabin: 'Bre Studio', region: 'Geiranger Ridge', baseNok: 5200, maxGuests: 4, nightsLeft: 5 },
    { slug: 'mose', cabin: 'Mose Sanctuary', region: 'Naeroyfjord Woods', baseNok: 3900, maxGuests: 3, nightsLeft: 8 },
    { slug: 'nord', cabin: 'Nord Fjordhouse', region: 'Luster Glacier', baseNok: 5600, maxGuests: 6, nightsLeft: 7 },
  ]
}

async function readCspHeader(distDir) {
  try {
    const raw = await readFile(join(distDir, '_headers'), 'utf8')
    const match = /Content-Security-Policy:\s*(.+)/.exec(raw)
    return match ? match[1].trim() : ''
  } catch {
    return ''
  }
}

async function readBody(req) {
  let raw = ''
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 64_000) throw new Error('Payload too large')
  }
  return raw
}

export async function startServer({ port = Number(process.env.PORT || 4173), host = 'localhost', distDir = DEFAULT_DIST } = {}) {
  const csp = await readCspHeader(distDir)
  const inventory = initialInventory()
  const reservations = []
  const requests = []

  const json = (res, status, data) => {
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'Content-Type, Authorization',
    })
    res.end(JSON.stringify(data))
  }

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${host}:${port}`)
    const pathname = url.pathname

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET, POST, OPTIONS',
        'access-control-allow-headers': 'Content-Type, Authorization',
      })
      return res.end()
    }

    // Live JSON endpoints
    if (pathname === '/api/weather' && req.method === 'GET') {
      requests.push({ method: 'GET', path: pathname, query: Object.fromEntries(url.searchParams) })
      return json(res, 200, {
        station: 'Flåm Private Pier · 61.0742° N',
        updatedAt: new Date().toISOString(),
        readings: [
          { metric: 'Air Temperature', reading: '8.4 °C', detail: 'Crisp fjord breeze · 64% humidity' },
          { metric: 'Fjord Water', reading: '7.1 °C', detail: 'Glacial clarity · Plunge pier open' },
          { metric: 'Wind & Drift', reading: '2.6 m/s E', detail: 'Glassy surface · Ferry on schedule' },
          { metric: 'Cedar Sauna', reading: '84 °C', detail: 'Birch fired · Ready for evening dip' },
        ],
      })
    }

    if (pathname === '/api/availability' && req.method === 'GET') {
      const seasonRaw = (url.searchParams.get('season') || 'summer').toLowerCase().trim()
      const season = SEASONAL_DATA[seasonRaw] ? seasonRaw : 'summer'
      const guestsParam = Number(url.searchParams.get('guests') || 0)
      requests.push({ method: 'GET', path: pathname, season, guests: guestsParam || undefined })
      const cfg = SEASONAL_DATA[season]
      const cabins = inventory
        .filter(c => !guestsParam || c.maxGuests >= guestsParam)
        .map(c => {
          const nightly = Math.round((c.baseNok * cfg.factor) / 50) * 50
          return {
            slug: c.slug,
            cabin: c.cabin,
            region: `${c.region} · ${season.toUpperCase()}`,
            status: c.nightsLeft > 2 ? 'Available' : c.nightsLeft > 0 ? 'Limited' : 'Waitlist',
            rateLabel: `NOK ${nightly.toLocaleString('en-US')}/night`,
            openWindow: cfg.windows[c.slug],
            nightsLeft: `${c.nightsLeft} nights open`,
          }
        })
      return json(res, 200, { season, guests: guestsParam || 2, updatedAt: new Date().toISOString(), cabins })
    }

    if (pathname === '/api/reserve' && req.method === 'POST') {
      try {
        const payload = JSON.parse(await readBody(req))
        requests.push({ method: 'POST', path: pathname, body: payload })
        const guestName = String(payload.guestName || '').trim()
        const guestEmail = String(payload.guestEmail || '').trim()
        const cabinSlug = String(payload.cabin || '').toLowerCase().trim()
        const checkIn = String(payload.checkIn || '').trim()
        const nights = Number(payload.nights)
        const guests = Number(payload.guests)
        const item = inventory.find(c => c.slug === cabinSlug)
        if (!guestName || !guestEmail.includes('@') || !item || !checkIn || !Number.isFinite(nights) || nights < 1 || !Number.isFinite(guests) || guests < 1) {
          return json(res, 400, { ok: false, error: 'Invalid reservation parameters' })
        }
        item.nightsLeft = Math.max(0, item.nightsLeft - Math.min(nights, item.nightsLeft))
        const code = `FJ-2026-${String(104 + reservations.length).padStart(3, '0')}`
        const record = {
          confirmationCode: code,
          guestName,
          guestEmail,
          cabin: item.slug,
          cabinName: item.cabin,
          checkIn,
          nights,
          guests,
          notes: String(payload.notes || '').trim(),
          totalNok: item.baseNok * nights,
          createdAt: new Date().toISOString(),
        }
        reservations.push(record)
        return json(res, 201, { ok: true, ...record })
      } catch {
        return json(res, 400, { ok: false, error: 'Malformed JSON body' })
      }
    }

    if (pathname === '/api/reservations' && req.method === 'GET') {
      return json(res, 200, { reservations })
    }

    // Static file delivery from dist/
    if (pathname === '/favicon.ico') {
      res.writeHead(204)
      return res.end()
    }
    if (pathname.includes('..')) {
      res.writeHead(400)
      return res.end('Bad path')
    }
    let rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
    if (!extname(rel)) rel = rel.replace(/\/?$/, '/index.html')
    const full = resolve(distDir, rel)
    if (!full.startsWith(resolve(distDir))) {
      res.writeHead(403)
      return res.end('Forbidden')
    }
    try {
      const content = await readFile(full)
      const headers = { 'content-type': MIME[extname(full)] || 'application/octet-stream' }
      if (csp) headers['content-security-policy'] = csp
      res.writeHead(200, headers)
      res.end(content)
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('Not found')
    }
  })

  await new Promise((ok, fail) => {
    server.once('error', fail)
    server.listen(port, host, ok)
  })
  const addr = server.address()
  const actualPort = typeof addr === 'object' && addr ? addr.port : port
  const origin = `http://${host}:${actualPort}`

  return {
    origin,
    port: actualPort,
    csp,
    requests,
    reservations,
    async close() {
      server.closeAllConnections()
      await new Promise(r => server.close(r))
    },
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const srv = await startServer()
  console.log(`Fjordline server running at ${srv.origin} (serving dist/ + /api/*)`)
}
