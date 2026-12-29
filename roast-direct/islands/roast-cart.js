// Tide & Ember Roast Dispatch Tray
// Uses `keep: true` fallback preservation (`#w-homecartfb` / `#w-shopcartfb`) and WebMCP `culm-act` events.

const COFFEE_LOTS = {
  'huila-pink': { name: 'Huila Pink Bourbon', cents: 2200, roast: 'Light-Med' },
  'worka-sakaro': { name: 'Yirgacheffe Worka Sakaro', cents: 2400, roast: 'Light' },
  'tide-line': { name: 'Tide Line Espresso', cents: 1900, roast: 'Espresso' },
  'nyeri-kamwangi': { name: 'Nyeri Kamwangi AA', cents: 2500, roast: 'Light' },
  'el-injerto': { name: 'Huehuetenango El Injerto', cents: 2100, roast: 'Medium' },
  'tarrazu-honey': { name: 'Tarrazú La Minita Honey', cents: 2200, roast: 'Medium' },
}

const GRIND_LABELS = {
  'whole-bean': 'Whole Bean',
  'pour-over': 'Pour-Over',
  espresso: 'Espresso',
  'french-press': 'French Press',
}

const GRIND_KEYS = Object.keys(GRIND_LABELS)
const STORAGE_KEY = 'te_cart_v1'
const FREE_SHIP_CENTS = 4500

const formatMoney = cents => `$${(cents / 100).toFixed(2)}`

function createEl(tag, props, ...children) {
  const node = document.createElement(tag)
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (key === 'style') node.style.cssText = value
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value)
      else if (value != null) node.setAttribute(key, String(value))
    }
  }
  for (const child of children) {
    if (child != null) node.append(child)
  }
  return node
}

