// Card formats (strips, grids, postcards, film) and the 4x6 print sheet.
//
//  Strips:  2" x 6" at 600 DPI → 1200 x 3600 px. Two print side by side on a
//           4" x 6" sheet with a perforation down the middle to cut along.
//  Cards:   4" x 6" (grid, six-pack, portrait) print one per sheet.
//  Film:    6" x 4" landscape; turned upright to print on a 4" x 6" sheet.

import { applyLook } from './filters.js';
import { releaseCanvas } from './device.js';
import { layoutStickers, drawStickers, normalizeStickers } from './stickers.js';
import { drawFrame } from './frames.js';

export const STRIP_IN = { w: 2, h: 6 };
export const SHEET_IN = { w: 4, h: 6 };
export const SHOTS = 4;
export const DOWNLOAD_DPI = 600;
export const PRINT_DPI = 300;

/**
 * Every card the booth can make. `grid` is columns x rows of photos; sizes
 * are in inches. Margins, gaps and the footer are in inches too.
 */
export const FORMATS = {
  duo: { id: 'duo', name: 'Duo strip', note: '2 poses · 2×6', shots: 2, size: { w: 2, h: 6 }, perSheet: 2, cols: 1, rows: 2, margin: 0.12, gap: 0.1, footer: 0.85 },
  classic: { id: 'classic', name: 'Classic strip', note: '4 poses · 2×6', shots: 4, size: { w: 2, h: 6 }, perSheet: 2, cols: 1, rows: 4, margin: 0.11, gap: 0.08, footer: 0.55 },
  trio: { id: 'trio', name: 'Trio strip', note: '3 poses · 2×6', shots: 3, size: { w: 2, h: 6 }, perSheet: 2, cols: 1, rows: 3, margin: 0.11, gap: 0.09, footer: 0.6 },
  grid: { id: 'grid', name: 'Grid card', note: '4 poses · 4×6', shots: 4, size: { w: 4, h: 6 }, perSheet: 1, cols: 2, rows: 2, margin: 0.18, gap: 0.12, footer: 0.85 },
  six: { id: 'six', name: 'Six-pack', note: '6 poses · 4×6', shots: 6, size: { w: 4, h: 6 }, perSheet: 1, cols: 2, rows: 3, margin: 0.16, gap: 0.1, footer: 0.7 },
  portrait: { id: 'portrait', name: 'Portrait card', note: '1 pose · 4×6', shots: 1, size: { w: 4, h: 6 }, perSheet: 1, cols: 1, rows: 1, margin: 0.22, gap: 0, footer: 1.05 },
  square: { id: 'square', name: 'Square print', note: '1 pose · 4×6', shots: 1, size: { w: 4, h: 6 }, perSheet: 1, cols: 1, rows: 1, margin: 0.3, gap: 0, footer: 2.3 },
  wide: { id: 'wide', name: 'Wide grid', note: '4 poses · 6×4', shots: 4, size: { w: 6, h: 4 }, perSheet: 1, cols: 2, rows: 2, margin: 0.16, gap: 0.1, footer: 0.6 },
  film: { id: 'film', name: 'Film strip', note: '3 poses · 6×4', shots: 3, size: { w: 6, h: 4 }, perSheet: 1, cols: 3, rows: 1, margin: 0.16, gap: 0.1, footer: 0.55, sprockets: 0.34 },
};
export const FORMAT_LIST = Object.values(FORMATS);
export const getFormat = (id) => FORMATS[id] || FORMATS.classic;

