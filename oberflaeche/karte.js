// Karte und Handelsfahrten. Rechnet und zeigt nur, setzt keine Route im Spiel und löst nichts aus.
'use strict';
const luft = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
// Kürzester Weg zwischen zwei Orten in Mm, über Tore zwischen den Systemen. Hindernisse sind nicht berücksichtigt.
function weg(k, von, nach, besucht = []) {
  const a = k.orte[von], b = k.orte[nach]; if (!a || !b) return null; if (a.sys === b.sys) return { weit: luft(a, b), tore: [] };
  let best = null;
  for (const [i, j] of k.tore) for (const [hin, raus] of [[i, j], [j, i]]) if (k.orte[hin].sys === a.sys && !besucht.includes(k.orte[raus].sys)) {
    const r = weg(k, raus, nach, [...besucht, a.sys]); if (r) { const weit = luft(a, k.orte[hin]) + r.weit; if (!best || weit < best.weit) best = { weit, tore: [hin, ...r.tore] }; }
  }
  return best;
}
// Lohnende Fahrten. o: { fracht, geld, start, sys, heikel, sort, tage }
function fahrten(k, h, o, jetzt = Date.now()) {
  const merk = new Map(), w = (a, b) => { const s = a + '>' + b; if (!merk.has(s)) merk.set(s, weg(k, a, b)); return merk.get(s); }, je = new Map(), liste = [];
  const frisch = p => !o.tage || jetzt / 1000 - p[6] < o.tage * 86400, passt = p => !o.sys || h.plaetze[p[1]].sys === o.sys;
  for (const p of h.preise) if (frisch(p) && passt(p) && (o.heikel || !h.waren[p[0]].heikel)) { if (!je.has(p[0])) je.set(p[0], [[], []]); if (p[2] > 0 && p[4] > 0) je.get(p[0])[0].push(p); if (p[3] > 0 && p[5] > 0) je.get(p[0])[1].push(p); }
  for (const [ware, [kauf, verkauf]] of je) for (const a of kauf) for (const b of verkauf) {
    if (b[3] <= a[2] || a[1] === b[1]) continue;
    const menge = Math.floor(Math.min(o.fracht, a[4], b[5], o.geld >= 0 ? o.geld / a[2] : Infinity)); if (menge < 1) continue;
    const fa = h.plaetze[a[1]], fb = h.plaetze[b[1]], strecke = w(fa.ort, fb.ort), anfahrt = o.start >= 0 ? w(o.start, fa.ort) : null; if (!strecke) continue;
    const gewinn = menge * (b[3] - a[2]), weit = strecke.weit + (anfahrt?.weit || 0);
    liste.push({ ware, von: a[1], nach: b[1], menge, einsatz: menge * a[2], gewinn, weit, anfahrt: anfahrt?.weit ?? null, strecke: strecke.weit, tore: [...(anfahrt?.tore || []), ...strecke.tore], zeit: Math.min(a[6], b[6]), kauf: a, verkauf: b, grenze: menge === Math.floor(o.fracht) ? '' : menge === Math.floor(b[5]) ? 'mehr nimmt der Käufer nicht' : menge === Math.floor(a[4]) ? 'mehr ist nicht auf Lager' : 'mehr geht mit deinem Geld nicht' });
  }
  const wert = o.sort === 'weg' ? f => f.gewinn / (f.weit + 5000 + 15000 * f.tore.length) : f => f.gewinn; liste.sort((x, y) => wert(y) - wert(x) || x.weit - y.weit);
  // Höchstens drei Fahrten je Ware, sonst steht überall dasselbe
  const zahl = new Map(); return liste.filter(f => { const n = zahl.get(f.ware) || 0; zahl.set(f.ware, n + 1); return n < 3; });
}
// Wer kauft eine Ware? Beste Erlöse zuerst, begrenzt durch den gemeldeten Bedarf
function kaeufer(k, h, name, menge, start) {
  const w = h.waren.findIndex(x => x.name === name);
  return h.preise.filter(p => p[0] === w && p[3] > 0).map(p => ({ zeile: p, platz: p[1], preis: p[3], bedarf: p[5], nimmt: Math.min(menge, p[5] || 0), erloes: Math.min(menge, p[5] || 0) * p[3], zeit: p[6], weit: start >= 0 ? weg(k, start, h.plaetze[p[1]].ort)?.weit ?? null : null })).sort((a, b) => b.erloes - a.erloes || b.preis - a.preis);
}
// Kisten, die beide Seiten annehmen. Ohne Angabe auf einer Seite: null
const kistenGroessen = (a, b) => { const z = t => String(t || '').split(',').map(Number).filter(n => n > 0), x = z(a), y = z(b); return x.length && y.length ? x.filter(n => y.includes(n)) : null; };
if (typeof module !== 'undefined') module.exports = { weg, fahrten, kaeufer, kistenGroessen };

