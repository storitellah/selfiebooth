// Little illustrated stand-in photos, used to preview templates before
// anyone has taken a picture. Drawn with canvas so nothing is downloaded.

import { createCanvas } from './layout.js';

const SCENES = [
  { bg: ['#ffd6a5', '#ff9f9f'], people: [{ skin: '#8d5a3b', hair: '#1d1410', top: '#3ec7ff', x: 0.5, s: 1, hairStyle: 'puff' }] },
  { bg: ['#bde0fe', '#a2d2ff'], people: [{ skin: '#f1c7a5', hair: '#6b3e1e', top: '#ff6fae', x: 0.36, s: 0.9, hairStyle: 'long' }, { skin: '#5c3a22', hair: '#120c08', top: '#ffc928', x: 0.66, s: 0.95, hairStyle: 'short' }] },
  { bg: ['#caffbf', '#9bf6ff'], people: [{ skin: '#c68b59', hair: '#2b1a10', top: '#8f6bff', x: 0.5, s: 1.05, hairStyle: 'bun' }] },
  { bg: ['#ffc6ff', '#ffadad'], people: [{ skin: '#6f4428', hair: '#0f0a07', top: '#3ecf6e', x: 0.3, s: 0.85, hairStyle: 'puff' }, { skin: '#e8b98f', hair: '#c9822b', top: '#ff8a1e', x: 0.52, s: 0.8, hairStyle: 'long' }, { skin: '#a86b43', hair: '#24160d', top: '#3ec7ff', x: 0.74, s: 0.86, hairStyle: 'short' }] },
  { bg: ['#fdffb6', '#ffd6a5'], people: [{ skin: '#f3d2b3', hair: '#3a2416', top: '#e0283c', x: 0.5, s: 1, hairStyle: 'short' }] },
  { bg: ['#d0f4de', '#a9def9'], people: [{ skin: '#7a4a2c', hair: '#140d09', top: '#ffffff', x: 0.4, s: 0.95, hairStyle: 'bun' }, { skin: '#d9a273', hair: '#4a2c17', top: '#1c2a44', x: 0.64, s: 1, hairStyle: 'short' }] },
];

function person(ctx, W, H, p, pose) {
  const s = (H / 100) * p.s;
  const cx = W * p.x + Math.sin(pose * 1.7 + p.x * 9) * s * 4;
  const headY = H * 0.46 + Math.cos(pose * 2.3 + p.x * 5) * s * 3;
  const tilt = Math.sin(pose * 1.3 + p.x * 7) * 0.12;
  // shoulders
  ctx.fillStyle = p.top;
  ctx.beginPath();
  ctx.ellipse(cx, H + s * 8, s * 34, s * 40, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = p.skin;
  ctx.fillRect(cx - s * 6, headY + s * 14, s * 12, s * 16);
  ctx.save();
  ctx.translate(cx, headY);
  ctx.rotate(tilt);
  // hair behind
  ctx.fillStyle = p.hair;
  if (p.hairStyle === 'long') {
    ctx.beginPath();
    ctx.ellipse(0, s * 6, s * 22, s * 28, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.hairStyle === 'puff') {
    ctx.beginPath();
    ctx.arc(0, -s * 6, s * 27, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(0, -s * 26, s * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  // face
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 17, s * 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // hair on top
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.ellipse(0, -s * 12, s * 18, s * 11, 0, Math.PI, 0);
  ctx.fill();
  if (p.hairStyle !== 'short') {
    ctx.beginPath();
    ctx.ellipse(-s * 12, -s * 6, s * 7, s * 10, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // eyes + smile + cheeks
  const happy = (pose + p.x * 10) % 3;
  ctx.fillStyle = '#1d1410';
  ctx.strokeStyle = '#1d1410';
  ctx.lineWidth = s * 1.6;
  ctx.lineCap = 'round';
  if (happy > 2) {
    for (const ex of [-6, 6]) {
      ctx.beginPath();
      ctx.arc(ex * s, s * 1, s * 3, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(-6 * s, 0, s * 1.8, 0, Math.PI * 2);
    ctx.arc(6 * s, 0, s * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  if (happy > 1) {
    ctx.fillStyle = '#7a2230';
    ctx.ellipse(0, s * 9, s * 6, s * 4.5, 0, 0, Math.PI);
    ctx.fill();
  } else {
    ctx.arc(0, s * 6, s * 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,110,130,0.35)';
  ctx.beginPath();
  ctx.arc(-11 * s, s * 7, s * 3.5, 0, Math.PI * 2);
  ctx.arc(11 * s, s * 7, s * 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One stand-in photo: scene `i`, pose `pose` (changes expressions a little). */
export function samplePhoto(i = 0, pose = 0, W = 480, H = 360) {
  const scene = SCENES[i % SCENES.length];
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, scene.bg[0]);
  g.addColorStop(1, scene.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // soft light spots
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    ctx.arc(((k * 97 + i * 31) % 100) / 100 * W, ((k * 53 + i * 17) % 60) / 100 * H, H * (0.04 + (k % 3) * 0.03), 0, Math.PI * 2);
    ctx.fill();
  }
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
