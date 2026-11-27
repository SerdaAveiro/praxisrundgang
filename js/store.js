// Zentraler Zustand der App und Datenmodell-Hilfen.
import { dbGet, dbPut, dbDel, dbEntries } from './db.js';
import { toast, fmtTime, uid, passwordHash } from './util.js';

export const CATS = ['anpreisend', 'irreführend', 'vergleichend'];
/** Unproblematische Inhalte der Musterlösung (sichtbar, müssen nicht markiert werden) */
export const isOk = (m) => !!(m && (m.ok || m.cat === 'erlaubt'));
export const DECISIONS = ['freigeben', 'erst nach Überarbeitung freigeben', 'nicht freigeben'];
export const SOL_DECISIONS = ['behalten', 'ändern', 'streichen'];
export const DEVICES = {
  phone: 'Smartphone (TikTok-Stil)',
  tablet: 'Tablet (Instagram-Oberfläche)',
  tv: 'TV-Bildschirm',
  laptop: 'Laptop',
};
export const KINDS = {
  video: 'Video',
  carousel: 'Bilder-Karussell (zum Wischen)',
  slideshow: 'Slideshow (Dauerschleife)',
  none: 'Nur Texte',
};

export const App = {
  tour: null,
  media: new Map(), // id → { blob, name, type, w, h, duration, url }
  settings: { phase: 1, groupId: null, remoteStamp: null },
  results: new Map(), // groupId → { groupId, marks, decisions, updated }
  imports: new Map(), // groupId → importierte Ergebnisdatei
  teacher: { unlocked: false, overlay: false, editSolution: false, viewKey: null },
  remoteUpdate: null,
  lastSaved: null,
  pendingJump: null,
};

export const SAMPLE_VERSION = 4;

export function storageError(e) {
  if (e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || ''))) {
    return 'Der Speicher dieses Geräts ist voll. Bitte große Videos verkleinern oder nicht benötigte Medien entfernen.';
  }
  return `Speichern fehlgeschlagen: ${e && e.message ? e.message : String(e)}`;
}

async function safePut(store, key, val) {
  try {
    await dbPut(store, key, val);
    return true;
  } catch (e) {
    console.error(e);
    toast(storageError(e), 'error', 9000);
    return false;
  }
}

export async function loadAll() {
  App.tour = (await dbGet('kv', 'tour')) || null;
  Object.assign(App.settings, (await dbGet('kv', 'settings')) || {});
  await loadMedia();
  App.results.clear();
  for (const [k, v] of await dbEntries('results')) App.results.set(k, v);
  App.imports.clear();
  for (const [k, v] of await dbEntries('imports')) App.imports.set(k, v);
}

export async function loadMedia() {
  for (const m of App.media.values()) if (m.url) URL.revokeObjectURL(m.url);
  App.media.clear();
  for (const [id, rec] of await dbEntries('media')) {
    if (!rec || !rec.blob) continue;
    App.media.set(id, { ...rec, url: URL.createObjectURL(rec.blob) });
  }
}

export function normalizeTour(t) {
  t.rooms ||= [];
  t.groups ||= [];
  t.solution ||= [];
  // Der KI-Assistent (reiner Kontext-Raum) gehört nicht mehr zum Rundgang.
  const removed = new Set(t.rooms.filter((r) => r.content?.kind === 'context').map((r) => r.id));
  if (removed.size) {
    t.rooms = t.rooms.filter((r) => !removed.has(r.id));
    t.solution = t.solution.filter((m) => !removed.has(m.room));
    t.groups.forEach((g) => { if (removed.has(g.room)) g.room = ''; });
  }
  for (const r of t.rooms) {
    r.content ||= { kind: 'none' };
    r.texts ||= {};
    r.texts.comments ||= [];
    ensureContent(r);
  }
  return t;
}

