// Sorting. Culm's list tools filter, page and turn a list; none of them sorts one.
export default function (el) {
  const list = el.querySelector('ul')
  const rows = [...list.children]
  const price = r => +([...r.querySelectorAll('p')].map(p => p.textContent.match(/£(\d+)/)).find(Boolean) || [0, 0])[1]
  const select = el.querySelector('select')
  // A bound row cannot be one link, so its picture follows the link in its name.
  rows.forEach(r => {
    const img = r.querySelector('img')
    const a = r.querySelector('a')
    if (img && a) {
      img.style.cursor = 'pointer'
      img.onclick = () => a.click()
    }
  })
  select.addEventListener('change', () => {
    const by = { low: (a, b) => price(a) - price(b), high: (a, b) => price(b) - price(a) }[select.value]
    list.append(...(by ? [...rows].sort(by) : rows))
  })
}
