/**
 * Vespera Apothecary — Companion Static + Clinical Assay API Server
 * Serves dist/ WITH the compiled Content-Security-Policy from dist/_headers
 * and the live endpoints of the pages and their agent tools:
 *   GET  /api/interactions  (supports ?pair=... and ?mode=monograph)
 *   GET  /api/batch-lookup  (supports ?lot=...)
 *   POST /api/consult       (live pharmacist consultation submission endpoint)
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const DIST = join(ROOT, 'dist');
const DEFAULT_PORT = Number(process.env.PORT || 4588);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const INTERACTIONS = {
  'retinol-glycolic': [
    {
      pair: 'Retinaldehyde 0.08% (N° 02) + Glycolic Acid 10% (N° 01)',
      severity: 'CONTRAINDICATED SAME ROUTINE',
      phDelta: 'Δ pH 2.5 (3.5 vs 6.0)',
      guidance:
        'Concurrent evening layering compounds stratum corneum irritation and disrupts retinaldehyde enzymatic conversion to retinoic acid.',
      schedule: 'Alternate evenings: N° 01 Mon/Thu PM · N° 02 Tue/Wed/Fri PM',
    },
  ],
  'vitc-copper': [
    {
      pair: 'L-Ascorbic Acid 15% (N° 03) + Copper Tripeptides GHK-Cu 1% (N° 09)',
      severity: 'DIRECT OXIDATIVE ANTAGONISM',
      phDelta: 'Δ pH 3.0 (3.2 vs 6.2)',
      guidance:
        'Low-pH L-Ascorbic Acid chelates copper ions and accelerates ascorbic oxidation while hydrolyzing the GHK peptide complex.',
      schedule: 'Split routine: N° 03 Mon/Wed/Fri AM · N° 09 Tue/Thu/Sat AM or PM',
    },
  ],
  'azelaic-niacinamide': [
    {
      pair: 'Azelaic Acid 15% (N° 05) + Niacinamide 10% + Zinc PCA (N° 04)',
      severity: 'CLINICALLY SYNERGISTIC · COMPATIBLE',
      phDelta: 'Δ pH 0.8 (4.8 vs 5.6)',
      guidance:
        'Complementary anti-inflammatory and sebum-normalizing pathways with minimal pH drift. Ideal for rosacea-prone or post-acne erythema.',
      schedule: 'Safe together AM or PM: apply N° 04 serum first, follow with N° 05 suspension.',
    },
  ],
};

const BATCHES = {
  'VP-2026-1208-A': [
    {
      lot: 'VP-2026-1208-A',
      formula: 'N° 03 Acide L-Ascorbique 15% + Férulique',
      assay: '15.14% HPLC Verified (Spec 14.5–15.5% · Residual O₂ 0.14%)',
      phMeasured: 'pH 3.21 ± 0.02 at 20°C',
      compounded: '2026-12-08 · 14 Rue Jacob Cold Room',
      pharmacist: 'Dr. C. Delacroix, PharmD · Signed',
    },
  ],
  'VP-2026-1209-C': [
    {
      lot: 'VP-2026-1209-C',
      formula: 'N° 09 Peptides Cuivre GHK-Cu 1% Concentré',
      assay: '1.02% Tripeptide Complex (UV-Vis 620nm Confirmed · Zero Free Cu²⁺)',
      phMeasured: 'pH 6.18 ± 0.03 at 20°C',
      compounded: '2026-12-09 · 14 Rue Jacob Cold Room',
      pharmacist: 'Dr. H. Moreau, PharmD · Signed',
    },
  ],
};

/** The full pharmacopoeia dossier, seven chapters. */
function buildLongMonograph() {
  const chapters = [
    'CHAPTER I — COLD-PROCESS COMPOUNDING ARCHITECTURE: Vespera Apothecary compounds all twelve dermatological preparations below 15 degrees Celsius inside nitrogen-purged stainless vessels on Rue Jacob, Paris 6e. Thermal exposure above 24 degrees Celsius measurably accelerates hydrolysis of L-ascorbic acid (N° 03), isomerization of encapsulated retinaldehyde (N° 02), and dissociation of copper tripeptide-1 (N° 09). Every finished lot undergoes headspace oxygen quantification below 0.20 percent prior to crimping inside pharmaceutical Type-I amber glass.',
    'CHAPTER II — BUFFERED ACID BIOAVAILABILITY & pKa WINDOWS: Alpha-hydroxy acid formulations (N° 01 Acide Glycolique 10%) require calibrated partial neutralization with L-arginine to sustain free-acid delivery at pH 3.50 without inducing abrupt epidermal stinging. Beta-hydroxy solutions (N° 08 Acide Salicylique 2%) utilize lipophilic cosolvents at pH 3.60 to penetrate sebaceous ostia. Azelaic acid suspension (N° 05, 15%) is micronized to sub-10-micron crystal size at pH 4.80 for uniform dermal partitioning.',
    'CHAPTER III — RETINOID TOLERANCE & ENZYMATIC CONVERSION: Encapsulated retinaldehyde 0.08% (N° 02) sits one oxidative step from all-trans retinoic acid, delivering clinical remodeling efficiency with substantially lower erythema incidence than unbuffered tretinoin. Concurrent layering with direct exfoliating acids lowers local stratum corneum pH below the optimal enzymatic conversion window and elevates transepidermal water loss. Sensitive or gestational protocols substitute 99-percent pure Sytenol A Bakuchiol 1.5% in olive squalane (N° 10).',
    'CHAPTER IV — COPPER TRIPEPTIDE CHELATION & SEPARATION PROTOCOL: Pure GHK-Cu 1% (N° 09) exhibits an intrinsic blue chromophore when chelated at neutral pH 6.20. Exposure to strong proton donors (pH < 4.0) or chelating antioxidants displaces the copper ion, collapsing biological signaling and promoting free-radical Fenton chemistry on skin. Layering N° 09 exclusively alongside multi-weight sodium hyaluronate (N° 07) or panthenol B5 madecassoside recovery cream (N° 12) preserves full tripeptide integrity.',
    'CHAPTER V — BIOMIMETIC 3:1:1 STRATUM CORNEUM LIPID RESTORATION: Ceramides NP, AP, and EOP combined with cholesterol and free fatty acids at a physiological 3:1:1 molar ratio (N° 06) reconstitute disrupted lamellar bilayers following chemical exfoliation or cold-weather exposure. Post-procedure patients pair N° 06 nightly with N° 12 D-Panthenol 5% and Centella asiatica madecassoside 0.5% to compress recovery time.',
    'CHAPTER VI — PIGMENTATION & TRANEXAMIC PATHWAY MODULATION: Melasma and post-inflammatory hyperpigmentation benefit from multi-pathway suppression. Morning photoprotective neutralization with N° 03 L-Ascorbic Acid 15% + Ferulic 0.5% paired with N° 11 Tranexamic Acid 5% + Kojic Dipalmitate 1% interrupts plasminogen-mediated keratinocyte-to-melanocyte signaling while limiting tyrosinase oxidation.',
    'CHAPTER VII — HPLC STABILITY ASSAY & BATCH TRACEABILITY LOG: Each compounding batch is retained for 24-month accelerated stability tracking at 25°C / 60% RH and 40°C / 75% RH. Verified lot records publish exact assay concentration, potentiometric pH calibration at 20°C, microbial challenge compliance (ISO 11930), and supervising pharmacist authorization.',
  ];
  return chapters.map((text, idx) => ({
    section: `MONOGRAPH SECTION 0${idx + 1}`,
    body: text,
  }));
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(body);
}

