// Projects and their photos, saved in this browser with IndexedDB. Nothing is
// uploaded. If IndexedDB is unavailable (some private windows), everything
// still works for the current visit from memory.

const DB_NAME = 'selfie-studio';
const DB_VERSION = 1;

let dbPromise = null;
const memory = { projects: new Map(), sessions: new Map() };
let useMemory = typeof indexedDB === 'undefined';

function open() {
  if (useMemory) return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      let req;
      try {
        req = indexedDB.open(DB_NAME, DB_VERSION);
      } catch {
        useMemory = true;
        resolve(null);
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('sessions')) {
          const s = db.createObjectStore('sessions', { keyPath: 'id' });
          s.createIndex('projectId', 'projectId');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        useMemory = true;
        resolve(null);
      };
      req.onblocked = () => {
        useMemory = true;
        resolve(null);
      };
    });
  }
  return dbPromise;
}

const done = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

async function tx(store, mode, fn) {
  const db = await open();
  if (!db) return fn(null);
  const t = db.transaction(store, mode);
  const result = await fn(t.objectStore(store));
  await new Promise((resolve, reject) => {
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Storage was interrupted'));
  });
  return result;
}

export const isPersistent = () => !useMemory;

export function newId(prefix = '') {
  const rnd = (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`).replace(/-/g, '').slice(0, 12);
  return prefix + rnd;
}

// ── Projects ───────────────────────────────────────────────────

export async function listProjects() {
  const all = await tx('projects', 'readonly', (s) => (s ? done(s.getAll()) : [...memory.projects.values()]));
  return all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function getProject(id) {
  return tx('projects', 'readonly', (s) => (s ? done(s.get(id)) : memory.projects.get(id)));
}

export function putProject(project) {
  return tx('projects', 'readwrite', (s) => (s ? done(s.put(project)) : memory.projects.set(project.id, project)));
}

export async function deleteProject(id) {
  const sessions = await listSessions(id);
  await tx('sessions', 'readwrite', (s) => {
    for (const x of sessions) s ? s.delete(x.id) : memory.sessions.delete(x.id);
  });
  await tx('projects', 'readwrite', (s) => (s ? done(s.delete(id)) : memory.projects.delete(id)));
}

// ── Sessions (one per strip: the raw photos plus a small preview) ─────

export async function listSessions(projectId) {
  const all = await tx('sessions', 'readonly', (s) =>
    s ? done(s.index('projectId').getAll(projectId)) : [...memory.sessions.values()].filter((x) => x.projectId === projectId),
  );
  return all.sort((a, b) => b.takenAt - a.takenAt);
}

export function getSession(id) {
  return tx('sessions', 'readonly', (s) => (s ? done(s.get(id)) : memory.sessions.get(id)));
}

export function putSession(session) {
  return tx('sessions', 'readwrite', (s) => (s ? done(s.put(session)) : memory.sessions.set(session.id, session)));
}

export function deleteSession(id) {
  return tx('sessions', 'readwrite', (s) => (s ? done(s.delete(id)) : memory.sessions.delete(id)));
}

/** Ask the browser to keep this data even when space runs low. */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persisted && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    /* not supported */
  }
}

/** { usage, quota } in bytes, when the browser reports it. */
export async function storageEstimate() {
  try {
    return (await navigator.storage?.estimate?.()) || null;
  } catch {
    return null;
  }
}
