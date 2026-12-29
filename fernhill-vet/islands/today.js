// The hours are in the page. This marks today's row and rewrites the first line; without it the table still reads.
export default function (el) {
  const now = new Date()
  const row = el.querySelector('#w-d' + ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][now.getDay()])
  const line = el.querySelector('#w-openline')
  if (!row || !line) return
  row.style.background = '#143A35'
  row.setAttribute('aria-current', 'date')
  for (const p of row.children) (p.style.color = '#F7F7F0'), (p.style.fontWeight = 700)
  const t = /(\d+):(\d+) to (\d+):(\d+)/.exec(row.textContent)
  const at = now.getHours() * 60 + now.getMinutes()
  if (!t) line.textContent = 'Closed today, but the phone is not.'
  else if (at < t[1] * 60 + +t[2]) line.textContent = `Opens today at ${t[1]}:${t[2]}.`
  else if (at < t[3] * 60 + +t[4]) line.textContent = `Open now, until ${t[3]}:${t[4]}.`
  else line.textContent = 'Closed for today. The night clinic answers our phone.'
}
