// New in the professional booth: printing to any printer (JPEG → PDF → PWG /
// Apple raster), Bluetooth ESC/POS, draggable sticker placements, vector
// frames and the Snapseed-style looks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startSelphy } from './helpers/selphy-sim.js';
import { PrinterManager } from '../lib/printer.js';
import { pickFormat } from '../lib/ipp.js';
import { encodePwg, encodeUrf, unpackPage, rgbaToRgb, rasterPlan } from '../public/js/raster.js';
import { ditherToBits, escposImage } from '../public/js/bluetooth.js';
import { normalizeStickers, layoutStickers, hitSticker, nextPlacement, autoPlacements, MAX_STICKERS } from '../public/js/stickers.js';
import { FRAMES, FRAME_GROUPS, getFrame } from '../public/js/frames.js';
import { GROUPS, LOOKS, getLook, buildTables, processPixels, localContrast } from '../public/js/filters.js';
import { TEMPLATES } from '../public/js/templates.js';

// Header-only JPEG (SOI, JFIF, SOF0 1200×1800, EOI): enough for the PDF writer to read its size.
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1, 1, 44, 1, 44, 0, 0, 0xff, 0xc0, 0, 17, 8, 0x07, 0x08, 0x04, 0xb0, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9]);

// ── Printing ───────────────────────────────────────────────

test('pickFormat prefers JPEG, then PDF, then PWG raster, then Apple raster', () => {
  assert.equal(pickFormat([]), 'image/jpeg');
  assert.equal(pickFormat(['application/pdf', 'image/jpeg']), 'image/jpeg');
  assert.equal(pickFormat(['application/pdf', 'image/urf']), 'application/pdf');
  assert.equal(pickFormat(['image/urf', 'image/pwg-raster']), 'image/pwg-raster');
  assert.equal(pickFormat(['image/urf']), 'image/urf');
  assert.equal(pickFormat(['application/postscript']), null);
});

async function withPrinter(opts, fn) {
  const printer = await startSelphy(opts);
  const tmp = path.join(os.tmpdir(), `selfie-booth-${process.pid}-${printer.port}.json`);
  try {
    await fn(printer, new PrinterManager({ configPath: tmp, envUri: printer.uri }));
  } finally {
    fs.rmSync(tmp, { force: true });
    await printer.close();
  }
}

test('a printer without JPEG gets the photo wrapped in a PDF page', async () => {
  await withPrinter({ formats: ['application/pdf'] }, async (printer, pm) => {
    const result = await pm.print(jpeg, { copies: 1 });
    assert.equal(result.ok, true, result.message);
    const job = printer.jobs[0];
    assert.equal(job.attrs['document-format'], 'application/pdf');
    assert.equal(Buffer.from(job.data.subarray(0, 5)).toString(), '%PDF-');
    assert.ok(Buffer.from(job.data).includes(jpeg), 'the JPEG is embedded unchanged');
  });
});

test('a raster-only printer asks for a raster, then prints the raster it is sent', async () => {
  await withPrinter({ formats: ['image/urf'] }, async (printer, pm) => {
    const first = await pm.print(jpeg, { copies: 1 });
    assert.equal(first.ok, false);
    assert.equal(first.needsRaster, 'image/urf');
    assert.equal(first.dpi, 300);
    const rgb = new Uint8Array(4 * 3 * 3).fill(200);
    const urf = encodeUrf(rgb, 4, 3, { dpi: first.dpi });
    const second = await pm.print(Buffer.from(urf), { type: 'image/urf' });
    assert.equal(second.ok, true, second.message);
    assert.equal(printer.jobs[0].attrs['document-format'], 'image/urf');
    assert.equal(Buffer.from(printer.jobs[0].data.subarray(0, 8)).toString('latin1'), 'UNIRAST\0');
  });
});

test('rasterPlan picks PWG before URF and a resolution near 300 dpi', () => {
  assert.deepEqual(rasterPlan({ formats: ['image/urf', 'image/pwg-raster'], pwgResolutions: [150, 600] }), { type: 'image/pwg-raster', dpi: 150 });
  assert.deepEqual(rasterPlan({ formats: ['image/urf'], urfResolutions: [300, 600] }), { type: 'image/urf', dpi: 300 });
  assert.equal(rasterPlan({ formats: ['image/jpeg'] }), null);
});

