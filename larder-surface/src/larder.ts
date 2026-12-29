// The planner itself: what is in it and what each action does. No Culm here; the browser app and the MCP server both run it.

export type Aisle = 'Greengrocer' | 'Dairy and eggs' | 'Dry shelf' | 'Bakery'
export type Dish = {
  id: string
  name: string
  minutes: number
  blurb: string
  /** ingredient key, amount for four people */
  needs: [string, number][]
  steps: { text: string; minutes?: number }[]
  note: string
}
type Food = { aisle: Aisle; one: string; many: string; step: number }

/** `one` and `many` hold `#` where the amount goes. */
export const FOODS: Record<string, Food> = {
  tomato: { aisle: 'Greengrocer', one: '# g sungold tomatoes', many: '# g sungold tomatoes', step: 50 },
  basil: { aisle: 'Greengrocer', one: '# bunch of basil', many: '# bunches of basil', step: 1 },
  garlic: { aisle: 'Greengrocer', one: '# head of garlic', many: '# heads of garlic', step: 1 },
  peas: { aisle: 'Greengrocer', one: '# g podded peas', many: '# g podded peas', step: 50 },
  mint: { aisle: 'Greengrocer', one: '# bunch of mint', many: '# bunches of mint', step: 1 },
  shallot: { aisle: 'Greengrocer', one: '# banana shallot', many: '# banana shallots', step: 1 },
  squash: { aisle: 'Greengrocer', one: '# butternut squash', many: '# butternut squashes', step: 1 },
  sage: { aisle: 'Greengrocer', one: '# bunch of sage', many: '# bunches of sage', step: 1 },
  beet: { aisle: 'Greengrocer', one: '# beetroot', many: '# beetroots', step: 1 },
  orange: { aisle: 'Greengrocer', one: '# blood orange', many: '# blood oranges', step: 1 },
  ginger: { aisle: 'Greengrocer', one: '# thumb of ginger', many: '# thumbs of ginger', step: 1 },
  coriander: { aisle: 'Greengrocer', one: '# bunch of coriander', many: '# bunches of coriander', step: 1 },
  aubergine: { aisle: 'Greengrocer', one: '# aubergine', many: '# aubergines', step: 1 },
  courgette: { aisle: 'Greengrocer', one: '# courgette', many: '# courgettes', step: 1 },
  potato: { aisle: 'Greengrocer', one: '# g waxy potatoes', many: '# g waxy potatoes', step: 100 },
  chard: { aisle: 'Greengrocer', one: '# bunch of rainbow chard', many: '# bunches of rainbow chard', step: 1 },
  rocket: { aisle: 'Greengrocer', one: '# bag of rocket', many: '# bags of rocket', step: 1 },
  grapes: { aisle: 'Greengrocer', one: '# g black grapes', many: '# g black grapes', step: 50 },
  parmesan: { aisle: 'Dairy and eggs', one: '# g parmesan', many: '# g parmesan', step: 10 },
  yogurt: { aisle: 'Dairy and eggs', one: '# g thick yogurt', many: '# g thick yogurt', step: 50 },
  butter: { aisle: 'Dairy and eggs', one: '# g salted butter', many: '# g salted butter', step: 10 },
  eggs: { aisle: 'Dairy and eggs', one: '# egg', many: '# eggs', step: 1 },
  feta: { aisle: 'Dairy and eggs', one: '# g feta', many: '# g feta', step: 50 },
  burrata: { aisle: 'Dairy and eggs', one: '# ball of burrata', many: '# balls of burrata', step: 1 },
  spaghetti: { aisle: 'Dry shelf', one: '# g spaghetti', many: '# g spaghetti', step: 50 },
  chickpeas: { aisle: 'Dry shelf', one: '# tin of chickpeas', many: '# tins of chickpeas', step: 1 },
  coconut: { aisle: 'Dry shelf', one: '# tin of coconut milk', many: '# tins of coconut milk', step: 1 },
  bread: { aisle: 'Bakery', one: '# sourdough loaf', many: '# sourdough loaves', step: 1 },
}
export const AISLES: Aisle[] = ['Greengrocer', 'Dairy and eggs', 'Dry shelf', 'Bakery']

