// Larder as an MCP server: one tool for the model, the surface's own action tool, and the view. Node compiles the surface (server mode).
import { randomUUID } from 'node:crypto'
import * as core from '@culmjs/core'
import { createSurface, type Patch } from '@culmjs/surface'
import { MCP_APPS_ACTION_TOOL, mcpAppsActionTool, mcpAppsResource } from '@culmjs/surface/mcp-apps'
import { act, open, toAct, type Env } from '../src/doc.ts'
import { left, seed, shopping, type State } from '../src/larder.ts'

const lib = { ...core, createSurface }
const MAX_SESSIONS = 100

type Session = { state: State; made?: ReturnType<typeof open> }
export type Reply = { status: number; session?: string; body?: object }

export function larderMcp(origin: string) {
  const env = (): Env => ({ host: 'frame', asset: id => `${origin}/plates/${id}.webp`, fontBase: `${origin}/fonts`, now: Date.now(), day: new Date().getDay() })
  // `mcpAppsResource` takes https origins only, so a local run writes its own origin into the policy
  const local = origin.startsWith('http://')
  const view = mcpAppsResource({ origin: local ? 'https://larder.example' : origin })
  if (local) view._meta.ui.csp.resourceDomains = [origin]
  const sessions = new Map<string, Session>()

  /** Draws `next` and keeps it; a refused drawing throws and keeps the state as it was. */
  const picture = (s: Session, next: State): { content: object[]; structuredContent: Patch } => {
    const at = env()
    if (s.made) s.made.show(next, at)
    else s.made = open(lib, 'page', next, at)
    s.state = next
    // the view cannot ask for a missed patch, so each result is a full state
    return { content: [{ type: 'text', text: say(next) }], structuredContent: s.made.surface.snapshot() }
  }
  const say = (s: State) =>
    `${s.week.length} dinners planned, ${left(s)} things to buy: ${shopping(s).flatMap(a => a.items).filter(i => !i.got).map(i => i.label).join(', ') || 'nothing'}.`

  const tools = [
    {
      name: 'open_larder', description: "Show the household's week of dinners, its shopping list and its pantry.",
      inputSchema: { type: 'object', properties: { view: { enum: ['week', 'list', 'pantry'] } }, additionalProperties: false },
      _meta: { ui: { resourceUri: view.uri } },
    },
    mcpAppsActionTool(),
  ]

  return (session: string | undefined, m: unknown): Reply => {
    const { jsonrpc, id, method, params } = (typeof m === 'object' && m ? m : {}) as Record<string, any>
    if (jsonrpc !== '2.0' || typeof method !== 'string') return { status: 400, body: { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid request' } } }
    if (id === undefined) return { status: 202 }
    const ok = (result: object, extra: Partial<Reply> = {}): Reply => ({ status: 200, body: { jsonrpc: '2.0', id, result }, ...extra })
    const no = (code: number, message: string, status = 200): Reply => ({ status, body: { jsonrpc: '2.0', id, error: { code, message } } })

    if (method === 'initialize') {
      const made = randomUUID()
      sessions.set(made, { state: seed() })
      if (sessions.size > MAX_SESSIONS) sessions.delete(sessions.keys().next().value!)
      return ok({
        protocolVersion: '2025-11-25', serverInfo: { name: 'larder', version: '0.0.0' },
        capabilities: { tools: {}, resources: {}, extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: [view.mimeType] } } },
      }, { session: made })
    }
    const s = session === undefined ? undefined : sessions.get(session)
    if (!s) return no(-32001, 'Session not found', 404)
    if (method === 'ping') return ok({})
    if (method === 'tools/list') return ok({ tools })
    if (method === 'resources/list') return ok({ resources: [{ uri: view.uri, name: 'Larder', mimeType: view.mimeType }] })
    if (method === 'resources/read')
      return params?.uri === view.uri ? ok({ contents: [view] }) : no(-32002, 'Resource not found')
    if (method !== 'tools/call') return no(-32601, 'Method not found')

    if (params?.name === 'open_larder') {
      return ok(picture(s, act(s.state, { name: 'go', arg: params.arguments?.view ?? 'week', now: Date.now() })))
    }
    if (params?.name === MCP_APPS_ACTION_TOOL) {
      const a = toAct(params.arguments?.event, Date.now())
      if (!a) return ok({ isError: true, content: [{ type: 'text', text: 'That is not an event of this planner.' }] })
      return ok(picture(s, act(s.state, a)))
    }
    return no(-32602, 'Unknown tool')
  }
}
