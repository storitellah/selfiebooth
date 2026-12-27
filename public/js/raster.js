// Raster print formats for printers that accept neither JPEG nor PDF:
//   PWG Raster (image/pwg-raster) – the IPP Everywhere / Mopria standard
//   Apple Raster (image/urf)      – what AirPrint printers always accept
// Both carry 24-bit sRGB pixels with the same simple run-length compression.
// Works in the browser and in Node (pure functions on byte arrays).

/**
 * Compress one row of RGB pixels with the PackBits-style scheme shared by PWG
 * and URF: a count byte n then either n+1 copies of one pixel (n 0…127) or
 * 257−n literal pixels (n 129…255).
 */
function packRow(row, width, out) {
  let x = 0;
  while (x < width) {
    const p = x * 3;
    // Count repeats of this pixel.
    let run = 1;
    while (x + run < width && run < 128 && row[p] === row[(x + run) * 3] && row[p + 1] === row[(x + run) * 3 + 1] && row[p + 2] === row[(x + run) * 3 + 2]) run++;
    if (run > 1) {
      out.push(run - 1, row[p], row[p + 1], row[p + 2]);
      x += run;
      continue;
    }
    // Literal pixels until the next repeat.
    let lit = 1;
    while (x + lit < width && lit < 128) {
      const q = (x + lit) * 3;
      if (x + lit + 1 < width && row[q] === row[q + 3] && row[q + 1] === row[q + 4] && row[q + 2] === row[q + 5]) break;
      lit++;
    }
    out.push(257 - lit);
    for (let k = 0; k < lit * 3; k++) out.push(row[p + k]);
    x += lit;
  }
}

/** Compress a page: each line starts with a line-repeat count (0 = once). */
function packPage(rgb, width, height) {
  const out = [];
  const stride = width * 3;
  let y = 0;
  while (y < height) {
    const row = rgb.subarray(y * stride, (y + 1) * stride);
    let rep = 0;
    while (y + rep + 1 < height && rep < 255) {
      const next = rgb.subarray((y + rep + 1) * stride, (y + rep + 2) * stride);
      let same = true;
      for (let i = 0; i < stride; i++) {
        if (next[i] !== row[i]) {
          same = false;
          break;
        }
      }
      if (!same) break;
      rep++;
    }
    out.push(rep);
    packRow(row, width, out);
    y += rep + 1;
  }
  return Uint8Array.from(out);
}

/** RGBA (canvas ImageData) → packed RGB. */
export function rgbaToRgb(rgba) {
  const n = rgba.length / 4;
  const rgb = new Uint8Array(n * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    rgb[j] = rgba[i];
    rgb[j + 1] = rgba[i + 1];
    rgb[j + 2] = rgba[i + 2];
  }
  return rgb;
}

function concat(parts) {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

function putString(view, offset, text, max = 64) {
  for (let i = 0; i < Math.min(text.length, max - 1); i++) view.setUint8(offset + i, text.charCodeAt(i));
}

/**
 * One-page PWG Raster document.
 * opts: { dpi, copies, mediaName (e.g. "na_index-4x6_4x6in") }
 */
export function encodePwg(rgb, width, height, { dpi = 300, copies = 1, mediaName = '' } = {}) {
  const header = new ArrayBuffer(1796);
  const v = new DataView(header);
  putString(v, 0, 'PwgRaster');
  v.setUint32(276, dpi); // HWResolution
  v.setUint32(280, dpi);
  v.setUint32(340, copies); // NumCopies
  v.setUint32(352, Math.round((width * 72) / dpi)); // PageSize, points
  v.setUint32(356, Math.round((height * 72) / dpi));
  v.setUint32(372, width); // cupsWidth
  v.setUint32(376, height); // cupsHeight
  v.setUint32(384, 8); // BitsPerColor
  v.setUint32(388, 24); // BitsPerPixel
  v.setUint32(392, width * 3); // BytesPerLine
  v.setUint32(396, 0); // chunky colour order
  v.setUint32(400, 19); // sRGB
  v.setUint32(420, 3); // NumColors
  v.setUint32(452, 1); // TotalPageCount
  v.setInt32(456, 1); // CrossFeedTransform
  v.setInt32(460, 1); // FeedTransform
  v.setUint32(480, 0xffffff); // AlternatePrimary
  if (mediaName) putString(v, 1732, mediaName);
  const sync = new Uint8Array([0x52, 0x61, 0x53, 0x32]); // "RaS2"
  return concat([sync, new Uint8Array(header), packPage(rgb, width, height)]);
}

/** One-page Apple Raster (URF) document. */
export function encodeUrf(rgb, width, height, { dpi = 300, quality = 5 } = {}) {
  const file = new Uint8Array(12);
  const fv = new DataView(file.buffer);
  for (const [i, c] of [...'UNIRAST'].entries()) file[i] = c.charCodeAt(0);
  fv.setUint32(8, 1); // pages
  const page = new Uint8Array(32);
  const pv = new DataView(page.buffer);
  pv.setUint8(0, 24); // bits per pixel
  pv.setUint8(1, 1); // sRGB
  pv.setUint8(2, 1); // simplex
  pv.setUint8(3, quality === 5 ? 5 : 4);
  pv.setUint32(12, width);
  pv.setUint32(16, height);
  pv.setUint32(20, dpi);
  return concat([file, page, packPage(rgb, width, height)]);
}

/** Decode a packed page (for tests and the printer simulator). */
export function unpackPage(data, width, height) {
  const out = new Uint8Array(width * height * 3);
  const stride = width * 3;
  let i = 0;
  let y = 0;
  while (y < height) {
    const rep = data[i++];
    const row = new Uint8Array(stride);
    let x = 0;
    while (x < width) {
      const n = data[i++];
      if (n <= 127) {
        for (let k = 0; k <= n; k++) row.set(data.subarray(i, i + 3), (x + k) * 3);
        i += 3;
        x += n + 1;
      } else {
        const count = 257 - n;
        row.set(data.subarray(i, i + count * 3), x * 3);
        i += count * 3;
        x += count;
      }
    }
    for (let r = 0; r <= rep && y < height; r++, y++) out.set(row, y * stride);
  }
  return out;
}

/** Pick the format and resolution to send, from a printer status summary. */
export function rasterPlan(status = {}) {
  const formats = status.formats || [];
  if (formats.includes('image/pwg-raster')) return { type: 'image/pwg-raster', dpi: pickDpi(status.pwgResolutions) };
  if (formats.includes('image/urf')) return { type: 'image/urf', dpi: pickDpi(status.urfResolutions) };
  return null;
}

function pickDpi(list = []) {
  const ok = list.filter((d) => d >= 150 && d <= 600);
  if (!ok.length) return 300;
  return ok.includes(300) ? 300 : ok.reduce((a, b) => (Math.abs(b - 300) < Math.abs(a - 300) ? b : a));
}
