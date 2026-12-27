// Concept A, "Elevation": builds the five static screens.
// node build.mjs  → writes 1-idle.html … 5-phone.html next to this file.
// Everything is generated as plain HTML + inline SVG; the output has no scripts.

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = dirname(fileURLToPath(import.meta.url));

// ── tokens ───────────────────────────────────────────────
const INK = '#1e2630';
const ACC = '#e0462b';
const CON = '#9db0b9';
const MID = '#5c6973';
const PAPER = '#f3f5f4';
const SHEET = '#fbfcfc';

const f = (n) => +n.toFixed(1);

// ── drafting primitives ──────────────────────────────────
/** A ruled line that runs a little past both ends, like a technical pen at a corner. */
function L(x1, y1, x2, y2, w = 1.3, o = 3, c = INK, extra = '') {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = ((x2 - x1) / len) * o;
  const uy = ((y2 - y1) / len) * o;
  return `<path d="M${f(x1 - ux)} ${f(y1 - uy)}L${f(x2 + ux)} ${f(y2 + uy)}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
}
function R(x, y, w, h, sw = 1.3, o = 3, fill = null, c = INK) {
  let s = fill ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>` : '';
  s += L(x, y, x + w, y, sw, o, c) + L(x + w, y, x + w, y + h, sw, o, c) + L(x + w, y + h, x, y + h, sw, o, c) + L(x, y + h, x, y, sw, o, c);
  return s;
}
const tick = (x, y) => `<path d="M${x - 4} ${y + 4}L${x + 4} ${y - 4}" stroke="${INK}" stroke-width="1.2"/>`;
function dimH(x1, x2, y, label, from = null) {
  let s = '';
  if (from !== null) {
    const d = from > y ? 1 : -1;
    s += L(x1, from - d * 3, x1, y - d * 5, 0.6, 0, MID) + L(x2, from - d * 3, x2, y - d * 5, 0.6, 0, MID);
  }
  s += L(x1, y, x2, y, 0.7, 6, MID) + tick(x1, y) + tick(x2, y);
  s += `<text x="${(x1 + x2) / 2}" y="${y - 5}" class="dim" text-anchor="middle">${label}</text>`;
  return s;
}
function dimV(x, y1, y2, label, from = null) {
  let s = '';
  if (from !== null) {
    const d = from > x ? 1 : -1;
    s += L(from - d * 3, y1, x - d * 5, y1, 0.6, 0, MID) + L(from - d * 3, y2, x - d * 5, y2, 0.6, 0, MID);
  }
  s += L(x, y1, x, y2, 0.7, 6, MID) + tick(x, y1) + tick(x, y2);
  const cy = (y1 + y2) / 2;
  s += `<text x="${x - 5}" y="${cy}" class="dim" text-anchor="middle" transform="rotate(-90 ${x - 5} ${cy})">${label}</text>`;
  return s;
}
const CL = (x, y1, y2) => `<path d="M${x} ${y1}V${y2}" stroke="${CON}" stroke-width="0.7" stroke-dasharray="16 3 2 3"/>` +
  `<text x="${x + 4}" y="${y2 - 2}" class="dim" style="fill:${CON}">CL</text>`;
function balloon(n, tx, ty, bx, by, label = '', anchor = 'start', accent = false) {
  const c = accent ? ACC : INK;
  let s = `<circle cx="${tx}" cy="${ty}" r="2" fill="${c}"/>`;
  const dx = bx - tx, dy = by - ty, d = Math.hypot(dx, dy);
  s += `<path d="M${tx} ${ty}L${f(bx - (dx / d) * 11)} ${f(by - (dy / d) * 11)}" stroke="${c}" stroke-width="0.7"/>`;
  s += `<circle cx="${bx}" cy="${by}" r="10.5" fill="${SHEET}" stroke="${c}" stroke-width="1.1"/>`;
  s += `<text x="${bx}" y="${by + 3.6}" class="bal" text-anchor="middle" ${accent ? `style="fill:${ACC}"` : ''}>${n}</text>`;
  if (label) {
    const lx = anchor === 'start' ? bx + 17 : bx - 17;
    const [a, b] = label.split('|');
    s += `<text x="${lx}" y="${by - 1}" class="note" text-anchor="${anchor}">${a}</text>`;
    if (b) s += `<text x="${lx}" y="${by + 11}" class="note2" text-anchor="${anchor}">${b}</text>`;
  }
  return s;
}

// ── icons (lucide-like, 24 grid, 1.75 stroke) ────────────
const ICON = {
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  retake: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  share: '<path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  save: '<path d="M12 15V3m0 12-4.5-4.5M12 15l4.5-4.5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  printer: '<path d="M7 9V3h10v6"/><path d="M7 17H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-3"/><path d="M7 14h10v7H7z"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="0.9" fill="currentColor"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  layout: '<rect x="6" y="2.5" width="12" height="19" rx="1.5"/><path d="M9 6.5h6M9 10.5h6M9 14.5h6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  look: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>',
  frame: '<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="7" width="10" height="10"/>',
  sticker: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9.5L21 14.5V5a2 2 0 0 0-2-2z"/><path d="M14 21v-5a2 2 0 0 1 2-2h5"/>',
  paper: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/>',
  type: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  setup: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 7.5h4M3 12h4M3 16.5h4M17 7.5h4M17 12h4M17 16.5h4"/>',
  heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 12 5.5 5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  wifi: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01"/>',
  camera: '<path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z"/><circle cx="12" cy="13" r="3.5"/>',
  arrowL: '<path d="M19 12H5m6-6-6 6 6 6"/>',
};
const icon = (name, size = 18, cls = '') =>
  `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`;
// the same icon inside the drawing SVG
const sicon = (name, x, y, size = 18, c = INK) =>
  `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})" fill="none" stroke="${c}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="color:${c}">${ICON[name]}</g>`;

const LOGO = `<svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="8" fill="${INK}"/><circle cx="16" cy="17" r="7.2" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="16" cy="17" r="2.6" fill="#fff"/><rect x="7" y="7" width="5" height="3" rx="1.2" fill="#fff"/><circle cx="24" cy="9" r="1.6" fill="${ACC}"/></svg>`;

// ── shared defs: the stand-in sitter, look filters, hatch ─
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<radialGradient id="bgA" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#e3ddd3"/><stop offset="1" stop-color="#8d877d"/></radialGradient>
<linearGradient id="topA" x1="0" x2="1"><stop offset="0" stop-color="#3b4a5e"/><stop offset="1" stop-color="#1f2835"/></linearGradient>
<radialGradient id="skinA" cx="42%" cy="38%" r="70%"><stop offset="0" stop-color="#d9a079"/><stop offset="1" stop-color="#a86c47"/></radialGradient>
<radialGradient id="bgB" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#d6dde0"/><stop offset="1" stop-color="#6f7f88"/></radialGradient>
<radialGradient id="skinB" cx="42%" cy="38%" r="70%"><stop offset="0" stop-color="#8a5a3c"/><stop offset="1" stop-color="#5e3c26"/></radialGradient>
<symbol id="sitter" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
  <rect width="100" height="100" fill="url(#bgA)"/>
  <ellipse cx="58" cy="100" rx="44" ry="16" fill="#000" opacity=".12"/>
  <path d="M14 101C15 78 30 71 50 71S85 78 86 101Z" fill="url(#topA)"/>
  <path d="M43.5 58h13v15c-4 3-9 3-13 0z" fill="#9b6340"/>
  <circle cx="50" cy="21" r="8.5" fill="#2a1c14"/>
  <ellipse cx="50" cy="44" rx="14.5" ry="18" fill="url(#skinA)"/>
  <path d="M35.6 41c0-12 6-18.5 14.4-18.5S64.4 29 64.4 41c-3-6-8-9-14.4-9S38.6 35 35.6 41z" fill="#2a1c14"/>
  <path d="M42 47.5q2-1.5 4 0M54 47.5q2-1.5 4 0" stroke="#3a2418" stroke-width=".9" fill="none" opacity=".6"/>
  <path d="M46 55.5q4 2.2 8 0" stroke="#6b3a28" stroke-width="1" fill="none" opacity=".55"/>
