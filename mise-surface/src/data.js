// amounts are for `serves` people; `aisle` groups the shopping list
const i = (id, name, qty, unit, aisle) => ({ id, name, qty, unit, aisle })
export const RECIPES = [
  { id: 'shakshuka', name: 'Shakshuka with herbs', minutes: 35, serves: 4, tint: 'tomato',
    note: 'Let the sauce go darker than you think. The eggs want a thick bed.',
    ingredients: [i('tomato', 'Ripe tomatoes', 900, 'g', 'Greengrocer'), i('pepper', 'Red peppers', 2, '', 'Greengrocer'), i('onion', 'Yellow onions', 1, '', 'Greengrocer'), i('egg', 'Eggs', 6, '', 'Dairy'), i('feta', 'Feta', 120, 'g', 'Dairy'), i('cumin', 'Cumin seed', 2, 'tsp', 'Dry store')],
    steps: ['Soften the sliced onion and peppers in oil over a low flame, about 12 minutes.', 'Toast the cumin in the same pan, then add the chopped tomatoes and a good pinch of salt.', 'Simmer until a spoon leaves a trail, 15 minutes or so.', 'Make six wells, crack in the eggs, cover, and cook until the whites are just set.', 'Crumble over the feta and serve from the pan.'],
    keep: 'The sauce keeps four days in the fridge and three months in the freezer. Cook the eggs fresh each time.' },
  { id: 'lentil', name: 'Lentil and lemon soup', minutes: 40, serves: 4, tint: 'accent',
    note: 'Lemon goes in off the heat, or it turns dull.',
    ingredients: [i('lentil', 'Red lentils', 300, 'g', 'Dry store'), i('onion', 'Yellow onions', 2, '', 'Greengrocer'), i('carrot', 'Carrots', 3, '', 'Greengrocer'), i('lemon', 'Lemons', 2, '', 'Greengrocer'), i('cumin', 'Cumin seed', 1, 'tsp', 'Dry store')],
    steps: ['Sweat the diced onion and carrot with a little salt until soft.', 'Stir in the cumin, then the rinsed lentils and 1.2 litres of water.', 'Simmer for 25 minutes, skimming once.', 'Blend half, stir it back, and finish with lemon juice.'],
    keep: 'Freezes well in single portions. Add a splash of water when you warm it.' },
  { id: 'beans', name: 'Braised white beans', minutes: 50, serves: 6, tint: 'herb',
    note: 'Save the cooking water. It is half of the sauce.',
    ingredients: [i('bean', 'Dried white beans', 450, 'g', 'Dry store'), i('garlic', 'Garlic cloves', 6, '', 'Greengrocer'), i('kale', 'Cavolo nero', 300, 'g', 'Greengrocer'), i('parmesan', 'Parmesan', 60, 'g', 'Dairy'), i('oil', 'Olive oil', 80, 'ml', 'Dry store')],
    steps: ['Simmer the soaked beans with half the garlic until creamy.', 'Warm the oil and the rest of the garlic without letting it colour.', 'Add the beans, a ladle of their water and the torn greens.', 'Cook until glossy, then stir in the parmesan.'],
    keep: 'Better on day two. Keep the beans under their liquid.' },
  { id: 'chicken', name: 'Pot-roast chicken', minutes: 85, serves: 4, tint: 'accent',
    note: 'Rest it for as long as it takes to lay the table and pour a glass.',
    ingredients: [i('chicken', 'Whole chicken', 1.6, 'kg', 'Butcher'), i('potato', 'Waxy potatoes', 800, 'g', 'Greengrocer'), i('garlic', 'Garlic cloves', 8, '', 'Greengrocer'), i('lemon', 'Lemons', 1, '', 'Greengrocer'), i('butter', 'Butter', 50, 'g', 'Dairy')],
    steps: ['Dry the chicken well and salt it the night before if you can.', 'Brown it breast side down in the butter.', 'Tuck the potatoes, garlic and halved lemon around it.', 'Cover and roast at 180 °C for an hour, then 15 minutes with the lid off.'],
    keep: 'Strip the bones for soup. The meat keeps three days.' },
  { id: 'oats', name: 'Overnight oats, plum', minutes: 10, serves: 2, tint: 'tomato',
    note: 'Two spoons more milk than looks right.',
    ingredients: [i('oats', 'Rolled oats', 100, 'g', 'Dry store'), i('milk', 'Whole milk', 300, 'ml', 'Dairy'), i('plum', 'Plums', 4, '', 'Greengrocer'), i('yoghurt', 'Plain yoghurt', 150, 'g', 'Dairy')],
    steps: ['Stir the oats, milk and yoghurt together with a pinch of salt.', 'Leave in the fridge overnight.', 'Top with sliced plums in the morning.'],
    keep: 'Three days in a jar with a lid.' },
  { id: 'pasta', name: 'Courgette pasta', minutes: 25, serves: 4, tint: 'herb',
    note: 'Grate the courgette. It melts into the sauce.',
    ingredients: [i('pasta', 'Short pasta', 400, 'g', 'Dry store'), i('courgette', 'Courgettes', 4, '', 'Greengrocer'), i('garlic', 'Garlic cloves', 3, '', 'Greengrocer'), i('parmesan', 'Parmesan', 80, 'g', 'Dairy'), i('oil', 'Olive oil', 60, 'ml', 'Dry store')],
    steps: ['Cook the grated courgette with oil and garlic until it collapses, 15 minutes.', 'Boil the pasta two minutes short of the packet time.', 'Toss together with a cup of pasta water and the parmesan.'],
    keep: 'The sauce keeps three days. Cook the pasta to order.' },
]
export const byId = Object.fromEntries(RECIPES.map(r => [r.id, r]))
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const MEALS = ['Breakfast', 'Lunch', 'Dinner']
export const AISLES = ['Greengrocer', 'Dairy', 'Butcher', 'Dry store']

