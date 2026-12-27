// Concept B: "The booth in the room" — builds the five static screens.
// Run: node build.mjs   (writes 1-idle.html … 5-phone.html next to this file)
// Everything is static HTML + inline SVG. No dependencies.

import { writeFileSync } from 'node:fs';
const OUT = new URL('.', import.meta.url).pathname;

/* ── seeded wobble, after public/js/sketch.js ─────────────────────── */
function rng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
let R = rng(7);
const f = (n) => (+n).toFixed(1);
function wob(x1, y1, x2, y2, rough = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const off = Math.min(len * 0.012, 2.4) * rough;
  const j = () => (R() - 0.5) * 2 * off;
  const t = 0.35 + R() * 0.3;
  const mx = x1 + (x2 - x1) * t + j();
  const my = y1 + (y2 - y1) * t + j();
  return `M${f(x1 + j() * 0.6)} ${f(y1 + j() * 0.6)}Q${f(mx)} ${f(my)} ${f(x2 + j() * 0.6)} ${f(y2 + j() * 0.6)}`;
}
const line2 = (x1, y1, x2, y2, r) => wob(x1, y1, x2, y2, r) + wob(x1, y1, x2, y2, r);
const rect2 = (x, y, w, h, r) => line2(x, y, x + w, y, r) + line2(x + w, y, x + w, y + h, r) + line2(x + w, y + h, x, y + h, r) + line2(x, y + h, x, y, r);
const poly2 = (pts, r) => pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return line2(p[0], p[1], q[0], q[1], r); }).join('');
const polyD = (pts) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
let idn = 0;
const uid = (p) => p + ++idn;

/* ── palette ───────────────────────────────────────────────────────── */
const C = {
  paper: '#f3ecdf', mat: '#f8f2e6', ink: '#221c18', ink2: '#5b5048', ink3: '#8a7e72',
  verm: '#c65a3a', vermDeep: '#9c4128', indigo: '#46607a', ochre: '#d7a24a', sage: '#7f8c6a', shadow: '#6d5f52',
};

/* ── icons (lucide geometry, 24 grid) ──────────────────────────────── */
const ICON = {
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  retake: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  insta: '<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><path d="M17.5 6.5h.01"/>',
  printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M3 7.5h4M3 12h18M3 16.5h4M17 3v18M17 7.5h4M17 16.5h4"/>',
  type: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
};
const icon = (n, s = 18, cls = '') => `<svg class="ic ${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const iconAt = (n, x, y, s, color = C.ink, sw = 1.75) => `<g transform="translate(${f(x - s / 2)} ${f(y - s / 2)}) scale(${s / 24})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</g>`;

/* ── card renderer: the printed strips and cards ───────────────────── */
const PAPER = {
  black: ['#0b0b0c', '#f3ead7'], white: ['#ffffff', '#141414'], vintage: ['#ecdfc3', '#3b2a1c'], blush: ['#f7d9dc', '#5a2632'],
  butter: ['#fbe9a6', '#4a3a10'], mint: ['#cfeadb', '#1f4a37'], sky: ['#cfe6f5', '#1d3a57'], kraft: ['#c9a273', '#2e1f10'],
  cherry: ['#b3262d', '#fff1e2'], navy: ['#1c2a44', '#f2e6c9'], forest: ['#23412f', '#efe6cc'], lilac: ['#ddd2f0', '#3b2a5c'],
};
const SCENES = [
  { bg: ['#d9cfc4', '#8c7f73'], people: [{ skin: '#8a5a3c', hair: '#1b1411', top: '#2f3b4c', x: 0.5, s: 1, h: 'curl' }] },
  { bg: ['#c9d3d8', '#6d7d87'], people: [{ skin: '#e2b896', hair: '#5a3a22', top: '#b9a48a', x: 0.36, s: 0.92, h: 'long' }, { skin: '#5e3c26', hair: '#141010', top: '#1f2124', x: 0.66, s: 0.98, h: 'short' }] },
  { bg: ['#e4d6c2', '#a48d71'], people: [{ skin: '#c58c62', hair: '#2a1c14', top: '#f1ece4', x: 0.5, s: 1.04, h: 'bun' }] },
  { bg: ['#cfc8d6', '#77708a'], people: [{ skin: '#6b4329', hair: '#120d0a', top: '#7d2f36', x: 0.3, s: 0.86, h: 'curl' }, { skin: '#e9c3a0', hair: '#a8743a', top: '#e6dfd4', x: 0.52, s: 0.82, h: 'long' }, { skin: '#a46d48', hair: '#24170f', top: '#2b3a2f', x: 0.74, s: 0.88, h: 'short' }] },
  { bg: ['#dcd9d2', '#8f8b83'], people: [{ skin: '#f0d0b4', hair: '#3a2618', top: '#151617', x: 0.5, s: 1, h: 'short' }] },
  { bg: ['#d1d9cf', '#73806f'], people: [{ skin: '#7b4b2d', hair: '#120d09', top: '#d8cdbd', x: 0.4, s: 0.96, h: 'bun' }, { skin: '#d8a274', hair: '#4b2d18', top: '#26324a', x: 0.64, s: 1, h: 'short' }] },
];

function personSVG(c, p, pose = 0) {
  const s = (c.h / 100) * p.s * 1.05;
  const cx = c.x + c.w * p.x + Math.sin(pose * 1.7 + p.x * 9) * s * 3;
  const hy = c.y + c.h * 0.47 + Math.cos(pose * 2.3) * s * 2;
  const bot = c.y + c.h + 2;
  let o = `<path d="M${f(cx - 38 * s)} ${f(bot)}C${f(cx - 36 * s)} ${f(hy + 34 * s)} ${f(cx - 17 * s)} ${f(hy + 25 * s)} ${f(cx)} ${f(hy + 25 * s)}C${f(cx + 17 * s)} ${f(hy + 25 * s)} ${f(cx + 36 * s)} ${f(hy + 34 * s)} ${f(cx + 38 * s)} ${f(bot)}Z" fill="${p.top}"/>`;
  o += `<rect x="${f(cx - 6 * s)}" y="${f(hy + 11 * s)}" width="${f(12 * s)}" height="${f(16 * s)}" fill="${p.skin}"/><rect x="${f(cx - 6 * s)}" y="${f(hy + 11 * s)}" width="${f(12 * s)}" height="${f(5 * s)}" fill="#000" opacity=".22"/>`;
  if (p.h === 'long') o += `<ellipse cx="${f(cx)}" cy="${f(hy + 7 * s)}" rx="${f(20 * s)}" ry="${f(29 * s)}" fill="${p.hair}"/>`;
  if (p.h === 'curl') o += `<circle cx="${f(cx)}" cy="${f(hy - 4 * s)}" r="${f(24 * s)}" fill="${p.hair}"/>`;
  if (p.h === 'bun') o += `<circle cx="${f(cx)}" cy="${f(hy - 24 * s)}" r="${f(8.5 * s)}" fill="${p.hair}"/>`;
  o += `<ellipse cx="${f(cx)}" cy="${f(hy)}" rx="${f(15 * s)}" ry="${f(19 * s)}" fill="${p.skin}"/>`;
  o += `<ellipse cx="${f(cx + 4 * s)}" cy="${f(hy + 4 * s)}" rx="${f(13 * s)}" ry="${f(16 * s)}" fill="#000" opacity=".12"/>`;
  o += `<path d="M${f(cx - 16 * s)} ${f(hy - 9 * s)}A${f(16 * s)} ${f(11 * s)} 0 0 1 ${f(cx + 16 * s)} ${f(hy - 9 * s)}Z" fill="${p.hair}"/>`;
  return o;
}

const LOOKS = {
  natural: '', warm: 'lk-warm', mono: 'lk-mono', monoHi: 'lk-monohi', sepia: 'lk-sepia', faded: 'lk-faded', rose: 'lk-rose', pop: 'lk-pop', neon: 'lk-neon', bright: 'lk-bright', cool: 'lk-cool',
};

