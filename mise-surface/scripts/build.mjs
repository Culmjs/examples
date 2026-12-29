import { build } from 'esbuild'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
const root = join(import.meta.dirname, '..'), out = join(root, 'public/assets')
rmSync(out, { recursive: true, force: true })
await build({ entryPoints: [join(root, 'src/app.js')], outdir: out, bundle: true, splitting: true, format: 'esm', minify: true, target: 'chrome125', logLevel: 'info' })
