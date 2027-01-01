// Aussehen: vier Designs, vier Farben. Jedes Design baut zwei Bühnen (Cockpit, Person) und gestaltet alle übrigen Seiten nur über CSS.
'use strict';
const DESIGNS = {}, DESIGN_NAMEN = { visier: 'Visier', legendaer: 'Legendär', reaktor: 'Reaktor', werft: 'Werft', klassisch: 'Klassisch' };
const FARB_NAMEN = { orange: 'Legendary Orange', blau: 'Crystal Blue', rot: 'Crystal Red', gruen: 'Crystal Green' };
const GRUPPEN = {
  cockpit: ['Cockpit', ['cockpit', 'flug', 'schiff', 'waffen', 'konfig']], navigation: ['Navigation', ['kompass', 'karte', 'merker']], person: ['Person', ['person', 'emotes', 'freunde']],
  arbeit: ['Arbeit', ['arbeit', 'auftraege', 'bauplan', 'bergbau', 'bergung', 'raffinerie']], handel: ['Handel', ['handel']], hangar: ['Hangar', ['hangar']], mehr: ['Mehr', ['eigene', 'logbuch', 'system', 'optionen']],
};
// Nur mit Testdaten: Zustände über die Adresse, für Bildschirmfotos. ?design=visier&farbe=blau&seite=person&lage=fuss|treffer&puls=150&ziel=1&fest=1
const testAdresse = new URLSearchParams(location.search);
let gewaehlt = { design: 'visier', farbe: 'orange' }, designJetzt = '', farbeJetzt = '', buehne = null, buehneArt = '', designBild = 0, designDaten = null, farbSpeicher = {}, rahmenMass = '', probeZiel = false;
try { gewaehlt = { ...gewaehlt, ...JSON.parse(localStorage.getItem('aussehen')) }; } catch { /* dann Vorgabe */ }
const aussehen = () => { const o = eigenes.optionen || {}, w = { design: testAdresse.get('design') || o.design || gewaehlt.design, farbe: testAdresse.get('farbe') || o.farbe || gewaehlt.farbe }; return { design: Object.hasOwn(DESIGN_NAMEN, w.design) ? w.design : 'visier', farbe: Object.hasOwn(FARB_NAMEN, w.farbe) ? w.farbe : 'orange' }; };
const gruppeVon = id => Object.keys(GRUPPEN).find(g => GRUPPEN[g][1].includes(id)) || 'mehr';
// Farbwert für Zeichenflächen, zum Beispiel farbe('akzent')
const farbe = n => farbSpeicher[n] ??= getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
// Form eines Herzschlags: kleine Welle, scharfe Spitze, runde Welle. phase 0 bis 1, Ergebnis etwa -0.25 bis 1
const EKG_FORM = [[0, 0], [.1, 0], [.15, .12], [.2, 0], [.27, -.12], [.31, 1], [.35, -.25], [.39, 0], [.52, 0], [.6, .22], [.7, 0], [1, 0]];
const ekgHoehe = p => { const i = EKG_FORM.findIndex(f => f[0] > p), [a, u] = EKG_FORM[i - 1], [b, v] = EKG_FORM[i], t = (p - a) / (b - a); return u + (v - u) * (i === 5 || i === 6 || i === 4 ? t : t * t * (3 - 2 * t)); };