function gridCells(W, H, cols, rows, m, capH, gap) {
  const cw = (W - 2 * m - gap * (cols - 1)) / cols;
  const ch = (H - m - capH - gap * (rows - 1)) / rows;
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({ x: m + c * (cw + gap), y: m + r * (ch + gap), w: cw, h: ch });
  return { cells, cap: { x: m, y: H - capH, w: W - 2 * m, h: capH } };
}

/**
 * One printed card as an <svg>. t = template, W×H = drawn size.
 * opts: { x, y, caption, scene, outline }
 */
function card(t, W, H, opts = {}) {
  const [paper, pInk] = PAPER[t.paper] || PAPER.white;
  const m = Math.max(2, Math.min(W, H) * 0.075);
  let L;
  switch (t.layout) {
    case 'classic': L = gridCells(W, H, 1, 4, m, H * 0.13, m * 0.55); break;
    case 'trio': L = gridCells(W, H, 1, 3, m, H * 0.14, m * 0.6); break;
    case 'duo': L = gridCells(W, H, 1, 2, m, H * 0.16, m * 0.6); break;
    case 'grid': L = gridCells(W, H, 2, 2, m, H * 0.14, m * 0.55); break;
    case 'six': L = gridCells(W, H, 2, 3, m, H * 0.12, m * 0.5); break;
    case 'wide': L = gridCells(W, H, 3, 2, m, H * 0.16, m * 0.5); break;
    case 'portrait': L = gridCells(W, H, 1, 1, m * 1.3, H * 0.17, 0); break;
    case 'square': { const s = W - 2 * m * 1.2; L = { cells: [{ x: m * 1.2, y: m * 1.2, w: s, h: s }], cap: { x: m, y: s + m * 1.2, w: W - 2 * m, h: H - s - m * 1.2 } }; break; }
    case 'film': {
      const band = H * 0.16, cw = (W - m * 2 - m * 0.8) / 3;
      L = { cells: [0, 1, 2].map((i) => ({ x: m + i * (cw + m * 0.4), y: band, w: cw, h: H - band * 2 })), cap: null };
      break;
    }
  }
  const lk = LOOKS[t.look] || '';
  let o = `<rect width="${W}" height="${H}" fill="${t.layout === 'film' ? '#0b0b0c' : paper}"/>`;
  if (t.frame === 'confetti') for (let i = 0; i < 16; i++) o += `<circle cx="${f(R() * W)}" cy="${f(R() * H)}" r="${f(Math.max(0.8, W * 0.012))}" fill="${['#e0533d', '#f2b632', '#4f8fd6', '#5fb37a'][i % 4]}"/>`;
  if (t.layout === 'film') {
    const band = H * 0.16, hw = Math.max(2, W * 0.022), hh = band * 0.42;
    for (let x = m * 0.6; x < W - hw; x += hw * 2.1) {
      o += `<rect x="${f(x)}" y="${f(band * 0.3)}" width="${f(hw)}" height="${f(hh)}" rx="${f(hw * 0.25)}" fill="#e9e2d4"/>`;
      o += `<rect x="${f(x)}" y="${f(H - band * 0.3 - hh)}" width="${f(hw)}" height="${f(hh)}" rx="${f(hw * 0.25)}" fill="#e9e2d4"/>`;
    }
  }
  L.cells.forEach((c, i) => {
    const id = uid('k');
    const sc = SCENES[((opts.scene ?? t.scene ?? 0) + (t.layout === 'portrait' || t.layout === 'square' ? 0 : 0)) % 6];
    let clip;
    if (t.frame === 'arch') clip = `<path d="M${f(c.x)} ${f(c.y + c.w / 2)}A${f(c.w / 2)} ${f(c.w / 2)} 0 0 1 ${f(c.x + c.w)} ${f(c.y + c.w / 2)}V${f(c.y + c.h)}H${f(c.x)}Z"/>`;
    else if (t.frame === 'cameo') clip = `<ellipse cx="${f(c.x + c.w / 2)}" cy="${f(c.y + c.h / 2)}" rx="${f(c.w / 2.15)}" ry="${f(c.h / 2.1)}"/>`;
    else clip = `<rect x="${f(c.x)}" y="${f(c.y)}" width="${f(c.w)}" height="${f(c.h)}" rx="${t.frame === 'rounded' ? f(Math.min(c.w, c.h) * 0.14) : 0}"/>`;
    const gid = uid('g');
    o += `<defs><clipPath id="${id}">${clip}</clipPath><linearGradient id="${gid}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${sc.bg[0]}"/><stop offset="1" stop-color="${sc.bg[1]}"/></linearGradient></defs>`;
    const tilt = t.tilt ? ` transform="rotate(${i % 2 ? 2.5 : -2.5} ${f(c.x + c.w / 2)} ${f(c.y + c.h / 2)})"` : '';
    o += `<g${tilt}><g clip-path="url(#${id})"${lk ? ` filter="url(#${lk})"` : ''}><rect x="${f(c.x)}" y="${f(c.y)}" width="${f(c.w)}" height="${f(c.h)}" fill="url(#${gid})"/>`;
    sc.people.forEach((p) => (o += personSVG(c, p, i)));
    o += `</g>`;
    const sw = Math.max(0.6, W * 0.008);
    if (t.frame === 'hairline') o += `<rect x="${f(c.x - sw * 1.6)}" y="${f(c.y - sw * 1.6)}" width="${f(c.w + sw * 3.2)}" height="${f(c.h + sw * 3.2)}" fill="none" stroke="${pInk}" stroke-opacity=".45" stroke-width="${f(sw * 0.7)}"/>`;
    if (t.frame === 'double') { o += `<rect x="${f(c.x - sw * 1.5)}" y="${f(c.y - sw * 1.5)}" width="${f(c.w + sw * 3)}" height="${f(c.h + sw * 3)}" fill="none" stroke="${pInk}" stroke-width="${f(sw)}"/><rect x="${f(c.x + sw * 1.4)}" y="${f(c.y + sw * 1.4)}" width="${f(c.w - sw * 2.8)}" height="${f(c.h - sw * 2.8)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${f(sw * 0.6)}"/>`; }
    if (t.frame === 'gold' || t.frame === 'deco') o += `<rect x="${f(c.x)}" y="${f(c.y)}" width="${f(c.w)}" height="${f(c.h)}" fill="none" stroke="#c9a24a" stroke-width="${f(sw * 2)}"/>`;
    if (t.frame === 'deco') o += `<rect x="${f(c.x + sw * 3)}" y="${f(c.y + sw * 3)}" width="${f(c.w - sw * 6)}" height="${f(c.h - sw * 6)}" fill="none" stroke="#c9a24a" stroke-width="${f(sw * 0.6)}"/>`;
    if (t.frame === 'cameo') o += `<ellipse cx="${f(c.x + c.w / 2)}" cy="${f(c.y + c.h / 2)}" rx="${f(c.w / 2.15)}" ry="${f(c.h / 2.1)}" fill="none" stroke="#c9a24a" stroke-width="${f(sw * 1.6)}"/>`;
    if (t.frame === 'neon') o += `<rect x="${f(c.x)}" y="${f(c.y)}" width="${f(c.w)}" height="${f(c.h)}" fill="none" stroke="#ff5aa0" stroke-width="${f(sw * 1.8)}"/>`;
    o += `</g>`;
  });
  if (t.stickers && W > 30) {
    const c0 = L.cells[0], cl = L.cells[L.cells.length - 1], u = Math.min(W, H) * 0.09;
    o += heart(c0.x + c0.w - u * 0.6, c0.y + u * 0.9, u, '#e0533d') + sparkle(cl.x + u, cl.y + cl.h - u, u * 0.9, '#f2b632');
  }
  if (L.cap) {
    const cap = opts.caption ?? t.cap;
    const fs = Math.min(L.cap.h * 0.42, (L.cap.w / Math.max(6, cap.length)) * 1.9);
    const cx = W / 2, cy = L.cap.y + L.cap.h * 0.5;
    if (fs >= 5) {
      const fam = { script: 'cap-script', display: 'cap-display', mono: 'cap-mono', serif: 'cap-serif', sans: 'cap-sans' }[t.font] || 'cap-serif';
      o += `<text x="${f(cx)}" y="${f(cy + fs * 0.34)}" text-anchor="middle" class="${fam}" font-size="${f(fs)}" fill="${pInk}">${esc(cap)}</text>`;
    } else {
      o += `<rect x="${f(cx - L.cap.w * 0.28)}" y="${f(cy - 0.6)}" width="${f(L.cap.w * 0.56)}" height="1.2" fill="${pInk}" opacity=".55"/>`;
    }
  }
  const pos = opts.x != null ? ` x="${f(opts.x)}" y="${f(opts.y)}"` : '';
  const ol = opts.outline === false ? '' : `<rect x=".35" y=".35" width="${W - 0.7}" height="${H - 0.7}" fill="none" stroke="#221c18" stroke-opacity=".28" stroke-width=".7"/>`;
  return `<svg class="card"${pos} width="${f(W)}" height="${f(H)}" viewBox="0 0 ${f(W)} ${f(H)}" overflow="hidden">${o}${ol}</svg>`;
}
const heart = (x, y, s, c) => `<path transform="translate(${f(x)} ${f(y)}) scale(${f(s / 24)})" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.2 1.8-2 3.3-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" fill="${c}" stroke="#fff" stroke-width="2"/>`;
const sparkle = (x, y, s, c) => `<path transform="translate(${f(x)} ${f(y)}) scale(${f(s / 24)})" d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="${c}" stroke="#fff" stroke-width="1.5"/>`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* ── real templates (public/js/templates.js, Weddings group) ───────── */
const T = {
  classicWedding: { name: 'Classic Wedding', layout: 'classic', look: 'warm', paper: 'white', frame: 'hairline', cap: 'Just married', font: 'script', scene: 2, meta: 'Classic strip · Portrait' },
  gold: { name: 'Gold Reception', layout: 'grid', look: 'warm', paper: 'black', frame: 'gold', cap: 'FOREVER STARTS TODAY', font: 'display', scene: 1, meta: 'Grid card · Golden Hour' },
  garden: { name: 'Garden Wedding', layout: 'trio', look: 'bright', paper: 'mint', frame: 'arch', cap: 'In bloom', font: 'script', scene: 5, meta: 'Trio strip · Morning' },
  film: { name: 'Wedding on Film', layout: 'film', look: 'faded', paper: 'black', frame: null, cap: '', font: 'mono', scene: 3, meta: 'Film strip · Faded Glow' },
  gatsby: { name: 'Gatsby Wedding', layout: 'portrait', look: 'mono', paper: 'black', frame: 'deco', cap: 'A NIGHT TO REMEMBER', font: 'display', scene: 4, meta: 'Portrait card · Silver Screen' },
  cameo: { name: 'Cameo Portrait', layout: 'portrait', look: 'warm', paper: 'vintage', frame: 'cameo', cap: 'With love', font: 'script', scene: 1, meta: 'Portrait card · Glamour Glow' },
  ink: { name: 'Ink & Ivory', layout: 'classic', look: 'monoHi', paper: 'white', frame: 'double', cap: 'Ama & Kofi', font: 'serif', scene: 2, meta: 'Classic strip · B&W Contrast' },
  blush: { name: 'Blush Vows', layout: 'six', look: 'rose', paper: 'blush', frame: 'rounded', cap: 'I do', font: 'script', scene: 5, meta: 'Six-pack · Rose Light' },
  yes: { name: 'She Said Yes', layout: 'grid', look: 'pop', paper: 'blush', frame: null, cap: 'She said yes!', font: 'display', scene: 1, stickers: true, meta: 'Grid card · Pop' },
  anniv: { name: 'Anniversary', layout: 'square', look: 'warm', paper: 'cherry', frame: null, cap: 'Ten years of us', font: 'script', scene: 2, meta: 'Square print · Golden Hour' },
  rehearsal: { name: 'Rehearsal Dinner', layout: 'duo', look: 'natural', paper: 'navy', frame: 'hairline', cap: 'The night before', font: 'serif', scene: 5, meta: 'Duo strip · Window Light' },
  bach: { name: 'Bachelorette', layout: 'classic', look: 'neon', paper: 'cherry', frame: 'neon', cap: 'Bride squad', font: 'display', scene: 3, tilt: true, stickers: true, meta: 'Classic strip · Neon Night' },
};
// Six styles the host pinned for guests at tonight's wedding
const GUEST = [T.ink, T.gold, T.garden, T.film, T.blush, T.gatsby];

