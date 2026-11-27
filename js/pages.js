// Startseite, Grundriss und Ergebnisübersicht.
import { $, $$, esc, toast, nav, armConfirm, debounce, today } from './util.js';
import {
  App, roomById, groupById, currentGroup, resultFor, resultByKey, saveSettings, saveResult, roomMarks, isMarkable,
  whereLabel, catText, catKey, frameMediaAt, mediaUrl, mediaAr, DECISIONS, checkPassword, CATS,
} from './store.js';
import { loadRemoteTour, resultFile, restoreBackup } from './io.js';
import { compareHtml } from './teacher.js';

export const DEVICE_ICON = {
  phone: '<svg width="40" height="64" viewBox="0 0 40 64" aria-hidden="true"><rect x="2" y="2" width="36" height="60" rx="7" fill="#111"/><rect x="6" y="9" width="28" height="44" rx="3" fill="#2E75B6"/></svg>',
  laptop: '<svg width="64" height="48" viewBox="0 0 64 48" aria-hidden="true"><rect x="8" y="4" width="48" height="32" rx="3" fill="#111"/><rect x="12" y="8" width="40" height="24" fill="#0f2d4a"/><rect x="2" y="38" width="60" height="6" rx="2" fill="#777"/></svg>',
  tablet: '<svg width="58" height="44" viewBox="0 0 58 44" aria-hidden="true"><rect x="2" y="2" width="54" height="40" rx="5" fill="#222"/><rect x="7" y="6" width="44" height="32" rx="2" fill="#fff"/><circle cx="29" cy="22" r="8" fill="#dd2a7b"/></svg>',
  tv: '<svg width="70" height="48" viewBox="0 0 70 48" aria-hidden="true"><rect x="2" y="2" width="66" height="38" rx="3" fill="#151515"/><rect x="6" y="6" width="58" height="30" fill="#1F4E79"/><rect x="30" y="40" width="10" height="6" fill="#444"/></svg>',
};

// ---------------------------------------------------------------- Start

function stationCards() {
  const T = App.tour;
  const cur = App.settings.groupId;
  const btn = (g) => `<button type="button" class="gbtn${cur === g.id ? ' on' : ''}" data-g="${g.id}">Gruppe ${esc(g.name)}</button>`;
  const cards = T.rooms.map((r) => {
    const gs = T.groups.filter((g) => g.room === r.id);
    if (!gs.length) return '';
    return `<section class="stcard"><div class="sthead">${DEVICE_ICON[r.device] || ''}<div><b>${esc(r.tag || r.name)}</b><small>${esc(r.name)}${r.deviceLabel ? ` · ${esc(r.deviceLabel)}` : ''}</small></div></div>
      <div class="stgroups">${gs.map(btn).join('')}</div></section>`;
  }).join('');
  const rest = T.groups.filter((g) => !roomById(g.room));
  return (cards + (rest.length ? `<section class="stcard"><div class="sthead"><div><b>Weitere Gruppen</b></div></div><div class="stgroups">${rest.map(btn).join('')}</div></section>` : ''))
    || '<p class="empty">Es sind noch keine Gruppen angelegt.</p>';
}

