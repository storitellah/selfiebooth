// Mini zines: eight little pages printed on one sheet of Letter or A4 paper.
// Fold it, make one cut, and it becomes a booklet. Each project keeps its own
// zine, built from that project's photos and strips.

import { getBackdrop, CAPTION_FONTS, FONTS, coverCrop, createCanvas, paperTexture, perforations, fitFont } from './layout.js';
import { releaseCanvas } from './device.js';

export const PAGE_COUNT = 8;

/** Sheet sizes in inches, landscape. */
export const ZINE_PAPERS = {
  letter: { id: 'letter', label: 'US Letter', w: 11, h: 8.5, pt: [792, 612] },
  a4: { id: 'a4', label: 'A4', w: 297 / 25.4, h: 210 / 25.4, pt: [841.89, 595.28] },
};

export function zinePageSize(paper = 'letter', dpi = 300) {
  const P = ZINE_PAPERS[paper] || ZINE_PAPERS.letter;
  const w = P.w / 4;
  const h = P.h / 2;
  return { w, h, W: Math.round(w * dpi), H: Math.round(h * dpi), pt: [P.pt[0] / 4, P.pt[1] / 2] };
}

/**
 * Where each page sits on the sheet (page 1 = front cover … page 8 = back).
 * The top row prints upside down so that, once folded, every page is upright.
 */
export const IMPOSITION = [
  { col: 3, row: 1, flip: false },
  { col: 3, row: 0, flip: true },
  { col: 2, row: 0, flip: true },
  { col: 1, row: 0, flip: true },
  { col: 0, row: 0, flip: true },
  { col: 0, row: 1, flip: false },
  { col: 1, row: 1, flip: false },
  { col: 2, row: 1, flip: false },
];

export const ZINE_LAYOUTS = {
  cover: { label: 'Cover', photos: 1, text: 'title' },
  full: { label: 'Full photo', photos: 1, text: 'caption' },
  snapshot: { label: 'Snapshot', photos: 1, text: 'note' },
  duo: { label: 'Two photos', photos: 2, text: 'caption' },
  grid: { label: 'Four photos', photos: 4, text: 'caption' },
  strip: { label: 'Whole strip', photos: 0, strip: true, text: 'caption' },
  stamp: { label: 'Postage stamp', photos: 1, text: 'stamp text' },
  quote: { label: 'Words', photos: 0, text: 'words' },
  back: { label: 'Back cover', photos: 0, text: 'note' },
};

const Z = (id, name, backdrop, font, pages, hints = []) => ({ id, name, theme: { backdrop, font }, pages, hints });

export const ZINE_TEMPLATES = [
  Z('party-recap', 'Party Recap', 'butter', 'sans', ['cover', 'strip', 'full', 'grid', 'quote', 'duo', 'snapshot', 'back'], ['Party name', 'The first strip', 'Best moment', 'The whole crew', 'Quote of the night', '', 'Note to the host', 'Date & place']),
  Z('love-story', 'Love Story', 'blush', 'serif', ['cover', 'snapshot', 'quote', 'full', 'duo', 'stamp', 'strip', 'back'], ['Our names', 'How it started', 'A line from the vows', '', '', 'Sealed with love', '', 'With love, …']),
  Z('best-friends', 'Best Friends', 'lilac', 'hand', ['cover', 'grid', 'snapshot', 'snapshot', 'quote', 'strip', 'duo', 'back'], ['Us!', '', 'Inside joke', 'Another one', 'Why we are friends', '', '', 'Friends forever']),
  Z('family-album', 'Family Album', 'vintage', 'serif', ['cover', 'full', 'duo', 'snapshot', 'grid', 'quote', 'strip', 'back'], ['The family', 'Everyone together', '', 'Little ones', '', 'A family saying', '', 'Year']),
  Z('postal', 'Postal Zine', 'kraft', 'mono', ['cover', 'stamp', 'stamp', 'quote', 'stamp', 'stamp', 'strip', 'back'], ['Greetings from…', '', '', 'Wish you were here', '', '', '', 'Return address']),
  Z('minimal', 'Minimal Mono', 'white', 'mono', ['cover', 'full', 'full', 'quote', 'full', 'full', 'full', 'back'], ['Title', '', '', 'One sentence', '', '', '', 'Credits']),
  Z('after-dark', 'After Dark', 'black', 'display', ['cover', 'full', 'strip', 'quote', 'grid', 'full', 'snapshot', 'back'], ['Night out', '', '', 'Said at 2 am', '', '', '', 'The end']),
  Z('scrapbook', 'Scrapbook', 'kraft', 'hand', ['cover', 'snapshot', 'duo', 'snapshot', 'quote', 'grid', 'snapshot', 'back'], ['Scrapbook', 'Remember this?', '', '', 'Favourite memory', '', '', '']),
  Z('little-ones', 'Little Ones', 'sky', 'sans', ['cover', 'snapshot', 'grid', 'quote', 'full', 'duo', 'strip', 'back'], ['Name, age', 'Big smile', '', 'Funniest thing said', '', '', '', 'Love, …']),
  Z('holiday', 'Holiday Card', 'forest', 'serif', ['cover', 'full', 'quote', 'grid', 'snapshot', 'duo', 'strip', 'back'], ['Season’s greetings', '', 'Our year in a line', '', '', '', '', 'From our home to yours']),
  Z('gallery', 'Gallery Catalogue', 'white', 'serif', ['cover', 'full', 'full', 'full', 'quote', 'full', 'full', 'back'], ['Exhibition title', 'Plate I', 'Plate II', 'Plate III', 'Artist statement', 'Plate IV', 'Plate V', 'Credits']),
  Z('strip-collection', 'Strip Collection', 'black', 'mono', ['cover', 'strip', 'strip', 'strip', 'strip', 'strip', 'strip', 'back'], ['Booth log', '', '', '', '', '', '', 'Thanks for stopping by']),
];