export const seed = () => ({
  plan: { '0-2': 'shakshuka', '1-0': 'oats', '1-2': 'lentil', '2-1': 'lentil', '3-2': 'beans', '5-2': 'pasta', '6-2': 'chicken' },
  servings: {},
  ticked: {},
  pantry: [
    { id: 'oil', name: 'Olive oil', qty: 500, unit: 'ml' },
    { id: 'cumin', name: 'Cumin seed', qty: 12, unit: 'tsp' },
    { id: 'onion', name: 'Yellow onions', qty: 2, unit: '' },
    { id: 'oats', name: 'Rolled oats', qty: 750, unit: 'g' },
  ],
})

const round = n => (n >= 20 ? Math.round(n / 5) * 5 : Math.round(n * 4) / 4)
export const amount = (qty, unit) => {
  const [n, u] = unit === 'g' && qty >= 1000 ? [qty / 1000, 'kg'] : [qty, unit]
  const r = u === 'kg' ? Math.round(n * 100) / 100 : round(n)
  return u ? `${r} ${u}` : String(r)
}
export const servingsOf = (s, id) => s.servings[id] ?? byId[id].serves

/** What the week needs, less what the pantry holds. */
export function shopping(s) {
  const need = new Map()
  for (const id of Object.values(s.plan)) {
    const k = servingsOf(s, id) / byId[id].serves
    for (const g of byId[id].ingredients) {
      const at = need.get(g.id) ?? { ...g, qty: 0 }
      at.qty += g.qty * k
      need.set(g.id, at)
    }
  }
  for (const p of s.pantry) {
    const at = need.get(p.id)
    if (at && at.unit === p.unit) at.qty -= p.qty
  }
  return [...need.values()].filter(g => g.qty > 0.01).map(g => ({ ...g, done: !!s.ticked[g.id] }))
}
