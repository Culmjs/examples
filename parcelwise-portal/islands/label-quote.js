// The label price: reads the rate card of this site, follows the return form's fields, and answers quoteReturnLabel.
export default async function (el) {
  const rates = await (await fetch('/assets/rates.json')).json()
  const price = el.querySelector('#w-qprice'), note = el.querySelector('#w-qnote')
  const field = k => document.querySelector(`#w-retform [data-key="${k}"], form [data-key="${k}"]`)
  const money = n => rates.currency + n.toFixed(2)
  const quote = ({ method = 'shop', weight = 2, reason = '' }) => {
    const m = rates.methods[method]
    if (!m || !(weight > 0) || weight > rates.maxKg) return { error: `Use method shop, locker or collect, and a weight up to ${rates.maxKg} kg.` }
    const free = rates.freeReasons.includes(reason)
    return { cost: money(free ? 0 : m.base + m.perKg * Math.ceil(weight)), method: m.label, weightKg: weight, free }
  }
  const draw = input => {
    const q = quote(input)
    if (q.error) return q
    price.textContent = q.free ? 'Free' : q.cost
    note.textContent = `${q.method}, ${q.weightKg} kg.${q.free ? ' No charge for this reason.' : ''}`
    return q
  }
  const read = () => {
    if (field('method').value) draw({ method: field('method').value, weight: +field('weight').value, reason: field('reason').value })
  }
  document.addEventListener('input', read)
  el.addEventListener('culm-act', e => {
    if (e.detail.name !== 'quoteReturnLabel') return
    e.preventDefault()
    e.detail.reply(draw(e.detail.input))
  })
  return () => document.removeEventListener('input', read)
}