export const BACKDROPS = {
  black: { id: 'black', label: 'Black', paper: '#0b0b0c', ink: '#f3ead7', subInk: 'rgba(243,234,215,0.62)', cutMark: '#9a9a9a', texture: 0, dark: true },
  vintage: { id: 'vintage', label: 'Vintage', paper: '#ecdfc3', ink: '#3b2a1c', subInk: 'rgba(59,42,28,0.62)', cutMark: '#a8957a', texture: 1 },
  white: { id: 'white', label: 'White', paper: '#ffffff', ink: '#141414', subInk: 'rgba(20,20,20,0.55)', cutMark: '#c8c8c8', texture: 0 },
  blush: { id: 'blush', label: 'Blush', paper: '#f7d9dc', ink: '#5a2632', subInk: 'rgba(90,38,50,0.6)', cutMark: '#c99aa2', texture: 0 },
  butter: { id: 'butter', label: 'Butter', paper: '#fbe9a6', ink: '#4a3a10', subInk: 'rgba(74,58,16,0.6)', cutMark: '#c9b46c', texture: 0 },
  mint: { id: 'mint', label: 'Mint', paper: '#cfeadb', ink: '#1f4a37', subInk: 'rgba(31,74,55,0.6)', cutMark: '#8fbca5', texture: 0 },
  sky: { id: 'sky', label: 'Sky', paper: '#cfe6f5', ink: '#1d3a57', subInk: 'rgba(29,58,87,0.6)', cutMark: '#8fb2cc', texture: 0 },
  kraft: { id: 'kraft', label: 'Kraft', paper: '#c9a273', ink: '#2e1f10', subInk: 'rgba(46,31,16,0.65)', cutMark: '#8d6c45', texture: 1 },
  cherry: { id: 'cherry', label: 'Cherry', paper: '#b3262d', ink: '#fff1e2', subInk: 'rgba(255,241,226,0.7)', cutMark: '#e58a8e', texture: 0, dark: true },
  navy: { id: 'navy', label: 'Navy', paper: '#1c2a44', ink: '#f2e6c9', subInk: 'rgba(242,230,201,0.65)', cutMark: '#6f7d99', texture: 0, dark: true },
  forest: { id: 'forest', label: 'Forest', paper: '#23412f', ink: '#efe6cc', subInk: 'rgba(239,230,204,0.65)', cutMark: '#6d8a76', texture: 0, dark: true },
  lilac: { id: 'lilac', label: 'Lilac', paper: '#ddd2f0', ink: '#3b2a5c', subInk: 'rgba(59,42,92,0.6)', cutMark: '#a497c2', texture: 0 },
};
export const getBackdrop = (id) => BACKDROPS[id] || BACKDROPS.black;

/** Pixel rectangles for a card of the given format at the given DPI. */
export function cardLayout(format = 'classic', dpi = DOWNLOAD_DPI) {
  const F = typeof format === 'string' ? getFormat(format) : format;
  const W = Math.round(F.size.w * dpi);
  const H = Math.round(F.size.h * dpi);
  const margin = Math.round(F.margin * dpi);
  const gap = Math.round(F.gap * dpi);
  const band = F.sprockets ? Math.round(F.sprockets * dpi) : 0;
  const minFooter = Math.round(F.footer * dpi);
  const top = band ? band : margin;
  const bottomBand = band;
  const photoW = Math.floor((W - margin * 2 - gap * (F.cols - 1)) / F.cols);
  const photoH = Math.floor((H - top - minFooter - bottomBand - gap * (F.rows - 1)) / F.rows);
  const usedW = photoW * F.cols + gap * (F.cols - 1);
  const x0 = Math.round((W - usedW) / 2);
  const frames = [];
  for (let r = 0; r < F.rows; r++) {
    for (let c = 0; c < F.cols; c++) frames.push({ x: x0 + c * (photoW + gap), y: top + r * (photoH + gap), w: photoW, h: photoH });
  }
  const footerTop = top + F.rows * photoH + (F.rows - 1) * gap;
  return {
    W,
    H,
    margin,
    gap,
    frames,
    format: F,
    sprockets: band ? { h: band, top: 0, bottom: H - band } : null,
    footer: { x: 0, y: footerTop, w: W, h: H - footerTop - bottomBand },
    aspect: photoW / photoH,
  };
}

/** The classic 2x6 strip (kept for callers that only deal with strips). */
export function stripLayout(dpi = DOWNLOAD_DPI) {
  return cardLayout('classic', dpi);
}

/** Where each strip lands on the 4x6 sheet, and where to cut. */
export function sheetLayout(dpi = PRINT_DPI, paper = SHEET_IN) {
  // `paper` is in inches; photo printers differ slightly (SELPHY postcard is 100×148 mm).
  const W = Math.round(paper.w * dpi);
  const H = Math.round(paper.h * dpi);
  const half = W / 2;
  // Each half holds one 2×6 strip, scaled to fit and centred, so the cut
  // down the middle always gives two equal strips.
  const k = Math.min(half / STRIP_IN.w, H / STRIP_IN.h);
  const w = STRIP_IN.w * k;
  const h = STRIP_IN.h * k;
  const y = (H - h) / 2;
  return {
    W,
    H,
    strips: [
      { x: (half - w) / 2, y, w, h },
      { x: half + (half - w) / 2, y, w, h },
    ],
    cutX: half,
  };
}

