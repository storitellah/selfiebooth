# Concept C: Night kiosk

## Direction
- **Product:** a free photo booth in the browser: walk up, take four photos, and a printed strip drops out of the slot.
- **Character:** nocturnal, calm, lamp-lit.
- **World:** a photo kiosk on a pavement after dark, drawn in chalk on charcoal. The camera window is the only strong light on the page.
- **Moments:** the camera window (warm glow, eye-line guide, countdown ring) and the side tower with the print slot and tray.
- **Signature:** the booth has a side tower with a slot marked PRINTS. After the fourth photo the slot lamp warms up and the strip feeds out in four steps, one per photo. It drops into the tray, then lifts and moves to the front of "Tonight's roll", where it hangs on a wire with the earlier strips.

## Pitch
The page goes dark and the booth goes from a decoration to the thing that does the work. The research found that nothing happens to the current booth when you shoot, and that the card column shows the strip straight away, so nobody watches the slot. In this concept the card column is gone. The only way to get your strip is to watch it come out of the slot, and after that it hangs in the roll on the right with Share, Save and Print under it. The curtains, red scallop and big sign, which the research said read as "theme park", are replaced by a plain cabinet drawn in chalk and a small lit sign. The warm light comes from the camera window, so a guest looks there first. The shutter is the second-brightest thing on the page, and it sits in the middle of the booth's panel with Import and Retake on either side, not lost in the base of the cabinet. Guests get a short choice on the left: six looks, a caption and a few stickers. Templates, layout, frames, paper, setup and printing are behind one Host button, so the seven tabs now live in a panel guests never open. On phones the camera gets about 40% of the height. The style choice is one swipe row, and the rest goes in a four-item bar at the bottom.

## Tokens
**Colour**
| Token | Hex | Use |
|---|---|---|
| night | `#121316` | page background |
| night-2 | `#17181c` | booth body, phone bar |
| panel | `#1b1c20` | host panel |
| panel-2 | `#222328` | tiles, thumbnails |
| chalk | `#ebe5d8` | line work, main text |
| chalk-2 | `#b9b3a6` | secondary text |
| chalk-3 | `#86827a` | muted text, stencils |
| rule | `#ebe5d8` at 14% | dividers, outlines |
| lamp | `#f2bd72` | shutter, selection, primary button, the only accent |
| lamp-deep | `#d99a45` | shutter shading |
| window | `#fff3dd` | camera-window glow |
| ok | `#9cc5a1` | printer ready, camera on |

**Type** (system stacks from public/css/styles.css, no web fonts)
- Sans `Inter, system-ui…`: UI, 12–15px, 400/500/600
- Serif `Fraunces, Iowan Old Style, Charter, Georgia`: titles (22–28px), booth sign (italic 27px), caption field, countdown numeral (128px)
- Mono `DM Mono, SF Mono, Menlo`: labels, eyebrows (11px, +0.14em tracking, uppercase), stencils, hints

**Line**
- Chalk strokes: 1.5px for the main outline, 1.05px for detail. Each one is drawn twice with a seeded wobble and run through a small turbulence filter.
- Icons: lucide-style, 24px grid, 1.6px stroke, round caps.
- Faint layers: 55%, 16% and 9% opacity (pavement).

**Radii**
- 6px for look thumbnails, 10px for buttons, fields and tiles, 14px for large panels, 999px for chips.
- Cards and strips: 0–3px, because they are paper.

**Motion**
- Slow and stepped, never flashing. Strip feed: 4 × (220ms travel + 300ms rest). Drop: 320ms ease-in. Travel to the roll: 600ms.
- With reduced motion, the strip fades in instead.
