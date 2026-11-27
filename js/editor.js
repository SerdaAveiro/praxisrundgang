// Editor für die Lehrkraft: Räume, Medien, Texte, Gruppen, Musterlösung, Daten.
import { $, $$, esc, uid, clamp, toast, nav, armConfirm, debounce, fmtTime, passwordHash } from './util.js';
import { dbClear } from './db.js';
import {
  App, DEVICES, KINDS, DECISIONS, roomById, saveTour, addMedia, gcMedia, ensureContent, isMarkable, storageError,
} from './store.js';
import { exportTour, importTourBlob, installSample, loadRemoteTour } from './io.js';

let tab = 'raeume';
let selId = null;
const TABS = [['raeume', 'Grundriss und Räume'], ['gruppen', 'Gruppen'], ['allgemein', 'Allgemein'], ['daten', 'Export, Import, Daten']];
const saveSoon = debounce(() => saveTour(), 400);

/** Öffnet den Editor direkt mit einem bestimmten Raum (Button in der Station). */
export function openRoomInEditor(id) {
  tab = 'raeume';
  selId = id;
  if (location.hash === '#/editor') nav.rerender();
  else location.hash = '#/editor';
}

export function renderEditor(main) {
  main.innerHTML = `<div class="ed-root"><div class="bar"><h1>Editor</h1><span class="hint">Änderungen werden automatisch auf diesem Gerät gespeichert.</span></div>
    <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" class="tab" data-tab="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>
    <div id="edBody"></div></div>`;
  main.querySelector('.tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) { tab = b.dataset.tab; renderEditor(main); }
  });
  const body = $('#edBody');
  ({ raeume: edRooms, gruppen: edGroups, allgemein: edGeneral, daten: edData })[tab](body);
}

// ---------------------------------------------------------------- Pfad-Hilfen

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function setPath(obj, path, val) {
  const ks = path.split('.');
  let o = obj;
  for (let i = 0; i < ks.length - 1; i++) {
    if (o[ks[i]] == null) o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {};
    o = o[ks[i]];
  }
  o[ks[ks.length - 1]] = val;
}

const field = (label, key, val, ph = '') =>
  `<label class="f"><span>${label}</span><input data-k="${key}" value="${esc(val ?? '')}" placeholder="${esc(ph)}"></label>`;
const area = (label, key, val, rows = 3) =>
  `<label class="f"><span>${label}</span><textarea data-k="${key}" rows="${rows}">${esc(val ?? '')}</textarea></label>`;
