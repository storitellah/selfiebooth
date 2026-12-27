// Printer selection + status. Supports:
//   ipp://host[:port]/path   Wi-Fi / network printers (AirPrint, Mopria, IPP Everywhere)
//   ipps://...               same over TLS
//   cups:QUEUE_NAME          a printer already installed in CUPS on this machine

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { getPrinterAttributes, printDocument, summariseStatus, mediaSize } from './ipp.js';
import { buildPdf } from '../public/js/pdf.js';
import { discoverPrinters } from './mdns.js';
import { scanForPrinters, probePrinter } from './scan.js';

export class PrinterManager {
  constructor({ configPath, envUri, scan = {} } = {}) {
    this.scanOptions = scan; // tests can point the network scan at specific hosts/port
    this.configPath = configPath;
    this.config = { uri: null, borderless: true };
    this.discovered = [];
    this.autoUri = null;
    this.lastDiscovery = 0;
    this.lastScan = 0;
    this.scanned = [];
    this.load();
    if (envUri) this.config.uri = envUri;
  }

  load() {
    if (!this.configPath) return;
    try {
      const saved = JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
      this.config = { ...this.config, ...saved };
    } catch {
      /* first run */
    }
  }

  save() {
    if (!this.configPath) return;
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
  }

  /** The printer we'll actually use: manual choice, else first one discovered. */
  get activeUri() {
    return this.config.uri || this.autoUri;
  }

  setPrinter(uri) {
    if (uri && !/^(ipps?|https?):\/\/|^cups:/i.test(uri)) {
      throw new Error('Printer must be an ipp://, ipps:// or cups: address');
    }
    this.config.uri = uri || null;
    this.save();
  }

  /** Accept "192.168.100.102", "printer.local" or a full address; find the working IPP path. */
  async resolve(input) {
    const text = String(input || '').trim();
    if (!text || /^cups:/i.test(text)) return text || null;
    const { uri } = await probePrinter(text);
    return uri;
  }

  async setPrinterFrom(input) {
    this.setPrinter(await this.resolve(input));
  }

  setOptions({ borderless }) {
    if (typeof borderless === 'boolean') this.config.borderless = borderless;
    this.save();
  }

  async discover({ force = false } = {}) {
    if (!force && Date.now() - this.lastDiscovery < 15000) return this.discovered;
    this.lastDiscovery = Date.now();
    const [ipp, found, cups] = await Promise.all([discoverPrinters(), ippfindPrinters(), listCupsPrinters()]);
    const seen = new Set();
    const net = [...ipp, ...found].filter((p) => {
      const key = `${p.host}:${p.port}`.toLowerCase();
      return !seen.has(key) && seen.add(key);
    });
    // Bonjour can be blocked by the router; then ask every address on the
    // Wi-Fi directly (at most once a minute — it takes a few seconds).
    if (!net.length && Date.now() - this.lastScan > (force ? 20000 : 60000)) {
      this.lastScan = Date.now();
      this.scanned = await scanForPrinters(this.scanOptions).catch(() => []);
    }
    for (const p of this.scanned) {
      const key = `${p.host}:${p.port}`.toLowerCase();
      if (!seen.has(key) && seen.add(key)) net.push(p);
    }
    // Keep the last printer that worked, so a restart reconnects at once.
    const remembered = this.config.lastPrinter;
    if (remembered && !net.some((p) => p.uri === remembered.uri) && !remembered.uri.startsWith('cups:')) net.push({ ...remembered, remembered: true });
    this.discovered = [...net.map((p) => ({ ...p, transport: 'wifi' })), ...cups];
    if (!this.discovered.some((p) => p.uri === this.autoUri)) {
      this.autoUri = this.discovered.find((p) => !p.remembered)?.uri || remembered?.uri || null;
    }
    return this.discovered;
  }

  async status() {
    if (!this.activeUri) await this.discover();
    const uri = this.activeUri;
    const base = { uri, source: this.config.uri ? 'manual' : uri ? 'auto' : null, borderless: this.config.borderless };
    if (!uri) return { ...base, connected: false, ready: false, message: 'No printer found on this network' };
    try {
      const s = await this.check(uri);
      const known = this.discovered.find((p) => p.uri === uri);
      if (!uri.startsWith('cups:') && this.config.lastPrinter?.uri !== uri) {
        this.config.lastPrinter = { uri, name: s.name || known?.name || uri, host: known?.host, port: known?.port };
        this.save();
      }
      const transport = known?.transport || (uri.startsWith('cups:') ? null : 'wifi');
      return { ...base, connected: true, ...s, transport, name: s.name || known?.name || uri };
    } catch (err) {
      // An auto-picked printer may have gone away; look for another one.
      if (!this.config.uri) {
        if (this.autoUri === this.config.lastPrinter?.uri) this.autoUri = null;
        this.discover().catch(() => {});
      }
      return { ...base, connected: false, ready: false, message: err.message };
    }
  }

