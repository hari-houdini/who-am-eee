# Keep the frame loops independent, the small canvases on WebGL1 and the cube's drawing direct

December 2026. An architecture review proposed deepening five modules. Each was
accepted only as far as it did not make the code weaker. Three fuller versions
were turned down; a later review should not propose them again without new
evidence.

- **No central frame clock.** Elements share one small loop (`createLoop`) but
  each decides when to move and sleep. A single scheduler would tie unrelated
  parts together, and the loops outside the cube cost under 1 ms of script a
  frame (measured on an Apple M5 Pro).
- **No WebGL2 upgrade for the card art, contact station or skill helices.** The
  shared shader module accepts WebGL1 instead. An upgrade would mean rewriting
  their shaders and losing devices that lack WebGL2.
- **No swappable drawing interface for the cube.** Only the decisions about what
  to draw are separate (`base.schedule.animation.ts`). Putting every WebGL call
  behind an interface would add indirection to the busiest, most delicate code.
