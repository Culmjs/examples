import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const DEFAULT_DIST = join(ROOT, 'dist');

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
};

/** The conservation bench's running notes, one entry per quire. */
function conservationNotes() {
  const entries = Array.from(
    { length: 12 },
    (_, i) =>
      `[Entry ${String(i + 1).padStart(2, '0')}] Folio vellum thickness measured at 0.${13 + (i % 3)} mm in quire ${i + 1}; ultramarine lapis lazuli and shell gold leaf remain stable at 18.4 C and 45.8% RH under UV-filtered 45 lux cradles.`,
  );
  return `ATHENAEUM CONSERVATION BENCH DOSSIER MS. ATH. 1472.IV (HORAE FLORENTINAE). ${entries.join(' ')} Raking-light pricking marks confirmed on fol. 14r and brass clasps stabilized.`;
}

async function readCspHeader(distDir) {
  try {
    const raw = await readFile(join(distDir, '_headers'), 'utf8');
    const match = /Content-Security-Policy:\s*(.+)/.exec(raw);
    return match ? match[1].trim() : '';
  } catch {
    return '';
  }
}

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 64_000) throw new Error('Payload too large');
  }
  return raw;
}

export async function startServer({
  port = Number(process.env.PORT || 4173),
  host = 'localhost',
  distDir = DEFAULT_DIST,
} = {}) {
  const csp = await readCspHeader(distDir);
  const holds = [];
  const requests = [];

  const json = (res, status, data) => {
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'Content-Type, Authorization',
    });
    res.end(JSON.stringify(data));
  };

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${host}:${port}`);
    const pathname = url.pathname;

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET, POST, OPTIONS',
        'access-control-allow-headers': 'Content-Type, Authorization',
      });
      return res.end();
    }

    if (pathname === '/api/reading-room-status' && req.method === 'GET') {
      requests.push({ method: 'GET', path: pathname });
      return json(res, 200, {
        updatedAt: new Date().toISOString(),
        rows: [
          {
            metric: 'Reading Room IV',
            reading: 'Open · 11 of 24 oak carrels free',
            detail: 'Brass lamp stations 12 through 22 ready for immediate folio paging.',
          },
          {
            metric: 'Vault Hygrometer',
            reading: '18.4 C · 45.8% RH',
            detail: 'Conservation envelope nominal · Zero UV drift across cradles A-D.',
          },
          {
            metric: 'Curator on Duty',
            reading: 'Dr. Clara Lindholm',
            detail: 'Rare manuscripts & maritime portolan consultations until 17:30.',
          },
          {
            metric: 'Active Stack Holds',
            reading: `${holds.length} pending slip${holds.length === 1 ? '' : 's'}`,
            detail: 'Stack runner dispatches every 15 minutes from Vault Level B2.',
          },
        ],
      });
    }

    if (pathname === '/api/manuscript-notes' && req.method === 'GET') {
      requests.push({ method: 'GET', path: pathname });
      return json(res, 200, {
        updatedAt: new Date().toISOString(),
        rows: [{ body: conservationNotes() }],
      });
    }

    if (pathname === '/api/holds' && req.method === 'POST') {
      try {
        const payload = JSON.parse(await readBody(req));
        requests.push({ method: 'POST', path: pathname, body: payload });
        const patronName = String(payload.patronName || '').trim();
        const email = String(payload.email || '').trim();
        const cardNumber = String(payload.cardNumber || '').trim();
        const volume = String(payload.volume || '').trim();
        const pickupBranch = String(payload.pickupBranch || '').trim();
        const pickupDate = String(payload.pickupDate || '').trim();
        const loanDays = Number(payload.loanDays);
        if (
          !patronName ||
          !email.includes('@') ||
          !cardNumber ||
          !volume ||
          !pickupBranch ||
          !/^\d{4}-\d{2}-\d{2}$/.test(pickupDate) ||
          !Number.isFinite(loanDays) ||
          loanDays < 7 ||
          loanDays > 28
        ) {
          return json(res, 400, { ok: false, error: 'Invalid hold request fields' });
        }
        const slipCode = `ATH-HOLD-2026-${String(holds.length + 1).padStart(3, '0')}`;
        const record = {
          slipCode,
          patronName,
          email,
          cardNumber,
          volume,
          pickupBranch,
          pickupDate,
          loanDays,
          notes: String(payload.notes || '').trim(),
          createdAt: new Date().toISOString(),
        };
        holds.push(record);
        return json(res, 201, { ok: true, ...record });
      } catch {
        return json(res, 400, { ok: false, error: 'Malformed JSON body' });
      }
    }

    if (pathname === '/api/holds' && req.method === 'GET') {
      return json(res, 200, { holds });
    }

    // Static file delivery from dist/
    if (pathname === '/favicon.ico') {
      res.writeHead(204);
      return res.end();
    }
    if (pathname.includes('..')) {
      res.writeHead(400);
      return res.end('Bad path');
    }
    let rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    if (!extname(rel)) rel = rel.replace(/\/?$/, '/index.html');
    const full = resolve(distDir, rel);
    if (!full.startsWith(resolve(distDir))) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    try {
      const content = await readFile(full);
      const headers = {
        'content-type': MIME[extname(full)] || 'application/octet-stream',
      };
      if (csp) headers['content-security-policy'] = csp;
      res.writeHead(200, headers);
      res.end(content);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    }
  });

  await new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, host, ok);
  });
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const origin = `http://${host}:${actualPort}`;

  return {
    origin,
    port: actualPort,
    csp,
    requests,
    holds,
    async close() {
      await new Promise((ok) => server.close(ok));
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const srv = await startServer();
  console.log(`Athenaeum Public Library server listening at ${srv.origin}`);
}
