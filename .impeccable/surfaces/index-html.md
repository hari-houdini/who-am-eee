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

Ambient sound plays on the cube and in the spaces, synthesised in the browser
(no recordings). The owner chose Abyss and had the other four removed. Its mute
button, after orchestrated.nl: a spaced word and a small living mark, low on the
right (top left on a narrow screen inside a space, where the space names fill the
foot). Asked for: rich, very abstract, Apple-like, classy and minimal. The owner
chose Silk and had the other marks removed.

The way out of a space is now a "Home" button made exactly like the mute button,
high on the right, replacing the words "Back to the cube" (still its accessible
name's meaning). The owner chose Wake and had the other marks removed. Where text
above mentions "Back to the cube", it means this button.
The owner asked that it never appear or vanish abruptly: it fades in slowly,
drifting in from the right edge, and fades out the same way (opacity only under
reduced motion).

The faces have a navigation again, asked for by the owner, on the cube and inside
the spaces alike: each item is a living picture of its space (after the cards) and
its name, nothing else; no descriptions or hints. It replaces the space names that
stood along the foot inside a space. A press walks round to that face and into it,
and the face now shown is marked. Asked for: rich, very abstract, Apple-like,
classy and minimal. The owner chose Orbit, a ring that turns the face shown to
the top (low on the left; low and centred on a narrow screen), and had the other
four removed. The owner's one change: a face neither shown nor hovered rests at
reduced visibility (keyboard focus lifts it like hover). Its name fades less
than its picture so that it stays readable. The designation sits a little higher
than first set.

Then the owner asked that the ring show only the face shown until it is opened by
pressing that face. Pressing opens all four; a press on one goes there (on the
face shown: into it from the cube, nothing from inside it); Escape, a press
elsewhere, focus moving on or the mouse leaving shuts it. Hovering a shut ring
only hints at the rest. The owner chose Halo, a fine ring round the one picture,
and had the other four resting looks removed. The owner then moved the face shown
from the top of the ring to its foot, so that shut it stands on the same line as
the Mute button; it wears its name beside it. The ring reads as the cube seen from
above. Where text above says "turns the face shown to the top", this paragraph
wins, as it does where text above says the face names or space names are gone or
remain.

The owner then set the rule for the control rows: controls on one horizontal line
are spaced apart to its ends; the navigation alone on its line is centred. On a
wide screen the shut ring is at the left gutter, as far from its edge as the Mute
mark from the right, and glides inward as it opens to make room for the ring. At
48rem and under, Mute is at the top left (mirrored, mark outward, matching Home
at the top right) and the navigation is centred at the foot, picture and name
together.

Each face now stands for a part of the portfolio and is named for it in the
navigation: Journey, Projects, Skills, Contact (Gate, Prism, Lightspeed,
Eclipse). Where text above uses the space names as labels, these replace them.
Inside the Gate the four phases of work and study are shown on the card carousel
(`<gate-journey>`). Asked for: 3D, rich, graphics-intensive, hyper-realistic and
very abstract, then glass morphism and frosted glass. The owner chose Terrain
frost at 100% transparency and had the rest removed: each card is a clear frosted
pane (no tint on the front) holding a night landscape under the Gate's slit, one
per phase, with shade only behind the words. Blur is kept to the front card and
its neighbours. The owner chose this knowing small text can wash out when a
bright blade passes behind.

Inside the Prism the three side projects are shown the same way (`<face-deck>`
serves both faces). Asked for: the same 100% terrain frost; glass morphism, 3D,
hyper-realistic, very abstract; a repository icon (new tab) in place of the
number and progress in place of the label. The owner chose Crystal and had the
rest removed: one cluster of cut glass per project, clear around it so the pane
stays transparent, solid as far as the project is built and a faint ghost beyond.

Inside the Eclipse is Contact, a dial that enters and leaves gracefully. Of the
first five the owner chose Accretion, then asked: no frosted glass joining the
links to the core, a perfect circle that reads as a minimalistic international
space station, simple lines between the links, and a spin; glass morphism, 3D,
hyper-realistic, very abstract. The owner chose Sails and had the rest removed.
Pressing and holding beside the station, or beside the Journey and Projects
cards, must still trigger the light-speed jump, so only a section's own cards,
station and controls may take the pointer.

Inside Lightspeed is Skills: two icon clouds, one technical and one managerial,
after the Inspira UI icon cloud. Asked for: 3D, rich, graphics-intensive,
hyper-realistic, very abstract. Of the first five the owner chose Helix, with the
black cloud behind it removed ("if needed, use a very subtle shadow"), then of
the helices chose Fibre and had the rest removed. The owner wants only the titles
"Technical" and "Managerial", with no subtitle.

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

## Light warning

Friends found Journey and Projects too flashy, so the owner asked for a warning
for light-sensitive visitors: shown as the loading ends, fading to the cube, and
kept at the foot of the cube afterwards. Aesthetic asked for: 3D, rich,
graphics-intensive, hyper-realistic, very abstract. Of five (Lens, Umbra, Gauze,
Iris, Pane) the owner chose Umbra and had the others removed.

Umbra (`<light-warning>`): as the loading screen's line gathers into its dot, a
sphere of black velvet grows out of that dot, holding a light back so that only
its corona escapes, leaning slowly toward the pointer. "Flashing lights ahead"
and its two sentences sit in the sphere's dark (under it, the sphere lifted, on
a narrow or tall screen). Continue stands alone, centred on the controls' line,
with a hairline that shortens as the words' time runs out (about 7 s, paused
while the pointer is on the words). Continue, Escape or a press off the words
carries on at once. The cube waits slightly forward behind it and settles as it
lifts. It shows on every visit, a link straight into a space included, and is
skipped only when the spaces cannot load.

Afterwards a note, "Flashing lights" with a small crescent mark, stands centred
on the cube's controls' line between the faces and Mute; on a narrow screen it
takes the very foot and the line rises above it. Pressing it brings the warning
back, to stay until dismissed. Inside a space it is hidden.

Nothing in the warning may itself flash: every change is one slow ease, and no
fine or regular pattern is drawn that could shimmer.

## Controls (Corners)

Asked for: Mute, the light warning's note, the ring of faces and Home must never overlap a space's own controls (the Journey cards' counter sat under the ring on a 560×460 window), on every device and browser. Five layouts were drawn — Frame (as before), Dock (one foot line), Corners, Rails (down the sides when wide) and Tuck (marks only). The owner chose **Corners** and discarded the rest, and asked for the warning's note on every page, spaces included.

- One control to a corner on every page: Mute high left, Home high right, the ring low left, the note low right.
- The controls hold a band at the head and one at the foot (`--band-top`, `--band-foot` in global.css). A space keeps to the room between them (`--room-*`, `--room-h`, `--room-w`), which face-deck pads to and the cards, helices and dial size from, so nothing it holds passes under a control.
- On a phone on its side (no more than 30rem tall, 3:2 or wider) the space takes the full height and keeps clear of the sides instead.
- At 30rem wide and under, Mute, Home and the note show their marks only (`--control-words: 0`); the label shrinks to nothing rather than hiding, so each button keeps its name for screen readers.
- Open, the ring lays a pool of dark under itself, so whatever of a space it rises over falls back behind it.
