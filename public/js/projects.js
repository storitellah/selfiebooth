// Projects: one per event or idea. Each keeps its own style, captions, film
// roll and zine. Several can be open at once as tabs; everything autosaves.

import * as store from './store.js';
import { getTemplate, STYLE_KEYS } from './templates.js';
import { getFormat } from './layout.js';

export const DEFAULT_STYLE = {
  format: 'classic',
  look: 'natural',
  backdrop: 'black',
  frame: null,
  stickers: [],
  tilt: false,
  postage: false,
  stampShape: 'portrait',
  captionFont: 'serif',
};

const OPEN_KEY = 'selfiestudio-open';
const ACTIVE_KEY = 'selfiestudio-active';

const listeners = new Map();
export function on(event, fn) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(fn);
}
function emit(event, ...args) {
  for (const fn of listeners.get(event) || []) fn(...args);
}

const ls = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable */
    }
  },
};

export let current = null;
let openIds = [];
const cache = new Map(); // id → project (open ones)
const sessionCache = new Map(); // projectId → sessions

export function styleFromTemplate(templateId) {
  const t = getTemplate(templateId);
  return { ...DEFAULT_STYLE, ...(t ? t.style : {}) };
}

export function makeProject({ name = 'Untitled project', template = null, style = null } = {}) {
  const now = Date.now();
  return {
    id: store.newId('p'),
    name: String(name).trim().slice(0, 60) || 'Untitled project',
    template,
    style: { ...DEFAULT_STYLE, ...(style || (template ? styleFromTemplate(template) : {})) },
    text: { caption: '', stampText: '', stampValues: '' },
    zine: null,
    count: 0,
    cover: null,
    createdAt: now,
    updatedAt: now,
  };
}

/** Does the project still look exactly like its template? */
export function matchesTemplate(project) {
  const t = getTemplate(project.template);
  if (!t) return false;
  const want = { ...DEFAULT_STYLE, ...t.style };
  return STYLE_KEYS.every((k) => JSON.stringify(project.style[k] ?? null) === JSON.stringify(want[k] ?? null));
}

export async function init() {
  let all = await store.listProjects().catch(() => []);
  if (!all.length) {
    // First visit (or an older version): carry the previous settings over.
    const old = ls.get('selfiestudio', {});
    const style = {};
    for (const k of Object.keys(DEFAULT_STYLE)) if (old[k] !== undefined) style[k] = old[k];
    const first = makeProject({ name: 'My first project', template: Object.keys(style).length ? null : 'photo-booth-1960', style: Object.keys(style).length ? style : null });
    await store.putProject(first);
    all = [first];
  }
  const ids = new Set(all.map((p) => p.id));
  openIds = ls.get(OPEN_KEY, []).filter((id) => ids.has(id));
  if (!openIds.length) openIds = [all[0].id];
  for (const p of all) if (openIds.includes(p.id)) cache.set(p.id, normalise(p));
  const active = ls.get(ACTIVE_KEY, null);
  current = cache.get(openIds.includes(active) ? active : openIds[0]);
  persistTabs();
  return current;
}

function normalise(p) {
  return { ...p, style: { ...DEFAULT_STYLE, ...(p.style || {}) }, text: { caption: '', stampText: '', stampValues: '', ...(p.text || {}) } };
}

function persistTabs() {
  ls.set(OPEN_KEY, openIds);
  if (current) ls.set(ACTIVE_KEY, current.id);
}

export function openTabs() {
  return openIds.map((id) => cache.get(id)).filter(Boolean);
}

export async function switchTo(id) {
  if (current && id === current.id) return current;
  await flush();
  let p = cache.get(id);
  if (!p) {
    p = await store.getProject(id);
    if (!p) throw new Error('That project no longer exists.');
    p = normalise(p);
    cache.set(id, p);
  }
  if (!openIds.includes(id)) openIds.push(id);
  current = p;
  persistTabs();
  emit('switch', p);
  emit('tabs');
  return p;
}

export async function create(opts) {
  const p = makeProject(opts);
  await store.putProject(p);
  store.requestPersistence();
  cache.set(p.id, p);
  openIds.push(p.id);
  emit('library');
  await switchTo(p.id);
  return p;
}

export async function closeTab(id) {
  if (openIds.length <= 1) return false;
  await flush();
  const at = openIds.indexOf(id);
  openIds = openIds.filter((x) => x !== id);
  cache.delete(id);
  if (current?.id === id) {
    current = null;
    await switchTo(openIds[Math.max(0, at - 1)]);
  } else {
    persistTabs();
    emit('tabs');
  }
  return true;
}

// ── Editing the current project (debounced autosave) ─────────────

let saveTimer = null;
let dirty = new Set();
function schedule(p) {
  p.updatedAt = Date.now();
  dirty.add(p.id);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 500);
}

export async function flush() {
  clearTimeout(saveTimer);
  const ids = [...dirty];
  dirty = new Set();
  for (const id of ids) {
    const p = cache.get(id);
    if (p) await store.putProject(p).catch((err) => emit('error', err));
  }
  if (ids.length) emit('saved');
}

export function updateStyle(patch) {
  Object.assign(current.style, patch);
  schedule(current);
  emit('style', current);
}

export function applyTemplate(templateId) {
  current.template = templateId;
  current.style = styleFromTemplate(templateId);
  schedule(current);
  emit('style', current);
}

export function updateText(patch) {
  Object.assign(current.text, patch);
  schedule(current);
  emit('text', current);
}

export function updateZine(zine) {
  current.zine = zine;
  schedule(current);
  emit('zine', current);
}