/** Fit a card for template t into a box bw×bh, centred. Returns svg string sized to the card. */
function fitCard(t, bw, bh, opts = {}) {
  const ar = { classic: 1 / 3, trio: 1 / 3, duo: 1 / 3, grid: 2 / 3, six: 2 / 3, portrait: 2 / 3, square: 0.84, film: 3, wide: 1.5 }[t.layout];
  let w = bh * ar, h = bh;
  if (w > bw) { w = bw; h = bw / ar; }
  return card(t, w, h, opts);
}

/* ── shared SVG defs: ink, wash, looks, grain ─────────────────────── */
function defs() {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <filter id="rough" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="wash" x="-8%" y="-8%" width="116%" height="116%">
    <feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="3" seed="7" result="t"/>
    <feDisplacementMap in="SourceGraphic" in2="t" scale="10" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation=".7" result="b"/>
    <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="11" result="bloom"/>
    <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="2" result="g"/>
    <feComposite in="g" in2="bloom" operator="arithmetic" k1="0" k2=".45" k3=".9" k4="0" result="mix"/>
    <feColorMatrix in="mix" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.55" result="ga"/>
    <feComposite in="b" in2="ga" operator="in"/>
  </filter>
  <filter id="lk-mono"><feColorMatrix type="saturate" values="0"/></filter>
  <filter id="lk-monohi"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.18" intercept="-.07"/><feFuncG type="linear" slope="1.18" intercept="-.07"/><feFuncB type="linear" slope="1.18" intercept="-.07"/></feComponentTransfer></filter>
  <filter id="lk-sepia"><feColorMatrix type="matrix" values=".39 .77 .19 0 0  .35 .69 .17 0 0  .27 .53 .13 0 0  0 0 0 1 0"/></filter>
  <filter id="lk-warm"><feColorMatrix type="matrix" values="1.1 0 0 0 .02  0 1.02 0 0 .01  0 0 .82 0 0  0 0 0 1 0"/></filter>
  <filter id="lk-faded"><feComponentTransfer><feFuncR type="linear" slope=".78" intercept=".16"/><feFuncG type="linear" slope=".76" intercept=".14"/><feFuncB type="linear" slope=".7" intercept=".14"/></feComponentTransfer></filter>
  <filter id="lk-rose"><feColorMatrix type="matrix" values="1.08 0 0 0 .05  0 .95 0 0 .02  0 0 .98 0 .04  0 0 0 1 0"/></filter>
  <filter id="lk-pop"><feColorMatrix type="saturate" values="1.5"/></filter>
  <filter id="lk-bright"><feComponentTransfer><feFuncR type="linear" slope="1.06" intercept=".08"/><feFuncG type="linear" slope="1.06" intercept=".08"/><feFuncB type="linear" slope="1.04" intercept=".06"/></feComponentTransfer></filter>
  <filter id="lk-neon"><feColorMatrix type="matrix" values="1.1 0 .2 0 .05  0 .8 0 0 0  .2 0 1.2 0 .08  0 0 0 1 0"/></filter>
  <filter id="lk-cool"><feColorMatrix type="matrix" values=".9 0 0 0 0  0 1 0 0 .01  0 0 1.12 0 .03  0 0 0 1 0"/></filter>
  <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><line x1="0" y1="0" x2="0" y2="5" stroke="${C.ink}" stroke-width=".8" opacity=".6"/></pattern>
  <pattern id="hatchX" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="0" y1="0" x2="0" y2="6" stroke="${C.ink}" stroke-width=".6" opacity=".45"/></pattern>
  <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${C.ochre}" stop-opacity=".5"/><stop offset=".6" stop-color="${C.ochre}" stop-opacity=".16"/><stop offset="1" stop-color="${C.ochre}" stop-opacity="0"/></radialGradient>
  <radialGradient id="backdrop" cx=".46" cy=".36" r=".78"><stop offset="0" stop-color="#efe6d6"/><stop offset=".55" stop-color="#cdbda4"/><stop offset="1" stop-color="#94826b"/></radialGradient>
  <radialGradient id="skin" cx=".36" cy=".32" r=".8"><stop offset="0" stop-color="#e2ad84"/><stop offset=".6" stop-color="#c58c62"/><stop offset="1" stop-color="#9a6644"/></radialGradient>
  <linearGradient id="jumper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a5b76"/><stop offset=".55" stop-color="#33415a"/><stop offset="1" stop-color="#232d40"/></linearGradient>
  <radialGradient id="vignette" cx=".5" cy=".45" r=".72"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient>
  </defs></svg>`;
}

const washed = (d, fill, op = 0.85, extra = '') => `<g filter="url(#wash)"><path d="${d}" fill="${fill}" opacity="${op}" ${extra}/></g>`;

/* ── the live camera stand-in: a painted portrait ──────────────────── */
function portrait(w) {
  const id = uid('win');
  const cx = w.x + w.w / 2, s = w.h / 100, hy = w.y + w.h * 0.45;
  const bot = w.y + w.h + 2;
  let o = `<defs><clipPath id="${id}"><rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}"/></clipPath></defs><g clip-path="url(#${id})">`;
  o += `<rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" fill="url(#backdrop)"/>`;
  o += `<ellipse cx="${f(cx + 34 * s)}" cy="${f(w.y + w.h * 0.86)}" rx="${f(60 * s)}" ry="${f(34 * s)}" fill="#3a2f26" opacity=".22" filter="url(#wash)"/>`;
  o += `<path d="M${f(cx - 40 * s)} ${f(bot)}C${f(cx - 38 * s)} ${f(hy + 33 * s)} ${f(cx - 18 * s)} ${f(hy + 24 * s)} ${f(cx)} ${f(hy + 24 * s)}C${f(cx + 18 * s)} ${f(hy + 24 * s)} ${f(cx + 38 * s)} ${f(hy + 33 * s)} ${f(cx + 40 * s)} ${f(bot)}Z" fill="url(#jumper)"/>`;
  o += `<path d="M${f(cx - 9 * s)} ${f(hy + 24.5 * s)}Q${f(cx)} ${f(hy + 31 * s)} ${f(cx + 9 * s)} ${f(hy + 24.5 * s)}" fill="none" stroke="#1b2333" stroke-width="${f(1.4 * s)}" opacity=".7"/>`;
  o += `<path d="M${f(cx - 6.5 * s)} ${f(hy + 10 * s)}h${f(13 * s)}v${f(15 * s)}q${f(-6.5 * s)} ${f(4 * s)} ${f(-13 * s)} 0z" fill="#b57d56"/>`;
  o += `<path d="M${f(cx - 6.5 * s)} ${f(hy + 10 * s)}h${f(13 * s)}v${f(5 * s)}h${f(-13 * s)}z" fill="#000" opacity=".2"/>`;
  o += `<circle cx="${f(cx + 1 * s)}" cy="${f(hy - 25 * s)}" r="${f(8.5 * s)}" fill="#2a1c14"/>`;
  o += `<ellipse cx="${f(cx)}" cy="${f(hy)}" rx="${f(14.5 * s)}" ry="${f(18.5 * s)}" fill="url(#skin)"/>`;
  o += `<path d="M${f(cx - 15.5 * s)} ${f(hy - 6 * s)}C${f(cx - 16 * s)} ${f(hy - 22 * s)} ${f(cx + 16 * s)} ${f(hy - 22 * s)} ${f(cx + 15.5 * s)} ${f(hy - 6 * s)}C${f(cx + 9 * s)} ${f(hy - 13 * s)} ${f(cx - 6 * s)} ${f(hy - 14 * s)} ${f(cx - 15.5 * s)} ${f(hy - 6 * s)}Z" fill="#2a1c14"/>`;
  o += `<rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" fill="url(#vignette)"/>`;
  o += `</g>`;
  return o;
}

