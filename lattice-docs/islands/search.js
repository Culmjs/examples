// Search over assets/search.json. The field and the result area are Culm nodes; this adds the behaviour.
export default function mount(el) {
  const list = el.querySelector('#w-results')
  const hint = list.innerHTML
  const dialog = el.closest('dialog')
  const input = dialog.querySelector('input[type=search]')
  let index
  const open = async () => {
    index ??= await fetch('/assets/search.json').then(r => r.json())
    input.select()
  }
  const show = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length || !index) return void (list.innerHTML = hint)
    const hits = index
      .map(e => ({ e, n: words.reduce((n, w) => (e.t.toLowerCase().includes(w) ? n + 3 : `${e.s} ${e.x}`.toLowerCase().includes(w) ? n + 1 : -99), 0) }))
      .filter(h => h.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 7)
    list.replaceChildren(
      ...(hits.length ? hits : [{ e: { t: 'No results', s: 'Try another word', x: '' } }]).map(({ e }) => {
        const a = document.createElement(e.u ? 'a' : 'p')
        if (e.u) a.href = e.u
        a.style.cssText = 'display:block;margin:0;padding:10px 12px;border-radius:6px;color:inherit;text-decoration:none'
        const t = document.createElement('strong')
        const s = document.createElement('small')
        t.textContent = e.t
        s.textContent = e.s
        s.style.cssText = 'display:block;font-size:13px;opacity:.75'
        a.append(t, s)
        return a
      }),
    )
  }
  input.addEventListener('input', show)
  input.addEventListener('focus', open)
  input.form.addEventListener('submit', e => e.preventDefault())
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target === input) list.querySelector('a')?.click()
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const all = [input, ...list.querySelectorAll('a')]
    all[(all.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus()
    e.preventDefault()
  })
  const key = e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)
    if ((e.key === '/' && !typing) || (e.key === 'k' && (e.metaKey || e.ctrlKey))) {
      e.preventDefault()
      if (!dialog.open) dialog.showModal()
      input.focus()
    }
  }
  document.addEventListener('keydown', key)
  dialog.addEventListener('click', e => e.target.closest('a') && dialog.close())
  return () => document.removeEventListener('keydown', key)
}
