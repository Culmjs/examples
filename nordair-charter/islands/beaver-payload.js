/**
 * NordAir DHC-2 Beaver Amphibious Weight & Balance Calculator.
 * - keep: true preserves fallback markup and uses #w-<nodeId> hooks.
 * - fetch: "self" loads /assets/aircraft.json from same origin under strict CSP.
 * - Answers WebMCP acts: compute_beaver_payload and select_mission_profile.
 */
export default async function mount(el, settings) {
  const res = await fetch('/assets/aircraft.json')
  if (!res.ok) throw new Error(`Aircraft envelope load failed: ${res.status}`)
  const spec = await res.json()

  const byId = id => el.querySelector(`#w-${id}`)
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.round(n)))

  let mission = spec.profiles[settings?.mission] ? settings.mission : 'aland'
  const init = spec.profiles[mission]
  let passengers = init.defaultPassengers
  let baggageKg = init.defaultBaggageKg
  let fuelLiters = init.defaultFuelLiters
  let floatLockers = !!init.floatLockers

  const compute = () => {
    passengers = clamp(passengers, 1, 6)
    baggageKg = clamp(baggageKg, 0, 180)
    fuelLiters = clamp(fuelLiters, 80, 360)

    const frontPax = Math.min(2, passengers)
    const cabinPax = Math.max(0, passengers - 2)
    const frontKg = frontPax * spec.paxAvgKg
    const cabinKg = cabinPax * spec.paxAvgKg
    const fuelKg = Math.round(fuelLiters * spec.fuelDensityKgPerL * 10) / 10
    const cargoArm = floatLockers ? spec.arms.floatLockers : spec.arms.aftBaggage

    const towKg = Math.round((spec.emptyWeightKg + frontKg + cabinKg + fuelKg + baggageKg) * 10) / 10
    const moment =
      spec.emptyWeightKg * spec.emptyArmIn +
      frontKg * spec.arms.frontPax +
      cabinKg * spec.arms.cabinPax +
      fuelKg * spec.arms.fuel +
      baggageKg * cargoArm
    const cgIn = Math.round((moment / towKg) * 100) / 100
    const marginKg = Math.round((spec.mtowKg - towKg) * 10) / 10
    const weightOk = towKg <= spec.mtowKg
    const cgOk = cgIn >= spec.cgMinIn && cgIn <= spec.cgMaxIn
    const withinEnvelope = weightOk && cgOk
    const status = !weightOk
      ? 'OVERWEIGHT — REDUCE LOAD'
      : !cgOk
        ? cgIn > spec.cgMaxIn
          ? 'AFT CG LIMIT — USE FLOAT LOCKERS'
          : 'FWD CG LIMIT — SHIFT BAGGAGE AFT'
        : 'WITHIN ENVELOPE — CLEARED FOR WATER TAKEOFF'

    return {
      aircraft: spec.registration,
      mission,
      missionLabel: spec.profiles[mission].label,
      passengers,
      baggageKg,
      fuelLiters,
      fuelKg,
      floatLockers,
      towKg,
      mtowKg: spec.mtowKg,
      marginKg,
      cgIn,
      cgMinIn: spec.cgMinIn,
      cgMaxIn: spec.cgMaxIn,
      withinEnvelope,
      status,
    }
  }

  const paint = () => {
    const out = compute()
    const set = (id, text) => {
      const node = byId(id)
      if (node) node.textContent = text
    }
    set('plstat', `ENVELOPE SYNCED · /ASSETS/AIRCRAFT.JSON · ${out.aircraft}`)
    set('pltow', `${out.towKg.toLocaleString('en-US')} kg / ${out.mtowKg.toLocaleString('en-US')} kg`)
    set('plcg', `${out.cgIn.toFixed(2)} in (Certified ${out.cgMinIn}–${out.cgMaxIn} in)`)
    set('plmgn', `${out.status} · ${out.marginKg >= 0 ? '+' : ''}${out.marginKg} kg`)
    set(
      'plcfg',
      `${out.missionLabel} · ${out.passengers} pax · ${out.baggageKg} kg cargo · ${out.fuelLiters} L (${out.fuelKg} kg) · Lockers ${out.floatLockers ? 'ON' : 'OFF'}`,
    )
    set('plpax', `${out.passengers} pax`)
    set('plbag', `${out.baggageKg} kg`)
    set('plfuel', `${out.fuelLiters} L`)

    const lockBtn = byId('pllock')
    if (lockBtn) {
      const lbl = lockBtn.querySelector('[data-s-label]') || lockBtn
      lbl.textContent = `Float Lockers: ${out.floatLockers ? 'On' : 'Off'}`
      lockBtn.setAttribute('aria-pressed', String(out.floatLockers))
    }

    for (const key of Object.keys(spec.profiles)) {
      const btn = byId(`ps${key}`)
      if (!btn) continue
      const active = key === mission
      btn.setAttribute('aria-pressed', String(active))
      btn.style.background = active ? 'var(--s-brand)' : ''
      btn.style.color = active ? 'var(--s-bg)' : ''
      btn.style.borderColor = active ? 'var(--s-brand)' : ''
    }
    return out
  }

  const applyProfile = key => {
    if (!spec.profiles[key]) return
    mission = key
    const p = spec.profiles[key]
    passengers = p.defaultPassengers
    baggageKg = p.defaultBaggageKg
    fuelLiters = p.defaultFuelLiters
    floatLockers = !!p.floatLockers
  }

  const onClick = (id, fn) => {
    const node = byId(id)
    if (node) node.addEventListener('click', () => { fn(); paint() })
  }

  for (const key of Object.keys(spec.profiles)) {
    onClick(`ps${key}`, () => applyProfile(key))
  }
  onClick('paxminus', () => { passengers -= 1 })
  onClick('paxplus', () => { passengers += 1 })
  onClick('bagminus', () => { baggageKg -= 10 })
  onClick('bagplus', () => { baggageKg += 10 })
  onClick('fuelminus', () => { fuelLiters -= 20 })
  onClick('fuelplus', () => { fuelLiters += 20 })
  onClick('pllock', () => { floatLockers = !floatLockers })

  paint()

  const onAct = ev => {
    const { name, input = {}, reply } = ev.detail || {}
    if (name !== 'compute_beaver_payload' && name !== 'select_mission_profile') return
    ev.preventDefault()
    if (name === 'select_mission_profile') {
      if (typeof input.mission === 'string' && spec.profiles[input.mission]) applyProfile(input.mission)
      reply(paint())
      return
    }
    if (typeof input.mission === 'string' && spec.profiles[input.mission]) applyProfile(input.mission)
    if (typeof input.passengers === 'number') passengers = input.passengers
    if (typeof input.baggageKg === 'number') baggageKg = input.baggageKg
    if (typeof input.fuelLiters === 'number') fuelLiters = input.fuelLiters
    if (typeof input.floatLockers === 'boolean') floatLockers = input.floatLockers
    reply(paint())
  }

  el.addEventListener('culm-act', onAct)
  return () => el.removeEventListener('culm-act', onAct)
}