</symbol>
<symbol id="sitter2" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
  <rect width="100" height="100" fill="url(#bgB)"/>
  <path d="M8 101C9 80 20 74 34 74S58 80 59 101Z" fill="#b9a48a"/>
  <path d="M29 62h10v13c-3 2-7 2-10 0z" fill="#c99470"/>
  <ellipse cx="34" cy="50" rx="12" ry="15" fill="#e2b896"/>
  <path d="M21 52c-2-18 5-25 13-25s15 7 13 25c-1-10-6-15-13-15s-12 5-13 15z" fill="#5a3a22"/>
  <path d="M44 101C45 78 56 71 68 71S91 78 92 101Z" fill="#1f2124"/>
  <path d="M63 59h10v13c-3 2-7 2-10 0z" fill="#4e3020"/>
  <ellipse cx="68" cy="47" rx="12" ry="15" fill="url(#skinB)"/>
  <path d="M56 44c0-10 5-14 12-14s12 4 12 14c-3-5-7-7-12-7s-9 2-12 7z" fill="#141010"/>
</symbol>
<filter id="f-mono"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.15" intercept="-.06"/><feFuncG type="linear" slope="1.15" intercept="-.06"/><feFuncB type="linear" slope="1.15" intercept="-.06"/></feComponentTransfer></filter>
<filter id="f-warm"><feColorMatrix type="matrix" values="1.08 .06 0 0 .03  .02 1 0 0 .01  0 0 .82 0 0  0 0 0 1 0"/></filter>
<filter id="f-rose"><feColorMatrix type="matrix" values="1.05 .05 .05 0 .04  0 .92 .04 0 .02  .02 .02 .95 0 .04  0 0 0 1 0"/></filter>
<filter id="f-fade"><feColorMatrix type="matrix" values=".85 .08 .05 0 .08  .05 .85 .05 0 .08  .05 .05 .8 0 .08  0 0 0 1 0"/></filter>
<filter id="f-white"><feColorMatrix type="saturate" values=".25"/><feComponentTransfer><feFuncR type="linear" slope=".8" intercept=".22"/><feFuncG type="linear" slope=".8" intercept=".22"/><feFuncB type="linear" slope=".8" intercept=".22"/></feComponentTransfer></filter>
<filter id="f-neon"><feColorMatrix type="matrix" values="1.1 0 .2 0 .02  0 .8 .2 0 0  .2 0 1.2 0 .05  0 0 0 1 0"/></filter>
<filter id="f-pop"><feColorMatrix type="saturate" values="1.5"/></filter>
<pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" stroke="${INK}" stroke-width=".7"/></pattern>
<pattern id="hatchL" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="${CON}" stroke-width=".6"/></pattern>
</defs></svg>`;

// ── cards (strip / grid / film …) as small SVG drawings ──
const PAPERS = { black: ['#0b0b0c', '#f3ead7'], white: ['#ffffff', '#141414'], vintage: ['#ecdfc3', '#3b2a1c'], blush: ['#f7d9dc', '#5a2632'], butter: ['#fbe9a6', '#4a3a10'], mint: ['#cfeadb', '#1f4a37'], sky: ['#cfe6f5', '#1d3a57'], kraft: ['#c9a273', '#2e1f10'], cherry: ['#b3262d', '#fff1e2'], navy: ['#1c2a44', '#f2e6c9'], forest: ['#23412f', '#efe6cc'], lilac: ['#ddd2f0', '#3b2a5c'] };
const LAYOUTS = {
  classic: { r: 1 / 3, cols: 1, rows: 4 },
  duo: { r: 1 / 2.2, cols: 1, rows: 2 },
  trio: { r: 1 / 2.7, cols: 1, rows: 3 },
  grid: { r: 2 / 3, cols: 2, rows: 2 },
  six: { r: 2 / 3, cols: 2, rows: 3 },
  portrait: { r: 2 / 3, cols: 1, rows: 1 },
  square: { r: 0.86, cols: 1, rows: 1 },
  wide: { r: 3 / 2, cols: 3, rows: 2 },
  film: { r: 2.2, cols: 3, rows: 1 },
};
let uid = 0;
/** A card drawing inside box (x,y,w,h). Returns the svg markup and the card rect. */
function card({ layout = 'classic', paper = 'white', look = '', frame = '', caption = '', blank = 0, who = 'sitter' }, x, y, w, h, opts = {}) {
  const Lt = LAYOUTS[layout];
  let cw = w, ch = w / Lt.r;
  if (ch > h) { ch = h; cw = h * Lt.r; }
  const cx = x + (w - cw) / 2, cy = y + (h - ch) / 2;
  const [pc, ink] = PAPERS[paper];
  const m = Math.max(2, cw * (layout === 'film' ? 0.03 : 0.07));
  const capH = caption ? Math.max(6, ch * (Lt.rows > 1 ? 0.1 : 0.14)) : m;
  let s = '';
  if (opts.shadow) s += `<rect x="${f(cx + 4)}" y="${f(cy + 4)}" width="${f(cw)}" height="${f(ch)}" fill="url(#hatch)" opacity=".55"/>`;
  s += `<rect x="${f(cx)}" y="${f(cy)}" width="${f(cw)}" height="${f(ch)}" fill="${pc}" stroke="${INK}" stroke-width="${opts.sw ?? 0.8}"/>`;
  let top = cy + m, bottom = cy + ch - capH, left = cx + m, right = cx + cw - m;
  if (layout === 'film') {
    top = cy + ch * 0.17; bottom = cy + ch - ch * 0.17 - (caption ? capH * 0.2 : 0);
    const n = Math.round(cw / (ch * 0.12));
    for (let i = 0; i < n; i++) {
      const hx = cx + (i + 0.3) * (cw / n);
      s += `<rect x="${f(hx)}" y="${f(cy + ch * 0.05)}" width="${f(cw / n * 0.45)}" height="${f(ch * 0.07)}" fill="${ink}" opacity=".85"/>`;
      s += `<rect x="${f(hx)}" y="${f(cy + ch * 0.88)}" width="${f(cw / n * 0.45)}" height="${f(ch * 0.07)}" fill="${ink}" opacity=".85"/>`;
    }
  }
  const g = Math.max(1.5, cw * 0.04);
  const cellW = (right - left - g * (Lt.cols - 1)) / Lt.cols;
  const cellH = (bottom - top - g * (Lt.rows - 1)) / Lt.rows;
  const filt = look ? `filter="url(#f-${look})"` : '';
  let i = 0;
  for (let r = 0; r < Lt.rows; r++) for (let c = 0; c < Lt.cols; c++, i++) {
    const px = left + c * (cellW + g), py = top + r * (cellH + g);
    const id = `c${++uid}`;
    if (blank && i >= Lt.rows * Lt.cols - blank) {
      s += `<rect x="${f(px)}" y="${f(py)}" width="${f(cellW)}" height="${f(cellH)}" fill="none" stroke="${ink}" stroke-width=".6" stroke-dasharray="2 2" opacity=".5"/>`;
      s += `<text x="${f(px + cellW / 2)}" y="${f(py + cellH / 2 + 3)}" text-anchor="middle" class="cellno" style="fill:${ink};opacity:.55">${String(i + 1).padStart(2, '0')}</text>`;
      continue;
    }
    if (frame === 'circle' || frame === 'cameo') {
      s += `<clipPath id="${id}"><ellipse cx="${f(px + cellW / 2)}" cy="${f(py + cellH / 2)}" rx="${f(cellW / 2)}" ry="${f(cellH / 2)}"/></clipPath>`;
    } else if (frame === 'arch') {
      const rr = cellW / 2;
      s += `<clipPath id="${id}"><path d="M${f(px)} ${f(py + cellH)}V${f(py + rr)}A${f(rr)} ${f(rr)} 0 0 1 ${f(px + cellW)} ${f(py + rr)}V${f(py + cellH)}Z"/></clipPath>`;
    } else {
      const rx = frame === 'rounded' ? Math.min(cellW, cellH) * 0.12 : 0;
      s += `<clipPath id="${id}"><rect x="${f(px)}" y="${f(py)}" width="${f(cellW)}" height="${f(cellH)}" rx="${f(rx)}"/></clipPath>`;
    }
    const pose = (i % 3) - 1;
    s += `<g clip-path="url(#${id})" ${filt}><use href="#${who}" x="${f(px - cellW * 0.08 + pose * cellW * 0.04)}" y="${f(py - cellH * 0.02)}" width="${f(cellW * 1.16)}" height="${f(cellH * 1.06)}"/></g>`;
    if (frame === 'gold') s += `<rect x="${f(px + 0.8)}" y="${f(py + 0.8)}" width="${f(cellW - 1.6)}" height="${f(cellH - 1.6)}" fill="none" stroke="#c9a75a" stroke-width="${f(Math.max(1, cellW * 0.05))}"/>`;
    if (frame === 'hairline') s += `<rect x="${f(px - g * 0.4)}" y="${f(py - g * 0.4)}" width="${f(cellW + g * 0.8)}" height="${f(cellH + g * 0.8)}" fill="none" stroke="${ink}" stroke-width=".4" opacity=".6"/>`;
    if (frame === 'double') s += `<rect x="${f(px + 1.2)}" y="${f(py + 1.2)}" width="${f(cellW - 2.4)}" height="${f(cellH - 2.4)}" fill="none" stroke="#fff" stroke-width=".5"/>`;
    if (frame === 'instant') s += `<rect x="${f(px)}" y="${f(py)}" width="${f(cellW)}" height="${f(cellH)}" fill="none" stroke="#fff" stroke-width="${f(cellW * 0.08)}"/>`;
    if (frame === 'neon') s += `<rect x="${f(px + 1)}" y="${f(py + 1)}" width="${f(cellW - 2)}" height="${f(cellH - 2)}" fill="none" stroke="#ff6ad5" stroke-width="${f(Math.max(0.8, cellW * 0.03))}"/>`;
  }
  if (caption) {
    const fs = Math.max(3.2, Math.min(capH * 0.5, cw * (layout === 'film' ? 0.035 : 0.085)));
    s += `<text x="${f(cx + cw / 2)}" y="${f(cy + ch - capH / 2 + fs * 0.35)}" text-anchor="middle" style="font:${opts.capFont || 'italic 500'} ${f(fs)}px var(--serif);fill:${ink}">${caption}</text>`;
  }
  return { s, x: cx, y: cy, w: cw, h: ch };
}
const cardSvg = (spec, w, h, opts) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${card(spec, 1, 1, w - 6, h - 6, opts).s}</svg>`;

