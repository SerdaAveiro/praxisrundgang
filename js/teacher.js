// Lehrkraft-Auswertung: Vergleich Gruppe vs. Musterlösung, mehrere Gruppen nebeneinander.
import { $, esc, toast, nav, armConfirm } from './util.js';
import { dbDel } from './db.js';
import {
  App, allResults, roomMarks, isTimed, isMarkable, resolveText, whereLabel, catText, catKey, groupById, roomById,
  frameMediaAt, mediaUrl, mediaAr, isOk, CATS,
} from './store.js';
import { importResultFiles } from './io.js';

/** Ordnet Gruppenmarkierungen den Stellen der Musterlösung zu (1:1, beste Übereinstimmung zuerst). */
export function matchMarks(room, sol, marks) {
  const timed = isTimed(room);
  const sameSpot = (s, g) => (timed ? Math.abs((s.t || 0) - (g.t || 0)) <= 2 : s.frame === g.frame);
  const cand = [];
  for (const s of sol) {
    const rivals = sol.filter((o) => o.kind === 'pin' && s.kind === 'pin' && sameSpot(s, o)).length;
    for (const g of marks) {
      if (s.kind !== g.kind) continue;
      if (s.kind === 'text') {
        if (s.field !== g.field) continue;
        const a = resolveText(room, s);
        const b = resolveText(room, g);
        if (!a || !b) continue;
        const ov = Math.min(a.end, b.end) - Math.max(a.start, b.start);
        if (ov > 0) cand.push([-ov, s, g]);
        continue;
      }
      if (!sameSpot(s, g)) continue;
      const dist = Math.hypot((s.x || 0) - (g.x || 0), (s.y || 0) - (g.y || 0));
      if (rivals > 1 && dist > 30) continue;
      cand.push([dist + (timed ? Math.abs((s.t || 0) - (g.t || 0)) * 10 : 0), s, g]);
    }
  }
  cand.sort((a, b) => a[0] - b[0]);
  const pairs = new Map();
  const used = new Set();
  for (const [, s, g] of cand) {
    if (pairs.has(s.id) || used.has(g.id)) continue;
    pairs.set(s.id, g);
    used.add(g.id);
  }
  return { pairs, extras: marks.filter((g) => !used.has(g.id)) };
}

function status(s, g) {
  if (!g) return ['miss', 'nicht markiert'];
  if (!g.cat) return ['open', 'markiert, noch nicht eingeordnet'];
  if (g.cat === s.cat || (s.cat2 && g.cat === s.cat2)) return ['ok', 'Kategorie passt'];
  return ['diff', 'andere Kategorie'];
}

function cell(room, s, g, list) {
  const [k, txt] = status(s, g);
  if (!g) return `<span class="st st-${k}">${esc(txt)}</span>`;
  const n = list.indexOf(g) + 1;
  return `<span class="st st-${k}">Nr. ${n}${g.q ? '?' : ''}${g.cat ? ` · ${esc(g.cat)}` : ''}</span><small>${esc(txt)}</small>${g.note ? `<small class="cnote">„${esc(g.note)}“</small>` : ''}`;
}