let sternkarte = null, markt = null, karteLaeuft = false, karteSys = '', karteWahl = -1, karteGruppe = -1;
async function ladeKarte() { if (sternkarte || karteLaeuft) return; karteLaeuft = true; const [k, h] = await Promise.all([Quelle.karte(), Quelle.handel()]); sternkarte = k; markt = h; karteLaeuft = false; zeichneWerkzeug(); }
const ortNorm = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '');
const ortVon = s => sternkarte.orte.findIndex(o => o.sys + '|' + o.name === s);
// Dein Ort, wie ihn das Spiel meldet, von genau nach grob
function hier() {
  const e = (m?.figur?.zustand?.ort?.ebenen || []).map(x => ortNorm(x.text || '')).filter(Boolean).reverse(); if (!e.length || !sternkarte) return -1;
  const im = o => { const s = ortNorm(o.sys); return e.some(x => x === s || x === s + 'system') || !e.some(x => /^(stanton|pyro|nyx)(system)?$/.test(x)); };
  for (const x of e) { const i = sternkarte.orte.findIndex(o => o.art !== 'stern' && ortNorm(o.name) === x && im(o)); if (i >= 0) return i; }
  return -1;
}
const startOrt = () => { const h = eigenes.handel?.start ? ortVon(eigenes.handel.start) : -1; return h >= 0 ? h : hier(); };
const weitText = w => w < 1 ? 'gleich nebenan' : w < 1000 ? bz(w) + ' Mm' : (w / 1000).toLocaleString('de-DE', { useGrouping: false, maximumFractionDigits: 1 }) + ' Gm';
const ortText = i => { const o = sternkarte.orte[i]; if (!o) return 'unbekannt'; const p = [o.mond, o.planet].map(x => sternkarte.orte[x]?.name).filter(Boolean); return [...new Set([...p, o.sys])].join(', '); };
const altText = s => { const t = (Date.now() / 1000 - s) / 86400; return t < 1 ? 'heute gemeldet' : t < 2 ? 'gestern gemeldet' : `vor ${Math.floor(t)} Tagen gemeldet`; };
const ORTSART = { stern: 'Stern', planet: 'Planet', mond: 'Mond', stadt: 'Landezone', station: 'Station', posten: 'Ort', asteroid: 'Asteroid', punkt: 'Lagrangepunkt' };
function zeigeOrt(i) { if (i < 0) return; karteWahl = i; karteSys = sternkarte.orte[i].sys; const o = sternkarte.orte[i]; karteGruppe = o.art === 'planet' ? i : o.planet; if (tab !== 'karte') waehle('karte'); else zeichneWerkzeug(); }
const setzeStart = s => sichere('handel', { ...eigenes.handel, start: s });
function startZeile() {
  const s = startOrt(), fest = !!eigenes.handel?.start && ortVon(eigenes.handel.start) >= 0;
  return [el('p', s < 0 ? 'Start: unbekannt. Wähle auf der Karte einen Ort und tippe auf „Als Start“.' : `Start: ${sternkarte.orte[s].name} (${fest ? 'von dir gewählt' : 'dein Ort im Spiel'})`), fest && knopf('Meinen Ort nehmen', () => setzeStart(''), 'leicht')].filter(Boolean);
}

