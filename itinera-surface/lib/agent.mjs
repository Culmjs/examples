// What happens between a question or a press and the patches it causes. Every value from the page is checked here.
import { describeSurface } from '@culmjs/surface'
import { open, profile, registry } from './house.mjs'
import { ROOMS, budgetPatch, comparePatch, dayPatch, mapPatch, prompts, topicOf, waiting } from './model.mjs'
import { areas, budget, costRows, days, pins } from './trip.mjs'
import { page } from './write.mjs'

const sleep = ms => new Promise(r => setTimeout(r, ms))
const int = (s, max) => (/^\d{1,2}$/.test(s) && Number(s) < max ? Number(s) : undefined)

/** The text a real model would get for this profile, plus the house rules `describeSurface` cannot know. */
export const systemPrompt = () => {
  const d = describeSurface(registry, profile, { spelling: 'outline' })
  if (!d.ok) throw new Error(d.problems[0].message)
  return d.text
}

export const openEntry = (id, topic, { layout, scheme, pad = 0 }) => {
  const entry = { id, topic, layout, day: 1, people: 2, room: 0, likes: new Set([0, 1]), busy: false }
  entry.surface = open({ layout, dark: scheme, data: costRows(budget(2)), pad })
  return entry
}

/** Model text in small pieces through the outline stream; refused lines are logged and returned. */
export async function write(entry, text, send, pace = 0) {
  const stream = entry.surface.stream({ spelling: 'outline' })
  const refused = []
  const take = step => {
    for (const l of step.lines) if (!l.ok) refused.push({ line: l.line, problems: l.problems })
    if (step.patches.length) send(step.patches)
  }
  if (!pace) take(stream.write(text))
  else
    for (let i = 0; i < text.length; i += 90) {
      take(stream.write(text.slice(i, i + 90)))
      await sleep(pace)
    }
  const end = stream.close()
  take(end)
  for (const r of refused) console.warn(`refused in ${entry.topic}, line ${r.line}: ${r.problems.map(p => p.message).join(' ')}`)
  return { applied: end.applied, refused }
}

export async function answer(entry, send, pace) {
  const p = prompts[entry.topic]
  entry.busy = true
  try {
    await write(entry, waiting, send)
    await sleep(pace * 40)
    let r = await write(entry, p.write(entry), send, pace)
    // the model gets the refusal back and tries the section again
    if (r.refused.length && p.repair) r = { ...(await write(entry, p.repair(), send, pace)), repaired: r.refused }
    return r
  } finally {
    entry.busy = false
  }
}

const problemWith = input => {
  const day = s => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(s) : NaN)
  if (!String(input.name ?? '').trim()) return 'Tell them your name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email ?? '')) return 'That email address does not look right.'
  if (!(day(input.leave) > day(input.arrive))) return 'You need to leave after you arrive.'
  if (!Number.isInteger(input.guests) || input.guests < 1 || input.guests > 4) return 'The house sleeps one to four people.'
}
const FIELDS = ['name', 'email', 'arrive', 'leave', 'guests', 'wish', 'send']
const lock = off => FIELDS.map(f => `~${f} disabled=${off}`).join('\n') + '\n'

async function book(entry, input, send, pace) {
  if (entry.busy) return
  entry.busy = true
  await write(entry, lock(true) + '=state "Asking the guesthouse"\n*state animate=shimmer\n', send)
  await sleep(pace * 60)
  const bad = problemWith(input)
  if (bad) await write(entry, lock(false) + `*state animate=null color={"style":"coral"}\n=state ${JSON.stringify(bad)}\n`, send)
  else
    await write(entry, `-book\n-rooms\n` + page(['column.done', { base: { bg: { style: 'navy' }, radius: 18, padding: 28, gap: 8 } },
      ['text.donehead', { props: { textStyle: 'head', level: 'h3' }, base: { color: { style: 'onnavy' } }, text: `The ${ROOMS[entry.room].toLowerCase()} is held for you` }],
      ['text.donenote', { props: { textStyle: 'body' }, base: { color: { style: 'onnavy' } }, text: `${String(input.name).trim().slice(0, 60)}, ${input.arrive} to ${input.leave}, ${input.guests} ${input.guests === 1 ? 'guest' : 'guests'}. A note is on its way to ${input.email}.` }]]), send)
  entry.busy = false
  return bad ? undefined : 'Done. The room is held, and you pay when you arrive.'
}

/** One event from the mount. Returns words for the chat, or { ask } when the press is a new question. */
export async function react(entry, e, send, pace) {
  if (e?.kind === 'goTo') {
    const n = int(/#day-(\d)$/.exec(e.href)?.[1] ?? '', 6)
    return n ? { ask: 'day', day: n - 1 } : undefined
  }
  if (e?.kind === 'submit' && e.action === 'book' && entry.topic === 'book') return { say: await book(entry, e.input ?? {}, send, pace) }
  if (e?.kind !== 'press' || typeof e.node !== 'string') return
  const n = int(e.node.replace(/^\D+/, ''), 9)
  const run = text => write(entry, text, send)
  if (e.action === 'ask') return { ask: 'cost' }
  if (e.action === 'like' && n < 4) {
    entry.likes.has(n) ? entry.likes.delete(n) : entry.likes.add(n)
    await run(`~like${n} current=${entry.likes.has(n)}\n`)
  }
  if (e.action === 'day' && days[n - 1]) await run(dayPatch((entry.day = n - 1)))
  if (e.action === 'people') {
    entry.people = Math.min(6, Math.max(1, entry.people + (e.node === 'extra' ? 1 : -1)))
    const r = entry.surface.setData(costRows(budget(entry.people)))
    if (r.ok) send([r.patch])
    await run(budgetPatch(entry.people))
  }
  if (e.action === 'room' && ROOMS[n]) await run(ROOMS.map((_, i) => `~room${i} current=${i === n}`).join('\n') + '\n', (entry.room = n))
  if (e.action === 'pick' && areas[n]) await run(comparePatch(n))
  if (e.action === 'pin' && pins[n]) await run(mapPatch(n))
}

/** The look of a live surface cannot change, so another scheme is a new surface from the same document. */
export const restyle = (entry, scheme) => {
  const { document, revision } = entry.surface.state()
  entry.surface = open({ layout: entry.layout, dark: scheme, data: costRows(budget(entry.people)), document, revision })
  return entry.surface.snapshot()
}
export { topicOf }
