// The hand-off from product to bag. Culm's own states hold the choice (data-s-colour, data-s-size); this reads them.
export default function (el, s) {
  const p = JSON.parse(s.piece)
  p.text = s.text
  p.colours = Object.fromEntries([s.c0, s.c1, s.c2].filter(Boolean).map(c => JSON.parse(c)).map(c => [c.key, c]))
  const holder = el.closest('[data-s-colour]')
  const add = el.querySelector('button')
  const label = add.querySelector('span') || add
  const pick = () => {
    const c = p.colours[holder.dataset.sColour]
    const size = holder.dataset.sSize
    const i = p.sizes.findIndex(s => s.toLowerCase().replace(/ /g, '-') == size)
    const left = c.stock[i] || 0
    return { c, i, left, none: c.stock.every(n => !n) }
  }
  const choices = [...holder.querySelectorAll('button[data-s-on]')].flatMap(b => {
    const m = b.dataset.sOn.match(/^click:set:(colour|size):([\w-]+)/)
    return m ? [{ b, key: m[1] == 'colour' ? 'sColour' : 'sSize', to: m[2] }] : []
  })
  const draw = () => {
    const { i, left, none } = pick()
    add.disabled = none
    label.textContent = none ? 'All sold' : i < 0 || !left ? 'Choose a size' : 'Add to bag'
    // Say the chosen colour and size to a screen reader too.
    for (const { b, key, to } of choices) b.setAttribute('aria-pressed', String(holder.dataset[key] == to))
  }
  const seen = new MutationObserver(draw)
  seen.observe(holder, { attributes: true })
  add.onclick = () => {
    const { c, i, left } = pick()
    if (i < 0 || !left) {
      const first = [...document.querySelectorAll('button')].find(b => b.offsetParent && !b.disabled && p.sizes.includes(b.textContent.trim()))
      first?.scrollIntoView({ block: 'center' })
      first?.focus()
      return
    }
    const size = p.sizes[i]
    let bag = []
    try {
      bag = JSON.parse(localStorage.getItem('oru-bag') || '[]')
    } catch {}
    const same = bag.find(x => x.id == p.id && x.colour == c.name && x.size == size)
    if (same) same.q = Math.min(left, same.q + 1)
    else bag.push({ id: p.id, name: p.name, colour: c.name, size, price: c.price + (size == 'XL' ? p.xl : 0), img: c.img, max: left, q: 1 })
    try {
      localStorage.setItem('oru-bag', JSON.stringify(bag))
    } catch {}
    dispatchEvent(new CustomEvent('oru-bag', { detail: bag }))
    document.querySelector('#w-drawer')?.showModal?.()
  }
  // Structured data for search engines.
  const ld = document.createElement('script')
  ld.type = 'application/ld+json'
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Oru ' + p.name,
    description: p.text,
    brand: { '@type': 'Brand', name: 'Oru' },
    image: Object.values(p.colours).map(c => new URL(c.img, location).href),
    offers: Object.values(p.colours).map(c => ({
      '@type': 'Offer',
      priceCurrency: 'GBP',
      price: c.price,
      itemOffered: { '@type': 'Product', name: p.name + ', ' + c.name, color: c.name },
      availability: 'https://schema.org/' + (c.stock.some(n => n) ? 'InStock' : 'SoldOut'),
    })),
  })
  el.append(ld)
  draw()
  return () => seen.disconnect()
}
