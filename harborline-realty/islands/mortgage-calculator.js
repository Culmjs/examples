const fmtUsd = n => '$' + Math.round(n).toLocaleString('en-US')

function monthlyPI(principal, apr, years) {
  const r = apr / 100 / 12
  const n = years * 12
  if (r === 0) return principal / n
  const f = Math.pow(1 + r, n)
  return (principal * (r * f)) / (f - 1)
}

function estimate(rates, state) {
  const prog = rates.programs.find(p => p.id === state.program) || rates.programs[0]
  const county = rates.counties.find(c => c.id === state.county) || rates.counties[0]
  const downPayment = state.price * (state.downPercent / 100)
  const loanAmount = Math.max(0, state.price - downPayment)
  const pi = monthlyPI(loanAmount, prog.apr, prog.years)
  const tax = (state.price * county.taxRate) / 12
  const baseIns = (state.price * county.insuranceBaseRate) / 12
  const rider = state.includeShorelineInsurance ? county.shorelineRiderAnnual / 12 : 0
  const insurance = baseIns + rider
  const total = pi + tax + insurance
  const tier =
    loanAmount > 3000000
      ? 'Super-Jumbo Portfolio Desk'
      : loanAmount > 977500
        ? 'Private Banking Jumbo'
        : 'Conforming Preferred'
  const r = prog.apr / 100 / 12
  let bal = loanAmount
  let interest5y = 0
  for (let m = 0; m < 60 && bal > 0; m++) {
    const intPart = bal * r
    interest5y += intPart
    bal = Math.max(0, bal - (pi - intPart))
  }
  return {
    price: state.price,
    downPercent: state.downPercent,
    downPayment: Math.round(downPayment),
    loanAmount: Math.round(loanAmount),
    program: prog.id,
    programLabel: prog.label,
    rateApr: prog.apr,
    termYears: prog.years,
    county: county.id,
    countyLabel: county.label,
    taxRatePercent: +(county.taxRate * 100).toFixed(2),
    includeShorelineInsurance: state.includeShorelineInsurance,
    principalAndInterest: Math.round(pi),
    propertyTax: Math.round(tax),
    insurance: Math.round(insurance),
    monthlyTotal: Math.round(total),
    fiveYearInterest: Math.round(interest5y),
    fiveYearPrincipalPaid: Math.round(loanAmount - bal),
    preApprovalTier: tier,
  }
}

