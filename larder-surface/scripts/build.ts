// dist/: the public folder, the bundles, a first picture for each weekday, and the list the service worker keeps for offline use.
import { createHash } from 'node:crypto'
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { brotliCompressSync, constants } from 'node:zlib'
import { build } from 'esbuild'
import * as core from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import { open, type Part } from '../src/doc.ts'
import { seed } from '../src/larder.ts'

const root = new URL('..', import.meta.url).pathname
const out = `${root}dist`
await rm(out, { recursive: true, force: true })
await cp(`${root}public`, out, { recursive: true })
const common = { bundle: true, format: 'esm', minify: true, target: 'es2023', logLevel: 'warning' } as const
await build({ ...common, entryPoints: [`${root}src/app.ts`], outdir: `${out}/assets`, splitting: true, chunkNames: '[name]-[hash]' })
await build({ ...common, entryPoints: [`${root}host/host.ts`], outdir: `${out}/host` })
await cp(`${root}host/index.html`, `${out}/host/index.html`)
await cp(`${root}host/host.css`, `${out}/host/host.css`)

const lib = { ...core, createSurface }
await mkdir(`${out}/first`)
for (let day = 0; day < 7; day++) {
  const env = { host: 'app', asset: (id: string) => `/plates/${id}.webp`, fontBase: '/fonts', now: 0, day } as const
  const shots = Object.fromEntries((['tabs', 'page', 'list'] as Part[]).map(p => [p, open(lib, p, seed(), env).surface.snapshot()]))
  await writeFile(`${out}/first/${day}.json`, JSON.stringify(shots))
}

const files = (await readdir(out, { recursive: true, withFileTypes: true }))
  .filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`.slice(out.length)).filter(f => !/^\/(host|first)\/|LICENSE|sw\.js/.test(f)).sort()
const hash = createHash('sha256')
for (const f of files) hash.update(f).update(await readFile(out + f))
const sw = (await readFile(`${out}/sw.js`, 'utf8')).replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('[/* FILES */]', JSON.stringify(['/', ...files.filter(f => f !== '/index.html')]))
await writeFile(`${out}/sw.js`, sw)

for (const f of files.filter(f => /\.(js|css)$/.test(f))) {
  const raw = await readFile(out + f)
  const br = brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } })
  console.log(f.padEnd(28), String(raw.length).padStart(8), 'B raw', String(br.length).padStart(8), 'B brotli')
}
