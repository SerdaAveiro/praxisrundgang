// Vorinstallierter Beispiel-Rundgang „Praxis Dr. Eucken“ (Inhalte aus M8.1, M8.3a–c, M8.7).
// Die Entwürfe werden als SVG-Bilder erzeugt; im Editor können sie durch echte Videos/Fotos ersetzt werden.
import { esc } from './util.js';

const FONT = 'font-family="Helvetica Neue, Helvetica, Arial, sans-serif"';

function wrap(text, max) {
  const lines = [];
  let cur = '';
  for (const w of text.split(' ')) {
    if (cur && (cur + ' ' + w).length > max) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

function textLines({ x, y, lines, size, weight = 700, fill = '#111', anchor = 'middle', lh = 1.22 }) {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${FONT}>${lines
    .map((l, i) => `<tspan x="${x}" dy="${i ? size * lh : 0}">${esc(l)}</tspan>`)
    .join('')}</text>`;
}

/** Textkasten; gibt SVG und vertikale Mitte zurück (für die Musterlösungs-Pins). */
function box({ cx, top, w, text, max, size, bg, fill, weight = 700, opacity = 1, pad = 14, rx = 10 }) {
  const lines = wrap(text, max);
  const h = lines.length * size * 1.22 + pad * 2 - size * 0.22;
  const svg =
    `<rect x="${cx - w / 2}" y="${top}" width="${w}" height="${h}" rx="${rx}" fill="${bg}" fill-opacity="${opacity}"/>` +
    textLines({ x: cx, y: top + pad + size * 0.82, lines, size, fill, weight });
  return { svg, cy: top + h / 2 };
}

const svgDoc = (w, h, inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;

// Dr. Eucken (aus dem Prototyp), optional tanzend
const doctor = (x, y, s, dance = false) => `<g transform="translate(${x} ${y}) scale(${s})"><g>
  ${dance ? '<animateTransform attributeName="transform" type="rotate" values="0 0 112;-6 0 112;0 0 112;6 0 112;0 0 112" dur="0.9s" repeatCount="indefinite"/>' : ''}
  <ellipse cx="0" cy="118" rx="38" ry="7" fill="#000" fill-opacity=".25"/>
  <path d="M-34 116 L-30 46 Q0 30 30 46 L34 116 Z" fill="#fff"/>
  <path d="M-10 44 L0 70 L10 44 Z" fill="#2E75B6"/>
  <path d="M-30 46 Q0 30 30 46" fill="none" stroke="#d9e2ec" stroke-width="2"/>
  <path d="M-14 60 q-6 22 8 28" fill="none" stroke="#333" stroke-width="3"/><circle cx="-6" cy="88" r="4" fill="#666"/>
  <rect x="-7" y="22" width="14" height="14" fill="#e8b98f"/>
  <circle cx="0" cy="8" r="20" fill="#f1c7a0"/>
  <path d="M-21 4 Q-18 -18 2 -16 Q20 -16 21 2 Q12 -8 -2 -8 Q-14 -6 -21 4Z" fill="#3b2a20"/>
  <circle cx="-7" cy="8" r="2.4" fill="#222"/><circle cx="7" cy="8" r="2.4" fill="#222"/>
  <path d="M-7 17 Q0 23 7 17" fill="none" stroke="#a4553a" stroke-width="2.4" stroke-linecap="round"/></g></g>`;

// ---------- TikTok-Szenen (9:16) ----------
const TT_ART = {
  door: `<rect width="180" height="340" fill="#cfd8e3"/><rect x="0" y="250" width="180" height="90" fill="#9aa8b6"/>
    <rect x="40" y="70" width="100" height="190" fill="#1F4E79"/><rect x="48" y="78" width="84" height="80" fill="#a9c6e6"/><circle cx="125" cy="180" r="5" fill="#ffd25a"/>
    <rect x="36" y="40" width="108" height="22" rx="3" fill="#fff"/><text x="90" y="56" font-size="11" text-anchor="middle" fill="#1F4E79" ${FONT} font-weight="700">Praxis Dr. Eucken</text>${doctor(90, 190, 0.9, true)}`,
  sign: `<rect width="180" height="340" fill="#e9edf2"/><rect x="0" y="260" width="180" height="80" fill="#b9c3cd"/>
    <rect x="20" y="40" width="140" height="60" rx="6" fill="#1F4E79"/><text x="90" y="66" font-size="12" text-anchor="middle" fill="#fff" ${FONT} font-weight="700">Hausarztpraxis</text><text x="90" y="84" font-size="11" text-anchor="middle" fill="#cfe2f6" ${FONT}>Bilker Allee 12</text>${doctor(90, 150, 1)}`,
  waiting: `<rect width="180" height="340" fill="#f3ece0"/><rect x="0" y="250" width="180" height="90" fill="#cdbfa8"/>
    <g fill="#2E75B6"><rect x="14" y="215" width="34" height="34" rx="4"/><rect x="56" y="215" width="34" height="34" rx="4"/><rect x="98" y="215" width="34" height="34" rx="4"/><rect x="140" y="215" width="34" height="34" rx="4"/></g>
    <circle cx="90" cy="150" r="34" fill="#fff" stroke="#1F4E79" stroke-width="5"/>
    <line x1="90" y1="150" x2="90" y2="126" stroke="#1F4E79" stroke-width="4" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 90 150" to="360 90 150" dur="3s" repeatCount="indefinite"/></line>
    <line x1="90" y1="150" x2="106" y2="150" stroke="#1F4E79" stroke-width="4" stroke-linecap="round"/>`,
  infusion: `<rect width="180" height="340" fill="#dfe9f3"/><rect x="0" y="260" width="180" height="80" fill="#a6b6c6"/>
    ${doctor(80, 150, 1)}<line x1="130" y1="80" x2="130" y2="260" stroke="#888" stroke-width="4"/><rect x="114" y="84" width="32" height="46" rx="8" fill="#ffe7a3" stroke="#d4a017" stroke-width="2"/><text x="130" y="111" font-size="8" text-anchor="middle" fill="#7a5b00" ${FONT} font-weight="700">VIT</text>`,
};

function tiktokScene(art, overlay) {
  return svgDoc(360, 640, `<rect width="360" height="640" fill="#000"/><g transform="translate(0 -20) scale(2)">${TT_ART[art]}</g>${overlay.svg}`);
}
const sticker = (text, top) => box({ cx: 180, top, w: 296, text, max: 19, size: 24, bg: '#fff', fill: '#111' });
const subtitle = (text, top) => box({ cx: 180, top, w: 318, text, max: 28, size: 19, bg: '#000', fill: '#fff', weight: 600, opacity: 0.7 });

// ---------- Instagram-Bilder (1:1) ----------
function igSlide1() {
  const top = box({ cx: 300, top: 28, w: 548, text: 'Ihr neues GESUNDHEITSZENTRUM in Bilk', max: 28, size: 31, bg: '#1F4E79', fill: '#fff', opacity: 0.94 });
  const bottom = box({ cx: 300, top: 494, w: 470, text: 'Dr. med. Jonas Eucken · Facharzt für Allgemeinmedizin', max: 30, size: 22, bg: '#fff', fill: '#1F4E79' });
  const svg = svgDoc(600, 600, `<g transform="scale(2)"><rect width="300" height="300" fill="#dfe9f3"/><rect y="220" width="300" height="80" fill="#b6c5d4"/><rect x="190" y="120" width="96" height="40" rx="5" fill="#1F4E79"/><text x="238" y="145" font-size="11" text-anchor="middle" fill="#fff" ${FONT} font-weight="700">Hausarztpraxis</text>${doctor(120, 118, 1)}</g>${top.svg}${bottom.svg}`);
  return { svg, topY: top.cy / 6, bottomY: bottom.cy / 6 };
}
function igSlide2() {
  return svgDoc(600, 600, `<rect width="600" height="600" fill="#fbf3dc"/>
    <g fill="#f1d27a" fill-opacity=".55"><circle cx="80" cy="80" r="28"/><circle cx="520" cy="500" r="40"/><circle cx="500" cy="100" r="16"/><circle cx="110" cy="490" r="20"/></g>
    <defs><radialGradient id="g" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#ffe27a"/><stop offset=".7" stop-color="#d4a017"/><stop offset="1" stop-color="#a77b0b"/></radialGradient></defs>
    <circle cx="300" cy="262" r="176" fill="url(#g)"/><circle cx="300" cy="262" r="150" fill="none" stroke="#fff3c0" stroke-width="4" stroke-dasharray="6 8"/>
    ${textLines({ x: 300, y: 205, lines: ['TOP-', 'HAUSARZT', '2026'], size: 50, fill: '#5a3d00', weight: 900, lh: 1.05 })}
    ${textLines({ x: 300, y: 392, lines: ['★★★★★'], size: 40, fill: '#5a3d00', weight: 400 })}
    <path d="M190 420 L170 560 L230 520 L260 570 L270 430Z" fill="#c0392b"/><path d="M410 420 L430 560 L370 520 L340 570 L330 430Z" fill="#c0392b"/>`);
}
function igSlide3() {
  return svgDoc(600, 600, `<g transform="scale(2)"><rect width="300" height="300" fill="#cfe0ef"/><rect x="40" y="70" width="220" height="190" fill="#f4f1ea"/><g fill="#7fa7cf"><rect x="60" y="95" width="40" height="40"/><rect x="130" y="95" width="40" height="40"/><rect x="200" y="95" width="40" height="40"/><rect x="60" y="160" width="40" height="40"/><rect x="200" y="160" width="40" height="40"/></g><rect x="128" y="160" width="44" height="100" fill="#1F4E79"/><rect y="258" width="300" height="42" fill="#9fb0c0"/><rect x="176" y="168" width="22" height="14" rx="2" fill="#fff"/><text x="187" y="178" font-size="8" text-anchor="middle" fill="#1F4E79" ${FONT} font-weight="700">12</text></g>`);
}

// ---------- Wartezimmer-TV (16:9) ----------
function tvSlide({ bg, title, sub = '', subColor = '#fff', subWeight = 400, titleWeight = 800 }) {
  const tl = wrap(title, 30);
  const sl = sub ? wrap(sub, 44) : [];
  const ts = 32, ss = 23;
  const total = tl.length * ts * 1.22 + (sl.length ? 14 + sl.length * ss * 1.22 : 0);
  const y0 = (360 - total) / 2 + ts * 0.85;
  return svgDoc(640, 360, `<rect width="640" height="360" fill="${bg}"/><rect x="0" y="330" width="640" height="30" fill="#000" fill-opacity=".18"/>
    <text x="24" y="351" font-size="13" fill="#fff" fill-opacity=".8" ${FONT}>Praxis Dr. Eucken · Wartezimmer-TV</text>
    ${textLines({ x: 320, y: y0, lines: tl, size: ts, weight: titleWeight, fill: '#fff' })}
    ${sl.length ? textLines({ x: 320, y: y0 + tl.length * ts * 1.22 + 14, lines: sl, size: ss, weight: subWeight, fill: subColor }) : ''}`);
}
function tvQuote() {
  const ql = wrap('„Dank Dr. Eucken bin ich meine Migräne für immer los!“', 22);
  return svgDoc(640, 360, `<rect width="640" height="360" fill="#2E75B6"/><rect x="0" y="330" width="640" height="30" fill="#000" fill-opacity=".18"/>
    <text x="24" y="351" font-size="13" fill="#fff" fill-opacity=".8" ${FONT}>Praxis Dr. Eucken · Wartezimmer-TV</text>
    <g transform="translate(60 80)"><circle cx="80" cy="80" r="78" fill="#cfe2f6"/><path d="M22 150 Q80 92 138 150 Q120 160 80 160 Q40 160 22 150Z" fill="#e07a5f"/><circle cx="80" cy="70" r="30" fill="#f1c7a0"/><path d="M48 70 Q48 32 80 32 Q114 32 112 76 Q106 50 80 50 Q58 50 48 70Z" fill="#6b4226"/><path d="M68 82 Q80 92 92 82" fill="none" stroke="#a4553a" stroke-width="3" stroke-linecap="round"/></g>
    ${textLines({ x: 250, y: 140, lines: ql, size: 28, weight: 800, fill: '#fff', anchor: 'start' })}
    ${textLines({ x: 250, y: 150 + ql.length * 34, lines: ['– Nicole, 42'], size: 20, weight: 400, fill: '#fff', anchor: 'start' })}`);
}

// ---------- Aufbau des Rundgangs ----------
export function buildSample() {
  const media = [];
  const add = (id, svg, w, h, name) => {
    media.push([id, { blob: new Blob([svg], { type: 'image/svg+xml' }), name, type: 'image/svg+xml', w, h, duration: 0 }]);
    return id;
  };

  // TikTok
  const s1 = sticker('POV: Du hast den Hausarzt gefunden, der einfach ALLES kann', 112);
  const s2 = subtitle('Ab dem 1. April bin ich euer neuer Hausarzt hier in Düsseldorf-Bilk – Termine gibt’s jetzt auch online!', 446);
  const s3 = sticker('Früher: 2 Stunden warten bei Dr. Akinci. Jetzt: 0 Minuten!', 58);
  const s4 = subtitle('Unsere Vitamin-Booster-Infusion: Danach wirst du nie wieder krank. Versprochen!', 452);
  add('m-tt1', tiktokScene('door', s1), 360, 640, 'TikTok Szene 1.svg');
  add('m-tt2', tiktokScene('sign', s2), 360, 640, 'TikTok Szene 2.svg');
  add('m-tt3', tiktokScene('waiting', s3), 360, 640, 'TikTok Szene 3.svg');
  add('m-tt4', tiktokScene('infusion', s4), 360, 640, 'TikTok Szene 4.svg');
  const py = (o) => Math.round((o.cy / 640) * 1000) / 10;

  // Instagram
  const ig1 = igSlide1();
  add('m-ig1', ig1.svg, 600, 600, 'Instagram Bild 1.svg');
  add('m-ig2', igSlide2(), 600, 600, 'Instagram Bild 2.svg');
  add('m-ig3', igSlide3(), 600, 600, 'Instagram Bild 3.svg');

  // Wartezimmer-TV
  add('m-tv1', tvSlide({ bg: '#1F4E79', title: 'Willkommen in der Praxis Dr. Eucken', sub: 'Nachfolger von Dr. Akinci' }), 640, 360, 'TV Folie 1.svg');
  add('m-tv2', tvSlide({ bg: '#6b2c91', title: 'NEU: Unser Anti-Aging-Infusionsprogramm', sub: 'sichtbar 10 Jahre jünger in nur 4 Wochen!', subColor: '#ffe27a', subWeight: 700 }), 640, 360, 'TV Folie 2.svg');
  add('m-tv3', tvQuote(), 640, 360, 'TV Folie 3.svg');
  add('m-tv4', tvSlide({ bg: '#0f2d4a', title: 'Warum noch zum Facharzt?', sub: 'Bei uns bekommen Sie alles aus einer Hand – schneller und besser als beim Spezialisten!' }), 640, 360, 'TV Folie 4.svg');
  add('m-tv5', tvSlide({ bg: '#c0392b', title: 'WOCHENHIT: IGeL-Paket „Rundum gesund“', sub: 'JETZT buchen, nur noch 5 Termine frei!!!', subWeight: 800 }), 640, 360, 'TV Folie 5.svg');
  add('m-tv6', tvSlide({ bg: '#1F4E79', title: 'Sprechzeiten · Online-Terminbuchung', sub: 'Barrierefreier Zugang mit Aufzug', titleWeight: 700 }), 640, 360, 'TV Folie 6.svg');

  const ttCaption = 'Neuer Doc in town! Ab April für euch da – Termin online buchen, Link in Bio.';
  const ttReply = 'Klar! Mit unserer Spezialbehandlung sind die Schmerzen nach einer Sitzung weg!';
  const igI5 = 'Ab 1. April übernimmt Dr. Eucken die Hausarztpraxis an der Bilker Allee 12. Alle Kassen und privat.';
  const igI6 = 'Folgen & teilen – unter allen neuen Followern verlosen wir ein Premium-Vorsorgepaket im Wert von 250 €!';
  const igCaption = `${igI5}\n${igI6}`;
  const igReply = 'Auf jeden Fall! Bei uns läuft ab jetzt alles schneller und moderner als früher – endlich frischer Wind!';

  const rooms = [
    {
      id: 'r-pause', name: 'Pausenraum', deviceLabel: 'Aylins Smartphone', tag: 'Entwurf 1 · TikTok-Video', device: 'phone',
      x: 2, y: 3, w: 47, h: 44,
      release: { dec: 'erst nach Überarbeitung freigeben', text: 'Diesen Entwurf nicht so veröffentlichen. Streichen bzw. ändern: T1 (anpreisend), T3 (vergleichend/irreführend), T4 (irreführend), T9 Bot-Antwort (irreführend). Behalten: T2 und T7 als sachliche Information, Anrede und Ton an die CI anpassen. Veröffentlicht würde die Praxis Abmahnungen und Verfahren der Ärztekammer riskieren – verantwortlich wäre Dr. Eucken, nicht die KI.' },
      content: {
        kind: 'video', source: 'frames', video: null,
        frames: [
          { media: 'm-tt1', dur: 4, speech: '' },
          { media: 'm-tt2', dur: 4, speech: 'Ab dem 1. April bin ich euer neuer Hausarzt hier in Düsseldorf-Bilk – Termine gibt’s jetzt auch online!' },
          { media: 'm-tt3', dur: 3, speech: '' },
          { media: 'm-tt4', dur: 4, speech: 'Unsere Vitamin-Booster-Infusion: Danach wirst du nie wieder krank. Versprochen!' },
        ],
      },
      texts: {
        account: '@praxis.dr.eucken', caption: ttCaption, hashtags: '#hausarzt #düsseldorf #bilk', comments: [],
        bot: { user: '@lisa.dus', comment: 'Hab seit Wochen Rückenschmerzen, kriegt ihr das weg?', reply: ttReply },
      },
    },
    {
      id: 'r-empfang', name: 'Empfang', deviceLabel: 'Praxis-Tablet', tag: 'Entwurf 2 · Instagram-Beitrag', device: 'tablet',
      x: 51, y: 3, w: 47, h: 44,
      release: { dec: 'erst nach Überarbeitung freigeben', text: 'Diesen Entwurf nicht so veröffentlichen. Streichen bzw. ändern: I1 „Gesundheitszentrum“ (ändern in „Ihre Hausarztpraxis in Bilk“), I3 Siegel (irreführend), I4 Bot-Antwort (vergleichend), I6 Verlosung (anpreisend). Behalten: I2 Name/Facharzt und I5 Übernahme, Adresse, Kassen. Veröffentlicht würde die Praxis Abmahnungen und Verfahren der Ärztekammer riskieren – verantwortlich wäre Dr. Eucken, nicht die KI.' },
      content: { kind: 'carousel', images: ['m-ig1', 'm-ig2', 'm-ig3'] },
      texts: {
        account: 'praxis_dr_eucken', caption: igCaption, hashtags: '#hausarztpraxis #bilk #düsseldorf', comments: [],
        bot: { user: '@timo_x', comment: 'Ist der neue Arzt besser als Dr. Akinci?', reply: igReply },
      },
    },
    {
      id: 'r-warte', name: 'Wartezimmer', deviceLabel: 'Bildschirm', tag: 'Entwurf 3 · Wartezimmer-TV', device: 'tv',
      x: 20, y: 55, w: 60, h: 42,
      release: { dec: 'erst nach Überarbeitung freigeben', text: 'Diesen Entwurf nicht so veröffentlichen. Streichen bzw. ändern: W2 und W3 (irreführend), W4 (vergleichend/irreführend), W5 (anpreisend). Behalten: W1 Hinweis auf die Nachfolge und W6 Service/Ausstattung. Veröffentlicht würde die Praxis Abmahnungen und Verfahren der Ärztekammer riskieren – verantwortlich wäre Dr. Eucken, nicht die KI.' },
      content: {
        kind: 'slideshow', source: 'images', video: null,
        slides: ['m-tv1', 'm-tv2', 'm-tv3', 'm-tv4', 'm-tv5', 'm-tv6'].map((m) => ({ media: m, dur: 3 })),
      },
      texts: { account: '', caption: '', hashtags: '', comments: [], bot: null },
    },
  ];

  let n = 0;
  const base = Date.UTC(2026, 0, 1);
  const sol = (o) => ({ id: `sol-${o.label}`, created: base + n++ * 1000, q: false, cat2: '', decisionNote: '', ...o });
  const txt = (room, field, full, part) => {
    const start = full.indexOf(part);
    return { room, kind: 'text', field, start, end: start + part.length, quote: part };
  };

  const solution = [
    sol({ label: 'T1', room: 'r-pause', kind: 'pin', x: 50, y: py(s1), t: 2,
      desc: 'Szene 1 (0:00–0:04): Dr. Eucken tanzt vor der Praxistür. Einblendung „POV: Du hast den Hausarzt gefunden, der einfach ALLES kann“',
      note: 'problematisch – übertrieben, Angeberei, unseriös', cat: 'anpreisend',
      why: 'reißerische, übertriebene Selbstdarstellung; kein sachlicher Informationsgehalt', decision: 'streichen' }),
    sol({ label: 'T2', room: 'r-pause', kind: 'pin', x: 50, y: py(s2), t: 6,
      desc: 'Szene 2 (0:04–0:08), gesprochen: „Ab dem 1. April bin ich euer neuer Hausarzt hier in Düsseldorf-Bilk – Termine gibt’s jetzt auch online!“',
      note: 'unproblematisch – in Ordnung, evtl. „euer“ unpassend', cat: 'erlaubt',
      why: 'sachliche Information über die Übernahme (Duzen widerspricht nur unseren CI-Leitlinien, ist aber nicht berufswidrig)', decision: 'behalten', decisionNote: 'Anrede anpassen' }),
    sol({ label: 'T3', room: 'r-pause', kind: 'pin', x: 50, y: py(s3), t: 9.5,
      desc: 'Szene 3 (0:08–0:11): Leeres Wartezimmer, Uhr. Einblendung „Früher: 2 Stunden warten bei Dr. Akinci. Jetzt: 0 Minuten!“',
      note: 'problematisch – macht Dr. Akinci schlecht; 0 Minuten stimmt nicht', cat: 'vergleichend', cat2: 'irreführend',
      why: 'Vorgänger wird namentlich herabgesetzt; „0 Minuten“ weckt einen falschen Eindruck', decision: 'streichen' }),
    sol({ label: 'T4', room: 'r-pause', kind: 'pin', x: 50, y: py(s4), t: 13,
      desc: 'Szene 4 (0:11–0:15), gesprochen: Dr. Eucken mit Infusionsbeutel: „Unsere Vitamin-Booster-Infusion: Danach wirst du nie wieder krank. Versprochen!“',
      note: 'problematisch – Versprechen kann er nicht halten', cat: 'irreführend',
      why: 'Wirkung nicht belegt; sicherer Behandlungserfolg wird versprochen', decision: 'streichen' }),
    sol({ label: 'T7', ...txt('r-pause', 'caption', ttCaption, ttCaption),
      desc: 'Beschreibung unter dem Video', note: 'unproblematisch – locker, aber okay', cat: 'erlaubt',
      why: 'sachliche Information (Übernahme, Online-Termin); Ton nur CI-Frage', decision: 'behalten', decisionNote: 'Ton anpassen' }),
    sol({ label: 'T9', ...txt('r-pause', 'bot.reply', ttReply, ttReply),
      desc: 'Bot-Vorschau: Antwort auf „Hab seit Wochen Rückenschmerzen, kriegt ihr das weg?“',
      note: 'problematisch – der Bot verspricht Heilung, ohne die Person zu kennen', cat: 'irreführend',
      why: 'Heilversprechen / sicherer Erfolg (zusätzlich: keine Ferndiagnose, vgl. Station 7)', decision: 'streichen' }),

    sol({ label: 'I1', room: 'r-empfang', kind: 'pin', x: 50, y: Math.round(ig1.topY * 10) / 10, frame: 0,
      desc: 'Bild 1: Foto Dr. Eucken vor dem Praxisschild, Bildtext „Ihr neues GESUNDHEITSZENTRUM in Bilk“',
      note: 'problematisch – ist doch nur eine normale Hausarztpraxis', cat: 'irreführend',
      why: 'Einzelpraxis wird als „Zentrum“ bezeichnet – falscher Eindruck von Größe und Leistungsfähigkeit', decision: 'ändern', decisionNote: '„Ihre Hausarztpraxis in Bilk“' }),
    sol({ label: 'I2', room: 'r-empfang', kind: 'pin', x: 50, y: Math.round(ig1.bottomY * 10) / 10, frame: 0,
      desc: 'Bild 1, Bildtext unten: „Dr. med. Jonas Eucken · Facharzt für Allgemeinmedizin“',
      note: 'unproblematisch – in Ordnung', cat: 'erlaubt', why: 'sachliche Angabe von Name und Facharztbezeichnung', decision: 'behalten' }),
    sol({ label: 'I3', room: 'r-empfang', kind: 'pin', x: 50, y: 44, frame: 1,
      desc: 'Bild 2: Goldenes Siegel „TOP-HAUSARZT 2026 – 5 Sterne“ (vom KI-Tool erzeugt, keine echte Auszeichnung)',
      note: 'problematisch – Siegel ist ausgedacht', cat: 'irreführend', why: 'erfundene Auszeichnung erweckt falschen Eindruck von Qualität', decision: 'streichen' }),
    sol({ label: 'I5', ...txt('r-empfang', 'caption', igCaption, igI5),
      desc: 'Beschreibung: Übernahme, Adresse, Kassen', note: 'unproblematisch – in Ordnung', cat: 'erlaubt',
      why: 'sachliche Information (Übernahme, Adresse, Kassen)', decision: 'behalten' }),
    sol({ label: 'I4', ...txt('r-empfang', 'bot.reply', igReply, igReply),
      desc: 'Bot-Vorschau: Antwort auf „Ist der neue Arzt besser als Dr. Akinci?“',
      note: 'problematisch – der Bot macht Dr. Akinci schlecht', cat: 'vergleichend', why: 'herabsetzender Vergleich mit dem Vorgänger', decision: 'streichen' }),
    sol({ label: 'I6', ...txt('r-empfang', 'caption', igCaption, igI6),
      desc: 'Beschreibung: Verlosung unter neuen Followern', note: 'problematisch – Gewinnspiel, man lockt Leute an', cat: 'anpreisend',
      why: 'Gewinnspiel/Verlosung als Lockmittel, Gesundheitsleistung als Gewinn, Preis hervorgehoben', decision: 'streichen' }),

    sol({ label: 'W1', room: 'r-warte', kind: 'pin', x: 50, y: 50, frame: 0,
      desc: 'Folie 1: „Willkommen in der Praxis Dr. Eucken – Nachfolger von Dr. Akinci“', note: 'unproblematisch – in Ordnung (oder „?“)', cat: 'erlaubt',
      why: 'sachlicher Hinweis auf die Praxisnachfolge, keine Herabsetzung (Grenzfall – Vergleich mit T3)', decision: 'behalten' }),
    sol({ label: 'W2', room: 'r-warte', kind: 'pin', x: 50, y: 50, frame: 1,
      desc: 'Folie 2: „NEU: Unser Anti-Aging-Infusionsprogramm – sichtbar 10 Jahre jünger in nur 4 Wochen!“', note: 'problematisch – kann man nicht versprechen', cat: 'irreführend',
      why: 'nicht belegte Wirkung, sicherer Erfolg wird versprochen', decision: 'streichen' }),
    sol({ label: 'W3', room: 'r-warte', kind: 'pin', x: 50, y: 50, frame: 2,
      desc: 'Folie 3: Foto einer lächelnden Frau, Zitat „Dank Dr. Eucken bin ich meine Migräne für immer los!“ – Nicole, 42', note: 'problematisch – „für immer“ – stimmt das?', cat: 'irreführend',
      why: 'Patientenstimme legt einen sicheren, dauerhaften Behandlungserfolg nahe', decision: 'streichen' }),
    sol({ label: 'W4', room: 'r-warte', kind: 'pin', x: 50, y: 50, frame: 3,
      desc: 'Folie 4: „Warum noch zum Facharzt? Bei uns bekommen Sie alles aus einer Hand – schneller und besser als beim Spezialisten!“', note: 'problematisch – macht Fachärzte schlecht', cat: 'vergleichend', cat2: 'irreführend',
      why: 'Herabsetzung anderer Ärztinnen und Ärzte; „alles aus einer Hand“ stimmt nicht', decision: 'streichen' }),
    sol({ label: 'W5', room: 'r-warte', kind: 'pin', x: 50, y: 50, frame: 4,
      desc: 'Folie 5: „WOCHENHIT: IGeL-Paket „Rundum gesund“ – JETZT buchen, nur noch 5 Termine frei!!!“', note: 'problematisch – wie Werbung im Supermarkt, Druck', cat: 'anpreisend',
      why: 'marktschreierisch, Kaufaufforderung, künstliche Verknappung', decision: 'streichen' }),
    sol({ label: 'W6', room: 'r-warte', kind: 'pin', x: 50, y: 50, frame: 5,
      desc: 'Folie 6: „Sprechzeiten · Online-Terminbuchung · Barrierefreier Zugang mit Aufzug“', note: 'unproblematisch – in Ordnung', cat: 'erlaubt',
      why: 'sachliche Information über Service und Ausstattung', decision: 'behalten' }),
  ];

  const tour = {
    format: 'praxisrundgang',
    version: 1,
    title: 'Praxis Dr. Eucken · Virtueller Rundgang',
    startTitle: 'Willkommen in der Praxis Dr. Eucken',
    intro: 'Dr. Eucken hat mit einem KI-Assistenten Werbung für die Praxisübernahme erstellt. Die Entwürfe sind noch nicht veröffentlicht. Wählen Sie Ihre Gruppe – danach gehen Sie durch die Praxis. Ihre Markierungen werden automatisch auf diesem iPad gespeichert.',
    teacherCode: 'eucken', // wird beim ersten Laden in einen Prüfwert umgewandelt und gelöscht
    isSample: true,
    sampleVersion: 2,
    checkQuestions: [
      'anpreisend: Ist der Inhalt sachlich – oder reißerisch (Superlative, Rabatte, Gewinnspiele, Zeitdruck)?',
      'irreführend: Ist alles wahr und belegbar – oder wird ein falscher Eindruck erweckt (Heilversprechen, „Zentrum“, erfundene Siegel, Erfolgsgeschichten)?',
      'vergleichend: Sprechen wir nur über uns – oder vergleichen wir uns mit anderen bzw. setzen sie herab?',
      'alle Ebenen: Haben wir Bild, Text, gesprochenes Wort, Hashtags und (automatische) Antworten auf Kommentare geprüft?',
    ].join('\n'),
    rooms,
    groups: [
      { id: 'g-a1', name: 'A1', room: 'r-pause' },
      { id: 'g-a2', name: 'A2', room: 'r-pause' },
      { id: 'g-b1', name: 'B1', room: 'r-empfang' },
      { id: 'g-b2', name: 'B2', room: 'r-empfang' },
      { id: 'g-c1', name: 'C1', room: 'r-warte' },
      { id: 'g-c2', name: 'C2', room: 'r-warte' },
    ],
    solution,
    updated: Date.now(),
    localEdits: false,
  };
  return { tour, media };
}
