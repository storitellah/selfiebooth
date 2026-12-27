// Talks to the booth server's printer relay, with a browser-print fallback.

import { encodePwg, encodeUrf, rgbaToRgb } from './raster.js';

const API = 'api';

export async function getPrinterStatus() {
  try {
    const res = await fetch(`${API}/printer`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { server: true, ...(await res.json()) };
  } catch {
    // Static hosting / opened without the server: only browser printing works.
    return { server: false, connected: false, ready: false };
  }
}

export async function listPrinters(refresh = false) {
  const res = await fetch(`${API}/printers${refresh ? '?refresh=1' : ''}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not scan for printers');
  return (await res.json()).printers;
}

export async function configurePrinter(body) {
  const res = await fetch(`${API}/printer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Could not save printer');
  return json;
}

/** Send the 4x6 JPEG to the Wi-Fi printer via the server. */
export async function checkPrinter(uri) {
  const res = await fetch(`${API}/printer/check?uri=${encodeURIComponent(uri)}`, { cache: 'no-store' });
  return res.json();
}

async function post(body, type, copies, test) {
  const res = await fetch(`${API}/print?copies=${copies}${test ? '&test=1' : ''}`, { method: 'POST', headers: { 'Content-Type': type }, body });
  let json = {};
  try {
    json = await res.json();
  } catch {
    /* non-JSON error */
  }
  return { res, json };
}

/** Turn the sheet JPEG into PWG or Apple raster at the printer's resolution. */
export async function jpegToRaster(jpegBlob, type, dpi = 300, mediaName = '') {
  const bmp = await createImageBitmap(jpegBlob);
  // The JPEG is laid out at 300 dpi; rescale to the printer's resolution.
  const k = dpi / 300;
  const w = Math.round(bmp.width * k);
  const h = Math.round(bmp.height * k);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const rgb = rgbaToRgb(g.getImageData(0, 0, w, h).data);
  c.width = c.height = 0;
  const bytes = type === 'image/urf' ? encodeUrf(rgb, w, h, { dpi }) : encodePwg(rgb, w, h, { dpi, mediaName });
  return new Blob([bytes], { type });
}

/**
 * Send the sheet to the Wi-Fi/Bluetooth/USB printer via the booth app. The app
 * sends JPEG, or a PDF, as the printer prefers; printers that only take raster
 * (many AirPrint and IPP Everywhere models) get PWG or Apple raster.
 */
export async function printViaServer(jpegBlob, copies = 1, { test = false } = {}) {
  let { res, json } = await post(jpegBlob, 'image/jpeg', copies, test);
  if (json.needsRaster) {
    const raster = await jpegToRaster(jpegBlob, json.needsRaster, json.dpi, json.mediaName);
    ({ res, json } = await post(raster, json.needsRaster, copies, test));
  }
  if (!res.ok || !json.ok) throw new Error(json.message || `Printer error (HTTP ${res.status})`);
  return json;
}

/**
 * Print through the browser's dialog using a 4in x 6in @page.
 * Launch Chrome with --kiosk-printing to make this silent.
 */
let lastPrintUrl = null;
export function printViaBrowser(jpegBlob) {
  const img = document.getElementById('printImg');
  // Keep the previous image alive until now: mobile print previews render late.
  if (lastPrintUrl) URL.revokeObjectURL(lastPrintUrl);
  const url = URL.createObjectURL(jpegBlob);
  lastPrintUrl = url;
  return new Promise((resolve) => {
    img.onload = () => {
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        window.removeEventListener('afterprint', done);
        resolve();
      };
      window.addEventListener('afterprint', done);
      window.print();
      // Mobile Safari returns from print() at once and may never fire afterprint.
      setTimeout(done, 2000);
    };
    img.src = url;
  });
}