/**
 * Where a single card lands on the print sheet: scaled to fit, centred,
 * and turned upright (`rotate`) when the card is landscape.
 */
export function cardOnSheet(format, dpi = PRINT_DPI, paper = SHEET_IN) {
  const F = typeof format === 'string' ? getFormat(format) : format;
  const W = Math.round(paper.w * dpi);
  const H = Math.round(paper.h * dpi);
  const rotate = F.size.w > F.size.h;
  const cw = rotate ? F.size.h : F.size.w;
  const ch = rotate ? F.size.w : F.size.h;
  const k = Math.min(W / cw, H / ch);
  const w = cw * k;
  const h = ch * k;
  return { W, H, rotate, x: (W - w) / 2, y: (H - h) / 2, w, h };
}

/** Paper size in inches from millimetres (as reported by the printer). */
export function paperFromMm(wmm, hmm) {
  if (!wmm || !hmm) return SHEET_IN;
  return { w: Math.min(wmm, hmm) / 25.4, h: Math.max(wmm, hmm) / 25.4 };
}

/** Centre-crop rectangle of a source so it fills `aspect` (w/h). */
export function coverCrop(srcW, srcH, aspect) {
  if (srcW / srcH > aspect) {
    const w = srcH * aspect;
    return { sx: (srcW - w) / 2, sy: 0, sw: w, sh: srcH };
  }
  const h = srcW / aspect;
  return { sx: 0, sy: (srcH - h) / 2, sw: srcW, sh: h };
}

/** Rewrite the JFIF density so photo apps & printers know the physical size. */
export function setJpegDpi(bytes, dpi) {
  const b = bytes;
  // FFD8 FFE0 len 'JFIF\0' ver(2) units(1) X(2) Y(2)
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff && b[3] === 0xe0 && b[6] === 0x4a && b[7] === 0x46 && b[8] === 0x49 && b[9] === 0x46 && b[10] === 0) {
    b[13] = 1; // dots per inch
    b[14] = dpi >> 8;
    b[15] = dpi & 0xff;
    b[16] = dpi >> 8;
    b[17] = dpi & 0xff;
  }
  return b;
}

// ---------------------------------------------------------------------------
// Rendering (browser)