export function ensureContent(r) {
  const c = r.content;
  if (c.kind === 'video') { c.source ||= 'file'; c.frames ||= []; }
  if (c.kind === 'carousel') c.images ||= [];
  if (c.kind === 'slideshow') { c.source ||= 'images'; c.slides ||= []; }
  if (!KINDS[c.kind]) c.kind = 'none';
}

export async function saveTour(edited = true) {
  App.tour.updated = Date.now();
  if (edited) App.tour.localEdits = true;
  return safePut('kv', 'tour', App.tour);
}
export const saveSettings = () => safePut('kv', 'settings', App.settings);
export async function saveResult(r) {
  r.updated = Date.now();
  const ok = await safePut('results', r.groupId, r);
  if (ok) {
    App.lastSaved = new Date();
    document.dispatchEvent(new CustomEvent('praxis-saved'));
  }
  return ok;
}

/** Passwort der Lehrkraft: Es wird nur ein Prüfwert (SHA-256) gespeichert, nie das Passwort selbst. */
export async function securePassword(t) {
  if (t.teacherCode != null) {
    if (!t.teacherHash && String(t.teacherCode).trim()) t.teacherHash = await passwordHash(t.teacherCode);
    delete t.teacherCode;
    return true;
  }
  return false;
}
export async function checkPassword(pw) {
  if (!App.tour.teacherHash) return false;
  return (await passwordHash(pw)) === App.tour.teacherHash;
}

export const roomById = (id) => App.tour.rooms.find((r) => r.id === id);
export const groupById = (id) => App.tour.groups.find((g) => g.id === id);
export const currentGroup = () => groupById(App.settings.groupId);

export function resultFor(groupId) {
  let r = App.results.get(groupId);
  if (!r) {
    r = { groupId, marks: [], decisions: {}, updated: 0 };
    App.results.set(groupId, r);
  }
  r.decisions ||= {};
  return r;
}

/** Ergebnis über einen Schlüssel „loc:<gruppe>“ (dieses Gerät) oder „imp:<gruppe>“ (importiert). */
export function resultByKey(key) {
  if (!key) return null;
  const src = key.slice(0, 3);
  const gid = key.slice(4);
  if (src === 'loc') {
    const r = App.results.get(gid);
    if (!r) return null;
    return { key, origin: 'dieses Gerät', groupId: gid, name: groupById(gid)?.name || gid, marks: r.marks, decisions: r.decisions || {}, editable: true, raw: r };
  }
  const d = App.imports.get(gid);
  if (!d) return null;
  return { key, origin: 'importiert', groupId: gid, name: d.group?.name || gid, marks: d.marks || [], decisions: d.decisions || {}, editable: false, raw: d };
}

export function allResults() {
  const out = [];
  const seen = new Set();
  for (const g of App.tour.groups) {
    const l = resultByKey(`loc:${g.id}`);
    if (l && (l.marks.length || Object.keys(l.decisions).length)) out.push(l);
    const i = resultByKey(`imp:${g.id}`);
    if (i) out.push(i);
    seen.add(g.id);
  }
  for (const gid of App.imports.keys()) if (!seen.has(gid)) out.push(resultByKey(`imp:${gid}`));
  return out;
}

/** Welche Markierungen sind gerade „die eigenen“ in einer Station? */
export function activeSource() {
  const t = App.teacher;
  if (t.unlocked && t.editSolution) {
    return { kind: 'solution', list: App.tour.solution, editable: true, save: () => saveTour(), name: 'Musterlösung' };
  }
  if (t.unlocked && t.viewKey) {
    const r = resultByKey(t.viewKey);
    if (r) return { kind: 'view', list: r.marks, editable: false, save: async () => true, name: `Gruppe ${r.name}`, result: r };
  }
  const g = currentGroup();
  if (!g) return { kind: 'none', list: [], editable: false, save: async () => true, name: '' };
  const r = resultFor(g.id);
  return { kind: 'group', list: r.marks, editable: true, save: () => saveResult(r), name: `Gruppe ${g.name}`, result: r, group: g };
}

