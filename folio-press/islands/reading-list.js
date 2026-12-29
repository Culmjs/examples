const B = [
  ['chromatic-halftones', 'Chromatic Halftones', 'Clara Lindholm', 'cobalt', 'Cobalt + Coral', 32, '978-1-914200-01-4'],
  ['concrete-and-paper', 'Concrete & Paper', 'Tariq Mensah', 'cobalt', 'Cobalt + Black', 38, '978-1-914200-02-1'],
  ['nocturne-flora', 'Nocturne Flora', 'Yumi Takahashi', 'coral', 'Coral + Spruce', 28, '978-1-914200-03-8'],
  ['zurich-grids', 'Zürich Modular Grids', 'Kaspar Frei', 'cobalt', 'Cobalt + Ochre', 34, '978-1-914200-04-5'],
  ['lodz-textiles', 'Łódź Loom Studies', 'Zofia Kowalska', 'coral', 'Coral + Black', 26, '978-1-914200-05-2'],
  ['thames-fog', 'Thames Fog Index', 'Hannah Osei', 'ochre', 'Ochre + Cobalt', 24, '978-1-914200-06-9'],
  ['press-specimens', 'Riso Type Specimens IV', 'Folio & Spine', 'ochre', 'Ochre + Coral', 18, '978-1-914200-07-6'],
  ['canal-cyanotypes', 'Regent’s Canal Cyanotypes', 'Marek Nowak', 'cobalt', 'Cobalt + Spruce', 30, '978-1-914200-08-3'],
].map(([id, t, a, d, i, p, n]) => ({ id, t, a, d, i, p, n }));
const K = 'fs-stack-v1';
const CSS = '.fs-rl{display:grid;gap:14px;font:14px/1.45 var(--s-body,sans-serif);color:var(--s-ink)}.fs-b{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}.fs-p{display:flex;flex-wrap:wrap;gap:6px}.fs-bt,.fs-ac,.fs-cp{border-radius:var(--s-radius,3px);font:600 12px/1 var(--s-label,monospace);cursor:pointer}.fs-bt{padding:10px 12px;border:1px solid var(--s-line);background:var(--s-bg);color:var(--s-ink)}.fs-bt[aria-pressed=true],.fs-ac[aria-pressed=true]{background:var(--s-brand);color:var(--s-bg);border-color:var(--s-brand)}.fs-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:10px}.fs-c,.fs-f{padding:12px;border:1px solid var(--s-line);border-radius:var(--s-radius,3px);background:var(--s-bg);display:grid;gap:6px}.fs-c[data-in=y]{border-color:var(--s-brand)}.fs-t{font:700 14px/1.25 var(--s-head,serif)}.fs-m,.fs-r{font:12px/1.4 var(--s-label,monospace);color:var(--s-muted)}.fs-r{font-weight:700;color:var(--s-brand)}.fs-ac{padding:10px;border:1px solid var(--s-brand);background:0 0;color:var(--s-brand)}.fs-ac:disabled{opacity:.45;cursor:not-allowed}.fs-cp{padding:11px 14px;border:1px solid var(--s-ink);background:var(--s-ink);color:var(--s-bg)}';
const h = (t, a, k = []) => {
  const n = document.createElement(t);
  if (a) for (const [x, v] of Object.entries(a)) v == null || (x[0] === 'o' && x[1] === 'n' ? n.addEventListener(x.slice(2), v) : x === 'text' ? (n.textContent = v) : n.setAttribute(x, String(v)));
  k.forEach(c => c != null && n.append(typeof c === 'string' ? document.createTextNode(c) : c));
  return n;
};
export default function mount(el, s = {}) {
  const max = +s.maxBooks || 8, note = s.pickupNote || 'Held 7 days at 48 Redchurch St.';
  let flt = s.defaultFilter || 'all', stack = ['chromatic-halftones', 'nocturne-flora'], hold = true, msg = '';
  try {
    const p = JSON.parse(localStorage.getItem(K) || 'null');
    if (p?.stack) stack = p.stack.filter(id => B.some(b => b.id === id));
    if (typeof p?.hold === 'boolean') hold = p.hold;
  } catch {}
  const save = () => { try { localStorage.setItem(K, JSON.stringify({ stack, hold })); } catch {} };
  if (!document.getElementById('fs-rl-css')) document.head.append(h('style', { id: 'fs-rl-css', text: CSS }));
  const root = h('div', { class: 'fs-rl', 'data-folio-stack': 'ready' });
  const draw = () => {
    const vis = flt === 'all' ? B : B.filter(b => b.d === flt);
    const picked = stack.map(id => B.find(b => b.id === id)).filter(Boolean);
    const tot = picked.reduce((a, b) => a + b.p, 0);
    root.replaceChildren(
      h('div', { class: 'fs-b' }, [
        h('div', { class: 'fs-p' }, [['all', 'All Drums'], ['cobalt', 'Cobalt'], ['coral', 'Fluo Coral'], ['ochre', 'Sunflower']].map(([v, l]) =>
          h('button', { type: 'button', class: 'fs-bt', 'aria-pressed': flt === v, text: l, onclick: () => { flt = v; draw(); } }))),
        h('span', { class: 'fs-m', text: `${picked.length}/${max} in stack · £${tot}` }),
      ]),
      h('div', { class: 'fs-g' }, vis.map(b => {
        const has = stack.includes(b.id), dis = !has && stack.length >= max;
        return h('div', { class: 'fs-c', 'data-in': has ? 'y' : 'n' }, [
          h('div', { class: 'fs-b' }, [h('strong', { class: 'fs-t', text: b.t }), h('span', { class: 'fs-r', text: `£${b.p}` })]),
          h('div', { class: 'fs-m', text: `${b.a} · ${b.i}` }),
          h('button', {
            type: 'button', class: 'fs-ac', 'aria-pressed': has, disabled: dis ? '' : null, text: has ? 'Remove' : 'Add to stack',
            onclick: () => { stack = has ? stack.filter(x => x !== b.id) : stack.length < max ? [...stack, b.id] : stack; msg = ''; save(); draw(); },
          }),
        ]);
      })),
      h('div', { class: 'fs-f' }, [
        h('div', { class: 'fs-b' }, [
          h('label', { style: 'display:inline-flex;align-items:center;gap:8px;cursor:pointer' }, [
            h('input', { type: 'checkbox', checked: hold ? '' : null, onchange: e => { hold = e.target.checked; save(); draw(); } }),
            h('span', { text: `Hold at counter — ${note}` }),
          ]),
          h('button', {
            type: 'button', class: 'fs-cp', text: 'Copy stack',
            onclick: async () => {
              const txt = `Folio & Spine Stack (£${tot}${hold ? ' · Hold 48 Redchurch St' : ''})\n` + (picked.map(b => `- ${b.t} (${b.n}) £${b.p}`).join('\n') || '(empty)');
              try { await navigator.clipboard?.writeText(txt); msg = 'Reading stack copied.'; } catch { msg = `Ready: ${picked.length} editions (£${tot}).`; }
              draw();
            },
          }),
        ]),
        msg ? h('div', { role: 'status', class: 'fs-r', text: msg }) : null,
      ]),
    );
  };
  el.replaceChildren(root);
  draw();
  return () => root.remove();
}
