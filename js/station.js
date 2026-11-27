// Station: Gerät mit Entwurf, freies Markieren auf Video/Bildern/Folien und in Texten.
import { $, $$, esc, uid, clamp, round2, fmtTime, toast, icon } from './util.js';
import {
  App, activeSource, roomMarks, overlayOn, isTimed, frameItems, hasMediaContent, fieldText, resolveText,
  whereLabel, catText, catKey, mediaUrl, mediaAr, isOk,
} from './store.js';
import { openSheet } from './sheet.js';
import { saveBackup } from './io.js';
import { openRoomInEditor } from './editor.js';

let ctx = null;

const HINT_P1 = 'Markieren Sie alle Stellen, die so nicht veröffentlicht werden dürften, und notieren Sie, warum. Unproblematische Inhalte müssen Sie nicht markieren. Unsichere Stellen markieren Sie mit „?“.';
const HINT_P2 = 'Ordnen Sie jede Markierung mithilfe des Infoblatts einer der drei Formen verbotener Werbung zu und begründen Sie. Erweist sich eine Markierung als unproblematisch, nehmen Sie sie zurück. Prüfen Sie, ob Sie eine Stelle übersehen haben.';
const HINT_SOL = 'Sie bearbeiten die Musterlösung: markieren wie die Schülerinnen, dann Kategorie, Begründung und Entscheidung eintragen.';

const showCats = () => !!ctx && (ctx.src.kind !== 'group' || App.settings.phase === 2);

export function destroyStation() {
  if (!ctx) return;
  try { ctx.player?.destroy?.(); } catch (e) { console.warn(e); }
  ctx.ro?.disconnect();
  document.removeEventListener('selectionchange', ctx.onSel);
  document.removeEventListener('praxis-saved', ctx.onSaved);
  $('#selbar')?.remove();
  $('#movebar')?.remove();
  ctx = null;
}

export function renderStation(main, room) {
  destroyStation();
  ctx = { room, src: activeSource(), player: null, sel: null, moveId: null, draft: null, sig: '', root: main };
  const head = `<div class="bar"><a class="btn" href="${App.teacher.unlocked ? '#/plan' : '#/start'}">${icon('back')}<span>${App.teacher.unlocked ? 'Grundriss' : 'Gruppe wechseln'}</span></a>
    <h1 class="st-title">${esc(room.tag || room.name)}<small>${esc(room.name)}${room.deviceLabel ? ` · ${esc(room.deviceLabel)}` : ''}</small></h1>
    ${App.teacher.unlocked ? '<span class="grow"></span><button type="button" class="btn t" id="stEditMedia">Medien dieses Raums ändern</button>' : ''}</div>`;
  const media = hasMediaContent(room);
  main.innerHTML = `<div class="st-root">${head}
  <div class="station">
    <div class="st-main">
      ${media || room.content.kind !== 'none' ? deviceHtml(room, media) : ''}
      ${media ? controlsHtml(room) : ''}
      ${room.device === 'tablet' && media ? '' : textCard(room)}
      ${botHtml(room)}
    </div>
    <aside class="st-side panel" id="side" aria-label="Markierungen"></aside>
  </div></div>`;
  ctx.root = main.firstElementChild;
  if (media) {
    setupPlayer();
    bindStage();
    bindControls();
  }
  bindTexts();
  $('#side').addEventListener('click', onSideClick);
  $('#stEditMedia')?.addEventListener('click', () => openRoomInEditor(room.id));
  ctx.onSaved = () => updateSaved();
  document.addEventListener('praxis-saved', ctx.onSaved);
  refresh();
  if (App.pendingJump) {
    const target = ctx.src.list.find((m) => m.id === App.pendingJump && m.room === room.id);
    App.pendingJump = null;
    if (target) { ctx.started = true; updateBigPlay(); setTimeout(() => ctx && jump(target), 150); return; }
  }
  if (ctx.player?.auto) ctx.player.play();
}

// ---------------------------------------------------------------- HTML-Bausteine

function stageHtml(media) {
  if (!media) return '<div class="stage"><p class="nomedia">Für diesen Raum ist noch kein Medium hinterlegt.</p></div>';
  return `<div class="stage" id="stage"><div class="mbox" id="mbox"><div class="media" id="media"></div>
    <div class="hit" id="hit" aria-label="Entwurf – tippen Sie auf eine Stelle, um sie zu markieren"></div><div class="pins" id="pins"></div></div>
    <button type="button" class="bigplay" id="bigPlay" hidden>${icon('play')}<span>Video starten</span></button></div>`;
}

function tabletAr(room) {
  const first = frameItems(room)[0]?.media || room.content.video;
  return clamp(mediaAr(first, 1), 0.8, 1.91);
}

function deviceHtml(room, media) {
  const t = room.texts || {};
  switch (room.device) {
    case 'tablet':
      return `<div class="device dev-tablet"><div class="ig">
        <div class="ig-head"><i class="ig-av"></i><b>${esc(t.account || 'praxis')}</b><span>Entwurf · Vorschau</span></div>
        <div class="screen" style="aspect-ratio:${tabletAr(room)}">${stageHtml(media)}</div>
        <div class="ig-actions" aria-hidden="true">${icon('heart')}${icon('comment')}${icon('share')}</div>
        ${media ? `<div class="ig-texts">${textsInner(room)}</div>` : ''}</div></div>`;
    case 'tv':
      return `<div class="device dev-tv"><div class="screen">${stageHtml(media)}</div></div>`;
    case 'laptop':
      return `<div class="device dev-laptop"><div class="lid"><div class="screen">${stageHtml(media)}</div></div><div class="base"></div></div>`;
    default:
      return `<div class="device dev-phone"><div class="screen">${stageHtml(media)}
        <div class="tt-side" aria-hidden="true"><span>${icon('heart')}</span><span>${icon('comment')}</span><span>${icon('share')}</span></div>
        ${t.account ? `<div class="tt-acc" aria-hidden="true">${esc(t.account)}</div>` : ''}</div></div>`;
  }
}