/* ── the booth, standing in the room ───────────────────────────────── */
function booth(o) {
  R = rng(o.seed || 7);
  const { X, W, T, B, win, shY, slotY, side, sw = 108, state = 'idle', lamp, plant, floor, kickH = 34 } = o;
  const faceT = T + 16, kick = B - kickH, cx = X + W / 2;
  const matPad = o.matPad ?? 24;
  let s = '';
  // lamp glow behind everything
  if (lamp) s += `<circle cx="${lamp}" cy="${T + 230}" r="230" fill="url(#glow)"/>`;
  // floor wash + cast shadow
  if (floor) {
    s += washed(`M${floor[0]} ${B - 1}L${floor[1]} ${B - 1}L${floor[1] - 30} ${B + 28}L${floor[0] + 20} ${B + 30}Z`, '#bfb19b', 0.32);
    s += washed(`M${X - 6} ${B}L${X + W + (side ? sw : 0) + 10} ${B - (side ? 14 : 0)}L${X + W + (side ? sw : 0) + 150} ${B + 10}L${X + 70} ${B + 22}Z`, C.shadow, 0.42);
  }
  // ── side face (we stand a little to the left of the booth)
  if (side) {
    const A = [X + W, T + 8], Bp = [X + W + sw, T + 28], Cp = [X + W + sw, B - 14], D = [X + W, B];
    s += washed(polyD([A, Bp, Cp, D]), C.vermDeep, 0.9, `stroke="${C.vermDeep}" stroke-width="3"`);
    // doorway with curtain
    const yAt = (x, base) => base + ((x - (X + W)) / sw) * 20;
    const dx1 = X + W + 14, dx2 = X + W + sw - 12;
    const top1 = yAt(dx1, T + 58), top2 = yAt(dx2, T + 58), b1 = yAt(dx1, kick - 30), b2 = yAt(dx2, kick - 30);
    s += `<path d="${polyD([[dx1, top1], [dx2, top2], [dx2, b2], [dx1, b1]])}" fill="#2a221d" opacity=".88"/>`;
    // curtain: indigo wash, drawn to the front, hem lifted at the back
    const cx2 = X + W + sw * 0.68;
    const curt = `M${dx1} ${f(top1)}L${f(cx2)} ${f(yAt(cx2, T + 58))}C${f(cx2 + 6)} ${f(yAt(cx2, T + 200))} ${f(cx2 - 8)} ${f(yAt(cx2, kick - 150))} ${f(cx2 + 4)} ${f(yAt(cx2, kick - 26))}Q${f((dx1 + cx2) / 2)} ${f(b1 + 10)} ${dx1} ${f(b1 + 4)}Z`;
    s += washed(curt, C.indigo, 0.92, `stroke="#33485e" stroke-width="2.5"`);
    let folds = '';
    for (const t of [0.22, 0.45, 0.68, 0.86]) {
      const fx = dx1 + (cx2 - dx1) * t;
      folds += `M${f(fx)} ${f(yAt(fx, T + 62))}C${f(fx + 4)} ${f(yAt(fx, T + 220))} ${f(fx - 5)} ${f(yAt(fx, kick - 160))} ${f(fx + 2)} ${f(yAt(fx, kick - 30))}`;
    }
    let lights = '';
    for (const t of [0.12, 0.34, 0.57, 0.78]) {
      const fx = dx1 + (cx2 - dx1) * t;
      lights += `M${f(fx)} ${f(yAt(fx, T + 70))}C${f(fx + 4)} ${f(yAt(fx, T + 230))} ${f(fx - 5)} ${f(yAt(fx, kick - 170))} ${f(fx + 2)} ${f(yAt(fx, kick - 40))}`;
    }
    s += `<path d="${lights}" stroke="#9fb3c6" stroke-width="5" fill="none" opacity=".35" stroke-linecap="round" filter="url(#wash)"/>`;
    s += `<path d="${folds}" class="ink hair" stroke="#1e2a38" opacity=".75" filter="url(#rough)"/>`;
    // curtain rail
    s += `<path d="${line2(dx1 - 4, yAt(dx1, T + 54), dx2 + 2, yAt(dx2, T + 54), 0.3)}" class="ink thin"/>`;
    // hatching in the shadow at the foot of the side
    s += `<path d="${polyD([[X + W, kick - 4], [X + W + sw, kick + 6], Cp, D])}" fill="url(#hatch)" filter="url(#rough)"/>`;
    s += `<path d="${poly2([A, Bp, Cp, D], 0.7)}${line2(dx1, top1, dx2, top2, 0.5)}${line2(dx2, top2, dx2, b2, 0.5)}${line2(dx1, top1, dx1, b1, 0.5)}" class="ink" filter="url(#rough)"/>`;
    // cornice on the side
    s += `<path d="${polyD([[X + W + 8, T], [X + W + sw + 6, T + 20], [X + W + sw + 6, T + 34], [X + W + 8, T + 16]])}" fill="${C.ink}" filter="url(#rough)"/>`;
  }
  // ── front face
  s += washed(`M${X + 3} ${faceT + 2}H${X + W + 3}V${B + 1}H${X + 3}Z`, C.verm, 0.86, `stroke="${C.vermDeep}" stroke-opacity=".5" stroke-width="3"`);
  s += washed(`M${X} ${kick}H${X + W}V${B}H${X}Z`, '#7d321f', 0.38);
  s += `<path d="M${X} ${kick + 4}H${X + W}V${B}H${X}Z" fill="url(#hatchX)" opacity=".55" filter="url(#rough)"/>`;
  // a few dry-brush highlights on the panel
  s += `<path d="M${X + 14} ${faceT + 30}Q${X + 18} ${(faceT + kick) / 2} ${X + 13} ${kick - 20}" stroke="#f4d9c6" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round" filter="url(#rough)"/>`;
  // cornice
  s += `<path d="M${X - 8} ${T}H${X + W + 8}V${T + 16}H${X - 8}Z" fill="${C.ink}" filter="url(#rough)"/>`;
  s += `<path d="${line2(X - 8, T + 19, X + W + 8, T + 19, 0.5)}" class="ink hair"/>`;
  // sign on posts
  const sgW = Math.min(230, W * 0.56), sgx = cx - sgW / 2, sgy = T - 46, sgh = 36;
  s += `<path d="${line2(sgx + 26, sgy + sgh, sgx + 26, T, 0.4)}${line2(sgx + sgW - 26, sgy + sgh, sgx + sgW - 26, T, 0.4)}" class="ink thin"/>`;
  s += `<rect x="${sgx}" y="${sgy}" width="${sgW}" height="${sgh}" fill="${C.mat}"/>`;
  s += `<path d="${rect2(sgx, sgy, sgW, sgh, 0.6)}${rect2(sgx + 4, sgy + 4, sgW - 8, sgh - 8, 0.3)}" class="ink thin" filter="url(#rough)"/>`;
  s += `<text x="${cx}" y="${sgy + sgh / 2 + 7.5}" text-anchor="middle" class="sign">PHOTOS</text>`;
  // mat around the window
  const mx1 = win.x - matPad, my1 = win.y - 22, mx2 = win.x + win.w + matPad, my2 = shY + (o.matBelow ?? 42);
  s += `<rect x="${mx1}" y="${my1}" width="${mx2 - mx1}" height="${my2 - my1}" fill="${C.mat}"/>`;
  s += `<path d="${rect2(mx1, my1, mx2 - mx1, my2 - my1, 0.6)}" class="ink" filter="url(#rough)"/>`;
  // window frame and live view
  s += `<rect x="${win.x - 7}" y="${win.y - 7}" width="${win.w + 14}" height="${win.h + 14}" fill="${C.ink}" filter="url(#rough)"/>`;
  s += portrait(win);
  s += windowOverlay(win, state, o);
  // shutter and side buttons
  s += `<circle cx="${cx}" cy="${shY}" r="33" fill="${C.mat}"/>`;
  s += `<path d="M${cx - 33} ${shY}a33 33 0 1 0 66 0a33 33 0 1 0 -66 0" class="ink" filter="url(#rough)"/>`;
  if (state === 'count') {
    s += `<circle cx="${cx}" cy="${shY}" r="25" fill="${C.verm}"/><rect x="${cx - 7}" y="${shY - 7}" width="14" height="14" rx="1.5" fill="${C.mat}"/>`;
  } else {
    s += `<circle cx="${cx}" cy="${shY}" r="25" fill="${state === 'drop' ? '#4a403a' : C.ink}"/><text x="${cx}" y="${shY + 5.5}" text-anchor="middle" class="shutter-label">${state === 'drop' ? 'Wait' : 'Start'}</text>`;
  }
  const bx = o.btnDx ?? 108;
  for (const [x, ic, label] of [[cx - bx, 'image', 'Import'], [cx + bx, 'retake', 'Retake']]) {
    s += `<circle cx="${x}" cy="${shY - 4}" r="18" fill="${C.mat}"/><path d="M${x - 18} ${shY - 4}a18 18 0 1 0 36 0a18 18 0 1 0 -36 0" class="ink thin" filter="url(#rough)"/>`;
    s += iconAt(ic, x, shY - 4, 17, C.ink, 1.7);
    s += `<text x="${x}" y="${shY + 30}" text-anchor="middle" class="btn-label">${label}</text>`;
  }
  // print slot plate
  const pw = 176, px = cx - pw / 2;
  s += washed(`M${px} ${slotY - 24}H${px + pw}V${slotY + 12}H${px}Z`, C.ochre, 0.9);
  s += `<path d="${rect2(px, slotY - 24, pw, 36, 0.5)}" class="ink thin" filter="url(#rough)"/>`;
  s += `<text x="${cx}" y="${slotY - 9}" text-anchor="middle" class="plate">YOUR STRIP COMES OUT HERE</text>`;
  s += `<rect x="${px + 18}" y="${slotY - 1}" width="${pw - 36}" height="6" rx="2" fill="${C.ink}"/>`;
  // front outline
  s += `<path d="${rect2(X, faceT, W, B - faceT, 0.8)}${line2(X, kick, X + W, kick, 0.6)}" class="ink" filter="url(#rough)"/>`;
  // floor line
  if (floor) s += `<path d="${line2(floor[0], B, floor[1], B, 0.8)}${wob(floor[0] + 40, B + 4, floor[1] - 80, B + 3, 0.5)}" class="ink thin" opacity=".8" filter="url(#rough)"/>`;
  // lamp
  if (lamp) {
    const lx = lamp;
    s += `<path d="${line2(lx, B, lx, T + 196, 0.3)}" class="ink thin" filter="url(#rough)"/>`;
    s += washed(`M${lx - 26} ${B + 1}Q${lx} ${B - 8} ${lx + 26} ${B + 1}Z`, C.ink, 0.7);
    const st = T + 150, sb = T + 198;
    s += washed(polyD([[lx - 24, st], [lx + 24, st], [lx + 38, sb], [lx - 38, sb]]), '#efd9a8', 0.95);
    s += `<path d="${poly2([[lx - 24, st], [lx + 24, st], [lx + 38, sb], [lx - 38, sb]], 0.5)}" class="ink thin" filter="url(#rough)"/>`;
    s += `<path d="M${lx - 30} ${sb + 6}l-16 18M${lx + 30} ${sb + 6}l16 18M${lx} ${sb + 8}v20" class="ink hair" opacity=".35" stroke-dasharray="2 5"/>`;
  }
  // plant in a pot
  if (plant) {
    const px2 = plant;
    s += washed(polyD([[px2 - 22, B - 44], [px2 + 22, B - 44], [px2 + 16, B], [px2 - 16, B]]), '#b8643f', 0.85);
    s += `<path d="${poly2([[px2 - 22, B - 44], [px2 + 22, B - 44], [px2 + 16, B], [px2 - 16, B]], 0.4)}${line2(px2 - 24, B - 44, px2 + 24, B - 44, 0.3)}" class="ink thin" filter="url(#rough)"/>`;
    const leaves = [[-30, -150, -1.0], [-14, -190, -0.35], [6, -205, 0.1], [24, -170, 0.6], [36, -120, 1.05], [-38, -100, -1.3], [14, -130, 0.35], [-4, -150, -0.1]];
    for (const [lx2, ly, a] of leaves) {
      const bx2 = px2, by = B - 46, tx = px2 + lx2, ty = B + ly;
      s += `<path d="M${bx2} ${by}Q${f((bx2 + tx) / 2 + a * 8)} ${f((by + ty) / 2)} ${f(tx)} ${f(ty)}" class="ink hair" filter="url(#rough)"/>`;
      const ang = (Math.atan2(ty - by, tx - bx2) * 180) / Math.PI;
      s += `<g transform="translate(${f(tx)} ${f(ty)}) rotate(${f(ang)})">${washed('M-34 0Q-17 -11 0 0Q-17 11 -34 0Z', C.sage, 0.9)}<path d="M-34 0Q-17 -11 0 0Q-17 11 -34 0ZM-32 0H-2" class="ink hair" filter="url(#rough)"/></g>`;
    }
  }
  // strip on its way out
  if (state === 'drop') s += dropStrip(cx, slotY, o);
  return s;
}