/** Vergleichstabelle für eine Gruppe (Ergebnisübersicht in der Lehrkraft-Ansicht). */
export function compareHtml(room, marks) {
  const sol = roomMarks(App.tour.solution, room.id);
  if (!sol.length) return '<div class="cmp"><p class="hint">Für diesen Raum ist keine Musterlösung angelegt.</p></div>';
  const list = roomMarks(marks, room.id);
  const { pairs, extras } = matchMarks(room, sol, list);
  const prob = sol.filter((x) => !isOk(x));
  const okHits = sol.filter((x) => isOk(x) && pairs.get(x.id));
  return `<div class="cmp"><h3>Vergleich mit der Musterlösung (${prob.length} problematische Stellen)</h3>
    <div class="tscroll"><table class="rtable"><thead><tr><th>Musterlösung</th><th>Kategorie und Entscheidung</th><th>Gruppe</th></tr></thead><tbody>
    ${prob.map((s) => `<tr><td><b>${esc(s.label || '')}</b> ${esc(whereLabel(room, s))}<br><small>${esc(s.desc || s.quote || '')}</small></td>
      <td><span class="cat cat-${catKey(s.cat)}">${esc(catText(s))}</span><br><small>${esc(s.why || '')}</small>${s.decision ? `<br><small><b>${esc(s.decision)}</b>${s.decisionNote ? ` – ${esc(s.decisionNote)}` : ''}</small>` : ''}</td>
      <td>${cell(room, s, pairs.get(s.id), list)}</td></tr>`).join('')}
    </tbody></table></div>
    ${okHits.length ? `<p class="okline"><b>Markiert, ist aber unproblematisch:</b> ${okHits.map((x) => `${esc(x.label)} (Nr. ${list.indexOf(pairs.get(x.id)) + 1})`).join(' · ')}</p>` : ''}
    ${extras.length ? `<p><b>Zusätzlich markiert:</b> ${extras.map((g) => `Nr. ${list.indexOf(g) + 1} (${esc(whereLabel(room, g))}${g.cat ? `, ${esc(g.cat)}` : ''})`).join(' · ')}</p>` : ''}</div>`;
}

let evalRoomId = null;

function matrixHtml(room, results) {
  const sol = roomMarks(App.tour.solution, room.id);
  const cols = results.filter((r) => r.marks.some((m) => m.room === room.id) || groupById(r.groupId)?.room === room.id);
  if (!cols.length) return '<p class="empty">Für diese Station liegen noch keine Gruppenergebnisse vor.</p>';
  const data = cols.map((r) => {
    const list = roomMarks(r.marks, room.id);
    return { r, list, ...matchMarks(room, sol, list) };
  });
  const head = `<tr><th>Musterlösung</th>${data.map((d) => `<th>Gruppe ${esc(d.r.name)}<small>${esc(d.r.origin)}</small></th>`).join('')}</tr>`;
  const rows = sol.filter((x) => !isOk(x)).map((s) => `<tr><td><b>${esc(s.label || '')}</b> <span class="cat cat-${catKey(s.cat)}">${esc(catText(s))}</span><br><small>${esc(s.desc || s.quote || whereLabel(room, s))}</small></td>
    ${data.map((d) => `<td>${cell(room, s, d.pairs.get(s.id), d.list)}</td>`).join('')}</tr>`).join('');
  const extras = `<tr><td><b>Zusätzliche Markierungen</b></td>${data.map((d) => `<td>${d.extras.length ? d.extras.map((g) => `<small>Nr. ${d.list.indexOf(g) + 1}: ${esc(whereLabel(room, g))}${g.kind === 'text' ? ` „${esc(g.quote)}“` : ''}${g.cat ? ` · ${esc(g.cat)}` : ''}${g.note ? ` – ${esc(g.note)}` : ''}</small>`).join('') : '<small>keine</small>'}</td>`).join('')}</tr>`;
  const okRow = `<tr class="okrow"><td><b>Markiert, aber unproblematisch</b><br><small>${sol.filter(isOk).map((x) => esc(x.label)).join(', ') || '–'}</small></td>${data.map((d) => { const hits = sol.filter((x) => isOk(x) && d.pairs.get(x.id)); return `<td>${hits.length ? hits.map((x) => `<small>${esc(x.label)} (Nr. ${d.list.indexOf(d.pairs.get(x.id)) + 1})</small>`).join('') : '<small>keine</small>'}</td>`; }).join('')}</tr>`;
  const dec = `<tr><td><b>Freigabeentscheidung</b></td>${data.map((d) => { const x = d.r.decisions?.[room.id] || {}; return `<td>${x.dec ? `<b>${esc(x.dec)}</b>` : '<small>keine Entscheidung</small>'}${x.text ? `<small>${esc(x.text)}</small>` : ''}</td>`; }).join('')}</tr>`;
  return `<div class="tscroll"><table class="rtable matrix"><thead>${head}</thead><tbody>${rows}${okRow}${extras}${dec}</tbody></table></div>`;
}

