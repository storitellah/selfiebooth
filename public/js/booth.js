// The booth's saved state: one style (layout, look, paper, frame, stickers…),
// the caption fields, and the film roll of cards made on this device.
// Style lives in localStorage; photos live in IndexedDB (store.js).

import * as store from './store.js';
import { getTemplate, STYLE_KEYS } from './templates.js';
import { getFormat } from './layout.js';
import { normalizeStickers } from './stickers.js';

export const DEFAULT_TEMPLATE = 'photo-booth-1960';
export const DEFAULT_STYLE = {
  format: 'classic',
  look: 'classic',
  backdrop: 'black',
  frame: null,
  stickers: [],
  tilt: false,
  postage: false,
  stampShape: 'portrait',
  captionFont: 'mono',
};

const KEY = 'selfiestudio-booth';

const listeners = new Map();
export function on(event, fn) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(fn);
}
function emit(event, ...args) {
  for (const fn of listeners.get(event) || []) fn(...args);
}

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}
function write() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ template, style, text }));
  } catch {
    /* storage unavailable */
  }
}

export function styleFromTemplate(id) {
  const t = getTemplate(id);
  const s = { ...DEFAULT_STYLE, ...(t ? t.style : {}) };
  return { ...s, stickers: normalizeStickers(s.stickers, getFormat(s.format) && 4 / 3) };
}

const saved = read();
export let template = saved?.template ?? DEFAULT_TEMPLATE;
export let style = saved?.style ? { ...DEFAULT_STYLE, ...saved.style } : styleFromTemplate(DEFAULT_TEMPLATE);
export let text = { caption: '', stampText: '', stampValues: '', ...(saved?.text || {}) };
style.stickers = normalizeStickers(style.stickers || []);
if (!getFormat(style.format) || getFormat(style.format).id !== style.format) style.format = DEFAULT_STYLE.format;

export function updateStyle(patch) {
  style = { ...style, ...patch };
  write();
  emit('style', style);
}

export function updateText(patch) {
  text = { ...text, ...patch };
  write();
  emit('text', text);
}

export function applyTemplate(id) {
  template = id;
  style = styleFromTemplate(id);
  write();
  emit('style', style);
}

/** Does the style still look exactly like the chosen template? */
export function matchesTemplate() {
  const t = getTemplate(template);
  if (!t) return false;
  const want = styleFromTemplate(template);
  return STYLE_KEYS.filter((k) => k !== 'stickers').every((k) => JSON.stringify(style[k] ?? null) === JSON.stringify(want[k] ?? null)) &&
    style.stickers.map((s) => s.id).join() === want.stickers.map((s) => s.id).join();
}

export const shotCount = () => getFormat(style.format).shots;

// ── Film roll ────────────────────────────────────────────────

let rollCache = null;
export async function sessions() {
  if (!rollCache) rollCache = await store.listSessions().catch(() => []);
  return rollCache;
}

export async function addSession({ shots, takenAt, thumb }) {
  const session = { id: store.newId('s'), takenAt: +takenAt, format: style.format, shots, thumb };
  await store.putSession(session);
  (await sessions()).unshift(session);
  store.requestPersistence();
  emit('sessions');
  return session;
}

export async function updateSession(session) {
  await store.putSession(session);
  emit('sessions');
}

export async function removeSession(id) {
  await store.deleteSession(id);
  rollCache = (await sessions()).filter((s) => s.id !== id);
  emit('sessions');
}

export async function clearRoll() {
  await store.clearSessions();
  rollCache = [];
  emit('sessions');
}