function controlsHtml(room) {
  const c = room.content;
  if (isTimed(room)) {
    return `<div class="ctrl timed">
      <button type="button" class="cbtn primary" id="cPlay"></button>
      <div class="tl" id="tl" aria-label="Zeitleiste"><div class="track"><div class="fill" id="tlFill"></div></div><div class="thumb" id="tlThumb"></div><div class="ticks" id="ticks"></div></div>
      <span class="time" id="cTime">0:00 / 0:00</span>
      <button type="button" class="cbtn" id="cSound"></button>
    </div>
    <p class="hint">Ins Video tippen hält es an – dann auf die Stelle tippen. Rote Striche = Ihre Markierungen.</p>`;
  }
  const unit = c.kind === 'carousel' ? 'Bild' : 'Folie';
  return `<div class="ctrl">
      <button type="button" class="cbtn" id="cPrev">${icon('prev')}<span>${unit} zurück</span></button>
      ${c.kind === 'slideshow' ? '<button type="button" class="cbtn primary" id="cPlay"></button>' : ''}
      <button type="button" class="cbtn" id="cNext"><span>${unit} weiter</span>${icon('next')}</button>
    </div>
    <div class="dots" id="dots"></div>
    <p class="hint">${c.kind === 'carousel'
      ? 'Wischen zum Blättern · auf eine Stelle tippen zum Markieren.'
      : 'Läuft in Dauerschleife · antippen hält an · dann auf die Stelle tippen.'}</p>`;
}

function mtext(field, text) {
  let pos = 0;
  let out = '';
  for (const p of String(text).split(/(\s+)/)) {
    if (!p) continue;
    const s = pos;
    const e = pos + p.length;
    pos = e;
    out += /^\s+$/.test(p) ? `<span class="sp" data-s="${s}" data-e="${e}">${esc(p)}</span>` : `<span class="w" data-s="${s}" data-e="${e}">${esc(p)}</span>`;
  }
  return `<span class="mtext" data-field="${esc(field)}">${out}</span>`;
}

function textsInner(room) {
  const t = room.texts || {};
  let h = '';
  if (t.caption) h += `<div class="tfield">${t.account ? `<b class="tacc">${esc(t.account)}</b> ` : ''}${mtext('caption', t.caption)}</div>`;
  if (t.hashtags) h += `<div class="tfield tags">${mtext('hashtags', t.hashtags)}</div>`;
  (t.comments || []).forEach((c, i) => {
    if (c.text) h += `<div class="tfield tcomment"><b class="tuser">${esc(c.user || 'Kommentar')}</b> ${mtext(`comment:${i}`, c.text)}</div>`;
  });
  return h;
}

function textCard(room) {
  const inner = textsInner(room);
  if (!inner) return '';
  return `<section class="txtcard ${room.device === 'phone' ? 'dark' : ''}"><h2 class="tc-h">Text zum Beitrag</h2>${inner}
    <p class="hint">Wort antippen zum Markieren · zweites Wort erweitert die Auswahl.</p></section>`;
}

function botHtml(room) {
  const b = room.texts?.bot;
  if (!b || !(b.comment || b.reply)) return '';
  return `<section class="bot"><div class="bot-lbl">Vorschau Antwort-Bot – noch nicht veröffentlicht</div>
    ${b.comment ? `<div class="bub u"><small>${esc(b.user || 'Nutzerin')} (Beispiel-Kommentar)</small>${mtext('bot.comment', b.comment)}</div>` : ''}
    ${b.reply ? `<div class="bub b"><small>Geplante automatische Antwort der Praxis</small>${mtext('bot.reply', b.reply)}</div>` : ''}</section>`;
}

// ---------------------------------------------------------------- Player

function say(text) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE';
    speechSynthesis.speak(u);
  } catch { /* Sprachausgabe nicht verfügbar */ }
}
function stopSay() {
  try { speechSynthesis.cancel(); } catch { /* */ }
}