// ---- Rahmen: Die Designs sind für 1280 x 800 gezeichnet und werden als Ganzes eingepasst. Hochkant und auf kleinen Geräten gilt „Klassisch“.
function passeRahmen() {
  const tippt = document.activeElement?.matches('input:not([type=checkbox]), textarea'), b = innerWidth, h = innerHeight; if (tippt && rahmenMass.startsWith(b + 'x')) return;   // Bildschirmtastatur
  if (rahmenMass === b + 'x' + h) return; rahmenMass = b + 'x' + h; const z = Math.min(b / 1280, h / 800); document.documentElement.style.setProperty('--zoom', z.toFixed(4)); document.documentElement.style.setProperty('--rand-links', Math.max(0, (b / z - 1280) / 2).toFixed(1) + 'px'); wendeAn();
}
const passtDesign = () => innerWidth >= 900 && innerWidth > innerHeight;
function wendeAn() {
  const w = aussehen(), d = passtDesign() && DESIGNS[w.design] ? w.design : 'klassisch', e = document.documentElement;
  if (d === designJetzt && w.farbe === farbeJetzt) return; designJetzt = d; farbeJetzt = w.farbe; e.dataset.design = d; e.dataset.farbe = w.farbe; e.classList.toggle('mit-design', d !== 'klassisch'); farbSpeicher = {}; raeumeBuehne();
  if (!testAdresse.has('design')) try { localStorage.setItem('aussehen', JSON.stringify(w)); } catch { /* dann nur bis zum Neuladen */ }
}
function raeumeBuehne() { if ($('buehne').contains($('live'))) $('werkzeug').before($('live')); buehne = null; buehneArt = ''; $('buehne').replaceChildren(); $('buehne').className = ''; }

// ---- Größe: 50 bis 150 %, gilt nur für dieses Gerät. Menü und Kopfzeile bleiben gleich groß, damit man immer zurückfindet
const GROESSE = { von: 50, bis: 150, schritt: 5 };
const passtGroesse = n => Number.isFinite(+n) && +n > 0 ? Math.min(GROESSE.bis, Math.max(GROESSE.von, Math.round(+n / GROESSE.schritt) * GROESSE.schritt)) : 100;
let groesse = 100; try { groesse = passtGroesse(testAdresse.get('groesse') || localStorage.getItem('groesse')); } catch { /* dann 100 % */ }
function setzeGroesse(n) {
  groesse = passtGroesse(n); const e = document.documentElement; e.style.setProperty('--gr', groesse / 100); if (groesse === 100) delete e.dataset.groesse; else e.dataset.groesse = groesse > 100 ? 'gross' : 'klein';
  if (!testAdresse.has('groesse')) try { localStorage.setItem('groesse', groesse); } catch { /* dann nur bis zum Neuladen */ }
  mittig();
}
// Größer als der Bildschirm: Bühne in der Mitte zeigen, der Rest ist durch Schieben erreichbar
function mittig() { const s = $('sc'); if (groesse > 100 && buehneArt) { s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2; if (designJetzt === 'reaktor') s.scrollTop = ($('buehne').getBoundingClientRect().height / (+getComputedStyle(document.body).zoom || 1) - s.clientHeight) / 2; } else s.scrollLeft = 0; }
function groesseWahl() {
  const wert = el('output', groesse + ' %'), regler = Object.assign(el('input'), { type: 'range', min: GROESSE.von, max: GROESSE.bis, step: GROESSE.schritt, value: groesse }); regler.setAttribute('aria-label', 'Größe der Anzeige in Prozent');
  const setz = n => { setzeGroesse(n); regler.value = groesse; wert.textContent = groesse + ' %'; }, taste = (t, name, f) => { const b = knopf(t, f, 'leicht'); b.setAttribute('aria-label', name); return b; };
  regler.addEventListener('input', () => setz(regler.value));
  return el('section', [el('h2', 'Größe'), el('div', [taste('−', 'Kleiner', () => setz(groesse - GROESSE.schritt)), regler, taste('+', 'Größer', () => setz(groesse + GROESSE.schritt)), wert, taste('100 %', 'Normale Größe', () => setz(100))], 'groesse'), el('p', 'Gilt nur für dieses Gerät. Über 100 % schiebst du das Cockpit mit dem Finger.', 'leise')], 'fest-gross');
}
// ---- Navigation: sieben Hauptpunkte, darunter die Bereiche der gewählten Gruppe
const zuletztIn = {};
for (const [g, [titel]] of Object.entries(GRUPPEN)) {
  const b = document.createElement('button'); b.type = 'button'; b.id = 'haupt-' + g; b.dataset.gruppe = g; b.setAttribute('aria-current', false); b.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"></svg><span></span>'; b.lastChild.textContent = titel;
  b.addEventListener('click', () => { const da = GRUPPEN[g][1].filter(id => !$('tab-' + id).hidden || !opt().ausgeblendet.includes(id)), z = zuletztIn[g]; waehle(gruppeVon(tab) === g ? da[0] || tab : da.includes(z) ? z : da[0] || GRUPPEN[g][1][0]); });
  $('haupt').append(b);
}
function zeichneNavigation() {
  const g = gruppeVon(tab), weg = opt().ausgeblendet; zuletztIn[g] = tab; if (document.body.dataset.gruppe !== g) document.body.dataset.gruppe = g; if (document.body.dataset.seite !== tab) document.body.dataset.seite = tab;
  for (const b of $('haupt').children) { const an = b.dataset.gruppe === g, da = GRUPPEN[b.dataset.gruppe][1].some(id => !weg.includes(id) || id === tab); if ((b.getAttribute('aria-current') === 'true') !== an) b.setAttribute('aria-current', an); if (b.hidden === da) b.hidden = !da; }
  let n = 0; for (const id of Object.keys(REITER)) { const t = $('tab-' + id), an = GRUPPEN[g][1].includes(id); t.classList.toggle('in-gruppe', an); if (an && !t.hidden) n++; } $('reiter').classList.toggle('einer', n < 2);
}

