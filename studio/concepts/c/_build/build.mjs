// Concept C, "Night kiosk": builds the five static screens and style.css.
// Run: node studio/concepts/c/_build/build.mjs
// Output is plain HTML + CSS + inline SVG. The chalk strokes are generated
// here with a seeded wobble (same idea as public/js/sketch.js) so the files
// themselves contain no script.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');

// ───────────────────────────────── chalk strokes
function rng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
let R = rng(11);
const f = (n) => n.toFixed(1);
function wob(x1, y1, x2, y2, rough = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const off = Math.min(len * 0.014, 2.8) * rough;
  const j = () => (R() - 0.5) * 2 * off;
  const t = 0.35 + R() * 0.3;
  return `M${f(x1 + j() * 0.5)} ${f(y1 + j() * 0.5)}Q${f(x1 + (x2 - x1) * t + j())} ${f(y1 + (y2 - y1) * t + j())} ${f(x2 + j() * 0.5)} ${f(y2 + j() * 0.5)}`;
}
const L = (x1, y1, x2, y2, r) => wob(x1, y1, x2, y2, r) + wob(x1, y1, x2, y2, r);
const RC = (x, y, w, h, r) => L(x, y, x + w, y, r) + L(x + w, y, x + w, y + h, r) + L(x + w, y + h, x, y + h, r) + L(x, y + h, x, y, r);
const box = (x, y, w, h) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
const P = (d, cls, extra = '') => `<path class="${cls}" d="${d}" ${extra}/>`;

// ───────────────────────────────── icons (lucide-style, 24 grid, 1.6 stroke)
const IC = {
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  retake: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
  instagram: '<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>',
  printer: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  layout: '<rect width="7" height="18" x="3" y="3" rx="1"/><rect width="7" height="8" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/>',
  sticker: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
  type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
  setup: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  stop: '<rect width="12" height="12" x="6" y="6" rx="1.5"/>',
  look: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z"/>',
  frame: '<rect width="18" height="18" x="3" y="3" rx="1"/><rect width="10" height="10" x="7" y="7"/>',
  paper: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
};
const icon = (n, s = 18, cls = '') => `<svg class="ic ${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

// ───────────────────────────────── stand-in portraits (illustrated, no photos)
function person({ cx, s, skin, hair, top, style }) {
  const H = 125;
  const k = 1.25 * s;
  const hy = H * 0.45;
  let o = `<path d="M${f(cx - 36 * k)} ${H + 2}C${f(cx - 34 * k)} ${f(hy + 34 * k)} ${f(cx - 16 * k)} ${f(hy + 26 * k)} ${f(cx)} ${f(hy + 26 * k)}C${f(cx + 16 * k)} ${f(hy + 26 * k)} ${f(cx + 34 * k)} ${f(hy + 34 * k)} ${f(cx + 36 * k)} ${H + 2}Z" fill="${top}"/>`;
  o += `<path d="M${f(cx - 36 * k)} ${H + 2}C${f(cx - 34 * k)} ${f(hy + 34 * k)} ${f(cx - 16 * k)} ${f(hy + 26 * k)} ${f(cx)} ${f(hy + 26 * k)}C${f(cx + 16 * k)} ${f(hy + 26 * k)} ${f(cx + 34 * k)} ${f(hy + 34 * k)} ${f(cx + 36 * k)} ${H + 2}Z" fill="url(#shade)"/>`;
  o += `<rect x="${f(cx - 6.5 * k)}" y="${f(hy + 8 * k)}" width="${f(13 * k)}" height="${f(20 * k)}" rx="${f(4 * k)}" fill="${skin}"/>`;
  o += `<rect x="${f(cx - 6.5 * k)}" y="${f(hy + 8 * k)}" width="${f(13 * k)}" height="${f(9 * k)}" fill="rgba(0,0,0,.18)"/>`;
  if (style === 'long') o += `<path d="M${f(cx - 16 * k)} ${f(hy - 4 * k)}Q${f(cx - 19 * k)} ${f(hy + 22 * k)} ${f(cx - 12 * k)} ${f(hy + 30 * k)}L${f(cx + 12 * k)} ${f(hy + 30 * k)}Q${f(cx + 19 * k)} ${f(hy + 22 * k)} ${f(cx + 16 * k)} ${f(hy - 4 * k)}Z" fill="${hair}"/>`;
  o += `<ellipse cx="${f(cx)}" cy="${f(hy)}" rx="${f(14 * k)}" ry="${f(17 * k)}" fill="${skin}"/>`;
  o += `<ellipse cx="${f(cx + 5 * k)}" cy="${f(hy + 2.5 * k)}" rx="${f(8.5 * k)}" ry="${f(14 * k)}" fill="rgba(0,0,0,.08)"/>`;
  if (style === 'curl') {
    for (const [dx, dy, r] of [[-11, -10, 7], [-4, -15, 7.5], [5, -15, 7.5], [12, -10, 7], [-14, -2, 5], [14, -2, 5]]) o += `<circle cx="${f(cx + dx * k)}" cy="${f(hy + dy * k)}" r="${f(r * k)}" fill="${hair}"/>`;
  } else if (style === 'bun') {
    o += `<circle cx="${f(cx)}" cy="${f(hy - 21 * k)}" r="${f(7 * k)}" fill="${hair}"/>`;
    o += `<path d="M${f(cx - 14.5 * k)} ${f(hy - 2 * k)}Q${f(cx - 15 * k)} ${f(hy - 18 * k)} ${f(cx)} ${f(hy - 18 * k)}Q${f(cx + 15 * k)} ${f(hy - 18 * k)} ${f(cx + 14.5 * k)} ${f(hy - 2 * k)}Q${f(cx)} ${f(hy - 12 * k)} ${f(cx - 14.5 * k)} ${f(hy - 2 * k)}Z" fill="${hair}"/>`;
  } else {
    o += `<path d="M${f(cx - 15 * k)} ${f(hy)}Q${f(cx - 16 * k)} ${f(hy - 19 * k)} ${f(cx)} ${f(hy - 19 * k)}Q${f(cx + 16 * k)} ${f(hy - 19 * k)} ${f(cx + 15 * k)} ${f(hy)}Q${f(cx + 6 * k)} ${f(hy - 10 * k)} ${f(cx - 15 * k)} ${f(hy)}Z" fill="${hair}"/>`;
  }
  return o;
}
const SCENES = {
  p1: { bg: ['#e4d6c2', '#9c876d'], people: [{ cx: 50, s: 1.04, skin: '#c58c62', hair: '#2a1c14', top: '#f1ece4', style: 'bun' }] },
  p2: { bg: ['#c9d3d8', '#6d7d87'], people: [{ cx: 34, s: 0.9, skin: '#e2b896', hair: '#5a3a22', top: '#b9a48a', style: 'long' }, { cx: 67, s: 0.96, skin: '#5e3c26', hair: '#141010', top: '#1f2124', style: 'short' }] },
  p3: { bg: ['#d9cfc4', '#8c7f73'], people: [{ cx: 50, s: 1, skin: '#8a5a3c', hair: '#1b1411', top: '#2f3b4c', style: 'curl' }] },
  p4: { bg: ['#d1d9cf', '#73806f'], people: [{ cx: 38, s: 0.94, skin: '#7b4b2d', hair: '#120d09', top: '#d8cdbd', style: 'bun' }, { cx: 65, s: 0.98, skin: '#d8a274', hair: '#4b2d18', top: '#26324a', style: 'short' }] },
};
function defs() {
  let o = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="shade" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
  <filter id="chalk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="d"/><feComposite in="d" in2="n" operator="in" result="g"/><feBlend in="d" in2="g" mode="multiply"/></filter>`;
  for (const [id, sc] of Object.entries(SCENES)) {
    o += `<radialGradient id="bg-${id}" cx=".45" cy=".35" r=".85"><stop offset="0" stop-color="${sc.bg[0]}"/><stop offset="1" stop-color="${sc.bg[1]}"/></radialGradient>`;
    o += `<symbol id="${id}" viewBox="0 0 100 125"><rect width="100" height="125" fill="url(#bg-${id})"/>${sc.people.map(person).join('')}</symbol>`;
  }
  return o + '</defs></svg>';
}
// a portrait placed in any rect, cropped like a photo
const pic = (id, x, y, w, h, look = '') => `<svg x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" class="${look ? 'lk-' + look : ''}"><use href="#${id}"/></svg>`;