const select = (label, key, val, opts) =>
  `<label class="f"><span>${label}</span><select data-k="${key}">${Object.entries(opts).map(([k, l]) => `<option value="${k}"${k === val ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
const radios = (key, val, opts) =>
  `<div class="chips" role="radiogroup">${Object.entries(opts).map(([k, l]) => `<label class="chip radio"><input type="radio" name="${key}" data-k="${key}" value="${k}"${k === val ? ' checked' : ''}> ${esc(l)}</label>`).join('')}</div>`;

// ---------------------------------------------------------------- Räume

function edRooms(body) {
  if (!roomById(selId)) selId = App.tour.rooms[0]?.id || null;
  body.innerHTML = `<div class="ed-grid">
    <div>
      <div class="plan ed-plan" id="edPlan"><span class="flur" aria-hidden="true">Flur</span>${App.tour.rooms.map((r) => `<div class="eroom${r.id === selId ? ' sel' : ''}" data-id="${r.id}" style="left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%"><b>${esc(r.name)}</b><small>${esc(DEVICES[r.device] || '')}</small><span class="rs" data-rs="1" aria-label="Größe ändern"></span></div>`).join('')}</div>
      <div class="row"><button type="button" class="btn" id="addRoom">Raum hinzufügen</button></div>
      <p class="hint">Tippen Sie auf einen Raum, um ihn zu bearbeiten. Ziehen verschiebt ihn, der Griff unten rechts ändert die Größe.</p>
    </div>
    <div class="panel" id="roomForm"></div>
  </div>`;
  bindPlan(body);
  $('#addRoom').onclick = () => {
    const r = { id: uid('r'), name: 'Neuer Raum', deviceLabel: '', tag: '', device: 'tablet', x: 30, y: 30, w: 34, h: 34, content: { kind: 'carousel', images: [] }, texts: { account: '', caption: '', hashtags: '', comments: [], bot: null } };
    App.tour.rooms.push(r);
    selId = r.id;
    saveTour();
    edRooms(body);
  };
  const r = roomById(selId);
  if (r) renderRoomForm(body, r);
  else $('#roomForm').innerHTML = '<p class="empty">Noch keine Räume angelegt.</p>';
}

function bindPlan(body) {
  const plan = $('#edPlan');
  let drag = null;
  plan.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.eroom');
    if (!el) return;
    const r = roomById(el.dataset.id);
    const pr = plan.getBoundingClientRect();
    drag = { el, r, mode: e.target.dataset.rs ? 'size' : 'move', sx: e.clientX, sy: e.clientY, o: { x: r.x, y: r.y, w: r.w, h: r.h }, pw: pr.width, ph: pr.height, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch { /* */ }
    e.preventDefault();
  });
  plan.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = ((e.clientX - drag.sx) / drag.pw) * 100;
    const dy = ((e.clientY - drag.sy) / drag.ph) * 100;
    if (Math.abs(dx) + Math.abs(dy) > 0.8) drag.moved = true;
    if (!drag.moved) return;
    const { r, o } = drag;
    if (drag.mode === 'move') {
      r.x = clamp(Math.round(o.x + dx), 0, 100 - r.w);
      r.y = clamp(Math.round(o.y + dy), 0, 100 - r.h);
    } else {
      r.w = clamp(Math.round(o.w + dx), 12, 100 - r.x);
      r.h = clamp(Math.round(o.h + dy), 12, 100 - r.y);
    }
    Object.assign(drag.el.style, { left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` });
  });
  const up = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.moved) saveTour();
    if (selId !== d.r.id) { selId = d.r.id; edRooms(body); }
  };
  plan.addEventListener('pointerup', up);
  plan.addEventListener('pointercancel', up);
}

function videoBlock(c, inactive = false) {
  const m = inactive ? null : App.media.get(c.video);
  return `<div class="mblock"><h3>Video</h3>
    ${m ? `<video class="prev" src="${m.url}" controls playsinline preload="metadata"></video><p class="hint">${esc(m.name)} · ${fmtTime(m.duration)} · ${m.w}×${m.h}</p>` : '<p class="hint">Noch kein Video hochgeladen.</p>'}
    <label class="btn file primary">${m ? 'Anderes Video hochladen' : 'Eigenes Video hochladen (MP4 oder MOV)'}<input type="file" accept="video/mp4,video/quicktime,video/*,.mov,.mp4,.m4v" data-upvideo="1"></label>
    <p class="hint">Tipp: Für Schul-iPads eignen sich MP4-Videos (H.264) mit höchstens 1080p. Große Dateien verlängern Export und Import.</p></div>`;
}

function listBlock(c, key, { title, unit, dur, speech }) {
  const items = getPath({ content: c }, key) || [];
  return `<div class="mblock"><h3>${title}</h3>
    ${items.length ? `<ol class="mrows">${items.map((it, i) => {
      const id = typeof it === 'string' ? it : it.media;
      const m = App.media.get(id);
      return `<li class="mrow"><img src="${m?.url || ''}" alt="">
        <div class="mrow-f"><b>${unit} ${i + 1}</b>
          ${dur ? `<label class="f inline"><span>Sekunden</span><input type="number" min="0.5" step="0.5" inputmode="decimal" data-k="${key}.${i}.dur" value="${it.dur}"></label>` : ''}
          ${speech ? `<label class="f"><span>Gesprochener Text (wird bei „Ton an“ vorgelesen, optional)</span><input data-k="${key}.${i}.speech" value="${esc(it.speech || '')}"></label>` : ''}
        </div>
        <div class="mrow-b"><button type="button" class="btn" data-mv="${key}|${i}|-1" aria-label="${unit} ${i + 1} nach oben">Hoch</button><button type="button" class="btn" data-mv="${key}|${i}|1" aria-label="${unit} ${i + 1} nach unten">Runter</button><button type="button" class="btn danger" data-rmitem="${key}|${i}">Entfernen</button></div></li>`;
    }).join('')}</ol>` : '<p class="hint">Noch keine Bilder.</p>'}
    <div class="row"><label class="btn file primary">Eigene Bilder hinzufügen<input type="file" accept="image/*,.heic,.heif" multiple data-upimgs="${key}"></label>
    ${items.length ? `<label class="btn file">Alle Bilder ersetzen<input type="file" accept="image/*,.heic,.heif" multiple data-upimgs="${key}" data-replace="1"></label>` : ''}</div>
    <p class="hint">Sie können mehrere Bilder auf einmal auswählen (JPG, PNG; HEIC nur, wenn das Gerät es anzeigen kann).</p></div>`;
}

function mediaSection(r) {
  const c = r.content;
  if (c.kind === 'video') {
    return `${videoBlock(c, c.source !== 'file')}
      <div class="mblock"><h3>Welche Quelle wird gezeigt?</h3>${radios('content.source', c.source, { file: 'Hochgeladenes Video', frames: 'Bildfolge mit Zeitangaben' })}
      <p class="hint">Mit dem Hochladen eines Videos wird automatisch „Hochgeladenes Video“ gewählt. Anhalten, Spulen und Markieren funktionieren bei beiden Quellen gleich.</p></div>
      ${c.source === 'frames' ? listBlock(c, 'content.frames', { title: 'Szenen der Bildfolge', unit: 'Szene', dur: true, speech: true }) : ''}`;
  }
  if (c.kind === 'carousel') return listBlock(c, 'content.images', { title: 'Bilder des Beitrags (Karussell zum Wischen)', unit: 'Bild' });
  if (c.kind === 'slideshow') {
    return `<div class="mblock"><h3>Quelle der Slideshow</h3>${radios('content.source', c.source, { images: 'Bilder (Sekunden pro Folie)', video: 'Video in Dauerschleife' })}</div>
      ${c.source === 'video' ? videoBlock(c) : listBlock(c, 'content.slides', { title: 'Folien', unit: 'Folie', dur: true })}`;
  }
  return '<p class="hint">Dieser Raum zeigt nur die Texte unten (Beschreibung, Kommentare, Bot-Vorschau).</p>';
}

function textsSection(r) {
  const t = r.texts;
  return `<div class="mblock"><h3>Texte zum Beitrag</h3>
    ${field('Kontoname', 'texts.account', t.account, 'z. B. @praxis.dr.eucken')}
    ${area('Beschreibung (Caption)', 'texts.caption', t.caption)}
    ${field('Hashtags', 'texts.hashtags', t.hashtags, '#hausarzt #bilk')}
    <h4>Kommentare</h4>
    ${(t.comments || []).map((cm, i) => `<div class="crow">${field('Name', `texts.comments.${i}.user`, cm.user)}${area('Kommentar', `texts.comments.${i}.text`, cm.text, 2)}<button type="button" class="btn danger" data-rmitem="texts.comments|${i}">Kommentar entfernen</button></div>`).join('')}
    <button type="button" class="btn" id="addComment">Kommentar hinzufügen</button>
    <h4>Vorschau Antwort-Bot</h4>
    <label class="check"><input type="checkbox" id="botOn"${t.bot ? ' checked' : ''}> Bot-Vorschau anzeigen („noch nicht veröffentlicht“)</label>
    ${t.bot ? `${field('Name der kommentierenden Person', 'texts.bot.user', t.bot.user)}${area('Beispiel-Kommentar', 'texts.bot.comment', t.bot.comment, 2)}${area('Geplante Antwort des Bots', 'texts.bot.reply', t.bot.reply, 2)}` : ''}
  </div>`;
}

function renderRoomForm(body, r) {
  const old = $('#roomForm');
  const form = old.cloneNode(false); // frisches Element, damit sich keine Listener ansammeln
  old.replaceWith(form);
  r.texts ||= { comments: [] };
  r.texts.comments ||= [];
  form.innerHTML = `<h2>Raum bearbeiten</h2>
    ${field('Name des Raums', 'name', r.name)}
    ${field('Gerät (Beschriftung)', 'deviceLabel', r.deviceLabel, 'z. B. Aylins Smartphone')}
    ${field('Hinweis auf dem Grundriss', 'tag', r.tag, 'z. B. Entwurf 1 · TikTok-Video')}
    ${select('Gerät', 'device', r.device, DEVICES)}
    ${select('Inhalt', 'content.kind', r.content.kind, KINDS)}
    ${mediaSection(r)}
    ${textsSection(r)}
    <div class="mblock"><h3>Musterlösung: Freigabe-Empfehlung</h3>
      ${select('Entscheidung', 'release.dec', r.release?.dec || '', { '': '– keine –', ...Object.fromEntries(DECISIONS.map((d) => [d, d])) })}
      ${area('Begründung', 'release.text', r.release?.text, 3)}
      <p class="hint">Erscheint auf der Seite „Lösungen“ und im Vergleich bei der Auswertung.</p></div>
    <div class="row">
      <a class="btn" href="#/raum/${encodeURIComponent(r.id)}">Raum ansehen</a>
      ${isMarkable(r) ? '<button type="button" class="btn primary" id="edSol">Musterlösung in diesem Raum bearbeiten</button>' : ''}
      <button type="button" class="btn danger" id="edDelRoom">Raum löschen</button>
    </div>
    <p class="hint" id="edMsg" role="status"></p>`;

  const rerender = () => renderRoomForm(body, r);
  const structural = ['device', 'content.kind', 'content.source'];
  form.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k || e.target.type === 'radio' || e.target.tagName === 'SELECT') return;
    let v = e.target.value;
    if (e.target.type === 'number') v = Math.max(0.5, parseFloat(v) || 3);
    setPath(r, k, v);
    saveSoon();
    if (k === 'name') { const el = $(`.eroom[data-id="${r.id}"] b`); if (el) el.textContent = v; }
  });
  form.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.dataset.k && (t.type === 'radio' || t.tagName === 'SELECT')) {
      setPath(r, t.dataset.k, t.value);
      if (t.dataset.k === 'content.kind') ensureContent(r);
      await saveTour();
      if (structural.includes(t.dataset.k)) { edRooms(body); }
      return;
    }
    if (t.id === 'botOn') {
      r.texts.bot = t.checked ? r.texts.bot || { user: '', comment: '', reply: '' } : null;
      await saveTour();
      rerender();
      return;
    }
    if (t.dataset.upvideo && t.files[0]) {
      $('#edMsg').textContent = 'Video wird gespeichert …';
      try {
        r.content.video = await addMedia(t.files[0]);
        r.content.source = r.content.kind === 'slideshow' ? 'video' : 'file';
        await saveTour();
        await gcMedia();
        toast('Video gespeichert. Bitte prüfen Sie, ob die Musterlösung dieses Raums noch zu den neuen Zeitpunkten passt.', 'info', 8000);
      } catch (err) {
        toast(err.message, 'error', 9000);
      }
      rerender();
      return;
    }
    if (t.dataset.upimgs && t.files.length) {
      const key = t.dataset.upimgs;
      const arr = t.dataset.replace ? [] : getPath(r, key) || [];
      setPath(r, key, arr);
      const asObj = !key.endsWith('images');
      let ok = 0;
      for (const f of t.files) {
        $('#edMsg').textContent = `Bild ${ok + 1} von ${t.files.length} wird gespeichert …`;
        try {
          const id = await addMedia(f);
          arr.push(asObj ? { media: id, dur: 3, speech: '' } : id);
          ok++;
        } catch (err) {
          toast(`${f.name}: ${err.message}`, 'error', 9000);
        }
      }
      await saveTour();
      if (t.dataset.replace) await gcMedia();
      if (ok) toast(`${ok} Bild${ok === 1 ? '' : 'er'} gespeichert.${t.dataset.replace ? ' Bitte prüfen Sie die Musterlösung dieses Raums.' : ''}`, 'info', 7000);
      rerender();
    }
  });
  form.addEventListener('click', async (e) => {
    const mv = e.target.closest('[data-mv]');
    const rm = e.target.closest('[data-rmitem]');
    if (mv) {
      const [key, i, d] = mv.dataset.mv.split('|');
      const arr = getPath(r, key);
      const j = +i + +d;
      if (j < 0 || j >= arr.length) return;
      [arr[+i], arr[j]] = [arr[j], arr[+i]];
      await saveTour();
      rerender();
    } else if (rm) {
      const [key, i] = rm.dataset.rmitem.split('|');
      getPath(r, key).splice(+i, 1);
      await saveTour();
      await gcMedia();
      rerender();
    } else if (e.target.id === 'addComment') {
      r.texts.comments.push({ user: '', text: '' });
      await saveTour();
      rerender();
    }
  });
  $('#edSol')?.addEventListener('click', () => {
    App.teacher.editSolution = true;
    App.teacher.viewKey = null;
    location.hash = `#/raum/${encodeURIComponent(r.id)}`;
  });
  armConfirm($('#edDelRoom'), 'Wirklich löschen? Noch einmal tippen', async () => {
    App.tour.rooms = App.tour.rooms.filter((x) => x.id !== r.id);
    App.tour.solution = App.tour.solution.filter((m) => m.room !== r.id);
    App.tour.groups.forEach((g) => { if (g.room === r.id) g.room = ''; });
    selId = null;
    await saveTour();
    await gcMedia();
    toast('Raum gelöscht.');
    edRooms(body);
  });
}

