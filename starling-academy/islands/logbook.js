const KEY = 'starling-log'
const ROWS = ['sky', 'parallax', 'colour']
const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
export default function (el) {
  const draw = () => {
    const done = read()
    for (const r of ROWS) el.querySelector(`#w-progresss${r}`).textContent = done.includes(r) ? 'done ✓' : 'not yet'
    const n = ROWS.filter(r => done.includes(r)).length
    el.querySelector('#w-progresslogsum').textContent = n === 3 ? 'All three. Page four opens on 12 January.' : n ? `${n} of 3 ticked.` : 'Nothing ticked yet. North is the place to start.'
    return ROWS.map(r => ({ lesson: el.querySelector(`#w-progresst${r}`).textContent, done: done.includes(r) }))
  }
  draw()
  const act = e => {
    e.preventDefault()
    if (e.detail.name === 'clear_logbook') localStorage.removeItem(KEY)
    e.detail.reply({ lessons: draw() })
  }
  el.addEventListener('culm-act', act)
  addEventListener('storage', draw)
  return () => removeEventListener('storage', draw)
}
