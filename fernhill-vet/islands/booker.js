// Books a visit, or moves or cancels the one named by ?move=<id>. The server decides everything; this draws and asks.
// An agent's bookVisit only fills this in: the visitor presses the button.
const CSS = `.bk{display:grid;grid-template-columns:1fr 340px;gap:40px;margin-top:36px}.bk *{box-sizing:border-box}
.bk h2,.bk button,.bk legend{font-family:Gabarito,sans-serif;font-weight:700;margin:0}.bk h2{font-size:32px;line-height:1.1}
.bk fieldset{border:0;margin:0 0 22px;padding:0;display:grid;grid-template-columns:230px 1fr;gap:12px;align-items:start}.bk legend{float:left;font-size:19px;padding:11px 0}
.bk .t{display:flex;flex-wrap:wrap;gap:10px}.bk .t button{padding:10px 14px}.bk button{font-size:18px;border:2px solid #143A35;background:#fff;color:#143A35;border-radius:24px;padding:10px 18px;min-height:46px;cursor:pointer}
.bk button:hover{background:#BFE0DC}.bk button[aria-pressed=true]{background:#143A35;color:#F7F7F0}.bk button:disabled{border-color:#D5DBD0;color:#5d706c;background:none;text-decoration:line-through;cursor:default}
.bk :focus-visible{outline:3px solid #143A35;outline-offset:3px}.bk .p{background:#F5B83D;border-radius:32px;padding:28px;display:grid;gap:16px;align-content:start;position:sticky;top:20px;align-self:start}
.bk label{display:grid;gap:6px;font-weight:700}.bk select,.bk input{font:inherit;font-weight:400;height:48px;border:2px solid #143A35;border-radius:14px;background:#fff;color:#143A35;padding:0 12px;width:100%}
.bk .go{background:#143A35;color:#F7F7F0;padding:14px 22px}.bk .go:hover{background:#2F6B4A}.bk p{margin:0}.bk .ai{background:#F7F7F0;border-radius:18px;padding:14px 16px;font-weight:700}.bk .m{font-weight:700}.bk [hidden]{display:none}
@media(max-width:1024px){.bk{grid-template-columns:1fr}.bk .p{position:static}}@media(max-width:600px){.bk{gap:28px}.bk fieldset{grid-template-columns:1fr;gap:4px}.bk .t{display:grid;grid-template-columns:1fr 1fr 1fr}.bk .t button{padding:10px 4px}}`
const make = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props)
  e.append(...kids)
  return e
}
export default async function (el, _settings, ctx) {
  let times = [], pets = [], moving, chosen = '', alive = true
  const id = new URLSearchParams(location.search).get('move')
  const title = make('h2')
  const days = make('div')
  const picked = make('p')
  const pet = make('select', { name: 'pet' })
  const why = make('input', { name: 'why', maxLength: 80, placeholder: 'Limping since Sunday' })
  const petBox = make('label', {}, 'Which animal', pet), whyBox = make('label', {}, 'What for', why)
  const ai = make('p', { className: 'ai', hidden: true, textContent: 'Your assistant filled this in. Check it, then press the button if you agree.' })
  const go = make('button', { className: 'go', type: 'button' })
  const drop = make('button', { type: 'button', hidden: true, textContent: 'Cancel this visit' })
  const note = make('p', { className: 'm' })
  note.setAttribute('role', 'status')
  const panel = make('div', { className: 'p' }, title, picked, ai, petBox, whyBox, go, drop, note)
  const box = make('div', { className: 'bk' }, days, panel)
  const signed = () => ctx.get('signed') === 'yes'

  const draw = () => {
    const t = times.find(x => x.id === chosen)
    picked.textContent = t ? `${t.day}, ${t.time}, with ${t.vet}` : 'Choose a time from the list.'
    for (const b of days.querySelectorAll('button')) b.setAttribute('aria-pressed', b.value === chosen)
    petBox.hidden = whyBox.hidden = !!moving || !signed()
    drop.hidden = !moving
    title.textContent = moving ? `Move ${moving.pet}'s visit` : 'Your visit'
    go.textContent = !signed() ? 'Sign in to book' : moving ? 'Move the visit' : 'Book it'
  }
  const load = async () => {
    times = await ctx.load('slots')
    if (!alive) return
    days.replaceChildren(
      ...[...new Set(times.map(x => x.day))].map(d =>
        make('fieldset', {}, make('legend', { textContent: d }), make('div', { className: 't' },
          ...times.filter(x => x.day === d).map(x => {
            const b = make('button', { type: 'button', value: x.id, textContent: x.time, disabled: !x.free })
            b.setAttribute('aria-label', `${x.day} ${x.time}, ${x.vet}`)
            return b
          }))),
      ),
    )
    draw()
  }
  // `fetch` and not ctx.load: a refusal here must say whether the time went (409) or the session did (401)
  const send = async (path, body) => {
    go.disabled = drop.disabled = true
    note.textContent = 'One moment.'
    try {
      const r = await fetch('/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (r.status === 401) {
        ctx.set('signed', 'ended')
        note.textContent = 'You were signed out after a quiet spell. Nothing was booked: sign in, then choose again.'
      } else if (r.status === 409) {
        chosen = ''
        note.textContent = 'Someone just took that time. Here are the ones left.'
        await load()
      } else if (!r.ok) throw 0
      else {
        note.textContent = 'Done. ' + (await r.json()).done
        chosen = why.value = ''
        moving = undefined
        ai.hidden = true
        await load()
      }
    } catch {
      note.textContent = 'The diary did not answer. Look at your visits before you try again.'
    }
    go.disabled = drop.disabled = false
    draw()
  }
  days.addEventListener('click', e => {
    const b = e.target.closest('button')
    if (b) (chosen = b.value), (ai.hidden = true), draw()
  })
  go.addEventListener('click', () => {
    if (!signed()) return location.assign('/sign-in')
    if (!chosen) return (note.textContent = 'Choose a time first.')
    send('book', moving ? { slot: chosen, move: moving.id } : { slot: chosen, pet: pet.value, why: why.value })
  })
  drop.addEventListener('click', () => send('cancel', { move: moving.id }))

  document.head.append(make('style', { textContent: CSS, id: 'bk-css' }))
  el.append(box)
  const seen = new MutationObserver(draw)
  seen.observe(document.documentElement, { attributes: true, attributeFilter: ['data-v-signed'] })
  const mine = async () => {
    pets = await ctx.load('pets')
    pet.replaceChildren(...pets.map(p => make('option', { textContent: p.name })))
    if (id) moving = (await ctx.load('appointments')).find(a => a.id === id)
  }
  await Promise.all([load(), mine()]).catch(() => (note.textContent = 'The diary did not answer. Ring us and we will book it for you.'))
  draw()

  const acts = {
    listFreeTimes: () => ({ times: times.filter(t => t.free).map(({ id, day, time, vet }) => ({ id, day, time, vet })) }),
    chooseTime: ({ time }) => {
      if (!times.some(t => t.free && t.id === time)) return { ok: false, reason: 'not-free' }
      chosen = time
      draw()
      return { ok: true, chosen }
    },
  }
  const bookVisit = i => {
    if (!signed()) return { ok: false, reason: 'signed-out' }
    const p = pets.find(p => p.name.toLowerCase() === `${i.pet}`.toLowerCase())
    if (!p) return { ok: false, reason: 'unknown-pet', pets: pets.map(p => p.name) }
    const r = acts.chooseTime(i)
    if (!r.ok) return r
    moving = undefined
    pet.value = p.name
    why.value = `${i.why ?? ''}`.slice(0, 80)
    ai.hidden = false
    draw()
    go.focus()
    return { pending: 'visitor' }
  }
  const onBook = e => (e.preventDefault(), e.detail.reply(bookVisit(e.detail.input)))
  document.addEventListener('fernhill-book', onBook)
  el.addEventListener('culm-act', e => {
    const { name, input, reply } = e.detail
    if (!Object.hasOwn(acts, name)) return
    e.preventDefault()
    reply(acts[name](input))
  })
  return () => {
    alive = false
    seen.disconnect()
    document.removeEventListener('fernhill-book', onBook)
    document.getElementById('bk-css')?.remove()
  }
}