// ---------------------------------------------------------------- Gruppen

function edGroups(body) {
  const opts = (sel) => `<option value="">ohne feste Station</option>${App.tour.rooms.filter(isMarkable).map((r) => `<option value="${r.id}"${r.id === sel ? ' selected' : ''}>${esc(r.tag || r.name)} (${esc(r.name)})</option>`).join('')}`;
  body.innerHTML = `<section class="panel"><h2>Gruppen und Stationen</h2>
    <p class="hint">Die Ergebnisse werden pro Gruppe gespeichert. Benennen Sie Gruppen möglichst vor dem Unterricht um.</p>
    <div class="tscroll"><table class="edt"><thead><tr><th>Gruppe</th><th>Station</th><th></th></tr></thead><tbody>
    ${App.tour.groups.map((g, i) => `<tr><td><input data-gi="${i}" data-gk="name" value="${esc(g.name)}" aria-label="Name der Gruppe"></td><td><select data-gi="${i}" data-gk="room" aria-label="Station">${opts(g.room)}</select></td><td><button type="button" class="btn danger" data-grm="${i}">Entfernen</button></td></tr>`).join('')}
    </tbody></table></div>
    <div class="row"><button type="button" class="btn" id="addGroup">Gruppe hinzufügen</button></div></section>`;
  body.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.gi == null) return;
    App.tour.groups[+t.dataset.gi][t.dataset.gk] = t.value;
    saveSoon();
  });
  body.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.gi == null) return;
    App.tour.groups[+t.dataset.gi][t.dataset.gk] = t.value;
    saveTour();
  });
  $('#addGroup').onclick = async () => {
    App.tour.groups.push({ id: uid('g'), name: `Gruppe ${App.tour.groups.length + 1}`, room: '' });
    await saveTour();
    nav.rerender();
  };
  $$('[data-grm]', body).forEach((b) => armConfirm(b, 'Wirklich?', async () => {
    App.tour.groups.splice(+b.dataset.grm, 1);
    await saveTour();
    nav.rerender();
  }));
}

