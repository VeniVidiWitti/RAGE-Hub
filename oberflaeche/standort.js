// Standort aus /showlocation, Merker mit Koordinaten und Führung zu einem gemerkten Ziel. Liest nur, tippt nichts ins Spiel.
'use strict';
// Stunden je Umdrehung, gegen den Uhrzeigersinn von oben gesehen (Spielerwerte, geprüft an zwei offenen Werkzeugen). Fuego ist unbekannt.
const DREHUNG = { Hurston: 2.48, Aberdeen: 2.6, Arial: 5.51, Ita: 4.85, Magda: 1.94, Crusader: 5.1, Cellin: 4.45, Daymar: 2.48, Yela: 1.82, ArcCorp: 3.11, Lyria: 6.43, Wala: 6.32, microTech: 4.12, Calliope: 4.59, Clio: 3.25, Euterpe: 4.28, 'Nyx I': 2.48, 'Pyro I': 2.42, Monox: 3.11, Bloom: 5.03, 'Pyro IV': 4.09, 'Pyro V': 5.1, Terminus: 2.87, Ignis: 3.44, Vatra: 3.42, Adir: 2.37, Fairo: 5.08, Vuur: 5.16 };
const punktAbstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
// p: Punkt in Mm. Nächster Himmelskörper, nächste Station und ob man am Boden ist.
function umgebung(orte, p, sys) {
  const im = orte.filter(o => (!sys || o.sys === sys) && o.art !== 'stern'), nah = l => l.reduce((b, o) => { const w = punktAbstand(o, p); return !b || w < b.weit ? { ort: o, weit: w } : b; }, null);
  const k = nah(im.filter(o => o.r)), s = nah(im.filter(o => ['station', 'stadt', 'asteroid'].includes(o.art) && !o.boden)); if (!k) return null;
  const hoehe = k.weit - k.ort.r, boden = hoehe < k.ort.r * 0.1;
  return { sys: k.ort.sys, koerper: k.ort.name, hoehe, boden, breite: Math.asin(Math.max(-1, Math.min(1, (p.z - k.ort.z) / (k.weit || 1)))) * 180 / Math.PI, station: s && { name: s.ort.name, weit: s.weit } };
}
// Wo liegt ein gemerkter Punkt zur Zeit t? Am Boden dreht er sich mit. null, wenn Augenblick oder Drehzeit fehlen.
function punktZurZeit(p, k, t) {
  if (!p.boden) return p; const h = DREHUNG[p.koerper]; if (!h || !p.genau || !k) return null;
  const w = 2 * Math.PI * (((t - p.t) / (h * 3600000)) % 1), x = p.x - k.x, y = p.y - k.y; return { x: k.x + x * Math.cos(w) - y * Math.sin(w), y: k.y + x * Math.sin(w) + y * Math.cos(w), z: p.z };
}
// Vom Standort zum Ziel. weit in Mm, kurs in Grad (nur nahe am selben Himmelskörper), sprung: bestes Sprungziel in der Nähe
function fuehrung(orte, ich, ziel) {
  if (ich.sys !== ziel.sys) return { grund: 'system' };
  const k = orte.find(o => o.r && o.sys === ziel.sys && o.name === ziel.koerper); if (ziel.boden && !ich.genau) return { grund: 'uhrzeit' };
  const z = punktZurZeit(ziel, k, ich.t); if (!z) return { grund: 'alt' };
  if (ziel.boden && ich.koerper === ziel.koerper && ich.hoehe < k.r) {
    const lage = p => { const x = p.x - k.x, y = p.y - k.y, h = p.z - k.z; return [Math.atan2(h, Math.hypot(x, y)), Math.atan2(y, x)]; }, [b1, l1] = lage(ich), [b2, l2] = lage(z), d = l2 - l1;
    const bogen = 2 * Math.asin(Math.min(1, Math.sqrt(Math.sin((b2 - b1) / 2) ** 2 + Math.cos(b1) * Math.cos(b2) * Math.sin(d / 2) ** 2)));
    return { weit: bogen * k.r, boden: true, kurs: (Math.atan2(Math.sin(d) * Math.cos(b2), Math.cos(b1) * Math.sin(b2) - Math.sin(b1) * Math.cos(b2) * Math.cos(d)) * 180 / Math.PI + 360) % 360 };
  }
  const weit = punktAbstand(ich, z), s = ziel.boden ? null : orte.filter(o => o.sys === ziel.sys && !o.boden && ['station', 'stadt', 'planet', 'mond', 'punkt', 'asteroid'].includes(o.art)).map(o => ({ name: o.name, weit: Math.max(0, punktAbstand(o, z) - (o.r || 0)) })).sort((a, b) => a.weit - b.weit)[0];
  return { weit, boden: false, sprung: ziel.boden ? { name: ziel.koerper } : s && s.weit < weit ? s : null };
}
if (typeof module !== 'undefined') module.exports = { umgebung, punktZurZeit, fuehrung, DREHUNG };