function windowOverlay(w, state, o) {
  const cx = w.x + w.w / 2;
  let s = '';
  // camera chip
  if (state !== 'drop') {
    s += `<g><rect x="${w.x + 12}" y="${w.y + 12}" width="${o.phone ? 150 : 152}" height="24" rx="12" fill="#221c18" opacity=".62"/><circle cx="${w.x + 26}" cy="${w.y + 24}" r="3.5" fill="#9fbf7a"/><text x="${w.x + 36}" y="${w.y + 28}" class="chip-in">${state === 'count' ? 'SHOT 2 OF 4' : 'CAMERA · MIRRORED'}</text></g>`;
  }
  if (state === 'count') {
    s += `<rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" fill="#221c18" opacity=".16"/>`;
    const ey = w.y + w.h * 0.395;
    s += `<path d="M${w.x + 18} ${ey}H${w.x + w.w - 18}" stroke="#fbf3e4" stroke-width="1" stroke-dasharray="3 6" opacity=".7"/><text x="${w.x + w.w - 20}" y="${ey - 7}" text-anchor="end" class="chip-in" opacity=".85">EYES HERE</text>`;
    s += `<text x="${cx}" y="${w.y + w.h * 0.72}" text-anchor="middle" class="count-num">2</text>`;
    // four frames
    const fw = 34, fh = 26, gap = 8, x0 = cx - (fw * 4 + gap * 3) / 2, fy = w.y + w.h - fh - 14;
    for (let i = 0; i < 4; i++) {
      const fx = x0 + i * (fw + gap);
      if (i === 0) s += card({ layout: 'portrait', look: 'monoHi', paper: 'white', frame: null, cap: '', scene: 2 }, fw, fh, { x: fx, y: fy, outline: false });
      s += `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${i === 1 ? 'rgba(198,90,58,.35)' : 'none'}" stroke="#fbf3e4" stroke-width="${i === 1 ? 1.8 : 1}" ${i > 1 ? 'stroke-dasharray="3 3" opacity=".75"' : ''}/>`;
    }
  }
  if (state === 'drop') {
    s += `<rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" fill="#221c18" opacity=".5"/>`;
    s += `<text x="${cx}" y="${w.y + w.h * 0.47}" text-anchor="middle" class="win-msg">Printing your strip</text>`;
    s += `<text x="${cx}" y="${w.y + w.h * 0.47 + 26}" text-anchor="middle" class="chip-in" font-size="11">LOOK DOWN · IT IS COMING OUT</text>`;
    s += iconAt('arrowDown', cx, w.y + w.h * 0.47 + 58, 22, '#fbf3e4', 1.6);
  }
  return s;
}

