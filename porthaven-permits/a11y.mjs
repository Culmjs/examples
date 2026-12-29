// What has no setting for, added to its HTML: novalidate, aria-describedby and aria-invalid, autocomplete for
// phones and addresses, a named group of checkboxes, focus on the error summary, error links that reach the
// control, a mail link that works without scripts, and a print style.
const S = '\u2063' // an invisible separator: the server strips it from every answer, so a visitor cannot write a mark
export const mark = (kind, name) => `${S}${kind}:${name}${S}`
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const PURPOSE = {
  phone: 'type="tel" autocomplete="tel"', address: 'autocomplete="street-address"',
  postcode: 'autocomplete="postal-code"', people: 'inputmode="numeric"', ref: 'autocomplete="off" autocapitalize="characters" spellcheck="false"',
}

// on paper: no menus, and dark words where a sign loses its green
const PRINT = '<style>@media print{.s-header nav,.s-footer,main form button,main form~p{display:none}.s-header *,main *{color:#000!important}}</style>'

export function enrich(html, { errors = {}, texts = {} }) {
  const told = {}
  html = html.replace(/<form /g, '<form novalidate ')
  html = html.replace(new RegExp(`<(p|h2)([^>]*)>${S}(hint|err|hintgroup|group):(\\w+)${S}`, 'g'), (_, tag, attrs, kind, name) => {
    if (kind === 'hint' || kind === 'err') (told[name] ??= []).push(`${kind}-${name}`)
    return `<${tag} id="${kind}-${name}"${attrs}>`
  })
  // a column that holds several checkboxes becomes a group with its heading as its name (a disabled one has the role already)
  html = html.replace(/<div([^>]*)>(<h2 id="group-(\w+)"[^>]*>[^]*?<\/h2><p id="hintgroup-)/g, (_, attrs, rest, name) =>
    `<div${attrs}${attrs.includes('role=') ? '' : ' role="group"'} aria-labelledby="group-${name}" aria-describedby="hintgroup-${name}">${rest}`)
  // focus goes to the summary as the page loads, with no script
  html = html.replace(new RegExp(`<div([^>]*)><h2([^>]*)>${S}summary:x${S}`), '<div$1 role="alert" tabindex="-1" autofocus><h2$2>')
  // the target of an error link moves from the label or the fieldset to the control itself
  html = html.replace(/<(label|fieldset)([^>]*?) id="(w-\w+)"([^>]*)>([^]*?)<(input|select|textarea) /g, '<$1$2$4>$5<$6 id="$3" ')
  html = html.replace(/<(input|select|textarea) ([^>]*?)name="(\w+)"([^>]*)>/g, (all, tag, a, name, b) => {
    let extra = PURPOSE[name] ? ` ${PURPOSE[name]}` : ''
    if (!/type="radio"/.test(all)) {
      if (told[name]) extra += ` aria-describedby="${told[name].join(' ')}"`
      if (errors[name]) extra += ' aria-invalid="true"'
    }
    return `<${tag} ${a}name="${name}"${b}${extra}>`
  })
  html = html.replace(/<fieldset([^>]*)>(<label[^>]*><input [^>]*name="(\w+)")/g, (_, attrs, rest, name) =>
    `<fieldset${attrs}${told[name] ? ` aria-describedby="${told[name].join(' ')}"` : ''}>${rest}`)
  // plain mail links, which work without scripts
  html = html.replace(/href="#" data-u="([^"]+)" data-d="([^"]+)"([^>]*)>([^<]* \[at\] [^<]*)?/g, (_, u, d, rest, text) => `href="mailto:${u}@${d}"${rest}>${text ? `${u}@${d}` : ''}`)
  html = html.replace('</head>', `${PRINT}</head>`)
  return html.replace(new RegExp(`${S}value:(\\w+)${S}`, 'g'), (_, name) => esc(texts[name] ?? ''))
}