// ───────────────────────────────── paper + cards
const PAPER = {
  black: ['#0b0b0c', '#f3ead7'], vintage: ['#ecdfc3', '#3b2a1c'], white: ['#ffffff', '#141414'], blush: ['#f7d9dc', '#5a2632'],
  butter: ['#fbe9a6', '#4a3a10'], mint: ['#cfeadb', '#1f4a37'], sky: ['#cfe6f5', '#1d3a57'], kraft: ['#c9a273', '#2e1f10'],
  cherry: ['#b3262d', '#fff1e2'], navy: ['#1c2a44', '#f2e6c9'], forest: ['#23412f', '#efe6cc'], lilac: ['#ddd2f0', '#3b2a5c'],
};
const LAYOUTS = {
  classic: { w: 100, h: 300, slots: [[8, 8, 84, 62], [8, 76, 84, 62], [8, 144, 84, 62], [8, 212, 84, 62]], cap: 290 },
  duo: { w: 100, h: 196, slots: [[8, 8, 84, 76], [8, 90, 84, 76]], cap: 185 },
  trio: { w: 100, h: 240, slots: [[8, 8, 84, 64], [8, 78, 84, 64], [8, 148, 84, 64]], cap: 229 },
  grid: { w: 100, h: 140, slots: [[6, 6, 42, 54], [52, 6, 42, 54], [6, 64, 42, 54], [52, 64, 42, 54]], cap: 132 },
  six: { w: 100, h: 140, slots: [[6, 6, 42, 36], [52, 6, 42, 36], [6, 46, 42, 36], [52, 46, 42, 36], [6, 86, 42, 36], [52, 86, 42, 36]], cap: 133 },
  portrait: { w: 100, h: 140, slots: [[8, 8, 84, 110]], cap: 131 },
  square: { w: 100, h: 116, slots: [[8, 8, 84, 84]], cap: 107 },
  film: { w: 160, h: 100, slots: [[8, 18, 46, 56], [57, 18, 46, 56], [106, 18, 46, 56]], cap: 89, film: true },
};
const LAYOUT_NAMES = { classic: 'Classic strip', duo: 'Duo strip', trio: 'Trio strip', grid: 'Grid card', six: 'Six-pack', portrait: 'Portrait card', square: 'Square print', film: 'Film strip' };
const ORDER = ['p1', 'p2', 'p3', 'p4', 'p1', 'p3'];
const FRAMEC = { gold: '#c9a45a', neon: '#ff8fb1', deco: '#c9a45a', hairline: null, double: null, instant: null };

/** A finished card as SVG. `w` is the rendered width in px. */
function card({ layout = 'classic', paper = 'white', look = '', frame = null, caption = '', date = '27 · 12 · 26', w = 60, scenes = ORDER, cls = '', fill = false }) {
  const Lr = LAYOUTS[layout];
  const [bg, ink] = PAPER[paper];
  const h = (w * Lr.h) / Lr.w;
  let o = `<svg class="card ${cls}" width="${f(w)}" height="${f(h)}" viewBox="0 0 ${Lr.w} ${Lr.h}"${fill ? ' preserveAspectRatio="xMidYMid meet"' : ''}><rect width="${Lr.w}" height="${Lr.h}" fill="${Lr.film ? '#0c0c0d' : bg}"/>`;
  if (Lr.film) for (let x = 6; x < Lr.w - 4; x += 9) o += `<rect x="${x}" y="5" width="5" height="6" rx="1" fill="#e9e3d6" opacity=".85"/><rect x="${x}" y="80" width="5" height="6" rx="1" fill="#e9e3d6" opacity=".85"/>`;
  Lr.slots.forEach(([x, y, sw, sh], i) => {
    o += pic(scenes[i % scenes.length], x, y, sw, sh, look);
    if (frame === 'arch') o += `<path fill-rule="evenodd" fill="${bg}" d="${box(x, y, sw, sh)}M${x} ${y + sh}V${y + sw / 2}A${sw / 2} ${sw / 2} 0 0 1 ${x + sw} ${y + sw / 2}V${y + sh}Z"/>`;
    if (frame === 'cameo') o += `<path fill-rule="evenodd" fill="${bg}" d="${box(x, y, sw, sh)}M${x + sw / 2} ${y + 4}a${sw / 2 - 6} ${sh / 2 - 4} 0 1 0 0.01 0Z"/><ellipse cx="${x + sw / 2}" cy="${y + sh / 2}" rx="${sw / 2 - 6}" ry="${sh / 2 - 4}" fill="none" stroke="#c9a45a" stroke-width="1.2"/>`;
    if (frame === 'rounded') o += `<path fill-rule="evenodd" fill="${bg}" d="${box(x, y, sw, sh)}M${x} ${y + 6}a6 6 0 0 1 6 -6h${sw - 12}a6 6 0 0 1 6 6v${sh - 12}a6 6 0 0 1 -6 6h${-(sw - 12)}a6 6 0 0 1 -6 -6Z"/>`;
    if (FRAMEC[frame]) o += `<rect x="${x + 2}" y="${y + 2}" width="${sw - 4}" height="${sh - 4}" fill="none" stroke="${FRAMEC[frame]}" stroke-width="1.4"/>`;
    if (frame === 'hairline' || frame === 'double') o += `<rect x="${x - 2.5}" y="${y - 2.5}" width="${sw + 5}" height="${sh + 5}" fill="none" stroke="${ink}" stroke-width=".5" opacity=".6"/>`;
    if (frame === 'double') o += `<rect x="${x + 2}" y="${y + 2}" width="${sw - 4}" height="${sh - 4}" fill="none" stroke="#fff" stroke-width=".6"/>`;
  });
  if (caption) o += `<text x="${Lr.w / 2}" y="${Lr.cap - (date ? 4 : 0)}" text-anchor="middle" class="cap" fill="${Lr.film ? '#e9e3d6' : ink}" font-size="${Lr.film ? 6 : 7.5}">${caption}</text>`;
  if (date) o += `<text x="${Lr.w / 2}" y="${Lr.cap + 5}" text-anchor="middle" class="capd" fill="${Lr.film ? '#e9e3d6' : ink}" font-size="4.6" opacity=".6">${date}</text>`;
  return o + '</svg>';
}

// ───────────────────────────────── the booth
/**
 * g: { x, y, w, h, tw, win:{x,y,w,h}, panelY, slotY, trayY, signH, compact, seed }
 * Returns SVG markup in page coordinates.
 */
