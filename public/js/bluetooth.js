// Direct Bluetooth printing from the browser (Chrome, Edge, Opera on desktop
// and Android) to the small thermal photo printers sold for phones: most
// speak ESC/POS over Bluetooth Low Energy. The photo is dithered to black and
// white and sent as a raster image. No app or computer needed.

const SERVICES = [
  { service: '000018f0-0000-1000-8000-00805f9b34fb', char: '00002af1-0000-1000-8000-00805f9b34fb' },
  { service: 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', char: 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f' },
  { service: '49535343-fe7d-4ae5-8fa9-9fafd205e455', char: '49535343-8841-43f4-a8d4-ecbe34729bb3' },
  { service: '0000ff00-0000-1000-8000-00805f9b34fb', char: '0000ff02-0000-1000-8000-00805f9b34fb' },
];

export const bluetoothSupported = () => typeof navigator !== 'undefined' && !!navigator.bluetooth?.requestDevice;

let printer = null; // { device, char, name, width }

export const bluetoothPrinter = () => printer;

/** Ask the user to pick a Bluetooth printer (needs a click). */
export async function connectBluetooth({ width = 384 } = {}) {
  if (!bluetoothSupported()) throw new Error('This browser can’t use Bluetooth. Try Chrome or Edge on a computer or Android phone.');
  const device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERVICES.map((s) => s.service) });
  const server = await device.gatt.connect();
  let char = null;
  for (const s of SERVICES) {
    try {
      const svc = await server.getPrimaryService(s.service);
      char = await svc.getCharacteristic(s.char);
      break;
    } catch {
      /* try the next known service */
    }
  }
  if (!char) {
    // Fall back to any writable characteristic on any service.
    for (const svc of await server.getPrimaryServices().catch(() => [])) {
      for (const c of await svc.getCharacteristics().catch(() => [])) {
        if (c.properties.write || c.properties.writeWithoutResponse) {
          char = c;
          break;
        }
      }
      if (char) break;
    }
  }
  if (!char) {
    server.disconnect();
    throw new Error(`${device.name || 'That device'} doesn’t look like a Bluetooth printer.`);
  }
  printer = { device, char, name: device.name || 'Bluetooth printer', width };
  device.addEventListener('gattserverdisconnected', () => {
    if (printer?.device === device) printer.connected = false;
  });
  printer.connected = true;
  return printer;
}

export function disconnectBluetooth() {
  printer?.device.gatt.disconnect();
  printer = null;
}

/** Floyd–Steinberg dither of RGBA pixels to 1-bit rows, ESC/POS bit order. */
export function ditherToBits(rgba, w, h) {
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = rgba[i * 4 + 3] / 255;
    const l = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
    lum[i] = l * a + 255 * (1 - a);
  }
  const bytesPerRow = Math.ceil(w / 8);
  const bits = new Uint8Array(bytesPerRow * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const old = lum[i];
      const black = old < 128;
      const err = old - (black ? 0 : 255);
      if (black) bits[y * bytesPerRow + (x >> 3)] |= 0x80 >> (x & 7);
      if (x + 1 < w) lum[i + 1] += (err * 7) / 16;
      if (y + 1 < h) {
        if (x > 0) lum[i + w - 1] += (err * 3) / 16;
        lum[i + w] += (err * 5) / 16;
        if (x + 1 < w) lum[i + w + 1] += err / 16;
      }
    }
  }
  return { bits, bytesPerRow };
}

/** ESC/POS job: init, centred raster image (GS v 0), feed. */
export function escposImage(bits, bytesPerRow, h) {
  const head = [0x1b, 0x40, 0x1b, 0x61, 0x01, 0x1d, 0x76, 0x30, 0x00, bytesPerRow & 0xff, bytesPerRow >> 8, h & 0xff, h >> 8];
  const tail = [0x0a, 0x0a, 0x0a, 0x0a];
  const out = new Uint8Array(head.length + bits.length + tail.length);
  out.set(head, 0);
  out.set(bits, head.length);
  out.set(tail, head.length + bits.length);
  return out;
}

/** Print an image (a card) on the connected Bluetooth printer. */
export async function printBluetooth(image) {
  if (!printer?.connected) throw new Error('Connect a Bluetooth printer first.');
  const w = printer.width;
  const srcW = image.width;
  const srcH = image.height;
  const rotate = srcW > srcH; // print wide cards sideways so they use the paper's length
  const h = Math.round(w * (rotate ? srcW / srcH : srcH / srcW));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  if (rotate) {
    g.translate(w, 0);
    g.rotate(Math.PI / 2);
    g.drawImage(image, 0, 0, h, w);
  } else g.drawImage(image, 0, 0, w, h);
  const { bits, bytesPerRow } = ditherToBits(g.getImageData(0, 0, w, h).data, w, h);
  c.width = c.height = 0;
  const job = escposImage(bits, bytesPerRow, h);
  const chunk = 180;
  const fast = printer.char.properties.writeWithoutResponse && printer.char.writeValueWithoutResponse;
  for (let i = 0; i < job.length; i += chunk) {
    const part = job.subarray(i, i + chunk);
    if (fast) {
      await printer.char.writeValueWithoutResponse(part);
      if ((i / chunk) % 20 === 19) await new Promise((r) => setTimeout(r, 30));
    } else await printer.char.writeValue(part);
  }
  return { ok: true };
}
