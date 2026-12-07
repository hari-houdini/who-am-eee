---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Home

Mode: Experience. Audience: studio and creative-team visitors. Job: feel that the
site bends space, and want to go through one of the faces. Constraints: the four side
faces carry portals into non-Euclidean spaces. Every face is a clean, fully
reflective mirror, and each side holds a portal: Gate, Eclipse, Prism and
Lightspeed, in face order. Pressing the cube, the "Step into" button, Enter, or the
name of the face already shown walks through it into the full space on this same
page; "Back to the cube", Escape or the browser's Back returns. The owner's rules:
the passage must feel like no transition at all, with the spaces living within
the cube; the perspective travels into the portal, which never grows to fill the
screen; each portal shows its scene in true depth; a space is never mirrored or
repeated to fill a face; and nothing is added while entering, only travel. So the
real spaces are rendered in the cube's own WebGL context, each seen from where the
visitor's eye is relative to its face, through the same lens as the cube, and cut
off at the face until the eye passes it: no veil, fade, flash, streaks or reload
may be added. The view's turn about the cube is eased on its way into a space so
that each window keeps its subject in frame. Inspiration only,
nothing copied: Portal 2's portals and a doorway standing between two places. The owner settled on the Lamp portal and had the others
removed: a frameless, door-shaped opening standing on the face's lower edge, lit
by a bar of light opening into two conic fans, a spotlight and a lit line under
the sill, in the space's colours. The light never outlines the door, which would
frame it. Undecided: how the hero joins the base.

Chosen floor: Shroud, black velvet in slow folds that runs to the horizon with no
end. Nothing above the horizon is mirrored below it (the owner saw the ring of
fire "reflected on some other plane"); only a hair of haze joins floor and sky.
The still water and the other trial floors are gone. The owner rejected things
floating in the air.

Chosen scenery: Nerve. Filaments of light run in the creases of the velvet in to
the cube, and the same web hangs faintly in the sky. Hover wakes the filaments and
draws a gold thread from the cursor to the cube; a press on the floor fires a pulse
that the cube's doors answer, and a press on the cube goes into the very face
pressed, which wakes under the cursor, even one seen at a thin angle. The other
sceneries tried (Harp, Arches, Spires, Aurora) are gone.

Now the home page, at `/`. The owner had the spray-paint hero wall removed, and
with it every piece of page furniture: the header with the name, the light
background, the freeze control, the instructions, "Step into" and the face names,
and the name and job title written in the sky. Nothing is on screen but the cube
and its world; inside a space, the space names and "Back to the cube" remain, the
latter being the only way out on screen. The heading and a "Facing …" line remain
for screen readers, and the canvas takes keyboard focus. Where the text above or
below mentions the removed things, this paragraph wins.

The name and job title came back as a hover reveal: unseen on arrival, shown when
the cursor is anywhere outside the cube, with a flare of light shafts. The owner
chose Hairline (one thread of white light, very widely set, a slow glint, name
above the cube and designation below) and had Rim and every other design removed.
Aesthetic asked for: rich, very abstract, Apple-like, classy and minimal. A tap
beside the cube or keyboard focus on it shows the title too.

## Direction contract

THESIS: One cube that is bigger inside than out, four times over. Refuses a
navigation menu or card grid as the way into the work.

OWN-WORLD: A mysterious box in the middle of nowhere: frameless mirror cube over
black velvet, smoke running to infinity, searching cyan and gold beams, a ring of
fire to every quarter. Colour lives in the portals, the beams and the rings.

STORY: Walk round the cube; each face is a different impossible place, and the
far side is where one learns whose it is.

FIRST VIEWPORT: Full-bleed WebGL2: the cube centred, particles answering the
cursor, name top left, theme and motion controls top right, the four space names along the bottom.
Drag, arrow keys or a name walks the camera round a cube that stands still.

FORM: User-pinned. After several rounds of variations the owner chose Corona and
had all others removed. It ships in a dark and a light background.
The name and job title ("Hari Houdini / Senior Web Engineer") are part of the
background landscape, as constellation lettering (stroke capitals drawn in this
project, a star at each corner). The owner chose the flat "Eclipsed" sheet and
defined its place: on the floor the cube floats over (height zero), deep behind
the cube from the arriving visitor, a little short of the far spotlights and the
ring of fire. Hidden by the cube on arrival; panning uncovers it. No intro animation, no
shadows or reflections. The owner chose Standing (upright and fixed) and had the
others removed. Never shown mirrored, so it is absent from behind. Narrow screens
slide the view to keep it in frame. Arrow keys pan an eighth of a turn.
seed: none (unavailable)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Loading screen

The owner chose Horizon, a line of light with an aurora over it and a count under
it, and had the other four looks removed. The owner wants the progress smooth and
clean, one seamless motion, never in chunks. So it is a paced sweep rather than a
step count: it slows toward 94% while anything is still to come, and once the
fonts, the cube, the spaces' code and all four spaces are ready it carries on at
the same speed to 100%. It takes about 3.2 s when loading is quick. No step names
are shown. The sweep and the count are compositor animations laid down in advance,
and the cube is not traced behind the screen, so loading does not stutter it.
Without WebGL, or if the spaces' code cannot be had, it lifts at once; after 25 s
it lifts anyway.

Into the scene the owner chose Seam, then replaced its swinging doors: the line
stands upright, shrinks to a tiny dot, and the dark fades to the cube. The other
four ways in are removed. Aesthetic asked for: rich, very abstract, Apple-like;
hence the system typeface here and nowhere else on the page.
