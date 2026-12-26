// Small shared helpers for the studio and zine screens.

import { openDialog, closeDialog, isMobile, canShareFiles } from './device.js';

export const $ = (id) => document.getElementById(id);

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat().filter((c) => c != null));
  return node;
}

export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

let toastTimer;
export function toast(text, ms = 5000) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), ms);
}

/** A friendly confirm / prompt. Resolves to true/false, or the typed text (null when cancelled). */
export function ask({ title, body = '', input = null, ok = 'ok', danger = false }) {
  const dlg = $('askDialog');
  $('askTitle').textContent = title;
  $('askBody').textContent = body;
  $('askBody').hidden = !body;
  const field = $('askInput');
  field.hidden = input == null;
  field.value = input ?? '';
  $('askOk').textContent = ok;
  $('askOk').classList.toggle('btn-danger', danger);
  return new Promise((resolve) => {
    const finish = (value) => {
      $('askForm').onsubmit = null;
      $('askCancel').onclick = null;
      dlg.oncancel = null;
      closeDialog(dlg);
      resolve(value);
    };
    $('askForm').onsubmit = (e) => {
      e.preventDefault();
      finish(input == null ? true : field.value.trim() || null);
    };
    $('askCancel').onclick = () => finish(input == null ? false : null);
    dlg.oncancel = (e) => {
      e.preventDefault();
      finish(input == null ? false : null);
    };
    openDialog(dlg);
    if (input != null) setTimeout(() => field.select(), 30);
  });
}

export async function shareFile(file, title = 'Selfie Studio') {
  try {
    await navigator.share({ files: [file], title });
    return true;
  } catch (err) {
    if (err.name === 'AbortError') return true; // closing the sheet is fine
    throw err;
  }
}

/**
 * Save a file. Phones and tablets open the share sheet so people can tap
 * "Save Image" straight into Photos; everything else downloads it.
 */
export async function saveFile(file) {
  if (isMobile && canShareFiles(file)) {
    try {
      await shareFile(file);
      return;
    } catch {
      /* fall back to a download */
    }
  }
  const url = URL.createObjectURL(file);
  const a = el('a', { href: url, download: file.name, rel: 'noopener' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export function slug(text) {
  return (
    String(text)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_]+/g, '-')
      .slice(0, 40) || 'project'
  );
}

export function timeAgo(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)} d ago`;
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

// Decoded photos, kept for a while so switching cards is instant.
const decoded = new Map();
export async function decodeBlob(key, blob) {
  if (decoded.has(key)) {
    const v = decoded.get(key);
    decoded.delete(key);
    decoded.set(key, v);
    return v;
  }
  const p = (typeof createImageBitmap === 'function' ? createImageBitmap(blob) : loadImg(blob)).catch(() => loadImg(blob));
  decoded.set(key, p);
  while (decoded.size > 48) {
    const [old, v] = decoded.entries().next().value;
    decoded.delete(old);
    v.then((img) => img.close?.()).catch(() => {});
  }
  return p;
}

function loadImg(blob) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => reject(new Error('Could not read that image'));
    img.src = url;
  });
}

export function forgetDecoded(prefix) {
  for (const k of [...decoded.keys()]) if (k.startsWith(prefix)) decoded.delete(k);
}

export { openDialog, closeDialog };
