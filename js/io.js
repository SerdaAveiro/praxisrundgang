// Export und Import: Rundgang als ZIP, Gruppenergebnisse als JSON.
import { dbGet, dbPut, dbClear } from './db.js';
import { makeZip, readZip } from './zip.js';
import { App, loadMedia, normalizeTour, referencedMedia, saveSettings, storageError, securePassword, groupById, resultFor, saveResult } from './store.js';
import { buildSample } from './sample.js';
import { download, slug, today, toast } from './util.js';

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/svg+xml': '.svg', 'image/webp': '.webp', 'image/gif': '.gif', 'image/heic': '.heic', 'image/heif': '.heif', 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/webm': '.webm' };

export async function buildTourZip(onProgress) {
  const tour = JSON.parse(JSON.stringify(App.tour));
  delete tour.localEdits;
  const entries = [];
  const media = [];
  for (const id of referencedMedia(tour)) {
    const rec = await dbGet('media', id);
    if (!rec) continue;
    const path = `media/${id}${EXT[rec.type] || ''}`;
    media.push({ id, path, name: rec.name, type: rec.type, w: rec.w, h: rec.h, duration: rec.duration || 0 });
    entries.push({ name: path, data: rec.blob });
  }
  entries.unshift({
    name: 'tour.json',
    data: JSON.stringify({ format: 'praxisrundgang', version: 1, exportedAt: new Date().toISOString(), tour, media }, null, 1),
  });
  return makeZip(entries, onProgress);
}

export async function exportTour(onProgress) {
  const zip = await buildTourZip(onProgress);
  download(zip, `rundgang-${slug(App.tour.title)}-${today()}.zip`);
  return zip.size;
}

export async function replaceTour(tour, mediaEntries) {
  normalizeTour(tour);
  await securePassword(tour);
  try {
    await dbClear('media');
    for (const [id, rec] of mediaEntries) await dbPut('media', id, rec);
    tour.localEdits = false;
    await dbPut('kv', 'tour', tour);
  } catch (e) {
    throw new Error(`${storageError(e)} Der Rundgang wurde nicht vollständig gespeichert – bitte erneut importieren.`);
  }
  App.tour = tour;
  await loadMedia();
}

export async function importTourBlob(blob) {
  const z = await readZip(blob);
  const tj = z.names.find((n) => /(^|\/)tour\.json$/.test(n) && !n.startsWith('__MACOSX'));
  if (!tj) throw new Error('In der Datei wurde keine tour.json gefunden. Bitte eine mit dem Editor exportierte Datei verwenden.');
  const prefix = tj.slice(0, -'tour.json'.length);
  let data;
  try {
    data = JSON.parse(await z.text(tj));
  } catch {
    throw new Error('Die Datei tour.json ist beschädigt.');
  }
  if (data?.format !== 'praxisrundgang' || !data.tour || !Array.isArray(data.tour.rooms)) {
    throw new Error('Die Datei enthält keinen gültigen Rundgang.');
  }
  const media = [];
  for (const m of data.media || []) {
    const b = await z.get(prefix + m.path);
    if (!b) throw new Error(`Mediendatei fehlt im Archiv: ${m.path}`);
    media.push([m.id, { blob: new Blob([b], { type: m.type }), name: m.name, type: m.type, w: m.w, h: m.h, duration: m.duration || 0 }]);
  }
  await replaceTour(data.tour, media);
}

export async function installSample() {
  const { tour, media } = buildSample();
  await replaceTour(tour, media);
}

// ----- Rundgang, der neben der App auf der Webseite liegt (rundgang.zip) -----
const stampOf = (res) => res.headers.get('etag') || res.headers.get('last-modified') || res.headers.get('content-length') || '';

export async function loadRemoteTour() {
  let res;
  try {
    res = await fetch('rundgang.zip', { cache: 'no-cache' });
  } catch {
    return false;
  }
  if (!res.ok) return false;
  const type = res.headers.get('content-type') || '';
  if (type.includes('text/html')) return false; // z. B. Fehlerseite des Servers
  await importTourBlob(await res.blob());
  App.settings.remoteStamp = stampOf(res);
  await saveSettings();
  return true;
}

export async function checkRemote() {
  try {
    const res = await fetch('rundgang.zip', { method: 'HEAD', cache: 'no-cache' });
    if (!res.ok || (res.headers.get('content-type') || '').includes('text/html')) return null;
    const st = stampOf(res);
    return st && st !== App.settings.remoteStamp ? st : null;
  } catch {
    return null;
  }
}

// ----- Gruppenergebnisse -----
export function resultFile(res, group) {
  const data = {
    format: 'praxisrundgang-ergebnis',
    version: 1,
    exportedAt: new Date().toISOString(),
    tourTitle: App.tour.title,
    group: { id: group.id, name: group.name, room: group.room },
    phase: App.settings.phase,
    marks: res.marks,
    decisions: res.decisions || {},
  };
  const name = `ergebnis-gruppe-${slug(group.name)}-${today()}.json`;
  return new File([JSON.stringify(data, null, 1)], name, { type: 'application/json' });
}

export async function importResultFiles(files) {
  let n = 0;
  const errors = [];
  for (const f of files) {
    try {
      const d = JSON.parse(await f.text());
      if (d?.format !== 'praxisrundgang-ergebnis' || !d.group?.id || !Array.isArray(d.marks)) throw new Error('keine Ergebnisdatei des Rundgangs');
      await dbPut('imports', d.group.id, d);
      App.imports.set(d.group.id, d);
      n++;
    } catch (e) {
      errors.push(`${f.name}: ${e.message}`);
    }
  }
  return { n, errors };
}

// ----- Sicherung der eigenen Gruppe (Datei speichern / wieder laden) -----
export function saveBackup(res, group) {
  if (!res || !group) return;
  const f = resultFile(res, group);
  const stamp = new Date().toTimeString().slice(0, 5).replace(':', '-');
  download(f, f.name.replace('.json', `-${stamp}.json`));
  toast('Sicherung gespeichert. Auf dem iPad liegt sie in der Dateien-App unter „Downloads“.', 'info', 7000);
}

/** Lädt eine Sicherung/Ergebnisdatei in die eigene Gruppe und führt sie mit vorhandenen Markierungen zusammen. */
export async function restoreBackup(file) {
  let d;
  try {
    d = JSON.parse(await file.text());
  } catch {
    throw new Error('Die Datei konnte nicht gelesen werden.');
  }
  if (d?.format !== 'praxisrundgang-ergebnis' || !d.group?.id || !Array.isArray(d.marks)) {
    throw new Error('Das ist keine Sicherung dieses Rundgangs.');
  }
  const g = groupById(d.group.id);
  if (!g) throw new Error(`Die Gruppe „${d.group.name || d.group.id}“ gibt es in diesem Rundgang nicht.`);
  const r = resultFor(g.id);
  const have = new Set(r.marks.map((m) => m.id));
  let added = 0;
  for (const m of d.marks) {
    if (!have.has(m.id)) { r.marks.push(m); added++; }
  }
  for (const [roomId, dec] of Object.entries(d.decisions || {})) {
    const cur = r.decisions[roomId] || {};
    r.decisions[roomId] = { dec: cur.dec || dec.dec || '', text: cur.text || dec.text || '' };
  }
  await saveResult(r);
  App.settings.groupId = g.id;
  await saveSettings();
  return { group: g, added, total: r.marks.length };
}
