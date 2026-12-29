# Devlog & Patch Notes

# Craftsman's Devlog & Patch Notes

Monthly engineering notes from Nightjar Interactive covering gouache lighting passes, 60fps Steam Deck tuning, combat parry frame data, and closed playtest releases.

steam\://run/2948110 • v0.9.4

nightjar.games/velvet-kit.zip

PATCH v0.9.4 • DECEMBER 2026 • LIGHTING & ACOUSTICS

## Volumetric Lantern Fog & Cathedral Acoustics

Every room in Velvet Hollow composites up to nine hand-painted parallax plates beneath a dynamic two-tone lantern buffer. In v0.9.4 we replaced radial alpha sprites with an analytical fog pass that preserves crisp ink outlines at 1440p and locks to 60fps on Steam Deck OLED at 8W TDP.

```
// Velvet Hollow Lantern Falloff (v0.9.4)
float lanternHalo = pow(1.0 - smoothstep(0.0, u_lanternRadius * 1.45, distToWick), 2.15);
vec3 lit = mix(sampleGouachePlate(uv) * vec3(0.32, 0.28, 0.44), u_lanternAmber * 1.28, lanternHalo * 0.72);
```

Read complete v0.9.4 playtest changelog (14 fixes)

• Added dual-tone amber/teal refraction across all 34 rooms of The Glass Ossuary. • Tuned Bramble Nave cathedral reverb tail from 2.4s to 1.65s so bell parry cues stay crisp. • Fixed an edge case where Silk-Dashing into a hanging censer during hit-stop skipped oil refill.

PATCH v0.9.2 • OCTOBER 2026 • COMBAT & MOVEMENT

## Wick-Blade Parry Buffers & Censer Chains

Playtester telemetry across 640 runs against the Thorn-Choir Bellringer showed players instinctively attempting upward Silk-Dashes 4 frames before landing. We widened parry input buffering to 110ms, expanded downward pogo spark hitboxes, and made hanging censer chains smoothly snap aim within a 22-degree cone.

Inspect v0.9.2 frame-data adjustments

• Wick-Blade active parry window: 7 frames -> 9 frames at 60Hz (150ms). • Silk-Dash recovery cancel into jump: reduced by 2 frames on ledge-grab. • Added optional accessibility slider for parry timing tolerance (100% to 160%).

PATCH v0.8.9 • AUGUST 2026 • WORLD STREAMING

## Zero-Cut Subterranean Room Transitions & Lanternmere Reflections

Descending from the dry stone pews of The Bramble Nave into the submerged causeways of Lanternmere now streams adjacent room textures in the background without fading to black. Acoustic reverb crossfades dynamically as your lantern dips toward the water surface.