export const roomMarks = (list, roomId) =>
  (list || []).filter((m) => m.room === roomId).sort((a, b) => (a.created || 0) - (b.created || 0));

export const overlayOn = () => App.teacher.unlocked && App.teacher.overlay && !App.teacher.editSolution;

export function isTimed(room) {
  const c = room.content || {};
  return c.kind === 'video' || (c.kind === 'slideshow' && c.source === 'video');
}
export const isMarkable = () => true;

/** Bilder einer Bildfolge (Karussell, Slideshow mit Bildern) bzw. Szenen eines Bildfolgen-Videos */
export function frameItems(room) {
  const c = room.content || {};
  if (c.kind === 'carousel') return (c.images || []).map((id) => ({ media: id, dur: 0 }));
  if (c.kind === 'slideshow' && c.source !== 'video') return c.slides || [];
  if (c.kind === 'video' && c.source === 'frames') return c.frames || [];
  return [];
}

export function hasMediaContent(room) {
  const c = room.content || {};
  if (c.kind === 'video') return c.source === 'file' ? !!App.media.get(c.video) : (c.frames || []).length > 0;
  if (c.kind === 'slideshow' && c.source === 'video') return !!App.media.get(c.video);
  if (c.kind === 'carousel' || c.kind === 'slideshow') return frameItems(room).length > 0;
  return false;
}

export function fieldText(room, field) {
  const t = room.texts || {};
  if (field === 'caption') return t.caption || '';
  if (field === 'hashtags') return t.hashtags || '';
  if (field === 'bot.comment') return t.bot?.comment || '';
  if (field === 'bot.reply') return t.bot?.reply || '';
  if (field?.startsWith('comment:')) return t.comments?.[+field.slice(8)]?.text || '';
  return '';
}

export function fieldLabel(field) {
  if (field === 'caption') return 'Beschreibung';
  if (field === 'hashtags') return 'Hashtags';
  if (field === 'bot.comment') return 'Bot-Vorschau · Beispiel-Kommentar';
  if (field === 'bot.reply') return 'Bot-Vorschau · geplante Antwort';
  if (field?.startsWith('comment:')) return `Kommentar ${+field.slice(8) + 1}`;
  return 'Text';
}

/** Textmarkierung auf den aktuellen Text abbilden (falls der Text im Editor geändert wurde). */
export function resolveText(room, m) {
  const txt = fieldText(room, m.field);
  if (!txt || !m.quote) return null;
  if (txt.slice(m.start, m.end) === m.quote) return { start: m.start, end: m.end };
  const i = txt.indexOf(m.quote);
  return i >= 0 ? { start: i, end: i + m.quote.length } : null;
}

export function whereLabel(room, m) {
  if (m.kind === 'text') return fieldLabel(m.field);
  const c = room.content || {};
  if (isTimed(room)) return `bei ${fmtTime(m.t)}`;
  if (c.kind === 'carousel') return `Bild ${(m.frame || 0) + 1}`;
  if (c.kind === 'slideshow') return `Folie ${(m.frame || 0) + 1}`;
  return 'Stelle';
}

export const catKey = (c) => ({ anpreisend: 'a', irreführend: 'i', vergleichend: 'v', erlaubt: 'e' }[c] || 'x');
export const catText = (m) => (m.cat ? m.cat + (m.cat2 ? ` (auch ${m.cat2})` : '') : '');

/** Mediendatei, auf der eine Pin-Markierung liegt (für Vorschaubilder). Bei echten Videos: null. */
export function frameMediaAt(room, m) {
  if (m.kind !== 'pin') return null;
  const c = room.content || {};
  if (c.kind === 'video' && c.source === 'frames') {
    let acc = 0;
    for (const f of c.frames || []) {
      acc += Math.max(0.5, +f.dur || 3);
      if ((m.t || 0) < acc) return f.media;
    }
    return c.frames?.[c.frames.length - 1]?.media || null;
  }
  const items = frameItems(room);
  return items[m.frame || 0]?.media || null;
}