function makeVideoPlayer(host, id, loop, onChange) {
  const P = { t: 0, duration: App.media.get(id)?.duration || 0, paused: true, muted: true, ar: mediaAr(id, 9 / 16), timed: true };
  host.innerHTML = `<video playsinline webkit-playsinline preload="auto" muted ${loop ? 'loop' : ''}></video>`;
  const v = host.querySelector('video');
  v.muted = true;
  v.src = mediaUrl(id);
  let raf = 0;
  const loopFn = () => {
    P.t = v.currentTime;
    onChange('time');
    if (!v.paused) raf = requestAnimationFrame(loopFn);
  };
  let fixingDuration = false;
  v.addEventListener('loadedmetadata', () => {
    if (v.videoWidth) P.ar = v.videoWidth / v.videoHeight;
    if (Number.isFinite(v.duration) && v.duration > 0) {
      P.duration = v.duration;
      if (v.currentTime === 0) {
        try { v.currentTime = 0.001; } catch { /* */ }
      }
    } else {
      // Manche Dateien nennen ihre Länge nicht im Kopf: ans Ende springen, dann zurück.
      fixingDuration = true;
      try { v.currentTime = 1e7; } catch { /* */ }
    }
    onChange('meta');
  });
  v.addEventListener('durationchange', () => {
    if (!Number.isFinite(v.duration) || v.duration <= 0) return;
    P.duration = v.duration;
    if (fixingDuration) {
      fixingDuration = false;
      try { v.currentTime = 0.001; } catch { /* */ }
    }
    onChange('meta');
  });
  v.addEventListener('error', () => toast('Das Video kann auf diesem Gerät nicht abgespielt werden. Bitte im Editor als MP4 (H.264) hochladen.', 'error', 9000));
  v.addEventListener('play', () => { P.paused = false; onChange('state'); loopFn(); });
  v.addEventListener('pause', () => { P.paused = true; P.t = v.currentTime; cancelAnimationFrame(raf); onChange('state'); });
  v.addEventListener('ended', () => { P.paused = true; onChange('state'); });
  v.addEventListener('seeked', () => { P.t = v.currentTime; onChange('time'); });
  P.play = () => {
    const pr = v.play();
    pr?.catch?.((err) => toast(`Wiedergabe nicht möglich: ${err.message}`, 'error'));
  };
  P.pause = () => v.pause();
  P.seek = (t) => {
    P.t = clamp(t, 0, P.duration || 0);
    try { v.currentTime = P.t; } catch { /* */ }
    onChange('time');
  };
  P.setMuted = (m) => { P.muted = m; v.muted = m; };
  P.destroy = () => { cancelAnimationFrame(raf); v.pause(); v.removeAttribute('src'); v.load(); };
  return P;
}

function makeFramesPlayer(host, frames, onChange) {
  const starts = [];
  let acc = 0;
  for (const f of frames) { starts.push(acc); acc += Math.max(0.5, +f.dur || 3); }
  const P = { t: 0, duration: acc, paused: true, muted: true, ar: mediaAr(frames[0]?.media, 9 / 16), timed: true };
  host.innerHTML = '<img alt="" draggable="false">';
  const img = host.querySelector('img');
  let idx = -1;
  let raf = 0;
  let t0 = 0;
  const frameAt = (t) => { let i = 0; for (let k = 0; k < starts.length; k++) if (t >= starts[k]) i = k; return i; };
  const show = (speak) => {
    const i = frameAt(Math.min(P.t, P.duration - 0.001));
    if (i === idx) return;
    idx = i;
    img.src = mediaUrl(frames[i].media);
    P.ar = mediaAr(frames[i].media, 9 / 16);
    onChange('frame');
    if (speak && !P.muted && frames[i].speech) say(frames[i].speech);
  };
  const loop = () => {
    P.t = (performance.now() - t0) / 1000;
    if (P.t >= P.duration) {
      P.t = P.duration;
      P.paused = true;
      show(false);
      onChange('state');
      onChange('time');
      return;
    }
    show(true);
    onChange('time');
    raf = requestAnimationFrame(loop);
  };
  P.play = () => {
    if (!frames.length) return;
    if (P.t >= P.duration - 0.05) P.t = 0;
    P.paused = false;
    t0 = performance.now() - P.t * 1000;
    idx = -1;
    show(true);
    onChange('state');
    loop();
  };
  P.pause = () => {
    if (P.paused) return;
    P.paused = true;
    cancelAnimationFrame(raf);
    stopSay();
    onChange('state');
  };
  P.seek = (t) => {
    P.t = clamp(t, 0, P.duration);
    if (!P.paused) t0 = performance.now() - P.t * 1000;
    show(false);
    onChange('time');
  };
  P.setMuted = (m) => { P.muted = m; if (m) stopSay(); };
  P.destroy = () => { cancelAnimationFrame(raf); stopSay(); };
  show(false);
  return P;
}

function makeDiscretePlayer(host, items, auto, onChange) {
  const P = { frame: 0, count: items.length, paused: true, auto, ar: mediaAr(items[0]?.media, 1), timed: false };
  host.innerHTML = '<img alt="" draggable="false">';
  const img = host.querySelector('img');
  let timer = 0;
  const show = () => {
    img.src = mediaUrl(items[P.frame].media);
    P.ar = mediaAr(items[P.frame].media, 1);
    onChange('frame');
  };
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => P.go(P.frame + 1), Math.max(0.5, +items[P.frame].dur || 3) * 1000);
  };
  P.go = (i) => {
    P.frame = (i + items.length) % items.length;
    show();
    if (!P.paused) schedule();
  };
  P.play = () => { if (!auto) return; P.paused = false; schedule(); onChange('state'); };
  P.pause = () => { clearTimeout(timer); if (P.paused) return; P.paused = true; onChange('state'); };
  P.destroy = () => clearTimeout(timer);
  show();
  return P;
}

function setupPlayer() {
  const room = ctx.room;
  const c = room.content;
  const host = $('#media');
  const onChange = (type) => onPlayer(type);
  if (c.kind === 'video' && c.source === 'file') ctx.player = makeVideoPlayer(host, c.video, false, onChange);
  else if (c.kind === 'slideshow' && c.source === 'video') ctx.player = makeVideoPlayer(host, c.video, true, onChange);
  else if (c.kind === 'video') ctx.player = makeFramesPlayer(host, c.frames, onChange);
  else ctx.player = makeDiscretePlayer(host, frameItems(room), c.kind === 'slideshow', onChange);
  if (c.kind === 'slideshow' && c.source === 'video') ctx.player.auto = true;
  ctx.ro = new ResizeObserver(() => fit());
  ctx.ro.observe($('#stage'));
  fit();
}

