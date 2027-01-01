// Kompass und Sprungroute zu einem gemerkten Ziel. Rechnet und zeigt nur, löst im Spiel nichts aus.
// Nahe am Boden läuft der Kompass zwischen zwei /showlocation mit: Kurs, Tempo und Steigen meldet das Spiel laufend.
// Im freien All kommt die Blickrichtung aus der Anzeige „r_DisplayInfo 2“, siehe live.js.
'use strict';
const GRAD = 180 / Math.PI, vor = (a, b) => ({ x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }), lang = v => Math.hypot(v.x, v.y, v.z), mal = (v, f) => ({ x: v.x * f, y: v.y * f, z: v.z * f }), plus = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }), punktP = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const eins = v => mal(v, 1 / (lang(v) || 1)), winkel = (a, b) => Math.acos(Math.max(-1, Math.min(1, punktP(eins(a), eins(b))))) * GRAD, wende = w => ((w + 540) % 360 + 360) % 360 - 180;
const TEMPO = 0.0008, SPRUNG = 200, RUESTEN = 45;   // Schätzwerte für den Vergleich von Wegen: Mm je Sekunde im Flug und im Sprung, Sekunden je Sprung
const spinn = (h, t) => 2 * Math.PI * ((t / (h * 3600000)) % 1);
// Feste Lage auf dem Himmelskörper (Breite, Länge, Höhe), die Drehung ist herausgerechnet
function festeLage(k, p, t, stunden) { const v = vor(k, p), d = lang(v); return { b: Math.asin(v.z / d), l: Math.atan2(v.y, v.x) - spinn(stunden, t), h: d - k.r }; }
function bogen(r, a, b) {
  const d = b.l - a.l, s = Math.sin((b.b - a.b) / 2) ** 2 + Math.cos(a.b) * Math.cos(b.b) * Math.sin(d / 2) ** 2;
  return { weit: 2 * Math.asin(Math.min(1, Math.sqrt(s))) * r, kurs: (Math.atan2(Math.sin(d) * Math.cos(b.b), Math.cos(a.b) * Math.sin(b.b) - Math.sin(a.b) * Math.cos(b.b) * Math.cos(d)) * GRAD + 360) % 360 };
}
// Ein Stück weiter: weit in Mm, kurs in Grad
function weiter(r, a, weit, kurs) { const w = weit / (r + Math.max(0, a.h)), k = kurs / GRAD, b = Math.asin(Math.max(-1, Math.min(1, Math.sin(a.b) * Math.cos(w) + Math.cos(a.b) * Math.sin(w) * Math.cos(k)))); return { ...a, b, l: a.l + Math.atan2(Math.sin(k) * Math.sin(w) * Math.cos(a.b), Math.cos(w) - Math.sin(a.b) * Math.sin(b)) }; }