export const DISHES: Dish[] = [
  {
    id: 'spaghetti', name: 'Sungold spaghetti', minutes: 25,
    blurb: 'Two kinds of tomato, burst in their own time, and enough pasta water to make them a sauce.',
    needs: [['tomato', 600], ['spaghetti', 400], ['garlic', 1], ['basil', 1], ['parmesan', 60]],
    steps: [
      { text: 'Warm a deep slick of olive oil with six sliced garlic cloves until the edges turn gold.' },
      { text: 'Tip in the tomatoes and a big pinch of salt. Leave them alone until half have burst.', minutes: 12 },
      { text: 'Boil the spaghetti two minutes short of the packet, and keep a mug of the water.', minutes: 8 },
      { text: 'Finish the pasta in the tomatoes with the water, then basil, then parmesan off the heat.' },
    ],
    note: 'Cold leftovers make a good frittata. Fry the tangle until it is crisp, then add three eggs.',
  },
  {
    id: 'peas', name: 'Skillet peas and shallots', minutes: 20,
    blurb: 'A pan of peas treated like the main event, with buttery shallots and toast to push them onto.',
    needs: [['peas', 600], ['shallot', 4], ['butter', 60], ['mint', 1], ['bread', 1]],
    steps: [
      { text: 'Melt the butter and soften the sliced shallots with a pinch of sugar.', minutes: 7 },
      { text: 'Add the peas and a splash of water. Lid on until they are bright and just tender.', minutes: 4 },
      { text: 'Tear in the mint, grind over black pepper, and spoon onto thick toast.' },
    ],
    note: 'Frozen peas are fine. Skip the water and give them two minutes, not four.',
  },
  {
    id: 'squash', name: 'Golden squash soup', minutes: 50,
    blurb: 'Roasted first, so it tastes of the oven. Swirl in the olive oil at the table.',
    needs: [['squash', 1], ['garlic', 1], ['sage', 1], ['bread', 1]],
    steps: [
      { text: 'Halve the squash and roast it cut side down with the whole head of garlic at 200 degrees.', minutes: 40 },
      { text: 'Scoop out the flesh, squeeze in the garlic, and blend with a litre of hot stock.' },
      { text: 'Fry the sage leaves in olive oil for a few seconds and drain them on paper.' },
      { text: 'Season hard, pour into warm bowls, and finish with the sage and its oil.' },
    ],
    note: 'Save the seeds. Toss with salt and smoked paprika and roast for ten minutes.',
  },
  {
    id: 'beets', name: 'Roast beets on yogurt', minutes: 55,
    blurb: 'Hot beets, cold yogurt and charred orange. The pink puddle is the best bit.',
    needs: [['beet', 6], ['yogurt', 400], ['orange', 2], ['mint', 1]],
    steps: [
      { text: 'Wrap the beets in foil with salt and thyme, and roast at 200 degrees until a knife slides in.', minutes: 45 },
      { text: 'Char the orange segments in a dry pan, one side only.', minutes: 3 },
      { text: 'Rub the skins off the beets and cut them into wedges while they are warm.' },
      { text: 'Spread the yogurt thickly, pile everything on top, and scatter over the mint.' },
    ],
    note: 'Wear an apron.',
  },
  {
    id: 'chickpeas', name: 'Coconut chickpeas', minutes: 30,
    blurb: 'A storecupboard supper that tastes as if you had planned it.',
    needs: [['chickpeas', 2], ['coconut', 1], ['ginger', 1], ['coriander', 1], ['shallot', 2]],
    steps: [
      { text: 'Fry the sliced shallots and grated ginger until they smell sweet.', minutes: 5 },
      { text: 'Stir in turmeric, cumin and a spoon of tomato paste, and let them catch a little.' },
      { text: 'Add the chickpeas and coconut milk. Simmer until it coats a spoon.', minutes: 15 },
      { text: 'Finish with lime and all of the coriander, stalks too.' },
    ],
    note: 'Better on the second day. Make double and freeze half before the coriander goes in.',
  },
  {
    id: 'tian', name: 'Slow summer tian', minutes: 95,
    blurb: 'Slow, slouchy and worth the slicing. Put the radio on and stand the vegetables up in circles.',
    needs: [['aubergine', 2], ['courgette', 3], ['potato', 400], ['garlic', 1], ['bread', 1]],
    steps: [
      { text: 'Slice everything as thin as a coin. Salt the aubergine and leave it to weep.', minutes: 20 },
      { text: 'Spread a tin of tomatoes over the base of a round dish with half the garlic.' },
      { text: 'Pack the slices upright in rings, oil them well, and bake under foil at 190 degrees.', minutes: 45 },
      { text: 'Take off the foil and let the edges blacken.', minutes: 25 },
    ],
    note: 'It wants to sit for ten minutes before you cut into it.',
  },
  {
    id: 'curry', name: 'Potato and pea curry', minutes: 40,
    blurb: 'Sunday in a blue bowl. The potatoes should be just about to fall apart.',
    needs: [['potato', 800], ['peas', 200], ['ginger', 1], ['coriander', 1], ['yogurt', 100]],
    steps: [
      { text: 'Toast cumin and mustard seeds in oil until they jump.' },
      { text: 'Add ginger, chilli and a tin of tomatoes, and cook until the oil splits.', minutes: 10 },
      { text: 'Add the potatoes in big pieces with water to cover, and simmer.', minutes: 20 },
      { text: 'Drop in the peas for the last three minutes. Serve with yogurt and coriander.', minutes: 3 },
    ],
    note: 'Crush one potato against the side of the pan to thicken the gravy.',
  },
  {
    id: 'greens', name: 'Eggs in greens', minutes: 20,
    blurb: 'Whatever is wilting in the drawer, plus eggs. It has saved many a Monday.',
    needs: [['chard', 2], ['eggs', 6], ['feta', 150], ['garlic', 1]],
    steps: [
      { text: 'Cook the chard stalks with garlic, then add the leaves by the handful.', minutes: 8 },
      { text: 'Make wells, crack in the eggs, and put the lid on.', minutes: 5 },
      { text: 'Crumble over the feta and bring the pan to the table.' },
    ],
    note: 'Any greens will do. Kale wants five minutes more.',
  },
  {
    id: 'burrata', name: 'Burrata, rocket and grapes', minutes: 10,
    blurb: 'No cooking at all. Take the burrata out of the fridge an hour before, which is the only step that matters.',
    needs: [['burrata', 3], ['rocket', 2], ['grapes', 250], ['bread', 1]],
    steps: [
      { text: 'Halve the grapes and dress them with vinegar and salt.', minutes: 5 },
      { text: 'Heap the rocket on a big plate, tear the burrata over, and add the grapes.' },
    ],
    note: 'Pomegranate seeds if you see them.',
  },
]
export const dishOf = (id: string) => DISHES.find(d => d.id === id)

