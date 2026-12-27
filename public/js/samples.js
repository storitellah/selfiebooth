// Stand-in photos for previewing templates and looks before anyone has taken
// a picture: softly lit studio portraits (seamless backdrop, key light, soft
// shaded figures). Drawn with canvas so nothing is downloaded.

import { createCanvas } from './layout.js';

const SCENES = [
  { bg: ['#d9cfc4', '#8c7f73'], people: [{ skin: '#8a5a3c', hair: '#1b1411', top: '#2f3b4c', x: 0.5, s: 1, hair2: 'curl' }] },
  { bg: ['#c9d3d8', '#6d7d87'], people: [{ skin: '#e2b896', hair: '#5a3a22', top: '#b9a48a', x: 0.36, s: 0.92, hair2: 'long' }, { skin: '#5e3c26', hair: '#141010', top: '#1f2124', x: 0.66, s: 0.98, hair2: 'short' }] },
  { bg: ['#e4d6c2', '#a48d71'], people: [{ skin: '#c58c62', hair: '#2a1c14', top: '#f1ece4', x: 0.5, s: 1.04, hair2: 'bun' }] },
  { bg: ['#cfc8d6', '#77708a'], people: [{ skin: '#6b4329', hair: '#120d0a', top: '#7d2f36', x: 0.3, s: 0.86, hair2: 'curl' }, { skin: '#e9c3a0', hair: '#a8743a', top: '#e6dfd4', x: 0.52, s: 0.82, hair2: 'long' }, { skin: '#a46d48', hair: '#24170f', top: '#2b3a2f', x: 0.74, s: 0.88, hair2: 'short' }] },
  { bg: ['#dcd9d2', '#8f8b83'], people: [{ skin: '#f0d0b4', hair: '#3a2618', top: '#151617', x: 0.5, s: 1, hair2: 'short' }] },
  { bg: ['#d1d9cf', '#73806f'], people: [{ skin: '#7b4b2d', hair: '#120d09', top: '#d8cdbd', x: 0.4, s: 0.96, hair2: 'bun' }, { skin: '#d8a274', hair: '#4b2d18', top: '#26324a', x: 0.64, s: 1, hair2: 'short' }] },
];

function person(ctx, W, H, p, pose) {
  const s = (H / 100) * p.s;
  const cx = W * p.x + Math.sin(pose * 1.7 + p.x * 9) * s * 3;
  const headY = H * 0.45 + Math.cos(pose * 2.3 + p.x * 5) * s * 2.5;
  const tilt = Math.sin(pose * 1.3 + p.x * 7) * 0.1;
  ctx.save();
  // soft shadow on the backdrop
  const sh = ctx.createRadialGradient(cx + s * 8, H, s * 10, cx + s * 8, H, s * 52);
  sh.addColorStop(0, 'rgba(0,0,0,0.18)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(cx - s * 60, H - s * 60, s * 130, s * 60);
  // shoulders
  ctx.beginPath();
  ctx.moveTo(cx - s * 36, H + 2);
  ctx.bezierCurveTo(cx - s * 34, headY + s * 34, cx - s * 16, headY + s * 26, cx, headY + s * 26);
  ctx.bezierCurveTo(cx + s * 16, headY + s * 26, cx + s * 34, headY + s * 34, cx + s * 36, H + 2);
  ctx.closePath();
  ctx.fillStyle = p.top;
  ctx.fill();
  const lg = ctx.createLinearGradient(cx - s * 36, 0, cx + s * 36, 0);
  lg.addColorStop(0, 'rgba(255,255,255,0.16)');
  lg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = lg;
  ctx.fill();
  // neck
  ctx.fillStyle = p.skin;
  ctx.fillRect(cx - s * 6.5, headY + s * 12, s * 13, s * 16);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(cx - s * 6.5, headY + s * 12, s * 13, s * 6);
  ctx.translate(cx, headY);
  ctx.rotate(tilt);
  // hair behind
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  if (p.hair2 === 'long') ctx.ellipse(0, s * 8, s * 21, s * 30, 0, 0, Math.PI * 2);
  else if (p.hair2 === 'curl') ctx.arc(0, -s * 4, s * 25, 0, Math.PI * 2);
  else if (p.hair2 === 'bun') ctx.arc(0, -s * 25, s * 9, 0, Math.PI * 2);
  ctx.fill();
  // face, lit from the upper left
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 15.5, s * 19.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = p.skin;
  ctx.fill();
  const fg = ctx.createRadialGradient(-s * 6, -s * 7, s * 2, 0, 0, s * 22);
  fg.addColorStop(0, 'rgba(255,240,225,0.25)');
  fg.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = fg;
  ctx.fill();
  // hair on top
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.ellipse(0, -s * 11, s * 16.5, s * 10.5, 0, Math.PI, 0);
  ctx.fill();
  if (p.hair2 === 'long' || p.hair2 === 'curl') {
    ctx.beginPath();
    ctx.ellipse(-s * 13, -s * 3, s * 6, s * 12, 0.2, 0, Math.PI * 2);
    ctx.ellipse(s * 13, -s * 3, s * 6, s * 12, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** One stand-in photo: scene `i`, pose `pose` (shifts the people a little). */
export function samplePhoto(i = 0, pose = 0, W = 480, H = 360) {
  const scene = SCENES[i % SCENES.length];
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  // Seamless paper backdrop with a key light behind the subject.
  const g = ctx.createRadialGradient(W * 0.42, H * 0.38, H * 0.05, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.62);
  g.addColorStop(0, scene.bg[0]);
  g.addColorStop(1, scene.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (const p of scene.people) person(ctx, W, H, p, pose);
  return c;
}

const cache = new Map();
/** A set of `n` stand-in photos for one card (cached). */
export function sampleShots(n, seed = 0, W = 480, H = 360) {
  const key = `${n}:${seed}:${W}x${H}`;
  if (!cache.has(key)) cache.set(key, Array.from({ length: n }, (_, k) => samplePhoto(seed, k, W, H)));
  return cache.get(key);
}