export function renderEval(main) {
  const results = allResults();
  const rooms = App.tour.rooms.filter(isMarkable);
  const room = rooms.find((r) => r.id === evalRoomId) || rooms[0];
  evalRoomId = room?.id || null;
  main.innerHTML = `<div class="ev-root"><div class="bar"><h1>Auswertung</h1></div>
  <section class="panel">
    <h2>Gruppenergebnisse</h2>
    <p class="hint">Importieren Sie die Ergebnisdateien (JSON), die die Gruppen auf der Ergebnisseite gespeichert haben. Ergebnisse, die auf diesem Gerät entstanden sind, werden automatisch berücksichtigt.</p>
    <div class="row"><label class="btn file primary">Ergebnisdateien importieren<input type="file" id="evImp" multiple accept=".json,application/json"></label></div>
    <ul class="evlist">${results.map((r) => `<li><span><b>Gruppe ${esc(r.name)}</b> <small>${esc(r.origin)} · ${r.marks.length} Markierungen</small></span>
      <span class="row"><button type="button" class="btn" data-show="${esc(r.key)}">Auf dem Entwurf zeigen</button><button type="button" class="btn" data-res="${esc(r.key)}">Ergebnisübersicht</button>${r.editable ? '' : `<button type="button" class="btn danger" data-rm="${esc(r.groupId)}">Entfernen</button>`}</span></li>`).join('') || '<li class="empty">Noch keine Ergebnisse vorhanden.</li>'}</ul>
  </section>
  ${room ? `<div class="tabs" role="tablist">${rooms.map((r) => `<button type="button" class="tab" data-room="${r.id}" aria-pressed="${r.id === room.id}">${esc(r.tag || r.name)}</button>`).join('')}</div>
  <section class="panel"><h2>${esc(room.tag || room.name)}: Gruppen im Vergleich mit der Musterlösung</h2>${matrixHtml(room, results)}
    <p class="row"><button type="button" class="btn" data-solshow="${room.id}">Musterlösung auf dem Entwurf zeigen</button></p></section>` : ''}</div>`;
  const root = main.firstElementChild;

  $('#evImp').addEventListener('change', async (e) => {
    const files = [...e.target.files];
    if (!files.length) return;
    const { n, errors } = await importResultFiles(files);
    if (n) toast(`${n} Ergebnisdatei${n === 1 ? '' : 'en'} importiert.`);
    errors.forEach((x) => toast(x, 'error', 9000));
    renderEval(main);
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-show],[data-res],[data-room],[data-solshow]');
    if (!b) return;
    if (b.dataset.room) { evalRoomId = b.dataset.room; renderEval(main); return; }
    if (b.dataset.solshow) {
      App.teacher.viewKey = null;
      App.teacher.overlay = true;
      location.hash = `#/raum/${b.dataset.solshow}`;
      return;
    }
    const key = b.dataset.show || b.dataset.res;
    App.teacher.viewKey = key;
    App.teacher.overlay = true;
    if (b.dataset.res) { location.hash = '#/ergebnis'; return; }
    const r = results.find((x) => x.key === key);
    const target = (room && r?.marks.some((m) => m.room === room.id) ? room.id : null) || groupById(r?.groupId)?.room || room?.id;
    location.hash = `#/raum/${target}`;
  });
  root.querySelectorAll('[data-rm]').forEach((btn) => armConfirm(btn, 'Wirklich entfernen?', async () => {
    const gid = btn.dataset.rm;
    try { await dbDel('imports', gid); } catch (err) { toast(err.message, 'error'); }
    App.imports.delete(gid);
    if (App.teacher.viewKey === `imp:${gid}`) App.teacher.viewKey = null;
    nav.rerender();
  }));
}

export const roomForResult = (r) => roomById(groupById(r?.groupId)?.room);

// ---------------------------------------------------------------- Lösungsseite