// ── the booth, in front elevation ────────────────────────
/**
 * g: { x, y, W, winH, tower, mode: idle|countdown|drop, dims, compact }
 * Returns { s, geo } where geo holds key points for callouts.
 */
function booth(g) {
  const { x, y, W, winH, mode = 'idle', tower = true, compact = false } = g;
  const cx = x + W / 2;
  const signH = compact ? 40 : 48;
  const bodyY = y + signH;
  const pad = compact ? 22 : 30;
  const winX = x + pad, winW = W - pad * 2;
  const lensY = bodyY + (compact ? 15 : 19);
  const winY = bodyY + (compact ? 30 : 38);
  const shelfY = winY + winH + (compact ? 14 : 18);
  const shutY = shelfY + (compact ? 40 : 44);
  const panelY = shelfY + (compact ? 94 : 98);
  const bottom = panelY + (compact ? 30 : 58);
  const floorY = bottom + 13;
  const T = 120;
  let s = '';

  // floor + ground hatch
  const fx1 = x - 70, fx2 = x + W + (tower ? T : 0) + 70;
  s += `<rect x="${fx1}" y="${floorY}" width="${fx2 - fx1}" height="9" fill="url(#hatch)" opacity=".45"/>`;
  s += L(fx1, floorY, fx2, floorY, 1.1, 0);
  // feet
  for (const fx of [x + 22, x + W - 42]) s += `<rect x="${fx}" y="${bottom}" width="20" height="${floorY - bottom}" fill="${INK}"/>`;
  if (tower) s += `<rect x="${x + W + T - 30}" y="${bottom}" width="14" height="${floorY - bottom}" fill="${INK}"/>`;

  // cornice + sign
  s += R(x - 8, y - 9, W + 16, 9, 1.3, 4, INK);
  s += R(x, y, W, signH, 1.5, 4, SHEET);
  s += R(x + 6, y + 6, W - 12, signH - 12, 0.6, 2);
  s += `<text x="${cx}" y="${y + signH / 2 + (compact ? 0 : -1)}" text-anchor="middle" class="signword" style="font-size:${compact ? 15 : 19}px">SELFIE&#8202; STUDIO</text>`;
  s += `<text x="${cx}" y="${y + signH / 2 + (compact ? 10 : 12)}" text-anchor="middle" class="signsub">FOUR PHOTOS · ONE STRIP · FREE</text>`;

  // cabinet body
  s += R(x, bodyY, W, bottom - bodyY, 1.6, 4, SHEET);
  s += R(x + 9, bodyY + 7, W - 18, bottom - bodyY - 14, 0.55, 2, null, MID);

  // lens: the eye-contact point
  s += `<circle cx="${cx}" cy="${lensY}" r="7.5" fill="${SHEET}" stroke="${INK}" stroke-width="1.2"/><circle cx="${cx}" cy="${lensY}" r="3.6" fill="${INK}"/>`;
  s += L(cx - 16, lensY, cx - 10, lensY, 0.6, 0, MID) + L(cx + 10, lensY, cx + 16, lensY, 0.6, 0, MID);

  // camera window: ink bezel, the live view, viewfinder marks
  s += `<rect x="${winX - 8}" y="${winY - 8}" width="${winW + 16}" height="${winH + 16}" fill="${INK}"/>`;
  s += L(winX - 12, winY - 12, winX + winW + 12, winY - 12, 0.6, 3) + L(winX - 12, winY + winH + 12, winX + winW + 12, winY + winH + 12, 0.6, 3);
  const clip = `win${++uid}`;
  s += `<clipPath id="${clip}"><rect x="${winX}" y="${winY}" width="${winW}" height="${winH}"/></clipPath>`;
  s += `<g clip-path="url(#${clip})"><use href="#sitter" x="${winX - 10}" y="${winY + winH * 0.06}" width="${winW + 20}" height="${winH * 1.02}"/></g>`;
  // viewfinder corner marks
  const m = 14, k = 16;
  for (const [ax, ay, sx, sy] of [[winX + m, winY + m, 1, 1], [winX + winW - m, winY + m, -1, 1], [winX + m, winY + winH - m, 1, -1], [winX + winW - m, winY + winH - m, -1, -1]])
    s += `<path d="M${ax} ${ay + sy * k}V${ay}H${ax + sx * k}" stroke="#fff" stroke-opacity=".8" stroke-width="1.2" fill="none"/>`;
  // eye line (setup: eye-contact guide)
  const eyeY = winY + winH * 0.47;
  s += `<path d="M${winX + 30} ${eyeY}H${winX + winW - 30}" stroke="#fff" stroke-opacity=".45" stroke-width=".8" stroke-dasharray="5 4"/>`;
  s += `<text x="${winX + winW - 32}" y="${eyeY - 5}" text-anchor="end" class="onphoto" style="opacity:.75">EYE LINE</text>`;

  if (mode === 'countdown') {
    // shot 2 of 4, 2 seconds left
    const ccx = winX + winW / 2, ccy = winY + winH * 0.845;
    const rr = compact ? 44 : 50;
    s += `<circle cx="${ccx}" cy="${ccy}" r="${rr}" fill="${INK}" fill-opacity=".28" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>`;
    const a = (2 / 3) * Math.PI * 2; // two thirds elapsed of the 3 s count
    const ex = ccx + rr * Math.sin(a), ey = ccy - rr * Math.cos(a);
    s += `<path d="M${ccx} ${ccy - rr}A${rr} ${rr} 0 1 1 ${f(ex)} ${f(ey)}" stroke="${ACC}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2;
      s += `<path d="M${f(ccx + (rr - 6) * Math.sin(t))} ${f(ccy - (rr - 6) * Math.cos(t))}L${f(ccx + (rr - 11) * Math.sin(t))} ${f(ccy - (rr - 11) * Math.cos(t))}" stroke="#fff" stroke-opacity=".6" stroke-width="1"/>`;
    }
    s += `<text x="${ccx}" y="${ccy + (compact ? 21 : 24)}" text-anchor="middle" class="count" style="font-size:${compact ? 60 : 68}px">2</text>`;
    s += `<rect x="${winX + 14}" y="${winY + 14 + 22}" width="0" height="0"/>`;
    s += `<g><rect x="${ccx - 44}" y="${winY + 16}" width="88" height="20" rx="10" fill="${INK}" fill-opacity=".75"/><text x="${ccx}" y="${winY + 30}" text-anchor="middle" class="onphoto" style="font-size:10px;letter-spacing:.12em">SHOT 2 OF 4</text></g>`;
    s += `<text x="${ccx}" y="${winY + 52}" text-anchor="middle" class="onphoto" style="font-size:10px;letter-spacing:.1em">LOOK UP AT THE LENS</text>`;
  }

  // control shelf
  s += L(x + 9, shelfY, x + W - 9, shelfY, 0.9, 0);
  const side = compact ? 108 : 112;
  // import
  s += `<circle cx="${cx - side}" cy="${shutY}" r="${compact ? 21 : 22}" fill="${SHEET}" stroke="${INK}" stroke-width="1.2"/>` + sicon('image', cx - side, shutY, 18);
  // retake
  s += `<circle cx="${cx + side}" cy="${shutY}" r="${compact ? 21 : 22}" fill="${SHEET}" stroke="${INK}" stroke-width="1.2"/>` + sicon('retake', cx + side, shutY, 18);
  // shutter
  const sr = compact ? 30 : 32;
  s += `<circle cx="${cx}" cy="${shutY}" r="${sr + 7}" fill="${SHEET}" stroke="${INK}" stroke-width="1.5"/>`;
  if (mode === 'countdown') {
    s += `<circle cx="${cx}" cy="${shutY}" r="${sr}" fill="${SHEET}" stroke="${ACC}" stroke-width="2.5"/><rect x="${cx - 9}" y="${shutY - 9}" width="18" height="18" rx="2" fill="${INK}"/>`;
  } else {
    s += `<circle cx="${cx}" cy="${shutY}" r="${sr}" fill="${mode === 'drop' ? '#e9eded' : ACC}" stroke="${mode === 'drop' ? MID : 'none'}" stroke-width=".8"/>`;
  }
  // centre construction cross through the shutter
  s += L(cx - sr - 18, shutY, cx - sr - 10, shutY, 0.5, 0, CON) + L(cx + sr + 10, shutY, cx + sr + 18, shutY, 0.5, 0, CON);
  const lab = compact ? shutY + 34 : shutY + 52;
  if (!compact) {
    s += `<text x="${cx - side}" y="${lab - 10}" text-anchor="middle" class="plate">IMPORT</text>`;
    s += `<text x="${cx}" y="${lab}" text-anchor="middle" class="plate" ${mode === 'idle' ? `style="fill:${INK}"` : ''}>${mode === 'countdown' ? 'TAP TO STOP' : mode === 'drop' ? 'PRINTING' : 'SHOOT · SPACE'}</text>`;
    s += `<text x="${cx + side}" y="${lab - 10}" text-anchor="middle" class="plate">RETAKE</text>`;
  }

  // lower panel: louvres + engraved plate
  s += L(x + 9, panelY, x + W - 9, panelY, 0.6, 0, MID);
  if (!compact) {
    for (let i = 0; i < 4; i++) s += L(x + 28, panelY + 15 + i * 8, x + 96, panelY + 15 + i * 8, 0.8, 0);
    s += R(x + W - 186, panelY + 14, 160, 30, 0.7, 2);
    s += `<text x="${x + W - 106}" y="${panelY + 27}" text-anchor="middle" class="plate" style="fill:${INK}">4 PHOTOS · 3 S APART</text>`;
    s += `<text x="${x + W - 106}" y="${panelY + 38}" text-anchor="middle" class="plate">TAP A PHOTO TO RETAKE IT</text>`;
  }

  const geo = { cx, lensY, winX, winY, winW, winH, shutY, sr, bottom, floorY, shelfY, side, bodyY, panelY, signH };

  // delivery tower with the print slot
  if (tower) {
    const tx = x + W, ty = bodyY + 70;
    s += R(tx, ty, T, bottom - ty, 1.6, 4, SHEET);
    s += R(tx + 8, ty + 8, T - 16, bottom - ty - 16, 0.5, 2, null, MID);
    const slotY = ty + 46;
    s += `<text x="${tx + T / 2}" y="${ty + 26}" text-anchor="middle" class="plate" style="fill:${mode === 'drop' ? ACC : INK}">${mode === 'drop' ? 'PRINTING 1/2' : 'PRINTS'}</text>`;
    s += R(tx + 14, slotY - 6, T - 28, 15, 0.8, 2);
    s += `<rect x="${tx + 18}" y="${slotY - 2}" width="${T - 36}" height="7" fill="${INK}"/>`;
    // tray at the foot
    const trayY = bottom - 46;
    s += L(tx + 10, trayY, tx + T - 10, trayY, 1.3, 2);
    s += `<path d="M${tx + 10} ${trayY}l6 26h${T - 32}l6 -26" stroke="${INK}" stroke-width="1" fill="none"/>`;
    s += `<rect x="${tx + 16}" y="${trayY + 3}" width="${T - 32}" height="20" fill="url(#hatchL)"/>`;
    const sw = 78, sh = 232, sx = tx + (T - sw) / 2;
    geo.slot = { x: tx + T / 2, y: slotY + 2, sx, sw, sh, trayY, tx, T, ty };
    if (mode === 'drop') {
      // strip frozen halfway: top half still inside the slot
      const clipS = `slot${++uid}`;
      const visible = 122;
      const top = slotY + 2 + visible - sh;
      s += `<clipPath id="${clipS}"><rect x="${sx - 10}" y="${slotY + 3}" width="${sw + 20}" height="${sh}"/></clipPath>`;
      // phantom of where it comes to rest
      s += `<rect x="${sx}" y="${slotY + 2}" width="${sw}" height="${sh}" fill="none" stroke="${ACC}" stroke-width=".9" stroke-dasharray="10 3 2 3"/>`;
      s += `<g clip-path="url(#${clipS})">${card({ layout: 'classic', paper: 'white', look: 'warm', frame: 'hairline', caption: 'Jess &amp; Sam' }, sx, top, sw, sh, { sw: 1.1 }).s}</g>`;
      // motion marks beside the strip
      for (let i = 0; i < 4; i++) s += L(sx - 9, slotY + 16 + i * 26, sx - 9, slotY + 32 + i * 26, 1, 0, ACC);
      geo.stripTop = top; geo.visible = visible;
    } else if (mode === 'idle' || mode === 'countdown') {
      s += `<rect x="${sx}" y="${slotY + 2}" width="${sw}" height="${sh}" fill="none" stroke="${CON}" stroke-width=".7" stroke-dasharray="10 3 2 3"/>`;
    }
  } else {
    // compact: the slot sits low in the cabinet front
    const slotY = panelY + 14;
    s += R(cx - 46, slotY - 5, 92, 13, 0.8, 2);
    s += `<rect x="${cx - 42}" y="${slotY - 1}" width="84" height="6" fill="${INK}"/>`;
    geo.slot = { x: cx, y: slotY + 2 };
  }
  return { s, geo };
}

// ── page shell ───────────────────────────────────────────
function sheetBorder(W, H, compact = false) {
  // drawing-sheet border with grid references
  const m = compact ? 6 : 12, n = compact ? 0 : 8;
  let s = `<rect x="${m}" y="${m}" width="${W - m * 2}" height="${H - m * 2}" fill="none" stroke="${INK}" stroke-width="1.1"/>`;
  if (!compact) {
    s += `<rect x="${m + 8}" y="${m + 8}" width="${W - m * 2 - 16}" height="${H - m * 2 - 16}" fill="none" stroke="${INK}" stroke-width=".5"/>`;
    const cols = 10, rows = 5;
    for (let i = 0; i <= cols; i++) {
      const xx = m + 8 + ((W - m * 2 - 16) / cols) * i;
      if (i > 0 && i < cols) s += L(xx, m, xx, m + 8, 0.5, 0) + L(xx, H - m - 8, xx, H - m, 0.5, 0);
      if (i < cols) {
        const mx = xx + (W - m * 2 - 16) / cols / 2;
        s += `<text x="${mx}" y="${m + 6.5}" class="ref" text-anchor="middle">${i + 1}</text><text x="${mx}" y="${H - m - 1.5}" class="ref" text-anchor="middle">${i + 1}</text>`;
      }
    }
    for (let i = 0; i <= rows; i++) {
      const yy = m + 8 + ((H - m * 2 - 16) / rows) * i;
      if (i > 0 && i < rows) s += L(m, yy, m + 8, yy, 0.5, 0) + L(W - m - 8, yy, W - m, yy, 0.5, 0);
      if (i < rows) {
        const my = yy + (H - m * 2 - 16) / rows / 2 + 3;
        s += `<text x="${m + 4}" y="${my}" class="ref" text-anchor="middle">${'ABCDE'[i]}</text><text x="${W - m - 4}" y="${my}" class="ref" text-anchor="middle">${'ABCDE'[i]}</text>`;
      }
    }
  }
  return s;
}

function page({ title, W, H, body, cls = '' }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=${W},initial-scale=1">
<title>${title} · Selfie Studio concept A</title>
<link rel="stylesheet" href="a.css">
</head><body class="${cls}" style="width:${W}px;height:${H}px">
${DEFS}
${body}
</body></html>`;
}

function header(sheetLabel) {
  return `<header class="bar">
  <a class="logo" href="https://storitellah.com">${LOGO}<b>Selfie Studio</b><span>by Storitellah</span></a>
  <div class="sheetlabel">${sheetLabel}</div>
  <nav class="links"><a href="#faq">FAQ</a><a href="#privacy">Privacy</a><a href="#support">Support</a><a class="iconlink" href="https://instagram.com/storitellah" aria-label="Instagram">${icon('instagram', 18)}</a></nav>
</header>`;
}

function titleBlock({ printer = 'Ready', printerName = 'Canon SELPHY CP1500', copies = 2, sheet = 'A-01', view = 'Guest view', busy = false }) {
  return `<div class="tblock">
  <div class="tb-cell tb-printer"><label>PRINTER</label><div class="chip">${icon('printer', 15)}<span class="dot ${busy ? 'busy' : ''}"></span><b>${printer}</b><em>${printerName} · Wi-Fi</em></div></div>
  <div class="tb-cell"><label>COPIES</label><div class="stepper"><button aria-label="Fewer">${icon('minus', 13)}</button><b>${copies}</b><button aria-label="More">${icon('plus', 13)}</button></div></div>
  <div class="tb-cell"><label>SHEET</label><b>${sheet}</b><em>${view}</em></div>
  <div class="tb-cell"><label>DATE</label><b>27.12.2026</b><em>Auto-print on</em></div>
</div>`;
}

// guest style picker (left column)
const GUEST_STYLES = [
  { name: 'Classic Wedding', sub: 'Classic strip', spec: { layout: 'classic', paper: 'white', look: '', frame: 'hairline', caption: 'Mr &amp; Mrs' } },
  { name: 'Gold Reception', sub: 'Grid card', spec: { layout: 'grid', paper: 'black', look: 'warm', frame: 'gold', caption: 'The reception' } },
  { name: 'Birthday Bash', sub: 'Classic strip', spec: { layout: 'classic', paper: 'butter', look: 'pop', caption: 'Make a wish' } },
  { name: 'Ink &amp; Ivory', sub: 'Classic strip', spec: { layout: 'classic', paper: 'white', look: 'mono', frame: 'double', caption: 'Two hearts' } },
  { name: 'Wedding on Film', sub: 'Film strip', spec: { layout: 'film', paper: 'black', look: 'fade', caption: 'Reel one', who: 'sitter2' } },
  { name: 'Disco Night', sub: 'Six-pack', spec: { layout: 'six', paper: 'lilac', look: 'neon', frame: 'neon', caption: 'Boogie nights' } },
];
function guestColumn(locked = false) {
  const tiles = GUEST_STYLES.map((t, i) => `<button class="gtile ${i === 0 ? 'on' : ''}">
    <span class="gthumb">${cardSvg(t.spec, 108, 92)}</span>
    <span class="gname">${t.name}</span><span class="gsub">${t.sub}</span>
    ${i === 0 ? `<i class="sel">${icon('check', 11)}</i>` : ''}
  </button>`).join('');
  return `<aside class="guest ${locked ? 'locked' : ''}">
  <div class="colhead"><span class="no">4</span><b>Style</b><em>6 picks from 108</em></div>
  <div class="gtiles">${tiles}</div>
  <label class="field"><span>CAPTION</span><input value="Jess &amp; Sam · 27.12" ${locked ? 'disabled' : ''}></label>
  <button class="hostbtn">${icon('sliders', 17)}<span><b>Host settings</b><em>Templates, looks, frames, stickers, layout, setup</em></span></button>
  ${locked ? `<div class="lockline">${icon('lock', 12)} Locked while shooting</div>` : ''}
</aside>`;
}

function rollThumbs(newSlot = false) {
  const specs = [
    { layout: 'classic', paper: 'white', frame: 'hairline', caption: 'Mr &amp; Mrs' },
    { layout: 'grid', paper: 'black', look: 'warm', frame: 'gold', caption: 'The reception' },
    { layout: 'classic', paper: 'butter', look: 'pop', caption: 'Make a wish' },
    { layout: 'classic', paper: 'white', look: 'mono', frame: 'double' },
    { layout: 'six', paper: 'lilac', look: 'neon', frame: 'neon' },
    { layout: 'grid', paper: 'mint', look: 'fade', who: 'sitter2' },
  ];
  let out = '';
  if (newSlot) out += `<span class="rthumb new"><i></i><em>07</em></span>`;
  out += specs.slice(0, newSlot ? 5 : 6).map((sp, i) => `<span class="rthumb ${!newSlot && i === 0 ? 'on' : ''}">${cardSvg(sp, 48, 72)}<em>${String((newSlot ? 6 : 6) - i).padStart(2, '0')}</em></span>`).join('');
  return out;
}

// ── shared desktop composition ───────────────────────────
const DW = 1512, DH = 860;
const BX = 420, BY = 104, BWID = 404, WINH = 384;

function deskBooth(mode) {
  const { s, geo } = booth({ x: BX, y: BY, W: BWID, winH: WINH, mode, tower: true });
  let d = '';
  // construction: centre line, overall dimensions
  d += CL(geo.cx, BY - 24, geo.floorY + 18);
  d += dimH(BX, BX + BWID, BY - 22, '860', BY - 10);
  d += dimH(BX + BWID, BX + BWID + 120, geo.bodyY + 54, '240', geo.bodyY + 68);
  d += dimV(BX - 34, BY - 9, geo.floorY, '1 980', BX - 10);
  d += dimV(BX - 16, geo.winY, geo.winY + geo.winH, '420', geo.winX - 10);
  return { s: d + s, geo };
}

// ── screen 1: idle ───────────────────────────────────────
function screen1() {
  const { s, geo } = deskBooth('idle');
  let call = '';
  call += balloon(1, geo.cx + 8, geo.lensY, 972, geo.lensY - 22, 'LENS|Look here at zero');
  call += balloon(2, geo.cx + geo.sr * 0.72, geo.shutY - geo.sr * 0.72, 972, geo.shutY - 62, 'SHOOT|Space bar or tap', 'start', true);
  call += balloon(3, geo.slot.x + 30, geo.slot.y, 972, geo.slot.y + 66, 'PRINT SLOT|Your strip drops here');
  const body = `
<div class="grid-bg"></div>
<svg class="draw" width="${DW}" height="${DH}" viewBox="0 0 ${DW} ${DH}">${sheetBorder(DW, DH)}${s}${call}
  <text x="${geo.cx + 50}" y="${geo.floorY + 30}" text-anchor="middle" class="viewtitle">FRONT ELEVATION</text>
  <text x="${geo.cx + 50}" y="${geo.floorY + 42}" text-anchor="middle" class="note2">Camera live · waiting for you</text>
</svg>
${header('SHEET A-01 · FRONT ELEVATION · GUEST VIEW')}
${guestColumn()}
<aside class="out">
  <div class="colhead"><span class="no">5</span><b>Last strip</b><em>14:32 · printed ×2</em></div>
  <div class="laststrip">
    <div class="cardwrap">${cardSvg({ layout: 'classic', paper: 'white', frame: 'hairline', caption: 'Mr &amp; Mrs' }, 128, 362, { shadow: true, sw: 1 })}</div>
    <div class="spec">
      <dl>
        <dt>LAYOUT</dt><dd>Classic strip</dd>
        <dt>PAPER</dt><dd>White</dd>
        <dt>LOOK</dt><dd>Portrait</dd>
        <dt>FRAME</dt><dd>Hairline</dd>
        <dt>CAPTION</dt><dd>Mr &amp; Mrs</dd>
      </dl>
      <div class="actions">
        <button class="btn solid">${icon('share', 16)}Share</button>
        <button class="btn">${icon('save', 16)}Save</button>
        <button class="btn">${icon('printer', 16)}Print again</button>
      </div>
    </div>
  </div>
  <div class="roll">
    <div class="rollhead"><b>Film roll</b><span class="count">6</span><a>Download all</a><a>Clear</a></div>
    <div class="rthumbs">${rollThumbs()}</div>
  </div>
  ${titleBlock({})}
</aside>`;
  return page({ title: 'Idle', W: DW, H: DH, body });
}

// ── screen 2: countdown, shot 2 of 4 ─────────────────────
function screen2() {
  const { s, geo } = deskBooth('countdown');
  let call = '';
  call += balloon(1, geo.cx + 8, geo.lensY, 972, geo.lensY - 22, 'LENS|Look here now', 'start', true);
  call += balloon(2, geo.cx + geo.sr * 0.72, geo.shutY - geo.sr * 0.72, 972, geo.shutY - 62, 'STOP|Tap to cancel');
  call += balloon(3, geo.slot.x + 30, geo.slot.y, 972, geo.slot.y + 66, 'PRINT SLOT|After photo 04');
  const shots = [0, 1, 2, 3].map((i) => {
    const state = i === 0 ? 'done' : i === 1 ? 'now' : 'next';
    const thumb = i === 0 ? `<svg width="76" height="57" viewBox="0 0 76 57"><clipPath id="sc${i}"><rect width="76" height="57"/></clipPath><g clip-path="url(#sc${i})"><use href="#sitter" x="-4" y="2" width="84" height="60"/></g></svg>` : '';
    return `<li class="shot ${state}"><span class="sno">0${i + 1}</span><span class="sframe">${thumb}${state === 'now' ? '<b>2</b>' : ''}</span><span class="sstate">${state === 'done' ? `${icon('check', 12)} Taken · 0:00` : state === 'now' ? 'Counting · 2 s' : `In ${i === 2 ? 6 : 9} s`}</span></li>`;
  }).join('');
  const body = `
<div class="grid-bg"></div>
<svg class="draw" width="${DW}" height="${DH}" viewBox="0 0 ${DW} ${DH}">${sheetBorder(DW, DH)}${s}${call}
  <text x="${geo.cx + 50}" y="${geo.floorY + 30}" text-anchor="middle" class="viewtitle">FRONT ELEVATION</text>
  <text x="${geo.cx + 50}" y="${geo.floorY + 42}" text-anchor="middle" class="note2">Shooting · shot 2 of 4</text>
</svg>
${header('SHEET A-02 · FRONT ELEVATION · SHOOTING')}
${guestColumn(true)}
<aside class="out">
  <div class="colhead"><span class="no">5</span><b>Shot schedule</b><em>4 photos · 3 s apart</em></div>
  <ol class="shots">${shots}</ol>
  <div class="schednote">The strip is printed and dropped from the slot once photo 04 is taken. Nothing to press.</div>
  <div class="roll">
    <div class="rollhead"><b>Film roll</b><span class="count">6</span><a>Download all</a><a>Clear</a></div>
    <div class="rthumbs">${rollThumbs()}</div>
  </div>
  ${titleBlock({ sheet: 'A-02', view: 'Shooting' })}
</aside>`;
  return page({ title: 'Countdown', W: DW, H: DH, body });
}

// ── screen 3: the strip drop ─────────────────────────────
function screen3() {
  const { s, geo } = deskBooth('drop');
  const sl = geo.slot;
  let call = '';
  // travel dimension beside the strip
  const dx = sl.tx + sl.T + 20;
  call += dimV(dx, sl.y, sl.y + sl.sh, 'TRAVEL 232', sl.tx + sl.T);
  call += `<path d="M${dx + 12} ${sl.y + 40}v${geo.visible - 30}" stroke="${ACC}" stroke-width="1.4" marker-end="url(#arr)"/>`;
  call += balloon(3, sl.sx + sl.sw, sl.y + geo.visible - 14, 1000, sl.y + 166, 'YOUR STRIP|Halfway out', 'start', true);
  call += `<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M2 1 9 5 2 9" fill="none" stroke="${ACC}" stroke-width="1.6"/></marker></defs>`;
  // the path the strip takes next, into the Prints column
  call += `<path d="M${sl.sx + sl.sw / 2} ${sl.y + sl.sh + 8}C${sl.sx + 40} ${sl.y + sl.sh + 90} 1120 ${sl.y + sl.sh + 60} 1236 ${sl.y + 150}" stroke="${ACC}" stroke-width="1" stroke-dasharray="10 3 2 3" marker-end="url(#arr)"/>`;
  call += `<text x="934" y="${sl.y + sl.sh + 24}" class="note2" style="fill:${ACC}">then slides here, 0.6 s</text>`;
  // design note, clearly marked as annotation, not UI
  const note = `<g class="designnote">
    <rect x="1022" y="${geo.bodyY + 4}" width="${0}" height="0"/>
  </g>`;
  const body = `
<div class="grid-bg"></div>
<svg class="draw" width="${DW}" height="${DH}" viewBox="0 0 ${DW} ${DH}">${sheetBorder(DW, DH)}${s}${call}${note}
  <text x="${geo.cx + 50}" y="${geo.floorY + 30}" text-anchor="middle" class="viewtitle">FRONT ELEVATION</text>
  <text x="${geo.cx + 50}" y="${geo.floorY + 42}" text-anchor="middle" class="note2">Printing · the strip is on its way out</text>
</svg>
${header('SHEET A-03 · FRONT ELEVATION · PRINTING')}
${guestColumn(true)}
<div class="motion-note">
  <div class="mn-tag">DESIGN NOTE · MOTION (NOT UI)</div>
  <p>Frozen at 0.9 s of 1.8 s. After photo 04 the slot opens and the strip feeds down in four short steps, one per photo, like a printer head advancing (0.45 s each, ease-out, no bounce). The dashed outline is where it stops, hanging from the slot. It stays 2 s so the group can watch it, then slides right along the dashed path into the Prints column and lands in the film roll as card 07.</p>
</div>
<aside class="out">
  <div class="colhead"><span class="no">5</span><b>Printing</b><em>Copy 1 of 2</em></div>
  <div class="landing">
    <svg width="340" height="378" viewBox="0 0 340 378">
      <rect x="106" y="8" width="128" height="362" fill="none" stroke="${CON}" stroke-width="1" stroke-dasharray="10 3 2 3"/>
      <text x="170" y="170" text-anchor="middle" class="note">LANDS HERE</text>
      <text x="170" y="184" text-anchor="middle" class="note2">after the drop</text>
      <text x="170" y="210" text-anchor="middle" class="note2">Share · Save · Print again</text>
    </svg>
  </div>
  <div class="roll">
    <div class="rollhead"><b>Film roll</b><span class="count">6 + 1</span><a>Download all</a><a>Clear</a></div>
    <div class="rthumbs">${rollThumbs(true)}</div>
  </div>
  ${titleBlock({ printer: 'Printing 1 of 2', busy: true, sheet: 'A-03', view: 'Printing' })}
</aside>`;
  return page({ title: 'Strip drop', W: DW, H: DH, body });
}

// ── screen 4: host sheet ─────────────────────────────────
const WEDDINGS = [
  ['Classic Wedding', 'Classic strip · Portrait', { layout: 'classic', paper: 'white', frame: 'hairline', caption: 'Mr &amp; Mrs' }],
  ['Gold Reception', 'Grid card · Golden Hour', { layout: 'grid', paper: 'black', look: 'warm', frame: 'gold', caption: 'Forever starts today' }],
  ['Garden Wedding', 'Trio strip · Morning', { layout: 'trio', paper: 'mint', look: 'fade', frame: 'arch', caption: 'In bloom' }],
  ['Wedding on Film', 'Film strip · Faded Glow', { layout: 'film', paper: 'black', look: 'fade', caption: 'Our wedding day', who: 'sitter2' }],
  ['Gatsby Wedding', 'Portrait card · Silver Screen', { layout: 'portrait', paper: 'black', look: 'mono', frame: 'gold', caption: 'A night to remember' }],
  ['Cameo Portrait', 'Portrait card · Glamour Glow', { layout: 'portrait', paper: 'vintage', look: 'warm', frame: 'cameo', caption: 'With love', who: 'sitter2' }],
  ['Ink &amp; Ivory', 'Classic strip · B&amp;W Contrast', { layout: 'classic', paper: 'white', look: 'mono', frame: 'double', caption: 'Two hearts' }],
  ['Blush Vows', 'Six-pack · Rose Light', { layout: 'six', paper: 'blush', look: 'rose', frame: 'rounded', caption: 'I do' }],
  ['She Said Yes', 'Grid card · Pop', { layout: 'grid', paper: 'blush', look: 'pop', caption: 'Engaged', who: 'sitter2' }],
  ['Anniversary', 'Square print · Golden Hour', { layout: 'square', paper: 'cherry', look: 'warm', frame: 'instant', caption: 'Still you' }],
  ['Rehearsal Dinner', 'Duo strip · Window Light', { layout: 'duo', paper: 'navy', frame: 'hairline', caption: 'The night before' }],
  ['Bachelorette', 'Classic strip · Neon Night', { layout: 'classic', paper: 'cherry', look: 'neon', frame: 'neon', caption: 'Bride squad' }],
];
function screen4() {
  // booth drawn smaller on the left, host sheet on the right
  const sc = 0.7;
  const { s, geo } = booth({ x: 0, y: 0, W: BWID, winH: WINH, mode: 'idle', tower: true });
  const ox = 74, oy = 130;
  let d = `<g transform="translate(${ox} ${oy}) scale(${sc})">${CL(geo.cx, -24, geo.floorY + 18)}${dimH(0, BWID, -22, '860', -10)}${dimV(-34, -9, geo.floorY, '1 980', -10)}${s}</g>`;
  d += `<text x="${ox + (geo.cx + 50) * sc}" y="${oy + geo.floorY * sc + 30}" text-anchor="middle" class="viewtitle">FRONT ELEVATION · SCALE 7:10</text>`;
  d += `<text x="${ox + (geo.cx + 50) * sc}" y="${oy + geo.floorY * sc + 42}" text-anchor="middle" class="note2">Camera stays live while you set up</text>`;

  const tabs = [
    ['grid', 'Templates', '108', true],
    ['layout', 'Layout', '9'],
    ['paper', 'Paper &amp; caption', '13'],
    ['look', 'Look', '50'],
    ['frame', 'Frame', '22'],
    ['sticker', 'Stickers', '42'],
    ['camera', 'Setup', ''],
    ['printer', 'Printing', ''],
  ].map(([ic, name, n, on]) => `<button class="htab ${on ? 'on' : ''}">${icon(ic, 17)}<span>${name}</span>${n ? `<em>${n}</em>` : ''}</button>`).join('');
  const chips = [['All', 108], ['Weddings', 12, 1], ['Parties', 16], ['Corporate &amp; brand', 12], ['Editorial', 12], ['Classic booth', 14], ['Seasonal', 16], ['Kids &amp; family', 10], ['Minimal', 10]]
    .map(([n, c, on]) => `<button class="chipf ${on ? 'on' : ''}">${n}<em>${c}</em></button>`).join('');
  const pinned = [0, 1, 3, 6];
  const tiles = WEDDINGS.map(([n, sub, spec], i) => `<button class="ttile ${i === 1 ? 'on' : ''}">
      <span class="tthumb">${cardSvg(spec, 112, 158)}</span>
      <span class="tname">${n}</span><span class="tsub">${sub.split(' · ')[0]}</span><span class="tsub">${sub.split(' · ')[1]}</span>
      ${pinned.includes(i) ? `<span class="pin">${icon('heart', 10)}GUESTS</span>` : ''}
      ${i === 1 ? `<i class="sel">${icon('check', 11)}</i>` : ''}
    </button>`).join('');
  const body = `
<div class="grid-bg"></div>
<svg class="draw" width="${DW}" height="${DH}" viewBox="0 0 ${DW} ${DH}">${sheetBorder(DW, DH)}${d}</svg>
${header('SHEET H-01 · HOST SETTINGS')}
<section class="host">
  <div class="hosthead">
    <div><span class="no">H</span><b>Host settings</b><em>Guests don't see this sheet. Your choices stay on this device.</em></div>
    <button class="btn solid">${icon('check', 16)}Done, back to the booth</button>
  </div>
  <div class="hostbody">
    <nav class="htabs">${tabs}
      <div class="htabfoot">Guests pick from the six styles you pin here.</div>
    </nav>
    <div class="hpanel">
      <div class="hrow">
        <label class="search">${icon('search', 15)}<input value="" placeholder="Search 108 templates"></label>
        <div class="chips">${chips}</div>
      </div>
      <div class="ttiles">${tiles}</div>
      <div class="specline">
        <span><label>SELECTED</label><b>Gold Reception</b></span>
        <span><label>LAYOUT</label>Grid card</span>
        <span><label>PAPER</label>Black</span>
        <span><label>LOOK</label>Golden Hour</span>
        <span><label>FRAME</label>Gold leaf</span>
        <span><label>CAPTION</label>Forever starts today</span>
        <button class="btn small">${icon("check", 14)}Pinned for guests · 6 of 6</button>
      </div>
    </div>
  </div>
</section>`;
  return page({ title: 'Host settings', W: DW, H: DH, body });
}

// ── screen 5: phone ──────────────────────────────────────
function screen5() {
  const PW = 393, PH = 852;
  const bw = 333, bx = (PW - bw) / 2;
  const { s, geo } = booth({ x: bx, y: 68, W: bw, winH: 356, mode: 'idle', tower: false, compact: true });
  let d = CL(geo.cx, 56, geo.floorY + 10) + s;
  d += dimV(bx - 12, 70 - 9, geo.floorY, '1 980', bx - 3);
  const styles = GUEST_STYLES.map((t, i) => `<button class="ptile ${i === 0 ? 'on' : ''}"><span>${cardSvg(t.spec, 58, 58)}</span><em>${t.name.replace('Classic ', '').replace(' Reception', '').replace('Wedding on ', '').replace(' Night', '').replace(' Bash', '')}</em>${i === 0 ? `<i class="sel">${icon('check', 9)}</i>` : ''}</button>`).join('');
  const body = `
<div class="grid-bg"></div>
<svg class="draw" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}">${sheetBorder(PW, PH, true)}${d}
<text x="${geo.cx}" y="${geo.shutY + 50}" text-anchor="middle" class="plate" style="fill:${INK}">TAP TO SHOOT · 4 PHOTOS</text>
</svg>
<header class="pbar">
  <a class="logo" href="https://storitellah.com">${LOGO}<b>Selfie Studio</b></a>
  <span class="pchip"><span class="dot"></span>${icon('printer', 14)}Ready ×2</span>
  <a class="iconlink" href="#faq" aria-label="FAQ">${icon('info', 18)}</a>
  <a class="iconlink" href="https://instagram.com/storitellah" aria-label="Instagram">${icon('instagram', 18)}</a>
</header>
<section class="pstyle">
  <div class="pshead"><b>Style</b><em>Classic Wedding</em><span>Swipe for more</span></div>
  <div class="ptiles">${styles}</div>
</section>
<nav class="pfoot">
  <button class="pf">${cardSvg({ layout: 'classic', paper: 'white', frame: 'hairline' }, 20, 42)}<span>Roll · 6</span></button>
  <button class="pf">${icon('share', 17)}<span>Share</span></button>
  <button class="pf">${icon('sliders', 17)}<span>Host</span></button>
</nav>`;
  return page({ title: 'Phone', W: PW, H: PH, body, cls: 'phone' });
}

const screens = { '1-idle': screen1, '2-countdown': screen2, '3-strip-drop': screen3, '4-host': screen4, '5-phone': screen5 };
for (const [name, fn] of Object.entries(screens)) writeFileSync(join(OUT, `${name}.html`), fn());
console.log('built', Object.keys(screens).join(', '));
