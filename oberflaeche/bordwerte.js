// Tageszeit am Ort, Quantenflug und die Infozeile für die Anzeige im Spiel. Fehlt eine Angabe, fehlt der Eintrag, nichts wird erfunden.
'use strict';
// K: Himmelskörper, stern: sein Stern, p: Punkt in Mm zur Zeit t0, stunden: Dauer einer Umdrehung. Die Höhe der Sonne folgt aus der Drehung; Berge zählen nicht
function sonnenLage(K, stern, p, t0, t, stunden) {
  const r = { x: p.x - K.x, y: p.y - K.y, z: p.z - K.z }, s = { x: stern.x - K.x, y: stern.y - K.y, z: stern.z - K.z }, a = Math.hypot(r.x, r.y), b = Math.hypot(s.x, s.y); if (!(a > 0) || !(b > 0) || !stunden) return null;
  const um = stunden * 3600000, c = -(r.z * s.z) / (a * b); if (c <= -1) return { tag: true, wechsel: null }; if (c >= 1) return { tag: false, wechsel: null };
  const halb = Math.acos(c), ganz = 2 * Math.PI, d = ((Math.atan2(r.y, r.x) - Math.atan2(s.y, s.x) + ganz * ((t - t0) / um) + Math.PI) % ganz + ganz) % ganz - Math.PI, tag = Math.abs(d) < halb;
  return { tag, wechsel: (tag ? halb - d : d < 0 ? -halb - d : ganz - halb - d) / ganz * um };
}
// Strecke und Tempo eines Quantenflugs aus der Reststrecke in Metern
function sprungNimm(alt, q, t) {
  if (!q || q.zustand !== 4 || !Number.isFinite(q.reststrecke)) return null; const ziel = q.ziel?.text || ''; if (!alt || alt.ziel !== ziel || q.reststrecke > alt.rest * 1.02 + 1000) return { ziel, start: q.reststrecke, rest: q.reststrecke, tempo: null, mess: { t, rest: q.reststrecke } };
  const dt = t - alt.mess.t, neu = dt >= 1000; return { ...alt, rest: q.reststrecke, ...(neu && { tempo: (alt.mess.rest - q.reststrecke) / dt * 1000, mess: { t, rest: q.reststrecke } }) };
}
if (typeof module !== 'undefined') module.exports = { sonnenLage, sprungNimm };

let quantenFlug = null, quantenWeite = {}, quantenMess = null; try { quantenWeite = JSON.parse(localStorage.getItem('quantenweite')) || {}; } catch { /* lernt neu */ }
// Lernt je Schiff, wie weit ein voller Quantentank reicht
function bordMerke() {
  const f = m?.fahrzeug?.zustand, q = f?.quantum, tank = f?.flug?.werte?.quantumtank, s = f?.klasse; quantenFlug = sprungNimm(quantenFlug, q, Date.now());
  if (!quantenFlug || !Number.isFinite(tank) || !s) { quantenMess = null; return; } if (!quantenMess || quantenMess.s !== s || quantenFlug.rest > quantenMess.rest || tank > quantenMess.tank) quantenMess = { s, tank, rest: quantenFlug.rest };
  const ab = quantenMess.tank - tank, weg = quantenMess.rest - quantenFlug.rest; if (ab >= 0.01 && weg > 1e9 && Math.abs((quantenWeite[s] || 0) / (weg / ab) - 1) > 0.02) { quantenWeite[s] = weg / ab; try { localStorage.setItem('quantenweite', JSON.stringify(quantenWeite)); } catch { /* gilt dann nur jetzt */ } }
}
const quantenReich = () => { const f = m?.fahrzeug?.zustand, w = quantenWeite[f?.klasse], t = f?.flug?.werte?.quantumtank; return w && Number.isFinite(t) ? w * t : null; };
// Tageszeit, wo du gerade bist: nur am Boden oder dicht darüber und nur mit genau bekannter Stelle
function tagesLage() {
  const b = blickFrisch(), p = b && sternkarte ? { ...b.p, t: b.t, ...umgebung(sternkarte.orte, b.p, gemeldetesSystem()) } : standort; if (!p || !p.koerper || !sternkarte || p.verloren || p.geschaetzt || !p.boden || p.hoehe > 0.05 || (!b && (!p.genau || Date.now() - p.t > 1200000))) return null;
  const K = koerperVon(p), s = sternkarte.orte.find(o => o.art === 'stern' && o.sys === p.sys); return K && s ? sonnenLage(K, s, p, p.t, Date.now(), DREHUNG[p.koerper]) : null;
}
const minuten = ms => { const n = Math.max(1, Math.round(ms / 60000)); return n < 90 ? n + ' min' : zahl(n / 60, 1) + ' h'; };
const weitKurz = w => w < 1000 ? zahl(w) + ' m' : w < 1e9 ? zahl(w / 1000, w < 1e4 ? 2 : w < 1e5 ? 1 : 0) + ' km' : zahl(w / 1e9, 1) + ' Mio. km';
function tagText() { const l = tagesLage(); return !l ? null : l.wechsel == null ? [l.tag ? 'Immer Tag' : 'Immer Nacht', ''] : [l.tag ? 'Dunkel in' : 'Hell in', minuten(l.wechsel)]; }
function bordLeiste() {
  const t = m?.spiel?.technik, w = m?.fahrzeug?.zustand?.flug?.werte, z = [], zeit = (n, titel) => { const r = reserveRest(reserveVerlauf[n] || []); if (r != null) z.push([titel, minuten(r), ...(r < 900000 ? ['!'] : [])]); }; const d = tagText(); if (d) z.push(d);
  if (w) { zeit('wasserstoff', 'H₂ reicht'); const q = quantenReich(); if (q) z.push(['QT reicht', weitKurz(q)]); } zeit('hunger', 'Essen reicht'); zeit('durst', 'Trinken reicht'); if (!w) zeit('sauerstoff', 'O₂ reicht');
  return { bild: [t && ['FPS', zahl(t.fps)], t?.server && ['Server', zahl(t.server.fps)]].filter(Boolean), leiste: z };
}