// Bodenabstand nur in der Nähe eines Himmelskörpers, dann meldet das Spiel auch eine Höhe. 0 im Flug heißt: nichts gemessen
const bodenDa = (w, z) => Number.isFinite(w.hoehe) && Number.isFinite(w.bodenabstand) && (w.bodenabstand > 0 || z?.gelandet) ? Math.max(0, w.bodenabstand) : null;
// Groß der Bodenabstand, klein die Höhe über Null. Ohne Bodenabstand steht die Höhe groß da
const hoehen = s => s.boden == null ? { gross: s.hoehe, titel: 'Höhe', klein: '' } : { gross: s.boden, titel: 'Bodenabstand', klein: 'Höhe ' + strecke(s.hoehe) };
// ---- Alles, was eine Bühne zeigen darf. Fehlt ein Wert im Spiel, steht hier null, nie eine erfundene Zahl.
function sammle() {
  const f = m.fahrzeug?.zustand, w = f?.flug?.werte, p = m.figur, z = p?.zustand, v = p?.werte, u = p?.umgebung, wo = z?.ort?.ebenen.map(e => e.text).filter(Boolean) || [], s = f?.schilde?.seiten || [], q = f?.quantum, an = f?.strom ? !!f.strom.schilde : true;
  const anteil = g => g && g.max > 0 ? Math.max(0, Math.min(1, g.wert / g.max)) : null, schild = i => s.length === 1 ? s[0] : s.length === 2 ? (i < 2 ? s[i] : null) : s[i] ?? null, d = z?.auftrag?.details;
  const daten = {
    still: stand.status !== 'verbunden', gesperrt, ziel: !!zielMerker(), ort: wo.at(-1) || '', umfeld: wo.slice(0, -1).join(', '), waffenruhe: !!z?.ort?.waffenruhe,
    schiff: w ? { name: f.name || 'Schiff', hersteller: f.hersteller || '', rolle: ROLLE[z?.rolle] || '', schildSeiten: s.length, schilde: { vorn: schild(0), hinten: schild(1), links: schild(2), rechts: schild(3) }, huelle: f.huelle ?? null,
      tempo: w.tempo || 0, hoehe: w.hoehe ?? null, boden: bodenDa(w, f.flug.zustand), steigen: w.steigen ?? 0, kurs: kursDa(), g: w.g?.wert ?? null, modus: HAUPTMODUS[f.hauptmodus?.modus] || '', gelandet: !!f.flug.zustand?.gelandet, gekoppelt: f.flug.einstellungen?.gekoppelt?.aktiv ?? null,
      wasserstoff: w.wasserstoff ?? null, quantumtank: w.quantumtank ?? null, boost: w.boost?.reserve ?? null,
      quantum: q && QUANTUM[q.zustand] ? { text: QUANTUM[q.zustand], ziel: q.ziel?.text || '', strecke: q.reststrecke === undefined ? '' : strecke(q.reststrecke), zeit: q.restzeit === undefined ? '' : dauer(q.restzeit) } : null } : null,
    tasten: TASTEN.map(([id, titel, lies]) => { const x = f && lies(f); return { id, titel, text: !f ? '' : x ? String(x[0]) : 'nicht vorhanden', an: !!(x && x[1]), frei: !!(x && stand.aktionen.includes(id) && stand.status === 'verbunden') }; }),
    person: p ? { name: z?.spieler || '', lage: GANG[z?.bewegung] || '', puls: v?.puls > 0 ? v.puls : null, gesundheit: anteil(v?.gesundheit), sauerstoff: anteil(v?.sauerstoff), essen: anteil(v?.hunger), trinken: anteil(v?.durst), koerper: v?.koerpertemperatur?.wert ?? null, umgebung: u?.temperatur ?? null, atembar: u ? !!u.atembar : null, strahlung: u ? u.strahlung || 0 : null } : null,
    auftrag: d ? { titel: d.titel, ziel: d.ziel?.text || '', erledigt: d.erledigt, gesamt: d.gesamt } : null, geld: z?.uec ?? null,
  };
  const x = daten.schiff, y = daten.person;
  // gefahr: was gerade rot gehört. vorsicht: was gelb gehört
  daten.gefahr = { ...Object.fromEntries(['vorn', 'hinten', 'links', 'rechts'].map(n => [n, !!x && an && x.schilde[n] != null && x.schilde[n] < 0.25])), huelle: !!x && x.huelle != null && x.huelle < 0.4, rakete: f?.warnung?.rakete >= 3 && !stand.test, gesundheit: y?.gesundheit != null && y.gesundheit < 0.35, sauerstoff: y?.sauerstoff != null && y.sauerstoff < 0.25 };
  daten.vorsicht = { essen: y?.essen != null && y.essen < 0.25, trinken: y?.trinken != null && y.trinken < 0.25, wasserstoff: x?.wasserstoff != null && x.wasserstoff < 0.15, quantumtank: x?.quantumtank != null && x.quantumtank < 0.15 };
  daten.inGefahr = Object.values(daten.gefahr).some(Boolean); return daten;
}
// Einziger Weg von einer Bühnentaste ins Spiel: nur aus einem echten Tippen aufrufen
const drueckeTaste = (id, knopfEl) => { const t = TASTEN.find(t => t[0] === id); if (t) loese(knopfEl, t[1], id); };