export function renderStart(main) {
  const T = App.tour;
  const t = App.teacher;
  main.innerHTML = `<section class="start">
    <h1>${esc(T.startTitle || 'Willkommen')}</h1>
    <p class="lead">${esc(T.intro || '')}</p>
    ${App.remoteUpdate ? `<div class="panel upd"><p><b>Neue Fassung des Rundgangs verfügbar.</b> Auf der Webseite liegt eine aktualisierte Datei „rundgang.zip“.${T.localEdits ? ' Achtung: Änderungen, die auf diesem Gerät im Editor gemacht wurden, werden dabei ersetzt.' : ''} Markierungen der Gruppen bleiben erhalten.</p><button type="button" class="btn primary" id="updGo">Jetzt laden</button></div>` : ''}
    <div class="stations">${stationCards()}</div>
    <div class="start-extra">
    <details class="teach restore"><summary>Sicherung laden</summary>
      <p class="hint">Haben Sie unterwegs „Sicherung speichern“ benutzt und sind Ihre Markierungen auf diesem iPad nicht mehr da? Dann laden Sie hier die Datei. Vorhandene Markierungen bleiben erhalten.</p>
      <label class="btn file primary">Sicherungsdatei wählen<input type="file" id="restoreFile" accept=".json,application/json"></label>
    </details>
    <details class="teach"${t.unlocked ? ' open' : ''}><summary>Lehrkraft</summary>
      ${t.unlocked
        ? '<p>Die Lehrkraft-Funktionen sind freigeschaltet. Sie finden sie oben in der Kopfleiste: Lösungen, Musterlösung einblenden, Auswertung und Editor.</p>'
        : `<form id="lkForm" class="lk"><label for="lkCode">Passwort</label>
           <div class="row"><input id="lkCode" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false"><button class="btn primary" type="submit">Anmelden</button></div>
           <p id="lkMsg" class="hint" role="status"></p></form>`}
    </details></div>
  </section>`;

  main.querySelector('.stations').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    App.settings.groupId = b.dataset.g;
    App.teacher.viewKey = null;
    await saveSettings();
    const room = groupById(b.dataset.g)?.room;
    location.hash = roomById(room) ? `#/raum/${encodeURIComponent(room)}` : '#/plan';
  });
  $('#restoreFile').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const r = await restoreBackup(f);
      toast(`Sicherung geladen: Gruppe ${r.group.name}, ${r.added} Markierung${r.added === 1 ? '' : 'en'} wiederhergestellt (insgesamt ${r.total}).`, 'info', 8000);
      location.hash = r.group.room ? `#/raum/${encodeURIComponent(r.group.room)}` : '#/plan';
    } catch (err) {
      toast(err.message, 'error', 8000);
    }
    e.target.value = '';
  });
  $('#lkForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = $('#lkCode').value;
    if (v.trim() && await checkPassword(v)) {
      t.unlocked = true;
      try { sessionStorage.setItem('praxis-lk', '1'); } catch { /* */ }
      toast('Lehrkraft-Ansicht freigeschaltet.');
      nav.rerender();
    } else {
      $('#lkMsg').textContent = 'Das Passwort ist nicht korrekt.';
    }
  });
  $('#updGo')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    e.target.textContent = 'Wird geladen …';
    try {
      if (await loadRemoteTour()) {
        App.remoteUpdate = null;
        toast('Der Rundgang wurde aktualisiert.');
      } else toast('Die Datei rundgang.zip wurde nicht gefunden.', 'error');
    } catch (err) {
      toast(`Laden fehlgeschlagen: ${err.message}`, 'error', 9000);
    }
    nav.rerender();
  });
}

// ---------------------------------------------------------------- Grundriss

export function roomTile(r, mine, tag = 'a') {
  const attrs = tag === 'a' ? `href="#/raum/${encodeURIComponent(r.id)}"` : `data-id="${r.id}"`;
  return `<${tag} class="room${mine ? ' mine' : ''}" ${attrs} style="left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%">
    <span class="rn">${esc(r.name)}</span>
    <span class="dev">${DEVICE_ICON[r.device] || ''}<span>${esc(r.deviceLabel || '')}${r.tag ? `<br><span class="tag">${esc(r.tag)}</span>` : ''}</span></span>
    ${mine ? '<span class="mine-badge">Ihre Station</span>' : ''}</${tag}>`;
}

export function renderPlan(main) {
  const g = currentGroup();
  main.innerHTML = `<h1>Grundriss der Praxis</h1>
    <p class="lead">Tippen Sie auf einen Raum.${g?.room ? ' Ihre Station ist gelb umrandet.' : ''}${g ? '' : ' Wählen Sie oben zuerst Ihre Gruppe, damit Ihre Markierungen gespeichert werden.'}</p>
    <div class="plan"><span class="flur" aria-hidden="true">Flur</span>${App.tour.rooms.map((r) => roomTile(r, g && g.room === r.id)).join('')}</div>`;
}

// ---------------------------------------------------------------- Ergebnis

function thumb(room, m) {
  const id = frameMediaAt(room, m);
  if (!id) return '';
  return `<span class="rthumb" style="aspect-ratio:${mediaAr(id, 1)}"><img src="${mediaUrl(id)}" alt=""><i style="left:${m.x}%;top:${m.y}%"></i></span>`;
}

let resView = 'entwurf';