  /** Ask a printer what it is, whether it's ready and which paper to use. */
  async check(uri) {
    const s = uri.startsWith('cups:') ? await cupsStatus(uri.slice(5)) : summariseStatus(await getPrinterAttributes(uri));
    this.lastCheck = { uri, at: Date.now(), status: s };
    return s;
  }

  /**
   * Print a document. `type` is what the booth sent: image/jpeg (the normal
   * case) or a raster it prepared for printers that take neither JPEG nor PDF.
   * JPEG goes as-is when the printer takes it, else wrapped in a one-page PDF;
   * if the printer only takes raster, the reply says which (`needsRaster`) so
   * the booth can re-send it in that format.
   */
  async print(jpeg, { copies = 1, jobName, type = 'image/jpeg' } = {}) {
    const uri = this.activeUri;
    if (!uri) throw new Error('No printer connected');
    jobName = jobName || `Photo strips ${new Date().toISOString().slice(0, 19).replace('T', ' ')}`;
    const fresh = this.lastCheck?.uri === uri && Date.now() - this.lastCheck.at < 60000;
    const s = fresh ? this.lastCheck.status : await this.check(uri);
    if (uri.startsWith('cups:')) return cupsPrint(uri.slice(5), jpeg, { copies, jobName, borderless: this.config.borderless, media: s.paper?.keyword });
    const size = mediaSize(s.paper?.keyword) || {};
    const opts = { copies, jobName, borderless: this.config.borderless, media: { keyword: s.paper?.keyword, ...size } };
    if (type !== 'image/jpeg') return printDocument(uri, jpeg, { ...opts, format: type });
    const format = s.format || (s.jpeg === false ? null : 'image/jpeg');
    if (format === 'image/jpeg') return printDocument(uri, jpeg, { ...opts, format });
    if (format === 'application/pdf') {
      const wmm = s.paper?.wmm || 101.6;
      const hmm = s.paper?.hmm || 152.4;
      const pdf = buildPdf([{ jpeg: new Uint8Array(jpeg), width: (wmm / 25.4) * 72, height: (hmm / 25.4) * 72 }], { title: jobName });
      return printDocument(uri, pdf, { ...opts, format });
    }
    if (format === 'image/pwg-raster' || format === 'image/urf') {
      return { ok: false, needsRaster: format, dpi: pickDpi(format === 'image/pwg-raster' ? s.pwgResolutions : s.urfResolutions), mediaName: s.paper?.keyword || '', message: 'Preparing a raster version for this printer…' };
    }
    return { ok: false, message: `${s.name || 'This printer'} doesn't accept photos over the network. Add it in your computer's printer settings and pick it from the list instead.` };
  }
}

function pickDpi(list = []) {
  const ok = list.filter((d) => d >= 150 && d <= 600);
  if (!ok.length) return 300;
  return ok.includes(300) ? 300 : ok.reduce((a, b) => (Math.abs(b - 300) < Math.abs(a - 300) ? b : a));
}

// ---------------------------------------------------------------------------
// CUPS helpers (optional — only used when `lp`/`lpstat` exist)

function run(cmd, args, input) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(cmd, args);
    } catch {
      resolve({ code: -1, out: '', err: 'not available' });
      return;
    }
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', () => resolve({ code: -1, out, err: 'not available' }));
    child.on('close', (code) => resolve({ code, out, err }));
    if (input) child.stdin.end(input);
    else child.stdin.end();
  });
}

/** How a printer is connected, from its CUPS device URI. */
export function transportFromDeviceUri(uri = '') {
  const scheme = String(uri).split(':')[0].toLowerCase();
  if (/^(bluetooth|bth|bt|btspp)$/.test(scheme) || /bluetooth/i.test(uri)) return 'bluetooth';
  if (scheme === 'usb' || scheme === 'ippusb') return 'usb';
  if (/^(dnssd|mdns|ipp|ipps|http|https|socket|lpd|smb)$/.test(scheme)) return 'wifi';
  return null;
}