function onPlayer(type) {
  if (!ctx || !ctx.player) return;
  if (type === 'frame' || type === 'meta') fit();
  if (type === 'meta') renderTicks();
  if (type === 'state') { updatePlayBtn(); if (!ctx.player.paused) ctx.started = true; updateBigPlay(); }
  if (type === 'frame') updateDots();
  updateTimeline();
  renderPins();
}

function fit() {
  const st = $('#stage');
  const mb = $('#mbox');
  if (!st || !mb || !ctx?.player) return;
  const W = st.clientWidth;
  const H = st.clientHeight;
  const ar = ctx.player.ar || 1;
  let w = W;
  let h = W / ar;
  if (h > H) { h = H; w = H * ar; }
  Object.assign(mb.style, { width: `${w}px`, height: `${h}px`, left: `${(W - w) / 2}px`, top: `${(H - h) / 2}px` });
}

function updateBigPlay() {
  const b = $('#bigPlay');
  if (!b || !ctx?.player) return;
  b.hidden = !(ctx.player.timed && !ctx.started && ctx.player.paused && !ctx.moveId);
}

function updatePlayBtn() {
  const b = $('#cPlay');
  const P = ctx.player;
  if (!b || !P) return;
  b.innerHTML = `${icon(P.paused ? 'play' : 'pause')}<span>${P.paused ? 'Abspielen' : 'Pause'}</span>`;
}
function updateSound() {
  const b = $('#cSound');
  const P = ctx.player;
  if (!b || !P) return;
  b.innerHTML = `${icon(P.muted ? 'mute' : 'sound')}<span>Ton ${P.muted ? 'aus' : 'an'}</span>`;
  b.setAttribute('aria-pressed', String(!P.muted));
}
function updateTimeline() {
  const P = ctx.player;
  if (!P?.timed || !$('#tl')) return;
  const pct = P.duration ? (P.t / P.duration) * 100 : 0;
  $('#tlFill').style.width = `${pct}%`;
  $('#tlThumb').style.left = `${pct}%`;
  $('#cTime').textContent = `${fmtTime(P.t)} / ${fmtTime(P.duration)}`;
}
function updateDots() {
  const box = $('#dots');
  const P = ctx.player;
  if (!box || !P || P.timed) return;
  const own = roomMarks(ctx.src.list, ctx.room.id);
  const unit = ctx.room.content.kind === 'carousel' ? 'Bild' : 'Folie';
  let h = '';
  for (let i = 0; i < P.count; i++) {
    const has = own.some((m) => m.kind === 'pin' && m.frame === i);
    h += `<button type="button" class="dot${i === P.frame ? ' on' : ''}${has ? ' has' : ''}" data-i="${i}" aria-label="${unit} ${i + 1}${has ? ', mit Markierung' : ''}"><i></i></button>`;
  }
  box.innerHTML = `${h}<span class="dlabel">${unit} ${P.frame + 1} von ${P.count}</span>`;
}

function renderTicks() {
  const box = $('#ticks');
  const P = ctx.player;
  if (!box || !P?.timed || !P.duration) { if (box) box.innerHTML = ''; return; }
  const own = roomMarks(ctx.src.list, ctx.room.id);
  let h = '';
  own.forEach((m, i) => {
    if (m.kind !== 'pin') return;
    h += `<button type="button" class="tick${m.q ? ' q' : ''}" data-t="${m.t}" data-id="${m.id}" style="left:${clamp((m.t / P.duration) * 100, 0, 100)}%" aria-label="Markierung ${i + 1} bei ${fmtTime(m.t)}"></button>`;
  });
  if (overlayOn()) {
    roomMarks(App.tour.solution, ctx.room.id).forEach((m) => {
      if (m.kind === 'pin') h += `<button type="button" class="tick sol" data-t="${m.t}" data-id="${m.id}" style="left:${clamp((m.t / P.duration) * 100, 0, 100)}%" aria-label="Musterlösung ${esc(m.label)}"></button>`;
    });
  }
  box.innerHTML = h;
}

// ---------------------------------------------------------------- Pins

function visible(m) {
  const P = ctx.player;
  if (!P || m.kind !== 'pin') return false;
  return P.timed ? Math.abs((m.t || 0) - P.t) <= 1 : m.frame === P.frame;
}

function renderPins(force) {
  const box = $('#pins');
  if (!box || !ctx.player || ctx.dragging) return;
  const items = [];
  roomMarks(ctx.src.list, ctx.room.id).forEach((m, i) => { if (visible(m)) items.push([m, String(i + 1), 'own']); });
  if (overlayOn()) roomMarks(App.tour.solution, ctx.room.id).forEach((m) => { if (visible(m)) items.push([m, m.label || 'M', 'sol']); });
  if (ctx.draft?.kind === 'pin') items.push([ctx.draft, '+', 'draft']);
  const sig = items.map(([m, n, k]) => `${k}${m.id}${n}${m.x},${m.y}${m.q ? 'q' : ''}${m.cat || ''}`).join('|') + (ctx.moveId || '');
  if (!force && sig === ctx.sig) return;
  ctx.sig = sig;
  box.innerHTML = items
    .map(([m, n, k]) => `<button type="button" class="pin ${k}${m.q ? ' q' : ''}${k === 'sol' && isOk(m) ? ' okpin' : ''}${m.id === ctx.moveId ? ' moving' : ''}" data-id="${m.id}" data-kind="${k}" style="left:${m.x}%;top:${m.y}%" aria-label="${k === 'sol' ? 'Musterlösung' : 'Markierung'} ${esc(n)}"><span>${esc(n)}${m.q ? '?' : ''}</span>${k === 'sol' ? (isOk(m) ? '<em class="okt">unproblematisch</em>' : m.cat ? `<em class="cat-${catKey(m.cat)}">${esc(catText(m))}</em>` : '') : ''}</button>`)
    .join('');
}

