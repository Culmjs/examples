// Writes the examples as static websites that work in a folder of a host, such as GitHub Pages.
//
//   node serve/build.mjs <out> [--from <folder of the examples>] [--base /examples] [--origin https://culmjs.github.io] [name ...]
//
// Run `npm install` and `npm run build` in each example first. A Culm build writes every address from the root of its
// origin and has no base path setting, so this script moves the addresses, and the hashes in the content policy with them.
// The rule: `href`, `src` and the like always move; a quoted string in JSON or a script moves only if it names a file of the build.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { share } from './share.mjs'

const { values: opt, positionals: [outArg, ...only] } = parseArgs({ allowPositionals: true, options: {
  from: { type: 'string', default: join(import.meta.dirname, '..') }, base: { type: 'string', default: '/examples' }, origin: { type: 'string', default: 'https://culmjs.github.io' },
} })
if (!outArg) throw Error('usage: node serve/build.mjs <out> [--from dir] [--base /examples] [--origin https://host] [name ...]')
const out = resolve(outArg), from = resolve(opt.from), root = opt.base.replace(/\/+$/, '')

// The browser-only surfaces have no build output of their own: their page, the parts of @culmjs/surface it loads, and the policy their server sends.
const strict = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'"
const vendor = { 'client.js': 'client.js', 'mount.js': 'mount.js', 'client-icons.js': 'clientIcons.js' }
const SURFACES = {
  'atelier-concierge': { dir: 'public', vendor: { ...vendor, 'clientIcons.js': 'clientIcons.js' }, meta: true },
  'forma-studio': { dir: 'public', vendor }, 'sprint-board-surface': { dir: 'public', vendor }, 'mise-surface': { dir: 'public' },
  'larder-surface': { dir: 'dist', policy: `${strict}; manifest-src 'self'; worker-src 'self'`, drop: ['host'] }, // host/ needs the MCP server
}

// No server answers here. This address cannot be parsed, so a request fails in the page, nothing is sent, and the page draws its own error state.
const DEAD = 'https://no-server:off'
// The page's own words for an error speak of its invented company, so each place that needed the server also says why it has no answer.
const NOTICE = `(()=>{const say=e=>{if(e._told||e.previousElementSibling?._told||e.parentElement.closest("form")?._told)return;e._told=1;const p=document.createElement("p");p.dataset.noServer="";p.lang="en";p.dir="ltr";p.setAttribute("role","status");p.style="font:inherit;margin:12px 0 0;flex-basis:100%;grid-column:1/-1";/^(UL|TABLE)$/.test(e.tagName)||e.dataset.iSrc?e.after(p):e.append(p);setTimeout(()=>p.textContent="This copy runs without its server: it loads no live data and sends nothing.")};addEventListener("submit",e=>{const f=e.target;if(!f.matches("[data-l],[data-s-on*='submit:set']")&&(e.defaultPrevented||f.method=="dialog"))return;e.preventDefault();say(f)});["DOMContentLoaded","culm:nav"].forEach(n=>document.addEventListener(n,()=>document.querySelectorAll("[data-i-src]").forEach(say)));new MutationObserver(l=>l.forEach(({target:e})=>e.dataset.sLive=="error"&&say(e))).observe(document,{subtree:true,attributeFilter:["data-s-live"]})})()`

const sha = text => 'sha256-' + createHash('sha256').update(text).digest('base64')
const walk = dir => readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name))
const TEXT = new Set(['.html', '.js', '.css', '.json', '.svg', '.md', '.txt', '.xml', '.webmanifest'])