function dropStrip(cx, slotY, o) {
  const sw = o.stripW || 92, sh = sw * 3.3, visible = o.stripVisible || 152;
  const sx = cx - sw / 2, top = slotY + 3 - (sh - visible);
  const id = uid('slotclip');
  let s = `<defs><clipPath id="${id}"><rect x="${sx - 40}" y="${slotY + 3}" width="${sw + 80}" height="400"/></clipPath></defs>`;
  // shadow of the strip on the booth face
  s += washed(`M${sx + 8} ${slotY + 6}H${sx + sw + 10}V${slotY + visible + 6}H${sx + 8}Z`, '#3a2219', 0.35);
  s += `<g clip-path="url(#${id})">`;
  // faint after-image above, showing the step it just made
  s += `<rect x="${sx}" y="${slotY + 3}" width="${sw}" height="${visible - 26}" fill="none" stroke="${C.ink}" stroke-opacity=".18" stroke-dasharray="2 4"/>`;
  s += `<g transform="rotate(1.2 ${cx} ${slotY})">${card(T.ink, sw, sh, { x: sx, y: top })}</g>`;
  s += `</g>`;
  // speed marks
  s += `<path d="M${sx - 12} ${slotY + 16}v26M${sx - 20} ${slotY + 30}v18M${sx + sw + 12} ${slotY + 14}v30M${sx + sw + 20} ${slotY + 34}v14" class="ink thin" opacity=".7" filter="url(#rough)"/>`;
  return s;
}

/* ── page chrome ───────────────────────────────────────────────────── */
const LOGO = (s = 30) => `<svg width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="${C.ink}"/><circle cx="16" cy="17" r="7.2" fill="none" stroke="${C.mat}" stroke-width="2.2"/><circle cx="16" cy="17" r="2.6" fill="${C.mat}"/><circle cx="24.4" cy="7.8" r="2.1" fill="${C.verm}"/></svg>`;

function header({ host = false, printer = 'ready' } = {}) {
  const chip = printer === 'printing'
    ? `<span class="chip"><i class="dot busy"></i>${icon('printer', 16)}Printing copy 1 of 2</span>`
    : `<span class="chip"><i class="dot ok"></i>${icon('printer', 16)}Printer ready · 2 copies</span>`;
  return `<header class="mast">
  <a class="logo" href="https://storitellah.com" aria-label="Storitellah home">${LOGO()}<span class="name">Selfie Studio</span><span class="by">by Storitellah</span></a>
  <span class="sp"></span>
  <a class="icon-btn" href="https://instagram.com/storitellah" aria-label="Instagram">${icon('insta', 19)}</a>
  ${chip}
  <button class="host${host ? ' on' : ''}">${icon('sliders', 17)}Host</button>
</header>`;
}
function footer() {
  return `<footer class="colophon"><span>Free, no sign-up. Your photos stay on this device.</span><span class="sp"></span><span class="keys"><kbd>Space</kbd> start <kbd>Esc</kbd> stop</span><span class="sep"></span><a>FAQ</a><a>Privacy</a><a>Support</a><a>storitellah.com</a></footer>`;
}
function rulesSVG(phone = false) {
  R = rng(3);
  if (phone) return `<path d="${line2(14, 50, 379, 50, 0.5)}" class="ink hair" opacity=".7"/>`;
  return `<path d="${line2(24, 54, 1488, 54, 0.4)}" class="ink hair" opacity=".7"/><path d="${line2(24, 829, 1488, 829, 0.4)}" class="ink hair" opacity=".55"/>`;
}

