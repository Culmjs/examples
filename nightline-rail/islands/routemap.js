// The route map: six lines between sixteen stations, drawn as SVG. A button for each line highlights it.
const S = { ams: ['Amsterdam', 250, 190], ham: ['Hamburg', 430, 130], cph: ['Copenhagen', 540, 50], par: ['Paris', 150, 330], muc: ['Munich', 470, 375], vie: ['Vienna', 640, 360], vce: ['Venice', 530, 455], rom: ['Rome', 560, 590], ber: ['Berlin', 580, 190], waw: ['Warsaw', 800, 215], vno: ['Vilnius', 930, 110], prp: ['Perpignan', 170, 520], bcn: ['Barcelona', 90, 590], prg: ['Prague', 600, 285], krk: ['Krakow', 790, 305], bud: ['Budapest', 760, 410] }
const L = [
  { id: 'N1', name: 'The Owl', c: '#2f8fa3', stops: [['ams', '20:10'], ['ham', '00:20'], ['cph', '06:55']] },
  { id: 'N2', name: 'The Heron', c: '#d9694a', stops: [['par', '21:05'], ['muc', '06:20'], ['vie', '10:05']] },
  { id: 'N3', name: 'The Fox', c: '#d99a00', stops: [['vie', '19:40'], ['vce', '03:50'], ['rom', '08:30']] },
  { id: 'N4', name: 'The Stoat', c: '#2f7d6f', stops: [['ber', '20:45'], ['waw', '03:10'], ['vno', '10:40']] },
  { id: 'N5', name: 'The Lynx', c: '#c2371c', stops: [['par', '22:10'], ['prp', '06:00'], ['bcn', '08:15']] },
  { id: 'N6', name: 'The Moth', c: '#b2476a', stops: [['prg', '21:30'], ['krk', '04:40'], ['bud', '08:50']] },
]
const NS = 'http://www.w3.org/2000/svg'
const make = (tag, attrs, text) => {
  const e = tag == 'button' || tag == 'div' ? document.createElement(tag) : document.createElementNS(NS, tag)
  for (const k in attrs) e.setAttribute(k, attrs[k])
  if (text) e.textContent = text
  return e
}
// a poster line turns with a quadratic bend at the middle stop
const path = (l, k) => { const [a, b, c] = l.stops.map(([s]) => [S[s][1], S[s][2] * k]); return `M${a}L${a.map((v, i) => v + (b[i] - v) * 0.8)}Q${b} ${b.map((v, i) => v + (c[i] - v) * 0.2)}L${c}` }

export default function mount(el) {
  let on = '', times = false
  // on a phone the map is drawn taller, with letters that stay readable at a third of the size
  const phone = matchMedia('(max-width: 640px)')
  const svg = make('svg', { role: 'img', 'aria-label': 'Map of the six Nightline routes', style: 'display:block;width:100%;height:auto;overflow:visible;font:600 19px var(--s-bf,inherit)' })
  const bar = make('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin-top:12px', role: 'group', 'aria-label': 'Highlight a line' })
  const draw = () => {
    const tall = phone.matches ? 1.4 : 1
    svg.setAttribute('viewBox', `0 0 1040 ${640 * tall}`)
    svg.style.fontSize = phone.matches ? '36px' : '19px'
    svg.replaceChildren()
    for (const l of L) {
      const off = on && on != l.id
      svg.append(make('path', { d: path(l, tall), fill: 'none', stroke: l.c, 'stroke-width': on == l.id ? 17 : 11, 'stroke-linecap': 'round', opacity: off ? 0.18 : 1 }))
    }
    for (const k in S) {
      const [name, x, y0] = S[k], y = y0 * tall, hit = L.find(l => l.id == on && l.stops.some(s => s[0] == k)), off = on && !hit
      const time = times && hit ? ' ' + hit.stops.find(s => s[0] == k)[1] : '', left = ['vno', 'ams', 'par', 'ber', 'prg'].includes(k)
      svg.append(make('circle', { cx: x, cy: y, r: 10, fill: 'var(--s-bg)', stroke: 'var(--s-ink)', 'stroke-width': 5, opacity: off ? 0.3 : 1 }))
      svg.append(make('text', { x: left ? x - 20 : x + 20, y: y + (k == 'muc' ? -18 : 7) * tall, 'text-anchor': left ? 'end' : 'start', fill: 'var(--s-ink)', stroke: 'var(--s-bg)', 'stroke-width': 6, 'paint-order': 'stroke', opacity: off ? 0.35 : 1 }, name + time))
    }
    for (const b of bar.children) { const p = b.dataset.id == on; b.setAttribute('aria-pressed', p); b.style.background = p ? 'var(--s-ink)' : 'transparent'; b.style.color = p ? 'var(--s-bg)' : 'var(--s-ink)' }
  }
  for (const l of L) {
    const b = make('button', { type: 'button', 'data-id': l.id, style: `font:600 16px var(--s-bf,inherit);min-height:46px;padding:8px 16px;border:0;border-bottom:6px solid ${l.c};cursor:pointer` }, l.name)
    b.onclick = () => { on = on == l.id ? '' : l.id; times = true; draw() }
    bar.append(b)
  }
  draw()
  phone.addEventListener('change', draw)
  el.append(svg, bar)
  el.addEventListener('culm-act', e => {
    const { name, input, reply } = e.detail
    e.preventDefault()
    const read = l => ({ line: l.id, name: l.name, runs: 'every night, both ways', stops: l.stops.map(([s, t]) => ({ code: s, station: S[s][0], time: t })) })
    if (name == 'read_line') return reply(input.line ? read(L.find(l => l.id == input.line)) : L.map(read))
    if (!input.line) return reply({ ok: false, reason: 'Give a line, N1 to N6.' })
    on = input.line; times = input.times ?? true
    draw()
    reply({ highlighted: on, times })
  })
}
