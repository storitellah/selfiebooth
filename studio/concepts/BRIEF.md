# Concept brief (shared by all three concept agents)

You are one of three designers in Ghost Studio. Each of you draws one competing concept for the redesign of **Selfie Studio by Storitellah**, a free browser photo booth (repo /home/user/selfiebooth, served from public/). You work blind: do NOT open studio/concepts/ folders other than your own. The owner compares the three concepts side by side and picks one.

## Read first
- /home/user/selfiebooth/studio/01-market-research.md (findings and opportunities)
- /home/user/selfiebooth/docs/screenshots/studio.jpg and phone.jpg (the current design)
- /home/user/selfiebooth/public/js/sketch.js (how the current hand-drawn booth is drawn: seeded wobbly SVG strokes)
- Reference images in /home/user/selfiebooth/studio/references/ (patterns only, never copy; credits in each CREDITS.md)

## Fixed by the owner (do not reopen)
- **One page with no vertical scrolling.** It must fit a 14-inch MacBook viewport (1512×860 CSS px) and an iPhone (393×852).
- **A hand-drawn photo booth look, professional rather than whimsical.**
- **Signature moment:** after the shoot, the printed strip drops out of the booth's slot on screen.
- **Existing features, which must still have a home:**
  - live camera with a countdown, 4 shots by default
  - 108 templates in categories
  - 9 layouts
  - 13 paper colours
  - a caption
  - 50 looks: colour, black and white, white, and Snapseed-style
  - 22 frames
  - 42 draggable stickers
  - setup: camera choice, mirror, countdown, eye-contact guide
  - automatic printing with a copies setting and a printer status chip
  - film roll of past cards
  - share, save and print
  - FAQ, privacy and support links
  - Instagram link
  - logo linking to storitellah.com
- **Studio rules:**
  - no emoji in the UI
  - one line-icon style (lucide-like, inline SVG)
  - nothing flashes, strobes or pulses fast
  - real content, never lorem ipsum
  - "clean, modern, sleek, minimal, premium" are banned as character words
- **Zero dependencies.**
  - Your concept screens are static HTML + CSS + inline SVG.
  - System fonts only, or a font already in the repo.
  - The repo uses system stacks: check the `--sans` / `--serif` / `--mono` variables in public/css/styles.css.
  - Google Fonts is reachable only through fonts.gstatic.com, so avoid web fonts.
- **Use a stand-in for the photo.** Draw the person in the camera view with the sample portrait. Either do it in canvas with `import { sampleShots } from '/js/samples.js'` served from `http://localhost:8123`, or use a simple illustrated silhouette. Never use a real person's photo.

## What to deliver, inside your own folder studio/concepts/<letter>/ only
1. **direction.md**, a five-line Direction (unslop style):
   - Product: one sentence
   - Character: 2–3 concrete words, none of the banned ones
   - World: the place or material
   - Moments: 1–2 places that get rich detail
   - Signature: how the strip drop works in your concept
   - Then a short pitch of 5–8 sentences: what changed from the current design and why, tied to findings in the research file.
   - Then a token list: colours as hex, type, stroke widths, radii.
2. **Five static screens as HTML files** in your folder, each a complete page at its exact size:
   - `1-idle.html` at 1512×860: the booth idle with a live-camera stand-in, waiting to shoot
   - `2-countdown.html` at 1512×860: mid-countdown, shot 2 of 4
   - `3-strip-drop.html` at 1512×860: the strip halfway out of the slot. Show the motion as a frozen frame, and describe the motion in a caption outside the frame.
   - `4-host.html` at 1512×860: where templates, looks, frames, stickers, layout and setup live, with one tab open with real items
   - `5-phone.html` at 393×852: the phone layout showing booth, shutter and style choice
   - You may share one CSS file between them.
   - Every screen must have NO scrollbars: `html,body{overflow:hidden}`, with everything visible inside the viewport.
3. **PNG screenshots of each screen** (1-idle.png … 5-phone.png) at deviceScaleFactor 1, taken with Playwright:
   - Import it with `import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'`.
   - A static server is already running at http://localhost:8123 serving /home/user/selfiebooth/public. Your folder is NOT under public, so open your files with file:// URLs. If you want samples.js, copy what you need inline instead.
   - Look at every PNG yourself with the Read tool and fix anything clipped, overlapping or unreadable before you finish.

## Constraints on your work
- Write ONLY inside studio/concepts/<letter>/. Do not edit anything in public/, test/ or elsewhere. Do not commit or push.
- Keep it to concept quality: 3–5 screens, not a full design system. But make it look finished at first glance, because the owner judges from these PNGs.
- Finish with a short report:
  - the files you made
  - the Direction lines
  - anything you could not do

The owner of this project is the creative director. Write the pitch in plain language for them: say what changes and why, with no marketing tone.
