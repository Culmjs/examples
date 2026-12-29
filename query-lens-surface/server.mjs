/**
 * Zero-dependency Node HTTP server for QueryLens — Generative Analytics & Schema Surface.
 * Enforces pure strict CSP (no 'unsafe-inline', no 'unsafe-eval') on every response,
 * streams Outline v2 over SSE, and dispatches @culmjs/surface patches.
 */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QueryLensSession } from './surface-engine.mjs';
import { WAREHOUSE_SCHEMA } from './warehouse.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const MOUNT_JS_PATH = path.join(
  __dirname,
  'node_modules',
  '@culmjs',
  'surface',
  'dist',
  'mount.js',
);

export const STRICT_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'";

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
};

function baseHeaders(contentType) {
  return {
    'Content-Type': contentType,
    'Content-Security-Policy': STRICT_CSP,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  };
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    ...baseHeaders('application/json; charset=utf-8'),
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

async function readJsonBody(req, maxBytes = 64 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error('Request body too large');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

async function serveFile(res, filePath, contentType) {
  try {
    const buf = await fs.readFile(filePath);
    res.writeHead(200, {
      ...baseHeaders(contentType),
      'Content-Length': buf.length,
    });
    res.end(buf);
  } catch (err) {
    if (err?.code === 'ENOENT') {
      sendJson(res, 404, { ok: false, error: 'Not found' });
    } else {
      sendJson(res, 500, { ok: false, error: 'Failed to read file' });
    }
  }
}

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><rect x="2" y="2" width="24" height="24" rx="7" fill="#0F172A" stroke="#38BDF8" stroke-width="2"/><path d="M8 10.5h12M8 14.5h8M8 18.5h10" stroke="#E2E8F0" stroke-width="2" stroke-linecap="round"/><circle cx="19.5" cy="17.5" r="3.2" fill="#10B981"/></svg>`;

export function createQueryLensServer() {
  const session = new QueryLensSession();

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const pathname = url.pathname;

    try {
      // Static assets & vendored @culmjs/surface/mount ES module
      if (req.method === 'GET' && (pathname === '/favicon.ico' || pathname === '/favicon.svg')) {
        res.writeHead(200, {
          ...baseHeaders(MIME['.svg']),
          'Content-Length': Buffer.byteLength(FAVICON_SVG),
        });
        return res.end(FAVICON_SVG);
      }
      if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
        return await serveFile(res, path.join(PUBLIC_DIR, 'index.html'), MIME['.html']);
      }
      if (req.method === 'GET' && pathname === '/styles.css') {
        return await serveFile(res, path.join(PUBLIC_DIR, 'styles.css'), MIME['.css']);
      }
      if (req.method === 'GET' && pathname === '/app.js') {
        return await serveFile(res, path.join(PUBLIC_DIR, 'app.js'), MIME['.js']);
      }
      if (req.method === 'GET' && pathname === '/vendor/mount.js') {
        return await serveFile(res, MOUNT_JS_PATH, MIME['.js']);
      }

      // Bootstrap metadata + current surface snapshot
      if (req.method === 'GET' && pathname === '/api/bootstrap') {
        return sendJson(res, 200, {
          ok: true,
          csp: STRICT_CSP,
          schema: WAREHOUSE_SCHEMA,
          ...session.bootstrapPayload(),
        });
      }

      // Snapshot endpoint for missed-patch recovery
      if (req.method === 'GET' && pathname === '/api/snapshot') {
        return sendJson(res, 200, {
          ok: true,
          snapshot: session.surface.snapshot(),
          metrics: session.measureMetrics(),
        });
      }

      // Live Server-Sent Events Outline v2 stream
      if (req.method === 'GET' && pathname === '/api/stream') {
        const presetId = url.searchParams.get('preset') ?? session.presetId;
        const includeFaultSection = url.searchParams.get('fault') === '1';
        const delayMs = Math.min(60, Math.max(0, Number(url.searchParams.get('delay') ?? 14)));

        res.writeHead(200, {
          ...baseHeaders('text/event-stream; charset=utf-8'),
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        });

        let closed = false;
        req.on('close', () => {
          closed = true;
        });

        for (const frame of session.streamOutlineEvents({ presetId, includeFaultSection })) {
          if (closed) break;
          res.write(`event: ${frame.event}\n`);
          res.write(`data: ${JSON.stringify(frame.data)}\n\n`);
          if (delayMs > 0 && frame.event === 'chunk') {
            await new Promise((r) => setTimeout(r, delayMs));
          }
        }
        if (!closed) res.end();
        return;
      }

      // Handle onAction events from mountSurface
      if (req.method === 'POST' && pathname === '/api/action') {
        const body = await readJsonBody(req);
        const result = session.handleAction(body);
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      // Responsive layout switch via surface.setLayout(...)
      if (req.method === 'POST' && pathname === '/api/layout') {
        const body = await readJsonBody(req);
        const result = session.setLayout(body?.layout);
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      // Toggle Light / Dark Culm Surface Look
      if (req.method === 'POST' && pathname === '/api/look') {
        const body = await readJsonBody(req);
        const result = session.setLook(body?.lookMode);
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      sendJson(res, 404, { ok: false, error: `Unknown route: ${req.method} ${pathname}` });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });

  return { server, session };
}

// Run directly when invoked via `node server.mjs`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4318);
  const { server } = createQueryLensServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`QueryLens Surface server running at http://127.0.0.1:${port}`);
    console.log(`CSP: ${STRICT_CSP}`);
  });
}