function booth(g) {
  R = rng(g.seed || 7);
  const { x, y, w, h, tw, win, panelY, slotY, trayY, signH, compact } = g;
  const tx = x + w; // tower left
  const tTop = y + (compact ? 34 : 56);
  const bottom = y + h;
  const floor = bottom + (compact ? 9 : 13);
  const d = compact ? 5 : 9;
  let o = '';
  // floor + pool of light reflections are in CSS; here the drawn line
  o += P(L(x - (compact ? 40 : 300), floor, tx + tw + (compact ? 40 : 300), floor, 0.6), 'ch thin dim');
  // feet
  for (const fx of [x + 22, x + w - 44, tx + tw - 26]) o += `<rect x="${fx}" y="${bottom}" width="${compact ? 14 : 20}" height="${floor - bottom}" class="foot"/>`;
  // tower depth + body
  o += `<path class="depth" d="M${tx + tw} ${tTop + d}h${d}V${bottom + d}H${x + d}V${bottom}H${tx + tw}Z"/>`;
  o += P(L(tx + tw, tTop, tx + tw + d, tTop + d, 0.5) + L(tx + tw + d, tTop + d, tx + tw + d, bottom + d) + L(tx + tw + d, bottom + d, x + d, bottom + d), 'ch thin');
  o += `<path class="body" d="${box(tx, tTop, tw, bottom - tTop)}"/>` + P(RC(tx, tTop, tw, bottom - tTop), 'ch');
  // tower cap
  o += `<path class="cap" d="${box(tx - 2, tTop - 8, tw + 8, 8)}"/>` + P(RC(tx - 2, tTop - 8, tw + 8, 8, 0.5), 'ch thin');
  // main body
  o += `<path class="body" d="${box(x, y, w, h)}"/>` + P(RC(x, y, w, h), 'ch');
  // cornice
  o += `<path class="cap" d="${box(x - 10, y - 13, w + 20, 13)}"/>` + P(RC(x - 10, y - 13, w + 20, 13, 0.5), 'ch thin');
  o += P(L(x - 10, y - 4, x + w + 10, y - 4, 0.4), 'ch thin dim');
  // sign
  const sx = x + (compact ? 26 : 44), sw = w - (compact ? 52 : 88), sy = y + (compact ? 10 : 16);
  o += `<path class="sign" d="${box(sx, sy, sw, signH)}"/>` + P(RC(sx, sy, sw, signH, 0.6), 'ch thin');
  if (!compact) o += `<text x="${x + w / 2}" y="${sy + 17}" text-anchor="middle" class="sg-k">P H O T O S</text>`;
  o += `<text x="${x + w / 2}" y="${sy + (compact ? signH / 2 + 7 : signH - 13)}" text-anchor="middle" class="sg-t" font-size="${compact ? 19 : 27}">Selfie Studio</text>`;
  // sign bulbs (static, warm, small)
  if (!compact) for (let i = 0; i < 9; i++) o += `<circle cx="${sx + 14 + i * ((sw - 28) / 8)}" cy="${sy + signH + 8}" r="1.6" class="bulb"/>`;
  // window bezel
  const bz = compact ? 10 : 15;
  o += P(RC(win.x - bz, win.y - bz, win.w + bz * 2, win.h + bz * 2), 'ch');
  o += P(RC(win.x - 3, win.y - 3, win.w + 6, win.h + 6, 0.5), 'ch thin dim');
  for (const [cx, cy] of [[win.x - bz + 6, win.y - bz + 6], [win.x + win.w + bz - 6, win.y - bz + 6], [win.x - bz + 6, win.y + win.h + bz - 6], [win.x + win.w + bz - 6, win.y + win.h + bz - 6]]) o += `<circle cx="${cx}" cy="${cy}" r="${compact ? 1.4 : 2}" class="ch thin"/>`;
  // control panel + kick plate
  o += P(L(x, panelY, x + w, panelY, 0.6), 'ch thin');
  o += P(L(x + 8, panelY + 5, x + w - 8, panelY + 5, 0.4), 'ch thin faint');
  o += P(L(x, bottom - (compact ? 12 : 20), x + w, bottom - (compact ? 12 : 20), 0.5), 'ch thin dim');
  if (!compact) for (let i = 0; i < 6; i++) o += P(wob(x + 30 + i * 10, bottom - 14, x + 30 + i * 10, bottom - 6, 0.3), 'ch thin faint');
  // tower: vertical stencil, slot plate, tray
  const tcx = tx + tw / 2;
  if (!compact) o += `<text transform="translate(${tcx + 4} ${tTop + 26}) rotate(90)" class="stencil">4 PHOTOS · FREE</text>`;
  const pw = tw - (compact ? 12 : 26), px = tcx - pw / 2;
  o += P(RC(px, slotY - (compact ? 12 : 20), pw, compact ? 24 : 40, 0.5), 'ch thin');
  if (!compact) o += `<text x="${tcx}" y="${slotY - 28}" text-anchor="middle" class="tlabel">PRINTS</text>`;
  const slw = pw - (compact ? 8 : 12);
  o += `<rect x="${tcx - slw / 2}" y="${slotY - 3}" width="${slw}" height="6" rx="2" class="slot"/>`;
  o += P(RC(tcx - slw / 2, slotY - 3, slw, 6, 0.3), 'ch thin');
  // tray
  const tw2 = tw - (compact ? 8 : 18), trx = tcx - tw2 / 2, trh = compact ? 26 : 44;
  o += `<path class="tray" d="${box(trx, trayY, tw2, trh)}"/>`;
  o += P(L(trx, trayY, trx, trayY + trh, 0.4) + L(trx, trayY + trh, trx + tw2, trayY + trh, 0.4) + L(trx + tw2, trayY + trh, trx + tw2, trayY, 0.4) + L(trx - 3, trayY, trx + tw2 + 3, trayY, 0.5), 'ch thin');
  // shadow hatching on the tower's right face
  if (!compact) for (let i = 0; i < 16; i++) { const yy = tTop + 40 + i * 30; o += P(wob(tx + tw + 1, yy, tx + tw + d - 1, yy + 12, 0.2), 'ch thin faint'); }
  return `<g class="booth" filter="url(#chalk)">${o}</g>`;
}

// ───────────────────────────────── page chrome
const HEAD = (title) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title} · Concept C · Night kiosk</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="style.css"></head>`;

function topbar() {
  return `<header class="top">
  <a class="brand" href="https://storitellah.com"><span class="mark">${icon('camera', 18)}</span><span class="bn">Selfie Studio</span><span class="by">by Storitellah</span></a>
  <nav class="links"><a href="#">FAQ</a><a href="#">Privacy</a><a href="#">Support</a></nav>
  <div class="tr">
    <a class="iconbtn" href="#" aria-label="Instagram">${icon('instagram', 18)}</a>
    <div class="chip"><span class="dot ok"></span>${icon('printer', 16)}<span>Canon SELPHY CP1500</span><span class="sep"></span><span class="muted">2 copies, auto</span></div>
  </div>
</header>`;
}

// desktop booth geometry (shared by screens 1–3)
const DB = { x: 500, y: 92, w: 470, h: 690, tw: 140, signH: 62, seed: 31 };
DB.win = { x: DB.x + 70, y: DB.y + 108, w: 330, h: 408 };
DB.panelY = DB.win.y + DB.win.h + 32;
DB.slotY = DB.y + 300;
DB.trayY = DB.y + 590;

function scene(g) {
  // pavement slabs + pool of light, in page coords
  const floor = g.y + g.h + 13;
  const vx = g.x + g.w / 2, vy = floor - 360;
  let o = '';
  R = rng(5);
  for (let i = -6; i <= 6; i++) {
    const bx = vx + i * 150;
    const t = (860 - floor) / (floor - vy);
    o += P(wob(bx, floor, bx + (bx - vx) * t, 860, 0.3), 'ch thin faint');
  }
  for (const yy of [floor + 22, floor + 52]) o += P(wob(0, yy, 1512, yy, 0.3), 'ch thin faint');
  return `<svg class="pave" width="1512" height="860" viewBox="0 0 1512 860" filter="url(#chalk)">${o}</svg>`;
}

function camWindow(win, { look = 'portrait', overlay = '', dim = false, guide = true } = {}) {
  return `<div class="win${dim ? ' dim' : ''}" style="left:${win.x}px;top:${win.y}px;width:${win.w}px;height:${win.h}px">
  <svg class="live lk-${look}" viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice"><use href="#p1"/></svg>
  <div class="glass"></div>
  ${guide ? `<div class="eyeline" style="top:${Math.round(win.h * 0.445)}px"><span>eyes on this line</span></div>` : ''}
  ${overlay}
</div>`;
}

function controls(g, state = 'idle') {
  const cy = g.panelY + 56, cx = g.x + g.w / 2;
  const sh = state === 'count'
    ? `<button class="shutter stop" style="left:${cx - 38}px;top:${cy - 38}px" aria-label="Stop">${icon('stop', 22)}</button>`
    : `<button class="shutter${state === 'print' ? ' off' : ''}" style="left:${cx - 38}px;top:${cy - 38}px" aria-label="Take 4 photos"><span></span></button>`;
  const hint = {
    idle: 'Press <kbd>space</kbd> or the light · 4 photos, 3 seconds apart',
    count: 'Hold still · photo 2 in 2 seconds',
    print: 'Printing your strip · watch the slot on the right',
  }[state];
  return `<div class="ctl${state !== 'idle' ? ' quiet' : ''}">
  <button class="round" style="left:${cx - 126}px;top:${cy - 22}px" aria-label="Import a photo">${icon('image', 18)}</button>
  <span class="rlabel" style="left:${cx - 146}px;top:${cy + 26}px">Import</span>
  ${sh}
  <button class="round" style="left:${cx + 82}px;top:${cy - 22}px" aria-label="Retake">${icon('retake', 18)}</button>
  <span class="rlabel" style="left:${cx + 62}px;top:${cy + 26}px">Retake</span>
  <p class="hint" style="left:${g.x}px;width:${g.w}px;top:${cy + 50}px">${hint}</p>
