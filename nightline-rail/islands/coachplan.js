// Coach 7 from above: 24 berths in 12 compartments, lower (odd) and upper (even).
export default async function mount(el, settings, ctx) {
  let rows = await ctx.load('berths')
  const grid = document.createElement('div'), say = document.createElement('p')
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:8px;padding:14px;border:3px solid var(--s-ink);border-radius:14px 60px 60px 14px'
  grid.setAttribute('role', 'group')
  grid.setAttribute('aria-label', 'Berths in coach 7')
  say.setAttribute('role', 'status')
  say.style.cssText = 'margin:12px 0 0;font-size:16px'
  const mine = () => rows.find(r => r.mine)
  const tell = () => (say.textContent = mine() ? `Berth ${mine().n} is yours, ${mine().n % 2 ? 'lower' : 'upper'}.` : 'No berth picked. Odd numbers are lower, even are upper.')
  const draw = () => {
    const at = [...grid.children].indexOf(document.activeElement)
    grid.replaceChildren(...rows.map(r => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = r.n
      b.disabled = r.taken
      b.setAttribute('aria-pressed', !!r.mine)
      b.setAttribute('aria-label', `Berth ${r.n}, ${r.n % 2 ? 'lower' : 'upper'}${r.taken ? ', taken' : ''}`)
      b.style.cssText = `min-height:46px;border-radius:6px;font:600 16px inherit;font-family:inherit;border:2px solid var(--s-ink);cursor:${r.taken ? 'not-allowed' : 'pointer'};color:${r.mine ? '#0b2233' : 'var(--s-ink)'};background:${r.mine ? '#ffcf4a' : 'transparent'};${r.taken ? 'border-style:dashed;opacity:.45;text-decoration:line-through' : ''}`
      b.onclick = () => pick(r.n)
      return b
    }))
    if (at >= 0) grid.children[at].focus()
    tell()
  }
  const free = () => rows.filter(r => !r.taken).map(r => r.n)
  async function pick(n) {
    if (!free().includes(n)) return { ok: false, reason: `Berth ${n} is taken or does not exist.`, free: free() }
    try { await ctx.load('berth', { berth: n }) } catch { say.textContent = 'That berth could not be held. Try another.'; return { ok: false, reason: 'The server refused this berth.', free: free() } }
    rows = await ctx.load('berths')
    draw()
    return { ok: true, berth: n, position: n % 2 ? 'lower' : 'upper' }
  }
  draw()
  el.append(grid, say)
  el.addEventListener('culm-act', e => {
    const { name, input, reply } = e.detail
    e.preventDefault()
    if (name == 'pick_berth') pick(input.berth).then(reply)
    else reply({ free: free(), taken: rows.filter(r => r.taken).map(r => r.n), yours: mine()?.n ?? null })
  })
}
