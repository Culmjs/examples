/**
 * Fjordline Stay Quote Calculator — progressive island.
 * - keep: true preserves fallback markup and emits stable #w-<nodeId> hooks.
 * - fetch: "self" loads /assets/pricing.json from the site's own origin.
 */
export default async function mount(el, settings) {
  const res = await fetch('/assets/pricing.json')
  if (!res.ok) throw new Error(`Pricing fetch failed: ${res.status}`)
  const data = await res.json()
  const { cabins, rates, incGuests, extraNok, saunaNok } = data

  const clamp = (value, min, max) => Math.max(min, Math.min(max, Math.round(value)))
  const byId = id => el.querySelector(`#w-${id}`)

  const statusEl = byId('cm')
  const totalEl = byId('ct')
  const breakdownEl = byId('cb')
  const nightsEl = byId('cn')
  const guestsEl = byId('cg')
  const saunaBtn = byId('cs')

  const cabinIds = Object.keys(cabins)
  const currencyIds = Object.keys(rates).map(code => code.toLowerCase())

  let cabin = cabins[settings?.cabin] ? settings.cabin : 'skygge'
  let nights = clamp(Number(settings?.nights) || 3, 1, 14)
  let guests = 2
  let sauna = false
  let currency = 'NOK'

  const render = () => {
    nights = clamp(nights, 1, 14)
    guests = clamp(guests, 1, 6)
    const chosen = cabins[cabin]
    const rate = rates[currency]
    const extra = Math.max(0, guests - incGuests)
    const nightlyNok = chosen.baseNok + extra * extraNok + (sauna ? saunaNok : 0)
    const total = Math.round(nightlyNok * nights * rate.factor)
    const formatted = `${rate.symbol}${total.toLocaleString('en-US')}`

    if (statusEl) statusEl.textContent = 'LIVE PRICING SYNCED · /ASSETS/PRICING.JSON'
    if (totalEl) totalEl.textContent = formatted
    if (breakdownEl) breakdownEl.textContent = `${chosen.name} · ${nights}n · ${guests}g${sauna ? ' · Cedar Sauna' : ''}`
    if (nightsEl) nightsEl.textContent = `${nights}n`
    if (guestsEl) guestsEl.textContent = `${guests}g`
    if (saunaBtn) {
      const lbl = saunaBtn.querySelector('[data-s-label]') || saunaBtn
      lbl.textContent = `Sauna: ${sauna ? 'On' : 'Off'}`
      saunaBtn.setAttribute('aria-pressed', String(sauna))
    }
    const markActive = (btn, active) => {
      if (!btn) return
      btn.setAttribute('aria-pressed', String(active))
      btn.style.background = active ? 'var(--s-brand)' : ''
      btn.style.color = active ? 'var(--s-bg)' : ''
      btn.style.borderColor = active ? 'var(--s-brand)' : ''
    }
    for (const id of cabinIds) markActive(byId(id), id === cabin)
    for (const id of currencyIds) markActive(byId(id), id.toUpperCase() === currency)
    return { cabin, nights, guests, sauna, currency, total, formatted }
  }

  const actions = {
    n0: () => { nights -= 1 },
    n1: () => { nights += 1 },
    g0: () => { guests -= 1 },
    g1: () => { guests += 1 },
    cs: () => { sauna = !sauna },
  }

  const interactiveIds = [...cabinIds, ...currencyIds, 'n0', 'n1', 'g0', 'g1', 'cs']
  for (const id of interactiveIds) {
    const node = byId(id)
    if (node && node.tagName !== 'BUTTON') {
      node.setAttribute('role', 'button')
      node.tabIndex = 0
    }
  }

  const triggerKey = key => {
    if (actions[key]) {
      actions[key]()
      render()
    } else if (cabins[key]) {
      cabin = key
      render()
    } else if (rates[key.toUpperCase()]) {
      currency = key.toUpperCase()
      render()
    }
  }

  const onClick = ev => {
    const btn = ev.target.closest('[id^="w-"]')
    if (!btn || !el.contains(btn)) return
    triggerKey(btn.id.slice(2))
  }

  const onKeyDown = ev => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return
    const btn = ev.target.closest('[id^="w-"]')
    if (!btn || !el.contains(btn)) return
    const key = btn.id.slice(2)
    if (actions[key] || cabins[key] || rates[key.toUpperCase()]) {
      ev.preventDefault()
      triggerKey(key)
    }
  }

  const onAct = ev => {
    const { name, input = {}, reply } = ev.detail || {}
    if (name === 'select_cabin') {
      ev.preventDefault()
      if (!cabins[input.cabin]) return reply({ ok: false, error: 'unknown cabin' })
      cabin = input.cabin
      return reply(render())
    }
    if (name === 'toggle_sauna') {
      ev.preventDefault()
      sauna = typeof input.enabled === 'boolean' ? input.enabled : !sauna
      return reply(render())
    }
    if (name === 'calculate_stay') {
      ev.preventDefault()
      if (input.cabin && cabins[input.cabin]) cabin = input.cabin
      if (typeof input.nights === 'number') nights = input.nights
      if (typeof input.guests === 'number') guests = input.guests
      if (typeof input.sauna === 'boolean') sauna = input.sauna
      if (input.currency && rates[input.currency]) currency = input.currency
      return reply(render())
    }
  }

  el.addEventListener('click', onClick)
  el.addEventListener('keydown', onKeyDown)
  el.addEventListener('culm-act', onAct)
  render()

  return () => {
    el.removeEventListener('click', onClick)
    el.removeEventListener('keydown', onKeyDown)
    el.removeEventListener('culm-act', onAct)
  }
}