export const getZineTemplate = (id) => ZINE_TEMPLATES.find((t) => t.id === id) || ZINE_TEMPLATES[0];

/** A fresh zine for a project, laid out from a template. */
export function createZine(templateId, { title = '' } = {}) {
  const t = getZineTemplate(templateId);
  return {
    template: t.id,
    paper: 'letter',
    theme: { ...t.theme },
    guides: true,
    numbers: true,
    pages: t.pages.map((layout, i) => ({ layout, text: i === 0 ? title : '', photos: [] })),
  };
}

/** Switch template but keep the words and photos already chosen. */
export function applyZineTemplate(zine, templateId) {
  const t = getZineTemplate(templateId);
  return { ...zine, template: t.id, theme: { ...t.theme }, pages: t.pages.map((layout, i) => ({ ...(zine.pages[i] || { text: '', photos: [] }), layout })) };
}

/**
 * Fill every empty photo slot with the project's photos, oldest first.
 * sessions: [{ id, takenAt, shots: [..] }]. Returns a new zine.
 */
export function autoFillZine(zine, sessions, { replace = false } = {}) {
  const ordered = [...sessions].sort((a, b) => a.takenAt - b.takenAt);
  const shots = ordered.flatMap((s) => s.shots.map((_, i) => ({ s: s.id, i })));
  let si = 0;
  let pi = 0;
  const nextStrip = () => (ordered.length ? { s: ordered[si++ % ordered.length].id } : null);
  const nextShot = () => (shots.length ? shots[pi++ % shots.length] : null);
  const pages = zine.pages.map((page) => {
    const L = ZINE_LAYOUTS[page.layout] || ZINE_LAYOUTS.full;
    const keep = replace ? [] : page.photos.filter(Boolean);
    const want = L.strip ? 1 : L.photos;
    const photos = keep.slice(0, want);
    while (photos.length < want) {
      const ref = L.strip ? nextStrip() : nextShot();
      if (!ref) break;
      photos.push(ref);
    }
    return { ...page, photos };
  });
  return { ...zine, pages };
}

/** Drop references to photos that were deleted from the project. */
export function pruneZine(zine, sessions) {
  const ok = new Map(sessions.map((s) => [s.id, s.shots.length]));
  return { ...zine, pages: zine.pages.map((p) => ({ ...p, photos: p.photos.filter((r) => r && ok.has(r.s) && (r.i === undefined || r.i < ok.get(r.s))) })) };
}

// ── Rendering ───────────────────────────────────────────────────

function wrapLines(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split(/\n/)) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        out.push(line);
        line = word;
      } else line = test;
    }
    out.push(line);
  }
  return out;
}