export default async function mount(el) {
  const res = await fetch('/assets/mortgage-rates.json')
  if (!res.ok) throw new Error('Failed to load mortgage rates: ' + res.status)
  const rates = await res.json()

  const state = {
    price: 4280000,
    downPercent: 25,
    program: 'jumbo-30',
    county: 'king',
    includeShorelineInsurance: true,
  }

  const q = id => el.querySelector('#w-' + id)
  const setText = (id, text) => {
    const node = q(id)
    if (node) node.textContent = text
  }

  const controlsHost = q('calccontrols')
  const ui = {}

  function renderReadouts() {
    const calc = estimate(rates, state)
    setText('calcmonthly', fmtUsd(calc.monthlyTotal) + ' / mo')
    setText('calcpi', fmtUsd(calc.principalAndInterest))
    setText('calctax', fmtUsd(calc.propertyTax))
    setText('calcins', fmtUsd(calc.insurance))
    setText('calcrate', calc.rateApr.toFixed(3) + '% APR · ' + calc.programLabel)
    setText('calctier', calc.preApprovalTier)
    setText('calcdownamt', fmtUsd(calc.downPayment) + ' (' + calc.downPercent + '%)')
    setText('calcloanamt', fmtUsd(calc.loanAmount))
    setText(
      'calcamort',
      '5-Year Equity Built: ' +
        fmtUsd(calc.fiveYearPrincipalPaid) +
        ' · 5-Year Interest: ' +
        fmtUsd(calc.fiveYearInterest) +
        ' · ' +
        calc.countyLabel,
    )
    setText('calcsource', rates.source + ' · Rate Sheet ' + rates.updatedAt)

    if (ui.priceInput) ui.priceInput.value = String(state.price)
    if (ui.priceVal) ui.priceVal.textContent = fmtUsd(state.price)
    if (ui.downInput) ui.downInput.value = String(state.downPercent)
    if (ui.downVal) ui.downVal.textContent = state.downPercent + '%'
    if (ui.progSelect) ui.progSelect.value = state.program
    if (ui.countySelect) ui.countySelect.value = state.county
    if (ui.shoreCheck) ui.shoreCheck.checked = state.includeShorelineInsurance
    return calc
  }

  if (controlsHost) {
    controlsHost.textContent = ''
    controlsHost.style.display = 'grid'
    controlsHost.style.gridTemplateColumns = 'repeat(auto-fit, minmax(220px, 1fr))'
    controlsHost.style.gap = '14px'

    const mkField = (labelText, valueText) => {
      const wrap = document.createElement('label')
      wrap.style.display = 'flex'
      wrap.style.flexDirection = 'column'
      wrap.style.gap = '6px'
      wrap.style.fontSize = '13px'
      wrap.style.fontWeight = '600'
      const top = document.createElement('span')
      top.style.display = 'flex'
      top.style.justifyContent = 'space-between'
      top.style.gap = '8px'
      const l = document.createElement('span')
      l.textContent = labelText
      top.appendChild(l)
      let valEl = null
      if (valueText !== undefined) {
        valEl = document.createElement('span')
        valEl.textContent = valueText
        valEl.style.fontFamily = 'var(--s-label, monospace)'
        top.appendChild(valEl)
      }
      wrap.appendChild(top)
      return { wrap, valEl }
    }

    const pF = mkField('Purchase Price', fmtUsd(state.price))
    const pIn = document.createElement('input')
    pIn.type = 'range'
    pIn.min = '500000'
    pIn.max = '15000000'
    pIn.step = '50000'
    pIn.value = String(state.price)
    pIn.style.width = '100%'
    pIn.style.accentColor = 'var(--s-brand)'
    pIn.addEventListener('input', () => {
      state.price = Number(pIn.value)
      renderReadouts()
    })
    pF.wrap.appendChild(pIn)
    controlsHost.appendChild(pF.wrap)
    ui.priceInput = pIn
    ui.priceVal = pF.valEl

    const dF = mkField('Down Payment', state.downPercent + '%')
    const dIn = document.createElement('input')
    dIn.type = 'range'
    dIn.min = '10'
    dIn.max = '80'
    dIn.step = '5'
    dIn.value = String(state.downPercent)
    dIn.style.width = '100%'
    dIn.style.accentColor = 'var(--s-brand)'
    dIn.addEventListener('input', () => {
      state.downPercent = Number(dIn.value)
      renderReadouts()
    })
    dF.wrap.appendChild(dIn)
    controlsHost.appendChild(dF.wrap)
    ui.downInput = dIn
    ui.downVal = dF.valEl

    const prF = mkField('Loan Program')
    const prSel = document.createElement('select')
    prSel.style.minHeight = '42px'
    prSel.style.padding = '8px 10px'
    prSel.style.borderRadius = '4px'
    prSel.style.border = '1px solid var(--s-line, currentColor)'
    prSel.style.background = 'var(--s-bg)'
    prSel.style.color = 'var(--s-ink)'
    for (const p of rates.programs) {
      const opt = document.createElement('option')
      opt.value = p.id
      opt.textContent = p.label + ' (' + p.apr.toFixed(3) + '%)'
      prSel.appendChild(opt)
    }
    prSel.addEventListener('change', () => {
      state.program = prSel.value
      renderReadouts()
    })
    prF.wrap.appendChild(prSel)
    controlsHost.appendChild(prF.wrap)
    ui.progSelect = prSel

    const coF = mkField('Washington County')
    const coSel = document.createElement('select')
    coSel.style.minHeight = '42px'
    coSel.style.padding = '8px 10px'
    coSel.style.borderRadius = '4px'
    coSel.style.border = '1px solid var(--s-line, currentColor)'
    coSel.style.background = 'var(--s-bg)'
    coSel.style.color = 'var(--s-ink)'
    for (const c of rates.counties) {
      const opt = document.createElement('option')
      opt.value = c.id
      opt.textContent = c.label
      coSel.appendChild(opt)
    }
    coSel.addEventListener('change', () => {
      state.county = coSel.value
      renderReadouts()
    })
    coF.wrap.appendChild(coSel)
    controlsHost.appendChild(coF.wrap)
    ui.countySelect = coSel

    const shWrap = document.createElement('label')
    shWrap.style.display = 'flex'
    shWrap.style.alignItems = 'center'
    shWrap.style.gap = '10px'
    shWrap.style.fontSize = '13px'
    shWrap.style.fontWeight = '600'
    shWrap.style.gridColumn = '1 / -1'
    shWrap.style.cursor = 'pointer'
    const shIn = document.createElement('input')
    shIn.type = 'checkbox'
    shIn.checked = state.includeShorelineInsurance
    shIn.style.width = '18px'
    shIn.style.height = '18px'
    shIn.style.accentColor = 'var(--s-brand)'
    shIn.addEventListener('change', () => {
      state.includeShorelineInsurance = shIn.checked
      renderReadouts()
    })
    const shTxt = document.createElement('span')
    shTxt.textContent = 'Include Puget Sound shoreline flood & private dock insurance rider'
    shWrap.appendChild(shIn)
    shWrap.appendChild(shTxt)
    controlsHost.appendChild(shWrap)
    ui.shoreCheck = shIn
  }

  renderReadouts()

  const onAct = ev => {
    const { name, input = {}, reply } = ev.detail || {}
    if (name === 'calculate_mortgage') {
      ev.preventDefault()
      if (typeof input.price === 'number') state.price = input.price
      if (typeof input.downPercent === 'number') state.downPercent = input.downPercent
      if (typeof input.program === 'string') state.program = input.program
      if (typeof input.county === 'string') state.county = input.county
      if (typeof input.includeShorelineInsurance === 'boolean') {
        state.includeShorelineInsurance = input.includeShorelineInsurance
      }
      const calc = renderReadouts()
      reply({ ok: true, estimate: calc })
      return
    }
    if (name === 'compare_loan_programs') {
      ev.preventDefault()
      const price = typeof input.price === 'number' ? input.price : state.price
      const downPercent = typeof input.downPercent === 'number' ? input.downPercent : state.downPercent
      const county = typeof input.county === 'string' ? input.county : state.county
      const comparison = rates.programs.map(p =>
        estimate(rates, {
          price,
          downPercent,
          program: p.id,
          county,
          includeShorelineInsurance: state.includeShorelineInsurance,
        }),
      )
      reply({
        ok: true,
        rateSheetDate: rates.updatedAt,
        price,
        downPercent,
        county,
        programs: comparison.map(c => ({
          program: c.program,
          label: c.programLabel,
          rateApr: c.rateApr,
          monthlyTotal: c.monthlyTotal,
          principalAndInterest: c.principalAndInterest,
          fiveYearInterest: c.fiveYearInterest,
        })),
      })
    }
  }

  el.addEventListener('culm-act', onAct)
  el.dataset.hlMounted = 'true'
  return () => el.removeEventListener('culm-act', onAct)
}
