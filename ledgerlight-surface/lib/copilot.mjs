// Runs one model turn against a surface: bytes in, patches and refusals out, then one chance to put refusals right.
import { answer, repair } from './agent.mjs'

/** Feeds one reply to the surface. `wrote` in a refusal is the model's own line, which the surface does not hand back. */
async function pump(surface, { bytes, cut }, emit) {
  const stream = surface.stream({ spelling: 'outline' })
  const decoder = new TextDecoder()
  const lines = []
  const refusals = []
  let tail = ''
  let sent = 0
  const take = step => {
    for (const patch of step.patches) emit({ type: 'patch', patch })
    for (const l of step.lines)
      if (!l.ok) {
        const refusal = {
          line: l.line,
          wrote: lines[l.line - 1] ?? '',
          why: l.problems.map(p => p.message),
        }
        refusals.push(refusal)
        emit({ type: 'refused', ...refusal })
      }
    if (step.lines.some(l => l.ok)) emit({ type: 'taken', count: step.lines.filter(l => l.ok).length })
    if (step.stopped) emit({ type: 'refused', line: 0, wrote: '', why: [step.stopped.message] })
  }
  const feed = text => {
    const all = tail + text
    const end = all.lastIndexOf('\n') + 1
    tail = all.slice(end)
    // the stream counts lines that are not blank, so this list does too
    lines.push(...all.slice(0, end).split('\n').filter(l => l.trim()))
    take(stream.write(all.slice(0, end)))
  }
  for await (const chunk of bytes) {
    sent += chunk.length
    feed(decoder.decode(chunk, { stream: true }))
  }
  // `close` would draw a half-written last line as if it were whole, so a cut-off tail is held back and dropped
  if (!cut && tail) feed('\n')
  take(stream.close())
  return { refusals, sent, dropped: cut ? tail : '' }
}

export async function converse(surface, topic, how, emit) {
  const first = await pump(surface, answer(topic, how), emit)
  if (first.dropped) emit({ type: 'cut', dropped: first.dropped })
  if (!first.refusals.length && !first.dropped) return { sent: first.sent, refused: 0, left: 0 }
  emit({ type: 'repairing', count: first.refusals.length, cut: !!first.dropped })
  const second = await pump(surface, repair(topic, first.refusals, !!first.dropped, how), emit)
  return {
    sent: first.sent + second.sent,
    refused: first.refusals.length,
    left: second.refusals.length + (second.dropped ? 1 : 0),
  }
}