function flashPin(id) {
  renderPins(true);
  const p = $(`.pin[data-id="${CSS.escape(id)}"]`);
  if (!p) return;
  p.classList.add('flash');
  setTimeout(() => p.classList.remove('flash'), 1600);
}

function relPos(e) {
  const r = $('#mbox').getBoundingClientRect();
  return {
    x: round2(clamp(((e.clientX - r.left) / r.width) * 100, 0, 100)),
    y: round2(clamp(((e.clientY - r.top) / r.height) * 100, 0, 100)),
  };
}

function bindStage() {
  const hit = $('#hit');
  const pins = $('#pins');
  let start = null;
  hit.addEventListener('pointerdown', (e) => { start = { x: e.clientX, y: e.clientY }; });
  hit.addEventListener('pointercancel', () => { start = null; });
  hit.addEventListener('pointerup', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    const P = ctx.player;
    if (!P.timed && P.count > 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      P.pause();
      P.go(P.frame + (dx < 0 ? 1 : -1));
      return;
    }
    if (Math.hypot(dx, dy) > 12) return;
    onStageTap(e);
  });

  let drag = null;
  pins.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.pin');
    if (!b) return;
    e.stopPropagation();
    drag = { b, id: b.dataset.id, kind: b.dataset.kind, x0: e.clientX, y0: e.clientY, moved: false };
    if (drag.kind === 'own' && ctx.src.editable) {
      try { b.setPointerCapture(e.pointerId); } catch { /* */ }
    }
  });
  pins.addEventListener('pointermove', (e) => {
    if (!drag || drag.kind !== 'own' || !ctx.src.editable) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return;
    drag.moved = true;
    ctx.dragging = true;
    const p = relPos(e);
    drag.nx = p.x;
    drag.ny = p.y;
    drag.b.style.left = `${p.x}%`;
    drag.b.style.top = `${p.y}%`;
  });
  const end = (e, cancelled) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    ctx.dragging = false;
    if (d.moved) {
      const m = ctx.src.list.find((z) => z.id === d.id);
      if (m && d.nx != null) {
        m.x = d.nx;
        m.y = d.ny;
        persist();
        toast('Markierung verschoben.');
      }
      refresh();
      return;
    }
    if (cancelled) return;
    if (d.kind === 'sol') openReadonly(App.tour.solution.find((z) => z.id === d.id), true);
    else if (d.kind === 'own') openMark(d.id);
  };
  pins.addEventListener('pointerup', (e) => end(e, false));
  pins.addEventListener('pointercancel', (e) => end(e, true));
}

function onStageTap(e) {
  const P = ctx.player;
  const { x, y } = relPos(e);
  if (ctx.moveId) { finishMove(x, y); return; }
  if (!P.paused) {
    P.pause();
    toast('Angehalten. Tippen Sie jetzt auf die Stelle, die Ihnen auffällt.');
    return;
  }
  if (!ctx.src.editable) {
    toast(ctx.src.kind === 'none' ? 'Bitte wählen Sie zuerst Ihre Gruppe (oben „Gruppe wählen“).' : 'In dieser Ansicht können keine Markierungen angelegt werden.');
    return;
  }
  const m = { id: uid('m'), room: ctx.room.id, kind: 'pin', x, y, created: Date.now(), note: '', q: false, cat: '', why: '' };
  if (P.timed) m.t = round2(P.t);
  else m.frame = P.frame;
  ctx.draft = m;
  renderPins(true);
  openEditor(m, true);
}

function startMove(m) {
  ctx.moveId = m.id;
  const bar = document.createElement('div');
  bar.id = 'movebar';
  bar.className = 'movebar';
  bar.innerHTML = `<span>Markierung verschieben: ${ctx.player?.timed ? 'Spulen Sie bei Bedarf zur passenden Stelle und tippen' : 'Blättern Sie bei Bedarf und tippen'} Sie im Bild auf die neue Position.</span><button type="button" class="btn" id="moveCancel">Abbrechen</button>`;
  document.body.appendChild(bar);
  $('#moveCancel').onclick = () => { endMove(); renderPins(true); };
  $('#stage')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  renderPins(true);
}
function endMove() {
  if (!ctx) return;
  ctx.moveId = null;
  $('#movebar')?.remove();
}
function finishMove(x, y) {
  const m = ctx.src.list.find((z) => z.id === ctx.moveId);
  endMove();
  if (!m) return;
  ctx.player.pause();
  m.x = x;
  m.y = y;
  if (ctx.player.timed) m.t = round2(ctx.player.t);
  else m.frame = ctx.player.frame;
  persist();
  refresh();
  flashPin(m.id);
  toast('Markierung verschoben.');
}

