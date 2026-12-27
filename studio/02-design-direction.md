# Design direction (owner picked Concept B, 27 Dec 2026)

## Direction
- **Product:** A free photo booth in the browser that shoots four photos, prints the strip by itself and lets a host set the night up out of the guests' way.
- **Character:** inked, warm, assured.
- **World:** brush, ink and watercolour wash on cream cotton stock, like a magazine cover or a picture book for adults. A vermilion booth stands on a real floor with a lamp and a plant beside it.
- **Moments:** the booth's front (the live window, the Start button, the brass slot plate) and the film roll, where finished strips hang on pegs from a string.
- **Signature:** when shot 4 lands, the window dims to "Printing your strip". The strip feeds out of the slot in three short steps, hangs for a beat, then lifts and travels in one arc to the next empty peg on the film roll. The string dips under its weight and settles.

## Pitch
The booth is no longer decoration around the camera. It now carries the whole flow: you press Start on it, the countdown runs in its window, and the strip comes out of its slot. This answers the research finding that "nothing happens to the booth when you shoot". The card column is gone. Strips hang on a film roll to the right instead, and a new strip has to travel there from the slot. So the drop is something you watch, not a copy of what is already on screen. Guests see one Start button, six styles and a caption field. Templates, layout, looks, frames, stickers, paper, setup and printing live behind one Host button, on a Host desk that opens beside a booth that stays live (research opportunity 2, and the "seven tabs is a lot for a guest" finding). The host picks which six styles guests see by pinning them, so a wedding shows wedding styles. The curtains, scallops and theme-park red are gone. The illustration is now an ink drawing with restrained washes, line work carries the structure, and the type and controls stay crisp. On a phone the window gets most of the height, and the style choice becomes one swipe row under the booth.

## Tokens
**Colour**
| Token | Hex | Use |
|---|---|---|
| paper | `#f3ecdf` | page stock (vignettes to `#ebe2d1` at the edges, plus a multiply grain) |
| mat | `#f8f2e6` | booth mat, panels, button fills |
| ink | `#221c18` | line work, text, primary buttons |
| ink-2 | `#5b5048` | body text |
| ink-3 | `#857869` | hints, counts (large or secondary text only) |
| rule | `#d6cab6` | hairline dividers |
| vermilion | `#c65a3a` | booth wash, selection, the countdown stop |
| vermilion deep | `#9c4128` | side of the booth, kicker and italic accents |
| indigo | `#46607a` | the curtain wash |
| ochre | `#d7a24a` | slot plate, pegs, lamp light, "printing" dot |
| sage | `#7f8c6a` | plant; printer-ready dot `#6f8f4e` |

**Type** (system stacks, no web fonts)
- Serif, the voice: `'Iowan Old Style', 'Palatino Linotype', Caladea, Georgia, serif`. Headlines 41/1.05 regular with an italic second line; section heads 19–30 italic; the caption field 19 italic.
- Sans, the controls: `Inter, ui-sans-serif, system-ui, …` (the repo's `--sans`). 12–13.5, weights 500 and 600.
- Mono, labels and kickers: the repo's `--mono`. 10–11 px, uppercase, letter-spacing 0.12–0.16em.

**Strokes**
- Booth line work: 1.8 px main, 1.15 px thin, 0.75 px hair. Every line is drawn twice with the seeded wobble from `sketch.js`, then roughened with an SVG displacement filter (scale 2.2).
- Washes: SVG turbulence displacement (scale 10), with pigment grain and blooms in the alpha. Each wash sits 2–3 px off its ink line, like a misregistered print.
- Icons: lucide geometry, stroke 1.75, round caps.

**Radii:** pills 15–20 px (chips, Host, actions); tiles and panels 3 px; printed cards are square-cornered.

**Motion:** ease-out, 0.2–0.7 s, nothing faster than one step every 0.5 s. No flash, no bounce. With reduced motion, things fade in over 0.2 s.
