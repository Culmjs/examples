import { readFile } from 'node:fs/promises'
import { createRegistry, emptySite } from '@culmjs/core'
import { answerPage, createSurface } from '@culmjs/surface'
import { loadFolder, openProject } from '@culmjs/tools'
import plot from 'starling-plot'
import { next, page, panels, start } from './tutor.mjs'

const dir = new URL('..', import.meta.url).pathname
const project = await openProject(dir)
const site = (await loadFolder(dir, project.registry)).doc
const registry = createRegistry()
registry.use(plot)
// The fonts of the site, for the surfaces to use.
const fonts = Object.fromEntries(
  await Promise.all(site.fonts.map(async f => [f.slice(3), JSON.parse(await readFile(`${dir}fonts/${f.slice(3)}/font.json`, 'utf8'))])),
)

/** The panel each surface shows, and where the tutor is in it. */
const at = new WeakMap()

const show = (surface, panel, state, first) => {
  const r = surface.apply([
    ...(first ? [] : [{ op: 'remove', tree: surface.page.tree, id: 'page' }]),
    { op: 'add', tree: surface.page.tree, parent: surface.page.root, index: 0, node: page(panel, state) },
  ])
  if (!r.ok) throw new Error(JSON.stringify(r.problems))
  at.set(surface, { panel, state })
}

export const answer = answerPage({
  open({ settings: { panel }, layout }) {
    if (!panels.includes(panel)) throw new TypeError('no such panel')
    const made = createSurface({
      registry,
      fonts, // no fontBase: the page around the panel has loaded the same faces
      profile: { kinds: ['column', 'row', 'text', 'button', 'shape', 'form', 'field'], blocks: [], layout, elements: 160, depth: 8 },
      document: { ...emptySite('practice', site.look), styles: site.styles, fonts: site.fonts, centreMaxWidth: site.centreMaxWidth },
    })
    if (!made.ok) throw new Error(JSON.stringify(made.problems))
    show(made.surface, panel, start(panel), true)
    return made.surface
  },
  onEvent(surface, event) {
    const { panel, state } = at.get(surface)
    const to = next(panel, state, event)
    if (to) show(surface, panel, to)
  },
})