function bindControls() {
  const P = ctx.player;
  $('#cPlay')?.addEventListener('click', () => (P.paused ? P.play() : P.pause()));
  $('#bigPlay')?.addEventListener('click', () => { ctx.started = true; updateBigPlay(); P.play(); });
  $('#cSound')?.addEventListener('click', () => { P.setMuted(!P.muted); updateSound(); });
  $('#cPrev')?.addEventListener('click', () => { P.pause(); P.go(P.frame - 1); });
  $('#cNext')?.addEventListener('click', () => { P.pause(); P.go(P.frame + 1); });
  $('#dots')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (b) { P.pause(); P.go(+b.dataset.i); }
  });
  const tl = $('#tl');
  if (!tl) return;
  let scrub = false;
  const seekX = (cx) => {
    const r = tl.getBoundingClientRect();
    P.seek(clamp((cx - r.left) / r.width, 0, 1) * (P.duration || 0));
  };
  tl.addEventListener('pointerdown', (e) => {
    const tick = e.target.closest('.tick');
    if (tick) return;
    scrub = true;
    try { tl.setPointerCapture(e.pointerId); } catch { /* */ }
    P.pause();
    seekX(e.clientX);
  });
  tl.addEventListener('pointermove', (e) => { if (scrub) seekX(e.clientX); });
  tl.addEventListener('pointerup', () => { scrub = false; });
  tl.addEventListener('pointercancel', () => { scrub = false; });
  tl.addEventListener('click', (e) => {
    const tick = e.target.closest('.tick');
    if (!tick) return;
    P.pause();
    P.seek(+tick.dataset.t);
    flashPin(tick.dataset.id);
  });
}

// ---------------------------------------------------------------- Texte

function ownTextMarkAt(field, pos) {
  return roomMarks(ctx.src.list, ctx.room.id).find((m) => {
    if (m.kind !== 'text' || m.field !== field) return false;
    const r = resolveText(ctx.room, m);
    return r && pos >= r.start && pos < r.end;
  });
}

function paintTexts() {
  const own = roomMarks(ctx.src.list, ctx.room.id);
  const sol = overlayOn() ? roomMarks(App.tour.solution, ctx.room.id) : [];
  $$('.mtext', ctx.root).forEach((el) => {
    const field = el.dataset.field;
    el.querySelectorAll('.tb').forEach((b) => b.remove());
    const spans = [...el.querySelectorAll('.w,.sp')];
    spans.forEach((s) => s.classList.remove('hl', 'q', 'hls'));
    const apply = (m, cls, badge) => {
      const r = resolveText(ctx.room, m);
      if (!r) return;
      let last = null;
      for (const s of spans) {
        const a = +s.dataset.s;
        const b = +s.dataset.e;
        if (a < r.end && b > r.start) { s.classList.add(...cls); last = s; }
      }
      if (last) last.insertAdjacentHTML('afterend', badge);
    };
    own.forEach((m, i) => {
      if (m.kind === 'text' && m.field === field) {
        apply(m, m.q ? ['hl', 'q'] : ['hl'], `<button type="button" class="tb${m.q ? ' q' : ''}" data-open="${m.id}" aria-label="Markierung ${i + 1} öffnen">${i + 1}${m.q ? '?' : ''}</button>`);
      }
    });
    sol.forEach((m) => {
      if (m.kind === 'text' && m.field === field) apply(m, [isOk(m) ? 'hlok' : 'hls'], `<button type="button" class="tb sol${isOk(m) ? ' okpin' : ''}" data-sol="${m.id}">${esc(m.label || 'M')}</button>`);
    });
  });
  paintSel();
}

function paintSel() {
  $$('.mtext', ctx.root).forEach((el) => {
    const on = ctx.sel && ctx.sel.field === el.dataset.field;
    el.querySelectorAll('.w,.sp').forEach((s) => {
      s.classList.toggle('sel', !!on && +s.dataset.s < ctx.sel.end && +s.dataset.e > ctx.sel.start);
    });
  });
}

function offsetOf(node, off) {
  if (!node) return null;
  if (node.nodeType === 3) {
    const span = node.parentElement?.closest('[data-s]');
    return span ? +span.dataset.s + off : null;
  }
  const child = node.childNodes[off];
  if (child?.dataset?.s != null) return +child.dataset.s;
  const prev = node.childNodes[off - 1];
  if (prev?.dataset?.e != null) return +prev.dataset.e;
  return null;
}

function bindTexts() {
  ctx.root.addEventListener('click', (e) => {
    if (!ctx) return;
    const tb = e.target.closest('.tb');
    if (tb) {
      if (tb.dataset.open) openMark(tb.dataset.open);
      else openReadonly(App.tour.solution.find((m) => m.id === tb.dataset.sol), true);
      return;
    }
    const w = e.target.closest('.mtext .w');
    if (!w) return;
    const sel = getSelection();
    if (sel && !sel.isCollapsed) return; // native Auswahl hat Vorrang
    const field = w.closest('.mtext').dataset.field;
    const s = +w.dataset.s;
    const en = +w.dataset.e;
    if (ctx.sel && ctx.sel.field === field) {
      if (ctx.sel.start === s && ctx.sel.end === en) ctx.sel = null;
      else ctx.sel = { field, start: Math.min(ctx.sel.start, s), end: Math.max(ctx.sel.end, en) };
    } else {
      const hit = !ctx.sel && ownTextMarkAt(field, s);
      if (hit) { openMark(hit.id); return; }
      ctx.sel = { field, start: s, end: en };
    }
    paintSel();
    showSelBar();
  });

  ctx.onSel = () => {
    if (!ctx) return;
    const s = getSelection();
    if (!s || s.isCollapsed || !s.rangeCount) return;
    const r = s.getRangeAt(0);
    const el = (n) => (n?.nodeType === 3 ? n.parentElement : n);
    const m1 = el(r.startContainer)?.closest?.('.mtext');
    const m2 = el(r.endContainer)?.closest?.('.mtext');
    if (!m1 || m1 !== m2 || !ctx.root.contains(m1)) return;
    let a = offsetOf(r.startContainer, r.startOffset);
    let b = offsetOf(r.endContainer, r.endOffset);
    if (a == null || b == null) return;
    const txt = fieldText(ctx.room, m1.dataset.field);
    while (a < b && /\s/.test(txt[a])) a++;
    while (b > a && /\s/.test(txt[b - 1])) b--;
    if (b <= a) return;
    ctx.sel = { field: m1.dataset.field, start: a, end: b };
    paintSel();
    showSelBar();
  };
  document.addEventListener('selectionchange', ctx.onSel);
}