/** Draw wrapped text in a box, shrinking until it fits. Returns the height used. */
function textBox(ctx, text, { x, y, w, h, size, font, colour, align = 'center', valign = 'middle', lineHeight = 1.15 }) {
  const f = CAPTION_FONTS[font] || CAPTION_FONTS.serif;
  const value = f.upper ? String(text).toUpperCase() : String(text);
  let s = Math.round(size * (f.scale || 1));
  let lines;
  for (;;) {
    ctx.font = `${f.weight} ${s}px ${f.family}`;
    lines = wrapLines(ctx, value, w);
    if ((lines.length * s * lineHeight <= h && lines.every((l) => ctx.measureText(l).width <= w)) || s <= 10) break;
    s -= Math.max(1, Math.round(s * 0.06));
  }
  const total = lines.length * s * lineHeight;
  let ty = valign === 'top' ? y : valign === 'bottom' ? y + h - total : y + (h - total) / 2;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  const tx = align === 'left' ? x : align === 'right' ? x + w : x + w / 2;
  for (const l of lines) {
    ctx.fillText(l, tx, ty + s * (lineHeight - 1) * 0.5);
    ty += s * lineHeight;
  }
  return total;
}

function drawCover(ctx, img, x, y, w, h) {
  if (!img) return false;
  const iw = img.width || img.naturalWidth;
  const ih = img.height || img.naturalHeight;
  const c = coverCrop(iw, ih, w / h);
  ctx.drawImage(img, c.sx, c.sy, c.sw, c.sh, x, y, w, h);
  return true;
}

