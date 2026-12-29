import { mountSurface } from '/mount.js'

const $ = id => document.getElementById(id)
const entries = new Map()
const still = matchMedia('(prefers-reduced-motion: reduce)')
const wide = matchMedia('(min-width: 1180px)')
const phone = matchMedia('(max-width: 640px)')

const post = async (path, body) => {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    return res.status
  } catch {
    say('The desk is not answering. Check your connection and try again.')
    return 0
  }
}

/** The mount has no live region of its own, so every change a person should hear about is said here. */
const say = text => {
  $('said').textContent = ''
  requestAnimationFrame(() => ($('said').textContent = text))
}

// Patches wait for one frame, so a burst of lines is drawn once.
const queue = []
let waiting = false
const receive = (entry, patch, revision) => {
  queue.push([entry, patch, revision])
  if (waiting) return
  waiting = true
  requestAnimationFrame(() => {
    waiting = false
    let missed = false
    for (const [e, p, r] of queue.splice(0)) {
      const before = ids(e)
      const focused = e.sheet.shadowRoot.activeElement
      if (e.view.patch(p)) {
        if (Number.isInteger(r)) e.revision = r
        ink(e, before)
        // the pressed button went with its row: keep the keyboard in this answer, not at the top of the page
        if (focused && !e.sheet.shadowRoot.activeElement) e.el.querySelector('h2').focus({ preventScroll: true })
      } else missed = true
    }
    // the stream greets each new connection with full states
    if (missed) connect()
  })
}

// New lines soak in. A surface refuses motion and the page's CSS stops at its shadow root, so the page animates the elements itself.
const ids = e => new Set([...e.sheet.shadowRoot.querySelectorAll('[data-id]')].map(x => x.dataset.id))
const ink = (e, before) => {
  if (still.matches || !before.size) return
  for (const x of e.sheet.shadowRoot.querySelectorAll('[data-id]'))
    if (!before.has(x.dataset.id) && before.has(x.parentElement?.dataset.id))
      x.animate([{ opacity: 0, filter: 'blur(3px)' }, { opacity: 1, filter: 'none' }], { duration: 420, easing: 'ease-out' })
}

const act = (entry, e) => {
  if (e.kind !== 'goTo') return void post('/event', { entry: entry.id, event: e, revision: entry.revision })
  const url = new URL(e.href)
  if (url.origin === location.origin && url.hash === '#ask-owed') ask('Who owes me money?')
  else say('That link leads outside your books, so it was not opened.')
}

const open = message => {
  let entry = entries.get(message.id)
  if (!entry) {
    // importNode, not cloneNode: the mount cannot style an element that still belongs to the template's own document
    const el = document.importNode($('entry').content.firstElementChild, true)
    const sheet = el.querySelector('.sheet')
    el.id = `folio-${message.id}`
    el.querySelector('.folio').textContent = `Folio ${message.id}`
    el.querySelector('h2').textContent = message.question
    el.querySelector('h2').id = `q-${message.id}`
    el.querySelector('h2').tabIndex = -1
    el.setAttribute('aria-labelledby', `q-${message.id}`)
    el.querySelector('.proof').open = wide.matches
    entry = { id: message.id, el, sheet, revision: undefined }
    entry.view = mountSurface(sheet, { onAction: e => act(entry, e) })
    entries.set(message.id, entry)
    $('book').append(el)
    $('blank').hidden = true
    const link = document.createElement('a')
    link.href = `#folio-${message.id}`
    link.textContent = message.question
    const li = document.createElement('li')
    li.append(link)
    $('folios').append(li)
  }
  entry.el.querySelector('.proof ol').replaceChildren()
  for (const p of message.proof) proof(entry, p)
  entry.el.toggleAttribute('data-writing', !message.done)
  entry.view.patch(message.patch)
  entry.revision = message.revision
  return entry
}

const proof = (entry, p) => {
  const box = entry.el.querySelector('.proof')
  const list = box.querySelector('ol')
  const head = box.querySelector('summary')
  if (p.type === 'sum') {
    const n = list.childElementCount
    if (!n) return
    head.textContent = p.left
      ? `${p.left} ${p.left === 1 ? 'line' : 'lines'} could not be put right`
      : `${n} ${n === 1 ? 'correction' : 'corrections'}`
    return
  }
  const li = document.createElement('li')
  const struck = document.createElement('s')
  struck.textContent = p.type === 'cut' ? p.dropped.trim() : p.wrote.trim()
  const why = document.createElement('p')
  why.textContent = p.type === 'cut' ? 'The answer was cut off here. The half line was left out, then finished.' : p.why[0]
  li.append(struck, why)
  list.append(li)
  box.hidden = false
  head.textContent = 'Correcting…'
}

let source
const connect = () => {
  source?.close()
  source = new EventSource('/events')
  source.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.type === 'say') return say(m.text)
    if (m.type === 'hello') {
      scheme(m.scheme)
      m.entries.forEach(open)
      return
    }
    if (m.type === 'entry') {
      const entry = open(m)
      entry.el.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' })
      return say('Writing the answer.')
    }
    const entry = entries.get(m.entry)
    if (!entry) return
    if (m.type === 'patch') receive(entry, m.patch, m.revision)
    if (m.type === 'refused' || m.type === 'cut') proof(entry, m)
    if (m.type === 'done') {
      proof(entry, { ...m, type: 'sum' })
      entry.el.removeAttribute('data-writing')
      const n = entry.el.querySelectorAll('.proof li').length
      say(`Answer ready: ${m.question.replace(/[^?!.]$/, '$&.')}${n ? ` ${n} ${n === 1 ? 'correction' : 'corrections'} made.` : ''}`)
    }
  }
}

const ask = async question => {
  const status = await post('/ask', { question })
  if (status === 409) say('One answer at a time. This one is nearly done.')
  if (status === 429) say('This book is full. Clear your cookies to start a new one.')
  return status === 202
}
$('ask').addEventListener('submit', async e => {
  e.preventDefault()
  const box = $('question')
  if (await ask(box.value)) box.value = ''
})
$('prompts').addEventListener('click', e => e.target.closest('button') && ask(e.target.textContent))

const scheme = value => {
  document.documentElement.dataset.scheme = value
  document.querySelector(`[name=scheme][value=${value}]`).checked = true
}
document.querySelector('.scheme').addEventListener('change', e => {
  scheme(e.target.value)
  post('/view', { scheme: e.target.value })
})
const fit = () => post('/view', { layout: phone.matches ? 'phone' : 'tablet' })
phone.addEventListener('change', fit)

connect()
source.addEventListener('open', fit, { once: true })
