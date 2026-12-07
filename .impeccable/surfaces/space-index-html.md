---
version: 2
slug: "space-index-html"
primary_target: "space/index.html"
related_targets: []
---

# Abstract space

Mode: Experience (the scene leads). Audience: the owner choosing one of five
variations; studio visitors later. Page: `/space`, noindex. Reference: neon ring
over crystal shores, and a neon doorway at the end of a canyon of blocks, both over
ripples of black water under stars.

## Direction contract

THESIS: One neon object dead ahead, a starfield, and an endless flight toward it. The
interface is a single quiet picker along the bottom edge; nothing sits over the scene.

OWN-WORLD: Three settled spaces, one variation each: Gate (Blades: a flight through upright chrome and light toward a polished slit door), Eclipse (Infall: a flight through burning rock toward a black hole) and Prism (Shards: a flight through crystal toward a tumbling wrung glass blade). Shared: procedural sky,
things streaming past, HDR neon with bloom, vignette and grain.
Eclipse bends light through Schwarzschild geometry once into a half-float texture
(the bake), then shades the sheared, Doppler-beamed disk every frame.

PRISM: settled as Shards, an endless flight through crystal toward the glass
blade, which stays dead ahead; no water, no road bends, holding the scene jumps to
full speed.

ECLIPSE: settled as Infall, an endless flight through black rock with molten
seams toward the black hole, which stays dead ahead; no water; holding the scene
jumps.

GATE: settled as Blades, an endless flight through a forest of chrome and light
slivers toward the slit door, which stays dead ahead; no water; holding the scene
jumps. With it, all four spaces are flights and none has water.

CONSTRAINTS: At most 200 dust motes (160 used). Per-space colour lives in
`SPACES`, black-hole shape in `HOLE_LOOK`. Space Mono is loaded by the page
script only. Reduced motion freezes the scene on one frame. The bake runs under the
fade; on slow GPUs it can take seconds.