export async function rename(id, name) {
  const p = cache.get(id) || (await store.getProject(id));
  if (!p) return;
  p.name = String(name).trim().slice(0, 60) || p.name;
  p.updatedAt = Date.now();
  await store.putProject(p);
  emit('tabs');
  emit('library');
}

export async function duplicate(id) {
  await flush();
  const src = cache.get(id) || (await store.getProject(id));
  const copy = { ...structuredClone({ ...src, cover: null }), cover: src.cover, id: store.newId('p'), name: `${src.name} (copy)`.slice(0, 60), createdAt: Date.now(), updatedAt: Date.now() };
  const sessions = await store.listSessions(id);
  const map = new Map();
  for (const s of sessions) {
    const ns = { ...s, id: store.newId('s'), projectId: copy.id };
    map.set(s.id, ns.id);
    await store.putSession(ns);
  }
  if (copy.zine) copy.zine.pages = copy.zine.pages.map((pg) => ({ ...pg, photos: pg.photos.map((r) => (r && map.has(r.s) ? { ...r, s: map.get(r.s) } : null)).filter(Boolean) }));
  await store.putProject(copy);
  emit('library');
  return copy;
}

export async function remove(id) {
  await flush();
  await store.deleteProject(id);
  sessionCache.delete(id);
  if (openIds.includes(id)) {
    if (openIds.length > 1) await closeTab(id);
    else {
      openIds = [];
      cache.delete(id);
      const rest = await store.listProjects();
      const next = rest[0] || makeProject({ name: 'My project', template: 'photo-booth-1960' });
      if (!rest.length) await store.putProject(next);
      cache.set(next.id, normalise(next));
      openIds = [next.id];
      current = null;
      await switchTo(next.id);
    }
  }
  emit('library');
}

export const listAll = () => store.listProjects();

// ── Film roll ───────────────────────────────────────────────────

export async function sessions(projectId = current.id) {
  if (!sessionCache.has(projectId)) sessionCache.set(projectId, await store.listSessions(projectId).catch(() => []));
  return sessionCache.get(projectId);
}

export async function addSession({ shots, takenAt, thumb }) {
  const s = { id: store.newId('s'), projectId: current.id, takenAt: takenAt.getTime(), format: current.style.format, shots, thumb };
  await store.putSession(s);
  const list = await sessions();
  list.unshift(s);
  current.count = list.length;
  current.cover = thumb;
  schedule(current);
  store.requestPersistence();
  emit('sessions', current);
  return s;
}

export async function updateSession(session) {
  await store.putSession(session);
  if (session.thumb && (await sessions())[0]?.id === session.id) {
    current.cover = session.thumb;
    schedule(current);
  }
  emit('sessions', current);
}

export async function removeSession(id) {
  await store.deleteSession(id);
  const list = (await sessions()).filter((s) => s.id !== id);
  sessionCache.set(current.id, list);
  current.count = list.length;
  current.cover = list[0]?.thumb || null;
  schedule(current);
  emit('sessions', current);
}

/** Shots needed by the current layout. */
export const shotCount = () => getFormat(current.style.format).shots;

// ── Backup & restore ────────────────────────────────────────────

export async function exportProject(id) {
  await flush();
  const p = cache.get(id) || (await store.getProject(id));
  const list = await store.listSessions(id);
  const files = [];
  const meta = { app: 'selfie-studio', version: 1, project: { ...p, cover: null }, sessions: [] };
  for (const s of list) {
    const names = [];
    for (let i = 0; i < s.shots.length; i++) {
      const name = `photos/${s.id}-${i + 1}.jpg`;
      files.push({ name, data: new Uint8Array(await s.shots[i].arrayBuffer()), date: new Date(s.takenAt) });
      names.push(name);
    }
    let thumb = null;
    if (s.thumb) {
      thumb = `thumbs/${s.id}.jpg`;
      files.push({ name: thumb, data: new Uint8Array(await s.thumb.arrayBuffer()) });
    }
    meta.sessions.push({ id: s.id, takenAt: s.takenAt, format: s.format, shots: names, thumb });
  }
  files.unshift({ name: 'project.json', data: JSON.stringify(meta, null, 1) });
  return { project: p, files };
}

export async function importProject(files) {
  const byName = new Map(files.map((f) => [f.name, f.data]));
  const metaRaw = byName.get('project.json');
  if (!metaRaw) throw new Error('This is not a Selfie Studio backup.');
  const meta = JSON.parse(new TextDecoder().decode(metaRaw));
  if (meta.app !== 'selfie-studio') throw new Error('This is not a Selfie Studio backup.');
  const p = normalise({ ...meta.project, id: store.newId('p'), updatedAt: Date.now() });
  const map = new Map();
  let cover = null;
  for (const s of meta.sessions) {
    const shots = s.shots.map((n) => new Blob([byName.get(n)], { type: 'image/jpeg' }));
    const thumb = s.thumb && byName.get(s.thumb) ? new Blob([byName.get(s.thumb)], { type: 'image/jpeg' }) : null;
    const ns = { id: store.newId('s'), projectId: p.id, takenAt: s.takenAt, format: s.format, shots, thumb };
    map.set(s.id, ns.id);
    cover ||= thumb;
    await store.putSession(ns);
  }
  if (p.zine) p.zine.pages = p.zine.pages.map((pg) => ({ ...pg, photos: pg.photos.map((r) => (r && map.has(r.s) ? { ...r, s: map.get(r.s) } : null)).filter(Boolean) }));
  p.count = meta.sessions.length;
  p.cover = cover;
  await store.putProject(p);
  emit('library');
  return p;
}