function solThumb(room, m) {
  if (m.kind === 'text') return `<blockquote class="solquote">„${esc(m.quote)}“</blockquote>`;
  const c = room.content || {};
  const pin = `<i style="left:${m.x}%;top:${m.y}%"><b>${esc(m.label || '')}</b></i>`;
  const id = frameMediaAt(room, m);
  if (id) return `<span class="solthumb" style="aspect-ratio:${mediaAr(id, 1)}"><img src="${mediaUrl(id)}" alt="">${pin}</span>`;
  const vid = c.video;
  if (vid && App.media.get(vid)) {
    return `<span class="solthumb" style="aspect-ratio:${mediaAr(vid, 9 / 16)}"><video src="${mediaUrl(vid)}#t=${m.t || 0}" muted playsinline preload="metadata"></video>${pin}</span>`;
  }
  return '';
}

export function renderSolutions(main) {
  const rooms = App.tour.rooms;
  const qs = String(App.tour.checkQuestions || '').split('\n').map((x) => x.trim()).filter(Boolean);
  main.innerHTML = `<div class="sol-root">
    <div class="bar"><h1>Lösungen</h1><span class="grow"></span><button type="button" class="btn no-print" id="solPrint">Drucken / als PDF</button></div>
    <p class="lead">Erwartungshorizont aller Stationen – nur in der Lehrkraft-Ansicht sichtbar. Antippen von „Auf dem Entwurf zeigen“ blendet die Lösung direkt über dem Entwurf ein.</p>
    <div class="tabs no-print">${rooms.map((r) => `<button type="button" class="tab" data-jump="${r.id}">${esc(r.tag || r.name)}</button>`).join('')}${qs.length ? '<button type="button" class="tab" data-jump="pruef">Prüffragen</button>' : ''}</div>
    ${rooms.map((room) => {
      const all = roomMarks(App.tour.solution, room.id);
      const sol = all.filter((x) => !isOk(x));
      const okList = all.filter(isOk);
      const rel = room.release || {};
      return `<section class="panel solroom" id="sol-${room.id}">
        <div class="bar"><h2>${esc(room.tag || room.name)} <small>${esc(room.name)}</small></h2><span class="grow"></span>
          <button type="button" class="btn no-print" data-show="${room.id}">Auf dem Entwurf zeigen</button></div>
        ${rel.dec ? `<div class="release"><span class="rel-dec">Freigabe-Empfehlung: ${esc(rel.dec)}</span>${rel.text ? `<p>${esc(rel.text)}</p>` : ''}</div>` : ''}
        ${sol.length ? `<div class="solgrid">${sol.map((m) => `<article class="solcard">
          ${solThumb(room, m)}
          <div class="solbody">
            <h3><span class="sollabel">${esc(m.label || '')}</span> ${esc(whereLabel(room, m))}</h3>
            ${m.desc ? `<p>${esc(m.desc)}</p>` : ''}
            <p><span class="cat cat-${catKey(m.cat)}">${esc(catText(m) || 'ohne Kategorie')}</span></p>
            ${m.why ? `<p><b>Begründung:</b> ${esc(m.why)}</p>` : ''}
            ${m.decision ? `<p><b>Entscheidung:</b> ${esc(m.decision)}${m.decisionNote ? ` – ${esc(m.decisionNote)}` : ''}</p>` : ''}
            ${m.note ? `<p class="hint">Erwartete Notiz (Erarbeitung 1): ${esc(m.note)}</p>` : ''}
          </div></article>`).join('')}</div>` : '<p class="empty">Für diesen Raum ist noch keine Musterlösung angelegt (Editor → „Musterlösung in diesem Raum bearbeiten“).</p>'}
        ${okList.length ? `<p class="okline"><b>Unproblematisch, muss nicht markiert werden:</b> ${okList.map((x) => `${esc(x.label)} – ${esc(x.desc || x.quote || '')}`).join(' · ')}</p>` : ''}
      </section>`;
    }).join('')}
    ${qs.length ? `<section class="panel" id="sol-pruef"><h2>Prüffragen für alle künftigen Werbemittel</h2><dl class="qlist">${qs.map((line) => {
      const i = line.indexOf(':');
      return i > 0 ? `<div><dt>${esc(line.slice(0, i))}</dt><dd>${esc(line.slice(i + 1).trim())}</dd></div>` : `<div><dd>${esc(line)}</dd></div>`;
    }).join('')}</dl></section>` : ''}
  </div>`;
  const root = main.firstElementChild;
  root.querySelector('#solPrint').onclick = () => window.print();
  root.addEventListener('click', (e) => {
    const j = e.target.closest('[data-jump]');
    if (j) { root.querySelector(`#sol-${j.dataset.jump}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const s2 = e.target.closest('[data-show]');
    if (s2) {
      App.teacher.overlay = true;
      App.teacher.viewKey = null;
      App.teacher.editSolution = false;
      location.hash = `#/raum/${encodeURIComponent(s2.dataset.show)}`;
    }
  });
}

// ---------------------------------------------------------------- Alle Stationen nach Kategorien (Präsentation 2)

const revealed = new Set();

export function renderCategories(main) {
  const rooms = App.tour.rooms;
  const roomOf = (m) => rooms.find((r) => r.id === m.room);
  const order = (m) => rooms.indexOf(roomOf(m)) * 1000 + (m.created || 0) / 1e10;
  const sol = App.tour.solution.filter((m) => roomOf(m)).sort((a, b) => order(a) - order(b));
  const card = (m) => {
    const room = roomOf(m);
    const open = revealed.has(m.id);
    return `<button type="button" class="kcard${open ? ' open' : ''}${isOk(m) ? ' okcard' : ''}" data-rev="${m.id}" aria-expanded="${open}">
      ${open ? `<span class="khead"><span class="sollabel">${esc(m.label || '')}</span><span>${esc(room.tag || room.name)}</span></span>
        ${solThumb(room, m)}
        <span class="kdesc">${esc(m.desc || m.quote || whereLabel(room, m))}</span>
        ${m.cat2 ? `<span class="also">auch: ${esc(m.cat2)}</span>` : ''}
        ${m.why ? `<span class="kwhy">${esc(m.why)}</span>` : ''}`
      : '<span class="kcover">Tippen zum Aufdecken</span>'}
    </button>`;
  };
  const prob = sol.filter((m) => !isOk(m));
  const ok = sol.filter(isOk);
  main.innerHTML = `<div class="kat-root">
    <div class="bar"><h1>Alle Stationen nach Kategorien</h1><span class="grow"></span>
      <button type="button" class="btn" id="kAll">Alle aufdecken</button><button type="button" class="btn" id="kNone">Alle verdecken</button></div>
    <p class="lead">${prob.length} Lösungsstellen aus ${rooms.length} Entwürfen, sortiert nach den drei Formen verbotener Werbung. Decken Sie jede Stelle erst auf, nachdem die Schülerinnen sie vorgestellt haben.</p>
    <div class="kgrid">${CATS.map((c) => {
      const list = prob.filter((m) => m.cat === c);
      return `<section class="kcol"><h2><span class="cat cat-${catKey(c)}">${esc(c)}</span> <small>${list.length} Stellen</small></h2>${list.map(card).join('') || '<p class="empty">keine</p>'}</section>`;
    }).join('')}</div>
    ${ok.length ? `<section class="kok"><h2>Unproblematisch <small>(muss nicht markiert werden)</small></h2><div class="kokgrid">${ok.map(card).join('')}</div></section>` : ''}
  </div>`;
  const root = main.firstElementChild;
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rev]');
    if (b) {
      const id = b.dataset.rev;
      if (revealed.has(id)) revealed.delete(id); else revealed.add(id);
      b.outerHTML = card(sol.find((m) => m.id === id));
      return;
    }
    if (e.target.id === 'kAll') { sol.forEach((m) => revealed.add(m.id)); renderCategories(main); }
    if (e.target.id === 'kNone') { revealed.clear(); renderCategories(main); }
  });
}