function showSelBar() {
  let bar = $('#selbar');
  if (!ctx.sel) { bar?.remove(); return; }
  const txt = fieldText(ctx.room, ctx.sel.field).slice(ctx.sel.start, ctx.sel.end);
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'selbar';
    bar.className = 'selbar';
    document.body.appendChild(bar);
    bar.addEventListener('click', (e) => {
      if (e.target.closest('#selCancel')) clearSel();
      else if (e.target.closest('#selMark')) markSel();
    });
  }
  bar.innerHTML = `<div class="selq"><b>Ausgewählt:</b> „${esc(txt)}“<small>Tippen Sie ein weiteres Wort an, um die Auswahl bis dorthin zu erweitern.</small></div>
    <div class="selact"><button type="button" class="btn" id="selCancel">Auswahl aufheben</button><button type="button" class="btn primary" id="selMark">Markierung anlegen</button></div>`;
}

function clearSel() {
  ctx.sel = null;
  try { getSelection().removeAllRanges(); } catch { /* */ }
  paintSel();
  showSelBar();
}

function markSel() {
  const s = ctx.sel;
  if (!s) return;
  if (!ctx.src.editable) {
    toast(ctx.src.kind === 'none' ? 'Bitte wählen Sie zuerst Ihre Gruppe.' : 'In dieser Ansicht können keine Markierungen angelegt werden.');
    return;
  }
  const txt = fieldText(ctx.room, s.field);
  const m = { id: uid('m'), room: ctx.room.id, kind: 'text', field: s.field, start: s.start, end: s.end, quote: txt.slice(s.start, s.end), created: Date.now(), note: '', q: false, cat: '', why: '' };
  clearSel();
  openEditor(m, true);
}

// ---------------------------------------------------------------- Panel und Liste

function persist() {
  Promise.resolve(ctx?.src.save()).catch((e) => console.error(e));
}

function refresh() {
  if (!ctx) return;
  if (ctx.player) {
    renderPins(true);
    renderTicks();
    updateDots();
    updateTimeline();
    updatePlayBtn();
    updateSound();
    updateBigPlay();
  }
  paintTexts();
  renderSide();
}

function openMark(id) {
  const m = ctx.src.list.find((x) => x.id === id);
  if (!m) return;
  ctx.player?.pause?.();
  if (!ctx.src.editable) { openReadonly(m, false); return; }
  openEditor(m, false);
}

function openEditor(m, isNew) {
  ctx.player?.pause?.();
  const sol = ctx.src.kind === 'solution';
  const n = roomMarks(ctx.src.list, ctx.room.id).indexOf(m) + 1;
  openSheet({
    title: isNew ? 'Neue Markierung' : sol && m.label ? `Musterlösung ${m.label}` : `Markierung ${n}`,
    where: whereLabel(ctx.room, m),
    quote: m.kind === 'text' ? m.quote : '',
    mark: m,
    cats: showCats(),
    solution: sol,
    canMove: !isNew && m.kind === 'pin',
    canDelete: !isNew && !(ctx.src.kind === 'group' && App.settings.phase === 2),
    canWithdraw: !isNew && ctx.src.kind === 'group' && App.settings.phase === 2,
    onWithdraw() {
      if (!ctx) return;
      const i = ctx.src.list.indexOf(m);
      if (i >= 0) ctx.src.list.splice(i, 1);
      persist();
      refresh();
      toast('Markierung zurückgenommen – die Stelle ist unproblematisch.');
    },
    onSave(v) {
      if (!ctx) return;
      Object.assign(m, v);
      if (isNew) {
        if (sol && !m.label) m.label = `M${App.tour.solution.length + 1}`;
        ctx.src.list.push(m);
      }
      ctx.draft = null;
      persist();
      refresh();
    },
    onDelete() {
      if (!ctx) return;
      const i = ctx.src.list.indexOf(m);
      if (i >= 0) ctx.src.list.splice(i, 1);
      persist();
      refresh();
      toast('Markierung gelöscht.');
    },
    onMove() { if (ctx) startMove(m); },
    onClose() { if (ctx && ctx.draft) { ctx.draft = null; renderPins(true); } },
  });
}

function openReadonly(m, isSol) {
  if (!m) return;
  ctx.player?.pause?.();
  const n = roomMarks(ctx.src.list, ctx.room.id).indexOf(m) + 1;
  openSheet({
    title: isSol ? `Musterlösung ${m.label || ''}` : `Markierung ${n} · ${ctx.src.name}`,
    where: whereLabel(ctx.room, m),
    quote: m.kind === 'text' ? m.quote : '',
    mark: m,
    readonly: true,
    solution: isSol,
  });
}