function testImage(w, h) {
  const rgb = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      // Flat areas, runs and noisy literals, so both run types are exercised.
      const v = x < w / 3 ? 255 : x < (2 * w) / 3 ? (x * 7 + y * 13) & 255 : y < h / 2 ? 40 : 90;
      rgb.set([v, (v * 3) & 255, 255 - v], i);
    }
  return rgb;
}

test('PWG and URF rasters decode back to the exact pixels', () => {
  const w = 301;
  const h = 47;
  const rgb = testImage(w, h);
  const pwg = encodePwg(rgb, w, h, { dpi: 300, mediaName: 'na_index-4x6_4x6in' });
  assert.equal(Buffer.from(pwg.subarray(0, 4)).toString('latin1'), 'RaS2');
  const pv = new DataView(pwg.buffer, pwg.byteOffset);
  assert.equal(pv.getUint32(4 + 372), w); // cupsWidth
  assert.equal(pv.getUint32(4 + 376), h); // cupsHeight
  assert.deepEqual(unpackPage(pwg.subarray(4 + 1796), w, h), rgb);

  const urf = encodeUrf(rgb, w, h, { dpi: 300 });
  assert.equal(Buffer.from(urf.subarray(0, 8)).toString('latin1'), 'UNIRAST\0');
  const uv = new DataView(urf.buffer, urf.byteOffset);
  assert.equal(uv.getUint32(8), 1); // page count
  assert.equal(uv.getUint32(12 + 12), w);
  assert.equal(uv.getUint32(12 + 16), h);
  assert.deepEqual(unpackPage(urf.subarray(12 + 32), w, h), rgb);
});

test('rgbaToRgb drops alpha', () => {
  assert.deepEqual([...rgbaToRgb(new Uint8Array([1, 2, 3, 255, 4, 5, 6, 0]))], [1, 2, 3, 4, 5, 6]);
});

// ── Bluetooth (ESC/POS) ────────────────────────────────────

test('dithering turns black and white pixels into ESC/POS bits', () => {
  const w = 10;
  const h = 2;
  const rgba = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const black = i % w < 5;
    rgba.set(black ? [0, 0, 0, 255] : [255, 255, 255, 255], i * 4);
  }
  const { bits, bytesPerRow } = ditherToBits(rgba, w, h);
  assert.equal(bytesPerRow, 2);
  assert.equal(bits[0], 0b11111000);
  assert.equal(bits[1], 0);
  const job = escposImage(bits, bytesPerRow, h);
  assert.deepEqual([...job.subarray(0, 2)], [0x1b, 0x40]); // ESC @
  assert.deepEqual([...job.subarray(5, 9)], [0x1d, 0x76, 0x30, 0x00]); // GS v 0
  assert.equal(job[9], 2);
  assert.equal(job[11], 2);
  assert.equal(job.length, 13 + bits.length + 4);
});

// ── Stickers ───────────────────────────────────────────────

test('old sticker id lists become placements inside the photo', () => {
  const p = normalizeStickers(['heart', 'star', 'crown']);
  assert.equal(p.length, 3);
  for (const s of p) {
    assert.ok(s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1, JSON.stringify(s));
    assert.ok(s.s > 0.05 && s.s < 0.9);
  }
  assert.equal(normalizeStickers(['nope']).length, 0);
});

test('a sticker dragged to the very edge stays there', () => {
  const [p] = normalizeStickers([{ id: 'heart', x: 0, y: 1, s: 0.2, r: 0 }]);
  assert.equal(p.x, 0);
  assert.equal(p.y, 1);
  const [q] = normalizeStickers([{ id: 'heart', x: -3, y: 9, s: 5, r: 0 }]);
  assert.deepEqual([q.x, q.y, q.s], [0, 1, 0.9]);
});

test('placements scale with the photo and can be picked up where they are drawn', () => {
  const placements = [
    { id: 'heart', x: 0.25, y: 0.25, s: 0.2, r: 0 },
    { id: 'star', x: 0.75, y: 0.75, s: 0.2, r: 0 },
  ];
  const area = { x: 100, y: 50, w: 800, h: 600 };
  const drawn = layoutStickers(placements, area);
  assert.deepEqual(drawn[0], { id: 'heart', x: 300, y: 200, size: 120, rot: 0 });
  assert.equal(hitSticker(placements, area, 300, 200), 0);
  assert.equal(hitSticker(placements, area, 700, 500), 1);
  assert.equal(hitSticker(placements, area, 500, 350), -1);
  // The same placements on a print-size photo land in the same relative spot.
  const big = layoutStickers(placements, { x: 0, y: 0, w: 2400, h: 1800 });
  assert.deepEqual([big[1].x, big[1].y, big[1].size], [1800, 1350, 360]);
});