export async function startServer(port = DEFAULT_PORT) {
  const headersRaw = await readFile(join(DIST, '_headers'), 'utf8').catch(() => '');
  const csp = /Content-Security-Policy:\s*(.+)/.exec(headersRaw)?.[1]?.trim() || '';
  const submissions = [];

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://localhost:${port}`);
    const path = url.pathname;

    if (path === '/api/interactions' && req.method === 'GET') {
      const mode = url.searchParams.get('mode');
      const pair = url.searchParams.get('pair') || 'retinol-glycolic';

      if (mode === 'monograph') {
        return sendJson(res, 200, { rows: buildLongMonograph() });
      }
      if (pair === 'empty-case') return sendJson(res, 200, { rows: [] });
      if (pair === 'error-case') return sendJson(res, 503, { error: 'Assay registry temporarily offline' });
      return sendJson(res, 200, { rows: INTERACTIONS[pair] || INTERACTIONS['retinol-glycolic'] });
    }

    if (path === '/api/batch-lookup' && req.method === 'GET') {
      const rawLot = url.searchParams.get('lot') || 'VP-2026-1208-A';
      const lot = rawLot.toUpperCase();

      if (lot === 'VP-ERROR-500') return sendJson(res, 500, { error: 'Lot database read error' });
      if (lot === 'VP-ARCHIVED-00') return sendJson(res, 200, { rows: [] });
      return sendJson(res, 200, { rows: BATCHES[lot] || [] });
    }

    if (path === '/api/consult' && req.method === 'POST') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const raw = Buffer.concat(chunks).toString('utf8');
      let parsed = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON payload' });
      }
      const record = {
        id: `CONS-${String(submissions.length + 1).padStart(4, '0')}`,
        receivedAt: new Date().toISOString(),
        body: parsed,
      };
      submissions.push(record);
      return sendJson(res, 200, { ok: true, ...record });
    }

    // Static files from dist/
    try {
      let rel = decodeURIComponent(path);
      if (rel.endsWith('/')) rel += 'index.html';
      const candidate = normalize(join(DIST, rel));
      if (!candidate.startsWith(DIST)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      let filePath = candidate;
      try {
        const info = await stat(filePath);
        if (info.isDirectory()) filePath = join(filePath, 'index.html');
      } catch {
        filePath = join(candidate, 'index.html');
      }
      const content = await readFile(filePath);
      const ext = extname(filePath);
      const hdrs = {
        'content-type': MIME[ext] || 'application/octet-stream',
        'cache-control': 'no-cache',
      };
      if (csp && ext === '.html') hdrs['content-security-policy'] = csp;
      res.writeHead(200, hdrs);
      res.end(content);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    }
  });

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return {
    origin: `http://localhost:${port}`,
    csp,
    submissions,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections?.();
        server.close(() => resolve());
      }),
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startServer(DEFAULT_PORT).then(({ origin }) => {
    console.log(`Vespera Apothecary server listening at ${origin}`);
  });
}