const svgEl = (art, a, kinder = []) => { const e = document.createElementNS(NS, art); for (const k in a) e.setAttribute(k, a[k]); e.append(...kinder); return e; };
function bild() {
  const im = sternkarte.orte.map((o, i) => [o, i]).filter(([o]) => o.sys === karteSys), weitest = Math.max(...im.map(([o]) => Math.hypot(o.x, o.y))), lage = o => { const d = Math.hypot(o.x, o.y), r = 310 * Math.sqrt(d / weitest), w = Math.atan2(o.y, o.x); return [350 + r * Math.cos(w), 350 - r * Math.sin(w)]; };
  const s = svgEl('svg', { viewBox: '15 15 670 670', role: 'group', 'aria-label': 'Karte ' + karteSys }), start = startOrt();
  const kopf = im.filter(([o]) => o.art === 'planet' && o.planet < 0), frei = im.filter(([o]) => o.planet < 0 && ['station', 'stadt'].includes(o.art));
  for (const [o] of kopf) { const [x, y] = lage(o); s.append(svgEl('circle', { cx: 350, cy: 350, r: Math.hypot(x - 350, y - 350), class: 'bahn' })); }
  s.append(svgEl('circle', { cx: 350, cy: 350, r: 13, class: 'stern' }));
  const grob = i => { const o = sternkarte.orte[i]; return o.planet >= 0 ? sternkarte.orte[o.planet] : o; };
  if (start >= 0 && karteWahl >= 0 && start !== karteWahl) { const w = weg(sternkarte, start, karteWahl), punkte = [start, ...(w?.tore || []).flatMap(t => { const p = sternkarte.tore.find(x => x.includes(t)); return [t, p[0] === t ? p[1] : p[0]]; }), karteWahl]; for (let i = 0; i < punkte.length - 1; i++) { const a = grob(punkte[i]), b = grob(punkte[i + 1]); if (a.sys === karteSys && b.sys === karteSys) { const [x1, y1] = lage(a), [x2, y2] = lage(b); s.append(svgEl('line', { x1, y1, x2, y2, class: 'route' })); } } }
  const punkt = ([o, i], r, klasse, name) => { const [x, y] = lage(o), g = svgEl('g', { class: klasse + (i === karteWahl || (o.art === 'planet' && i === karteGruppe) ? ' an' : ''), role: 'button', tabindex: 0, 'aria-label': o.name }, [svgEl('circle', { cx: x, cy: y, r: Math.max(r + 8, 15), class: 'griff' }), svgEl('circle', { cx: x, cy: y, r })]);
    if (name) { const links = x > 560, t = svgEl('text', { x: links ? x - r - 7 : x + r + 7, y: y + 5, 'text-anchor': links ? 'end' : 'start' }); t.textContent = o.name; g.append(t); }
    g.addEventListener('click', () => zeigeOrt(i)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zeigeOrt(i); } }); s.append(g); };
  for (const x of frei) punkt(x, 5, 'station', / Gateway$|^Levski$/.test(x[0].name)); for (const x of kopf) punkt(x, 11, 'planet', true);
  if (start >= 0 && sternkarte.orte[start].sys === karteSys) { const [x, y] = lage(grob(start)); s.append(svgEl('circle', { cx: x, cy: y, r: 19, class: 'du' })); }
  if (standort?.sys === karteSys) { const [x, y] = lage(standort); s.append(svgEl('path', { d: `M${x} ${y - 13}l9 13-9 13-9-13z`, class: 'standort' })); }
  return s;
}
function ortDetails(i) {
  const o = sternkarte.orte[i], start = startOrt(), w = start >= 0 ? weg(sternkarte, start, i) : null, da = markt.plaetze.map((p, n) => [p, n]).filter(([p]) => p.ort === i && p.genau).map(([, n]) => n);
  const pr = markt.preise.filter(p => da.includes(p[1])), zeilen = (l, n) => el('ul', l.map(p => el('li', [el('span', markt.waren[p[0]].name), el('b', bz(p[n]) + ' aUEC')])), 'zeilen paare');
  const kauf = pr.filter(p => p[2] > 0 && p[4] > 0).sort((a, b) => a[2] - b[2]), ver = pr.filter(p => p[3] > 0).sort((a, b) => b[3] - a[3]);
  return [el('h2', o.name), el('p', `${ORTSART[o.art]} · ${ortText(i)}`, 'leise'), w && i !== start && el('p', `Ab ${sternkarte.orte[start].name}: ${weitText(w.weit)}${w.tore.length ? ', über ' + w.tore.map(t => sternkarte.orte[t].name).join(' und ') : ''}`), o.dienste.length ? el('p', o.dienste.join(', ')) : null,
    knopf('Als Start', () => setzeStart(o.sys + '|' + o.name), 'leicht'),
    kauf.length || ver.length ? el('div', [kauf.length ? el('div', [el('h3', 'Hier kaufen, Preis je SCU'), zeilen(kauf.slice(0, 12), 2)]) : null, ver.length ? el('div', [el('h3', 'Hier verkaufen, Preis je SCU'), zeilen(ver.slice(0, 12), 3)]) : null].filter(Boolean), 'gestein') : null].filter(Boolean);
}
const SEITE_KARTE = {
  bau(k) {
    const such = Object.assign(el('input'), { id: 'k-suche', type: 'search', placeholder: 'Ort suchen', maxLength: 50 }); such.setAttribute('aria-label', 'Ort suchen'); such.addEventListener('input', zeichneWerkzeug);
    const d = Object.assign(el('select'), { id: 'k-dienst' }); d.setAttribute('aria-label', 'Nur Orte mit diesem Dienst'); d.append(new Option('Alle Dienste', '')); d.addEventListener('change', zeichneWerkzeug);
    k.append(el('div', [such, d, Object.assign(el('div', null, 'wahl'), { id: 'k-systeme' })], 'kopfzeile'), Object.assign(el('div', null, 'startzeile'), { id: 'k-start' }), Object.assign(el('section'), { id: 'k-standort' }), Object.assign(el('div', null, 'karte'), { id: 'k-bild' }), Object.assign(el('section'), { id: 'k-ort' }), Object.assign(el('section'), { id: 'k-liste' })); ladeKarte();
  },
  zeichne() {
    if (!sternkarte || sternkarte.fehler) return einmal('k-start', sternkarte?.fehler || 'lädt', () => [el('p', sternkarte?.fehler || 'Lade Karte …', 'leise')]);
    const systeme = [...new Set(sternkarte.orte.map(o => o.sys))].sort().reverse(), start = startOrt(); karteSys ||= sternkarte.orte[start]?.sys || systeme[0];
    if ($('k-dienst').length === 1) $('k-dienst').append(...[...new Set(sternkarte.orte.flatMap(o => o.dienste))].sort().map(x => new Option(x, x)));
    einmal('k-systeme', karteSys, () => systeme.map(s => { const b = knopf(s, () => { karteSys = s; karteWahl = karteGruppe = -1; zeichneWerkzeug(); }); b.setAttribute('aria-pressed', s === karteSys); return b; }));
    einmal('k-start', start + '|' + eigenes.handel?.start, startZeile); einmal('k-standort', standortStand(), standortBlock); einmal('k-bild', [karteSys, karteWahl, karteGruppe, start, standort?.zeit].join(), () => [bild()]);
    einmal('k-ort', karteWahl + '|' + start + '|' + markt.geladen, () => karteWahl >= 0 ? ortDetails(karteWahl) : []);
    const q = ortNorm($('k-suche').value), dienst = $('k-dienst').value;
    einmal('k-liste', [q, dienst, karteSys, karteGruppe, start].join('|'), () => {
      const l = sternkarte.orte.map((o, i) => ({ o, i, w: start >= 0 ? weg(sternkarte, start, i)?.weit ?? Infinity : 0 })).filter(({ o, i }) => o.art !== 'stern' && (q || dienst ? (!q || ortNorm(o.name).includes(q)) && (!dienst || o.dienste.includes(dienst)) : o.sys === karteSys && (karteGruppe >= 0 ? o.planet === karteGruppe || (sternkarte.orte[o.planet]?.planet === karteGruppe) : o.planet < 0 && ['station', 'planet', 'stadt'].includes(o.art)) && i !== karteGruppe));
      const rang = o => ['stadt', 'station', 'planet', 'mond', 'posten', 'asteroid', 'punkt'].indexOf(o.art); l.sort((a, b) => (q || dienst ? a.w - b.w : rang(a.o) - rang(b.o)) || a.o.name.localeCompare(b.o.name));
      const titel = q || dienst ? 'Gefunden' + (start >= 0 ? ', nächster zuerst' : '') : karteGruppe >= 0 ? 'Rund um ' + sternkarte.orte[karteGruppe].name : 'Stationen und Planeten in ' + karteSys;
      return [el('h2', titel), l.length > 40 ? el('p', `${l.length} Orte, gezeigt werden 40. Such nach einem Namen oder Dienst.`, 'leise') : null, el('div', l.slice(0, 40).map(({ o, i, w }) => { const b = knopf(o.name, () => { zeigeOrt(i); $('k-ort').scrollIntoView({ block: 'nearest' }); }, 'plan-name'); b.append(el('small', [ORTSART[o.art], q || dienst ? o.sys : sternkarte.orte[o.mond]?.name, start >= 0 && w < Infinity ? weitText(w) : ''].filter(Boolean).join(' · '))); return b; }), 'plaene'), l.length ? null : el('p', 'Nichts gefunden.', 'leise')].filter(Boolean);
    });
  },
};