// ---------------------------------------------------------------- Allgemein

function edGeneral(body) {
  const T = App.tour;
  body.innerHTML = `<section class="panel"><h2>Allgemein</h2>
    ${field('Titel des Rundgangs (Kopfleiste)', 'title', T.title)}
    ${field('Überschrift der Startseite', 'startTitle', T.startTitle)}
    ${area('Einleitungstext der Startseite', 'intro', T.intro, 4)}
    ${area('Prüffragen für die Lösungsseite (eine pro Zeile, z. B. „anpreisend: …“)', 'checkQuestions', T.checkQuestions, 5)}
    <p class="hint">Der Hinweis „Fiktive Unterrichtsmaterialien …“ wird immer angezeigt.</p></section>
    <section class="panel"><h2>Passwort für die Lehrkraft</h2>
      <p class="hint">Das Passwort wird nicht im Klartext gespeichert, sondern nur als verschlüsselter Prüfwert – auch nicht im Export. Groß- und Kleinschreibung spielt keine Rolle.</p>
      <form id="pwForm" class="lk"><label class="f"><span>Neues Passwort</span><input id="pw1" type="password" autocomplete="new-password" autocapitalize="off"></label>
      <label class="f"><span>Neues Passwort wiederholen</span><input id="pw2" type="password" autocomplete="new-password" autocapitalize="off"></label>
      <button type="submit" class="btn primary">Passwort ändern</button></form></section>`;
  body.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    setPath(T, k, e.target.value);
    saveSoon();
  });
  $('#pwForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const a = $('#pw1').value.trim();
    const b = $('#pw2').value.trim();
    if (a.length < 4) { toast('Bitte mindestens 4 Zeichen verwenden.', 'error'); return; }
    if (a.toLowerCase() !== b.toLowerCase()) { toast('Die beiden Eingaben stimmen nicht überein.', 'error'); return; }
    T.teacherHash = await passwordHash(a);
    await saveTour();
    $('#pw1').value = '';
    $('#pw2').value = '';
    toast('Passwort geändert. Denken Sie daran, den Rundgang neu zu exportieren.', 'info', 7000);
  });
}