function zeichneDesign() {
  passeRahmen(); wendeAn(); zeichneNavigation(); if (designJetzt === 'klassisch') { zeige('buehne', false); document.body.classList.remove('mit-buehne', 'gefahr'); return; }
  const da = !!m && (stand.status === 'verbunden' || stand.status === 'still') && m.spiel?.zustand === 3, d = da ? sammle() : null, art = !d ? '' : tab === 'cockpit' ? d.schiff ? 'cockpit' : d.person ? 'person' : '' : tab === 'person' && d.person ? 'person' : '';
  designDaten = d; zeige('buehne', !!art); document.body.classList.toggle('mit-buehne', !!art); document.body.classList.toggle('gefahr', !!d?.inGefahr); document.body.classList.toggle('mit-ziel', !!zielMerker());
  text('kopf-ort', d ? d.ort + (d.umfeld ? ', ' + d.umfeld.split(', ').at(-1) : '') : '');
  if (buehneArt !== art) { raeumeBuehne(); buehneArt = art; if (art) { $('buehne').className = 'b-' + art; buehne = DESIGNS[designJetzt][art]($('buehne')); } mittig(); }
  // Die Zielführung sitzt im Cockpit mitten in der Bühne, sonst an ihrem alten Platz
  const platz = art === 'cockpit' && d.ziel && buehne?.ziel; if (platz) { if ($('live').parentNode !== platz) platz.append($('live')); } else if ($('buehne').contains($('live'))) $('werkzeug').before($('live'));
  if (art && !d.ziel) zeige('live', false);
  buehne?.zeichne(d);
}
// Bewegung: höchstens 30 Bilder je Sekunde, nur solange eine Bühne zu sehen ist
function bewege(t) {
  requestAnimationFrame(bewege); if (t - designBild < 30) return; const dt = Math.min(t - designBild, 100) / 1000; designBild = t;
  if (buehne?.bild && designDaten && !$('buehne').hidden && !$('sc').hidden) buehne.bild(t / 1000, dt, designDaten, matchMedia('(prefers-reduced-motion: reduce)').matches);
}
addEventListener('resize', () => { rahmenMass = tipptGerade() ? rahmenMass : ''; zeichneDesign(); });
requestAnimationFrame(bewege); setzeGroesse(groesse);

