// One outline line, spelled as `describeSurface(…, { spelling: 'outline' })` teaches it.
const bare = v => typeof v === 'number' || (typeof v === 'string' && /^[a-z][\w-]*$/.test(v) && v !== 'true' && v !== 'false')
const pair = ([k, v]) => (v === true ? k : `${k}=${bare(v) ? v : JSON.stringify(v)}`)
const pairs = o => Object.entries(o ?? {}).filter(e => e[1] !== undefined).map(pair).join(' ')
// after `|` a bare word is refused: `wrap` must be `wrap=true` there
const styles = o => Object.entries(o).filter(e => e[1] !== undefined).map(([k, v]) => (v === true ? `${k}=true` : pair([k, v]))).join(' ')

/** `base` is the resting look (after `|`); `more` holds node fields: other style layers, slot, repeat, bind, state, on. */
export const line = (depth, name, { props, base, more, action, at, text } = {}) =>
  [
    ' '.repeat(depth) + name,
    at && `^${at}`,
    action && `!${action[0]}=${JSON.stringify(action[1])}`,
    pairs(props),
    Object.entries(more ?? {}).map(([k, v]) => `$${k}=${JSON.stringify(v)}`).join(' '),
    base && `| ${styles(base)}`,
    text !== undefined && JSON.stringify(text),
  ].filter(Boolean).join(' ')

/** A nested [name, options, ...children] tree as outline lines. */
export const outline = (tree, depth = 0) => {
  const [name, options, ...children] = tree
  return [line(depth, name, options), ...children.flatMap(c => outline(c, depth + 1))]
}
export const page = (...sections) => sections.flatMap(s => (typeof s === 'string' ? [s] : outline(s))).join('\n') + '\n'