function page(title, cls, body, w = 1512, h = 860) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=${w}">
<title>${title}</title><link rel="stylesheet" href="booth.css"></head>
<body class="${cls}" style="width:${w}px;height:${h}px">
${defs()}
${body}
</body></html>`;
}

/* ── desktop pieces ────────────────────────────────────────────────── */
const DESK = { X: 500, W: 420, T: 108, B: 792, win: { x: 546, y: 160, w: 328, h: 400 }, shY: 602, slotY: 674, side: true, lamp: 432, plant: 1064, floor: [380, 1100] };

function styleTiles(dim = false) {
  return `<div class="styles${dim ? ' dim' : ''}">${GUEST.map((t, i) => `<button class="style${i === 0 ? ' on' : ''}"><span class="th">${fitCard(t, 92, 82)}</span><span class="nm">${t.name}</span>${i === 0 ? `<span class="tick">${icon('check', 12)}</span>` : ''}</button>`).join('')}</div>`;
}
const RULE = (w = 340) => { R = rng(w); return `<svg class="rule" width="${w}" height="8" viewBox="0 0 ${w} 8"><path d="${line2(1, 4, w - 1, 4, 0.5)}" class="ink hair"/></svg>`; };

function leftIdle() {
  return `<aside class="left">
  <p class="kicker">The booth is open</p>
  <h1>Step inside.<br>Four photos,<br><em>three seconds apart.</em></h1>
  <p class="lede">Press Start or the space bar. Your strip prints itself and drops out of the slot.</p>
  ${RULE()}
  <div class="sec-head"><span>Tonight's styles</span><small>Chosen by your host</small></div>
  ${styleTiles()}
  <div class="cap"><span class="lab">${icon('type', 14)}Caption on the strip</span><span class="field">Ama &amp; Kofi, 27.12.2026<i class="caret"></i></span></div>
</aside>`;
}
function leftCount() {
  const frames = [0, 1, 2, 3].map((i) => {
    if (i === 0) return `<span class="fr done">${card({ layout: 'square', look: 'monoHi', paper: 'white', frame: null, cap: '', scene: 2 }, 66, 50, { outline: false })}<i>${icon('check', 11)}</i></span>`;
    if (i === 1) return `<span class="fr now"><b>2</b><small>now</small></span>`;
    return `<span class="fr"><b>${i + 1}</b></span>`;
  }).join('');
  return `<aside class="left">
  <p class="kicker">Shooting · shot 2 of 4</p>
  <h1>Look at the lens.<br><em>Next photo in two.</em></h1>
  <p class="lede">Two more after this one, three seconds apart. Press Stop or Esc to start over.</p>
  <div class="frames">${frames}</div>
  ${RULE()}
  <div class="sec-head"><span>Tonight's styles</span><small>Locked while the booth shoots</small></div>
  ${styleTiles(true)}
  <div class="cap dim"><span class="lab">${icon('type', 14)}Caption on the strip</span><span class="field">Ama &amp; Kofi, 27.12.2026</span></div>
</aside>`;
}
function leftDrop() {
  return `<aside class="left">
  <p class="kicker">Printing · strip 9 tonight</p>
  <h1>Here it comes.<br><em>Ama &amp; Kofi, in ink.</em></h1>
  <p class="lede">Two copies are printing. Share or save it from the film roll while you wait.</p>
  ${RULE()}
  <div class="note">
    <p class="note-h">Motion note <span>describes the animation; not part of the screen</span></p>
    <ol>
      <li>Shot 4 lands. The window dims to “Printing your strip” (0.3 s, ease-out). No flash.</li>
      <li>The strip feeds out of the slot in three short steps, 1.6 s in all, the way a booth printer stutters. No bounce.</li>
      <li>It hangs for a beat (0.6 s), then lifts and travels right in one arc (0.7 s) to peg 9 on the film roll, turning a few degrees.</li>
      <li>The string dips under the weight and settles. Share, Save and Print wake up.</li>
    </ol>
    <p class="note-f">Reduced motion: the strip appears on its peg with a 0.2 s fade.</p>
  </div>
</aside>`;
}

const ROLL = [
  [T.ink, 2, 'Ama & Kofi'], [T.gold, 1, null], [T.ink, 0, 'Ama & Kofi'], [T.garden, 5, null], [T.ink, 4, 'Ama & Kofi'],
  [T.blush, 3, null], [T.film, 1, null], [T.ink, 5, 'Ama & Kofi'], [T.ink, 2, 'Ama & Kofi'],
];
function rollSVG(state) {
  R = rng(21);
  const W = 364, H = 482;
  let s = '';
  const rows = [[0, 5, 14], [5, 9, 254]];
  for (const [a, b, y] of rows) {
    s += `<path d="M2 ${y}Q${W / 2} ${y + 14} ${W - 2} ${y}" class="ink thin" fill="none" filter="url(#rough)"/>`;
    s += `<circle cx="3" cy="${y}" r="2.5" fill="${C.ink}"/><circle cx="${W - 3}" cy="${y}" r="2.5" fill="${C.ink}"/>`;
    const n = 5, slotW = W / n;
    for (let i = a; i < a + 5; i++) {
      const k = i - a, x = slotW * k + slotW / 2;
      const sag = y + 14 * (1 - Math.pow((x - W / 2) / (W / 2), 2)) * 0.5 + 1;
      const rot = [-2.2, 1.4, -0.8, 2, -1.5][k];
      const isLast = i === 8;
      if (i >= b && !(isLast && state === 'drop')) {
        // empty peg
        s += `<g transform="translate(${f(x)} ${f(sag)})">${peg()}</g>`;
        s += `<text x="${f(x)}" y="${f(sag + 40)}" text-anchor="middle" class="roll-empty">next</text>`;
        continue;
      }
      if (isLast && state === 'drop') {
        s += `<g transform="translate(${f(x)} ${f(sag)})"><rect x="-31" y="8" width="62" height="200" fill="none" stroke="${C.verm}" stroke-width="1.3" stroke-dasharray="4 4"/>${peg()}<text y="96" text-anchor="middle" class="roll-land">landing</text><text y="112" text-anchor="middle" class="roll-land">here</text></g>`;
        continue;
      }
      const [t, sc, cap] = ROLL[i];
      const sel = state !== 'drop' && i === 8;
      const isStrip = ['classic', 'trio', 'duo'].includes(t.layout);
      let inner;
      if (isStrip) inner = card(t, 62, 200, { x: -31, y: 8, scene: sc, caption: cap ?? undefined });
      else if (t.layout === 'film') inner = `<g transform="rotate(90)">${card(t, 200, 62, { x: 8, y: -31, scene: sc })}</g>`;
      else inner = card(t, 62, 93, { x: -31, y: 8, scene: sc });
      s += `<g transform="translate(${f(x)} ${f(sag)}) rotate(${rot})">${sel ? `<rect x="-36" y="3" width="72" height="210" fill="none" stroke="${C.verm}" stroke-width="1.6"/>` : ''}${inner}${peg()}</g>`;
    }
  }
  return `<svg class="roll-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`;
}
const peg = () => `<rect x="-4" y="-7" width="8" height="19" rx="1.5" fill="${C.ochre}" stroke="${C.ink}" stroke-width="1"/><path d="M-4 2h8" stroke="${C.ink}" stroke-width=".8"/>`;

function printerMini(printing) {
  R = rng(5);
  return `<svg width="76" height="64" viewBox="0 0 76 64" aria-hidden="true">
    ${washed('M8 22H68V46H8Z', '#e8dcc6', 0.95)}
    <path d="${rect2(8, 22, 60, 24, 0.5)}${rect2(18, 8, 40, 14, 0.4)}${line2(14, 38, 62, 38, 0.3)}" class="ink thin" filter="url(#rough)"/>
    <circle cx="60" cy="29" r="2.2" fill="${printing ? C.ochre : C.sage}"/>
    <rect x="22" y="40" width="32" height="22" fill="#fff" stroke="${C.ink}" stroke-width=".8"/>
    <text x="38" y="50" text-anchor="middle" class="tiny-mono">${printing ? '1 OF 2' : '2 COPIES'}</text>
    <text x="38" y="58" text-anchor="middle" class="tiny-mono">${printing ? 'PRINTING' : 'EACH'}</text>
  </svg>`;
}