export type View = 'week' | 'dish' | 'list' | 'pantry'
export type Staple = { key: string; label: string; low: boolean }
export type State = {
  view: View
  dish: string
  people: number
  /** dish ids, tonight first */
  week: string[]
  got: string[]
  extra: { key: string; label: string }[]
  pantry: Staple[]
  notes: Record<string, string>
  /** a running step timer: the step's index and the time it ends, in ms */
  timer?: { dish: string; step: number; ends: number }
  /** raised for every thing the household adds, so keys are never reused */
  seq: number
}

const staple = (key: string, label: string, low = false): Staple => ({ key, label, low })
export const seed = (): State => ({
  view: 'week',
  dish: 'spaghetti',
  people: 4,
  week: ['spaghetti', 'peas', 'squash', 'beets', 'chickpeas', 'tian', 'curry'],
  got: ['spaghetti'],
  extra: [{ key: 'x1', label: 'Oat milk' }, { key: 'x2', label: 'Washing-up liquid' }],
  pantry: [
    staple('oil', 'olive oil', true), staple('salt', 'flaky salt'), staple('pepper', 'peppercorns'),
    staple('cumin', 'cumin seeds'), staple('turmeric', 'turmeric'), staple('tins', 'tinned tomatoes', true),
    staple('stock', 'stock cubes'), staple('vinegar', 'red wine vinegar'), staple('mustard', 'mustard seeds'),
    staple('paprika', 'smoked paprika'), staple('rice', 'basmati rice'), staple('lentils', 'green lentils'),
    staple('honey', 'honey'), staple('oats', 'oats'), staple('flour', 'plain flour'), staple('limes', 'limes'),
  ],
  notes: {},
  seq: 3,
})

export type Item = { key: string; label: string; got: boolean }
const amount = (key: string, four: number, people: number) => {
  const f = FOODS[key]!
  const n = Math.max(f.step, Math.ceil((four * people) / 4 / f.step) * f.step)
  return (n === 1 ? f.one : f.many).replace('#', String(n))
}
/** What one dish needs, for the household. */
export const needs = (s: State, dish: Dish): Item[] =>
  dish.needs.map(([key, n]) => ({ key, label: amount(key, n, s.people), got: s.got.includes(key) }))

