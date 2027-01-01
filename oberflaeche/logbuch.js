// Logbuch-Seite: Spielzeit, Käufe, Handel, Aufträge und Sprünge aus den Protokollen des Spiels. Zeigt nur an.
'use strict';
// Spielzeit je Kalendertag, Sitzungen über Mitternacht werden geteilt. ab: nur was danach liegt
const tagBeginn = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const naechsterTag = t => { const d = new Date(t); d.setDate(d.getDate() + 1); return d.getTime(); };
function spielTage(sitzungen, ab = 0) {
  const tage = new Map();
  for (const s of sitzungen) for (let a = Math.max(s.start, ab); a < s.ende;) { const t = tagBeginn(a), e = Math.min(s.ende, naechsterTag(t)); tage.set(t, (tage.get(t) || 0) + e - a); a = e; }
  return [...tage].sort((x, y) => y[0] - x[0]);
}
// Ein Auftrag kann über mehrere Sitzungen gehen: zusammenführen, das letzte bekannte Ende zählt
function logAuftraege(sitzungen) {
  const m = new Map();
  for (const s of sitzungen) for (const a of s.auftraege) { const v = m.get(a.id) || { ...a, stand: 'offen', ende: 0, zeit: 0, titel: '' }; m.set(a.id, { ...v, titel: v.titel || a.titel, zeit: v.zeit || a.zeit, ...(a.ende ? { stand: a.stand, ende: a.ende } : {}), jetzt: !!s.jetzt }); }
  return [...m.values()].sort((a, b) => (b.zeit || b.ende) - (a.zeit || a.ende));
}
// Handel je Ware. Ein Unterschied wird nur genannt, wenn genauso viel verkauft wie gekauft wurde
function logWaren(handel) {
  const m = new Map();
  for (const h of handel) { const w = m.get(h.was) || { was: h.was, kaufScu: 0, kauf: 0, verkaufScu: 0, verkauf: 0 }; w[h.art + 'Scu'] += h.scu; w[h.art] += h.betrag; m.set(h.was, w); }
  return [...m.values()].map(w => ({ ...w, unterschied: w.was !== 'Unbekannte Ware' && w.kaufScu > 0 && Math.abs(w.kaufScu - w.verkaufScu) < 0.01 ? w.verkauf - w.kauf : null }));
}
// Flugbuch je Schiff ab einem Tag zusammenzählen, längste Flugzeit zuerst
function flugSumme(tage, ab = 0) {
  const s = new Map();
  for (const [tag, schiffe] of Object.entries(tage)) if (new Date(tag + 'T00:00:00').getTime() >= ab) for (const [k, e] of Object.entries(schiffe)) { const v = s.get(k) || { name: e.name, sek: 0, weg: 0, sprung: 0, h2: 0, qt: 0, rein: 0, raus: 0 }; for (const n of ['sek', 'weg', 'sprung', 'h2', 'qt', 'rein', 'raus']) v[n] += e[n] || 0; s.set(k, v); }
  return [...s.values()].sort((a, b) => b.sek - a.sek);
}
if (typeof module !== 'undefined') module.exports = { flugSumme, spielTage, logAuftraege, logWaren, tagBeginn };