</div>`;
}

// ───────────────────────────────── guest panel (left)
const LOOKS = [
  ['natural', 'Natural Light'], ['portrait', 'Portrait'], ['golden', 'Golden Hour'],
  ['mono', 'Classic Mono'], ['faded', 'Faded Glow'], ['highkey', 'High-Key White'],
];
function stickerArt(kind, s = 34) {
  const a = {
    heart: `<path d="M17 29C8 23 4 18 4 12.5 4 8.4 7.2 5.5 10.8 5.5c2.6 0 4.7 1.4 6.2 3.6 1.5-2.2 3.6-3.6 6.2-3.6 3.6 0 6.8 2.9 6.8 7 0 5.5-4 10.5-13 16.5Z" fill="#d9776b" stroke="#f6efe2" stroke-width="2.6" stroke-linejoin="round"/>`,
    star: `<path d="m17 4 3.9 8.3 9.1 1.1-6.7 6.3 1.8 9L17 24.3 8.9 28.7l1.8-9L4 13.4l9.1-1.1Z" fill="#f2c46d" stroke="#f6efe2" stroke-width="2.6" stroke-linejoin="round"/>`,
    moon: `<path d="M22 5a12 12 0 1 0 8 19A10 10 0 0 1 22 5Z" fill="#cfd8e6" stroke="#f6efe2" stroke-width="2.6" stroke-linejoin="round"/>`,
    crown: `<path d="M5 25 3.5 10l7.5 6L17 6l6 10 7.5-6L29 25Z" fill="#e8c35f" stroke="#f6efe2" stroke-width="2.6" stroke-linejoin="round"/>`,
    xoxo: `<rect x="2" y="9" width="30" height="16" rx="8" fill="#f6efe2"/><text x="17" y="21" text-anchor="middle" font-size="10" font-weight="700" fill="#b3262d" font-family="Inter, system-ui, sans-serif">XOXO</text>`,
    cheers: `<rect x="1" y="9" width="32" height="16" rx="3" fill="#1c2a44" stroke="#f6efe2" stroke-width="2"/><text x="17" y="20.5" text-anchor="middle" font-size="8.5" font-weight="700" fill="#f2e6c9" font-family="Inter, system-ui, sans-serif">Cheers!</text>`,
  }[kind];
  return `<svg width="${s}" height="${s}" viewBox="0 0 34 34">${a}</svg>`;
}

function guestPanel({ dimmed = false, note = '' } = {}) {
  return `<aside class="guest${dimmed ? ' dimmed' : ''}">
  <p class="eyebrow">Tonight's style</p>
  <h2 class="tname">Classic Wedding</h2>
  <p class="tsub">Classic strip · white paper · hairline frame</p>
  <div class="sect"><span>Look</span><a href="#">All 50 looks</a></div>
  <div class="looks">${LOOKS.map(([id, n]) => `<button class="lookt${id === 'portrait' ? ' on' : ''}"><svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" class="lk-${id}"><use href="#p3"/></svg><span>${n}</span></button>`).join('')}</div>
  <div class="sect"><span>Caption</span><span class="muted">18 / 40</span></div>
  <div class="field">${icon('type', 16)}<span>Happily ever after</span></div>
  <div class="sect"><span>Stickers</span><a href="#">All 42</a></div>
  <div class="stick">${['heart', 'star', 'moon', 'crown', 'xoxo', 'cheers'].map((k) => `<button class="st">${stickerArt(k)}</button>`).join('')}</div>
  <p class="tiny">Drag a sticker onto your strip after the shoot.</p>
  ${note}
  <button class="host">${icon('sliders', 16)}<span>Host</span><span class="muted">templates, layout, camera, printing</span></button>
</aside>`;
}

// ───────────────────────────────── roll (right)
const ROLL = [
  { look: 'portrait', paper: 'white', frame: 'hairline', scenes: ['p1', 'p2', 'p1', 'p3'], t: '21:47' },
  { look: 'mono', paper: 'white', frame: 'hairline', scenes: ['p4', 'p4', 'p2', 'p4'], t: '21:41' },
  { look: 'golden', paper: 'white', frame: 'hairline', scenes: ['p2', 'p3', 'p2', 'p2'], t: '21:36' },
  { look: 'portrait', paper: 'white', frame: 'hairline', scenes: ['p3', 'p1', 'p3', 'p3'], t: '21:30' },
  { look: 'faded', paper: 'black', frame: null, scenes: ['p4', 'p2', 'p4', 'p1'], t: '21:12' },
  { look: 'natural', paper: 'vintage', frame: null, scenes: ['p1', 'p1', 'p3', 'p1'], t: '20:58' },
  { look: 'mono', paper: 'black', frame: null, scenes: ['p2', 'p4', 'p2', 'p3'], t: '20:51' },
  { look: 'highkey', paper: 'white', frame: 'hairline', scenes: ['p3', 'p2', 'p1', 'p3'], t: '20:44' },
];
function wire(x1, x2, y, sag) {
  R = rng(x1 + y);
  return P(`M${x1} ${y}Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}`, 'ch thin dim') + `<circle cx="${x1}" cy="${y}" r="3" class="ch thin"/><circle cx="${x2}" cy="${y}" r="3" class="ch thin"/>`;
}
function rollPanel({ incoming = false, dimmed = false } = {}) {
  const X = 1176, W = 304;
  const items = incoming ? [null, ...ROLL.slice(0, 7)] : ROLL;
  const sw = 58, gap = (W - 4 * sw) / 5;
  const row = (list, y0, sel) => list.map((c, i) => {
    const x = X + gap + i * (sw + gap);
    const sagY = y0 + Math.sin(((i + 0.5) / 4) * Math.PI) * 9;
    if (!c) return `<div class="landing" style="left:${x - 4}px;top:${sagY + 6}px;width:${sw + 8}px;height:${sw * 3 + 10}px"><span>Card 9 lands here</span></div><span class="clip" style="left:${x + sw / 2 - 5}px;top:${sagY - 6}px"></span>`;
    return `<div class="hang${sel && i === 0 ? ' sel' : ''}" style="left:${x}px;top:${sagY + 10}px;transform:rotate(${((i % 2 ? 1 : -1) * (0.6 + i * 0.3)).toFixed(1)}deg)">${card({ ...c, w: sw, caption: 'Happily ever after' })}</div><span class="clip" style="left:${x + sw / 2 - 5}px;top:${sagY - 6}px"></span>`;
  }).join('');
  const y1 = 132, y2 = 518;
  return `<aside class="roll${dimmed ? ' dimmed' : ''}">
  <div class="rhead"><h2>Tonight's roll</h2><span class="count">${incoming ? 8 : 8} cards</span><span class="grow"></span><a href="#">Download all</a><a href="#" class="muted">Clear</a></div>
  <svg class="wires" width="1512" height="860" viewBox="0 0 1512 860" filter="url(#chalk)">${wire(X, X + W, y1, 9)}${wire(X, X + W, y2, 9)}</svg>
  ${row(items.slice(0, 4), y1, !incoming)}
  ${row(items.slice(4, 8), y2, false)}
  <div class="sel-info" style="top:${y1 + 228}px">
    ${incoming
      ? `<p class="meta"><b>Card 9</b> · printing now · 2 copies queued</p><div class="actions"><button class="btn pri" disabled>${icon('share', 16)}Share</button><button class="btn" disabled>${icon('download', 16)}Save</button><button class="btn" disabled>${icon('printer', 16)}Print</button></div><p class="pstat"><span class="dot warm"></span>SELPHY CP1500 · printing 1 of 2</p>`
      : `<p class="meta"><b>Card 8</b> · 21:47 · Classic Wedding</p><div class="actions"><button class="btn pri">${icon('share', 16)}Share</button><button class="btn">${icon('download', 16)}Save</button><button class="btn">${icon('printer', 16)}Print</button></div><p class="pstat"><span class="dot ok"></span>Printed 2 copies on the SELPHY CP1500</p>`}
  </div>
