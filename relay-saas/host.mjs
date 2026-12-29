// The host: compiles the folder through the @culmjs/core compile API and tells it where the forms post.
// node host.mjs            writes dist-host/
// node host.mjs --serve    also serves it on 127.0.0.1:6110 with a stand-in for the sign-in service
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compilePage } from '@culmjs/core'
import { buildSite, openProject } from '@culmjs/tools'

const dir = dirname(fileURLToPath(import.meta.url))
const out = join(dir, 'dist-host')

export async function compileHost() {
  const project = await openProject(dir)
  const { doc, data, problems } = project.loaded
  if (!doc || problems.length) throw new Error(JSON.stringify(problems, null, 2))

  // `links.form` is one address for every form it compiles, so each page is compiled with its own: only sign-in may take a password.
  const linksFor = page =>
    page.slug === '/sign-in'
      ? { ...project.links, form: () => '/api/sign-in', passwords: true }
      : { ...project.links, form: () => '/api/forms' }

  // Scripts, fonts, assets and _headers, from the same project. The pages are written again below.
  const built = await buildSite(project, out)
  if (!built.ok) throw new Error(JSON.stringify(built.problems, null, 2))

  for (const page of doc.pages.filter(p => p.on)) {
    const r = compilePage(doc, page.id, {
      registry: project.registry, data, links: linksFor(page),
      fonts: project.held.fonts, icons: project.held.icons,
      limits: project.config.limits, favicon: 'favicon.svg',
      title: page.slug === '/' ? 'Relay: webhooks that arrive' : `${page.title} | Relay`,
    })
    if (!r.ok || r.problems?.length) throw new Error(`${page.slug}: ${JSON.stringify(r.problems, null, 2)}`)
    const file = join(out, page.slug, 'index.html')
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, r.html)
  }
  return out
}

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', json: 'application/json', md: 'text/markdown', txt: 'text/plain' }

export function serve(port = 6110, posts = []) {
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost')
    if (req.method === 'POST' && pathname.startsWith('/api/')) {
      let body = ''
      for await (const chunk of req) {
        body += chunk
        if (body.length > 10_000) return res.writeHead(413).end()
      }
      const fields = Object.fromEntries(new URLSearchParams(body))
      if ('password' in fields) fields.password = '(received)' // never keep or print a password
      posts.push({ path: pathname, fields })
      return res.writeHead(303, { location: pathname === '/api/sign-in' ? '/?signed-in' : `/?sent=${encodeURIComponent(fields.form ?? '')}` }).end()
    }
    const rel = normalize(decodeURIComponent(pathname)).replace(/^\/+/, '')
    if (rel.startsWith('..')) return res.writeHead(403).end()
    for (const p of [rel, join(rel, 'index.html')])
      try {
        const bytes = await readFile(join(out, p))
        return res.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] ?? 'application/octet-stream' }).end(bytes)
      } catch {}
    res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found')
  })
  return new Promise(done => server.listen(port, '127.0.0.1', () => done(server)))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`Wrote ${await compileHost()}`)
  if (process.argv.includes('--serve')) {
    await serve()
    console.log('http://127.0.0.1:6110')
  }
}