function emptySlot(ctx, x, y, w, h, bd, u) {
  ctx.save();
  ctx.fillStyle = bd.dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = bd.subInk;
  ctx.setLineDash([u * 1.4, u * 1.1]);
  ctx.lineWidth = Math.max(1, u * 0.35);
  ctx.strokeRect(x + u, y + u, w - u * 2, h - u * 2);
  ctx.fillStyle = bd.subInk;
  ctx.font = `600 ${Math.round(u * 4)}px ${FONTS.stamp}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+ photo', x + w / 2, y + h / 2);
  ctx.restore();
}

function photo(ctx, img, x, y, w, h, bd, u) {
  if (!drawCover(ctx, img, x, y, w, h)) emptySlot(ctx, x, y, w, h, bd, u);
}

function shadowed(ctx, u, fn) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = u * 2.2;
  ctx.shadowOffsetY = u * 0.7;
  fn();
  ctx.restore();
}

function stampArt(img, w, h, u, ink) {
  const c = createCanvas(Math.round(w), Math.round(h));
  const g = c.getContext('2d');
  const hole = Math.min(w, h) * 0.03;
  const pad = hole * 3;
  g.fillStyle = '#fbf6ea';
  g.fillRect(0, 0, c.width, c.height);
  const pw = c.width - pad * 2;
  const ph = c.height - pad * 2;
  if (!drawCover(g, img, pad, pad, pw, ph)) {
    g.fillStyle = '#e8dfcc';
    g.fillRect(pad, pad, pw, ph);
  }
  g.strokeStyle = ink;
  g.lineWidth = Math.max(1, u * 0.5);
  g.strokeRect(pad, pad, pw, ph);
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  for (const [hx, hy] of perforations(c.width, c.height, hole * 3.3)) {
    g.moveTo(hx + hole, hy);
    g.arc(hx, hy, hole, 0, Math.PI * 2);
  }
  g.fill();
  return c;
}

/**
 * Render one zine page.
 * page: { layout, text, photos }; ctx options:
 *   W, H        page size in pixels
 *   theme       { backdrop, font }
 *   image(ref)  → drawable for a photo reference, or null
 *   strip(ref)  → drawable for a whole strip, or null
 *   number      page number (1–8), printed small on inside pages when `numbers`
 */
export function renderZinePage(page, { W, H, theme, image = () => null, strip = () => null, number = 0, numbers = true, date = '' }) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const bd = getBackdrop(theme.backdrop);
  const font = theme.font || 'serif';
  const u = W / 100;
  ctx.fillStyle = bd.paper;
  ctx.fillRect(0, 0, W, H);
  if (bd.texture) paperTexture(ctx, W, H, 7 + number);
  ctx.imageSmoothingQuality = 'high';
  const m = u * 8;
  const text = String(page.text || '').trim();
  const imgs = (page.photos || []).map((r) => (r ? image(r) : null));
  const capH = text ? H * 0.16 : 0;
  const caption = (y, h = capH) => text && textBox(ctx, text, { x: m, y, w: W - m * 2, h, size: u * 9, font, colour: bd.ink });

  switch (page.layout) {
    case 'cover': {
      const titleH = H * 0.3;
      textBox(ctx, text || ' ', { x: m, y: m, w: W - m * 2, h: titleH - m * 0.5, size: u * 16, font, colour: bd.ink, valign: 'bottom' });
      const py = titleH + m * 0.4;
      const ph = H - py - m * 2.2;
      shadowed(ctx, u, () => photo(ctx, imgs[0], m, py, W - m * 2, ph, bd, u));
      if (date) {
        ctx.fillStyle = bd.subInk;
        fitFont(ctx, date.toUpperCase(), W - m * 2, Math.round(u * 3.6), FONTS.stamp, '500');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(date.toUpperCase(), W / 2, H - m * 1.1);
      }
      break;
    }
    case 'full': {
      photo(ctx, imgs[0], 0, 0, W, text ? H - capH - m * 0.6 : H, bd, u);
      if (text) caption(H - capH - m * 0.4, capH);
      break;
    }
    case 'snapshot': {
      const fw = W - m * 2.2;
      const ph = fw * 1.02;
      const fh = ph + fw * 0.08 + fw * 0.26;
      ctx.save();
      ctx.translate(W / 2, H * 0.46);
      ctx.rotate(((number % 2 ? -1 : 1) * 3.2 * Math.PI) / 180);
      shadowed(ctx, u, () => {
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
      });
      const inset = fw * 0.07;
      photo(ctx, imgs[0], -fw / 2 + inset, -fh / 2 + inset, fw - inset * 2, ph - inset, bd, u);
      if (text) textBox(ctx, text, { x: -fw / 2 + inset, y: -fh / 2 + ph + inset * 0.2, w: fw - inset * 2, h: fh - ph - inset * 0.8, size: u * 8, font: 'hand', colour: '#2a2630' });
      // A strip of tape across the top.
      ctx.fillStyle = 'rgba(255, 227, 110, 0.75)';
      ctx.rotate(-0.05);
      ctx.fillRect(-fw * 0.18, -fh / 2 - u * 2.5, fw * 0.36, u * 6);
      ctx.restore();
      break;
    }
    case 'duo': {
      const avail = H - m * 2 - (text ? capH : 0) - m * 0.5;
      const ph = avail / 2;
      photo(ctx, imgs[0], m, m, W - m * 2, ph, bd, u);
      photo(ctx, imgs[1], m, m + ph + m * 0.5, W - m * 2, ph, bd, u);
      if (text) caption(H - m - capH);
      break;
    }
    case 'grid': {
      const g = u * 2.5;
      const avail = H - m * 2 - (text ? capH : 0);
      const pw = (W - m * 2 - g) / 2;
      const ph = (avail - g) / 2;
      for (let k = 0; k < 4; k++) photo(ctx, imgs[k], m + (k % 2) * (pw + g), m + Math.floor(k / 2) * (ph + g), pw, ph, bd, u);
      if (text) caption(H - m - capH);
      break;
    }
    case 'strip': {
      const img = page.photos?.[0] ? strip(page.photos[0]) : null;
      const boxH = H - m * 2 - (text ? capH : 0);
      const boxW = W - m * 2;
      if (img) {
        const iw = img.width;
        const ih = img.height;
        const k = Math.min(boxW / iw, boxH / ih) * 0.94;
        ctx.save();
        ctx.translate(W / 2, m + boxH / 2);
        ctx.rotate(((number % 2 ? 2 : -2) * Math.PI) / 180);
        shadowed(ctx, u, () => ctx.drawImage(img, (-iw * k) / 2, (-ih * k) / 2, iw * k, ih * k));
        ctx.restore();
      } else emptySlot(ctx, m + boxW * 0.25, m, boxW * 0.5, boxH, bd, u);
      if (text) caption(H - m - capH);
      break;
    }
    case 'stamp': {
      const sw = W - m * 2.4;
      const sh = sw * 1.22;
      const art = stampArt(imgs[0], sw, sh, u, bd.dark ? '#2a2630' : bd.ink);
      ctx.save();
      ctx.translate(W / 2, H * 0.42);
      ctx.rotate(((number % 2 ? 2.4 : -2.4) * Math.PI) / 180);
      shadowed(ctx, u, () => ctx.drawImage(art, -sw / 2, -sh / 2, sw, sh));
      ctx.restore();
      releaseCanvas(art);
      // Postmark rings
      ctx.save();
      ctx.strokeStyle = bd.subInk;
      ctx.lineWidth = u * 0.6;
      const r = u * 11;
      ctx.beginPath();
      ctx.arc(W - m - r * 0.6, H * 0.42 + sh / 2 - r * 0.2, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (text) caption(H - m - capH);
      break;
    }
    case 'quote': {
      ctx.fillStyle = bd.subInk;
      ctx.font = `800 ${Math.round(u * 30)}px ${FONTS.caption}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('\u201c', m * 0.8, m * 0.6);
      if (text) textBox(ctx, text, { x: m, y: H * 0.2, w: W - m * 2, h: H * 0.6, size: u * 12, font, colour: bd.ink });
      else textBox(ctx, 'your words here', { x: m, y: H * 0.2, w: W - m * 2, h: H * 0.6, size: u * 9, font, colour: bd.subInk });
      break;
    }
    case 'back':
    default: {
      if (text) textBox(ctx, text, { x: m, y: H * 0.3, w: W - m * 2, h: H * 0.34, size: u * 9, font, colour: bd.ink });
      ctx.fillStyle = bd.subInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFont(ctx, 'MADE WITH SELFIE STUDIO', W - m * 2, Math.round(u * 3.4), FONTS.stamp, '500');
      ctx.fillText('MADE WITH SELFIE STUDIO', W / 2, H - m * 1.6);
      if (date) {
        fitFont(ctx, date.toUpperCase(), W - m * 2, Math.round(u * 3), FONTS.stamp, '500');
        ctx.fillText(date.toUpperCase(), W / 2, H - m * 1.0);
      }
    }
  }

  if (numbers && number > 1 && number < PAGE_COUNT) {
    ctx.fillStyle = bd.subInk;
    ctx.font = `500 ${Math.round(u * 3.4)}px ${FONTS.stamp}`;
    ctx.textAlign = number % 2 ? 'right' : 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(String(number), number % 2 ? W - u * 4 : u * 4, H - u * 3);
  }
  return canvas;
}