function jump(m) {
  if (m.kind === 'pin' && ctx.player) {
    const P = ctx.player;
    P.pause();
    if (P.timed) P.seek(m.t || 0);
    else P.go(m.frame || 0);
    $('#stage')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    flashPin(m.id);
  } else if (m.kind === 'text') {
    const el = $(`.mtext[data-field="${CSS.escape(m.field)}"]`, ctx.root);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el?.classList.add('flash');
    setTimeout(() => el?.classList.remove('flash'), 1600);
  }
}

function onSideClick(e) {
  const b = e.target.closest('[data-jump],[data-sol]');
  if (!b) return;
  if (b.dataset.jump) {
    const m = ctx.src.list.find((x) => x.id === b.dataset.jump);
    if (!m) return;
    jump(m);
    if (ctx.src.editable) openEditor(m, false);
    else openReadonly(m, false);
  } else {
    const m = App.tour.solution.find((x) => x.id === b.dataset.sol);
    if (!m) return;
    jump(m);
    openReadonly(m, true);
  }
}

function itemHtml(m, n, { cats, sol, overlay }) {
  const where = whereLabel(ctx.room, m);
  return `<li><button type="button" class="mitem${m.q ? ' q' : ''}${overlay ? ' sol' : ''}${sol && isOk(m) ? ' okitem' : ''}" data-${overlay ? 'sol' : 'jump'}="${m.id}">
    <span class="mnum">${esc(n)}${m.q ? '?' : ''}</span>
    <span class="mbody"><b>${esc(where)}</b>
      ${m.kind === 'text' ? `<i>„${esc(m.quote)}“</i>` : ''}
      ${sol && m.desc && m.kind !== 'text' ? `<span>${esc(m.desc)}</span>` : ''}
      ${m.note ? `<span>${sol ? 'Erwartete Notiz: ' : ''}${esc(m.note)}</span>` : sol ? '' : '<span class="empty">noch keine Notiz</span>'}
      ${cats ? `<small>${sol && isOk(m) ? '<span class="cat okcat">unproblematisch</span>' : m.cat ? `<span class="cat cat-${catKey(m.cat)}">${esc(catText(m))}</span>` : 'noch nicht eingeordnet'}${m.why ? ` – ${esc(m.why)}` : ''}</small>` : ''}
      ${sol && m.decision ? `<small>Entscheidung: ${esc(m.decision)}${m.decisionNote ? ` (${esc(m.decisionNote)})` : ''}</small>` : ''}
    </span></button></li>`;
}

function renderSide() {
  const side = $('#side');
  if (!side) return;
  const src = ctx.src;
  const own = roomMarks(src.list, ctx.room.id);
  const isSol = src.kind === 'solution';
  const title = isSol ? 'Musterlösung bearbeiten' : src.kind === 'view' ? `Markierungen: ${src.name}` : 'Unsere Markierungen';
  const hint = isSol ? HINT_SOL
    : src.kind === 'view' ? 'Nur Ansicht. Die Markierungen dieser Gruppe können hier nicht verändert werden.'
    : src.kind === 'none' ? 'Bitte wählen Sie zuerst Ihre Gruppe (oben „Gruppe wählen“).'
    : App.settings.phase === 2 ? HINT_P2 : HINT_P1;
  let h = `<h2>${esc(title)}</h2>${src.kind === 'group' ? `<p class="grp">${esc(src.name)}</p>` : ''}<p class="hint">${esc(hint)}</p>`;
  h += own.length
    ? `<ol class="mlist">${own.map((m, i) => itemHtml(m, isSol ? m.label || String(i + 1) : String(i + 1), { cats: showCats(), sol: isSol })).join('')}</ol>`
    : '<p class="empty">Noch keine Markierungen.</p>';
  if (overlayOn()) {
    const all = roomMarks(App.tour.solution, ctx.room.id);
    const prob = all.filter((m) => !isOk(m));
    const ok = all.filter(isOk);
    h += `<h2 class="sol-h">Musterlösung · ${prob.length} problematische Stellen</h2>`;
    h += prob.length
      ? `<ol class="mlist">${prob.map((m) => itemHtml(m, m.label || 'M', { cats: true, sol: true, overlay: true })).join('')}</ol>`
      : '<p class="empty">Für diesen Raum ist keine Musterlösung angelegt.</p>';
    if (ok.length) h += `<h3 class="ok-h">Unproblematisch (muss nicht markiert werden)</h3><ol class="mlist">${ok.map((m) => itemHtml(m, m.label || '–', { cats: true, sol: true, overlay: true })).join('')}</ol>`;
  }
  if (src.kind === 'group') {
    h += `<div class="savebox"><p class="saved" id="savedState"></p>
      <button type="button" class="btn" id="backupBtn">Sicherung speichern</button>
      <p class="hint">Speichert automatisch. Die Sicherungsdatei brauchen Sie nur im Notfall (Laden auf der Startseite).</p></div>`;
  }
  side.innerHTML = h;
  $('#backupBtn')?.addEventListener('click', () => saveBackup(src.result, src.group));
  updateSaved();
}

function updateSaved() {
  const el = $('#savedState');
  if (!el || !ctx || ctx.src.kind !== 'group') return;
  const n = roomMarks(ctx.src.list, ctx.room.id).length;
  const t = App.lastSaved || (ctx.src.result.updated ? new Date(ctx.src.result.updated) : null);
  el.innerHTML = t
    ? `<span class="dot-ok"></span>Gespeichert um ${t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr · ${n} Markierung${n === 1 ? '' : 'en'} hier`
    : '<span class="dot-ok"></span>Speichern automatisch aktiv';
}
