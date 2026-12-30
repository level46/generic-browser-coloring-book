// Progress in localStorage, user-uploaded pictures in IndexedDB.
const PREFIX = 'gbcb:';

function lsGet(k) {
  try { return JSON.parse(localStorage.getItem(PREFIX + k)); } catch { return null; }
}
function lsSet(k, v) {
  try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch { /* quota / private mode */ }
}
function lsDel(k) {
  try { localStorage.removeItem(PREFIX + k); } catch { /* ignore */ }
}

export const progress = {
  get(id) { return lsGet('p:' + id); },
  set(id, data) { lsSet('p:' + id, data); },
  clear(id) { lsDel('p:' + id); lsDel('t:' + id); },
  thumb(id) { return lsGet('t:' + id); },
  setThumb(id, url) { lsSet('t:' + id, url); },
};

let dbp;
function db() {
  dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open('generic-browser-coloring-book', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pics', { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('pics', mode);
    const req = fn(t.objectStore('pics'));
    t.oncomplete = () => res(req?.result);
    t.onerror = () => rej(t.error);
  });
}

export const userPics = {
  async list() {
    try { return ((await tx('readonly', (s) => s.getAll())) || []).sort((a, b) => b.created - a.created); } catch { return []; }
  },
  get: (id) => tx('readonly', (s) => s.get(id)),
  put: (pic) => tx('readwrite', (s) => s.put(pic)),
  del: (id) => tx('readwrite', (s) => s.delete(id)),
};
