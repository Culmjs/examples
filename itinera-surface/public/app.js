import { mountSurface } from '/mount.js'

const $ = id => document.getElementById(id)
const sid = crypto.randomUUID()
const views = new Map()
const stage = $('stage')
const post = (path, body) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sid, ...body }) })
window.itinera = { views, received: 0, missed: 0, errors: [], violations: [] }
document.addEventListener('securitypolicyviolation', e => window.itinera.violations.push(`${e.violatedDirective} ${e.blockedURI}`))

const say = (cls, text, tag = 'p') => {
  const p = document.createElement(tag)
  p.className = cls
  p.textContent = text
  $('talk').append(p)
  $('talk').scrollTop = 1e6
  return p
}

const show = id => {
  $('empty').hidden = true
  for (const [k, v] of views) {
    v.el.hidden = k !== id
    if (k === id) v.button.setAttribute('aria-current', 'true')
    else v.button.removeAttribute('aria-current')
    v.button.textContent = k === id ? 'On the page now' : 'Show this again'
  }
  stage.scrollTop = 0
}

const open = (id, m) => {
  const el = document.createElement('div')
  el.className = 'view'
  stage.append(el)
  const button = say('', '', 'button')
  button.addEventListener('click', () => show(id))
  views.set(id, { el, button, queue: [], view: mountSurface(el, { onAction: event => post('/event', { entry: id, event }) }) })
  show(id)
}

// patches are drawn together in one frame; a missed one is mended with one snapshot
const receive = (id, list) => {
  const v = views.get(id)
  v.queue.push(...list)
  if (v.waiting) return
  v.waiting = true
  requestAnimationFrame(() => {
    v.waiting = false
    for (const patch of v.queue.splice(0)) {
      try {
        window.itinera.received++
        if (v.view.patch(patch)) v.asked = false
        else if (!v.asked) {
          v.asked = true
          window.itinera.missed++
          post('/snapshot', { entry: id })
        }
      } catch (e) {
        window.itinera.errors.push(e.message)
        console.error(e)
      }
    }
  })
}

const events = new EventSource(`/events?sid=${sid}`)
events.onmessage = ({ data }) => {
  const m = JSON.parse(data)
  if (m.type === 'patches') receive(m.entry, m.patches)
  if (m.question) say('me', m.question)
  if (m.type === 'say') say('them', m.text)
  if (m.type === 'entry') {
    stage.setAttribute('aria-busy', 'true')
    say('them', m.say)
    open(m.entry, m)
  }
  if (m.type === 'done') {
    stage.setAttribute('aria-busy', 'false')
    if (m.repaired) say('', 'My first form was refused, so I wrote it again without a drop-down.', 'small')
  }
}

$('ask').addEventListener('submit', e => {
  e.preventDefault()
  if (!$('question').value.trim()) return
  post('/ask', { question: $('question').value })
  $('question').value = ''
})
$('ideas').addEventListener('click', e => e.target.closest('button') && post('/ask', { question: e.target.closest('button').textContent }))
document.querySelector('.scheme').addEventListener('change', e => {
  document.documentElement.dataset.scheme = e.target.value
  post('/scheme', { scheme: e.target.value })
})

// the surface is told the width it really has, not the window's
let layout
const measure = () => {
  const w = stage.clientWidth
  const next = w >= 1000 ? 'desktop' : w >= 560 ? 'tablet' : 'phone'
  if (next !== layout) post('/layout', { layout: (layout = next) })
}
events.onopen = () => { layout = undefined; measure() }
new ResizeObserver(() => events.readyState === 1 && measure()).observe(stage)
