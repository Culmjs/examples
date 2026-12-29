import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cash, hire, openBooks, owed, rowsOf } from '../lib/books.mjs'
import { topicOf } from '../lib/agent.mjs'
import { converse } from '../lib/copilot.mjs'
import { openSurface, prompt, restyle } from '../lib/desk.mjs'

const words = surface => JSON.stringify(surface.snapshot().nodes)
const make = layout => openSurface({ scheme: 'auto', layout, data: rowsOf(openBooks()) })

test('the books add up', () => {
  const c = cash()
  assert.equal(c.balance, c.opening + c.months.reduce((a, m) => a + m.into - m.out, 0))
  assert.equal(owed(openBooks()).total, 298005)
  const plan = hire({ hours: 10, rate: 10, sales: 0 })
  assert.equal(plan.weekly, -10300)
  assert.equal(plan.end, c.balance - 13 * 10300)
})

const refusals = { cash: 2, owed: 1, hire: 1, close: 2, vat: 0, till: 0, unknown: 0 }
for (const layout of ['tablet', 'phone'])
  for (const [topic, refused] of Object.entries(refusals))
    test(`${topic} on ${layout}: every refused line is put right`, async () => {
      const surface = make(layout)
      const seen = []
      const r = await converse(surface, topic, { pace: 0, layout }, e => {
        seen.push(e)
        assert.ok(!words(surface).includes('£14,5"'), 'a half figure reached the page')
      })
      assert.deepEqual([r.refused, r.left], [refused, 0], JSON.stringify(seen.filter(e => e.type === 'refused')))
      assert.equal(seen.some(e => e.type === 'cut'), topic === 'vat')
    })

test('a restyled surface keeps its document and revision', async () => {
  const surface = make('tablet')
  await converse(surface, 'vat', { pace: 0, layout: 'tablet' }, () => {})
  const next = restyle(surface, { scheme: 'dark', layout: 'phone', data: rowsOf(openBooks()) })
  assert.equal(next.state().revision, surface.state().revision)
  assert.match(next.snapshot().nodes[''].attrs.class, /s-scheme-dark/)
})

test('questions find their topic and the prompt stays short', () => {
  assert.deepEqual(['Who owes me money?', 'How is my cash?', 'Close December', 'Sing'].map(topicOf), ['owed', 'cash', 'close', 'unknown'])
  assert.ok(prompt().length < 8000)
})
