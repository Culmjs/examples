// The first script: draws the last picture of the planner with the small mount, then loads the engine (Culm's compiler) behind it.
import { mountSurface, type SurfaceView } from '@culmjs/surface/mount'
import type { Patch, SurfaceEvent } from '@culmjs/surface/client'
import type { Part } from './doc.ts'

export type Shots = Partial<Record<Part, Patch>>
export const wide = matchMedia('(min-width: 1000px)')
export const host = (part: Part) => document.getElementById(part)!

let run: ((part: Part, e: SurfaceEvent) => void) | undefined
const early: [Part, SurfaceEvent][] = []
const views = Object.fromEntries(
  (['tabs', 'page', 'list'] as const).map(part => [
    part,
    mountSurface(host(part), { onAction: e => (run ? run(part, e) : early.push([part, e])) }),
  ]),
) as Record<Part, SurfaceView>

export const read = <T>(key: string): T | undefined => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
}
const draw = (shots: Shots) => {
  for (const [part, patch] of Object.entries(shots) as [Part, Patch][])
    try {
      views[part].patch(patch)
    } catch {
      // a picture kept by an older release: the engine draws a fresh one
    }
}

async function start() {
  const engine = import('./engine.ts')
  const kept = read<Shots>('larder-shots')
  if (kept) draw(kept)
  else {
    const first = await fetch(`/first/${new Date().getDay()}.json`).then(r => (r.ok ? r.json() : {}), () => ({}))
    if (!run) draw(first)
  }
  performance.mark('larder-drawn')
  const { begin } = await engine
  run = begin(views)
  for (const [part, e] of early.splice(0)) run(part, e)
  performance.mark('larder-ready')
}
void start()
if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js')