</aside>`;
}

// ───────────────────────────────── screens
function page(title, body, cls = '') {
  return `${HEAD(title)}<body class="${cls}">${defs()}<main class="screen">${body}</main></body></html>`;
}

function strip(x, y, w, opts = {}) {
  return `<div class="strip" style="left:${x}px;top:${y}px;width:${w}px">${card({ layout: 'classic', paper: 'white', look: 'portrait', frame: 'hairline', caption: 'Happily ever after', scenes: ['p1', 'p2', 'p1', 'p3'], w, ...opts })}</div>`;
}

// 1 · idle
function s1() {
  const g = DB;
  return page('1 Idle', `
  <div class="night"></div>
  <div class="pool" style="left:${g.x - 160}px;top:${g.y + g.h - 90}px;width:${g.w + g.tw + 320}px"></div>
  ${scene(g)}
  ${topbar()}
  ${guestPanel()}
  <svg class="stage" width="1512" height="860" viewBox="0 0 1512 860">${booth(g)}</svg>
  ${camWindow(g.win, { overlay: `<span class="live-tag"><span class="dot ok"></span>Camera on · FaceTime HD</span>` })}
  ${controls(g)}
  ${rollPanel()}
`, 'desk');
}

// 2 · countdown
function s2() {
  const g = DB;
  const prog = `<div class="prog">${[0, 1, 2, 3].map((i) => i === 0
    ? `<span class="cell done"><svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" class="lk-portrait"><use href="#p1"/></svg></span>`
    : `<span class="cell${i === 1 ? ' now' : ''}">${i + 1}</span>`).join('')}</div>`;
  const C = 2 * Math.PI * 92;
  const overlay = `<span class="shot">Photo 2 of 4</span>
  <div class="count"><svg width="200" height="200" viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" class="ring-bg"/><circle cx="100" cy="100" r="92" class="ring" stroke-dasharray="${f(C * 0.66)} ${f(C)}" transform="rotate(-90 100 100)"/></svg><b>2</b></div>
  ${prog}`;
  return page('2 Countdown', `
  <div class="night quiet"></div>
  <div class="pool bright" style="left:${g.x - 160}px;top:${g.y + g.h - 90}px;width:${g.w + g.tw + 320}px"></div>
  ${scene(g)}
  ${topbar()}
  ${guestPanel({ dimmed: true })}
  <svg class="stage" width="1512" height="860" viewBox="0 0 1512 860">${booth(g)}</svg>
  ${camWindow(g.win, { overlay, look: 'portrait' })}
  ${controls(g, 'count')}
  ${rollPanel({ dimmed: true })}
`, 'desk counting');
}

// 3 · strip drop
function s3() {
  const g = DB;
  const sw = 84; // strip width, full height = 252
  const fullH = (sw * 300) / 100;
  const out = fullH * 0.5; // halfway out
  const tcx = g.x + g.w + g.tw / 2;
  const overlay = `<div class="developing"><p class="eyebrow">Printing</p><p class="dev-t">Four photos,<br>one strip.</p><p class="dev-s">It drops out of the slot on the right. A copy is going to the SELPHY too.</p>${icon('arrowDown', 18, 'rot')}</div>`;
  // ghost of the end position in the tray, + path arrow
  const restY = g.trayY + 44 - fullH + 8;
  const ghost = `<div class="ghost" style="left:${tcx - sw / 2 + 3}px;top:${restY}px;width:${sw}px;height:${fullH}px;transform:rotate(2deg)"></div>`;
  const note = `<div class="mnote" style="left:32px;bottom:24px">
    <p class="mlabel">Motion note · not on screen</p>
    <ol>
      <li><b>0.0 s</b> The slot lamp warms up over 400 ms.</li>
      <li><b>0.4 s</b> The strip feeds out in four steps, one per photo: 220 ms of travel, 300 ms rest, like a real feeder. No bounce.</li>
      <li><b>2.5 s</b> It lets go and falls into the tray (ease-in, 320 ms) and settles at a 2° tilt.</li>
      <li><b>3.6 s</b> It lifts, shrinks and moves to the front of Tonight's roll (600 ms). The wire dips once under it.</li>
      <li><b>Reduced motion</b> The strip fades in the tray, then in the roll.</li>
    </ol>
    <p class="mframe">Frozen frame: step 2, halfway out.</p>
  </div>`;
  return page('3 Strip drop', `
  <div class="night"></div>
  <div class="pool" style="left:${g.x - 160}px;top:${g.y + g.h - 90}px;width:${g.w + g.tw + 320}px"></div>
  ${scene(g)}
  ${topbar()}
  ${guestPanel({ dimmed: true })}
  <svg class="stage" width="1512" height="860" viewBox="0 0 1512 860">${booth(g)}</svg>
  <div class="slotglow" style="left:${tcx - 70}px;top:${g.slotY - 40}px"></div>
  ${camWindow(g.win, { overlay, dim: true, guide: false })}
  ${controls(g, 'print')}
  ${ghost}
  <div class="feed" style="left:${tcx - sw / 2}px;top:${g.slotY}px;width:${sw}px;height:${out}px">
    <div style="position:absolute;left:0;bottom:0">${card({ layout: 'classic', paper: 'white', look: 'portrait', frame: 'hairline', caption: 'Happily ever after', scenes: ['p1', 'p2', 'p1', 'p3'], w: sw })}</div>
  </div>
  <svg class="stage over" width="1512" height="860" viewBox="0 0 1512 860"><g filter="url(#chalk)"><rect x="${tcx - 46}" y="${g.slotY - 3}" width="92" height="3" class="slot-lip"/></g>
    <path class="marrow" d="M${tcx + sw / 2 + 12} ${g.slotY + out - 10}v${restY + fullH - g.slotY - out - 10}"/><path class="marrow" d="M${tcx + sw / 2 + 7} ${restY + fullH - 26}l5 6 5 -6"/></svg>
  ${rollPanel({ incoming: true })}
  ${note}