// Der PC hat Preise abgeglichen. Während du Preise meldest, wartet der Wechsel, damit nichts unter dem Finger verschwindet
let marktNeu = false;
async function holeMarkt() { if (!marktNeu || meldung || !markt) return; marktNeu = false; const h = await Quelle.handel(); if (!h.fehler) { markt = h; zeichneWerkzeug(); } }
if (typeof Quelle !== 'undefined') Quelle.beiPreisen = async ({ art }) => { if (art === 'waren') { marktNeu = true; holeMarkt(); } else if (kfWerft) { const w = await Quelle.werft(); if (!w.fehler) { kfWerft = w; kfKennt = new Map(w.teile.map(t => [t.id, t])); zeichneWerkzeug(); } } };
let preiseLaufen = false;
async function neuePreise() { if (preiseLaufen) return; preiseLaufen = true; zeichneWerkzeug(); const a = await Quelle.neuePreise(); if (a.fehler) melde('Preise nicht geladen: ' + a.fehler); else markt = await Quelle.handel(); preiseLaufen = false; zeichneWerkzeug(); }
const handelOpt = () => ({ fracht: 100, geld: '', sys: '', sort: 'gewinn', heikel: false, tage: 7, ...eigenes.handel });
const preisStand = () => markt.geladen ? `Preise von UEX, von Spielern gemeldet, geladen ${new Date(markt.geladen).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}, Abgleich stündlich` : '';
// Antippen öffnet alle Einzelheiten einer Fahrt, mehrere dürfen offen sein
const fahrtOffen = new Set(), scuText = (n, schnitt) => n ? (schnitt ? 'im Schnitt ' : '') + bz(n) + ' SCU' : 'nicht gemeldet';
const wertListe = l => el('ul', l.filter(x => x && x[1]).map(([t, w]) => el('li', [el('span', t), el('b', w)])), 'zeilen paare');
function terminalSeite(titel, p, x, verkauf) {
  const stand = n => LAGER.find(x => n && x[0] === String(n))?.[1], kisten = t => t ? t.split(',').join(', ') + ' SCU' : 'nicht gemeldet';
  return el('div', [el('h3', titel), wertListe([['Terminal', p.laden], ['Preis je SCU', bz(x[verkauf ? 3 : 2]) + ' aUEC'], [verkauf ? 'Nachfrage, geschätzt' : 'Vorrat', scuText(x[verkauf ? 5 : 4], x[verkauf ? 10 : 9])], ['Lager des Terminals', stand(x[verkauf ? 8 : 7])], ['Kistengrößen', kisten(x[11])], ['Automatisch laden', p.auto ? 'ja' : 'nein'], ['Frachtaufzug', p.aufzug ? 'ja' : 'nein'], ['Preis', altText(x[6])]])]);
}
const UEX_HINWEIS = 'Mengen und Preise haben Spieler bei UEX gemeldet. Schau am Terminal nach, bevor du kaufst oder verkaufst.';
function fahrtEinzelheiten(f) {
  const a = f.kauf, b = f.verkauf, pa = markt.plaetze[f.von], pb = markt.plaetze[f.nach], k = kistenGroessen(a[11], b[11]);
  return el('div', [el('div', [terminalSeite('Kaufen: ' + pa.name, pa, a), terminalSeite('Verkaufen: ' + pb.name, pb, b, true),
    el('div', [el('h3', 'Rechnung'), wertListe([['Menge', bz(f.menge) + ' SCU'], ['Einkauf', bz(f.einsatz) + ' aUEC'], ['Verkauf', bz(f.menge * b[3]) + ' aUEC'], ['Gewinn je SCU', bz(b[3] - a[2]) + ' aUEC'], ['Gewinn', bz(f.gewinn) + ' aUEC'], ['Gewinn zum Einsatz', Math.round((b[3] / a[2] - 1) * 100) + ' %']]),
      el('h3', 'Weg'), wertListe([['Anfahrt', f.anfahrt != null && weitText(f.anfahrt)], ['Strecke', weitText(f.strecke)], ['Sprungtore', f.tore.length ? f.tore.map(t => sternkarte.orte[t].name).join(', ') : 'keine']])])], 'f-teile'),
    k && !k.length && el('p', 'Achtung: Laut UEX nehmen beide Seiten keine gleiche Kistengröße. Prüf das vor dem Kauf.', 'f-achtung'), f.grenze && el('p', f.grenze[0].toUpperCase() + f.grenze.slice(1) + '.', 'leise'), el('p', UEX_HINWEIS, 'leise')].filter(Boolean), 'f-details');
}
// Zeile, die sich durch Antippen öffnet. Bleibt offen, auch wenn die Liste neu gezeichnet wird
function aufklappZeile(id, inhalt, betrag, einzelheiten) {
  const mehr = el('button', 'Alle Details', 'leicht f-mehr'); mehr.type = 'button'; const li = el('li', [inhalt, el('div', [el('strong', betrag, 'gut'), mehr], 'f-rechts')], 'fahrt');
  const stelle = an => { li.querySelector('.f-details')?.remove(); if (an) { fahrtOffen.add(id); li.append(einzelheiten()); } else fahrtOffen.delete(id); mehr.textContent = an ? 'Schließen' : 'Alle Details'; mehr.setAttribute('aria-expanded', an); };
  li.addEventListener('click', e => { if (!e.target.closest('.ortlink, .f-details')) stelle(!fahrtOffen.has(id)); }); stelle(fahrtOffen.has(id)); return li;
}
function fahrtZeile(f, wo) {
  const id = [markt.waren[f.ware].name, markt.plaetze[f.von].id, markt.plaetze[f.nach].id].join('|'), a = f.kauf, b = f.verkauf;
  return aufklappZeile(id, el('div', [el('b', `${markt.waren[f.ware].name}, ${bz(f.menge)} SCU`), el('div', [wo(f.von), el('span', '→'), wo(f.nach)], 'vonnach'), el('span', `Kaufen für ${bz(a[2])} je SCU · Vorrat ${scuText(a[4], a[9])}`, 'f-wert'), el('span', `Verkaufen für ${bz(b[3])} je SCU · Nachfrage ${b[5] ? 'etwa ' + bz(b[5]) + ' SCU' : 'nicht gemeldet'}`, 'f-wert'), el('span', `Einsatz ${bz(f.einsatz)} aUEC${f.grenze ? ', ' + f.grenze : ''}`), el('span', [f.anfahrt != null && 'Anfahrt ' + weitText(f.anfahrt), 'Strecke ' + weitText(f.strecke), f.tore.length && `${f.tore.length} ${f.tore.length === 1 ? 'Sprungtor' : 'Sprungtore'}`, altText(f.zeit)].filter(Boolean).join(' · '))]), '+' + bz(f.gewinn), () => fahrtEinzelheiten(f));
}
const SEITE_HANDEL = {
  bau(k) { k.append(el('div', [Object.assign(el('p', null, 'leise'), { id: 'h-info' }), Object.assign(knopf('Preise neu laden', neuePreise, 'leicht'), { id: 'h-neu' })], 'startzeile'), Object.assign(el('section'), { id: 'h-melden' }), Object.assign(el('div'), { id: 'h-form' }), Object.assign(el('div', null, 'startzeile'), { id: 'h-start' }), el('section', [el('h2', 'Lohnende Fahrten'), Object.assign(el('ul', null, 'karten fahrten'), { id: 'h-liste' })]), el('section', [el('h2', 'Was verkaufe ich wo?'), Object.assign(el('div'), { id: 'h-ware' }), Object.assign(el('div'), { id: 'h-kaeufer' })])); ladeKarte(); },
  zeichne() {
    if (!markt) return text('h-info', 'Lade Preise …'); holeMarkt();
    text('h-info', markt.fehler || preisStand()); text('h-neu', preiseLaufen ? 'Lädt …' : 'Preise neu laden'); $('h-neu').disabled = preiseLaufen; einmal('h-melden', meldeStand + '|' + markt.geladen, meldeSeite);
    const o = handelOpt(), start = startOrt(), uec = m?.figur?.zustand?.uec, setz = n => w => sichere('handel', { ...eigenes.handel, [n]: w });
    einmal('h-form', JSON.stringify([o.fracht, o.geld, o.sys, o.sort, o.heikel, o.tage]), () => {
      const z = (titel, n, platz) => { const i = Object.assign(el('input'), { inputMode: 'numeric', maxLength: 12, placeholder: platz, value: o[n] === '' ? '' : bz(o[n]) }); i.addEventListener('change', () => { const t = i.value.replace(/[.\s]/g, ''), w = t === '' && n === 'geld' ? '' : Number(t); if (w !== '' && !(Number.isInteger(w) && w >= (n === 'fracht' ? 1 : 0))) { melde('Trag eine ganze Zahl ein'); i.value = o[n] === '' ? '' : bz(o[n]); return; } setz(n)(w); }); return el('label', [el('span', titel), i]); };
      const c = Object.assign(el('input'), { type: 'checkbox', checked: o.heikel }); c.addEventListener('change', () => setz('heikel')(c.checked));
      return [el('div', [z('Frachtraum in SCU', 'fracht', '100'), z('Geld in aUEC', 'geld', 'so viel ich habe'), auswahl('Gebiet', [['', 'Alle Systeme'], ...[...new Set(markt.plaetze.map(p => p.sys))].sort().map(s => [s, 'Nur ' + s])], o.sys, setz('sys')), auswahl('Sortieren', [['gewinn', 'Höchster Gewinn'], ['weg', 'Gewinn für die Strecke']], o.sort, setz('sort')), auswahl('Preise', [['3', 'Höchstens 3 Tage alt'], ['7', 'Höchstens 7 Tage alt'], ['0', 'Egal wie alt']], String(o.tage), w => setz('tage')(+w))], 'eingabe'), el('label', [c, el('span', 'Auch Drogen zeigen, die in vielen Gebieten verboten sind')], 'haken')];
    });
    einmal('h-start', start + '|' + eigenes.handel?.start, startZeile);
    const geld = o.geld === '' ? (uec > 0 ? Math.floor(uec / 1000) * 1000 : -1) : o.geld;
    einmal('h-liste', JSON.stringify([o, geld, start, markt.geladen]), () => {
      const l = fahrten(sternkarte, markt, { ...o, geld, start }); if (!l.length) return [el('li', markt.fehler || 'Mit diesen Angaben gibt es keine lohnende Fahrt.')];
      const wo = i => { const p = markt.plaetze[i], b = knopf(p.name, () => zeigeOrt(p.ort), 'ortlink'); b.append(el('small', [p.bei, p.sys].filter(Boolean).join(', '))); return b; };
      return l.slice(0, 20).map(f => fahrtZeile(f, wo));
    });
    einmal('h-ware', markt.geladen + '|' + handelWare, () => [el('div', [auswahl('Ware', [['', 'Ware wählen'], ...markt.waren.map(w => w.name).sort().map(n => [n, n])], handelWare, w => { handelWare = w; zeichneWerkzeug(); }), zahlfeld('Menge in SCU', 'h-menge', '100', 7)], 'eingabe')]);
    const menge = alsZahl('h-menge') > 0 ? alsZahl('h-menge') : 100;
    einmal('h-kaeufer', [handelWare, menge, start, markt.geladen].join('|'), () => handelWare ? kaeuferListe(handelWare, menge, 8) : []);
  },
};
let handelWare = '';
function kaeuferEinzelheiten(x, p, menge) {
  const start = startOrt(), w = start >= 0 ? weg(sternkarte, start, p.ort) : null, rest = menge - x.nimmt;
  return el('div', [el('div', [terminalSeite('Verkaufen: ' + p.name, p, x.zeile, true), el('div', [el('h3', 'Rechnung'), wertListe([['Deine Menge', bz(menge) + ' SCU'], ['Davon verkaufbar', x.nimmt ? 'etwa ' + bz(x.nimmt) + ' SCU' : 'nicht bekannt'], x.nimmt && rest > 0 && ['Bleibt übrig', bz(rest) + ' SCU'], ['Erlös', x.nimmt ? bz(x.erloes) + ' aUEC' : 'nicht bekannt'], !x.nimmt && ['Erlös, falls alles geht', bz(menge * x.preis) + ' aUEC']])]),
    el('div', [el('h3', 'Weg'), w ? wertListe([['Start', sternkarte.orte[start].name], ['Strecke', weitText(w.weit)], ['Sprungtore', w.tore.length ? w.tore.map(t => sternkarte.orte[t].name).join(', ') : 'keine']]) : el('p', 'Dein Startort ist nicht bekannt.', 'leise')])], 'f-teile'), el('p', UEX_HINWEIS, 'leise')], 'f-details');
}
function kaeuferListe(ware, menge, n) {
  const l = kaeufer(sternkarte, markt, ware, menge, startOrt()).slice(0, n); if (!l.length) return [el('p', 'Dafür ist kein Käufer gemeldet.', 'leise')];
  return [el('ul', l.map(x => {
    const p = markt.plaetze[x.platz], z = x.zeile, b = knopf(p.name, () => zeigeOrt(p.ort), 'ortlink'); b.append(el('small', [p.bei, p.sys].filter(Boolean).join(', ')));
    return aufklappZeile(['käufer', ware, p.id].join('|'), el('div', [b, el('span', `Verkaufen für ${bz(x.preis)} je SCU · Nachfrage ${z[5] ? (z[10] ? 'im Schnitt ' : 'etwa ') + bz(z[5]) + ' SCU' : 'nicht gemeldet'}`, 'f-wert'), el('span', [x.nimmt && x.nimmt < menge ? `nimmt etwa ${bz(x.nimmt)} von ${bz(menge)} SCU` : '', x.weit != null ? weitText(x.weit) : '', altText(x.zeit)].filter(Boolean).join(' · '))]), x.nimmt ? bz(x.erloes) : '–', () => kaeuferEinzelheiten(x, p, menge));
  }), 'karten fahrten')];
}
