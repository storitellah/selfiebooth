#!/usr/bin/env node
// Selfie Studio server: serves the booth UI and relays print jobs to a
// Wi-Fi printer (browsers cannot talk to printers directly).
//
//   PORT=8080 PRINTER_URI=ipp://192.168.1.40/ipp/print node server.js

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { PrinterManager } from './lib/printer.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const MAX_UPLOAD = 40 * 1024 * 1024;

const printer = new PrinterManager({
  configPath: process.env.SELFIEBOOTH_CONFIG || path.join(ROOT, 'config.json'),
  envUri: process.env.PRINTER_URI || null,
});

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

function sendJson(res, code, body) {
  const data = JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
  res.end(data);
}

function readBody(req, limit = MAX_UPLOAD) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(Object.assign(new Error('Upload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req) {
  const body = await readBody(req, 64 * 1024);
  try {
    return body.length ? JSON.parse(body.toString('utf8')) : {};
  } catch {
    throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  }
}

function serveStatic(req, res, pathname) {
  const rel = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') res.end();
    else fs.createReadStream(file).pipe(res);
  });
}

async function handleApi(req, res, url) {
  const route = `${req.method} ${url.pathname}`;
  switch (route) {
    case 'GET /api/printer':
      return sendJson(res, 200, await printer.status());

    case 'POST /api/printer': {
      const body = await readJson(req);
      if ('uri' in body) {
        try {
          await printer.setPrinterFrom(body.uri ? String(body.uri).trim() : null);
        } catch (err) {
          return sendJson(res, 400, { ok: false, message: err.message });
        }
      }
      printer.setOptions(body);
      return sendJson(res, 200, await printer.status());
    }

    case 'GET /api/printer/check': {
      // Try an address before saving it: model, readiness and paper.
      const input = String(url.searchParams.get('uri') || '').trim();
      if (!input) return sendJson(res, 400, { ok: false, message: 'Enter the printer’s IP address, e.g. 192.168.1.40' });
      let uri = input;
      try {
        uri = await printer.resolve(input);
        return sendJson(res, 200, { ok: true, uri, ...(await printer.check(uri)) });
      } catch (err) {
        return sendJson(res, 200, { ok: false, uri, message: err.message });
      }
    }

    case 'GET /api/printers':
      return sendJson(res, 200, { printers: await printer.discover({ force: url.searchParams.has('refresh') }) });

    case 'POST /api/print': {
      const type = (req.headers['content-type'] || '').split(';')[0].trim();
      const MAGIC = { 'image/jpeg': [0xff, 0xd8], 'image/pwg-raster': [0x52, 0x61, 0x53, 0x32], 'image/urf': [0x55, 0x4e, 0x49, 0x52] };
      if (!MAGIC[type]) return sendJson(res, 415, { ok: false, message: 'Send the sheet as image/jpeg (or image/pwg-raster / image/urf)' });
      const doc = await readBody(req);
      if (!MAGIC[type].every((b, i) => doc[i] === b)) return sendJson(res, 400, { ok: false, message: `Not a valid ${type} file` });
      const copies = Math.min(10, Math.max(1, Number(url.searchParams.get('copies')) || 1));
      const jobName = url.searchParams.has('test') ? 'Selfie Studio test print' : undefined;
      const result = await printer.print(doc, { copies, jobName, type });
      return sendJson(res, result.ok ? 200 : result.needsRaster ? 409 : 502, result);
    }

    default:
      return sendJson(res, 404, { ok: false, message: 'Unknown endpoint' });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
    else if (req.method === 'GET' || req.method === 'HEAD') serveStatic(req, res, url.pathname);
    else res.writeHead(405).end();
  } catch (err) {
    if (!res.headersSent) sendJson(res, err.status || 500, { ok: false, message: err.message });
    else res.end();
  }
});

server.listen(PORT, HOST, () => {
  const lan = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => `http://${i.address}:${PORT}`);
  console.log(`\n  Selfie Studio by Storitellah is running`);
  console.log(`  ➜ This computer: http://localhost:${PORT}`);
  for (const u of lan) console.log(`  ➜ On your network: ${u}  (camera needs https or localhost)`);
  console.log(`\n  Searching for Wi-Fi printers…`);
  // Keep looking, so a printer that is switched on or paired later is picked up.
  setInterval(() => {
    if (!printer.config.uri) printer.discover({ force: true }).catch(() => {});
  }, 20000).unref();
  printer.discover({ force: true }).then((found) => {
    if (found.length) for (const p of found) console.log(`  🖨  ${p.name} — ${p.uri}`);
    else {
      console.log('  No printers found yet. The booth keeps looking (Bonjour + a scan of this Wi-Fi).');
      if (process.platform === 'darwin') console.log('  Mac: if macOS asked to "find devices on your local network", choose Allow (System Settings → Privacy & Security → Local Network).');
    }
    if (printer.config.uri) console.log(`  Using printer: ${printer.config.uri}`);
  });
});