`, 'desk printing');
}

// 4 · host
const TEMPLATES = [
  ['Classic Wedding', 'classic', 'white', 'portrait', 'hairline', 'Portrait'],
  ['Gold Reception', 'grid', 'black', 'golden', 'gold', 'Golden Hour'],
  ['Garden Wedding', 'trio', 'mint', 'natural', 'arch', 'Morning'],
  ['Wedding on Film', 'film', 'black', 'faded', null, 'Faded Glow'],
  ['Gatsby Wedding', 'portrait', 'black', 'mono', 'deco', 'Silver Screen'],
  ['Cameo Portrait', 'portrait', 'vintage', 'golden', 'cameo', 'Glamour Glow'],
  ['Ink & Ivory', 'classic', 'white', 'noir', 'double', 'B&W Contrast'],
  ['Blush Vows', 'six', 'blush', 'rose', 'rounded', 'Rose Light'],
  ['She Said Yes', 'grid', 'blush', 'pop', null, 'Pop'],
  ['Anniversary', 'square', 'cherry', 'golden', null, 'Golden Hour'],
  ['Rehearsal Dinner', 'duo', 'navy', 'natural', 'hairline', 'Window Light'],
  ['Bachelorette', 'classic', 'cherry', 'pop', 'neon', 'Neon Night'],
  ['Birthday Bash', 'classic', 'butter', 'pop', null, 'Disposable Flash'],
  ['Milestone Birthday', 'grid', 'navy', 'golden', 'gold', 'Golden Hour'],
  ["New Year's Eve", 'classic', 'black', 'pop', 'deco', 'Neon Night'],
  ['Disco Night', 'six', 'lilac', 'pop', 'neon', 'Push'],
  ['Cocktail Hour', 'duo', 'forest', 'golden', 'gold', 'Glamour Glow'],
  ['Graduation Day', 'grid', 'navy', 'natural', null, 'Retro Chrome'],
];
function s4() {
  const g = { x: 150, y: 92, w: 420, h: 690, tw: 96, signH: 58, seed: 31 };
  g.win = { x: g.x + 62, y: g.y + 104, w: 296, h: 366 };
  g.panelY = g.win.y + g.win.h + 32;
  g.slotY = g.y + 290;
  g.trayY = g.y + 590;
  const tabs = [['grid', 'Templates', 108], ['layout', 'Layout', 9], ['look', 'Looks', 50], ['frame', 'Frames', 22], ['sticker', 'Stickers', 42], ['paper', 'Paper', 13], ['setup', 'Setup', ''], ['printer', 'Printing', '']];
  const chips = [['All', 108], ['Weddings', 12], ['Parties', 14], ['Corporate & brand', 12], ['Editorial', 12], ['Classic booth', 12], ['Seasonal', 14], ['Kids & family', 12], ['Minimal', 10]];
  const tile = ([name, lay, paper, look, frame, lookName]) => {
    const Lr = LAYOUTS[lay];
    const bw = 84, bh = 112;
    const sc = Math.min(bw / Lr.w, bh / Lr.h);
    return `<button class="tpl${name === 'Classic Wedding' ? ' on' : ''}"><span class="thumb">${card({ layout: lay, paper, look, frame, caption: lay === 'film' ? 'Our wedding day' : '', date: '', w: Lr.w * sc })}</span><span class="tn">${name}</span><span class="ts">${LAYOUT_NAMES[lay]} · ${lookName}</span>${name === 'Classic Wedding' ? `<span class="tick">${icon('check', 12)}</span>` : ''}</button>`;
  };
  return page('4 Host', `
  <div class="night"></div>
  <div class="pool" style="left:${g.x - 120}px;top:${g.y + g.h - 90}px;width:${g.w + g.tw + 240}px"></div>
  ${scene(g)}
  ${topbar()}
  <svg class="stage" width="1512" height="860" viewBox="0 0 1512 860">${booth(g)}</svg>
  ${camWindow(g.win, { overlay: `<span class="live-tag"><span class="dot ok"></span>Preview · Classic Wedding</span>` })}
  ${controls(g)}
  <section class="hostp">
    <div class="hhead">
      <div><p class="eyebrow">Host</p><h2>Set up the booth</h2><p class="hsub">Guests never see this panel. Changes show in the booth on the left straight away.</p></div>
      <div class="hact"><button class="btn quietbtn">${icon('lock', 16)}Lock with a PIN</button><button class="btn pri">${icon('check', 16)}Done, back to guests</button></div>
    </div>
    <nav class="tabs">${tabs.map(([ic, n, c], i) => `<button class="tab${i === 0 ? ' on' : ''}">${icon(ic, 16)}<span>${n}</span>${c !== '' ? `<em>${c}</em>` : ''}</button>`).join('')}</nav>
    <div class="tbar"><div class="search">${icon('search', 16)}<span>Search 108 templates</span></div><div class="chips">${chips.map(([n, c], i) => `<button class="chipb${i === 1 ? ' on' : ''}">${n} <em>${c}</em></button>`).join('')}</div></div>
    <div class="tgrid">${TEMPLATES.slice(0, 12).map(tile).join('')}</div>
    <div class="hfoot"><span class="muted">Weddings · 12 templates</span><span class="grow"></span><span class="muted">A template sets layout, look, paper, frame and stickers. The caption stays yours.</span></div>
  </section>
`, 'desk hostview');
}

// 5 · phone
function s5() {
  const g = { x: 14, y: 76, w: 316, h: 512, tw: 50, signH: 38, seed: 19, compact: true };
  g.win = { x: g.x + 22, y: g.y + 60, w: 272, h: 330 };
  g.panelY = g.win.y + g.win.h + 16;
  g.slotY = g.y + 170;
  g.trayY = g.y + 450;
  const cy = g.panelY + 44, cx = g.x + g.w / 2;
  return `${HEAD('5 Phone')}<body class="phone">${defs()}<main class="screen ph">
  <div class="night ph"></div>
  <div class="pool" style="left:-20px;top:${g.y + g.h - 60}px;width:433px"></div>
  <header class="top ph">
    <a class="brand" href="https://storitellah.com"><span class="mark">${icon('camera', 16)}</span><span class="bn">Selfie Studio</span></a>
    <div class="tr"><a class="iconbtn" href="#" aria-label="FAQ, privacy and support">${icon('info', 18)}</a><a class="iconbtn" href="#" aria-label="Instagram">${icon('instagram', 18)}</a><div class="chip sm"><span class="dot ok"></span>${icon('printer', 15)}<span>Ready</span></div></div>
  </header>
  <svg class="stage" width="393" height="852" viewBox="0 0 393 852">${booth(g)}</svg>
  ${camWindow(g.win, { overlay: `<span class="live-tag sm"><span class="dot ok"></span>Front camera</span>` })}
  <div class="ctl">
    <button class="round sm" style="left:${cx - 98}px;top:${cy - 19}px" aria-label="Import">${icon('image', 17)}</button>
    <button class="shutter sm" style="left:${cx - 32}px;top:${cy - 32}px" aria-label="Take 4 photos"><span></span></button>
    <button class="round sm" style="left:${cx + 60}px;top:${cy - 19}px" aria-label="Retake">${icon('retake', 17)}</button>
  </div>
  <div class="pstyle">
    <div class="sect"><span>Look</span><span class="muted">Classic Wedding</span><a href="#">All 50</a></div>
    <div class="prow">${[...LOOKS, ['noir', 'Noir Spotlight']].map(([id, n]) => `<button class="lookt sm${id === 'portrait' ? ' on' : ''}"><svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" class="lk-${id}"><use href="#p3"/></svg><span>${n}</span></button>`).join('')}</div>
  </div>
  <nav class="pbar">
    <button><span class="rollthumb">${card({ ...ROLL[0], w: 14, caption: '' , date: ''})}</span><span>Roll · 8</span></button>
    <button>${icon('sticker', 20)}<span>Stickers</span></button>
    <button>${icon('type', 20)}<span>Caption</span></button>
    <button>${icon('sliders', 20)}<span>Host</span></button>
  </nav>