function catView(res, rooms) {
  const items = [];
  for (const room of rooms) roomMarks(res.marks, room.id).forEach((m, i) => items.push({ m, room, n: i + 1 }));
  const groups = [...CATS.map((c) => [c, items.filter((x) => x.m.cat === c)]), ['noch nicht eingeordnet', items.filter((x) => !CATS.includes(x.m.cat))]];
  return `<div class="catview">${groups.map(([c, list]) => `<article class="panel catcol">
    <h2>${CATS.includes(c) ? `<span class="cat cat-${catKey(c)}">${esc(c)}</span>` : esc(c)} <small>${list.length}</small></h2>
    ${list.length ? `<ul class="clist">${list.map(({ m, room, n }) => `<li class="goto" data-goto="${m.id}" data-room="${room.id}">
      <span class="rnum${m.q ? ' q' : ''}">${n}${m.q ? '?' : ''}</span>
      <span class="cbody">${thumb(room, m)}<b>${esc(room.tag || room.name)} · ${esc(whereLabel(room, m))}</b>${m.kind === 'text' ? `<i>„${esc(m.quote)}“</i>` : ''}
      ${m.note ? `<span>${esc(m.note)}</span>` : ''}${m.why ? `<small>${esc(m.why)}</small>` : ''}</span></li>`).join('')}</ul>` : '<p class="empty">keine</p>'}
  </article>`).join('')}</div>`;
}