// Versperrt ein Himmelskörper die Linie? Gibt ihn zurück. ausser: Ziel des Sprungs
function sperre(koerper, a, b, ausser) {
  const v = vor(a, b), l2 = punktP(v, v) || 1;
  return koerper.find(k => { if (k === ausser) return false; const f = Math.max(0, Math.min(1, punktP(vor(a, k), v) / l2)); return lang(vor(plus(a, mal(v, f)), k)) < k.stoss; }) || null;
}
const ankunft = (o, von) => o.stoss ? plus(o, mal(eins(vor(o, von)), Math.max(o.an || 0, o.stoss))) : o;
const springbar = o => !o.boden && ['station', 'stadt', 'planet', 'mond', 'punkt', 'asteroid'].includes(o.art);
// Außenposten liegen in der Karte fest, der Himmelskörper dreht sich aber. phase: Winkel zwischen Karte und Spiel, einmal je Himmelskörper gemessen
const postenAuf = (k, K) => { const i = k.orte.indexOf(K), l = k.orte.filter(o => o.boden && (o.mond >= 0 ? o.mond : o.planet) === i); return l.filter(o => l.filter(p => p.name === o.name).length === 1); };
const kartenLage = (K, o) => { const v = vor(K, o), d = lang(v); return { b: Math.asin(v.z / d), l: Math.atan2(v.y, v.x), h: d - K.r }; };
function weltPunkt(K, lage, t, stunden) { const l = lage.l + spinn(stunden, t), d = K.r + lage.h; return { x: K.x + d * Math.cos(lage.b) * Math.cos(l), y: K.y + d * Math.cos(lage.b) * Math.sin(l), z: K.z + d * Math.sin(lage.b) }; }
const postenJetzt = (K, o, phase, t, stunden) => { const a = kartenLage(K, o); return weltPunkt(K, { ...a, l: a.l + phase }, t, stunden); };
// fest: gemessene Lage direkt am Posten. Die Breite dreht sich nicht mit und muss deshalb passen, sonst null
function misstPhase(K, o, fest) { const a = kartenLage(K, o); return Math.abs(a.b - fest.b) * K.r < 0.004 ? fest.l - a.l : null; }
const POSTEN_AN = 0.02;   // Ankunft etwa 20 km vor dem Außenposten, aus den Spieldaten
const UMWEG = 300;   // Aufschlag, wenn der letzte Sprung von einer weit entfernten Station kommen soll: kostet viel Treibstoff
const ABBRUCH = 400;   // Aufschlag in Sekunden, damit ein Sprung mit Abbruch nur bei echtem Gewinn vorgeschlagen wird
// Günstigste Wege innerhalb eines Systems, von start zu jedem Sprungpunkt
function netz(orte, start) {
  const koerper = orte.filter(o => o.stoss), n = orte.filter(springbar).map(o => ({ o, zeit: Infinity, pos: null, von: null, steig: false, fertig: false }));
  const am = koerper.find(k => lang(vor(k, start)) < k.stoss * 2), wurzel = { o: null, zeit: 0, pos: start, von: null };
  const weite = q => { for (const z of n) if (!z.fertig && z !== q) {
    const d = lang(vor(q.pos, z.o)); if (d < 0.1 || (z.o.stoss && d < z.o.stoss * 1.5)) continue;
    const s = sperre(koerper, q.pos, z.o, z.o), steig = !!s && !q.o && s === am && !sperre(koerper.filter(k => k !== am), q.pos, z.o, z.o); if (s && !steig) continue;
    const zeit = q.zeit + RUESTEN + d / SPRUNG + (steig ? 150 : 0) + (z.o.art === 'punkt' ? 5 : 0); if (zeit < z.zeit) Object.assign(z, { zeit, pos: ankunft(z.o, q.pos), von: q, steig, weit: d });
  } };
  for (let q = wurzel; q;) { q.fertig = true; weite(q); q = n.filter(z => !z.fertig && z.zeit < Infinity).reduce((a, z) => !a || z.zeit < a.zeit ? z : a, null); }
  return { knoten: n, wurzel, koerper };
}
const spruenge = z => { const l = []; for (; z?.o; z = z.von) l.unshift({ art: 'sprung', name: z.o.name, weit: z.weit, steig: z.steig }); return l; };
// Ganze Route: { zeit, schritte: [sprung | tor | flug] }. ziel: gemerkter Punkt, z: seine Lage jetzt
// t: Zeitpunkt, dreh: { phase, stunden } des Himmelskörpers, falls gemessen
function route(k, ich, ziel, z, besucht = [], t = 0, dreh = null) {
  const orte = k.orte.filter(o => o.sys === ich.sys), w = netz(orte, ich); let best = null; const nimm = (zeit, schritte) => { if (Number.isFinite(zeit) && (!best || zeit < best.zeit)) best = { zeit, schritte }; };
  if (ich.sys !== ziel.sys) {
    for (const [i, j] of k.tore) for (const [hin, raus] of [[i, j], [j, i]]) { const a = k.orte[hin], b = k.orte[raus]; if (a.sys !== ich.sys || besucht.includes(b.sys)) continue;
      const n = w.knoten.find(x => x.o === a), da = lang(vor(ich, a)) < 0.1; if (!da && !(n?.zeit < Infinity)) continue; const r = route(k, { x: b.x, y: b.y, z: b.z, sys: b.sys }, ziel, z, [...besucht, ich.sys], t, dreh); if (r) nimm((da ? 0 : n.zeit) + 180 + r.zeit, [...(da ? [] : spruenge(n)), { art: 'tor', name: a.name, sys: b.sys }, ...r.schritte]); }
    return best;
  }
  const alle = [w.wurzel, ...w.knoten.filter(n => n.zeit < Infinity)];
  if (ziel.boden) {
    const K = orte.find(o => o.r && o.name === ziel.koerper); if (!K) return null; const rs = vor(K, z), bg = p => winkel(vor(K, p), rs) / GRAD * K.r;
    if (lang(vor(K, ich)) < K.r * 2) { const weit = bg(ich); nimm(weit / TEMPO, [{ art: 'flug', weit }]); }
    // Man kommt auf der Seite an, von der man springt. Deshalb zählt, von wo aus der letzte Sprung geht.
    for (const a of alle) { if (a.o === K) continue; const d = lang(vor(a.pos, K)); if (d < K.r * 2 || sperre(w.koerper, a.pos, K, K)) continue; const weit = bg(a.pos); nimm(a.zeit + RUESTEN + d / SPRUNG + (a.o && d > 2000 ? UMWEG : 0) + weit / TEMPO, [...spruenge(a), { art: 'sprung', name: K.name, weit: d, seite: a.o?.name }, { art: 'flug', weit }]); }
    // Andere Seite des Himmelskörpers: ein kurzes Stück in passende Richtung springen, abbrechen und zurück. Spart den Umweg über weit entfernte Stationen
    // Von weit weg geht es zuerst direkt zum Himmelskörper, dann das kurze Stück
    const kn = w.knoten.find(n => n.o === K), an = lang(vor(K, ich)) < 2000 ? { pos: ich, zeit: 0, davor: [] } : kn?.zeit < Infinity ? { pos: kn.pos, zeit: kn.zeit, davor: spruenge(kn) } : null;
    if (an) for (const o of orte.filter(springbar)) { if (o === K) continue; const v = vor(an.pos, o), d = lang(v), ri = eins(v), D = lang(vor(K, an.pos)); if (d < 80) continue;
      const s = sperre(w.koerper, an.pos, o, o), steig = s === K && D < K.stoss * 2 && !sperre(w.koerper.filter(k => k !== K), an.pos, o, o); if (s && !steig) continue;
      for (const f of [2, 4, 8]) { const ab = Math.ceil(Math.max(40, D * f) / 10) * 10; if (ab > d / 2) break; const q = plus(an.pos, mal(ri, ab)); if (sperre(w.koerper, q, K, K)) continue; const weit = bg(q);
        nimm(an.zeit + RUESTEN * 2 + ABBRUCH + ab / 5 + (steig ? 150 : 0) + weit / TEMPO, [...an.davor, { art: 'sprung', name: o.name, weit: d, steig, ab }, { art: 'sprung', name: K.name, weit: lang(vor(q, K)), seite: 'dort' }, { art: 'flug', weit }]); } }
    // Außenposten: nur wenn von dort, wo man abspringt, die Sicht frei ist
    if (dreh) for (const o of postenAuf(k, K)) { const q = postenJetzt(K, o, dreh.phase, t, dreh.stunden), weit = bg(q), lot = eins(vor(K, q)); if (weit > K.r) continue;
      for (const a of alle) { const v = vor(q, a.pos), d = lang(v), frei = punktP(eins(v), lot) > 0.05 && !sperre(w.koerper, a.pos, q, K); if (d < 0.05) continue;
        const nahe = !a.o && lang(vor(K, ich)) < K.r * 2, steig = nahe && !frei && winkel(vor(K, ich), lot) < 60; if (!frei && !steig) continue;
        nimm(a.zeit + RUESTEN + d / SPRUNG + (steig ? 200 : 0) + (weit + POSTEN_AN) / TEMPO, [...spruenge(a), { art: 'sprung', name: o.name, bei: K.name, weit: d, steig }, { art: 'flug', weit }]); } }
  } else for (const a of alle) { const weit = lang(vor(a.pos, z)); nimm(a.zeit + weit / TEMPO, [...spruenge(a), { art: 'flug', weit }]); }
  return best;
}
// Liegt ein Ziel weitab, kann man einen Sprung daran vorbei abbrechen: beste Linie zwischen zwei Sprungpunkten
function abbruch(orte, sys, z) {
  const n = orte.filter(o => o.sys === sys && springbar(o)), k = orte.filter(o => o.sys === sys && o.stoss); let best = null;
  for (const a of n) for (const b of n) { if (a === b) continue; const v = vor(a, b), l = lang(v), f = punktP(vor(a, z), v) / (l * l); if (f < 0.02 || f > 0.98) continue; const ab = lang(vor(plus(a, mal(v, f)), z)); if ((!best || ab < best.ab) && !sperre(k.filter(x => x !== a), a, b, b)) best = { von: a.name, nach: b.name, ab, rest: l * (1 - f) }; }
  return best;
}
// Position nach einem Sprung. rest: letzte gemeldete Reststrecke in Mm, groß bei Abbruch
// posten: [{ name, x, y, z }] mit ihrer Lage jetzt
function nachSprung(orte, sys, ziel, von, rest, posten = []) {
  const n = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ''), q = n(ziel || ''); if (!q) return null; const po = posten.filter(p => n(p.name) === q); if (po.length === 1 && von && von.sys === sys && !(Number.isFinite(rest) && rest > 2)) { const p = po[0]; return { name: p.name, p: plus(p, mal(eins(vor(p, von)), Math.min(POSTEN_AN, lang(vor(p, von))))), pm: 0.01 }; } const im = orte.filter(o => o.sys === sys && springbar(o)), o = im.find(o => n(o.name) === q) || (q.length > 4 && im.filter(o => n(o.name).startsWith(q)).length === 1 && im.find(o => n(o.name).startsWith(q))); if (!o) return null;
  const weit = von && von.sys === sys ? lang(vor(von, o)) : 0, frueh = Number.isFinite(rest) && weit && rest > Math.max(2, weit * 0.05); if (!weit && o.stoss) return null;   // ohne Startpunkt ist die Ankunftsseite unbekannt
  if (frueh) return rest < weit ? { name: o.name, p: plus(o, mal(eins(vor(o, von)), rest)), pm: Math.max(0.05, rest * 0.02) } : null;
  const p = weit ? ankunft(o, von) : o; return { name: o.name, p: { x: p.x + (o.stoss ? 0 : 1e-4), y: p.y, z: p.z }, pm: 0.01 };
}
// Wo liegt ein Ziel im Blickfeld? dir: Neigung, Rollen, Drehung aus der Anzeige des Spiels, v: Richtung zum Ziel.
// Gibt { grad, seite, hoch }: Winkel neben der Mitte und die Richtung dorthin als Einheitsvektor (rechts, oben)
function blickAuf(dir, v) {
  const [a, b, c] = dir.map(g => g / GRAD), sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sc = Math.sin(c), cc = Math.cos(c), z = eins(v);
  const vorn = punktP(z, { x: cc * sb * sa - sc * ca, y: sc * sb * sa + cc * ca, z: cb * sa }), rechts = punktP(z, { x: cc * cb, y: sc * cb, z: -sb }), oben = punktP(z, { x: cc * sb * ca + sc * sa, y: sc * sb * ca - cc * sa, z: cb * ca }), q = Math.hypot(rechts, oben);
  return { grad: Math.atan2(q, vorn) * GRAD, seite: q < 1e-6 ? 0 : rechts / q, hoch: q < 1e-6 ? 1 : oben / q };
}
// Drehwinkel eines Himmelskörpers aus einer Ablesung: root im System, zonen darunter, alles in Mm. Die Zeile des Planeten hat denselben Abstand zur Mitte und dieselbe Höhe über dem Äquator.
// Gibt { w, fest }: fest ist die Stelle, wie sie auf dem Planeten liegen bleibt
function messDrehung(K, root, zonen) {
  const v = vor(K, root), d = lang(v); if (d > K.r * 1.6) return null; const l = (zonen || []).filter(z => Math.abs(lang(z) - d) < 1e-4 && Math.abs(z.z - v.z) < 1e-4 && Math.hypot(z.x, z.y) > 0.01); if (l.length !== 1) return null;
  return { w: Math.atan2(v.y, v.x) - Math.atan2(l[0].y, l[0].x), fest: l[0] };
}
const drehUm = (v, w) => ({ x: v.x * Math.cos(w) - v.y * Math.sin(w), y: v.x * Math.sin(w) + v.y * Math.cos(w), z: v.z });
// Freie Sicht von a nach b am Himmelskörper vorbei? Bis 3 km Unterschied im Gelände zählt als frei
const sichtFrei = (K, a, b) => { const u = vor(K, a), v = vor(a, b), s = Math.max(0, Math.min(1, -punktP(u, v) / (punktP(v, v) || 1))); return lang(plus(u, mal(v, s))) > Math.min(lang(u), lang(vor(K, b))) - 0.003; };
// Lesefehler-Filter. Werte: { dir, p in Mm, t in ms }. 900 m/s Zuschlag, weil sich Planeten so schnell drehen. Was das Schiff nicht geschafft haben kann, zählt erst, wenn drei Lesungen nacheinander zusammenpassen
const SPRUNGLUFT = 3e-4;   // 300 m: so grob darf eine Lesung sein
function passtDazu(a, b, tempo) {
  const s = Math.max(0.05, Math.abs(b.t - a.t) / 1000); if (lang(vor(a.p, b.p)) > SPRUNGLUFT + (tempo * 1.5 + 900) * s / 1e6) return false;
  const [vorn, rechts] = [w => Math.cos(w.grad / GRAD), w => Math.sin(w.grad / GRAD) * w.seite].map(f => winkel(...[a, b].map(l => ({ x: f(blickAuf(l.dir, { x: 1, y: 0, z: 0 })), y: f(blickAuf(l.dir, { x: 0, y: 1, z: 0 })), z: f(blickAuf(l.dir, { x: 0, y: 0, z: 1 })) })))); return Math.max(vorn, rechts) < 40 + 250 * s;
}
function siebe(z, neu, tempo, reist) {
  if (reist || (z.gut && passtDazu(z.gut, neu, tempo))) { z.gut = neu; z.wartet = []; return true; }
  const w = z.wartet.at(-1); z.wartet = w && neu.t - w.t < 1500 && passtDazu(w, neu, tempo) ? [...z.wartet, neu] : [neu]; if (z.wartet.length < 3) return false;
  z.gut = neu; z.wartet = []; z.neu = true; return true;
}
// Flugrichtung und Tempo in m/s aus den Positionen der letzten zwei Sekunden (Ausgleichsgerade). null, solange es zu wenige sind oder das Schiff steht
function flugAus(spur) {
  const s = spur.filter(e => spur.at(-1).t - e.t <= 2000), n = s.length; if (n < 4 || s[n - 1].t - s[0].t < 800) return null; const tm = s.reduce((a, e) => a + e.t, 0) / n, q = s.reduce((a, e) => a + (e.t - tm) ** 2, 0), v = {};
  for (const k of ['x', 'y', 'z']) v[k] = s.reduce((a, e) => a + (e.t - tm) * ((e.fest || e.p)[k] - (s[0].fest || s[0].p)[k]), 0) / q * 1e9; const tempo = lang(v); return tempo < 15 || tempo > 5000 ? null : { v, tempo };
}
// Muss gebremst werden? weit in m, zu: Annäherung in m/s, kraft in m/s², an: Hinweis steht schon. Gibt { jetzt, in: Sekunden bis dahin }
function bremsPlan(weit, zu, kraft, an) {
  if (!(zu > 20)) return { jetzt: false, in: Infinity }; const weg = zu * zu / (2 * kraft) + zu * 2; return { jetzt: weg >= weit * (an ? 0.8 : 1), in: Math.max(0, (weit - weg) / zu) };
}
// Anhaltende Bremskraft aus den letzten Tempowerten [{ t, v }] in m/s². Ein einzelner Ruck (Aufprall) zählt nicht
function bremsKraft(werte) {
  const e = werte.at(-1), s = werte.filter(w => e.t - w.t <= 2000), a = s[0]; if (s.length < 5 || e.t - a.t < 1400 || a.v > 2000) return 0; const mitte = s[s.length >> 1], ab = a.v - e.v, k = ab / (e.t - a.t) * 1000;
  return k > 3 && k < 150 && a.v - mitte.v > ab * 0.25 && mitte.v - e.v > ab * 0.25 ? k : 0;
}
// Angekommen? weit in m, tempo in m/s. Erst nach fünf ruhigen Sekunden im Umkreis von 100 m und nur, wenn man vorher weiter weg war. s merkt sich den Verlauf
function angekommen(s, weit, tempo, t) {
  if (weit > 150) s.weg = true; if (!s.weg || weit > 100 || tempo > 30) { s.seit = 0; return false; } if (!s.seit || t - s.t > 3000) s.seit = t; s.t = t; return t - s.seit >= 5000;
}
if (typeof module !== 'undefined') module.exports = { angekommen, messDrehung, drehUm, sichtFrei, siebe, flugAus, bremsPlan, bremsKraft, blickAuf, postenAuf, postenJetzt, misstPhase, weltPunkt, nachSprung, festeLage, bogen, weiter, sperre, route, abbruch, wende, spinn };