export const mediaUrl = (id) => App.media.get(id)?.url || '';
export function mediaAr(id, fallback = 1) {
  const m = App.media.get(id);
  return m && m.w && m.h ? m.w / m.h : fallback;
}

export function referencedMedia(tour) {
  const s = new Set();
  for (const r of tour.rooms) {
    const c = r.content || {};
    if (c.video) s.add(c.video);
    for (const f of c.frames || []) if (f.media) s.add(f.media);
    for (const f of c.slides || []) if (f.media) s.add(f.media);
    for (const id of c.images || []) s.add(id);
  }
  return s;
}

function probeImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => reject(new Error('Dieses Bild kann der Browser nicht anzeigen (z. B. HEIC auf älteren iPads). Bitte als JPG oder PNG speichern und erneut hochladen.'));
    img.src = url;
  });
}

function probeVideo(url) {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.muted = true;
    v.playsInline = true;
    const timer = setTimeout(() => reject(new Error('Das Video konnte nicht gelesen werden.')), 20000);
    v.onloadedmetadata = () => {
      clearTimeout(timer);
      resolve({ w: v.videoWidth, h: v.videoHeight, duration: Number.isFinite(v.duration) ? v.duration : 0 });
    };
    v.onerror = () => {
      clearTimeout(timer);
      reject(new Error('Dieses Video kann der Browser nicht abspielen. Bitte als MP4 (H.264) speichern.'));
    };
    v.src = url;
  });
}

const isVideoFile = (f) => (f.type || '').startsWith('video/') || /\.(mp4|mov|m4v|webm)$/i.test(f.name || '');

export async function addMedia(file) {
  const id = uid('m');
  const type = file.type || (isVideoFile(file) ? 'video/mp4' : 'image/jpeg');
  const blob = new Blob([file], { type });
  const url = URL.createObjectURL(blob);
  let meta;
  try {
    meta = isVideoFile(file) ? await probeVideo(url) : await probeImage(url);
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
  const rec = { blob, name: file.name || id, type, w: meta.w, h: meta.h, duration: meta.duration || 0 };
  try {
    await dbPut('media', id, rec);
  } catch (e) {
    URL.revokeObjectURL(url);
    throw new Error(storageError(e));
  }
  App.media.set(id, { ...rec, url });
  return id;
}

/** Nicht mehr verwendete Medien aus dem Speicher entfernen. */
export async function gcMedia() {
  const used = referencedMedia(App.tour);
  for (const [id, m] of [...App.media]) {
    if (used.has(id)) continue;
    try {
      await dbDel('media', id);
      if (m.url) URL.revokeObjectURL(m.url);
      App.media.delete(id);
    } catch (e) {
      console.warn(e);
    }
  }
}

/** Nach dem Wechsel auf eine neue Fassung des Beispiel-Rundgangs veraltete Markierungen still verwerfen. */
export async function migrateResults(fromVersion) {
  if (!fromVersion || fromVersion >= SAMPLE_VERSION) return;
  const pause = roomById('r-pause');
  let dur = 0;
  for (const f of pause?.content?.frames || []) dur += Math.max(0.5, +f.dur || 3);
  for (const r of App.results.values()) {
    const before = r.marks.length;
    r.marks = r.marks.filter((m) => {
      const room = roomById(m.room);
      if (!room) return false;
      if (m.kind === 'text') return !!resolveText(room, m);
      if (m.room === 'r-pause' && fromVersion < 4 && room.content?.source === 'frames') {
        const t = m.t || 0;
        if (t >= 8 || t > dur) return false; // alte Szene „Wartezimmer“ (T3) und alles hinter dem neuen Ende
      }
      return true;
    });
    r.marks.forEach((m) => { if (m.cat === 'erlaubt') m.cat = ''; });
    if (r.marks.length !== before || true) { // immer speichern (auch die Kategorie-Bereinigung)
      try { await dbPut('results', r.groupId, r); } catch (e) { console.warn(e); }
    }
  }
}