export function renderResults(main) {
  const t = App.teacher;
  let res = null;
  let group = null;
  if (t.unlocked && t.viewKey) {
    res = resultByKey(t.viewKey);
    if (res) group = groupById(res.groupId) || { id: res.groupId, name: res.name, room: res.raw?.group?.room };
  }
  if (!res) {
    group = currentGroup();
    if (group) {
      const r = resultFor(group.id);
      res = { marks: r.marks, decisions: r.decisions, raw: r, name: group.name, editable: true };
    }
  }
  if (!res) {
    main.innerHTML = `<h1>Ergebnisübersicht</h1><p class="lead">Bitte wählen Sie zuerst Ihre Gruppe.</p><p><a class="btn primary" href="#/start">Gruppe wählen</a></p>${t.unlocked ? '<p><a class="btn" href="#/auswertung">Zur Auswertung aller Gruppen</a></p>' : ''}`;
    return;
  }
  const editable = !!res.editable && !(t.unlocked && t.viewKey);
  const p2 = App.settings.phase === 2 || !editable;
  const rooms = App.tour.rooms.filter((r) => isMarkable(r) && (r.id === group.room || res.marks.some((m) => m.room === r.id)));

  main.innerHTML = `<div class="res-root">
  <div class="bar no-print"><a class="btn" href="${group.room && roomById(group.room) ? `#/raum/${encodeURIComponent(group.room)}` : '#/plan'}">Zurück zum Entwurf</a>
    <span class="grow"></span>
    <button type="button" class="btn" id="rPrint">Drucken / als PDF</button>
    <button type="button" class="btn" id="rExport">Als Datei speichern</button>
    ${navigator.canShare ? '<button type="button" class="btn" id="rShare">Teilen (z. B. AirDrop)</button>' : ''}
  </div>
  <section class="result">
    <header class="rhead"><h1>Ergebnisübersicht · Gruppe ${esc(group.name)}</h1><p>${esc(App.tour.title)} · ${new Date().toLocaleDateString('de-DE')}${editable ? '' : ` · ${esc(res.origin || '')}`}</p></header>
    ${p2 ? `<div class="seg2 no-print" role="group" aria-label="Ansicht"><button type="button" data-view="entwurf" aria-pressed="${resView === 'entwurf'}">nach Entwurf</button><button type="button" data-view="kategorien" aria-pressed="${resView === 'kategorien'}">nach Kategorien sortiert</button></div>` : ''}
    <p class="hint no-print">Tippen Sie auf eine Markierung, um direkt zur Stelle im Entwurf zu springen.</p>
    ${p2 && resView === 'kategorien' ? catView(res, rooms) : rooms.length ? rooms.map((room) => {
      const marks = roomMarks(res.marks, room.id);
      const d = res.decisions?.[room.id] || {};
      return `<article class="panel rroom">
        <h2>${esc(room.tag || room.name)} <small>${esc(room.name)}</small></h2>
        <div class="tscroll"><table class="rtable"><thead><tr><th>Nr.</th><th>Stelle</th><th>Notiz</th>${p2 ? '<th>Kategorie</th><th>Begründung</th>' : ''}</tr></thead><tbody>
        ${marks.length ? marks.map((m, i) => `<tr class="goto" data-goto="${m.id}" data-room="${room.id}"><td><span class="rnum${m.q ? ' q' : ''}">${i + 1}${m.q ? '?' : ''}</span></td>
          <td class="rwhere">${thumb(room, m)}<b>${esc(whereLabel(room, m))}</b>${m.kind === 'text' ? `<br>„${esc(m.quote)}“` : ''}</td>
          <td>${esc(m.note)}</td>${p2 ? `<td>${m.cat ? `<span class="cat cat-${catKey(m.cat)}">${esc(catText(m))}</span>` : ''}</td><td>${esc(m.why)}</td>` : ''}</tr>`).join('')
          : `<tr><td colspan="${p2 ? 5 : 3}" class="empty">Noch keine Markierungen.</td></tr>`}
        </tbody></table></div>
        ${p2 ? `<div class="rdec"><h3>Unsere Freigabeentscheidung</h3>
          ${editable
            ? `<div class="chips" data-room="${room.id}">${DECISIONS.map((x) => `<button type="button" class="chip dec" data-dec="${esc(x)}" aria-pressed="${d.dec === x}">${esc(x)}</button>`).join('')}</div>
               <label class="lbl" for="dt-${room.id}">Begründung</label><textarea id="dt-${room.id}" data-dt="${room.id}" rows="3" placeholder="Wir empfehlen …, weil …">${esc(d.text || '')}</textarea>
               <p class="ptext" data-pt="${room.id}">${esc(d.text || '')}</p>`
            : `<p><b>${esc(d.dec || 'keine Entscheidung')}</b></p>${d.text ? `<p>${esc(d.text)}</p>` : ''}`}
        </div>` : ''}
        ${t.unlocked && t.overlay ? compareHtml(room, res.marks) : ''}
      </article>`;
    }).join('') : '<p class="empty">Noch keine Markierungen.</p>'}
    <p class="note">Fiktive Unterrichtsmaterialien, KI-gestützt erstellt. Alle Personen, Praxen und Inhalte sind ausgedacht.</p>
  </section>
  <p class="hint no-print">Speichern Sie diese Übersicht am Ende als Screenshot in der Taskcard (Kapitel 6 der Marketing-Mappe). Mit „Als Datei speichern“ erhält die Lehrkraft Ihr Ergebnis für die Auswertung.</p>
  ${editable ? '<div class="row no-print danger-zone"><button type="button" class="btn danger" id="rReset">Alle Markierungen dieser Gruppe löschen</button></div>' : ''}
  </div>`;

  const root = main.firstElementChild;
  root.addEventListener('click', (e) => {
    const v = e.target.closest('[data-view]');
    if (v) { resView = v.dataset.view; renderResults(main); return; }
    const g = e.target.closest('[data-goto]');
    if (g && !e.target.closest('textarea, .chip')) {
      App.pendingJump = g.dataset.goto;
      location.hash = `#/raum/${encodeURIComponent(g.dataset.room)}`;
    }
  });
  $('#rPrint').onclick = () => window.print();
  const file = () => resultFile(res, group);
  $('#rExport').onclick = () => {
    const f = file();
    const url = URL.createObjectURL(f);
    const a = document.createElement('a');
    a.href = url;
    a.download = f.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  $('#rShare')?.addEventListener('click', async () => {
    const f = file();
    if (!navigator.canShare({ files: [f] })) { toast('Teilen wird auf diesem Gerät nicht unterstützt. Bitte „Als Datei speichern“ verwenden.'); return; }
    try { await navigator.share({ files: [f], title: `Ergebnis Gruppe ${group.name}` }); } catch { /* abgebrochen */ }
  });
  if (!editable) return;

  const r = res.raw;
  const saveLater = debounce(() => saveResult(r), 500);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.chip.dec');
    if (!b) return;
    const roomId = b.closest('[data-room]').dataset.room;
    const on = b.getAttribute('aria-pressed') === 'true';
    $$(`[data-room="${roomId}"] .chip`, root).forEach((c) => c.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', String(!on));
    r.decisions[roomId] = { ...(r.decisions[roomId] || {}), dec: on ? '' : b.dataset.dec };
    saveResult(r);
  });
  root.addEventListener('input', (e) => {
    const ta = e.target.closest('[data-dt]');
    if (!ta) return;
    const roomId = ta.dataset.dt;
    r.decisions[roomId] = { ...(r.decisions[roomId] || {}), text: ta.value };
    const pt = root.querySelector(`[data-pt="${roomId}"]`);
    if (pt) pt.textContent = ta.value;
    saveLater();
  });
  armConfirm($('#rReset'), 'Wirklich alle Markierungen löschen? Noch einmal tippen', async () => {
    r.marks.length = 0;
    r.decisions = {};
    await saveResult(r);
    toast('Alle Markierungen dieser Gruppe wurden gelöscht.');
    nav.rerender();
  });
}

export { today };