let flugTage = {}, logbuch = null, logLaeuft = false, logZeit = 0, logTage = 7;
async function ladeLogbuch() { if (logLaeuft) return; logLaeuft = true; const [l, f] = await Promise.all([Quelle.logbuch(), Quelle.flugbuch()]); if (!f.fehler) flugTage = f.tage; logLaeuft = false; logZeit = Date.now(); logbuch = l.fehler && logbuch ? logbuch : { sitzungen: [], ...l }; zeichneWerkzeug(); }
const logStand = { fertig: 'abgeschlossen', abgebrochen: 'abgebrochen', gescheitert: 'gescheitert', verlassen: 'lief beim Verlassen noch', beendet: 'beendet', offen: 'Ausgang unbekannt' };
const logTag = t => new Date(t).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
const logWann = t => logTag(t) + ', ' + zeit(t);
const logMenge = n => n.toLocaleString('de-DE', { useGrouping: false, maximumFractionDigits: 2 });
const logZeile = (titel, unter, wert, gut) => el('li', [el('div', [el('b', titel), el('span', unter)]), el('strong', wert, gut ? 'gut' : '')]);
const logKurz = (l, n, leer) => l.length ? [...l.slice(0, n), l.length > n && el('li', `und ${l.length - n} ältere`)].filter(Boolean) : [el('li', leer)];
const logGeld = n => (n < 0 ? '−' : n > 0 ? '+' : '') + bz(Math.abs(n)) + ' aUEC', logVoll = n => n.toLocaleString('de-DE', { useGrouping: false, maximumFractionDigits: 1 });
const flugZeile = e => logZeile(e.name, [e.sek >= 1 && 'geflogen ' + rest(e.sek * 1000), e.weg >= 1 && strecke(e.weg), e.sprung >= 1 && 'in Sprüngen ' + strecke(e.sprung), e.h2 >= 0.05 && `Wasserstoff ${logVoll(e.h2)} Tankfüllungen`, e.qt >= 0.05 && `Quantum ${logVoll(e.qt)} Tankfüllungen`, (e.rein > 0 || e.raus > 0) && `${bz(e.rein)} aUEC dazu, ${bz(e.raus)} weg`].filter(Boolean).join(' · ') || 'kaum bewegt', e.rein || e.raus ? logGeld(e.rein - e.raus) : '–', e.rein > e.raus);
async function speichereTabelle(b) { b.disabled = true; const a = await Quelle.logbuchTabelle(); b.disabled = false; melde(a.fehler || 'Gespeichert am PC: ' + a.datei); }
const SEITE_LOGBUCH = {
  bau(k) {
    const w = el('div', null, 'wahl'); for (const [t, n] of [[7, '7 Tage'], [30, '30 Tage'], [0, 'Alles']]) w.append(Object.assign(knopf(n, () => { logTage = t; zeichneWerkzeug(); }), { id: 'l-' + t }));
    const ul = (id, art) => Object.assign(el('ul', null, art), { id });
    k.append(el('div', [w, knopf('Als Tabelle speichern', speichereTabelle, 'leicht'), Object.assign(el('p', null, 'leise'), { id: 'l-info' })], 'kopfzeile'), Object.assign(el('dl', null, 'summe'), { id: 'l-summe' }),
      el('section', [el('h2', 'Spielzeit je Tag'), ul('l-tage', 'zeilen')]),
      el('section', [el('h2', 'Flugbuch je Schiff'), ul('l-flug', 'karten'), el('p', 'Schreibt mit, solange R.A.G.E. Hub am PC läuft. Geld zählt bei dem Schiff, das du zuletzt geflogen bist.', 'leise')]),
      el('section', [el('h2', 'Aufträge'), ul('l-auftraege', 'karten')]),
      el('section', [el('h2', 'Warenhandel'), ul('l-handel', 'karten'), el('p', 'Das Spiel protokolliert hier nur die Anfrage, nicht ob sie geklappt hat.', 'leise')]),
      el('section', [el('h2', 'Einkäufe in Läden'), ul('l-kaeufe', 'karten')]),
      el('section', [el('h2', 'Quantensprünge'), ul('l-spruenge', 'zeilen paare')]));
    ladeLogbuch();
  },
  zeichne() {
    for (const t of [7, 30, 0]) $('l-' + t).setAttribute('aria-pressed', t === logTage);
    if (!logbuch) return text('l-info', 'Lese die Protokolle …');
    if (Date.now() - logZeit > 60000) ladeLogbuch();
    const heute = tagBeginn(Date.now()); let ab = 0; if (logTage) { const d = new Date(heute); d.setDate(d.getDate() - logTage + 1); ab = d.getTime(); }
    const s = logbuch.sitzungen;
    text('l-info', logbuch.fehler || (s.length ? `Protokolle seit ${new Date(s[0].start).toLocaleDateString('de-DE')}, die Spielzeit enthält Menü und Ladezeit` + (logbuch.unlesbar ? `, ${logbuch.unlesbar} nicht lesbar` : '') : 'Noch keine Protokolle gefunden'));
    const schluessel = [logZeit, logTage, heute].join('|'); if ($('l-summe').dataset.stand === schluessel) return; $('l-summe').dataset.stand = schluessel;
    const im = n => s.flatMap(x => x[n]).filter(e => e.zeit >= ab).sort((a, b) => b.zeit - a.zeit);
    const tage = spielTage(s, ab), auftraege = logAuftraege(s).filter(a => (a.ende || a.zeit) >= ab), handel = im('handel'), kaeufe = im('einkaeufe'), spruenge = im('spruenge'), bestaetigt = kaeufe.filter(e => e.art === 'kauf' && e.stand === 'ja');
    const summe = l => l.reduce((n, x) => n + x, 0), laengster = Math.max(1, ...tage.map(t => t[1]));
    $('l-summe').replaceChildren(...[['Spielzeit', rest(summe(tage.map(t => t[1])))], ['Heute', tage[0]?.[0] === heute ? rest(tage[0][1]) : 'noch nicht gespielt'], ['Sitzungen', String(s.filter(x => x.ende >= ab).length)], ['Aufträge abgeschlossen', String(auftraege.filter(a => a.stand === 'fertig').length)], ['Sprünge', String(spruenge.length)], ['In Läden ausgegeben', bz(summe(bestaetigt.map(e => e.betrag))) + ' aUEC']].map(([t, w]) => el('div', [el('dt', t), el('dd', w)])));
    $('l-tage').replaceChildren(...logKurz(tage.map(([t, ms]) => { const b = el('i'); b.style.width = ms / laengster * 100 + '%'; return el('li', [el('time', logTag(t)), el('span', b, 'l-balken'), el('b', rest(ms))]); }), 31, 'In diesem Zeitraum nicht gespielt'));
    const flug = flugSumme(flugTage, ab); $('l-flug').replaceChildren(...logKurz(flug.map(flugZeile), 30, 'Noch nichts aufgezeichnet. Das füllt sich ab dem nächsten Flug.'));
    $('l-auftraege').replaceChildren(...logKurz(auftraege.map(a => logZeile(a.titel || 'Auftrag ohne Titel', (a.zeit ? 'angenommen ' + logWann(a.zeit) : 'beendet ' + logWann(a.ende)) + (a.zeit && a.ende && a.stand === 'fertig' ? ', Dauer ' + rest(a.ende - a.zeit) : ''), a.stand === 'offen' && a.jetzt ? 'läuft vielleicht noch' : logStand[a.stand], a.stand === 'fertig')), 30, 'Kein Auftrag in diesem Zeitraum'));
    $('l-handel').replaceChildren(...logWaren(handel).filter(w => w.unterschied != null).map(w => logZeile(w.was + ' im Vergleich', `gleich viel gekauft und verkauft: ${logMenge(w.kaufScu)} SCU`, (w.unterschied < 0 ? '−' : '+') + bz(Math.abs(w.unterschied)) + ' aUEC', w.unterschied > 0)),
      ...logKurz(handel.map(h => logZeile(`${h.art === 'kauf' ? 'Kauf' : 'Verkauf'}: ${h.was}`, `${logMenge(h.scu)} SCU, ${h.laden}, ${logWann(h.zeit)}`, bz(h.betrag) + ' aUEC')), 30, 'Kein Warenhandel in diesem Zeitraum'));
    $('l-kaeufe').replaceChildren(...logKurz(kaeufe.map(e => logZeile((e.menge > 1 ? logMenge(e.menge) + ' × ' : '') + e.was, `${e.art === 'verkauf' ? 'Verkauf, ' : ''}${e.laden}, ${logWann(e.zeit)}` + (e.stand === 'ja' ? '' : e.stand === 'nein' ? ', abgelehnt' : ', ohne Bestätigung'), bz(e.betrag) + ' aUEC')), 30, 'Kein Einkauf in diesem Zeitraum'));
    const je = new Map(); for (const q of spruenge) je.set(q.schiff, (je.get(q.schiff) || 0) + 1);
    $('l-spruenge').replaceChildren(...logKurz([...je].sort((a, b) => b[1] - a[1]).map(([n, z]) => el('li', [el('span', n), el('b', z === 1 ? '1 Sprung' : z + ' Sprünge')])), 30, 'Kein Sprung in diesem Zeitraum'));
  },
};
