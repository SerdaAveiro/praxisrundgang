// Eingabe-Panel von unten für Markierungen (ersetzt alert/prompt/confirm).
import { esc, icon, armConfirm } from './util.js';
import { CATS, SOL_DECISIONS, catText, isOk } from './store.js';

let el = null;
let cfg = null;

function ensure() {
  if (el) return;
  el = document.createElement('div');
  el.className = 'sheet';
  el.id = 'sheet';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'false');
  el.setAttribute('aria-labelledby', 'shT');
  document.body.appendChild(el);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && el.classList.contains('on')) closeSheet();
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.chip[data-g]');
    if (!b) return;
    const g = b.dataset.g;
    const on = b.getAttribute('aria-pressed') === 'true';
    if (g !== 'q' && g !== 'ok') el.querySelectorAll(`.chip[data-g="${g}"]`).forEach((x) => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', String(!on));
  });
}

const chip = (g, v, on, cls = '') =>
  `<button type="button" class="chip ${cls}" data-g="${g}" data-v="${esc(v)}" aria-pressed="${!!on}">${esc(v)}</button>`;
const ro = (k, v) => (v ? `<div class="ro"><span>${esc(k)}</span><p>${esc(v)}</p></div>` : '');

/**
 * c: { title, where, quote, mark, readonly, cats, solution, canMove, canDelete, onSave, onDelete, onMove, onClose }
 */
export function openSheet(c) {
  ensure();
  if (cfg) hide();
  cfg = c;
  const m = c.mark || {};
  let body;
  if (c.readonly) {
    body =
      ro('Inhalt der Stelle', m.desc) +
      ro(c.solution ? 'Erwartete Notiz (Erarbeitung 1)' : 'Notiz', m.note) +
      (m.q ? ro('Hinweis', 'als unsicher markiert („?“)') : '') +
      ro('Kategorie', isOk(m) ? 'unproblematisch – muss nicht markiert werden' : catText(m)) +
      ro('Begründung', m.why) +
      ro('Entscheidung', m.decision ? m.decision + (m.decisionNote ? ` – ${m.decisionNote}` : '') : '') +
      `<div class="sh-act"><span class="grow"></span><button type="button" class="btn primary" id="shCancel">Schließen</button></div>`;
  } else {
    const cats = c.cats
      ? `<div class="sh-sec"><strong class="lbl">Kategorie</strong><div class="chips">${CATS.map((k) => chip('cat', k, m.cat === k, `ck-${k.slice(0, 1)}`)).join('')}</div>
        ${c.solution ? `<strong class="lbl">Zusätzliche Kategorie (optional)</strong><div class="chips">${CATS.map((k) => chip('cat2', k, m.cat2 === k)).join('')}</div>
          <div class="chips"><button type="button" class="chip okchip" data-g="ok" aria-pressed="${!!m.ok}">unproblematisch (muss nicht markiert werden)</button></div>` : ''}
        <label class="lbl" for="shWhy">Begründung${c.solution ? '' : ' (Prüffrage oder Merkmal aus dem Infoblatt M8.5)'}</label>
        <textarea id="shWhy" rows="2" placeholder="Die Stelle ist …, weil …">${esc(m.why)}</textarea></div>`
      : '';
    const sol = c.solution
      ? `<div class="sh-sec"><strong class="lbl">Entscheidung</strong><div class="chips">${SOL_DECISIONS.map((k) => chip('decision', k, m.decision === k)).join('')}</div>
        <div class="sh-two"><label class="f"><span>Ergänzung zur Entscheidung</span><input id="shDecNote" value="${esc(m.decisionNote)}" placeholder="z. B. Anrede anpassen"></label>
        <label class="f short"><span>Kürzel</span><input id="shLabel" value="${esc(m.label)}" placeholder="z. B. T1"></label></div>
        <label class="lbl" for="shDesc">Inhalt der Stelle (für die Auswertung)</label><textarea id="shDesc" rows="2">${esc(m.desc)}</textarea></div>`
      : '';
    body = `<label class="lbl" for="shNote">${c.solution ? 'Erwartete Notiz der Schülerinnen (Erarbeitung 1)' : 'Was fällt Ihnen an dieser Stelle auf? Notieren Sie stichwortartig, warum.'}</label>
      <textarea id="shNote" rows="2" placeholder="Stichworte …">${esc(m.note)}</textarea>
      ${c.solution ? '' : `<div class="chips">${`<button type="button" class="chip q" data-g="q" id="shQ" aria-pressed="${!!m.q}">? Wir sind unsicher</button>`}</div>`}
      ${cats}${sol}
      <div class="sh-act">
        ${c.canDelete ? '<button type="button" class="btn danger" id="shDel">Löschen</button>' : ''}
        ${c.canWithdraw ? '<button type="button" class="btn ok" id="shWithdraw">Doch unproblematisch – Markierung zurücknehmen</button>' : ''}
        ${c.canMove ? '<button type="button" class="btn" id="shMove">Verschieben</button>' : ''}
        <span class="grow"></span>
        <button type="button" class="btn" id="shCancel">Abbrechen</button>
        <button type="button" class="btn primary" id="shSave">Speichern</button>
      </div>`;
  }
  el.className = `sheet on${c.solution ? ' sol' : ''}${m.q ? ' q' : ''}`;
  el.innerHTML = `<div class="sh-in">
    <div class="sh-head"><h2 id="shT">${esc(c.title)}</h2><button type="button" class="sh-x" id="shX" aria-label="Schließen">${icon('close')}</button></div>
    <p class="sh-where"><b>${esc(c.where)}</b>${c.quote ? ` · „${esc(c.quote)}“` : ''}</p>
    ${body}</div>`;
  document.body.classList.add('sheet-open');

  el.querySelector('#shX').onclick = closeSheet;
  el.querySelector('#shCancel').onclick = closeSheet;
  const save = el.querySelector('#shSave');
  if (save) {
    save.onclick = () => {
      const f = cfg;
      const v = collect(f);
      hide();
      f.onSave?.(v);
      f.onClose?.();
    };
  }
  const del = el.querySelector('#shDel');
  if (del) {
    armConfirm(del, 'Wirklich löschen? Noch einmal tippen', () => {
      const f = cfg;
      hide();
      f.onDelete?.();
      f.onClose?.();
    });
  }
  const wd = el.querySelector('#shWithdraw');
  if (wd) {
    armConfirm(wd, 'Wirklich zurücknehmen? Noch einmal tippen', () => {
      const f = cfg;
      hide();
      (f.onWithdraw || f.onDelete)?.();
      f.onClose?.();
    });
  }
  const mv = el.querySelector('#shMove');
  if (mv) {
    mv.onclick = () => {
      const f = cfg;
      const v = collect(f);
      hide();
      f.onSave?.(v);
      f.onClose?.();
      f.onMove?.();
    };
  }
}