/** The week's shopping: every dish's ingredients added up, the staples that run low, and what somebody typed. */
export function shopping(s: State): { aisle: string; items: Item[] }[] {
  const sum = new Map<string, number>()
  for (const id of s.week)
    for (const [key, n] of dishOf(id)!.needs) sum.set(key, (sum.get(key) ?? 0) + n)
  const got = (key: string) => s.got.includes(key)
  return [
    ...AISLES.map(aisle => ({
      aisle: aisle as string,
      items: [...sum].filter(([k]) => FOODS[k]!.aisle === aisle).map(([key, n]) => ({ key, label: amount(key, n, s.people), got: got(key) })),
    })),
    {
      aisle: 'Everything else',
      items: [
        ...s.pantry.filter(p => p.low).map(p => ({ key: p.key, label: p.label[0]!.toUpperCase() + p.label.slice(1), got: got(p.key) })),
        ...s.extra.map(x => ({ ...x, got: got(x.key) })),
      ],
    },
  ].filter(a => a.items.length)
}
export const left = (s: State) => shopping(s).flatMap(a => a.items).filter(i => !i.got).length

/** One thing a person did, already taken apart: `arg` is a dish, food, staple or step, `text` what they typed. */
export type Act = { name: string; arg?: string; text?: string; now: number }

const typed = (t: unknown) =>
  typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, 60) : ''
const MAX_ADDED = 6

/** The next state. Every value is checked here: an act nobody offered changes nothing. */
export function act(s: State, a: Act): State {
  const { arg = '' } = a
  const at = s.week.indexOf(arg)
  const swap = (i: number, j: number) => {
    const week = [...s.week]
    ;[week[i], week[j]] = [week[j]!, week[i]!]
    return { ...s, week }
  }
  switch (a.name) {
    case 'go':
      return arg === 'week' || arg === 'list' || arg === 'pantry' ? { ...s, view: arg } : s
    case 'open':
      return dishOf(arg) ? { ...s, view: 'dish', dish: arg } : s
    case 'earlier':
      return at > 0 ? swap(at, at - 1) : s
    case 'later':
      return at >= 0 && at < s.week.length - 1 ? swap(at, at + 1) : s
    case 'plan':
      return dishOf(arg) && at < 0 && s.week.length < 7 ? { ...s, week: [...s.week, arg] } : s
    case 'unplan':
      return at >= 0 && s.week.length > 1 ? { ...s, week: s.week.filter(d => d !== arg) } : s
    case 'more':
      return s.people < 12 ? { ...s, people: s.people + 1 } : s
    case 'fewer':
      return s.people > 1 ? { ...s, people: s.people - 1 } : s
    case 'got': {
      const known = Object.hasOwn(FOODS, arg) || s.pantry.some(p => p.key === arg) || s.extra.some(x => x.key === arg)
      if (!known) return s
      return { ...s, got: s.got.includes(arg) ? s.got.filter(k => k !== arg) : [...s.got, arg] }
    }
    case 'unpack':
      // home from the shops: staples are full again, and one-off extras are done with
      return {
        ...s,
        pantry: s.pantry.map(p => (s.got.includes(p.key) ? { ...p, low: false } : p)),
        extra: s.extra.filter(x => !s.got.includes(x.key)),
        got: s.got.filter(k => Object.hasOwn(FOODS, k)),
      }
    case 'low':
      return s.pantry.some(p => p.key === arg)
        ? { ...s, pantry: s.pantry.map(p => (p.key === arg ? { ...p, low: !p.low } : p)), got: s.got.filter(k => k !== arg) }
        : s
    case 'additem': {
      const label = typed(a.text)
      return label && s.extra.length < MAX_ADDED
        ? { ...s, extra: [...s.extra, { key: `x${s.seq}`, label }], seq: s.seq + 1 }
        : s
    }
    case 'addstaple': {
      const label = typed(a.text)
      return label && s.pantry.length < 16 + MAX_ADDED
        ? { ...s, pantry: [...s.pantry, { key: `x${s.seq}`, label, low: false }], seq: s.seq + 1 }
        : s
    }
    case 'note': {
      const text = typeof a.text === 'string' ? a.text.trim().slice(0, 400) : ''
      return { ...s, notes: { ...s.notes, [s.dish]: text } }
    }
    case 'timer': {
      const minutes = dishOf(s.dish)?.steps[Number(arg)]?.minutes
      if (!minutes) return s
      const on = s.timer?.dish === s.dish && s.timer.step === Number(arg)
      const { timer: _, ...rest } = s
      return on ? rest : { ...rest, timer: { dish: s.dish, step: Number(arg), ends: a.now + minutes * 60_000 } }
    }
    default:
      return s
  }
}
