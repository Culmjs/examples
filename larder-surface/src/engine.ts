// The planner running in the browser: every act makes a new state, and Culm (client mode) turns that into patches.
import * as lib from '@culmjs/surface/client'
import type { SurfaceEvent } from '@culmjs/surface/client'
import type { SurfaceView } from '@culmjs/surface/mount'
import { host, read, wide, type Shots } from './app.ts'
import { act, open, toAct, type Env, type Part } from './doc.ts'
import { dishOf, seed, type State } from './larder.ts'

const env = (): Env => ({ host: 'app', asset: id => `/plates/${id}.webp`, fontBase: '/fonts', now: Date.now(), day: new Date().getDay(), spread: wide.matches })

/** What this browser kept, if it still is a planner this release can draw. */
function kept(): State {
  const s = read<State>('larder')
  try {
    if (s && s.week.every(dishOf) && dishOf(s.dish)) {
      open(lib, 'page', s, env())
      return s
    }
  } catch {
    // unreadable: start again
  }
  return seed()
}

export function begin(views: Record<Part, SurfaceView>) {
  let s = kept()
  if (wide.matches && s.view === 'list') s = { ...s, view: 'week' }
  const made = {} as Record<Part, ReturnType<typeof open>>
  for (const part of ['tabs', 'page', 'list'] as const) {
    made[part] = open(lib, part, s, env())
    views[part].patch(made[part].surface.snapshot())
  }
  let tick: ReturnType<typeof setInterval> | undefined

  const draw = () => {
    // a surface is as tall as what it holds, so the page paints what is left under a short view
    host('page').dataset.view = s.view
    const at = env()
    for (const part of ['tabs', 'page', 'list'] as const) {
      if (part === 'list' && !wide.matches) continue
      if (!views[part].patch(made[part].show(s, at))) views[part].patch(made[part].surface.snapshot())
    }
    clearInterval(tick)
    if (s.timer) tick = setInterval(ring, 1000)
  }
  const ring = () => {
    if (s.timer && s.timer.ends <= Date.now()) {
      const { timer, ...rest } = s
      s = rest
      navigator.vibrate?.([200, 100, 200])
      document.getElementById('say')!.textContent = `Time is up on ${dishOf(timer!.dish)!.name}, step ${timer!.step + 1}.`
    }
    draw()
  }
  const keep = () => {
    try {
      localStorage.setItem('larder', JSON.stringify(s))
      const shots: Shots = { tabs: made.tabs.surface.snapshot(), page: made.page.surface.snapshot() }
      if (wide.matches) shots.list = made.list.surface.snapshot()
      localStorage.setItem('larder-shots', JSON.stringify(shots))
    } catch {
      // storage is full or off: the planner still works until the tab closes
    }
  }
  wide.addEventListener('change', () => {
    if (wide.matches && s.view === 'list') s = { ...s, view: 'week' }
    draw()
  })
  draw()

  return (part: Part, e: SurfaceEvent) => {
    const a = toAct(e, Date.now())
    if (!a) return
    const was = s
    s = act(s, a)
    if (s === was) return
    const held = document.activeElement === host(part)
    draw()
    // the pressed button can be gone, or off: once the browser has let go of it, stay in the part it was in
    if (held) requestAnimationFrame(() => setTimeout(() => document.activeElement === document.body && host(part).focus({ preventScroll: true })))
    keep()
    if (e.kind === 'submit') {
      // Culm keeps typed text through every patch, so a sent form has to be emptied here, in the mount's shadow root
      host(part).shadowRoot!.querySelector<HTMLFormElement>(`[data-id="${e.node}"]`)?.reset()
    }
    if (was.view !== s.view || was.dish !== s.dish) {
      scrollTo(0, 0)
      if (part === 'page') host('page').focus({ preventScroll: true })
    }
  }
}