// ---- Position ohne neues Eintippen: mitrechnen im Flug, nach einem Sprung und an Stationen
let kopplung = null, fixVorher = null, laufKurs = null, probe = null, sprungLauf = null, stationZuletzt = null, erneuert = 0;
const koerperVon = p => sternkarte?.orte.find(o => o.r && o.sys === p.sys && o.name === p.koerper);
const flugWerte = () => m?.fahrzeug?.zustand?.flug?.werte;
// Wie genau ist die Position gerade? In Mm: Grundfehler plus drei Hundertstel der geflogenen Strecke
const ungenau = () => (standort?.pm || 0) + (kopplung?.weg || 0) * 0.03;
// Neuer Standort: Rechnung neu aufsetzen. Nur echte Eingaben prüfen, ob der Kompass vorher richtig lag
function neuerStandort(p) {
  const k = koerperVon(p), h = DREHUNG[p.koerper], alt = p.geschaetzt ? null : fixVorher; laufKurs = null;
  if (p.genau && k && h && p.hoehe < k.r) {
    const lage = festeLage(k, p, p.t, h);
    if (alt?.lage && alt.koerper === p.koerper) { const echt = bogen(k.r, alt.lage, lage); if (echt.weit > 2e-5 && p.t - alt.t < 15 * 60000) laufKurs = echt.kurs;
      if (kopplung && !kopplung.pause && kopplung.ab === alt.t && kopplung.weg > 5e-4) { const gedacht = bogen(k.r, alt.lage, kopplung.lage); if (gedacht.weit > kopplung.weg * 0.7 && echt.weit > 2e-4) probe = { grad: Math.round(wende(echt.kurs - gedacht.kurs)) }; } }
    kopplung = { lage, k, h, weg: 0, t: Date.now(), pause: '', ab: p.t };
  } else kopplung = null;
  fixVorher = p.geschaetzt ? null : { ...p, lage: kopplung?.lage };
}
const drehungVon = K => { const stunden = DREHUNG[K?.name]; if (!stunden) return null; const p = eigenes.optionen?.phasen?.[K.sys + '|' + K.name] ?? ausMerkern(K, stunden); return Number.isFinite(p) ? { phase: p, stunden } : null; };
// Auch ein früher genau gemerkter Außenposten reicht zum Messen
function ausMerkern(K, stunden) { const l = postenAuf(sternkarte, K); for (const e of eigenes.merker) if (!e.fremd && e.pos?.genau && !e.pos.pm && e.pos.boden && e.pos.koerper === K.name) { const o = l.find(o => (e.ort || '').split(', ').some(x => ortNorm(x) === ortNorm(o.name))), p = o && misstPhase(K, o, festeLage(K, e.pos, e.pos.t, stunden)); if (p != null) return p; } }
const merkPhase = (K, p) => sichere('optionen', { ...eigenes.optionen, phasen: { ...eigenes.optionen?.phasen, [K.sys + '|' + K.name]: p } });
// Echte Eingabe direkt an einem Außenposten, den das Spiel als Ort meldet
function missPosten(p) { const K = koerperVon(p), h = DREHUNG[p.koerper], o = sternkarte.orte[hier()]; if (!K || !h || !p.genau || !p.boden || !o?.boden || !postenAuf(sternkarte, K).includes(o)) return; const f = misstPhase(K, o, festeLage(K, p, p.t, h)); if (f != null) merkPhase(K, f); }
// Meldet das Spiel den Namen anders als die Karte: passende Außenposten nach der Breite zur Auswahl
const postenZurWahl = (K, p) => { const h = DREHUNG[K.name]; if (!h || !p.genau || p.geschaetzt || !p.boden || p.koerper !== K.name) return []; const f = festeLage(K, p, p.t, h); return postenAuf(sternkarte, K).map(o => [o, misstPhase(K, o, f)]).filter(x => x[1] != null).slice(0, 4); };
const alleMitPhase = sys => sternkarte.orte.filter(K => K.r && K.sys === sys).flatMap(K => { const d = drehungVon(K); return d ? postenAuf(sternkarte, K).map(o => ({ name: o.name, ...postenJetzt(K, o, d.phase, Date.now(), d.stunden) })) : []; });
// Wo bin ich jetzt? Am Himmelskörper mitgerechnet, sonst der letzte Standort
function jetztOrt() {
  if (!standort) return null; const c = kopplung; if (!c || c.pause) return standort; const t = Date.now(), l = c.lage.l + spinn(c.h, t), d = c.k.r + c.lage.h;
  return { ...standort, ...mitUmgebung({ x: c.k.x + d * Math.cos(c.lage.b) * Math.cos(l), y: c.k.y + d * Math.cos(c.lage.b) * Math.sin(l), z: c.k.z + d * Math.sin(c.lage.b) }, standort.sys), t, genau: true };
}
const mitUmgebung = (p, sys) => ({ ...p, ...umgebung(sternkarte.orte, p, sys) });
function schaetze(p, sys, pm, woher) { const t = Date.now(); standort = { ...mitUmgebung(p, sys), sicher: true, t, zeit: t, genau: true, geschaetzt: woher, pm }; neuerStandort(standort); zeichneWerkzeug(); }
// Sprung: das Spiel nennt Ziel und Reststrecke. Beim Ankommen steht damit die neue Position fest
function verfolgeSprung() {
  const q = m?.fahrzeug?.zustand?.quantum;
  if (q?.zustand === 4) { if (!sprungLauf) { const von = jetztOrt(); if (kopplung) kopplung.pause = 'sprung'; sprungLauf = { von, sys: von?.sys || gemeldetesSystem(), ziel: '', rest: Infinity, offen: true }; } if (q.ziel?.text) sprungLauf.ziel = q.ziel.text; if (Number.isFinite(q.reststrecke)) sprungLauf.rest = q.restzeit < 4 ? 0 : q.reststrecke / 1e6; return; }
  if (!sprungLauf) return; const s = sprungLauf; sprungLauf = null; const a = nachSprung(sternkarte.orte, s.sys, s.ziel, s.von, s.rest, alleMitPhase(s.sys));
  if (a) schaetze(a.p, s.sys, a.pm, 'Sprung zu ' + a.name); else if (standort) { standort = { ...standort, zeit: 0, verloren: true }; zeichneWerkzeug(); }
}
// Station: Das Spiel meldet den Ortsnamen. Zählt nur beim Ankommen und wenn der bisherige Standort weit weg liegt
function verfolgeStation() {
  const i = hier(), o = sternkarte.orte[i], da = o && o.art === 'station' && !o.boden ? i : null; if (da === stationZuletzt) return; stationZuletzt = da;
  if (da != null && (!standort || standort.verloren || standort.sys !== o.sys || punktAbstand(jetztOrt(), o) > 0.1)) schaetze({ x: o.x + 1e-4, y: o.y, z: o.z }, o.sys, 0.005, o.name);
}
// Bei jeder Meldung des Spiels
function kopple() {
  if (!sternkarte) { ladeKarte(); return; } if (!sternkarte.orte?.length) return; verfolgeSprung();
  if (zielId && !hoertNicht && hoertBis - Date.now() < 5 * 60000 && Date.now() - erneuert > 60000) { erneuert = Date.now(); Quelle.standort(); }   // solange ein Ziel läuft, bleibt das Mithören an
  if (!sprungLauf) verfolgeStation();
  const c = kopplung, w = flugWerte(); if (!c) return; const jetzt = Date.now(), dt = (jetzt - c.t) / 1000; c.t = jetzt; if (c.pause || !w) return;
  if (dt > 30) { if (w.tempo > 5) c.pause = 'luecke'; return; }
  if (kursDa() == null && w.tempo > 5) { c.pause = 'luecke'; return; }   // ohne laufenden Kurs lässt sich nicht mitrechnen
  const weit = Math.sqrt(Math.max(0, w.tempo ** 2 - (w.steigen || 0) ** 2)) * dt / 1e6; if (Number.isFinite(weit) && Number.isFinite(w.kurs) && weit > 0) { c.lage = weiter(c.k.r, c.lage, weit, w.kurs); c.weg += weit; }
  if (Number.isFinite(w.hoehe)) c.lage = { ...c.lage, h: w.hoehe / 1e6 };
}
// Stelle zum Merken: frisch eingegeben oder gut genug mitgerechnet, sonst null
function merkStelle() {
  if (!standort || standort.verloren) return null; const c = kopplung, pm = ungenau(); if (pm > 0.001) return null;
  if (c) return c.pause ? null : c.weg < 2e-5 && !standort.geschaetzt ? (standort.genau ? standort : null) : { ...jetztOrt(), pm };
  return standort.geschaetzt ? null : standortFrisch();
}