function site(name) {
  const src = join(from, name), surface = SURFACES[name], built = join(src, surface?.dir ?? 'dist'), to = join(out, name), base = `${root}/${name}`
  rmSync(to, { recursive: true, force: true }); cpSync(built, to, { recursive: true })
  for (const f of ['_headers', 'vercel.json', 'firebase.json', 'culm-manifest.json', 'culm.schema.json', ...surface?.drop ?? []]) rmSync(join(to, f), { recursive: true, force: true })
  if (surface?.vendor) {
    const lib = join(src, 'node_modules/@culmjs/surface/dist'); mkdirSync(join(to, 'vendor/culm-surface'), { recursive: true })
    for (const [as, file] of Object.entries(surface.vendor)) cpSync(join(lib, file), join(to, 'vendor/culm-surface', as))
    if (surface.meta) { // what the example's server measures at its start
      const size = f => { const raw = readFileSync(join(lib, f)); return { raw: raw.length, gzip: gzipSync(raw, { level: 9 }).length, brotli: brotliCompressSync(raw).length } }
      mkdirSync(join(to, 'api')); writeFileSync(join(to, 'api/meta'), JSON.stringify({ csp: strict, bundles: { client: size('client.js'), mount: size('mount.js') } }))
    }
  }

  const has = path => { try { return existsSync(join(to, decodeURIComponent(path))) } catch { return false } }
  const move = url => /^\/(?!\/)/.test(url) ? base + url : url
  const css = text => text.replace(/url\((["']?|\\"|&quot;)(\/(?!\/))/g, `url($1${base}/`)
  // A quoted address in JSON or a script. In JSON inside JSON, or inside an attribute, the quotes are escaped.
  const quoted = text => css(text).replace(/(["'`]|&quot;)(\/(?!\/)[\w.~%/-]*)(?=["'`?#\\]|&quot;|\$\{)/g, (all, q, path) => path != '/' && has(path) ? q + base + path : all)
  // An absolute address on the site's own invented domain
  const absolute = text => text.replace(/https:\/\/[\w-]+\.example(\/[\w.~%/-]*)?(?=["'<\s]|$)/g, (all, path = '/') => has(path) ? opt.origin + base + path : all)
  // Every site shares one origin here, so each needs its own names in the browser's storage.
  const storage = text => text.replace(/"culm-(scheme|v-)?"(?=[),+])/g, `"culm-${name}-$1"`)
  const code = text => storage(quoted(text)).replace(/(["'`])(\/api\/)/g, `$1${DEAD}$2`)

  const files = walk(to).filter(f => TEXT.has(extname(f))), read = f => readFileSync(f, 'utf8'), hashes = new Map()
  const change = (text, next) => { if (next != text) hashes.set(sha(text), sha(next)); return next }
  const rehash = text => text.replace(/sha256-[\w+/]{43}=/g, h => hashes.get(h) ?? h)

  for (const f of files.filter(f => f.endsWith('.js'))) {
    const text = read(f); let next = code(text)
    if (f.endsWith('/_culm/nav.js')) { // it knows its scripts by an address that starts with the 7 characters of /_culm/
      next = next.replace('/^.{7}(page|', `/^.{${7 + base.length}}(page|`)
      if (!next.includes(`{${7 + base.length}}(page|`)) throw Error(`${name}: nav.js changed, look at it again`)
    }
    if (f.endsWith('/sw.js')) next = next.replace('["/"', `["${base}/"`).replace('/^\\/(host|mcp)/', '/\\/(host|mcp)/')
    writeFileSync(f, change(text, next))
  }

  const pages = files.filter(f => f.endsWith('.html')).map(f => [f, read(f)]), dead = new Set()
  for (const [, text] of pages) for (const [, json] of text.matchAll(/<script type="application\/json" id="culm-live">([^<]*)/g)) for (const b of Object.values(JSON.parse(json).b)) dead.add(b)
  const asks = dead.size > 0 || pages.some(([, text]) => /<form\b[^>]*\smethod="post"/.test(text))
  const policy = text => {
    const list = text.replaceAll('&#39;', "'").split('; ').map(d => d.split(' ').filter(s => !dead.has(s) && s != 'https://plausible.io')).map(d => d.length > 1 ? d : [d[0], "'none'"])
    if (asks) list.find(d => d[0] == 'script-src').push(`'${sha(NOTICE)}'`)
    return list.map(d => d.join(' ')).join('; ').replaceAll("'", '&#39;')
  }
  const attribute = (all, key, value) => {
    if (/^(href|src|poster|action|formaction|data-i-m)$/.test(key)) value = absolute(move(value))
    else if (key == 'srcset') value = value.split(/,\s+/).map(move).join(', ')
    else if (key == 'data-s-on' || key == 'data-l-on') value = value.replace(/goTo:%2F(?!%2F)/g, `goTo:${encodeURIComponent(base)}%2F`)
    else if (key == 'srcdoc') return all // a frame of its own, with its own policy and no address of the site
    else if (key == 'content' && value.startsWith('default-src')) value = policy(value)
    else if (key == 'content') value = absolute(value)
    else value = quoted(value)
    return ` ${key}="${value}"`
  }
  const tag = text => text.replace(/\s([\w:-]+)="([^"]*)"/g, attribute)
  const inline = (open, body) => {
    if (/^<style/.test(open)) return css(body)
    if (/id="culm-live"/.test(open)) {
      const live = JSON.parse(body); for (const b in live.b) live.b[b] = DEAD
      for (const p in live.pages) live.pages[p] = move(live.pages[p])
      return JSON.stringify(live).replace(/</g, '\\u003c')
    }
    if (/type="application\/(ld\+)?json"/.test(open)) return absolute(quoted(body))
    return change(body, rehash(code(body)))
  }
  const next = pages.map(([f, text]) => [f, text
    .replace(/<script\b[^>]*data-plausible=[^>]*><\/script>/g, '') // no page views to an account of an invented site
    .replace(/(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2>)|<[a-z](?:"[^"]*"|[^">])*>/gi, (all, open, _, body, close) => open ? tag(open) + (body && inline(open, body)) + close : tag(all))])
  for (const [f, text] of next) {
    let page = rehash(text)
    if (surface) page = page.replace(/<meta charset="utf-8"[^>]*>/, m => `${m}<meta http-equiv="Content-Security-Policy" content="${surface.policy ?? strict}">`)
    if (asks) page = page.replace('</head>', () => `<script type="text/javascript">${NOTICE}</script></head>`) // with a type, nav.js does not run it again
    writeFileSync(f, page)
  }

  for (const f of files) {
    const kind = extname(f), text = kind == '.js' || kind == '.html' ? '' : read(f)
    if (!text) continue
    writeFileSync(f, kind == '.json' || kind == '.webmanifest' ? quoted(text).replace('"start_url": "/"', `"start_url": "${base}/"`)
      : kind == '.css' || kind == '.svg' ? css(text)
      : absolute(kind == '.md' || kind == '.txt' ? text.replace(/(\]\(<?)(\/(?!\/))/g, `$1${base}/`) : text).replace(/(Sitemap: )(https:\/\/[\w-]+\.example)/, `$1${opt.origin}${base}`))
  }
  share(to, name, opt.origin + base)
  check(name, to, base)
  return walk(to).length
}

// Stops the build if a page still points at the root, or if its policy would block one of its own scripts.
function check(name, to, base) {
  for (const f of walk(to).filter(f => f.endsWith('.html'))) {
    const page = readFileSync(f, 'utf8'), wrong = why => { throw Error(`${f}: ${why}`) }
    for (const [, url] of page.matchAll(/\s(?:href|src|poster|action|data-i-m)="(\/[^"]*)"/g)) if (!url.startsWith(base + '/') && url != base) wrong(`${url} is outside ${base}`)
    if (SURFACES[name]) continue
    const allowed = /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(page)?.[1] ?? ''
    for (const [, open, body] of page.matchAll(/<script\b([^>]*)>([^<]*(?:<(?!\/script)[^<]*)*)<\/script>/g)) {
      const file = / src="([^"]*)"/.exec(open)?.[1]
      if (/type="application\//.test(open)) continue
      const hash = sha(file ? readFileSync(join(to, file.slice(base.length))) : body)
      if (!allowed.includes(hash) || file && !open.includes(hash)) wrong(`the policy does not list ${file ?? body.slice(0, 80)}`)
    }
  }
}

const names = readdirSync(from).filter(n => (!only.length || only.includes(n)) && (SURFACES[n] || existsSync(join(from, n, 'culm.json'))))
const lost = names.filter(n => !existsSync(join(from, n, SURFACES[n]?.dir ?? 'dist', 'index.html')))
if (lost.length) throw Error(`build these first: ${lost.join(', ')}`)
mkdirSync(out, { recursive: true })
for (const n of names) console.log(n, site(n), 'files')
if (!only.length) {
  const go = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Culm examples</title>'
  const link = '<p>The examples are listed at <a href="https://culm.dev/examples">culm.dev/examples</a>.</p>'
  writeFileSync(join(out, '.nojekyll'), '')
  writeFileSync(join(out, 'index.html'), `${go}<meta http-equiv="refresh" content="0;url=https://culm.dev/examples"><link rel="canonical" href="https://culm.dev/examples">${link}`)
  writeFileSync(join(out, '404.html'), `${go}<h1>Page not found</h1>${link}`)
}