function collect(c) {
  const v = { note: el.querySelector('#shNote')?.value.trim() || '' };
  const q = el.querySelector('#shQ');
  if (q) v.q = q.getAttribute('aria-pressed') === 'true';
  const pick = (g) => el.querySelector(`.chip[data-g="${g}"][aria-pressed="true"]`)?.dataset.v || '';
  if (c.cats) {
    v.cat = pick('cat');
    v.why = el.querySelector('#shWhy').value.trim();
    if (c.solution) {
      v.cat2 = pick('cat2');
      v.ok = el.querySelector('.chip[data-g="ok"]')?.getAttribute('aria-pressed') === 'true';
    }
  }
  if (c.solution) {
    v.decision = pick('decision');
    v.decisionNote = el.querySelector('#shDecNote').value.trim();
    v.label = el.querySelector('#shLabel').value.trim();
    v.desc = el.querySelector('#shDesc').value.trim();
  }
  return v;
}

function hide() {
  if (!el) return;
  el.classList.remove('on');
  document.body.classList.remove('sheet-open');
  cfg = null;
  const old = el;
  setTimeout(() => { if (!cfg && old === el) el.innerHTML = ''; }, 250); // nach der Animation leeren
}

export function closeSheet() {
  if (!el || !cfg) return;
  const f = cfg;
  hide();
  f.onClose?.();
}

export const sheetOpen = () => !!cfg;