/** Parse `lpstat -v` ("device for NAME: URI") into { NAME: URI }. */
export function parseLpstatDevices(text) {
  const out = {};
  for (const line of String(text).split('\n')) {
    const m = line.match(/^device for (.+?):\s*(\S+)/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

async function listCupsPrinters() {
  const { code, out } = await run('lpstat', ['-e']);
  if (code !== 0) return [];
  const devices = parseLpstatDevices((await run('lpstat', ['-v'])).out);
  return out
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((name) => {
      const transport = transportFromDeviceUri(devices[name]);
      const label = transport === 'bluetooth' ? 'Bluetooth' : transport === 'usb' ? 'USB' : 'this computer';
      return { name: `${name.replace(/_/g, ' ')} (${label})`, uri: `cups:${name}`, model: null, transport };
    });
}

// Paper names CUPS/macOS drivers use for 4×6-ish photo paper, with sizes in mm.
const CUPS_PAPER = [
  [/^(4x6|w288h432|na_index-4x6.*|Photo4x6|Index4x6)$/i, 101.6, 152.4],
  [/^(Postcard|jpn_hagaki.*|Hagaki|100x148mm)$/i, 100, 148],
  [/^(10x15cm|100x150mm|om_photo-10x15.*)$/i, 100, 150],
];

/**
 * From `lpoptions -p NAME -l`, pick the PageSize closest to 4×6 — "Postcard"
 * on a Canon SELPHY — preferring its borderless ("Fullbleed") variant.
 */
export function pickCupsPageSize(lpoptionsText, borderless = true) {
  const line = String(lpoptionsText)
    .split('\n')
    .find((l) => /^(PageSize|media)\b/i.test(l));
  if (!line) return null;
  const sizes = line
    .split(':')
    .slice(1)
    .join(':')
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/^\*/, ''));
  for (const [re, wmm, hmm] of CUPS_PAPER) {
    const base = sizes.filter((t) => re.test(t.replace(/\.(Fullbleed|Borderless|FB)$/i, '')));
    if (!base.length) continue;
    const edge = base.find((t) => /\.(Fullbleed|Borderless|FB)$/i.test(t));
    const plain = base.find((t) => !/\.(Fullbleed|Borderless|FB)$/i.test(t));
    return { keyword: (borderless && edge) || plain || base[0], wmm, hmm };
  }
  return null;
}

async function cupsStatus(name) {
  const { code, out, err } = await run('lpstat', ['-p', name]);
  if (code !== 0) throw new Error(err.trim() || `CUPS printer ${name} not found`);
  const disabled = /disabled/i.test(out);
  const paper = pickCupsPageSize((await run('lpoptions', ['-p', name, '-l'])).out) || { keyword: null, wmm: 101.6, hmm: 152.4 };
  return {
    name: name.replace(/_/g, ' '),
    model: null,
    state: disabled ? 'stopped' : /printing/i.test(out) ? 'processing' : 'idle',
    reasons: [],
    ready: !disabled,
    supports4x6: true,
    paper,
    jpeg: true,
  };
}

async function cupsPrint(name, jpeg, { copies, jobName, borderless, media }) {
  const base = ['-d', name, '-n', String(copies), '-t', jobName, '-o', 'fit-to-page', '-o', 'print-quality=5'];
  const tries = [media, borderless ? '4x6.Borderless' : null, '4x6', null].filter((m, i, a) => m !== undefined && a.indexOf(m) === i);
  let res;
  for (const m of tries) {
    res = await run('lp', m ? [...base, '-o', `media=${m}`] : base, jpeg);
    if (res.code === 0) break;
  }
  if (res.code !== 0) return { ok: false, message: res.err.trim() || 'lp failed' };
  const m = res.out.match(/request id is (\S+)/);
  return { ok: true, jobId: m ? m[1] : null };
}

/** Printers found by `ippfind` (ships with CUPS on macOS and Linux). */
async function ippfindPrinters() {
  const { code, out } = await run('ippfind', ['-T', '3', '_ipp._tcp']);
  if (code !== 0 && !out) return [];
  return parseIppfind(out);
}

export function parseIppfind(text) {
  const printers = [];
  for (const line of String(text).split('\n')) {
    const uri = line.trim();
    if (!/^ipps?:\/\//i.test(uri)) continue;
    try {
      const u = new URL(uri);
      const host = u.hostname.replace(/\.$/, '');
      const port = Number(u.port) || 631;
      const name = decodeURIComponent(host.replace(/\.local$/i, '')).replace(/[-_]+/g, ' ');
      printers.push({ name, model: null, host, port, uri: `ipp://${host}:${port}${u.pathname}` });
    } catch {
      /* not a URI */
    }
  }
  return printers;
}