/** Lay eight page canvases onto the landscape sheet, with fold and cut guides. */
export function renderZineSheet(pageCanvases, { paper = 'letter', dpi = 300, guides = true, backdrop = 'white' } = {}) {
  const P = ZINE_PAPERS[paper] || ZINE_PAPERS.letter;
  const SW = Math.round(P.w * dpi);
  const SH = Math.round(P.h * dpi);
  const pw = SW / 4;
  const ph = SH / 2;
  const canvas = createCanvas(SW, SH);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = getBackdrop(backdrop).paper;
  ctx.fillRect(0, 0, SW, SH);
  ctx.imageSmoothingQuality = 'high';
  IMPOSITION.forEach((pos, i) => {
    const pc = pageCanvases[i];
    if (!pc) return;
    const x = pos.col * pw;
    const y = pos.row * ph;
    ctx.save();
    if (pos.flip) {
      ctx.translate(x + pw, y + ph);
      ctx.rotate(Math.PI);
      ctx.drawImage(pc, 0, 0, pw, ph);
    } else ctx.drawImage(pc, x, y, pw, ph);
    ctx.restore();
  });
  if (guides) {
    ctx.save();
    const lw = Math.max(1, dpi * 0.004);
    ctx.lineWidth = lw;
    ctx.strokeStyle = 'rgba(128,128,128,0.45)';
    ctx.setLineDash([dpi * 0.04, dpi * 0.06]);
    ctx.beginPath();
    for (const k of [1, 2, 3]) {
      ctx.moveTo(k * pw, 0);
      ctx.lineTo(k * pw, SH);
    }
    ctx.moveTo(0, ph);
    ctx.lineTo(pw, ph);
    ctx.moveTo(3 * pw, ph);
    ctx.lineTo(SW, ph);
    ctx.stroke();
    // The one cut: along the middle fold, between the two centre columns.
    ctx.setLineDash([]);
    ctx.lineWidth = lw * 2;
    ctx.strokeStyle = 'rgba(90,90,90,0.9)';
    ctx.beginPath();
    ctx.moveTo(pw, ph);
    ctx.lineTo(3 * pw, ph);
    ctx.stroke();
    ctx.fillStyle = 'rgba(90,90,90,0.95)';
    ctx.font = `${Math.round(dpi * 0.16)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('\u2702', pw + dpi * 0.12, ph - dpi * 0.1);
    ctx.restore();
  }
  return canvas;
}
