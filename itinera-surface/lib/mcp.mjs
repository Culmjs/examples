// The same surfaces as an MCP Apps view: the frame document, its policy, and the two answers a host asks a product's server for.
import { createHash } from 'node:crypto'
import { MCP_APPS_ACTION_TOOL, mcpAppsActionTool, mcpAppsResource } from '@culmjs/surface/mcp-apps'
import { answer, openEntry, react } from './agent.mjs'
import { prompts } from './model.mjs'

const resource = mcpAppsResource({ origin: process.env.ASSET_ORIGIN ?? 'https://assets.itinera.example' })
const script = /<script type=module>([\s\S]*?)<\/script>/.exec(resource.text)[1]
const hash = createHash('sha256').update(script).digest('base64')
export const frame = {
  text: resource.text,
  bytes: resource.text.length,
  csp: `default-src 'none'; script-src 'sha256-${hash}'; style-src 'self'; font-src http://localhost:* http://127.0.0.1:*; img-src data:; form-action 'none'; base-uri 'none'`,
}
export const tools = [
  ...Object.entries(prompts).map(([name, p]) => ({ name, description: p.ask, inputSchema: { type: 'object' }, _meta: { ui: { resourceUri: resource.uri } } })),
  mcpAppsActionTool(),
]

/** shortcut: one view per page load, held in memory by the host's id; a real server keys it on its MCP session. */
const views = new Map()
const result = entry => ({ content: [{ type: 'text', text: prompts[entry.topic].say }], structuredContent: entry.surface.snapshot() })
/** `tools/list` and `tools/call`, the part of MCP this page needs. Every answer is a full snapshot, as the view asks. */
export async function mcp({ view, method, params }) {
  if (method === 'tools/list') return { tools }
  if (method !== 'tools/call' || !/^[\w-]{36}$/.test(view ?? '')) return { isError: true, content: [{ type: 'text', text: 'Unknown call' }] }
  if (params.name === MCP_APPS_ACTION_TOOL) {
    const entry = views.get(view)
    if (!entry) return { isError: true, content: [{ type: 'text', text: 'No page' }] }
    const r = await react(entry, params.arguments?.event, () => {}, 0)
    return r?.ask ? open(view, r.ask, r.day) : result(entry)
  }
  return Object.hasOwn(prompts, params.name) ? open(view, params.name) : { isError: true, content: [{ type: 'text', text: 'Unknown tool' }] }
}
async function open(view, topic, day) {
  const entry = openEntry(1, topic, { layout: 'tablet', scheme: 'auto', pad: 20 })
  if (day !== undefined) entry.day = day
  views.set(view, entry)
  await answer(entry, () => {}, 0)
  return result(entry)
}