test('new stickers find a free spot and the shelf is capped', () => {
  const list = [];
  for (let i = 0; i < 6; i++) list.push(nextPlacement(list, 'heart'));
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) assert.ok(Math.hypot(list[i].x - list[j].x, list[i].y - list[j].y) > 0.01, 'stickers overlap');
  assert.ok(autoPlacements(Array(20).fill('star')).length <= MAX_STICKERS);
});

// ── Frames ─────────────────────────────────────────────────

test('frames have unique ids in known groups, and templates use real frames', () => {
  assert.ok(FRAMES.length >= 20);
  assert.equal(new Set(FRAMES.map((f) => f.id)).size, FRAMES.length);
  const groups = new Set(FRAME_GROUPS.map((g) => g.id));
  for (const f of FRAMES) assert.ok(groups.has(f.group), f.id);
  for (const g of FRAME_GROUPS) assert.ok(FRAMES.some((f) => f.group === g.id), g.id);
  assert.equal(getFrame('nope'), null);
  for (const t of TEMPLATES) if (t.style.frame) assert.ok(getFrame(t.style.frame), `${t.id} → ${t.style.frame}`);
  assert.ok(TEMPLATES.some((t) => t.style.frame), 'some templates use frames');
});

// ── Snapseed-style looks ───────────────────────────────────

const px = (r, g, b) => new Uint8ClampedArray([r, g, b, 255]);

test('there is a Snapseed group with its signature edits', () => {
  assert.ok(GROUPS.some((g) => g.id === 'snapseed'));
  const ids = LOOKS.filter((l) => l.group === 'snapseed').map((l) => l.id);
  assert.ok(ids.length >= 20);
  for (const id of ['ss-portrait', 'ss-hdr', 'ss-drama', 'ss-glamour', 'ss-tonal', 'ss-structure', 'ss-retrolux', 'ss-grainy', 'ss-vintage', 'ss-grunge', 'ss-lensblur', 'ss-noir']) assert.ok(ids.includes(id), id);
});

test('Noir is black and white; Bright lifts the image', () => {
  for (const look of [getLook('ss-noir'), getLook('ss-bwcontrast')]) {
    const d = px(200, 90, 40);
    processPixels(d, look, buildTables(look));
    assert.ok(Math.abs(d[0] - d[1]) <= 1 && Math.abs(d[1] - d[2]) <= 1, `${look.id} ${[...d]}`);
  }
  const bright = px(90, 90, 90);
  processPixels(bright, getLook('ss-bright'));
  const plain = px(90, 90, 90);
  processPixels(plain, getLook('natural'));
  assert.ok(bright[1] > plain[1] + 10, `bright ${[...bright]} vs ${[...plain]}`);
});

test('shadows lift dark tones and highlights pull bright ones down', () => {
  const base = getLook('natural');
  const lift = { ...base, shadows: 0.6 };
  const d = px(30, 30, 30);
  processPixels(d, lift, buildTables(lift));
  const ref = px(30, 30, 30);
  processPixels(ref, base, buildTables(base));
  assert.ok(d[0] > ref[0] + 5, `${d[0]} vs ${ref[0]}`);
  const tame = { ...base, highlights: -0.6 };
  const b = px(235, 235, 235);
  processPixels(b, tame, buildTables(tame));
  const rb = px(235, 235, 235);
  processPixels(rb, base, buildTables(base));
  assert.ok(b[0] < rb[0] - 2, `${b[0]} vs ${rb[0]}`);
});

test('structure sharpens detail and smoothing softens flat skin', () => {
  const data = new Uint8ClampedArray([150, 150, 150, 255, 100, 100, 100, 255]);
  const flatData = new Uint8ClampedArray([132, 132, 132, 255, 118, 118, 118, 255]);
  const blur = new Uint8ClampedArray([125, 125, 125, 255, 125, 125, 125, 255]);
  const sharp = localContrast(new Uint8ClampedArray(data), blur, { structure: 0.5 });
  assert.ok(sharp[0] > 150 && sharp[4] < 100);
  const soft = localContrast(new Uint8ClampedArray(flatData), blur, { smooth: 0.8 });
  assert.ok(soft[0] < 132 && soft[4] > 118, `${[...soft]}`);
  // Real edges (big differences from the blur) are left alone by smoothing.
  assert.deepEqual(localContrast(new Uint8ClampedArray(data), blur, { smooth: 0.8 }), data);
});
