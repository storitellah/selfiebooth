# Concept A: Elevation

- **Product:** a free browser photo booth that shoots four photos and drops a printed strip, on a laptop at an event or on a phone at home.
- **Character:** exact, calm, legible.
- **World:** a product designer's front-elevation drawing in technical pen on cool white drafting paper: ruled lines that overshoot at the corners, dimension marks, centre lines, numbered callouts, a title block. Ink is blue-black; vermilion is the only accent colour.
- **Moments:** the print tower beside the cabinet (slot, drop path, tray), and the title block in the bottom-right corner, which carries the printer status and copies.
- **Signature:** the strip feeds out of the slot in the tower in four short steps, one per photo (0.45 s each, ease-out, no bounce, 1.8 s in total). A dash-dot outline shows in advance where it will hang. It hangs there for 2 s, then slides right along a dashed path into the Prints column and becomes card 07 in the film roll.

## Pitch

The booth stops being decoration and becomes the instructions. Today the shutter, import and retake sit in the cabinet base with a grey hint line under them. Here the drawing labels its own parts with numbered callouts: 1 Lens ("look here at zero"), 2 Shoot ("space bar or tap"), 3 Print slot ("your strip drops here"). The callouts change with the state, so the hint text is part of the structure (research: "the hint line is small grey text"; opportunity 4, line work for structure).

The curtains, scallop and red sign are gone. They read as theme park; ruled ink lines, dimensions and a precise sign board read as a made object, professional and still hand-drawn.

The strip now has somewhere to come from. During the shoot the right column shows a shot schedule (01 taken, 02 counting, 03 and 04 to come), not a finished card, so the only way to see the strip is to watch the slot (research: "the card column duplicates the booth"). After the drop it moves to the column, where Share, Save and Print again sit next to its spec list.

Guests get one short choice: six pinned styles, a caption and the shutter. Templates, layout, paper, looks, frames, stickers, setup and printing move to a Host settings sheet that guests never need to open (opportunity 2). The host pins the six styles guests see.

The printer status and copies live in a drawing title block, so a host can check from across the room that the booth is ready and how many copies it prints. On the phone the camera gets most of the height, the styles sit in one swipe row, and the slot is under the window (opportunity 3).

## Tokens

**Colour**
| Role | Hex |
|---|---|
| Ink (lines, text, solid buttons) | `#1e2630` |
| Mid ink (secondary text, dimensions) | `#5c6973` |
| Construction lines, phantom outlines | `#9db0b9` |
| Rules between rows | `#c9d3d7` |
| Drafting paper (page) | `#f3f5f4` |
| Sheet (inside the border) | `#fbfcfc` |
| Grid, major 48 px / minor 12 px | `#dfe6e8` / `#eaeff0` |
| Accent: shutter, active countdown, selection, the strip in motion | `#e0462b` |
| Status ready (printer dot only) | `#2f7a55` |

**Type** (system stacks already in the repo)
- `--sans` Inter / system-ui: UI text 12–13 px, headings 14–16 px at weight 650, sign lettering 19 px at weight 600 with 0.34 em tracking
- `--mono` DM Mono / ui-monospace: drawing labels, dimensions, title block labels, 7.5–10.5 px uppercase with 0.08–0.18 em tracking
- `--serif` Fraunces / Georgia italic: captions only (on cards and in the caption field)
- Countdown numeral: Inter at weight 200, 68 px on the live view

**Strokes**
- Primary outline: 1.5–1.6 px, overshooting 4 px past corners
- Secondary (inner panels, shelves): 0.55–0.9 px
- Dimensions and leaders: 0.7 px with 45° slash ticks
- Centre line: 0.7 px dash-dot (16 3 2 3); phantom and drop path: dash-dot in construction grey, or accent while in motion
- Icons: lucide-style, 24 grid, 1.75 px, round caps

**Radii**
- Tiles, buttons, inputs: 3–4 px
- Chips: fully round (14 px)
- Callout balloons and the shutter: circles
- The cabinet, window and tower: 0 (square, like a drawing)

## Motion caption for 3-strip-drop
Frozen at 0.9 s of 1.8 s. After photo 04 the slot opens and the strip feeds down in four short steps, one per photo, like a printer head advancing (0.45 s each, ease-out, no bounce). The dash-dot outline is where it stops, hanging from the slot. It stays 2 s so the group can watch it, then slides right along the dashed path (0.6 s) into the Prints column and lands in the film roll as card 07. Nothing flashes, and reduced-motion users get a single 0.3 s fade from slot to column.

## Files
- `1-idle.html` … `5-phone.html` and their PNGs
- `a.css`: styles shared by all five screens
- `build.mjs`: generates the five HTML files (`node build.mjs`)
- `shoot.mjs`: takes the PNG screenshots with Playwright (`node shoot.mjs`)
