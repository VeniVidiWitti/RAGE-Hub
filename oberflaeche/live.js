// Live-Kompass: Band über den Flugseiten und große Rose im Reiter „Kompass“. Zeigt den Kurs, den das Spiel im Schiff etwa 20-mal je Sekunde meldet.
// Zwischen zwei Werten wird weich nachgeführt. Zu Fuß meldet das Spiel keine Richtung.
'use strict';
const LIVE_SEITEN = ['cockpit', 'flug', 'karte', 'merker'], ROSE_NAMEN = { 0: 'N', 45: 'NO', 90: 'O', 135: 'SO', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
let kursSoll = null, kursIst = null, kursZeit = 0, kursGemalt = null, liveBild = 0, rose = null;
const gradText = g => String(Math.round(wende(g) + 360) % 360).padStart(3, '0') + '°', richtung = g => HIMMEL[Math.round((wende(g) + 360) / 45) % 8];
// Ein Durchlauf der Skala ist doppelt gezeichnet, dann reicht zum Bewegen ein einziges Verschieben
function liveBand() {
  const px = 9, skala = sv('g', {}); for (let g = -90; g <= 450; g += 5) { const r = (g + 360) % 360, n = ROSE_NAMEN[r], zehn = g % 15 === 0; skala.append(sv('line', { x1: g * px, y1: 62, x2: g * px, y2: n ? 34 : zehn ? 44 : 53, class: n ? 'haupt' : 'strich' })); if (n || zehn) skala.append(svText(n || String(r).padStart(3, '0'), { x: g * px, y: n ? 17 : 27, class: n ? r ? 'gross' : 'gross nord' : 'klein' })); }
  const ziel = sv('path', { d: 'M0 66 l-15 24 h30 Z', class: 'pfeil' }), links = sv('path', { d: 'M-588 78 l24 -14 v28 Z', class: 'pfeil' }), rechts = sv('path', { d: 'M588 78 l-24 -14 v28 Z', class: 'pfeil' });
  const s = sv('svg', { viewBox: '-600 0 1200 65', role: 'img', 'aria-label': 'Kompassband' }, [skala, sv('path', { d: 'M0 62 l-12 -20 h24 Z', class: 'nase' }), sv('line', { x1: -600, y1: 62, x2: 600, y2: 62, class: 'strich' }), ziel, links, rechts]);
  return { s, stell(k, z) { skala.setAttribute('transform', `translate(${(-k * px).toFixed(1)} 0)`); s.setAttribute('viewBox', z == null && !zielId ? '-600 0 1200 65' : '-600 0 1200 94'); const d = z == null ? null : wende(z - k), da = d != null && Math.abs(d) <= 63; ziel.style.display = da ? '' : 'none'; if (da) ziel.setAttribute('transform', `translate(${(d * px).toFixed(1)} 0)`); links.style.display = d < -63 ? '' : 'none'; rechts.style.display = d > 63 ? '' : 'none'; } };
}
function liveRose() {
  const ring = sv('g', {}, [sv('circle', { cx: 0, cy: 0, r: 190, class: 'rand' })]), schrift = [];
  for (let g = 0; g < 360; g += 5) { const n = ROSE_NAMEN[g], b = g % 30 === 0; ring.append(sv('line', { x1: 0, y1: -190, x2: 0, y2: n ? -164 : b ? -170 : -180, transform: `rotate(${g})`, class: n ? 'haupt' : 'strich' })); if (n || b) { const t = svText(n || String(g), { class: n ? g ? n.length > 1 ? 'mittel' : 'gross' : 'gross nord' : 'klein' }); ring.append(t); schrift.push([t, g]); } }
  const ziel = sv('g', {}, [sv('path', { d: 'M0 -128 L16 -92 H-16 Z', class: 'pfeil' }), sv('line', { x1: 0, y1: -92, x2: 0, y2: -48, class: 'zielstrich' })]), s = sv('svg', { viewBox: '-215 -225 430 430', role: 'img', 'aria-label': 'Kompassrose' }, [ring, ziel, sv('path', { d: 'M0 -196 l-13 -24 h26 Z', class: 'nase' }), sv('path', { d: 'M0 -36 L20 26 L0 14 L-20 26 Z', class: 'schiff' })]);
  return { s, stell(k, z) { ring.setAttribute('transform', `rotate(${(-k).toFixed(2)})`); for (const [t, g] of schrift) t.setAttribute('transform', `rotate(${g}) translate(0 -146) rotate(${(k - g).toFixed(2)})`); ziel.style.display = z == null ? 'none' : ''; if (z != null) ziel.setAttribute('transform', `rotate(${(z - k).toFixed(2)})`); } };
}
const band = liveBand(); $('live').prepend(band.s); $('live-kennsatz').addEventListener('click', () => waehle('cockpit')); $('ziel-ende').addEventListener('click', () => { steuereAn(''); melde('Ziel beendet'); });
// ---- Freies All: Dort bleibt der Kurs des Spiels stehen. Blickrichtung und Position liest R.A.G.E. Hub am PC von der Anzeige „r_DisplayInfo 2“ ab.
let allTeile = null, allMerk = { was: '', wert: null }, blick = null, blickGrund = '', blickGrundZeit = 0, blickFragt = 0, blickStand = 0;
let sieb = { gut: null, wartet: [] }, spur = [], tempi = [], bremst = false, bremsWerte = {}; try { bremsWerte = JSON.parse(localStorage.getItem('bremsen')) || {}; } catch { /* dann neu lernen */ }
const reistGerade = () => m?.fahrzeug?.zustand?.quantum?.zustand === 4;
// Merkt sich je Schiff, wie stark es bremsen kann. Bis dahin vorsichtig angenommen: 15 m/s²
function lerneBremse() {
  const v = flugWerte()?.tempo, s = m?.fahrzeug?.zustand?.klasse; if (reistGerade() || !Number.isFinite(v) || !s) { tempi = []; return; } if (tempi.at(-1)?.s !== s) tempi = []; tempi.push({ t: Date.now(), v, s }); if (tempi.length > 40) tempi.shift();
  const k = bremsKraft(tempi); if (k > (bremsWerte[s] || 0) * 1.05) { bremsWerte[s] = k; try { localStorage.setItem('bremsen', JSON.stringify(bremsWerte)); } catch { /* gilt dann nur bis zum Neuladen */ } }
}
const kannBremsen = () => { const k = bremsWerte[m?.fahrzeug?.zustand?.klasse]; return k ? Math.max(4, k * 0.7) : 15; };
// Der Live-Pfeil liest den Bildschirm ab. Ab Werk aus, siehe pfeilWahl() in werkzeuge.js
const pfeilAn = () => eigenes.optionen?.pfeil === true;
const imAll = () => { const w = flugWerte(); return !!w && kursDa() == null; };
const blickFrisch = () => blick && Date.now() - blick.zeit < 2500 ? blick : null;
function nimmBlick(b) {
  if (b.grund) { if (!['anzeige', 'unlesbar'].includes(b.grund) || !blickFrisch()) { blickGrund = b.grund; blickGrundZeit = Date.now(); if (!blickFrisch()) zeichneLive(); } return; }
  const n = { dir: b.dir, p: { x: b.p.x / 1e6, y: b.p.y / 1e6, z: b.p.z / 1e6 }, t: b.t }, reist = reistGerade(); if (!siebe(sieb, n, flugWerte()?.tempo ?? 1500, reist)) { zeichneLive(); return; }
  const u = sternkarte && !b.grob && umgebung(sternkarte.orte, n.p, gemeldetesSystem()), K = u && koerperVon(u), g = K && messDrehung(K, n.p, (b.zonen || []).map(([x, y, z]) => ({ x: x / 1e6, y: y / 1e6, z: z / 1e6 })));
  if (g) { n.fest = g.fest; n.w = g.w; gemessen[u.sys + '|' + u.koerper] = { w: g.w, t: b.t }; } if (!!spur.at(-1)?.fest !== !!n.fest) spur = [];
  blick = { ...n, zeit: Date.now() }; blickGrund = ''; if (reist || sieb.neu) { spur = []; sieb.neu = false; } if (!reist && !b.grob) { spur.push(n); if (spur.length > 20) spur.shift(); } lerneBremse();
  // Die abgelesene Position ersetzt /showlocation: gleich am Anfang, nach größeren Strecken und Sprüngen
  if (zielMerker() && sternkarte && Date.now() - blickStand > 3000 && !tipptGerade() && (!standort || standort.verloren || standort.geschaetzt || (standort.fest && blick.fest ? lang(vor(standort.fest, blick.fest)) : lang(vor(standort, blick.p))) > (standort.boden || standort.hoehe < 0.5 ? 0.001 : 0.05))) { blickStand = Date.now(); nimmStandort({ ...b.p, t: b.t, fest: blick.fest }); }
  zeichneLive();
}
// Für „Hier merken“: liest die Anzeige kurz ab, auch ohne Ziel. Gibt den genauen Standort oder null
// rasch: gibt auf, sobald die Anzeige anderthalb Sekunden lang nicht zu sehen ist
async function leseHier(rasch = false) {
  if (!pfeilAn() || !sternkarte?.orte.length) return null; const ab = Date.now(), ohneZiel = !zielMerker(); if (ohneZiel) { sieb = { gut: null, wartet: [] }; spur = []; } blickGrund = ''; Quelle.blick(true); let fehlt = 0; while (Date.now() - ab < 6000 && !(blick?.zeit > ab) && !['vorne', 'groesse'].includes(blickGrund)) { if (blickGrund === 'anzeige') fehlt ||= Date.now(); else fehlt = 0; if (rasch && fehlt && Date.now() - fehlt > 1500) break; await new Promise(r => setTimeout(r, 100)); }
  if (ohneZiel) Quelle.blick(false); if (!(blick?.zeit > ab)) return null; nimmStandort({ x: blick.p.x * 1e6, y: blick.p.y * 1e6, z: blick.p.z * 1e6, t: blick.t, fest: blick.fest }); return standort;
}
// Ziel im All, vor einem Sprung der nächste Sprungpunkt
function allZiel() {
  const z = zielMerker()?.pos, p = standort; if (!z || !p || p.verloren || !sternkarte || (z.boden && !(z.genau && DREHUNG[z.koerper]))) return null; const was = [p.t, p.x, zielId].join('|');
  if (z.boden) { const b = blickFrisch(), K = b && koerperVon(z), o = K && punktZurZeit(z, K, b.t); if (o && lang(vor(K, b.p)) < K.r * 1.6 && sichtFrei(K, b.p, o)) { const v = vor(b.p, o); return { ort: z, name: '', boden: true, weit: lang(v), ...blickAuf(b.dir, v), ...driftZu(b, v) }; } }
  if (allMerk.was !== was) { const r = zielRoute(p, z), s = r?.schritte[0], o = r?.schritte.length > 1 && s.art === 'sprung' && !s.bei && sternkarte.orte.find(o => o.sys === p.sys && o.name === s.name); allMerk = { was, wert: o ? { ort: o, name: o.name, ab: s.ab } : r?.schritte.length === 1 && !z.boden ? { ort: z, name: '' } : null }; }
  const a = allMerk.wert; if (!a) return null; const b = blickFrisch(), v = vor(b ? b.p : p, a.ort); return { ...a, weit: lang(v), ...(b ? blickAuf(b.dir, v) : { grad: null }), ...(b && !a.name && driftZu(b, v)) };
}
// Wohin das Schiff wirklich fliegt, verglichen mit der Richtung zum Ziel. zu: Annäherung in m/s
function driftZu(b, v) {
  const f = spur.length && b.t - spur.at(-1).t < 1500 ? flugAus(spur) : null; if (!f) { bremst = false; return null; } if (b.fest) f.v = drehUm(f.v, b.w); const zu = punktP(f.v, eins(v)), plan = bremsPlan(lang(v) * 1e6, zu, kannBremsen(), bremst); bremst = plan.jetzt; return { flug: blickAuf(b.dir, f.v), neben: winkel(f.v, v), zu, bremse: plan };
}
// Kurs zum Ziel am Boden, nur auf demselben Himmelskörper
function liveZiel() {
  const z = zielMerker()?.pos, c = kopplung; if (!z?.boden || !z.genau || !c || c.pause || !sternkarte || koerperVon(z) !== c.k || !DREHUNG[z.koerper]) return null; return bogen(c.k.r, c.lage, festeLage(c.k, z, z.t, DREHUNG[z.koerper]));
}
function allBlock(weit, da) {
  const r = liveRose(), t = { rose: r, da, weit: el('p', weit == null ? '' : meter(weit), 'zielweit'), dreh: el('p', '', 'ansage'), stand: el('p', '', 'leise') }; allTeile = t; kursGemalt = null; setTimeout(zeichneLive);
  return el('div', [r.s, el('div', [t.weit, t.dreh, t.stand])], 'rose');
}
// Kreis wie der Blick aus dem Cockpit: Mitte ist, wohin du schaust, der Punkt ist das Ziel. Am Rand liegt das Ziel genau hinter dir.
function blickKreis() {
  const punkt = sv('g', { class: 'punkt' }, [sv('circle', { cx: 0, cy: 0, r: 15 })]), strich = sv('line', { x1: 0, y1: 0, x2: 0, y2: 0, class: 'weg' }), flug = sv('g', { class: 'flugring' }, [sv('circle', { cx: 0, cy: 0, r: 13 }), sv('path', { d: 'M-24 0 H-13 M13 0 H24 M0 -24 V-13' })]);
  const s = sv('svg', { viewBox: '-210 -210 420 420', role: 'img', 'aria-label': 'Ziel im Blickfeld' }, [sv('circle', { cx: 0, cy: 0, r: 200, class: 'rand' }), sv('circle', { cx: 0, cy: 0, r: 141, class: 'ring' }), sv('circle', { cx: 0, cy: 0, r: 30, class: 'mitte' }), sv('path', { d: 'M-200 0 H-34 M34 0 H200 M0 -200 V-34 M0 34 V200', class: 'kreuz' }), strich, punkt, flug]);
  const ort = a => { const r = 200 * Math.sqrt(a.grad / 180); return `translate(${(r * a.seite).toFixed(1)}px, ${(-r * a.hoch).toFixed(1)}px)`; };
  return { s, stell(a) { flug.style.display = a.flug ? '' : 'none'; if (a.flug) flug.style.transform = ort(a.flug); s.classList.toggle('bremsen', !!a.bremse?.jetzt); const r = 200 * Math.sqrt(a.grad / 180), x = (r * a.seite).toFixed(1), y = (-r * a.hoch).toFixed(1); punkt.style.transform = ort(a); strich.setAttribute('x2', x); strich.setAttribute('y2', y); s.classList.toggle('drauf', a.grad < 3); } };
}
const blickBand = blickKreis(); $('live-blick').append(blickBand.s); let blickSeite = null;
const setzText = (e, t) => { if (e.textContent !== t) e.textContent = t; };
function maleAll(k) {
  const t = allTeile; if (!t?.rose.s.isConnected) return; t.rose.s.classList.toggle('aus', k == null); t.rose.stell(k ?? 0, null); setzText(t.dreh, t.da ? 'Du bist da. Sieh dich um.' : k == null ? kursGrund() : `${gradText(k)} ${richtung(k)}`); setzText(t.stand, '');
}
// Ohne Gradzahlen: wohin die Nase muss
function drehWort(a) {
  if (a.weit < (a.boden ? 5e-5 : 5e-4)) return 'Du bist da. Sieh dich um.'; if (a.bremse?.jetzt) return 'JETZT BREMSEN'; if (a.name && a.grad < 3) return a.ab ? 'Genau drauf: Spring und brich früh ab' : 'Genau drauf, du kannst springen';
  if (a.bremse?.in < 10) return `Gleich bremsen, noch ${zahl(Math.ceil(a.bremse.in))} Sekunden`;
  if (a.grad < 3) {
    if (a.neben > 90) return 'Nase stimmt, aber du treibst noch weg. Gib Schub nach vorn';
    if (a.neben > 4 && a.neben * a.weit > 0.03) { const f = a.flug, w = [Math.abs(f.hoch) > 0.38 && (f.hoch > 0 ? 'oben' : 'unten'), Math.abs(f.seite) > 0.38 && (f.seite > 0 ? 'rechts' : 'links')].filter(Boolean).join(' und '); return `Nase stimmt, aber du treibst nach ${w} ab`; }
    const s = a.zu > 20 ? a.weit * 1e6 / a.zu : 0; return 'Genau drauf, flieg geradeaus' + (s && s < 36000 ? `, noch ${s < 90 ? zahl(s) + ' Sekunden' : s < 5400 ? zahl(s / 60) + ' Minuten' : zahl(s / 3600, 1) + ' Stunden'}` : '');
  }
  const w = [Math.abs(a.hoch) > 0.38 && (a.hoch > 0 ? 'hoch' : 'runter'), Math.abs(a.seite) > 0.38 && (a.seite > 0 ? 'nach rechts' : 'nach links')].filter(Boolean).join(' und '); return `${a.grad < 12 ? 'Fast. Nase noch etwas' : a.grad > 120 ? 'Es liegt hinter dir. Nase' : 'Nase'} ${w}`;
}
const blickHilfe = () => !pfeilAn() ? standort ? 'Entfernung von deinem letzten /showlocation. Eine Richtung im freien All zeigt nur der Live-Pfeil, er ist aus (Optionen).' : 'Gib im Spielchat /showlocation ein, dann steht hier die Entfernung.' : blickGrund === 'vorne' ? 'Klick einmal ins Spiel. Der Pfeil läuft nur, solange Star Citizen vorne ist.' : blickGrund === 'groesse' ? 'Der Pfeil braucht das Spiel im Vollbild mit 1440 Zeilen Höhe, zum Beispiel 2560 × 1440.' : blickGrund === 'unlesbar' ? 'Die Anzeige oben rechts ist an, aber der Hintergrund ist dort zu hell. Dreh dich etwas.' : blickGrund === 'anzeige' ? 'Ich kann die Anzeige oben rechts nicht lesen. Gib in der Spielkonsole r_DisplayInfo 2 ein. Steht sie schon da, dreh dich etwas, vielleicht ist der Hintergrund zu hell.' : 'Der Pfeil startet gleich …';
let ankunftLauf = { id: '' };
function pruefeAnkunft(a) {
  if (ankunftLauf.id !== zielId) ankunftLauf = { id: zielId }; if (!opt().ankunft || !zielId || !a || a.name || a.grad == null || reistGerade()) return;
  if (!angekommen(ankunftLauf, a.weit * 1e6, flugWerte()?.tempo || 0, Date.now())) return;
  const name = zielMerker()?.name || 'Ziel', t = 'Angekommen: ' + name; ankunftLauf = { id: '' }; setTimeout(() => { steuereAn(''); if (opt().warnen) warne(t); else melde(t + '. Der Merker bleibt gespeichert.'); });
}
function zeichneAll() {
  const a = allZiel(); pruefeAnkunft(a); const da = !!a && a.grad != null, tun = !a ? zielMerker() ? standort ? 'Folge der Route unter „Merker“.' : blickHilfe() : pfeilAn() ? 'Steuere unter „Merker“ ein Ziel an, dann zeigt dir hier ein Punkt den Weg.' : 'Steuere unter „Merker“ ein Ziel an, dann steht hier die Entfernung.' : da ? drehWort(a) : blickHilfe();
  zeige('live-blick', da); band.s.style.display = 'none'; if (da) blickBand.stell(a); $('live').classList.toggle('bremsen', da && !!a.bremse?.jetzt); text('live-text', (a ? (a.ab ? `Richtung ${a.name}, nach ${zahl(a.ab * 1000)} km abbrechen · ` : `${a.name || 'Ziel'} ${meter(a.weit)} · `) : '') + tun); $('live').classList.remove('aus');
  const t = allTeile; if (t?.rose.s.isConnected) { t.rose.s.style.display = 'none'; if (a && !a.name) setzText(t.weit, meter(a.weit)); setzText(t.dreh, tun); setzText(t.stand, da ? 'Dreh dein Schiff, bis der Punkt oben im kleinen Kreis in der Mitte sitzt. Schau dabei geradeaus, es zählt dein Blick. Der helle Ring mit den Strichen zeigt, wohin du wirklich fliegst: Bring ihn auf den Punkt.' : ''); }
  if (rose?.s.isConnected) { rose.s.style.display = 'none'; blickSeite?.s.classList.toggle('weg', !da); if (da) blickSeite?.stell(a); text('n-grad', a ? a.ab ? zahl(a.ab * 1000) + ' km' : meter(a.weit) : 'Im All'); text('n-himmel', a?.ab ? `Richtung ${a.name}, dann abbrechen` : a?.name || ''); text('n-ziel', tun); }
}
// Zurück zum Kompass am Planeten
function ohneBlick() { $('live').classList.remove('bremsen'); zeige('live-blick', false); band.s.style.display = ''; if (allTeile) allTeile.rose.s.style.display = ''; if (rose) rose.s.style.display = ''; blickSeite?.s.classList.add('weg'); }
// Warum läuft der Kompass gerade nicht?
const kursGrund = () => ({ 'kennsatz-fehlt': 'Kompass aus: Gib erst den Kennsatz aus dem Spiel ein.', 'kennsatz-falsch': 'Kompass aus: Der Kennsatz stimmt nicht.', 'server-weg': 'Kompass aus: R.A.G.E. Hub am PC antwortet nicht.' })[stand.status] || (stand.status === 'verbunden' || stand.status === 'still' ? 'Kompass wartet: Setz dich ans Steuer. Zu Fuß meldet das Spiel keine Richtung.' : 'Kompass wartet: Star Citizen antwortet nicht.');
// Der Kurs gilt nur, wenn er läuft: in Planetennähe (dann meldet das Spiel eine Höhe) oder wenn er sich gerade geändert hat
let kursAltwert = null, kursBewegt = 0;
const kursDa = () => { const w = flugWerte(), k = w?.kurs; return Number.isFinite(k) && (Number.isFinite(w.hoehe) || Date.now() - kursBewegt < 20000) ? k : null; };
function nimmKurs(k) { if (!Number.isFinite(k)) return; if (kursAltwert != null && Math.abs(wende(k - kursAltwert)) > 0.02) kursBewegt = Date.now(); kursAltwert = k; kursSoll = k; kursZeit = Date.now(); }
const drehText = (z, k) => { const d = wende(z - k); return Math.abs(d) < 3 ? 'geradeaus' : `${zahl(Math.abs(d))}° nach ${d > 0 ? 'rechts' : 'links'}`; };
function maleKurs() {
  if (liveAll) return;
  const k = kursIst, z = liveZiel(); maleAll(k); if (kompassTeile) zeichneKompass(); if (!$('live').hidden) { band.stell(k, z?.kurs); text('live-text', `${gradText(k)} ${richtung(k)}` + (z ? ` · Ziel ${meter(z.weit)}, ${drehText(z.kurs, k)}` : '')); }
  if (rose?.s.isConnected) { rose.s.classList.remove('aus'); rose.stell(k, z?.kurs); text('n-grad', gradText(k)); text('n-himmel', richtung(k)); text('n-ziel', z ? `Ziel: ${meter(z.weit)}, ${drehText(z.kurs, k)}` : 'Kein Ziel in der Nähe. Unter Merker auf „Ansteuern“ tippen, dann zeigt hier ein Pfeil hin.'); }
}
function fuehreNach(t) {
  requestAnimationFrame(fuehreNach); const dt = t - liveBild; if (dt < 30) return; liveBild = t; if (kursSoll == null || $('sc').hidden || ($('live').hidden && !rose?.s.isConnected && !allTeile?.rose.s.isConnected)) return;
  if (kursIst == null) kursIst = kursSoll; const d = wende(kursSoll - kursIst); kursIst = Math.abs(d) < 0.03 || dt > 1000 ? kursSoll : (kursIst + d * (1 - Math.exp(-dt / 70)) + 360) % 360;
  if (kursGemalt === kursIst) return; kursGemalt = kursIst; maleKurs();
}
// Bei jeder Meldung und jedem Seitenwechsel
function zeichneLive() {
  // Solange ein Ziel gesetzt ist, liest der PC die Anzeige mit
  const zielDa = !!zielMerker();   // nicht zielId: Der Merker kann inzwischen gelöscht sein
  const schaut = zielDa && pfeilAn(); if (schaut && m && Date.now() - blickFragt > 10000) { blickFragt = Date.now(); Quelle.blick(true); } else if (!schaut && blickFragt) { blickFragt = 0; blick = null; blickGrund = ''; sieb = { gut: null, wartet: [] }; spur = []; tempi = []; bremst = false; Quelle.blick(false); }
  const k = kursDa(), all = imAll() || !!(blickFrisch() && allZiel()); if (k != null && Date.now() - kursZeit > 400) nimmKurs(k); if (k == null) kursSoll = kursIst = kursGemalt = null;
  zeige('ziel-ende', zielDa); zeige('live', LIVE_SEITEN.includes(tab) && (zielDa || !document.body.classList.contains('mit-buehne'))); $('live').classList.toggle('fest', tab === 'merker' && zielDa); $('live').classList.toggle('aus', k == null); zeige('live-kennsatz', k == null && tab !== 'cockpit' && stand.status.startsWith('kennsatz'));
  liveAll = all; if (all) return zeichneAll(); ohneBlick(); if (k == null) { band.stell(0, null); text('live-text', kursGrund()); maleAll(null); } else { kursIst ??= k; maleKurs(); }
}
let liveAll = false; Quelle.beiBlick = nimmBlick;
Quelle.beiKurs = nimmKurs;
const SEITE_KOMPASS = {
  bau(k) { rose = liveRose(); blickSeite = blickKreis(); blickSeite.s.classList.add('blickbild', 'weg'); k.append(Object.assign(el('p'), { id: 'n-ohne' }), Object.assign(el('div', [rose.s, blickSeite.s, el('div', [Object.assign(el('p'), { id: 'n-grad' }), Object.assign(el('p'), { id: 'n-himmel' }), Object.assign(el('dl'), { id: 'n-werte' }), Object.assign(el('p'), { id: 'n-ziel' })])], 'rose'), { id: 'n-rose' })); kursGemalt = null; },
  zeichne() {
    const w = flugWerte(), da = !!w; zeige('n-rose', da); zeige('n-ohne', !da);
    text('n-ohne', stand.status !== 'verbunden' && stand.status !== 'still' ? 'Star Citizen ist nicht verbunden. Gib unter „Cockpit“ den Kennsatz ein.' : 'Setz dich ans Steuer eines Schiffs oder Fahrzeugs, dann läuft der Kompass los. Zu Fuß meldet das Spiel keine Richtung.');
    if (da) liste('n-werte', [['Tempo', zahl(w.tempo) + ' m/s'], ['Höhe', w.hoehe === undefined ? '–' : strecke(w.hoehe)], ['Steigen', zahl(w.steigen) + ' m/s']]);
  },
};
requestAnimationFrame(fuehreNach);
