# DIY Science Lab — Spark & Wonder

TRY SCIENCE AT HOME · KITCHEN LAB + CODE

# Kitchen Science & Kid Code

Pop open a rainy-day kitchen experiment card below, or copy one of our kid-friendly Scratch and Python mini-labs straight to your computer.

## 4 Kitchen Science Labs

01 · Rainbow Milk Swirl (Ages 4+ · 10 min · Surface Tension)

Supplies: Shallow pie plate, whole milk, 4 drops of food coloring, cotton swab, and one drop of dish soap.

Try it: Pour milk to cover the plate bottom. Drip red, blue, yellow, and green food coloring near the center. Dip the soapy cotton swab gently into the middle and watch colors race outward like fireworks!

Why it works: Soap molecules have two ends — one loves water and one chases milk fat. As millions of soap molecules zoom after fat droplets, they push the food coloring into spinning galaxies.

02 · Fizzy Bottle Rocket Launch (Ages 6+ · 20 min · Thrust & Gas)

Supplies: Empty 1-liter plastic bottle, cork that fits snugly, 3 wooden pencils taped as tripod legs, half cup vinegar, 1 tablespoon baking soda wrapped in tissue paper, and safety goggles.

Why it works (outdoor driveway only!): Vinegar (an acid) plus baking soda (a base) creates carbon dioxide gas. Pressure builds until the cork pops downward, shooting your rocket skyward by Newton's Third Law!

03 · Cereal-Box Rainbow Spectroscope (Ages 8+ · 25 min · Diffraction)

Supplies: Cardboard paper-towel tube, old shiny CD, black tape, scissors, and a narrow paper slit.

Why it works: Microscopic spiral tracks on a CD act like a diffraction grating, splitting room lamps and blue skies (never look directly at the sun!) into their secret fingerprint of rainbow wavelengths.

04 · Citrus Lemon LED Battery (Ages 9+ · 20 min · Circuits)

Supplies: 4 juicy lemons, 4 shiny copper pennies, 4 zinc galvanized nails, alligator-clip wires, and 1 low-voltage red LED.

Why it works: Each lemon is a \~0.9-volt citric-acid cell! Linking 4 lemons penny-to-nail in series boosts the voltage past 3 volts — enough to make a red LED glow brightly.

## Copy-and-Remix Kid Code Snippets

### Scratch · Stomp Rocket Launch

```
when [green flag] clicked
set [altitude v] to (0)
say [3... 2... 1... BLAST OFF!] for (2) secs
repeat (25)
  change y by (12)
  change [altitude v] by (12)
  play sound [whoosh v]
end
```

### Python · Rainbow Prism Sorter

```
# Spark & Wonder Optics Lab: map wavelength (nm) to prism beam colors across the visible spectrum!
def prism_color(nm):
    if nm < 450: return 'Violet'
    if nm < 495: return 'Cobalt Blue'
    if nm < 570: return 'Emerald Green'
    if nm < 620: return 'Sunshine Gold'
    return 'Coral Red'
print(prism_color(470), prism_color(590))
```