function rightRoll(state = 'idle') {
  const printing = state === 'drop';
  return `<aside class="right">
  <div class="roll-head"><h2>Film roll</h2><span class="count">${printing ? '8 strips · 1 printing' : '9 strips tonight'}</span><span class="sp"></span><a>${icon('download', 14)}Download all</a><a>Clear</a></div>
  ${rollSVG(state)}
  <div class="picked">
    <p class="meta"><b>Strip ${printing ? '9' : '9'}</b> · Ink &amp; Ivory · 9:47 pm${printing ? ' · <i>printing</i>' : ''}</p>
    <div class="actions"><button class="primary">${icon('share', 16)}Share</button><button>${icon('download', 16)}Save</button><button>${icon('printer', 16)}Print again</button></div>
  </div>
  <div class="printer-card">${printerMini(printing)}<div><p class="pc-h">${printing ? 'Printing copy 1 of 2' : 'Auto-print is on'}</p><p class="pc-b">2 copies of each strip · Canon SELPHY CP1500 on Wi-Fi</p></div></div>
</aside>`;
}

function deskScene(state, extra = '') {
  return `<svg class="scene" width="1512" height="860" viewBox="0 0 1512 860" aria-hidden="true">${rulesSVG()}${booth({ ...DESK, state })}${extra}</svg>`;
}

/* ── screens ───────────────────────────────────────────────────────── */
function screenIdle() {
  return page('Selfie Studio · concept B · idle', 'desk', `${deskScene('idle')}${header()}${leftIdle()}${rightRoll('idle')}${footer()}`);
}
function screenCount() {
  return page('Selfie Studio · concept B · countdown', 'desk', `${deskScene('count')}${header()}${leftCount()}${rightRoll('idle')}${footer()}`);
}
function screenDrop() {
  // leader line from the motion note to the strip
  const leader = `<path d="M372 600C470 600 520 760 650 772" fill="none" stroke="${C.verm}" stroke-width="1.2" stroke-dasharray="4 4"/><circle cx="652" cy="772" r="3" fill="${C.verm}"/>`;
  return page('Selfie Studio · concept B · strip drop', 'desk', `${deskScene('drop')}${header({ printer: 'printing' })}${leftDrop()}${rightRoll('drop')}${footer()}<svg class="overlay" width="1512" height="860" aria-hidden="true">${leader}</svg>`);
}

function hostPanel() {
  const tabs = [['Templates', '108', true], ['Layout', '9'], ['Look', '50'], ['Frame', '22'], ['Stickers', '42'], ['Paper & caption', '13'], ['Setup'], ['Printing']];
  const chips = [['All', 108], ['Weddings', 12, true], ['Parties', 15], ['Corporate & brand', 12], ['Editorial', 16], ['Classic booth', 13], ['Seasonal', 12], ['Kids & family', 12], ['Minimal', 12]];
  const list = [T.classicWedding, T.gold, T.garden, T.film, T.gatsby, T.cameo, T.ink, T.blush, T.yes, T.anniv, T.rehearsal, T.bach];
  const pinned = new Set(GUEST.map((t) => t.name));
  R = rng(9);
  const underline = `<svg class="tab-ul" width="100%" height="6" viewBox="0 0 100 6" preserveAspectRatio="none"><path d="M1 3.5Q30 1.5 60 3.2T99 2.8" stroke="${C.verm}" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;
  return `<section class="hostdesk">
  <div class="hd-top">
    <div><h2>Host desk</h2><p>Set up the booth before guests arrive. Guests only see the booth and the six styles you pin.</p></div>
    <span class="sp"></span><button class="hd-done">Done</button>
  </div>
  <nav class="tabs">${tabs.map(([n, c, on]) => `<button class="${on ? 'on' : ''}">${esc(n)}${c ? `<small>${c}</small>` : ''}${on ? underline : ''}</button>`).join('')}</nav>
  <div class="toolbar"><label class="search">${icon('search', 16)}<span>Search 108 templates</span></label><div class="chips">${chips.map(([n, c, on]) => `<button class="${on ? 'on' : ''}">${esc(n)} <small>${c}</small></button>`).join('')}</div></div>
  <div class="tgrid">${list.map((t) => {
    const on = pinned.has(t.name), sel = t === T.ink;
    return `<button class="tile${sel ? ' sel' : ''}"><span class="pv">${fitCard(t, 150, 92)}<span class="pin${on ? ' on' : ''}" title="${on ? 'On the booth' : 'Pin to the booth'}">${icon('pin', 13)}</span></span><span class="tn">${esc(t.name)}</span><span class="tm">${t.meta}</span></button>`;
  }).join('')}</div>
  <div class="hd-foot"><span class="pinned">${icon('pin', 14)}<b>6 of 6</b> pinned to the booth. Unpin one to swap it.</span><span class="sp"></span><span>In use: <b>Ink &amp; Ivory</b> · applies to the next strip</span></div>
</section>`;
}
function screenHost() {
  const g = `<g transform="translate(-338 66) scale(.92)">${booth({ ...DESK, plant: null, state: 'idle', floor: [380, 1010] })}</g>`;
  return page('Selfie Studio · concept B · host desk', 'desk host-mode', `<svg class="scene" width="1512" height="860" viewBox="0 0 1512 860" aria-hidden="true">${rulesSVG()}${g}</svg>${header({ host: true })}<p class="host-hint">The booth stays live while you set it up.</p>${hostPanel()}${footer()}`);
}

/* ── phone ─────────────────────────────────────────────────────────── */
const PHONE = { X: 16, W: 361, T: 98, B: 654, win: { x: 36, y: 132, w: 321, h: 362 }, shY: 534, slotY: 614, side: false, floor: [0, 393], matPad: 14, matBelow: 40, btnDx: 104, kickH: 24, phone: true };
function screenPhone() {
  R = rng(4);
  const scene = `<svg class="scene" width="393" height="852" viewBox="0 0 393 852" aria-hidden="true">${rulesSVG(true)}${booth({ ...PHONE, state: 'idle' })}</svg>`;
  const head = `<header class="mast m">
    <a class="logo" href="https://storitellah.com" aria-label="Storitellah home">${LOGO(26)}<span class="name">Selfie Studio</span></a><span class="sp"></span>
    <a class="icon-btn" aria-label="Instagram">${icon('insta', 19)}</a>
    <a class="icon-btn" aria-label="FAQ, privacy and support">${icon('info', 19)}</a>
    <span class="chip m" aria-label="Printer ready"><i class="dot ok"></i>${icon('printer', 16)}</span>
    <button class="host">${icon('sliders', 16)}Host</button>
  </header>`;
  const styles = `<section class="m-styles"><div class="m-sh"><span>Style</span><em>Ink &amp; Ivory</em><span class="sp"></span><small>Swipe for 6</small></div>
    <div class="m-row">${GUEST.map((t, i) => `<button class="m-style${i === 0 ? ' on' : ''}"><span class="th">${fitCard(t, 64, 58)}</span><span class="nm">${t.name}</span></button>`).join('')}</div></section>`;
  const bar = `<section class="m-bar"><button class="m-roll"><span class="stack">${card(T.ink, 13, 42, { scene: 4 })}${card(T.gold, 26, 39, { scene: 1 })}${card(T.ink, 13, 42, { scene: 2 })}</span><span><b>Film roll</b><small>9 strips</small></span></button><span class="m-cap">${icon('type', 14)}Ama &amp; Kofi, 27.12.2026</span></section>`;
  return page('Selfie Studio · concept B · phone', 'phone', `${scene}${head}${styles}${bar}`, 393, 852);
}

writeFileSync(OUT + '1-idle.html', screenIdle());
writeFileSync(OUT + '2-countdown.html', screenCount());
writeFileSync(OUT + '3-strip-drop.html', screenDrop());
writeFileSync(OUT + '4-host.html', screenHost());
writeFileSync(OUT + '5-phone.html', screenPhone());
console.log('built 5 screens');
