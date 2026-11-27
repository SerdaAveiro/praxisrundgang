// Einstieg: Laden, Navigation, Kopfleiste.
import { $, esc, toast, nav } from './util.js';
import { storage } from './db.js';
import { App, loadAll, normalizeTour, saveSettings, saveTour, currentGroup, roomById, resultByKey, securePassword, SAMPLE_VERSION, migrateResults } from './store.js';
import { installSample, loadRemoteTour, checkRemote } from './io.js';
import { renderStation, destroyStation } from './station.js';
import { closeSheet } from './sheet.js';
import { renderStart, renderPlan, renderResults } from './pages.js';
import { renderEditor } from './editor.js';
import { renderEval, renderSolutions, renderCategories } from './teacher.js';

let currentRoute = '';

function renderHeader(name) {
  const g = currentGroup();
  const t = App.teacher;
  const ph = App.settings.phase;
  $('#top').innerHTML = `<a class="brand" href="#/start">${esc(App.tour.title)}</a>
    <nav class="hmeta" aria-label="Navigation">
      <div class="seg" role="group" aria-label="Phase">
        <button type="button" data-phase="1" aria-pressed="${ph === 1}">1 · Markieren</button>
        <button type="button" data-phase="2" aria-pressed="${ph === 2}">2 · Einordnen</button>
      </div>
      <a class="pill${name === 'start' ? ' on' : ''}" href="#/start">${g ? `Gruppe ${esc(g.name)}` : 'Gruppe wählen'}</a>
      <a class="pill${name === 'ergebnis' ? ' on' : ''}" href="#/ergebnis">Ergebnis</a>
      ${t.unlocked ? `<span class="tgroup" aria-label="Lehrkraft">
        <a class="pill t${name === 'loesungen' ? ' on' : ''}" href="#/loesungen">Lösungen</a>
        <a class="pill t${name === 'kategorien' ? ' on' : ''}" href="#/kategorien">Nach Kategorien</a>
        <button type="button" class="pill t" id="hOverlay" aria-pressed="${t.overlay}">Musterlösung ${t.overlay ? 'an' : 'aus'}</button>
        <a class="pill t${name === 'auswertung' ? ' on' : ''}" href="#/auswertung">Auswertung</a>
        <a class="pill t${name === 'editor' ? ' on' : ''}" href="#/editor">Editor</a>
        <button type="button" class="pill t" id="hLock">Abmelden</button></span>` : ''}
    </nav>`;
  $('#top').querySelector('.seg').onclick = async (e) => {
    const b = e.target.closest('[data-phase]');
    if (!b) return;
    App.settings.phase = +b.dataset.phase;
    await saveSettings();
    route();
  };
  $('#hOverlay')?.addEventListener('click', () => { t.overlay = !t.overlay; route(); });
  $('#hLock')?.addEventListener('click', () => {
    Object.assign(t, { unlocked: false, overlay: false, editSolution: false, viewKey: null });
    try { sessionStorage.removeItem('praxis-lk'); } catch { /* */ }
    location.hash = '#/start';
    route();
  });
}

function renderBanner() {
  const t = App.teacher;
  const b = $('#banner');
  let h = '';
  if (storage.mode === 'memory') h += '<div class="ban warn">Dieser Browser erlaubt keine dauerhafte Speicherung (z. B. privates Surfen). Markierungen gehen beim Schließen verloren.</div>';
  if (t.unlocked && t.editSolution) h += '<div class="ban sol">Sie bearbeiten die Musterlösung. Neue Markierungen gehören zur Musterlösung. <button type="button" class="btn" id="bEndSol">Bearbeitung beenden</button></div>';
  else if (t.unlocked && t.viewKey) {
    const r = resultByKey(t.viewKey);
    h += `<div class="ban view">Ansicht: Gruppe ${esc(r?.name || '')} (${esc(r?.origin || '')}, nur lesen). <button type="button" class="btn" id="bEndView">Ansicht beenden</button></div>`;
  }
  b.innerHTML = h;
  $('#bEndSol')?.addEventListener('click', () => { t.editSolution = false; location.hash = '#/editor'; route(); });
  $('#bEndView')?.addEventListener('click', () => { t.viewKey = null; route(); });
}