// ---- Auswahl in den Optionen
function aussehenWahl() {
  const w = aussehen(), reihe = (namen, was) => { const r = el('div', null, 'wahl aussehen'); for (const [id, t] of Object.entries(namen)) { const b = knopf(t, () => sichere('optionen', { ...eigenes.optionen, [was]: id })); b.dataset[was] = id; b.setAttribute('aria-pressed', w[was] === id); r.append(b); } return r; };
  return el('section', [el('h2', 'Aussehen'), reihe(DESIGN_NAMEN, 'design'), reihe(FARB_NAMEN, 'farbe'), !passtDesign() && el('p', 'Hochkant und auf kleinen Bildschirmen gilt immer „Klassisch“.', 'leise')]);
}
// ---- Nur mit Testdaten
function probiere(n) {
  if (!stand.test || !testAdresse.size) return n; const f = n.fahrzeug?.zustand, v = n.figur?.werte, lagen = (testAdresse.get('lage') || '').split(',');
  if (testAdresse.has('fest')) { if (f) { Object.assign(f, { name: 'Testschiff', hersteller: 'R.A.G.E. Hub', huelle: .94 }); f.schilde.seiten = [.82, 1, .64, .91]; Object.assign(f.flug.werte, { tempo: 179, hoehe: 4349, bodenabstand: 1372, steigen: -35, kurs: 232, wasserstoff: .68, quantumtank: 1, g: { wert: 3, max: 5 } }); f.flug.werte.boost.reserve = .48; f.quantum = { zustand: 2 }; } n.figur.zustand.ort.ebenen = [{ text: 'Stanton' }, { text: 'Everus Harbor' }]; v.puls = 72; v.koerpertemperatur = { wert: 37.1 }; }
  if (lagen.includes('treffer') && f) { f.schilde.seiten = [.06, 1, .64, .91]; f.huelle = .36; } if (lagen.includes('quantum') && f) f.quantum = { zustand: 4, ziel: { text: 'Everus Harbor' }, restzeit: 74, reststrecke: 1.9e10 }; if (lagen.includes('all') && f) delete f.flug.werte.hoehe; if (lagen.includes('gelandet') && f) { Object.assign(f.flug.werte, { tempo: 0, steigen: 0, hoehe: 2400, bodenabstand: 3 }); f.flug.zustand.gelandet = true; }
  if (lagen.includes('verletzt')) { v.gesundheit.wert = 22; v.sauerstoff.wert = 18; } if (lagen.includes('fuss')) { delete n.fahrzeug; delete n.waffen; n.figur.zustand.bewegung = 1; n.figur.zustand.rolle = 0; } if (testAdresse.has('puls')) v.puls = +testAdresse.get('puls');
  if (!probeZiel) { probeZiel = true; if (Object.hasOwn(REITER, testAdresse.get('seite') || '')) waehle(testAdresse.get('seite')); if (testAdresse.has('ziel')) { eigenes.merker = [{ id: 'probe', name: 'Testziel', art: 'Ort', notiz: '', ort: '', zeit: Date.now(), pos: { sys: 'Stanton', koerper: 'Hurston', hoehe: 3, x: 12849.949, y: -0.8, z: 0.5, boden: false, genau: true, t: Date.now() } }]; (async () => { ladeKarte(); while (!sternkarte?.orte.length) await new Promise(r => setTimeout(r, 50)); steuereAn('probe'); })(); } }
  return n;
}