// ---------------------------------------------------------------- Daten

async function storageInfo() {
  let txt = '';
  try {
    const est = await navigator.storage?.estimate?.();
    if (est) txt += `Belegt: ${(est.usage / 1e6).toFixed(1)} MB von etwa ${(est.quota / 1e6).toFixed(0)} MB. `;
    const p = await navigator.storage?.persisted?.();
    txt += p ? 'Die Daten sind als dauerhaft markiert.' : 'Der Browser darf die Daten bei Speichermangel oder langer Nichtnutzung löschen.';
  } catch { txt = 'Keine Angaben verfügbar.'; }
  return txt;
}

function edData(body) {
  const nMedia = App.media.size;
  body.innerHTML = `<section class="panel"><h2>Rundgang weitergeben</h2>
      <p>Der Export enthält Räume, Texte, Medien, Gruppen und die Musterlösung in einer ZIP-Datei. Schülerdaten sind nicht enthalten.</p>
      <div class="row"><button type="button" class="btn primary" id="dExport">Rundgang exportieren (.zip)</button><span class="hint" id="dExpMsg" role="status"></span></div>
      <h3>Rundgang importieren</h3>
      <p class="hint">Ersetzt den Rundgang auf diesem Gerät. Markierungen der Gruppen bleiben erhalten.</p>
      <label class="btn file">ZIP-Datei wählen<input type="file" id="dImport" accept=".zip,application/zip,application/x-zip-compressed"></label>
      <div id="dImpConfirm"></div>
      <h3>Von der Webseite laden</h3>
      <p class="hint">Lädt die Datei „rundgang.zip“, die neben der App veröffentlicht ist (siehe README).</p>
      <button type="button" class="btn" id="dRemote">rundgang.zip jetzt laden</button>
    </section>
    <section class="panel"><h2>Zurücksetzen</h2>
      <div class="row"><button type="button" class="btn danger" id="dResetStudents">Alle Schülerdaten auf diesem Gerät löschen</button>
      <button type="button" class="btn danger" id="dSample">Beispiel-Rundgang wiederherstellen</button></div>
      <p class="hint">„Schülerdaten“ umfasst die Markierungen und Freigabeentscheidungen aller Gruppen sowie importierte Ergebnisdateien.</p>
    </section>
    <section class="panel"><h2>Speicher</h2><p id="dStore">${nMedia} Mediendateien gespeichert.</p>
      <button type="button" class="btn" id="dPersist">Dauerhafte Speicherung anfragen</button></section>`;

  storageInfo().then((t) => { const el = $('#dStore'); if (el) el.textContent = `${nMedia} Mediendateien gespeichert. ${t}`; });

  $('#dExport').onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    const msg = $('#dExpMsg');
    try {
      const size = await exportTour((i, n) => { msg.textContent = `Datei ${i} von ${n} wird verpackt …`; });
      msg.textContent = `Fertig (${(size / 1e6).toFixed(1)} MB). Die Datei liegt in Ihren Downloads.`;
    } catch (err) {
      msg.textContent = '';
      toast(`Export fehlgeschlagen: ${err.message}`, 'error', 9000);
    }
    b.disabled = false;
  };

  $('#dImport').onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const box = $('#dImpConfirm');
    box.innerHTML = `<div class="panel warn"><p>„${esc(f.name)}“ (${(f.size / 1e6).toFixed(1)} MB) importieren? Der aktuelle Rundgang und seine Medien werden ersetzt.</p>
      <div class="row"><button type="button" class="btn primary" id="dImpGo">Importieren</button><button type="button" class="btn" id="dImpNo">Abbrechen</button></div></div>`;
    $('#dImpNo').onclick = () => { box.innerHTML = ''; e.target.value = ''; };
    $('#dImpGo').onclick = async (ev) => {
      ev.currentTarget.disabled = true;
      ev.currentTarget.textContent = 'Wird importiert …';
      try {
        await importTourBlob(f);
        App.settings.remoteStamp = null;
        toast('Rundgang importiert.');
        selId = null;
        tab = 'raeume';
        nav.rerender();
      } catch (err) {
        toast(`Import fehlgeschlagen: ${err.message}`, 'error', 10000);
        box.innerHTML = '';
      }
    };
  };

  $('#dRemote').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try {
      if (await loadRemoteTour()) { toast('Rundgang von der Webseite geladen.'); selId = null; nav.rerender(); }
      else toast('Neben der App wurde keine Datei „rundgang.zip“ gefunden.', 'error', 8000);
    } catch (err) {
      toast(`Laden fehlgeschlagen: ${err.message}`, 'error', 9000);
    }
    e.currentTarget.disabled = false;
  };

  armConfirm($('#dResetStudents'), 'Wirklich alle Schülerdaten löschen? Noch einmal tippen', async () => {
    try {
      await dbClear('results');
      await dbClear('imports');
    } catch (err) {
      toast(storageError(err), 'error');
      return;
    }
    App.results.clear();
    App.imports.clear();
    App.teacher.viewKey = null;
    toast('Alle Schülerdaten auf diesem Gerät wurden gelöscht.');
  });
  armConfirm($('#dSample'), 'Wirklich? Der aktuelle Rundgang wird ersetzt', async () => {
    try {
      await installSample();
      toast('Beispiel-Rundgang wiederhergestellt.');
      selId = null;
      nav.rerender();
    } catch (err) {
      toast(err.message, 'error', 9000);
    }
  });
  $('#dPersist').onclick = async () => {
    try {
      const ok = await navigator.storage?.persist?.();
      toast(ok ? 'Die Daten werden dauerhaft gespeichert.' : 'Der Browser hat die dauerhafte Speicherung abgelehnt. Tipp: Rundgang regelmäßig exportieren.');
    } catch {
      toast('Diese Funktion wird nicht unterstützt.');
    }
    edData(body);
  };
}