let standort = null, standortLaeuft = false, hoertBis = 0, zielId = '', hoertNicht = false;
function gemeldetesSystem() { const e = (m?.figur?.zustand?.ort?.ebenen || []).map(x => ortNorm(x.text || '')); return [...new Set(sternkarte.orte.map(o => o.sys))].find(s => e.some(x => x === ortNorm(s) || x === ortNorm(s) + 'system')) || ''; }
const zielMerker = () => { const e = eigenes.merker.find(e => e.id === zielId && e.pos); return e && { ...e, pos: posJetzt(e.pos) }; };
// Drehung der Himmelskörper, wie zuletzt vom Bildschirm abgelesen: { w, t } je Körper. Damit liegt ein fest gemerkter Ort auch nach Tagen genau richtig
const gemessen = {};
function posJetzt(p) { const g = p.fest && gemessen[p.sys + '|' + p.koerper], K = g && sternkarte && koerperVon(p); return K ? { ...p, ...plus(K, drehUm(p.fest, g.w)), t: g.t, genau: true } : p; }
// a: Koordinaten in Metern, t: Augenblick der Eingabe (fehlt, wenn sie schon vorher in der Zwischenablage lagen)
function nimmStandort(a) {
  if (!sternkarte?.orte.length) return; const p = { x: a.x / 1e6, y: a.y / 1e6, z: a.z / 1e6 }, s = gemeldetesSystem(), u = umgebung(sternkarte.orte, p, s); if (!u) return melde('Zu diesen Koordinaten gibt es keine Karte');
  if (!a.t && standort?.genau && !standort.verloren) return;   // alter Inhalt der Zwischenablage, wir wissen es schon besser
  standort = { ...p, ...u, sicher: !!s, t: a.t || Date.now(), genau: !!a.t, zeit: a.t || Date.now(), ...(a.fest && { fest: a.fest, gelesen: true }) }; neuerStandort(standort); if (a.t) missPosten(standort); zeichneWerkzeug();
}
if (typeof Quelle !== 'undefined') { Quelle.beiStandort = nimmStandort; Quelle.beiHoeren = o => { hoertBis = o.bis; zeichneWerkzeug(); }; }
async function holeStandort() {
  if (standortLaeuft) return; if (!sternkarte?.orte.length) return melde('Die Karte ist noch nicht geladen');
  const bekannt = hoert() && standort?.genau; hoertNicht = false; standortLaeuft = true; zeichneWerkzeug(); const a = await Quelle.standort(); standortLaeuft = false; if (a.fehler) melde(a.fehler); else if (Number.isFinite(a.x) && !bekannt) nimmStandort(a); zeichneWerkzeug();
}
function steuereAn(id) { zielId = id; zeichneWerkzeug(); if (id) { holeStandort(); if (document.documentElement.classList.contains('mit-design')) $('sc').scrollTop = 0; else $('sc').scrollTop += $('werkzeug').getBoundingClientRect().top - $('sc').getBoundingClientRect().top - $('live').offsetHeight - 14; } }
const meter = mm => strecke(mm * 1e6);
const HIMMEL = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];
const punktText = p => p.boden ? `${p.koerper}, ${meter(Math.max(0, p.hoehe))} über Normalhöhe, Breite ${zahl(Math.abs(p.breite), 2)}° ${p.breite < 0 ? 'Süd' : 'Nord'}` : `${meter(p.hoehe)} über ${p.koerper}` + (p.station ? `, ${meter(p.station.weit)} bis ${p.station.name}` : '');
// Zum Speichern im Merker, nur solange der Standort frisch ist
const standortFrisch = () => standort && Date.now() - standort.zeit < 10 * 60000 ? standort : null;
const merkPunkt = p => p && { ...(p.pm > 3e-5 ? { pm: p.pm } : {}), sys: p.sys, x: p.x, y: p.y, z: p.z, koerper: p.koerper, hoehe: p.hoehe, breite: p.breite, boden: p.boden, station: p.station, t: p.t, genau: p.genau, ...(p.fest && { fest: p.fest }) };
const hoert = () => hoertBis > Date.now();
const standortStand = () => [standort?.t, standort?.genau, standort?.verloren, standortLaeuft, !!sternkarte, !!standortFrisch(), hoert(), zielId, eigenes.merker.length, JSON.stringify(eigenes.optionen?.phasen)].join('|');
function standortBlock() {
  const p = standort, b = knopf(standortLaeuft ? 'Hole …' : 'Standort holen', holeStandort), z = zielMerker(); b.disabled = standortLaeuft;
  return [z && sternkarte && zielBlock(z), el('h2', 'Mein Standort'), el('div', [!hoert() && b, el('p', hoert() ? 'R.A.G.E. Hub hört mit: Jedes /showlocation im Spielchat erscheint hier von selbst.' : (pfeilAn() ? 'Zum Merken reicht „Hier merken“, solange r_DisplayInfo 2 an ist. Sonst hier ' : 'Hier ') + 'tippen und im Spielchat /showlocation eingeben.', 'leise'), hoert() && knopf('Mithören beenden', () => { hoertNicht = true; Quelle.standort({ stopp: true }); }, 'leicht')], 'startzeile'),
    p && el('p', punktText(p) + ` (${p.sys}${p.sicher ? '' : ', System angenommen'})`), p && el('p', p.verloren ? 'Veraltet: Du bist seitdem gesprungen.' : p.geschaetzt ? `Von selbst bestimmt (${p.geschaetzt}), auf etwa ${meter(p.pm)} genau` : p.gelesen ? 'Vom Bildschirm abgelesen um ' + new Date(p.zeit).toLocaleTimeString('de-DE') + ' Uhr' : p.genau ? 'Eingegeben um ' + new Date(p.zeit).toLocaleTimeString('de-DE') + ' Uhr' : 'Diese Koordinaten lagen schon in der Zwischenablage, der Augenblick ist unbekannt.' + (p.boden ? ' Gib /showlocation neu ein, bevor du die Stelle merkst.' : ''), 'leise')].filter(Boolean);
}