export default function mount(el) {
  let cart = []
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (Array.isArray(stored)) {
      cart = stored.filter(
        item => COFFEE_LOTS[item.coffee] && GRIND_LABELS[item.grind] && item.bags > 0,
      )
    }
  } catch {
    // Storage unavailable
  }

  if (!cart.length) {
    cart = [{ coffee: 'huila-pink', grind: 'pour-over', bags: 1, subscribe: false, note: '' }]
  }

  let selectedCoffee = 'worka-sakaro'
  let selectedGrind = 'whole-bean'
  let selectedBags = 1
  let selectedSub = false
  let selectedNote = ''
  let statusLine = ''

  // `keep: true` stable fallback ID hook (`#w-<node id>`)
  const fallbackBox = el.querySelector('#w-homecartfb, #w-shopcartfb')
  if (fallbackBox) {
    fallbackBox.setAttribute('data-cart-enhanced', 'true')
  }

  const persist = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart))
    } catch {
      // Ignore storage quota errors
    }
  }

  const getSummary = () => {
    let bagCount = 0
    let subtotalCents = 0
    let discountCents = 0
    const items = cart.map(item => {
      const lot = COFFEE_LOTS[item.coffee]
      const lineCents = lot.cents * item.bags
      bagCount += item.bags
      subtotalCents += lineCents
      if (item.subscribe) discountCents += Math.round(lineCents * 0.12)
      return {
        coffee: item.coffee,
        name: lot.name,
        grind: item.grind,
        bags: item.bags,
        subscribe: Boolean(item.subscribe),
        note: item.note || '',
        unitPriceCents: lot.cents,
      }
    })
    const totalCents = subtotalCents - discountCents
    return {
      items,
      bagCount,
      subtotalCents,
      discountCents,
      totalCents,
      freeShipping: totalCents >= FREE_SHIP_CENTS,
      freeShippingRemainingCents: Math.max(0, FREE_SHIP_CENTS - totalCents),
    }
  }

  const addBag = ({ coffee, grind, bags, subscribe, note }) => {
    const sku = COFFEE_LOTS[coffee] ? coffee : 'huila-pink'
    const grindVal = GRIND_LABELS[grind] ? grind : 'whole-bean'
    const count = Math.max(1, Math.min(12, Math.round(Number(bags) || 1)))
    const isSub = Boolean(subscribe)
    const cleanNote = typeof note === 'string' ? note.trim().slice(0, 100) : ''

    const existing = cart.find(
      item => item.coffee === sku && item.grind === grindVal && Boolean(item.subscribe) === isSub,
    )
    if (existing) {
      existing.bags = Math.min(24, existing.bags + count)
      if (cleanNote) existing.note = cleanNote
    } else {
      cart.push({ coffee: sku, grind: grindVal, bags: count, subscribe: isSub, note: cleanNote })
    }

    statusLine = `Added ${count}× ${COFFEE_LOTS[sku].name} (${GRIND_LABELS[grindVal]})${isSub ? ' · Sub -12%' : ''}`
    persist()
    render()
    return { ok: true, added: { coffee: sku, grind: grindVal, bags: count, subscribe: isSub }, cart: getSummary() }
  }

  const setGrind = ({ coffee, grind }) => {
    if (!GRIND_LABELS[grind]) {
      return { ok: false, error: `Unknown grind: ${grind}` }
    }
    let updatedLines = 0
    for (const item of cart) {
      if (!coffee || item.coffee === coffee) {
        item.grind = grind
        updatedLines++
      }
    }
    statusLine = updatedLines
      ? `Updated grind to ${GRIND_LABELS[grind]} (${updatedLines} line${updatedLines > 1 ? 's' : ''}).`
      : 'No matching coffee in cart.'
    persist()
    render()
    return { ok: updatedLines > 0, updatedLines, grind, cart: getSummary() }
  }

  const clearCart = () => {
    const previousCount = cart.reduce((acc, item) => acc + item.bags, 0)
    cart = []
    statusLine = 'Roast bag cleared.'
    persist()
    render()
    return { cleared: true, previousCount, cart: getSummary() }
  }

  const inputStyle =
    'border:1px solid var(--s-line);border-radius:6px;padding:8px 10px;background:var(--s-bg);color:var(--s-ink);font:500 14px/1.3 var(--s-body);min-height:42px'
  const buttonStyle =
    'padding:10px 16px;border-radius:7px;font:600 13px/1 var(--s-body);cursor:pointer;min-height:44px'

  const tray = createEl('div', {
    'data-cart-ui': 'ready',
    style:
      'border:1px solid var(--s-line);border-radius:12px;padding:20px;background:var(--s-bg);display:grid;gap:16px',
  })
  el.append(tray)

  const optionEl = (value, text, selected) => {
    const opt = createEl('option', { value }, text)
    opt.selected = selected
    return opt
  }

  function render() {
    tray.textContent = ''
    const summary = getSummary()
    const progressPct = Math.min(100, Math.round((summary.totalCents / FREE_SHIP_CENTS) * 100))

    // Header
    tray.append(
      createEl(
        'div',
        { style: 'display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:8px' },
        createEl(
          'div',
          null,
          createEl(
            'div',
            { style: 'font:600 11px/1.2 monospace;letter-spacing:.1em;color:var(--s-brand)' },
            'INTERACTIVE ROAST BAG · WEBMCP',
          ),
          createEl(
            'div',
            { style: 'font:600 22px/1.2 var(--s-head);margin-top:4px;color:var(--s-ink)' },
            `Dispatch Tray (${summary.bagCount} ${summary.bagCount === 1 ? 'bag' : 'bags'})`,
          ),
        ),
        createEl(
          'div',
          { style: 'font:600 13px/1.2 monospace;color:var(--s-muted)' },
          summary.freeShipping
            ? '✓ Free PNW Express Shipping'
            : `${formatMoney(summary.freeShippingRemainingCents)} to free shipping`,
        ),
      ),
    )

    // Shipping meter
    tray.append(
      createEl(
        'div',
        { style: 'height:6px;border-radius:99px;background:var(--s-line);overflow:hidden' },
        createEl('div', {
          style: `height:100%;width:${progressPct}%;background:${summary.freeShipping ? 'var(--s-c-sage,#3A5A40)' : 'var(--s-brand)'};transition:width .25s ease`,
        }),
      ),
    )

    // Controls row
    const coffeeSelect = createEl(
      'select',
      { 'aria-label': 'Coffee', style: inputStyle, onchange: e => (selectedCoffee = e.target.value) },
      ...Object.entries(COFFEE_LOTS).map(([sku, lot]) =>
        optionEl(sku, `${lot.name} (${formatMoney(lot.cents)})`, sku === selectedCoffee),
      ),
    )
    const grindSelect = createEl(
      'select',
      { 'aria-label': 'Grind', style: inputStyle, onchange: e => (selectedGrind = e.target.value) },
      ...GRIND_KEYS.map(key => optionEl(key, GRIND_LABELS[key], key === selectedGrind)),
    )
    const bagsInput = createEl('input', {
      type: 'number',
      min: 1,
      max: 12,
      value: selectedBags,
      'aria-label': 'Bags',
      style: `${inputStyle};width:66px`,
      oninput: e => (selectedBags = Number(e.target.value) || 1),
    })
    const subCheckbox = createEl('input', {
      type: 'checkbox',
      onchange: e => (selectedSub = e.target.checked),
    })
    subCheckbox.checked = selectedSub

    const noteInput = createEl('input', {
      type: 'text',
      placeholder: 'Gift or roast note',
      value: selectedNote,
      'aria-label': 'Dispatch note',
      style: `${inputStyle};flex:1;min-width:140px`,
      oninput: e => (selectedNote = e.target.value),
    })

    const addButton = createEl(
      'button',
      {
        type: 'button',
        style: `${buttonStyle};background:var(--s-c-emberbtn,#A43D1C);color:#FAF7F0;border:1px solid var(--s-c-emberbtn,#A43D1C)`,
        onclick: () =>
          addBag({
            coffee: selectedCoffee,
            grind: selectedGrind,
            bags: selectedBags,
            subscribe: selectedSub,
            note: selectedNote,
          }),
      },
      '+ Add Bag',
    )

    tray.append(
      createEl(
        'div',
        { style: 'display:flex;align-items:center;flex-wrap:wrap;gap:10px' },
        coffeeSelect,
        grindSelect,
        bagsInput,
        createEl(
          'label',
          { style: 'display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;min-height:44px;color:var(--s-ink)' },
          subCheckbox,
          'Sub -12%',
        ),
        noteInput,
        addButton,
      ),
    )

    // Cart items
    const listWrap = createEl('div', { style: 'display:grid;gap:8px' })
    if (!cart.length) {
      listWrap.append(
        createEl(
          'div',
          { style: 'padding:14px;border:1px dashed var(--s-line);border-radius:8px;font-size:14px;color:var(--s-muted)' },
          'Your roast bag is empty. Choose a lot above or invoke WebMCP add_bag.',
        ),
      )
    } else {
      cart.forEach((item, index) => {
        const lot = COFFEE_LOTS[item.coffee]
        const stepBtn = (delta, label) =>
          createEl(
            'button',
            {
              type: 'button',
              'aria-label': label,
              style: 'width:36px;height:36px;border:1px solid var(--s-line);border-radius:6px;color:var(--s-ink)',
              onclick: () => {
                item.bags += delta
                if (item.bags < 1) cart.splice(index, 1)
                else item.bags = Math.min(24, item.bags)
                persist()
                render()
              },
            },
            delta > 0 ? '+' : '−',
          )

        listWrap.append(
          createEl(
            'div',
            {
              style:
                'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:12px 14px;border:1px solid var(--s-line);border-radius:8px',
            },
            createEl(
              'div',
              null,
              createEl(
                'div',
                { style: 'font-weight:600;font-size:15px;color:var(--s-ink)' },
                `${lot.name} `,
                createEl(
                  'span',
                  {
                    style:
                      'font:500 11px/1 monospace;padding:2px 6px;border:1px solid var(--s-line);border-radius:4px;color:var(--s-muted)',
                  },
                  lot.roast,
                ),
              ),
              createEl(
                'div',
                { style: 'font-size:13px;color:var(--s-muted);margin-top:2px' },
                `${GRIND_LABELS[item.grind]} · 340g${item.subscribe ? ' · Bi-weekly -12%' : ''}${item.note ? ` · "${item.note}"` : ''}`,
              ),
            ),
            createEl(
              'div',
              { style: 'display:flex;align-items:center;gap:8px' },
              stepBtn(-1, 'Decrease bags'),
              createEl('span', { style: 'width:22px;text-align:center;font:600 13px/1 monospace' }, String(item.bags)),
              stepBtn(1, 'Increase bags'),
              createEl(
                'span',
                { style: 'min-width:60px;text-align:right;font:600 13px/1 monospace;color:var(--s-ink)' },
                formatMoney(lot.cents * item.bags),
              ),
            ),
          ),
        )
      })
    }

    // Footer totals
    tray.append(
      listWrap,
      createEl(
        'div',
        {
          style:
            'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding-top:10px;border-top:1px solid var(--s-line)',
        },
        createEl(
          'div',
          { style: 'font-size:13px;color:var(--s-muted)' },
          statusLine || 'WebMCP acts: add_bag · set_grind · get_cart · clear_cart',
        ),
        createEl(
          'div',
          { style: 'display:flex;align-items:center;gap:14px' },
          summary.discountCents
            ? createEl(
                'span',
                { style: 'font:600 13px/1 monospace;color:var(--s-c-sage,#3A5A40)' },
                `Saved ${formatMoney(summary.discountCents)}`,
              )
            : null,
          createEl('strong', { style: 'font:700 18px/1 var(--s-head);color:var(--s-ink)' }, `Total ${formatMoney(summary.totalCents)}`),
          cart.length
            ? createEl(
                'button',
                {
                  type: 'button',
                  style: `${buttonStyle};border:1px solid var(--s-line);color:var(--s-muted)`,
                  onclick: clearCart,
                },
                'Clear',
              )
            : null,
        ),
      ),
    )
  }

  render()

  const handlers = {
    add_bag: addBag,
    set_grind: setGrind,
    get_cart: getSummary,
    clear_cart: clearCart,
  }

  const onAct = event => {
    const { name, input, reply } = event.detail || {}
    const fn = handlers[name]
    if (!fn) return
    event.preventDefault()
    reply(fn(input || {}))
  }

  el.addEventListener('culm-act', onAct)
  return () => el.removeEventListener('culm-act', onAct)
}
