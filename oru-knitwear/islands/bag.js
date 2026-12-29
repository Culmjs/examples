// The bag. One module, five views; localStorage is the only state, so it survives navigation, reloads and other tabs.
const KEY = 'oru-bag'
const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
const save = v => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v))
  } catch {}
  dispatchEvent(new CustomEvent('oru-bag', { detail: v }))
}
const make = (tag, css, text) => {
  const n = document.createElement(tag)
  n.style.cssText = css
  if (text != null) n.textContent = text
  return n
}
const pounds = n => '£' + n
export default function (el, { view }) {
  let live
  const draw = e => {
    const items = e?.detail || read()
    const n = items.reduce((a, i) => a + i.q, 0)
    const total = items.reduce((a, i) => a + i.q * i.price, 0)
    // keep the keyboard where it was: every redraw replaces the buttons
    const held = el.contains(document.activeElement) && document.activeElement.dataset.k
    if (view == 'count') {
      el.style.cssText = 'display:grid;place-items:center'
      el.textContent = n
      el.setAttribute('aria-label', n + (n == 1 ? ' piece' : ' pieces') + ' in the bag')
      el.setAttribute('role', 'status')
      return
    }
    el.replaceChildren()
    if (!n) {
      const a = make('a', 'color:inherit;text-underline-offset:4px', 'See what is on the line')
      a.href = '/pieces'
      el.append(make('p', 'margin:0 0 12px', 'Nothing in it yet.'), a)
      return
    }
    const big = view == 'page'
    const list = make('ul', 'list-style:none;margin:0;padding:0')
    items.forEach((it, i) => {
      const li = make('li', `display:grid;grid-template-columns:${big ? 'clamp(96px,18vw,180px)' : '72px'} 1fr auto;gap:${big ? 24 : 14}px;padding:0 0 20px;margin:0 0 20px;border-bottom:1px solid var(--s-line,#aab0a8)`)
      const img = make('img', 'width:100%;height:auto;aspect-ratio:4/5;object-fit:cover;display:block')
      img.src = it.img
      img.alt = ''
      const mid = make('div', 'min-width:0')
      const a = make('a', 'color:inherit;text-decoration:none;font-weight:600', it.name)
      a.href = '/pieces/' + it.id
      mid.append(a, make('div', 'font-size:15px;margin:2px 0 8px', it.colour + ', ' + it.size))
      if (view != 'summary') {
        const row = make('div', 'display:flex;align-items:center;gap:4px')
        const step = (label, text, by) => {
          const b = make('button', 'min-width:40px;height:40px;border:1px solid currentColor;background:none;color:inherit;font:inherit;cursor:pointer', text)
          b.type = 'button'
          b.setAttribute('aria-label', label + ' ' + it.name)
          b.dataset.k = i + text
          b.onclick = () => {
            const next = read()
            if (!next[i]) return
            next[i].q = Math.min(next[i].max, next[i].q + by)
            save(next.filter(x => x.q > 0))
          }
          if (by > 0 && it.q >= it.max) {
            b.disabled = true
            b.style.opacity = 0.35
          }
          return b
        }
        row.append(step('One fewer', '−', -1), make('span', 'min-width:32px;text-align:center', it.q), step('One more', '+', 1))
        mid.append(row)
        if (it.q >= it.max) mid.append(make('div', 'font-size:14px;margin-top:6px', 'That is all we have.'))
      } else mid.append(make('div', 'font-size:15px', it.q + (it.q > 1 ? ' pieces' : ' piece')))
      li.append(img, mid, make('span', 'white-space:nowrap', pounds(it.q * it.price)))
      list.append(li)
    })
    const sum = make('p', 'display:flex;justify-content:space-between;margin:0;font-size:22px;font-weight:600')
    sum.append(make('span', '', 'Total'), make('span', '', pounds(total)))
    sum.dataset.total = total
    el.append(list, sum)
    if (view != 'summary') {
      const go = make('div', 'display:flex;gap:12px;margin-top:24px;flex-wrap:wrap')
      const link = (href, text, css) => {
        const a = make('a', 'flex:1 1 140px;box-sizing:border-box;text-align:center;padding:14px 16px;text-decoration:none;border:1px solid var(--s-ink);' + css, text)
        a.href = href
        go.append(a)
      }
      link('/checkout', 'Check out', 'background:var(--s-ink);color:var(--s-bg)')
      if (!big) link('/bag', 'Open the bag', 'color:inherit')
      el.append(go)
    }
    if (held) (el.querySelector(`[data-k="${held}"]:not(:disabled)`) || el.querySelector('button'))?.focus()
  }
  if (view == 'clear') return save([])
  const other = e => e.key == KEY && draw()
  addEventListener('oru-bag', draw)
  addEventListener('storage', other)
  draw()
  return () => {
    removeEventListener('oru-bag', draw)
    removeEventListener('storage', other)
  }
}
