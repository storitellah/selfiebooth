<div align="center">

<img src="public/icon.svg" width="64" alt="" />

# Selfie Studio

### The photo booth that prints itself.

A free, professional photo booth that runs in the browser, made by [Storitellah](https://storitellah.com).<br/>
Choose a template and take the photos. Each card goes to your Wi-Fi, USB or Bluetooth printer as soon as it's ready.

**[Open the booth → selfiebooth.pages.dev](https://selfiebooth.pages.dev)**

![Free](https://img.shields.io/badge/price-free-e5533c?style=flat-square)
![No sign-up](https://img.shields.io/badge/sign--up-none-16161a?style=flat-square)
![Private](https://img.shields.io/badge/photos-stay%20on%20your%20device-1f8a5b?style=flat-square)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-44444c?style=flat-square)
![Node 18+](https://img.shields.io/badge/node-18%2B-7b7b84?style=flat-square)

<img src="docs/screenshots/studio.jpg" alt="The Selfie Studio booth: 108 templates on the left, the live camera with a gold frame in the middle, and the finished card and film roll on the right" width="100%" />

**108 templates** · **50 looks** · **22 frames** · **9 layouts** · **42 stickers you can drag** · **automatic printing**

</div>

---

## Why Selfie Studio

- **It prints automatically.** Every card goes straight to the printer, with no dialog and no one standing by. Wi-Fi printers (AirPrint, Mopria, IPP Everywhere), USB and paired printers go through the small desktop app. Bluetooth photo and thermal printers connect straight from the website.
- **It works with almost any printer.** Selfie Studio asks the printer what it accepts and sends JPEG, PDF, PWG Raster or Apple Raster (URF) to match. That covers the Canon SELPHY range, office inkjets and pocket thermal printers alike.
- **It looks like a studio, not a toy.** A clean interface, a dark camera stage, and templates designed for weddings, galas, brand events and editorial portraits.
- **It edits like a phone editor.** 50 looks, including 22 Snapseed-inspired edits: Portrait, HDR Scape, Drama, Glamour Glow, Tonal Contrast, Structure, Retrolux, Grainy Film, Lens Blur and more.
- **It's private by design.** There are no accounts and nothing is uploaded. Photos stay in your browser until you share, save or print them.

## A look inside

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/looks.jpg" alt="The Snapseed-inspired looks: Portrait, Smooth, Pop, HDR Scape, Drama and more" /></td>
    <td width="50%"><img src="docs/screenshots/frames.jpg" alt="The frame picker: classic mats, shapes, camera frames and decorative gold, deco and neon frames" /></td>
  </tr>
  <tr>
    <td><b>Looks that mean business.</b> Colour, black &amp; white, bright white, and a Snapseed-inspired set with real local-contrast, structure, skin-smoothing, glow and lens-blur processing. The live preview shows exactly what will print.</td>
    <td><b>22 frames, drawn at print resolution.</b> Gallery mats, instant prints, double rules, circle and cameo cut-outs, 35mm film, a viewfinder, cinema bars, a date stamp, gold leaf, art deco, filigree and neon. They stay sharp at any size.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/stickers.jpg" alt="Stickers placed on the live camera with a toolbar to resize, rotate or remove" /></td>
    <td><img src="docs/screenshots/result.jpg" alt="A finished 35mm film strip with options to share, save or print" /></td>
  </tr>
  <tr>
    <td><b>Stickers you place yourself.</b> Tap to add one, then drag it on the live camera. Pinch to resize and rotate, scroll or use the arrow keys on a computer, or use the toolbar. The same placement goes on every photo.</td>
    <td><b>Ready in seconds.</b> Share to WhatsApp, AirDrop or Messages, save a full-resolution JPEG or the 4×6 print sheet, or print again. Every card is kept in the film roll.</td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/home.jpg" alt="The Selfie Studio home page" width="100%" /></p>

## Everything in the box

| | |
|---|---|
| **108 templates** | Weddings · Parties · Corporate &amp; brand · Editorial · Classic booth · Seasonal · Kids &amp; family · Minimal. Search by name, mood or occasion. Each one sets the layout, look, frame, paper, lettering and stickers |
| **9 layouts** | Duo, classic and trio 2×6 strips (two per 4×6 sheet, cut down the middle) · grid card · six-pack · portrait card · square print · wide grid · 35mm film strip |
| **50 looks** | **Colour** (14): Natural Light, Golden Hour, Window Light, Disposable Flash, Retro Chrome, Blue Hour… · **Black &amp; white** (8): Classic Mono, Noir Spotlight, Silver Screen, Cool Selenium, Tintype… · **Bright white** (6): High-Key, Porcelain, Paper White… · **Snapseed-inspired** (22): Portrait, Smooth, Pop, Accentuate, Faded Glow, Morning, Bright, Fine Art, Push, Structure, Silhouette, Drama, HDR Scape, Glamour Glow, Tonal Contrast, Retrolux, Grainy Film, Vintage, Grunge, Lens Blur, Noir Wash, B&amp;W Contrast |
| **22 frames** | Classic · Shapes · Camera · Decorative, all drawn as vectors in the card's paper and ink colours |
| **42 stickers** | Cute, treats, party and word badges. Drag, pinch, rotate, up to 12 per card |
| **12 papers, 7 typefaces** | Black, vintage, white, blush, butter, mint, sky, kraft, cherry, navy, forest, lilac · Serif italic, Sans, Modern caps, Display, Script, Handwritten, Typewriter |
| **Postage stamps** | Turn every photo into a perforated portrait or square stamp, with your own text and values |
| **Film roll** | Every card is kept on the device. Reopen one to restyle it, retake one photo, or download them all as a ZIP |
| **Pro cameras** | DSLR or mirrorless cameras through HDMI capture or USB-C webcam mode, at the camera's highest resolution, with a "look at the lens" cue |
| **Eye contact** | A "look here" tab drops down under the laptop camera during the countdown |
| **Your own photos** | No camera? Import photos and they become cards |

## Printing

Selfie Studio tries these in order and uses the first one available:

| | How | Works with |
|---|---|---|
| **1. Desktop app** | Run Selfie Studio on a computer on the same Wi-Fi. It finds printers by Bonjour, falls back to a subnet scan, and also uses any printer the computer already knows about | AirPrint, Mopria and IPP Everywhere printers; Canon SELPHY CP1300/CP1500; USB and paired Bluetooth printers |
| **2. Web Bluetooth** | Open the printer menu → **Connect Bluetooth printer** (Chrome or Edge on desktop or Android) | ESC/POS pocket and thermal photo printers, 58 mm and 80 mm |
| **3. Print dialog** | Opens by itself after each card, set up for a 4×6 page with zero margins. Start Chrome with `--kiosk-printing` to print silently to the default printer | Any printer your device can print to |

Network printers each get the format they accept, tried in this order: **JPEG → PDF** (the photo wrapped in a page) **→ PWG Raster → Apple Raster (URF)**. The raster formats are encoded in the browser and then sent by the desktop app. Jobs go out borderless on the paper the printer reports: 4×6, or 100×148 mm postcard on a SELPHY. If no printer is on yet, the card waits and prints the moment one appears.

### Install the desktop app

The website can't reach printers on your home network by itself, so for hands-free Wi-Fi printing run Selfie Studio on a computer on that network. It takes about two minutes and needs no admin password.

**Mac** (Terminal):

```bash
curl -fsSL https://selfiebooth.pages.dev/install.sh | bash
```

**Windows** (PowerShell):

```powershell
irm https://selfiebooth.pages.dev/install.ps1 | iex
```

It installs into a "Selfie Studio" folder in your home folder, adds a desktop shortcut and opens the booth at `http://localhost:8080`. To update, run the same line again.

**From the source:**

```bash
git clone https://github.com/storitellah/selfiebooth.git
cd selfiebooth
npm start          # Node 18+, nothing to install
```

<details>
<summary><b>Canon SELPHY CP1300 / CP1500</b></summary>

1. On the printer, choose **Wi-Fi settings → Connection method → Via Wi-Fi network**, on the same network as the computer.
2. Start Selfie Studio on the computer.
3. The SELPHY is found automatically. Open the printer menu and press **Test print**.

If it doesn't appear, type its IP address into the printer menu (on the printer: **Wi-Fi settings → Confirm settings**). On a Mac, allow **Local Network** access for Terminal when macOS asks.
</details>

<details>
<summary><b>Settings</b></summary>

| Env var | Default | |
|---|---|---|
| `PORT` | `8080` | HTTP port |
| `HOST` | `0.0.0.0` | Bind address |
| `PRINTER_URI` | auto-discover | `ipp://`, `ipps://` or `cups:NAME`, e.g. `PRINTER_URI=ipp://192.168.1.40/ipp/print` |
| `SELFIEBOOTH_CONFIG` | `./config.json` | Where the chosen printer is saved |
</details>

## Running an event

1. **Pick a template** and type a caption if you want one. Captions only print when you add one.
2. **Place the stickers** on the live preview and set the countdown under **Setup**.
3. **Shoot.** Guests press the shutter or the space bar. There's a countdown before each pose.
4. **It prints.** Strips come out two to a sheet, ready to cut. Guests can share their own copy right away.
5. **Afterwards,** use **Download all** to get every card at full resolution in one ZIP.

On iPad, add the booth to the home screen and use Guided Access to keep guests in it.

<p align="center"><img src="docs/screenshots/phone.jpg" alt="Selfie Studio on an iPhone" width="300" /></p>

## Privacy

There are no accounts, no analytics and no cloud. The film roll lives in your browser's own storage (IndexedDB) on your device. Read the full [privacy policy](https://selfiebooth.pages.dev/privacy.html).

## Under the hood

Plain JavaScript modules in the browser and a small Node server, with **zero dependencies**. The image pipeline, PDF writer, PWG/URF raster encoders, ESC/POS driver, ZIP writer, IPP client and mDNS discovery are all hand-written.

```
server.js               static server + printer API (/api/printer, /api/printers, /api/print)
lib/                    IPP client, mDNS discovery, subnet scan, printer selection and format fallback
public/js/app.js        the booth: camera, live preview, sticker dragging, shooting, printing
public/js/booth.js      the saved style and the film roll
public/js/layout.js     layouts, papers, typefaces, card and 4×6 sheet rendering
public/js/templates.js  the 108 templates
public/js/filters.js    the 50 looks: tone curves, local contrast, glow, lens blur, grain
public/js/frames.js     the 22 vector frames
public/js/stickers.js   the 42 stickers and their placements
public/js/raster.js     PWG Raster and Apple Raster (URF) encoders
public/js/bluetooth.js  Web Bluetooth ESC/POS printing
public/js/pdf.js        tiny PDF writer · zip.js: tiny ZIP writer
test/                   node --test suites, including a strict SELPHY CP1300 simulator
```

```bash
npm test
```

The site is hosted on Cloudflare Pages, which serves `public/` (see `wrangler.toml`) and deploys on every push.

<sub>Snapseed is a trademark of Google LLC. Selfie Studio's looks are original recreations inspired by its well-known edits, and the project isn't affiliated with Google.</sub>

## Support the project

Selfie Studio is free and always will be. If it made your event better, you can help fund new templates, looks and printer support:

**[Patreon](https://www.patreon.com/cw/kiberastories)** · **[Ko-fi](https://ko-fi.com/kiberastories)** · **M-Pesa** +254711254986

<div align="center">

---

Made by **[Storitellah](https://storitellah.com)** · [@storitellah](https://instagram.com/storitellah)

</div>
