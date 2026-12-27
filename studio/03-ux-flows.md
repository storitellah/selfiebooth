# UX flows: Concept B (Ink & wash)

There are two users:
- **The guest** shoots and leaves.
- **The host** sets the night up once.

The guest path needs zero setup taps.

## Wireflow screens (10 or fewer)

| # | Screen | Purpose | Layout, top to bottom | Real content |
|---|---|---|---|---|
| 1 | **Booth idle** (desktop 1512×860) | Invite a shot | Header (logo, Instagram, printer chip, Host). Left: headline, six guest styles, caption. Centre: the booth with the live window, Import · Start · Retake, slot plate. Right: film roll on strings, last strip's Share/Save/Print, auto-print note. Footer: privacy line, keys, FAQ/Privacy/Support/storitellah.com | "Step inside. Four photos, *three seconds apart.*"; styles Ink & Ivory, Gold Reception, Garden Wedding, Wedding on Film, Blush Vows, Gatsby Wedding; caption "Ama & Kofi, 27.12.2026" |
| 2 | **Camera permission** | First visit only | The booth window shows "Start the camera"; "Use photos instead" opens Import | "The picture stays in this browser. Nothing is uploaded." |
| 3 | **Countdown** | Shot 2 of 4 | The window shows a big serif numeral and four dots in the booth's mat; the Start button becomes Stop | "2 of 4 · 3" |
| 4 | **Printing / strip drop** | The signature moment | The window dims to "Printing your strip". The strip feeds out of the slot in 3 steps, holds for 0.6 s, then arcs to the next empty peg | "Here it comes. Ama & Kofi, in ink."; "Printing copy 1 of 2" |
| 5 | **Strip on the roll** | Act on it | The new strip on the peg is highlighted, with Share · Save · Print again; tapping a strip opens it larger | "Strip 9 · Ink & Ivory · 9:47 pm" |
| 6 | **Strip opened** (result dialog) | Share or stickers | The strip is large. Stickers can be dragged onto it. Share (system sheet), Save JPG, Print | 42 stickers in Cute / Treats / Party shelves |
| 7 | **Host desk: Templates** | The host picks a template and pins six styles | The desk opens beside the booth, which stays live. Tabs: Templates 108 · Layout 9 · Paper 12 · Looks 50 · Frames 22 · Stickers 42 · Setup · Printing | Weddings filter, 12 templates, pin toggles |
| 8 | **Host desk: Printing** | Set up hands-free print | Printer list (Wi-Fi via the desktop app, Bluetooth in Chrome/Edge), copies, auto-print, test print | "Canon SELPHY CP1300 · 192.168.100.102 · Ready" |
| 9 | **Phone booth** (393×852) | The whole guest flow on a phone | Header (logo, Instagram, info, printer, Host); booth window filling most of the height; Start; slot; one swipe row of styles; Film roll button + caption | same styles |
| 10 | **Phone strip drop + roll sheet** | Signature on phone | The strip drops under the booth, then the film-roll sheet slides up with Share/Save/Print | "Strip 9" |

## Tap counts
- **Guest, shoot and get a print:** 1 tap (Start). Auto-print handles the rest.
- **Guest, share:** 2 taps (strip → Share), then the system sheet.
- **Host, switch the night to weddings:** Host → Templates → Weddings → pin 6 → close. That's about 9 taps, done once.

## Edge cases (each needs a drawn state in hi-fi)
| Case | What happens |
|---|---|
| No camera / camera blocked | The window shows the message, "Try again", and "Use photos instead". The booth still prints imports. |
| No printer | The printer chip reads "No printer". The strip still drops and lands on the roll, and the Print button opens the system dialog. |
| Bluetooth printer connected | The chip reads "Bluetooth · Ready". It auto-prints over Web Bluetooth in Chrome or Edge. |
| iOS (no Web Bluetooth, no silent print) | Printing tab: "On iPhone and iPad, Print opens AirPrint." Auto-print is off. |
| Reduced motion | The strip appears on its peg with a 0.2 s fade, and the countdown numerals swap without scaling. |
| Roll full (more than about 10 strips on desktop) | Older strips move into a second string, then a "+12 earlier" peg opens the roll list. |
| Retake | Tap a shot on the newest strip in the window preview, or Retake to redo the last shot. |

## Data the demo uses (consistent across frames)
- **Couple:** Ama & Kofi. Date 27.12.2026. Strip 9 at 9:47 pm. 8 strips earlier tonight.
- **Printer:** Canon SELPHY CP1300 on Wi-Fi, 2 copies, auto-print on.
- **Template:** Ink & Ivory (Classic strip, Classic Mono look, hairline frame).
