// IndexedDB-Zugriff. Wenn IndexedDB nicht verfügbar ist (z. B. stark eingeschränkter
// Privatmodus), läuft die App im Arbeitsspeicher weiter und zeigt einen Hinweis.

const NAME = 'praxisrundgang';
const VERSION = 1;
const STORES = ['kv', 'media', 'results', 'imports'];

let dbPromise = null;
let memory = null;
export const storage = { mode: 'idb', error: null };

function fallback(err) {
  console.warn('IndexedDB nicht verfügbar', err);
  storage.mode = 'memory';
  storage.error = err;
  memory = Object.fromEntries(STORES.map((s) => [s, new Map()]));
  return null;
}

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    let req;
    try {
      req = indexedDB.open(NAME, VERSION);
    } catch (e) {
      resolve(fallback(e));
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(fallback(req.error));
  });
  return dbPromise;
}

async function run(store, mode, op) {
  const db = await open();
  if (!db) return op.mem(memory[store]);
  return new Promise((resolve, reject) => {
    let tx;
    try {
      tx = db.transaction(store, mode);
    } catch (e) {
      reject(e);
      return;
    }
    let result;
    const req = op.idb(tx.objectStore(store));
    if (req) req.onsuccess = () => { result = req.result; };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error || new Error('Speicherfehler'));
    tx.onabort = () => reject(tx.error || new Error('Speichervorgang abgebrochen'));
  });
}

export const dbGet = (s, k) => run(s, 'readonly', { idb: (st) => st.get(k), mem: (m) => m.get(k) });
export const dbPut = (s, k, v) => run(s, 'readwrite', { idb: (st) => st.put(v, k), mem: (m) => { m.set(k, v); } });
export const dbDel = (s, k) => run(s, 'readwrite', { idb: (st) => st.delete(k), mem: (m) => { m.delete(k); } });
export const dbClear = (s) => run(s, 'readwrite', { idb: (st) => st.clear(), mem: (m) => { m.clear(); } });

export async function dbEntries(s) {
  const db = await open();
  if (!db) return [...memory[s].entries()];
  return new Promise((resolve, reject) => {
    const out = [];
    let tx;
    try {
      tx = db.transaction(s, 'readonly');
    } catch (e) {
      reject(e);
      return;
    }
    const req = tx.objectStore(s).openCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (c) {
        out.push([c.key, c.value]);
        c.continue();
      }
    };
    tx.oncomplete = () => resolve(out);
    tx.onerror = () => reject(tx.error);
  });
}