// ---- Anzeige
const sv = (art, a, kinder = []) => svgEl(art, a, kinder), svText = (t, a) => { const e = svgEl('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', ...a }); e.textContent = t; return e; };
let kompassTeile = null;
const schrittText = (s, i, alle) => s.art === 'tor' ? `Flieg bei ${s.name} durch das Sprungtor nach ${s.sys}.` : s.art === 'flug' ? `Flieg das letzte Stück selbst, etwa ${meter(s.weit)}.` : s.ab ? `${s.steig ? 'Steig ins All, bis der Weg frei ist, dann spring' : 'Spring'} in Richtung ${s.name}, aber nicht bis dorthin: Brich nach etwa ${zahl(s.ab * 1000)} km ab. Etwas später ist auch gut.` : `${s.steig ? 'Steig ins All, bis der Weg frei ist, dann spring' : 'Spring'} zu ${s.name}${s.bei ? ` auf ${s.bei}` : ''}, ${meter(s.weit)}.` + (s.seite && i ? ` Von ${s.seite === 'dort' ? 'dort' : s.seite} aus kommst du auf der richtigen Seite an.` : '');
const zielRoute = (p, z) => { const K = koerperVon(z); return route(sternkarte, p, z, punktZurZeit(z, K, p.t), [], p.t, z.boden ? drehungVon(K) : null); };
// Ziel im Kopf der Seite: Route und immer die Live-Rose
function zielBlock(e) {
  kompassTeile = allTeile = null; const z = e.pos, p = standort, ende = knopf('Ziel beenden', () => steuereAn(''), 'leicht'), kopf = el('h2', 'Ziel: ' + e.name), fuss = [e.notiz && el('p', e.notiz), el('p', punktText(z) + (e.ort ? ' · ' + e.ort : ''), 'leise'), ende];
  const nur = t => el('div', [kopf, el('p', t, 'ansage'), allBlock(null), ...fuss], 'ziel'); if (!p || p.verloren) return nur(p ? 'Diesen Sprung konnte ich nicht zuordnen. Gib einmal /showlocation ein.' : 'Gib einmal /showlocation im Spielchat ein, dann geht es los. An einer Station oder nach dem nächsten Sprung geht es auch von selbst.');
  const f = p.sys === z.sys ? fuehrung(sternkarte.orte, p, z) : {}; if (f.grund === 'uhrzeit') return nur('Gib /showlocation jetzt neu ein. Am Boden zählt der genaue Augenblick.');
  if (z.boden && !(z.genau && DREHUNG[z.koerper]) && e.fremd) {   // eingelesen ohne Uhrzeit: wenigstens bis zum Himmelskörper führen
    const B = koerperVon(z), hin = p.koerper === B.name && p.hoehe < B.r ? [] : (route(sternkarte, p, { sys: z.sys, boden: false }, plus(B, { x: 0, y: 0, z: B.an || B.stoss }))?.schritte || []).filter(s => s.art !== 'flug');
    return el('div', [kopf, el('p', hin.length ? schrittText(hin[0], 0) : `Du bist bei ${B.name}.`, 'ansage'), allBlock(null), hin.length > 1 && el('ol', hin.map((s, i) => el('li', schrittText(s, i), i ? '' : 'an')), 'route'), el('p', (z.genau ? `Für ${B.name} ist die Drehzeit unbekannt.` : 'Im Code steht keine Uhrzeit.') + ` Weil sich ${B.name} dreht, ist nur die Breite sicher: ${zahl(Math.abs(z.breite), 2)}° ${z.breite < 0 ? 'Süd' : 'Nord'}. Die genaue Stelle kann ich nicht ansteuern.`), z.hoehe < -0.005 && el('p', `Nach deiner Karte liegt der Punkt ${meter(-z.hoehe)} unter der Oberfläche. Die Koordinaten stimmen vermutlich nicht.`), ...fuss].filter(Boolean), 'ziel');
  }
  if (z.boden && !(z.genau && DREHUNG[z.koerper])) return nur(DREHUNG[z.koerper] ? 'Diese Stelle wurde ohne genaue Uhrzeit gemerkt und lässt sich nicht ansteuern. Merk sie dir beim nächsten Besuch neu.' : `Für ${z.koerper} ist die Drehzeit unbekannt. Ansteuern geht dort am Boden nicht.`);
  const K = koerperVon(z), jetzt = punktZurZeit(z, K, p.t), dreh = z.boden ? drehungVon(K) : null, r = zielRoute(p, z); if (!r) return nur('Dorthin ist auf der Karte kein Sprungweg bekannt.');
  const springt = r.schritte.length > 1, letzter = r.schritte.at(-1), teile = [kopf];
  if (springt) teile.push(el('p', schrittText(r.schritte[0], 0), 'ansage'), allBlock(null), el('ol', r.schritte.map((s, i) => el('li', schrittText(s, i), i ? '' : 'an')), 'route'), el('p', 'Die Route rückt nach jedem Sprung von selbst weiter, du musst nichts eintippen.', 'leise'));
  else if (z.boden) { const k = liveRose(), weit = el('p', '', 'zielweit'), drehung = el('p', '', 'ansage'), info = el('p', '', 'leise'), stand = el('p', '', 'leise'); kompassTeile = { k, weit, dreh: drehung, info, stand, z: festeLage(K, z, z.t, DREHUNG[z.koerper]), K, koerper: z.koerper }; teile.push(el('div', [k.s, el('div', [weit, drehung, info, stand])], 'rose')); }
  else teile.push(allBlock(letzter.weit, letzter.weit < 3e-4));
  if (z.boden && !dreh && postenAuf(sternkarte, K).length) { const wahl = postenZurWahl(K, p); teile.push(el('p', `Die Außenposten auf ${K.name} kann ich noch nicht einplanen. Gib einmal direkt an einem davon /showlocation ein, danach klappt es dort immer.`, 'leise')); if (wahl.length) teile.push(el('div', [el('p', 'Stehst du gerade an einem? Dann tippe ihn an:'), ...wahl.map(([o, f]) => knopf(o.name, () => merkPhase(K, f), 'leicht'))], 'startzeile')); }
  if (!z.boden && letzter.weit > 2) { const a = abbruch(sternkarte.orte, z.sys, jetzt); teile.push(el('p', `Das Ziel liegt weit weg von jedem Sprungpunkt.` + (a && a.ab < letzter.weit / 3 ? ` Näher kommst du so: Spring von ${a.von} nach ${a.nach} und brich ab, wenn noch ${meter(a.rest)} fehlen. Das trifft nur grob, dann /showlocation eingeben.` : ' Zum Fliegen ist das sehr weit.'), 'leise')); }
  setTimeout(zeichneKompass); return el('div', [...teile, ...fuss], 'ziel');
}
function zeichneKompass() {
  const t = kompassTeile, c = kopplung; if (!t || !t.k.s.isConnected) return; const w = flugWerte(), setz = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  if (!c || c.k !== t.K) { t.k.stell(kursIst ?? 0, null); return setz(t.dreh, 'Gib /showlocation neu ein.'); }
  const g = bogen(t.K.r, c.lage, t.z), schiff = w && kursDa() != null ? kursIst ?? w.kurs : null, nase = schiff ?? laufKurs ?? 0, d = wende(g.kurs - nase), nah = g.weit < 1.5e-4 && ungenau() < 3e-4, himmel = HIMMEL[Math.round(g.kurs / 45) % 8]; t.k.stell(nase, nah ? null : g.kurs);
  setz(t.weit, meter(g.weit)); t.weit.classList.toggle('alt', !!c.pause); const seite = Math.abs(d) < 5 ? 'Geradeaus' : Math.abs(d) > 165 ? 'Umdrehen' : `${zahl(Math.abs(d))}° nach ${d > 0 ? 'rechts' : 'links'}`;
  setz(t.dreh, c.pause === 'sprung' ? 'Du springst gerade …' : c.pause ? 'Verbindung war weg: /showlocation neu eingeben.' : nah ? 'Du bist da. Sieh dich um.' : schiff == null && laufKurs == null ? `Geh nach ${himmel}` : seite);
  setz(t.info, `Zielkurs ${zahl(g.kurs)}° (${himmel})` + (schiff != null ? `, dein Kurs ${zahl(schiff)}°` : laufKurs != null ? '. Gerechnet ab deiner letzten Laufrichtung.' : '. Oben ist Norden. Geh ein Stück geradeaus und gib /showlocation neu ein, dann zeigt der Pfeil ab deiner Laufrichtung.'));
  const pm = ungenau(), tippe = pm > 3e-4 && g.weit < pm * 2.5; t.stand.classList.toggle('jetzt', tippe); setz(t.stand, (tippe ? 'Gleich da: Gib jetzt einmal /showlocation ein, dann zeigt der Pfeil genau hin.' : pm > 3e-5 ? `Mitgerechnet, auf etwa ${meter(pm)} genau. Du musst gerade nichts eintippen.` : 'Position ist genau.') + (probe ? Math.abs(probe.grad) < 15 ? ' Kompass geprüft, er passt.' : ` Achtung: Der Kompass wich zuletzt ${Math.abs(probe.grad)}° ab.` : ''));
}