</main></body></html>`;
}

// ───────────────────────────────── css
const CSS = String.raw`/* Concept C · Night kiosk — shared styles for the five screens */
:root{
  --night:#121316; --night-2:#17181c; --panel:#1b1c20; --panel-2:#222328;
  --chalk:#ebe5d8; --chalk-2:#b9b3a6; --chalk-3:#86827a; --rule:rgba(235,229,216,.14);
  --lamp:#f2bd72; --lamp-deep:#d99a45; --window:#fff3dd; --ok:#9cc5a1;
  --sans:'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  --serif:'Fraunces', 'Iowan Old Style', Charter, 'Bitstream Charter', Georgia, serif;
  --mono:'DM Mono', ui-monospace, 'SF Mono', Menlo, 'JetBrains Mono', monospace;
  --r-s:6px; --r-m:10px; --r-l:14px;
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{overflow:hidden;background:var(--night);color:var(--chalk);font-family:var(--sans);-webkit-font-smoothing:antialiased}
body.desk{width:1512px;height:860px} body.phone{width:393px;height:852px}
.screen{position:relative;width:1512px;height:860px;overflow:hidden}
.screen.ph{width:393px;height:852px}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
a{color:inherit;text-decoration:none}
.ic{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
.muted{color:var(--chalk-3)}
kbd{font-family:var(--mono);font-size:11px;border:1px solid var(--rule);border-radius:4px;padding:1px 5px;color:var(--chalk-2)}

/* night scene */
.night{position:absolute;inset:0;background:
  radial-gradient(520px 420px at 735px 400px, rgba(242,189,114,.10), transparent 70%),
  radial-gradient(1200px 700px at 50% 30%, #1a1b1f, var(--night) 70%);}
.night.ph{background:radial-gradient(300px 320px at 172px 300px, rgba(242,189,114,.12), transparent 70%), var(--night)}
.night.quiet{background:radial-gradient(520px 420px at 735px 400px, rgba(242,189,114,.14), transparent 70%), #0e0f11}
.pool{position:absolute;height:180px;background:radial-gradient(closest-side, rgba(242,189,114,.13), transparent);pointer-events:none}
.pool.bright{background:radial-gradient(closest-side, rgba(255,236,200,.2), transparent)}
.pave,.stage,.wires{position:absolute;left:0;top:0;pointer-events:none}
.stage.over{z-index:6}
.ch{fill:none;stroke:var(--chalk);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;opacity:.92}
.ch.thin{stroke-width:1.05}
.ch.dim{opacity:.55} .ch.faint{opacity:.16}
.pave .ch.faint{opacity:.09}
.body{fill:#17181c} .cap{fill:#202126} .depth{fill:#0d0e10} .foot{fill:#2a2b30}
.sign{fill:rgba(242,189,114,.07)}
.sg-k{font-family:var(--mono);font-size:10px;fill:var(--chalk-2);letter-spacing:1px}
.sg-t{font-family:var(--serif);font-style:italic;fill:var(--chalk)}
.bulb{fill:var(--lamp);opacity:.75}
.stencil{font-family:var(--mono);font-size:10.5px;letter-spacing:3px;fill:var(--chalk-3)}
.tlabel{font-family:var(--mono);font-size:9.5px;letter-spacing:2px;fill:var(--chalk-3)}
.slot{fill:#050506} .tray{fill:#0f1012}
.slot-lip{fill:#050506}

/* top bar */
.top{position:absolute;left:0;top:0;right:0;height:56px;display:flex;align-items:center;gap:28px;padding:0 32px;border-bottom:1px solid var(--rule);z-index:5}
.brand{display:flex;align-items:center;gap:10px}
.mark{width:30px;height:30px;border:1.3px solid var(--chalk);border-radius:8px;display:grid;place-items:center}
.bn{font-weight:600;font-size:15px;letter-spacing:-.01em}
.by{color:var(--chalk-3);font-size:14px}
.links{display:flex;gap:22px;font-size:14px;color:var(--chalk-2)}
.tr{margin-left:auto;display:flex;align-items:center;gap:14px}
.iconbtn{width:36px;height:36px;display:grid;place-items:center;border-radius:50%;color:var(--chalk-2)}
.chip{display:flex;align-items:center;gap:8px;height:34px;padding:0 14px;border:1px solid var(--rule);border-radius:999px;font-size:13px;color:var(--chalk)}
.chip .sep{width:1px;height:14px;background:var(--rule)}
.dot{width:7px;height:7px;border-radius:50%;display:inline-block;flex:none}
.dot.ok{background:var(--ok)} .dot.warm{background:var(--lamp)}

/* camera window: the brightest thing on the page */
.win{position:absolute;overflow:hidden;border-radius:3px;background:#000;z-index:3;
  box-shadow:0 0 0 1px rgba(255,243,221,.5), 0 0 60px 10px rgba(255,236,200,.16), 0 0 160px 40px rgba(242,189,114,.08)}
.win .live{position:absolute;inset:0;width:100%;height:100%}
.win .glass{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 35%, rgba(255,246,228,.16), transparent 60%), linear-gradient(180deg, rgba(255,255,255,.06), transparent 30%);mix-blend-mode:screen}
.win.dim .live{filter:brightness(.3) sepia(.3) blur(1.5px)}
.eyeline{position:absolute;left:14px;right:14px;border-top:1px dashed rgba(255,255,255,.42)}
.eyeline span{position:absolute;left:0;top:-18px;font-size:11px;color:rgba(255,255,255,.75);font-family:var(--mono)}
.live-tag{position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:7px;font-family:var(--mono);font-size:11px;color:#fff;background:rgba(10,10,12,.45);padding:5px 9px;border-radius:999px}
.live-tag.sm{left:10px;top:10px}

/* looks (CSS filters stand in for the real looks) */
.lk-natural{} .lk-portrait{filter:saturate(1.08) contrast(1.04) brightness(1.04)}
.lk-golden{filter:sepia(.32) saturate(1.3) brightness(1.04)}
.lk-mono{filter:grayscale(1) contrast(1.12)}
.lk-noir{filter:grayscale(1) contrast(1.6) brightness(.82)}
.lk-faded{filter:sepia(.2) contrast(.82) brightness(1.1) saturate(.8)}
.lk-highkey{filter:grayscale(.35) brightness(1.32) contrast(.78)}
.lk-rose{filter:sepia(.2) hue-rotate(-18deg) saturate(1.2) brightness(1.06)}
.lk-pop{filter:saturate(1.6) contrast(1.15)}

/* booth controls */
.ctl{position:absolute;inset:0;pointer-events:none;z-index:4}
.ctl > *{position:absolute;pointer-events:auto}
.shutter{width:76px;height:76px;border-radius:50%;border:1.5px solid var(--chalk);display:grid;place-items:center;background:rgba(18,19,22,.6)}
.shutter span{width:60px;height:60px;border-radius:50%;background:radial-gradient(circle at 40% 35%, #ffd99d, var(--lamp) 55%, var(--lamp-deep));box-shadow:0 0 28px rgba(242,189,114,.45)}
.shutter.stop{color:var(--chalk);background:rgba(18,19,22,.8)}
.shutter.off span{background:#3a3833;box-shadow:none}
.shutter.sm{width:64px;height:64px} .shutter.sm span{width:50px;height:50px}
.round{width:44px;height:44px;border-radius:50%;border:1.1px solid rgba(235,229,216,.55);display:grid;place-items:center;color:var(--chalk)}
.round.sm{width:38px;height:38px}
.rlabel{width:84px;text-align:center;font-size:11px;color:var(--chalk-3);font-family:var(--mono)}
.hint{text-align:center;font-size:12.5px;color:var(--chalk-2)}
.ctl.quiet .round,.ctl.quiet .rlabel{opacity:.3}

/* guest panel */
.guest{position:absolute;left:32px;top:84px;width:300px;height:752px;display:flex;flex-direction:column;z-index:4}
.guest.dimmed{opacity:.28}
.eyebrow{font-family:var(--mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--lamp)}
.tname{font-family:var(--serif);font-weight:500;font-size:26px;margin-top:6px;letter-spacing:-.01em}
.tsub{font-size:13px;color:var(--chalk-3);margin-top:3px}
.sect{display:flex;align-items:baseline;gap:8px;margin-top:22px;margin-bottom:10px;font-size:13px;font-weight:600}
.sect a{margin-left:auto;font-weight:400;color:var(--chalk-2);text-decoration:underline;text-decoration-color:var(--rule);text-underline-offset:3px}
.sect .muted{font-weight:400}
.looks{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.lookt{display:flex;flex-direction:column;gap:6px;text-align:left}
.lookt svg{width:100%;aspect-ratio:4/5;border-radius:var(--r-s);display:block;outline:1px solid var(--rule)}
.lookt span{font-size:12px;color:var(--chalk-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lookt.on svg{outline:2px solid var(--lamp);outline-offset:2px}
.lookt.on span{color:var(--chalk)}
.field{display:flex;align-items:center;gap:10px;height:42px;border-bottom:1.2px solid rgba(235,229,216,.5);font-family:var(--serif);font-style:italic;font-size:17px;color:var(--chalk)}
.field .ic{color:var(--chalk-3)}
.stick{display:flex;gap:8px}
.st{width:44px;height:44px;border-radius:var(--r-m);border:1px solid var(--rule);display:grid;place-items:center}
.tiny{font-size:12px;color:var(--chalk-3);margin-top:8px}
.host{margin-top:auto;display:flex;align-items:center;gap:10px;height:46px;padding:0 16px;border:1px solid var(--rule);border-radius:var(--r-m);font-size:14px;font-weight:600;color:var(--chalk);text-align:left}
.host .muted{font-weight:400;font-size:12px}

/* roll */
.roll{position:absolute;inset:0;pointer-events:none;z-index:4}
.roll > *{pointer-events:auto}
.roll.dimmed{opacity:.28}
.rhead{position:absolute;left:1176px;top:84px;width:304px;display:flex;align-items:baseline;gap:10px;font-size:13px}
.rhead h2{font-family:var(--serif);font-weight:500;font-size:22px}
.rhead .count{color:var(--chalk-3)}
.rhead .grow,.hfoot .grow{flex:1}
.rhead a{color:var(--chalk-2)}
.hang{position:absolute;transform-origin:50% 0;box-shadow:0 8px 18px rgba(0,0,0,.45)}
.hang .card{display:block}
.hang.sel{outline:2px solid var(--lamp);outline-offset:4px}
.clip{position:absolute;width:10px;height:18px;border:1.2px solid var(--chalk);border-radius:2px;background:#2a2b30}
.landing{position:absolute;border:1.2px dashed rgba(242,189,114,.65);border-radius:3px;display:grid;place-items:center}
.landing span{font-size:11px;color:var(--lamp);text-align:center;font-family:var(--mono);padding:0 6px;line-height:1.4}
.sel-info{position:absolute;left:1176px;width:304px}
.meta{font-size:13px;color:var(--chalk-2)} .meta b{color:var(--chalk);font-weight:600}
.actions{display:flex;gap:8px;margin-top:12px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 14px;border:1px solid rgba(235,229,216,.28);border-radius:var(--r-m);font-size:14px;font-weight:500;color:var(--chalk);flex:1}
.btn.pri{background:var(--lamp);border-color:var(--lamp);color:#1a1408}
.btn.quietbtn{flex:none}
.btn[disabled]{opacity:.35}
.pstat{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:12.5px;color:var(--chalk-3)}

/* countdown */
.shot{position:absolute;left:50%;top:14px;transform:translateX(-50%);font-family:var(--mono);font-size:12px;color:#fff;background:rgba(10,10,12,.5);padding:5px 11px;border-radius:999px}
.count{position:absolute;left:50%;top:44%;width:200px;height:200px;transform:translate(-50%,-50%);display:grid;place-items:center}
.count svg{position:absolute;inset:0}
.ring-bg{fill:none;stroke:rgba(255,255,255,.22);stroke-width:2}
.ring{fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round}
.count b{font-family:var(--serif);font-weight:400;font-size:128px;color:#fff;line-height:1;text-shadow:0 4px 30px rgba(0,0,0,.35)}
.prog{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:8px}
.cell{width:42px;height:52px;border-radius:4px;border:1.2px solid rgba(255,255,255,.5);display:grid;place-items:center;font-family:var(--mono);font-size:12px;color:rgba(255,255,255,.8);background:rgba(10,10,12,.35);overflow:hidden}
.cell svg{width:100%;height:100%;display:block}
.cell.done{border-color:#fff}
.cell.now{border:2px solid var(--lamp);color:#fff}

/* strip drop */
.developing{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 34px;gap:10px}
.dev-t{font-family:var(--serif);font-size:28px;max-width:250px;line-height:1.15;color:#fff}
.dev-s{font-size:14px;line-height:1.5;color:rgba(255,255,255,.82);max-width:250px}
.developing .rot{transform:rotate(-90deg);color:var(--lamp);margin-top:6px}
.slotglow{position:absolute;width:140px;height:80px;background:radial-gradient(closest-side, rgba(255,220,160,.55), transparent);z-index:3}
.feed{position:absolute;overflow:hidden;z-index:5}
.feed .card{display:block;box-shadow:0 10px 20px rgba(0,0,0,.5)}
.ghost{position:absolute;border:1.2px dashed rgba(242,189,114,.6);border-radius:2px;z-index:2}
.marrow{fill:none;stroke:var(--lamp);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:3 4}
.mnote{position:absolute;width:300px;padding:14px 16px;border:1px dashed rgba(242,189,114,.55);border-radius:var(--r-m);background:rgba(18,19,22,.96);z-index:7}
.mlabel{font-family:var(--mono);font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--lamp);margin-bottom:8px}
.mnote ol{list-style:none;display:flex;flex-direction:column;gap:6px;font-size:12px;line-height:1.42;color:var(--chalk-2)}
.mnote b{color:var(--chalk);font-weight:600;font-family:var(--mono);font-size:11px;margin-right:4px}
.mframe{margin-top:8px;font-size:11.5px;color:var(--chalk-3);font-family:var(--mono)}

/* host panel */
.hostp{position:absolute;left:740px;top:56px;width:772px;height:804px;overflow:hidden;background:var(--panel);border-left:1px solid var(--rule);padding:26px 26px 22px;display:flex;flex-direction:column;z-index:6;box-shadow:-30px 0 60px rgba(0,0,0,.35)}
.hhead{display:flex;align-items:flex-start;gap:16px}
.hhead h2{font-family:var(--serif);font-weight:500;font-size:26px;margin-top:6px}
.hsub{font-size:13px;color:var(--chalk-3);margin-top:4px;max-width:330px;line-height:1.45}
.hact{margin-left:auto;display:flex;gap:8px}
.hact .btn{flex:none}
.tabs{display:flex;gap:2px;margin-top:22px;border-bottom:1px solid var(--rule)}
.tab{display:flex;align-items:center;gap:5px;height:42px;padding:0 5px;font-size:12px;color:var(--chalk-2);border-bottom:2px solid transparent;margin-bottom:-1px;white-space:nowrap}
.tab em{font-style:normal;font-size:11px;color:var(--chalk-3);font-family:var(--mono)}
.tab.on{color:var(--chalk);border-bottom-color:var(--lamp)}
.tbar{display:flex;flex-direction:column;gap:12px;margin-top:18px}
.search{display:flex;align-items:center;gap:10px;height:38px;padding:0 14px;border:1px solid var(--rule);border-radius:var(--r-m);font-size:13.5px;color:var(--chalk-3);width:300px}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chipb{height:30px;padding:0 12px;border:1px solid var(--rule);border-radius:999px;font-size:12.5px;color:var(--chalk-2)}
.chipb em{font-style:normal;color:var(--chalk-3);font-family:var(--mono);font-size:11px;margin-left:3px}
.chipb.on{background:var(--chalk);color:#16171a;border-color:var(--chalk)} .chipb.on em{color:#5a574f}
.tgrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px 12px;margin-top:18px}
.tpl{position:relative;display:flex;flex-direction:column;text-align:left;gap:3px}
.thumb{height:132px;border-radius:var(--r-m);background:var(--panel-2);display:grid;place-items:center;margin-bottom:6px;border:1px solid transparent}
.thumb .card{box-shadow:0 4px 10px rgba(0,0,0,.4)}
.tpl.on .thumb{border-color:var(--lamp)}
.tn{font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ts{font-size:11px;color:var(--chalk-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tick{position:absolute;right:7px;top:7px;width:20px;height:20px;border-radius:50%;background:var(--lamp);color:#1a1408;display:grid;place-items:center}
.tick .ic{stroke-width:2.4}
.hfoot{margin-top:auto;display:flex;gap:16px;font-size:12px;border-top:1px solid var(--rule);padding-top:14px}

/* card text */
.cap{font-family:var(--serif);font-style:italic}
.capd{font-family:var(--mono)}

/* phone */
.top.ph{height:52px;padding:0 14px;gap:10px}
.top.ph .tr{gap:2px}
.chip.sm{height:30px;padding:0 10px;font-size:12px;gap:6px;margin-left:6px}
.pstyle{position:absolute;left:0;right:0;top:614px;padding:0 16px;z-index:4}
.pstyle .sect{margin-top:0}
.prow{display:flex;gap:10px;overflow:hidden;margin-right:-16px}
.lookt.sm{width:64px;flex:none}
.lookt.sm span{font-size:11px}
.pbar{position:absolute;left:0;right:0;bottom:0;height:86px;padding:10px 8px 26px;border-top:1px solid var(--rule);display:grid;grid-template-columns:repeat(4,1fr);background:var(--night-2);z-index:5}
.pbar button{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;color:var(--chalk-2)}
.rollthumb{height:20px;display:grid;place-items:center}
.rollthumb .card{height:20px;width:auto;outline:1px solid var(--rule)}
`;

const files = { '1-idle.html': s1(), '2-countdown.html': s2(), '3-strip-drop.html': s3(), '4-host.html': s4(), '5-phone.html': s5(), 'style.css': CSS };
for (const [n, c] of Object.entries(files)) writeFileSync(join(OUT, n), c);
console.log('built', Object.keys(files).join(', '));
