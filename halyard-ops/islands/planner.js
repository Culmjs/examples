// Keeps the page's own figures and adds two controls above them.
export default async (el) => {
  const $ = (id) => el.querySelector('#w-' + id)
  const lanes = await (await fetch('/assets/lanes.json')).json()
  const box = document.createElement('div')
  box.style.cssText = 'display:grid;gap:12px;font-size:13px'
  const css = 'display:block;width:100%;margin-top:6px;font:inherit;color:inherit;accent-color:var(--s-brand);'
  box.innerHTML = `<label>Lane<select style="${css}height:44px;padding:0 10px;background:var(--s-bg);border:1px solid var(--s-line);border-radius:5px"></select></label><label>Loads: <output>14</output><input type="range" min="1" max="40" value="14" style="${css}height:24px"></label>`
  const [select, range, out] = ['select', 'input', 'output'].map((t) => box.querySelector(t))
  select.append(...lanes.map((l, i) => new Option(l.lane, i)))
  const draw = () => {
    const l = lanes[select.value]
    const units = Math.ceil(range.value / l.perUnit)
    out.value = range.value
    $('plvunits').textContent = units
    $('plvcost').textContent = Math.round(units * l.km * l.rate * 2).toLocaleString('en') + ' EUR'
    $('plvlead').textContent = Math.ceil(l.km / 68 + units * 0.5) + ' h'
  }
  box.oninput = draw
  $('plload').replaceWith(box)
  draw()
}
