# Market research: browser and event photo booths

Phase 1 of the booth redesign. The research is limited by two things:
- Selfie Studio collects no analytics, so there are no drop-off numbers to work from.
- ui-catalogue holds only one photo-booth design. The references below are the closest patterns from neighbouring jobs: camera capture, filter rails, sticker trays and print prompts.

Competitor notes come from public product pages and the studio's own knowledge. Anything not checked this session is marked *(unverified)*.

## Who uses it, and when
1. **A host at an event** (wedding, birthday, school fair). They set it up on a laptop or iPad next to a printer and leave it running. Guests walk up and shoot with no help, and the strips come out of the printer.
2. **Someone alone or with friends at home**, on a phone or laptop. They shoot, save or share, and maybe print on a home printer.
3. **The owner's own family**: two daughters who love stickers.

Each of the three guest scenarios has one main job that needs zero setup taps: shoot four photos and get a strip.

## Competitors

| Product | Flow | Where it wastes taps or attention | Verdict for Selfie Studio |
|---|---|---|---|
| **MySketchBooth** (mysketchbooth.com, the owner's reference) | You see a drawn booth exterior, enter it, shoot, then pick a filter and frame and download a strip. Oswald type, SVG booth drawings. | Google Analytics and AdSense on the page. Setup and shooting are separate screens. | **COPY** the drawn booth as the whole page's metaphor. **DIVERGE:** no ads or tracking, and everything stays on one screen. |
| **XOXO Digital Photobooth** (sej, ui-catalogue `booth/`) | A drawn booth on a blank page with one ENTER SHOP button. | One idea, very clear, but you must enter before you can see anything. | **IMPROVE:** keep "the booth is the button", but show the live camera inside the booth straight away. |
| **Apple Photo Booth** (macOS) | A big live view, a single red shutter, filmstrip below. Effects sit behind a grid button. | No print path, and only Apple hardware *(known)*. | **COPY** a single dominant shutter with a filmstrip of past shots. |
| **Simple Booth HALO / Snappic** (iPad event booths, paid) | An attract screen → tap to start → countdown → review → share by text or email, or print. A host dashboard sets templates *(unverified)*. | The attract screen and the review screen each add a tap per guest. Subscription pricing. | **COPY** the guest flow: start, countdown, done. **DIVERGE:** no attract screen, because the live camera is the attract screen. |
| **Physical booths** (Photo-Me, Fotoautomat) | Curtain → seat → four flashes → the strip drops out of a slot about 3 minutes later. | Waiting. | **COPY** the strip dropping out of the slot. That is the owner's chosen signature moment. |
| **CapCut** (ui-catalogue `capcut/`, screens 31–36 and 87–89) | The editor puts tools in a bottom tab bar: Filters, Adjust and so on, each opening one horizontal tile rail with category chips above it. | Dense, with paywall "Pro" badges on tiles. | **COPY** one rail per tab with chips above the tiles (we already have this). **DIVERGE:** no badges, and fewer labels on each tile. |
| **Airbnb ID selfie** (`camera/`, screen 88) | A dark modal, a circle face guide, and one line of instruction. | — | **COPY** the eye-line guide treatment: one line, low contrast, nothing else on the live view. |
| **VEED email prompt** (`printer/`, screen 12) | A small printer illustration with paper coming out, carrying the message. | — | **IMPROVE:** use the same "paper carries the message" idea for print status. |

## What the current Selfie Studio does well, so we keep it
- The whole page is one screen with no scroll. The camera is live on load once permission is granted.
- Settings sit in one dock with seven tabs. Each tab is a single horizontal rail.
- The card and film roll are always visible on desktop.
- It prints automatically to Wi-Fi and Bluetooth printers.

## What it does badly
- **The booth drawing is decoration.** Nothing happens to it when you shoot. The print slot holds a static strip that never changes.
- **The shutter, import and retake controls are lost in the base of the cabinet.** The hint line is small grey text.
- **The card column duplicates the booth:** you see the strip at once, so there's no reason to watch the slot.
- **On phones, the dock takes about 38% of the height**, and the camera shrinks to 341×243.
- **Seven tabs is a lot for a guest.** Most guests never need Setup, and should not see it.
- **The curtains, red scallop and sign** read as "theme park" next to the owner's "professional, not whimsical" brief.

## Opportunities to test in the concepts
1. **Make the booth do the work.** After shooting, the strip slides out of the slot, then lands in the card column or roll. This is the signature moment.
2. **Split the guest view from the host view.** Guests see the shutter and a short choice of styles. Templates, layout, setup and printing sit behind one "Host" control.
3. **On phones, give the camera the height.** Put the style choice in one swipe row and the strip drop under the booth.
4. **Use drawn line work for structure only** (the cabinet, the slot, the dividers), not as ornament. Keep the type and controls crisp.

## References pulled (credits in `studio/references/*/CREDITS.md`)
- `booth/`: XOXO Digital Photobooth by sej
- `capcut/`: CapCut screens 31, 33, 36, 58, 87–89, 150–152 (© CapCut)
- `camera/`: Airbnb screens 85, 88 (© Airbnb)
- `printer/`: VEED screen 12 (© VEED)
- `stickers/`: Jadeo die-cut stickers by Guillermina Teves-Bejar; sticker icons by Dmitri
- `chips/`: Ink Fill Filter Chips by Soybean°
- `paper/`: Paper-Cut Fruit Cards by Ann Nguyen
- `gallery/`: Infinite Canvas Photo Gallery by Anoop
- `anydistance/`: Any Distance screen 57 (© Any Distance)

The references inform patterns only. Nothing is traced, and the palette, type and signature come from the owner's direction.
