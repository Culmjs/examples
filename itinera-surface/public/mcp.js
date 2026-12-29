// A minimal MCP Apps host: the handshake, tool results in, action calls out.
const $ = id => document.getElementById(id)
const view = crypto.randomUUID()
const frame = $('frame')
const log = (window.host = { sent: [], got: [], ready: false })
const call = async (method, params) => (await fetch('/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ view, method, params }) })).json()
const send = m => (log.sent.push(m.method ?? 'result'), frame.contentWindow.postMessage({ jsonrpc: '2.0', ...m }, '*'))
const say = (cls, text) => $('talk').append(Object.assign(document.createElement('p'), { className: cls, textContent: text }))

let started
const ready = new Promise(r => (started = r))
addEventListener('message', async ({ source, data: m }) => {
  if (source !== frame.contentWindow || m?.jsonrpc !== '2.0') return
  log.got.push(m.method)
  if (m.method === 'ui/initialize') send({ id: m.id, result: { protocolVersion: m.params.protocolVersion, hostInfo: { name: 'demo-host', version: '1' }, hostCapabilities: { serverTools: {} }, hostContext: { theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' } } })
  if (m.method === 'ui/notifications/initialized') { log.ready = true; started() }
  if (m.method === 'ui/notifications/size-changed') frame.style.setProperty('height', `${Math.ceil(m.params.height)}px`)
  if (m.method === 'tools/call') send({ id: m.id, result: await call('tools/call', m.params) })
})

// only now: the view says hello once, and nobody may miss it
frame.src = '/sandbox.html'

const { tools } = await call('tools/list')
for (const t of tools.filter(t => !(t._meta?.ui?.visibility?.join() === 'app'))) {
  const b = Object.assign(document.createElement('button'), { textContent: t.description })
  b.dataset.tool = t.name
  b.addEventListener('click', async () => {
    say('me', t.description)
    await ready
    const result = await call('tools/call', { name: t.name, arguments: {} })
    say('them', result.content[0].text)
    send({ method: 'ui/notifications/tool-result', params: result })
  })
  $('tools').append(b)
}
