// The host's half of MCP Apps (SEP-1865), as small as it goes: one view, one server, and no message taken on trust.
export {}
type Rpc = { jsonrpc: '2.0'; id?: number | string; method?: string; params?: any; result?: any; error?: { code: number; message: string } }

const $ = (id: string) => document.getElementById(id)!
const root = document.documentElement
let session = ''
let next = 0
const ask = async (method: string, params: object = {}): Promise<any> => {
  const r = await fetch('/mcp', {
    method: 'POST', headers: { 'content-type': 'application/json', ...(session && { 'mcp-session-id': session }) },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++next, method, params }),
  })
  session = r.headers.get('mcp-session-id') ?? session
  const m = (await r.json()) as Rpc
  if (m.error) throw m.error
  return m.result
}
const note = (words: string) => {
  const li = document.createElement('li')
  li.textContent = words
  $('log').prepend(li)
  while ($('log').children.length > 40) $('log').lastChild!.remove()
}

const init = await ask('initialize', { protocolVersion: '2025-11-25', capabilities: { extensions: { 'io.modelcontextprotocol/ui': {} } }, clientInfo: { name: 'larder-host', version: '0.0.0' } })
note(`server: ${init.serverInfo.name}`)
const { tools } = await ask('tools/list')
const opener = tools.find((t: any) => t._meta?.ui?.resourceUri)
const forView = new Set(tools.filter((t: any) => t._meta?.ui?.visibility?.includes('app')).map((t: any) => t.name))
let result = await ask('tools/call', { name: opener.name, arguments: {} })
$('words').textContent = result.content[0].text

const theme = () => (root.classList.contains('dark') ? 'dark' : 'light')
const frame = document.createElement('iframe')
frame.title = 'Larder'
frame.sandbox.add('allow-scripts', 'allow-forms')
frame.className = 'w720'
const post = (m: object) => frame.contentWindow!.postMessage({ jsonrpc: '2.0', ...m }, '*')

let phase: 'new' | 'greeted' | 'ready' = 'new'
const seen = new Set<number | string>()
addEventListener('message', async e => {
  // the frame is sandboxed, so its origin is opaque: the window itself is the proof of who speaks
  if (e.source !== frame.contentWindow || e.origin !== 'null') return note(`refused: a message from ${e.origin}`)
  const m = e.data as Rpc
  if (typeof m !== 'object' || m === null || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return note('refused: not a request')
  if (m.id !== undefined) {
    if (seen.has(m.id)) return note(`refused: request ${m.id} again`)
    seen.add(m.id)
  }
  const { id, method, params } = m
  if (method === 'ui/initialize' && phase === 'new') {
    phase = 'greeted'
    note('view: ui/initialize')
    return post({ id, result: { protocolVersion: '2026-01-26', hostInfo: { name: 'larder-host', version: '0.0.0' }, hostCapabilities: { serverTools: {} }, hostContext: { theme: theme(), displayMode: 'inline', containerDimensions: { width: frame.clientWidth, maxHeight: 9000 } } } })
  }
  if (method === 'ui/notifications/initialized' && phase === 'greeted') {
    phase = 'ready'
    note('view: initialized')
    return post({ method: 'ui/notifications/tool-result', params: result })
  }
  if (method === 'ui/notifications/size-changed') {
    const h = Number(params?.height)
    if (Number.isFinite(h) && h > 0) frame.style.height = `${Math.min(Math.ceil(h), 9000)}px`
    return note(`view: size ${params?.width} by ${params?.height}`)
  }
  if (method === 'tools/call' && phase === 'ready' && forView.has(params?.name)) {
    note(`view: ${JSON.stringify(params.arguments?.event)}`)
    try {
      result = await ask('tools/call', { name: params.name, arguments: params.arguments })
      if (!result.isError) $('words').textContent = result.content[0].text
      return post({ id, result })
    } catch {
      return post({ id, error: { code: -32000, message: 'The server did not answer.' } })
    }
  }
  if (id !== undefined) post({ id, error: { code: -32601, message: 'Method not found' } })
  note(`refused: ${method}`)
})

for (const i of document.querySelectorAll<HTMLInputElement>('input'))
  i.addEventListener('change', () => {
    if (i.name === 'w') frame.className = `w${i.value}`
    else {
      root.classList.toggle('dark', i.value === 'dark')
      post({ method: 'ui/notifications/host-context-changed', params: { theme: i.value } })
    }
  })
frame.src = `${location.protocol}//${location.hostname}:${Number(location.port) + 1}/`
$('slot').append(frame)