export function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function paperTexture(ctx, W, H, seed = 3) {
  // Fibres + mottling + a gentle aged edge for the vintage backdrop.
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ctx.save();
  for (let i = 0; i < (W * H) / 900; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = rnd() * W * 0.004 + 0.5;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(120,90,50,0.05)' : 'rgba(255,250,235,0.08)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.hypot(W, H) / 2);
  g.addColorStop(0, 'rgba(140,100,50,0)');
  g.addColorStop(1, 'rgba(140,100,50,0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export const FONTS = {
  caption: '"Fraunces", Georgia, serif',
  stamp: '"DM Mono", "Courier New", monospace',
};

/** Caption typefaces a template can pick: [font-family, weight/style]. */
export const CAPTION_FONTS = {
  serif: { label: 'Serif italic', family: FONTS.caption, weight: 'italic 600' },
  sans: { label: 'Sans', family: '"Inter", "Helvetica Neue", Arial, sans-serif', weight: '700', scale: 0.88 },
  modern: { label: 'Modern caps', family: '"Inter", "Helvetica Neue", Arial, sans-serif', weight: '500', scale: 0.62, upper: true, tracking: 0.28 },
  display: { label: 'Display', family: '"Fraunces", Georgia, serif', weight: '800', scale: 1, upper: true },
  script: { label: 'Script', family: '"Great Vibes", "Snell Roundhand", cursive', weight: '400', scale: 1.35 },
  hand: { label: 'Handwritten', family: '"Caveat", "Bradley Hand", cursive', weight: '700', scale: 1.25 },
  mono: { label: 'Typewriter', family: FONTS.stamp, weight: '500', scale: 0.8 },
};

// Snapshot-style tilt for each of the four frames, in degrees.
export const TILTS = [-2.4, 1.8, -1.5, 2.2, -1.9, 2.6];

/**
 * Scale that keeps a frame rotated by `deg` inside its slot, letting it
 * spill a little into the surrounding margin/gap.
 */
export function tiltScale(w, h, deg, spillX, spillY) {
  const a = Math.abs((deg * Math.PI) / 180);
  const bw = w * Math.cos(a) + h * Math.sin(a);
  const bh = w * Math.sin(a) + h * Math.cos(a);
  return Math.min(1, (w + spillX * 2) / bw, (h + spillY * 2) / bh);
}

// ---------------------------------------------------------------------------
// Vintage postage stamps

export const STAMP_INKS = ['#9a3b2e', '#2f5d62', '#b0832f', '#3b4a7a'];
export const STAMP_SHAPES = { portrait: 0.8, square: 1 };

/** Centres of the perforation holes along all four edges of a w x h stamp. */
export function perforations(w, h, pitch) {
  const holes = [];
  const along = (len) => {
    const n = Math.max(2, Math.round(len / pitch));
    const step = len / n;
    return Array.from({ length: n }, (_, k) => step * (k + 0.5));
  };
  for (const x of along(w)) holes.push([x, 0], [x, h]);
  for (const y of along(h)) holes.push([0, y], [w, y]);
  return holes;
}

/**
 * Size of a stamp that fits a slotW x slotH frame slot, and the photo
 * window inside it. `band` reserves room at the bottom for text/values.
 */
export function stampGeometry(shape, slotW, slotH, band = true) {
  const ratio = STAMP_SHAPES[shape] || STAMP_SHAPES.portrait;
  let H = slotH;
  let W = H * ratio;
  if (W > slotW) {
    W = slotW;
    H = W / ratio;
  }
  const holeR = Math.min(W, H) * 0.028;
  const pad = holeR * 2.8;
  const bandH = band ? H * 0.12 : 0;
  const win = { x: pad, y: pad, w: W - pad * 2, h: H - pad * 2 - bandH };
  return { W, H, holeR, pad, bandH, win, aspect: win.w / win.h };
}

/** Split "10, 25 50" into ['10', '25', '50']. */
export function parseStampValues(text) {
  return String(text || '')
    .split(/[,;\s]+/)
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function drawPostmark(ctx, cx, cy, r, { label, date, minX }, ink) {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.62;
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = r * 0.035;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (label) {
    fitFont(ctx, label.toUpperCase(), r * 1.2, Math.round(r * 0.2), FONTS.stamp, '600');
    ctx.fillText(label.toUpperCase(), cx, cy - r * 0.33);
  }
  fitFont(ctx, date, r * 1.45, Math.round(r * 0.24), FONTS.stamp, '700');
  ctx.fillText(date, cx, label ? cy + r * 0.05 : cy - r * 0.08);
  ctx.font = `600 ${Math.round(r * 0.17)}px ${FONTS.stamp}`;
  ctx.fillText('★ ★ ★', cx, cy + r * 0.4);
  // Wavy cancellation lines trailing off to the left.
  ctx.lineWidth = r * 0.05;
  const start = cx - r * 1.15;
  const stop = Math.max(minX, cx - r * 3.4);
  for (let k = -1.5; k <= 1.5; k++) {
    ctx.beginPath();
    const y0 = cy + k * r * 0.32;
    for (let x = start; x >= stop; x -= r * 0.05) {
      const y = y0 + Math.sin((x / r) * 5) * r * 0.09;
      if (x === start) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Build one postage stamp (perforated paper, framed photo, optional text,
 * value and postmark) on its own canvas so the perforations cut cleanly.
 */
function postageStamp({ img, geo, index, backdrop, text, value, postmark, placeholderInk }) {
  const c = createCanvas(Math.round(geo.W), Math.round(geo.H));
  const ctx = c.getContext('2d');
  const H = c.height;
  const ink = STAMP_INKS[index % STAMP_INKS.length];
  const { x: px, y: py, w: pw, h: ph } = geo.win;
  const band = geo.bandH;

  ctx.fillStyle = backdrop === 'white' ? '#fbf8f1' : '#f6eedb';
  ctx.fillRect(0, 0, c.width, H);

  // Photo window with a fine engraved-style frame.
  if (img) {
    const crop = coverCrop(img.width, img.height, pw / ph);
    ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, px, py, pw, ph);
  } else {
    ctx.fillStyle = '#e4dccb';
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = placeholderInk;
    ctx.font = `${Math.round(ph * 0.3)}px ${FONTS.caption}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), px + pw / 2, py + ph / 2);
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1, H * 0.008);
  ctx.strokeRect(px, py, pw, ph);
  ctx.lineWidth = Math.max(1, H * 0.003);
  const o = H * 0.018;
  ctx.strokeRect(px - o, py - o, pw + o * 2, ph + band + o * (band ? 1.2 : 2));

  // Text and value, only when the host typed them.
  if (band) {
    const by = py + ph + band * 0.55;
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    let valueW = 0;
    if (value) {
      ctx.textAlign = 'right';
      fitFont(ctx, value, pw * 0.45, Math.round(band * 0.62), FONTS.caption, 'italic 800');
      valueW = ctx.measureText(value).width + band * 0.3;
      ctx.fillText(value, px + pw, by);
    }
    if (text) {
      const label = text.toUpperCase();
      ctx.textAlign = value ? 'left' : 'center';
      fitFont(ctx, label, pw - valueW, Math.round(band * 0.34), FONTS.caption, '600');
      ctx.fillText(label, value ? px : px + pw / 2, by);
    }
  }

  if (postmark && img) {
    const r = Math.min(pw, ph) * 0.24;
    drawPostmark(ctx, px + pw - r * 0.9, py + r * 1.05, r, { ...postmark, minX: px }, '#2a2630');
  }

  // Punch the perforations.
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  for (const [x, y] of perforations(c.width, H, geo.holeR * 3.3)) {
    ctx.moveTo(x + geo.holeR, y);
    ctx.arc(x, y, geo.holeR, 0, Math.PI * 2);
  }
  ctx.fill();
  return c;
}

/** "12 Oct 2026 · 9:41 PM" in the booth's locale. */
export function formatStamp(date, locale) {
  const d = date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const t = date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  return `${d} · ${t}`;
}

export function fitFont(ctx, text, maxW, size, font, weight = '') {
  let s = size;
  ctx.font = `${weight} ${s}px ${font}`;
  while (ctx.measureText(text).width > maxW && s > 8) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${font}`;
  }
  return s;
}

/** Film-style sprocket holes along the top and bottom bands. */
function drawSprockets(ctx, L, bd) {
  const { h } = L.sprockets;
  const holeW = h * 0.42;
  const holeH = h * 0.5;
  const pitch = h * 0.95;
  ctx.save();
  ctx.fillStyle = bd.dark ? 'rgba(255,255,255,0.86)' : 'rgba(0,0,0,0.78)';
  for (const y0 of [L.sprockets.top, L.sprockets.bottom]) {
    const y = y0 + (h - holeH) / 2;
    for (let x = pitch * 0.35; x + holeW < L.W; x += pitch) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, holeW, holeH, holeW * 0.22);
      else ctx.rect(x, y, holeW, holeH);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Render a card (strip, grid, postcard or film strip).
 * shots: array of CanvasImageSource (raw captured frames), may contain nulls
 * opts: { format, look, backdrop, caption, captionFont, stamp, dpi, tilt,
 *         postage, stampShape, stampText, stampValues, stickers, frame, date, placeholder }
 *   caption is printed only when non-empty; stamp is the date/time line;
 *   postage turns each photo into a perforated vintage postage stamp, shaped
 *   by stampShape ('portrait' | 'square') with optional stampText and
 *   stampValues (cycled across the stamps).
 */
export function renderCard(
  shots,
  { format = 'classic', look, backdrop = 'black', caption = '', captionFont = 'serif', stamp = '', dpi = DOWNLOAD_DPI, tilt = false, postage = false, stampShape = 'portrait', stampText = '', stampValues = [], stickers = [], frame: frameStyle = null, date = null, placeholder = true } = {},
) {
  const placements = normalizeStickers(stickers);
  const L = cardLayout(format, dpi);
  const bd = getBackdrop(backdrop);
  const canvas = createCanvas(L.W, L.H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bd.paper;
  ctx.fillRect(0, 0, L.W, L.H);
  if (bd.texture) paperTexture(ctx, L.W, L.H);
  if (L.sprockets) drawSprockets(ctx, L, bd);

  const frame = createCanvas(L.frames[0].w, L.frames[0].h);
  const fctx = frame.getContext('2d', { willReadFrequently: true });
  fctx.imageSmoothingQuality = 'high';
  const border = Math.round(0.035 * dpi);

  // Stickers sit inside the part of the photo that stays visible (the stamp window in stamp mode).
  const stickerArea = (w, h) => {
    if (!postage) return { x: 0, y: 0, w, h };
    const label = String(stampText || '').trim();
    const { aspect } = stampGeometry(stampShape, w, h, Boolean(label || stampValues.length));
    const c = coverCrop(w, h, aspect);
    return { x: c.sx, y: c.sy, w: c.sw, h: c.sh };
  };

  L.frames.forEach((r, i) => {
    const shot = shots[i];
    let img = null;
    if (shot) {
      const sw = shot.videoWidth || shot.naturalWidth || shot.width;
      const sh = shot.videoHeight || shot.naturalHeight || shot.height;
      const c = coverCrop(sw, sh, r.w / r.h);
      fctx.drawImage(shot, c.sx, c.sy, c.sw, c.sh, 0, 0, r.w, r.h);
      if (look) applyLook(fctx, r.w, r.h, look, { seed: 101 + i });
      if (frameStyle) drawFrame(fctx, frameStyle, stickerArea(r.w, r.h), { paper: bd.paper, ink: bd.ink, date: date || new Date(), seed: i });
      if (placements.length) drawStickers(fctx, layoutStickers(placements, stickerArea(r.w, r.h)));
      img = frame;
    } else if (!placeholder) {
      return;
    }

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    let w = r.w;
    let h = r.h;
    const spillX = Math.max(L.margin * 0.55, L.gap * 0.45);
    const spillY = L.gap * 0.45 || L.margin * 0.4;
    if (postage) {
      const label = String(stampText || '').trim().slice(0, 30);
      const value = stampValues.length ? String(stampValues[i % stampValues.length]).slice(0, 6) : '';
      const geo = stampGeometry(stampShape, r.w, r.h, Boolean(label || stampValues.length));
      if (tilt) {
        const deg = TILTS[i % TILTS.length];
        ctx.rotate((deg * Math.PI) / 180);
        const k = tiltScale(geo.W, geo.H, deg, (r.w - geo.W) / 2 + spillX, (r.h - geo.H) / 2 + spillY);
        ctx.scale(k, k);
      }
      const art = postageStamp({
        img,
        geo,
        index: i,
        backdrop,
        text: label,
        value,
        postmark: i === 0 ? { label, date: stamp.split(' · ')[0].toUpperCase() } : null,
        placeholderInk: bd.subInk,
      });
      ctx.shadowColor = 'rgba(0,0,0,0.25)';
      ctx.shadowBlur = border * 1.2;
      ctx.shadowOffsetY = border * 0.35;
      ctx.drawImage(art, -geo.W / 2, -geo.H / 2, geo.W, geo.H);
      releaseCanvas(art);
      ctx.restore();
      return;
    }
    if (tilt) {
      const deg = TILTS[i % TILTS.length];
      const k = tiltScale(r.w, r.h, deg, spillX, spillY);
      ctx.rotate((deg * Math.PI) / 180);
      ctx.scale(k, k);
      // A snapshot border with a soft shadow, like prints pinned to a board.
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = border * 1.4;
      ctx.shadowOffsetY = border * 0.4;
      ctx.fillStyle = backdrop === 'white' ? '#fafafa' : '#fffdf7';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.shadowColor = 'transparent';
      w -= border * 2;
      h -= border * 2;
    }
    if (img) {
      ctx.drawImage(img, 0, 0, r.w, r.h, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = bd.dark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = bd.subInk;
      ctx.font = `${Math.round(Math.min(h, w) * 0.22)}px ${FONTS.caption}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), 0, 0);
    }
    ctx.restore();
  });

  releaseCanvas(frame);

  // Footer: optional caption, then the date & time the card was taken.
  const f = L.footer;
  const cx = L.W / 2;
  const maxW = L.W - L.margin * 2.4;
  const cf = CAPTION_FONTS[captionFont] || CAPTION_FONTS.serif;
  let text = String(caption || '').trim().slice(0, 48);
  if (cf.upper) text = text.toUpperCase();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const stampY = text ? f.y + f.h * 0.74 : f.y + f.h * 0.5;
  // Footers on wide cards are short relative to their width; size from both.
  const base = Math.min(f.h, L.W * 0.32);
  if (text) {
    ctx.fillStyle = bd.ink;
    const size = fitFont(ctx, text, maxW * (cf.tracking ? 0.8 : 1), Math.round(base * 0.3 * (cf.scale || 1)), cf.family, cf.weight);
    if (cf.tracking && 'letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(size * cf.tracking)}px`;
    ctx.fillText(text, cx, f.y + f.h * 0.4);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }
  if (stamp) {
    ctx.fillStyle = text ? bd.subInk : bd.ink;
    const ds = fitFont(ctx, stamp.toUpperCase(), maxW, Math.round(base * (text ? 0.12 : 0.15)), FONTS.stamp, '500');
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(ds * 0.12)}px`;
    ctx.fillText(stamp.toUpperCase(), cx, stampY);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }
  return canvas;
}

/** Render the classic strip (or any format passed in opts). */
export function renderStrip(shots, opts = {}) {
  return renderCard(shots, opts);
}

/**
 * Dash pattern for the cut line down the middle of the sheet: [y0, y1]
 * segments in pixels, starting below the scissors mark.
 */
export function perforationDashes(H, dpi) {
  const dash = 0.06 * dpi;
  const gap = 0.045 * dpi;
  const start = 0.2 * dpi; // room for the scissors
  const out = [];
  for (let y = start; y < H; y += dash + gap) out.push([y, Math.min(H, y + dash)]);
  return out;
}

/** A dashed "cut here" perforation with a small scissors mark at the top. */
function drawPerforation(ctx, S, dpi, colour) {
  const x = S.cutX;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.5, dpi * 0.006);
  ctx.beginPath();
  for (const [y0, y1] of perforationDashes(S.H, dpi)) {
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
  }
  ctx.stroke();

  // Scissors, blades pointing down the cut line.
  const u = dpi * 0.03;
  ctx.translate(x, dpi * 0.09);
  ctx.lineWidth = Math.max(1.2, dpi * 0.005);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * u * 0.75, -u * 0.9, u * 0.55, 0, Math.PI * 2); // finger loops
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side * u * 0.45, -u * 0.45);
    ctx.lineTo(-side * u * 0.55, u * 2); // blades crossing
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, u * 0.25, u * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Lay a card onto the print sheet: two copies of a strip side by side with a
 * perforation to cut along, or one card (turned upright if it is landscape).
 */
export function renderSheet(card, { format = 'classic', backdrop = 'black', dpi = PRINT_DPI, cutMarks = true, paper = SHEET_IN } = {}) {
  const F = getFormat(format);
  const bd = getBackdrop(backdrop);
  if (F.perSheet === 1) {
    const S = cardOnSheet(F, dpi, paper);
    const canvas = createCanvas(S.W, S.H);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = bd.paper;
    ctx.fillRect(0, 0, S.W, S.H);
    if (S.rotate) {
      ctx.translate(S.x + S.w, S.y);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(card, 0, 0, S.h, S.w);
    } else {
      ctx.drawImage(card, S.x, S.y, S.w, S.h);
    }
    return canvas;
  }
  const S = sheetLayout(dpi, paper);
  const canvas = createCanvas(S.W, S.H);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = bd.paper;
  ctx.fillRect(0, 0, S.W, S.H);
  for (const r of S.strips) ctx.drawImage(card, r.x, r.y, r.w, r.h);
  if (cutMarks) drawPerforation(ctx, S, dpi, bd.cutMark);
  return canvas;
}

export async function canvasToJpeg(canvas, { dpi, quality = 0.95 } = {}) {
  const blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not encode JPEG'))), 'image/jpeg', quality));
  if (!dpi) return blob;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return new Blob([setJpegDpi(bytes, dpi)], { type: 'image/jpeg' });
}