export function route() {
  destroyStation();
  closeSheet();
  const [rawName, arg] = location.hash.replace(/^#\/?/, '').split('/');
  let name = rawName || 'start';
  let arg2 = arg;
  if (!rawName && currentGroup() && roomById(currentGroup().room)) { name = 'raum'; arg2 = currentGroup().room; }
  const t = App.teacher;
  if ((name === 'editor' || name === 'auswertung' || name === 'loesungen' || name === 'kategorien') && !t.unlocked) {
    toast('Bitte melden Sie sich zuerst unten auf der Startseite unter „Lehrkraft“ mit dem Passwort an.');
    name = 'start';
  }
  const routeKey = `${name}/${arg2 || ''}`;
  const sameRoute = routeKey === currentRoute;
  currentRoute = routeKey;
  renderHeader(name);
  renderBanner();
  const main = $('#main');
  try {
    if (name === 'plan') renderPlan(main);
    else if (name === 'raum') {
      const r = roomById(decodeURIComponent(arg2 || ''));
      if (r) renderStation(main, r);
      else renderPlan(main);
    } else if (name === 'ergebnis') renderResults(main);
    else if (name === 'editor') renderEditor(main);
    else if (name === 'auswertung') renderEval(main);
    else if (name === 'loesungen') renderSolutions(main);
    else if (name === 'kategorien') renderCategories(main);
    else renderStart(main);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<section class="panel"><h1>Es ist ein Fehler aufgetreten</h1><p>${esc(e.message)}</p><p><a class="btn" href="#/plan">Zum Grundriss</a></p></section>`;
  }
  if (!sameRoute) window.scrollTo(0, 0);
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !location.search.includes('sw=1')) return;
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service Worker nicht registriert', e));
}

async function boot() {
  // Programmteile sind geladen: Ladehinweis ersetzen, damit die Selbstreparatur in index.html nicht anspringt.
  const ld = document.querySelector('main .loading');
  if (ld) { ld.className = 'booting'; ld.textContent = 'Der Rundgang wird vorbereitet …'; }
  try {
    await loadAll();
  } catch (e) {
    console.error(e);
    toast(`Gespeicherte Daten konnten nicht gelesen werden: ${e.message}`, 'error', 10000);
  }
  if (!App.tour) {
    let ok = false;
    try {
      ok = await loadRemoteTour();
    } catch (e) {
      toast(`Die Datei rundgang.zip konnte nicht geladen werden: ${e.message}`, 'error', 9000);
    }
    if (!ok) {
      try {
        await installSample();
      } catch (e) {
        toast(e.message, 'error', 10000);
        const { buildSample } = await import('./sample.js');
        App.tour = buildSample().tour;
      }
    }
  }
  // Unveränderten Beispiel-Rundgang einer älteren Fassung automatisch erneuern
  const t0 = App.tour;
  if (t0 && !t0.localEdits && (t0.isSample || t0.rooms?.some((r) => r.id === 'r-buero')) && t0.sampleVersion !== SAMPLE_VERSION) {
    const from = t0.sampleVersion || 1;
    try { await installSample(); await migrateResults(from); } catch (e) { console.warn(e); }
  }
  const roomsBefore = App.tour.rooms.length;
  normalizeTour(App.tour);
  if (await securePassword(App.tour) || App.tour.rooms.length !== roomsBefore) await saveTour(false);
  try { App.teacher.unlocked = sessionStorage.getItem('praxis-lk') === '1'; } catch { /* */ }
  try { navigator.storage?.persist?.(); } catch { /* */ }
  nav.rerender = route;
  window.addEventListener('hashchange', route);
  route();
  registerSW();
  checkRemote().then((st) => {
    if (!st) return;
    App.remoteUpdate = st;
    if (currentRoute.startsWith('start')) route();
  });
}

boot();
