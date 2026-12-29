// Opens the parcel named in the address: /track/?n=PW-4471-2085.
export default function (el, settings, ctx) {
  const n = new URLSearchParams(location.search).get('n')
  if (/^PW-\d{4}-\d{4}$/.test(n)) ctx.set('parcel', n)
  const id = n || ctx.get('parcel')
  if (id) el.firstElementChild.textContent = `Link to this parcel: ${location.origin}/track/?n=${id}`
}
