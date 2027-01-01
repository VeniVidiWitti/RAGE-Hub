'use strict';
const $ = id => document.getElementById(id);
const text = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
const zeige = (id, an) => { $(id).hidden = !an; };
const viel = n => zahl(n / 1e6, 1) + ' Mbit/s';
const zahl = (n, st = 0) => (Number.isFinite(n) ? n : 0).toLocaleString('de-DE', { useGrouping: false, minimumFractionDigits: st, maximumFractionDigits: st });
const proz = r => zahl(Math.max(0, Math.min(1, r)) * 100) + ' %';
const strecke = m => Math.abs(m) >= 1e9 ? zahl(m / 1e9, 1) + ' Mio. km' : Math.abs(m) >= 10000 ? zahl(m / 1000, 1) + ' km' : zahl(m) + ' m';
const dauer = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' min'; };

let gesperrt = false;
// Einziger Weg zu einer Spielaktion: immer ein Tippen, und nur wenn nicht gesperrt
const ausloesen = async (name, mehr) => gesperrt ? { fehler: 'Tasten sind gesperrt' } : Quelle.aktion(name, mehr);
let stand = { status: 'sucht', aktionen: [] }, m = null;

// ---- Seiten und Uhr
function seite() { const sc = location.hash === '#sc'; zeige('start', !sc); zeige('sc', sc); $('nav-sc').toggleAttribute('aria-current', sc); }
addEventListener('hashchange', seite);
function uhr() {
  const d = new Date();
  text('uhr', d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }));
  text('datum', d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }));
}

// ---- Verbindung
const STATUS = {
  'kennsatz-fehlt': ['Nicht verbunden', 'Mit Star Citizen verbinden', 'Einmal im Spiel einschalten, dann hier den Kennsatz einfügen.'],
  'kennsatz-falsch': ['Kennsatz falsch', 'Der Kennsatz stimmt nicht', 'Kopiere ihn im Spiel noch einmal und füge ihn hier ein.'],
  'spiel-ohne-kennsatz': ['Spiel startet', 'Das Spiel hat noch keinen Kennsatz', 'Warte, bis das Spiel geladen ist, oder schalte Game Telemetry neu ein.'],
  sucht: ['Suche Spiel', 'Star Citizen antwortet nicht', 'Starte das Spiel und schalte die Datenausgabe ein. R.A.G.E. Hub verbindet sich dann von selbst.'],
  still: ['Keine neuen Daten'], verbunden: ['Verbunden'],
  'server-weg': ['R.A.G.E. Hub am PC ist aus', 'R.A.G.E. Hub am PC läuft nicht', 'Starte es dort neu, diese Seite verbindet sich von selbst.'],
};
function zeichneStand() {
  const s = STATUS[stand.status] || STATUS.sucht, da = stand.status === 'verbunden' || stand.status === 'still';
  text('verbindung', s[0]); $('verbindung').dataset.art = stand.status;
  zeige('test', !!stand.test);
  zeichneWerkzeug();
  $('cockpit').classList.toggle('still', stand.status === 'still');
  if (m && da) zeichneBereich();
  if (!da) { text('e-titel', s[1]); text('e-text', s[2]); zeige('e-form', stand.status !== 'server-weg'); zeige('e-schritte', stand.status !== 'server-weg'); }
  if (!m) text('kachel-info', da ? 'Verbunden, warte auf Daten' : s[0]);
  zeichneTasten();
}
$('e-form').addEventListener('submit', async e => {
  e.preventDefault();
  const a = await Quelle.kennsatz($('kennsatz').value);
  if (a.fehler) melde(a.fehler); else $('kennsatz').value = '';
});
let hinweisUhr;
function melde(t) { text('hinweis', t); zeige('hinweis', true); clearTimeout(hinweisUhr); hinweisUhr = setTimeout(() => zeige('hinweis', false), 3500); }

// ---- Tasten. Jede löst genau eine Aktion aus, und nur beim Antippen.
const AUS = AUSFAHREN, MODUS = HAUPTMODUS;
const TASTEN = [
  ['v_toggle_landing_system', 'Fahrwerk', f => f.flug?.zustand?.fahrwerk && [AUS[f.flug.zustand.fahrwerk], f.flug.zustand.fahrwerk !== 1]],
  ['v_lights', 'Licht', f => [f.licht ? 'an' : 'aus', f.licht]],
  ['v_toggle_all_doors', 'Türen', f => f.tueren?.offen && [f.tueren.offen === 1 ? 'offen' : 'zu', f.tueren.offen === 1]],
  ['v_toggle_all_doorlocks', 'Schlösser', f => f.tueren?.schloss && [f.tueren.schloss === 2 ? 'verriegelt' : 'offen', f.tueren.schloss === 2]],
  ['v_master_mode_cycle', 'Flugmodus', f => MODUS[f.hauptmodus?.modus] && [MODUS[f.hauptmodus.modus], false]],
  ['v_vtol_toggle', 'VTOL', f => f.flug?.zustand?.vtol && [AUS[f.flug.zustand.vtol], f.flug.zustand.vtol !== 1]],
  ['v_power_toggle', 'Strom', f => f.strom && [f.strom.kraftwerk ? 'an' : 'aus', f.strom.kraftwerk]],
  ['v_atc_request', 'Landeerlaubnis', () => ['anfragen', false]],
];
for (const [name, titel] of TASTEN) {
  const b = document.createElement('button');
  b.id = name; b.innerHTML = '<span></span><small></small>'; b.firstChild.textContent = titel;
  b.addEventListener('click', async () => {
    b.classList.add('gesendet'); setTimeout(() => b.classList.remove('gesendet'), 250);
    const a = await ausloesen(name);
    if (a.fehler) melde(titel + ': ' + a.fehler);
  });
  $('tasten').append(b);
}
function zeichneTasten() {
  const f = m?.fahrzeug?.zustand;
  for (const [name, , lies] of TASTEN) {
    const b = $(name), w = f && lies(f), frei = stand.aktionen.includes(name);
    b.disabled = !(w && frei && stand.status === 'verbunden');
    const t = !f ? '' : w ? w[0] : 'nicht vorhanden';
    if (b.lastChild.textContent !== t) b.lastChild.textContent = t;
    b.classList.toggle('an', !!(w && w[1]));
  }
  zeichneEmotes();
  zeige('tasten', !!f && tab === 'cockpit');
  const zu = !!m && stand.status === 'verbunden' && !stand.aktionen.length;
  zeige('tasten-hinweis', zu);
  if (zu) text('tasten-hinweis', 'Das Spiel gibt keine Tasten frei. Stelle in den Optionen „Game Telemetry Actions“ auf Ja.');
}

// ---- Emotes. Gezeigt wird, was das Spiel freigibt.
const EMOTES = {
  Zeichen: { wave: 'Winken', greet: 'Grüßen', salute: 'Salutieren', bow: 'Verbeugen', come: 'Herwinken', point: 'Zeigen', agree: 'Zustimmen', disagree: 'Ablehnen', launch: 'Startzeichen', whistle: 'Pfeifen' },
  Stimmung: { dance: 'Tanzen', cheer: 'Jubeln', clap: 'Klatschen', laugh: 'Lachen', flex: 'Muskeln zeigen', flirt: 'Flirten', gloat: 'Triumphieren', cry: 'Weinen', gasp: 'Erschrecken', angry: 'Wütend', bored: 'Gelangweilt', failure: 'Versagt' },
  Ärgern: { taunt: 'Verspotten', threaten: 'Drohen', rude: 'Unhöflich', chicken: 'Huhn', blah: 'Blabla', burp: 'Rülpsen', smell: 'Stinkt' },
  Haltung: { sit: 'Hinsetzen', sleep: 'Schlafen', wait: 'Warten', attention: 'Stillgestanden', atease: 'Rührt euch' },
};
let emoteStand = '';
function zeichneEmotes() {
  const da = stand.aktionen.filter(a => a.startsWith('emote_')), k = $('emotes'), schluessel = da.join();
  if (schluessel !== emoteStand) {
    emoteStand = schluessel;
    const rest = new Set(da.map(a => a.slice(6))), gruppen = [];
    for (const [titel, liste] of Object.entries(EMOTES)) gruppen.push([titel, Object.entries(liste).filter(([n]) => rest.delete(n))]);
    gruppen.push(['Neu im Spiel', [...rest].map(n => [n, n.replaceAll('_', ' ')])]);
    k.replaceChildren(...gruppen.filter(g => g[1].length).map(([titel, liste]) => {
      const g = document.createElement('div'), h = document.createElement('h2'), r = document.createElement('div');
      h.textContent = titel;
      r.append(...liste.map(([n, name]) => {
        const b = document.createElement('button');
        b.id = 'emote_' + n; b.textContent = name;
        b.addEventListener('click', async () => {
          b.classList.add('gesendet'); setTimeout(() => b.classList.remove('gesendet'), 250);
          const a = await ausloesen('emote_' + n);
          if (a.fehler) melde(name + ': ' + a.fehler);
        });
        return b;
      }));
      g.append(h, r); return g;
    }));
  }
  zeige('emotes', (tab === 'emotes' || (tab === 'cockpit' && !m?.fahrzeug?.zustand)) && da.length > 0 && m?.spiel?.zustand === 3 && !!m.figur);
  for (const b of k.querySelectorAll('button')) b.disabled = stand.status !== 'verbunden';
  $('cockpit').classList.toggle('zu-fuss', !m?.fahrzeug?.zustand);
}

// ---- Anzeigen
const NS = 'http://www.w3.org/2000/svg';
function zeichneSchilde(seiten) {
  // Reihenfolge im Spiel: vorn, hinten, links, rechts. Bei 1 Wert ein ganzer Ring, bei 2 vorn und hinten.
  const lage = seiten.length === 1 ? [[0, 359.9]] : seiten.length === 2 ? [[-80, 160], [100, 160]] : [[-36, 72], [144, 72], [234, 72], [54, 72]];
  const g = $('boegen');
  if (g.childElementCount !== lage.length * 2 || !seiten.length) {
    g.replaceChildren();
    if (seiten.length) for (const [von, weite] of lage) for (const art of ['grund', 'fuell']) {
      const p = document.createElementNS(NS, 'path'), pkt = w => { const r = (w - 90) * Math.PI / 180; return `${110 + 94 * Math.cos(r)} ${110 + 94 * Math.sin(r)}`; };
      p.setAttribute('d', `M${pkt(von)} A94 94 0 ${weite > 180 ? 1 : 0} 1 ${pkt(von + weite)}`); p.setAttribute('pathLength', 100); p.setAttribute('class', art); g.append(p);
    }
  }
  seiten.slice(0, lage.length).forEach((s, i) => {
    const p = g.children[i * 2 + 1], w = Math.max(0, Math.min(1, s)) * 100;
    p.style.strokeDasharray = `${w} 200`; p.style.opacity = w < 1 ? 0 : 1; p.classList.toggle('knapp', s < 0.3);
  });
  const n = seiten.length === 4 ? ['vorn', 'hinten', 'links', 'rechts'] : seiten.length === 2 ? ['vorn', 'hinten'] : ['gesamt'];
  text('schild-text', seiten.length ? 'Schilde: ' + seiten.slice(0, n.length).map((s, i) => n[i] + ' ' + proz(s)).join(', ') : 'Keine Schilde');
}
function balken(ort, liste) {
  const k = $(ort);
  while (k.childElementCount > liste.length) k.lastChild.remove();
  liste.forEach(([name, anteil, wert], i) => {
    let z = k.children[i];
    if (!z) { z = document.createElement('div'); z.className = 'balken'; z.innerHTML = '<span></span><i><u></u></i><b></b>'; k.append(z); }
    z.children[0].textContent = name; z.children[2].textContent = wert ?? proz(anteil);
    z.querySelector('u').style.width = Math.max(0, Math.min(1, anteil || 0)) * 100 + '%';
    z.classList.toggle('knapp', anteil < 0.25);
  });
}
function liste(ort, paare) {
  const k = typeof ort === 'string' ? $(ort) : ort;
  if (k.childElementCount !== paare.length) k.innerHTML = paare.map(() => '<div><dt></dt><dd></dd></div>').join('');
  paare.forEach(([n, w], i) => { const [a, b] = k.children[i].children; if (a.textContent !== n) a.textContent = n; if (b.textContent !== w) b.textContent = w; });
}
const teil = g => g && g.max > 0 ? g.wert / g.max : 0;
const ROLLE = { 1: 'Pilot', 2: 'Schütze', 3: 'Besatzung' }, GANG = { 1: 'Zu Fuß', 2: 'Im All (EVA)', 3: 'Sitzt' };
const QUANTUM = { 3: 'Quantum: richtet aus', 4: 'Quantumflug', 5: 'Quantum: kühlt ab' };

function zeichne() {
  const f = m.fahrzeug?.zustand, w = f?.flug?.werte, p = m.figur, z = p?.zustand, spielt = m.spiel?.zustand === 3;
  beiMeldung(); kopple(); zeichneWerkzeug(); zeichneKompass();
  const wo = z?.ort?.ebenen.map(e => e.text).filter(Boolean) || [];
  text('schiff', f ? f.name || 'Schiff' : spielt ? z?.spieler || 'Unterwegs' : m.spiel?.zustand === 2 ? 'Spiel lädt' : 'Im Hauptmenü');
  text('sitz', [f?.hersteller, ROLLE[z?.rolle] || GANG[z?.bewegung]].filter(Boolean).join(', '));
  text('ort', wo[wo.length - 1] || ''); text('recht', [wo.slice(0, -1).join(', '), z?.ort?.waffenruhe && 'Waffenruhe'].filter(Boolean).join(' · '));
  text('kachel-info', [$('schiff').textContent, wo[wo.length - 1]].filter(Boolean).join(', '));

  zeige('flug', !!w && tab === 'cockpit'); zeige('quantum', false); zeige('ohne-schiff', spielt && !f && tab === 'cockpit');
  if (w) {
    zeichneSchilde(f.schilde?.seiten || []);
    text('huelle', f.huelle === undefined ? 'unbekannt' : proz(f.huelle)); $('rumpf').classList.toggle('knapp', f.huelle < 0.4);
    text('tempo', zahl(w.tempo));
    text('modus', [f.flug.zustand?.gelandet ? 'Gelandet' : MODUS[f.hauptmodus?.modus], f.flug.einstellungen?.gekoppelt && (f.flug.einstellungen.gekoppelt.aktiv ? 'gekoppelt' : 'entkoppelt')].filter(Boolean).join(', '));
    liste('werte', [['Höhe', w.hoehe === undefined ? '–' : strecke(w.hoehe)], ['Steigen', zahl(w.steigen) + ' m/s'], ['Kurs', kursDa() == null ? '–' : zahl(w.kurs) + '°'], ['G-Kraft', w.g ? zahl(w.g.wert, 1) + ' g' : '–']]);
    balken('tanks', [['Wasserstoff', w.wasserstoff], ...(w.quantumtank === undefined ? [] : [['Quantum', w.quantumtank]]), ...(w.boost ? [['Boost', w.boost.reserve]] : [])]);
    const q = f.quantum, zeigeQ = !!(q && QUANTUM[q.zustand]);
    zeige('quantum', zeigeQ && tab === 'cockpit');
    if (zeigeQ) text('quantum', [QUANTUM[q.zustand] + (q.ziel ? ' nach ' + q.ziel.text : ''), q.reststrecke !== undefined && 'noch ' + strecke(q.reststrecke), q.restzeit !== undefined && dauer(q.restzeit)].filter(Boolean).join(', '));
  }
  zeige('figur', !!p && tab === 'cockpit');
  if (p) {
    const v = p.werte || {};
    balken('vital', [['Gesundheit', teil(v.gesundheit)], ['Sauerstoff', teil(v.sauerstoff)], ['Essen', teil(v.hunger)], ['Trinken', teil(v.durst)]]);
    const d = z?.auftrag?.details;
    liste('auftrag', [['Auftrag', d ? d.titel : 'keiner verfolgt'], ...(d ? [['Nächstes Ziel', d.ziel?.text || '–'], ['Erledigt', `${d.erledigt} von ${d.gesamt}`]] : []), ['Guthaben', zahl(z?.uec || 0) + ' aUEC'], ['CrimeStat', String(z?.crimestat ?? 0)]]);
  }
  zeichneTasten(); zeichneBereich();
}

// ---- Bereiche: jede Aktion der Schnittstelle, dazu passende Werte
const REITER = { cockpit: 'Cockpit', kompass: 'Kompass', flug: 'Flug', schiff: 'Schiff', waffen: 'Waffen', konfig: 'Konfiguration', arbeit: 'Arbeit', person: 'Person', emotes: 'Emotes', auftraege: 'Aufträge', bauplan: 'Baupläne', karte: 'Karte', handel: 'Handel', bergbau: 'Bergbau', bergung: 'Salvage', raffinerie: 'Raffinerie', hangar: 'Hangar', merker: 'Merker', freunde: 'Freunde', eigene: 'Eigene', logbuch: 'Logbuch', system: 'System', optionen: 'Optionen' };
let tab = 'cockpit', schalterStand = '', malen = [];
for (const [id, titel] of Object.entries(REITER)) {
  const b = document.createElement('button');
  b.textContent = titel; b.id = 'tab-' + id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', id === tab);
  b.addEventListener('click', () => waehle(id));
  $('reiter').append(b);
}
function waehle(id) {
  $('tab-' + tab).setAttribute('aria-selected', false); tab = id; $('tab-' + id).setAttribute('aria-selected', true);
  $('sc').scrollTop = 0; if (m) zeichne(); else zeichneWerkzeug();
}
async function loese(b, titel, name, mehr) {
  b.classList.add('gesendet'); setTimeout(() => b.classList.remove('gesendet'), 250);
  const a = await ausloesen(name, mehr);
  if (a.fehler) melde(titel + ': ' + a.fehler);
}
function taste(titel, name, mehr) {
  const b = document.createElement('button'); b.innerHTML = '<span></span>'; b.firstChild.textContent = titel;
  if (!HEIKEL.includes(name)) { b.addEventListener('click', () => loese(b, titel, name, mehr)); return b; }
  // Heikel: erst fragen, dann innerhalb von 4 Sekunden noch einmal tippen. Ein Doppeltipp zählt nicht.
  let seit = 0, uhr;
  const ruhe = () => { clearTimeout(uhr); seit = 0; b.classList.remove('frage'); b.firstChild.textContent = titel; };
  b.classList.add('heikel');
  b.addEventListener('click', () => {
    if (!seit) { seit = Date.now(); b.classList.add('frage'); b.firstChild.textContent = titel + ' wirklich auslösen?'; uhr = setTimeout(ruhe, 4000); }
    else if (Date.now() - seit > 700) { ruhe(); loese(b, titel, name, { sicher: true }); }
  });
  return b;
}
function schalter([titel, name, zusatz = {}, zustand], da) {
  const k = document.createElement('div'); k.className = 'schalter';
  if (da(name)) {
    const b = taste(titel, name); k.append(b);
    if (zustand) {
      const s = document.createElement('small'); b.append(s);
      malen.push(() => { const w = zustand(m); s.textContent = w ? w[0] : ''; b.classList.toggle('an', !!(w && w[1])); });
    }
  } else { const s = document.createElement('span'); s.className = 'nur-titel'; s.textContent = titel; k.append(s); }
  for (const [t, a] of Object.entries(zusatz)) if (da(a)) { const b = taste(t, a); b.classList.add('klein'); b.setAttribute('aria-label', titel + ' ' + t); k.append(b); }
  if ((stand.haltbar || []).includes(name)) for (const s of [1, 3, 10]) { const b = taste(s + ' s', name, { halten: s * 1000 }); b.classList.add('klein'); b.setAttribute('aria-label', `${titel} ${s} Sekunden halten`); k.append(b); }
  return k;
}
function zeichneBereich() {
  for (const id of ['flug', 'tasten', 'figur']) if (tab !== 'cockpit') zeige(id, false);
  const an = !!BEREICHE[tab] || tab === 'system';
  zeige('bereich', an);
  if (!an) return;
  const schluessel = tab + '|' + stand.aktionen.join() + '|' + (stand.haltbar || []).join();
  if (schluessel !== schalterStand) {
    schalterStand = schluessel; malen = [];
    const da = a => stand.aktionen.includes(a), bekannt = new Set(alleAktionen());
    const gruppen = tab === 'system' ? { 'Weitere Aktionen': stand.aktionen.filter(a => !bekannt.has(a) && !a.startsWith('emote_')).map(a => [a.replaceAll('_', ' '), a]) } : BEREICHE[tab];
    $('schalter').replaceChildren(...Object.entries(gruppen).map(([titel, liste]) => {
      const frei = liste.filter(([, n, z = {}]) => [n, ...Object.values(z)].some(da));
      if (!frei.length) return '';
      const g = document.createElement('div'), h = document.createElement('h2'), r = document.createElement('div');
      h.textContent = titel; r.className = 'gitter'; r.append(...frei.map(e => schalter(e, da))); g.append(h, r); return g;
    }));
  }
  malen.forEach(f => f());
  for (const b of $('schalter').querySelectorAll('button')) b.disabled = stand.status !== 'verbunden';
  const l = (LISTEN[tab] || (() => []))().filter(Boolean), k = $('listen');
  while (k.childElementCount > l.length) k.lastChild.remove();
  l.forEach(([titel, paare], i) => {
    let d = k.children[i];
    if (!d) { d = document.createElement('div'); d.innerHTML = '<h2></h2><dl></dl>'; k.append(d); }
    d.firstChild.textContent = titel; liste(d.lastChild, paare);
  });
}
const LAMPE = { 0: '–', 1: 'in Ordnung', 2: 'aus', 3: 'Störung (blinkt)', 4: 'Störung', 5: 'Alarm (blinkt)', 6: 'Alarm' };
const EREIGNIS = { 1: 'Eingestiegen ins Spiel', 2: 'Gestorben', 3: 'Platz genommen', 4: 'Aufgestanden', 5: 'Wiederbelebt', 6: 'Kampfunfähig' };
const jaNein = w => w ? 'ja' : 'nein';
const LISTEN = {
  flug() {
    const f = m.fahrzeug?.zustand, w = f?.flug?.werte, e = f?.flug?.einstellungen, q = f?.quantum;
    return [w && ['Flugwerte', [['Tempo', zahl(w.tempo) + ' m/s'], ['Höhe über Null', w.hoehe === undefined ? '–' : strecke(w.hoehe)], ['Bodenabstand', strecke(w.bodenabstand)], ['Steigen', zahl(w.steigen) + ' m/s'], ['Kurs', kursDa() == null ? '–' : zahl(w.kurs) + '°'],
      ['Luftdichte', zahl(w.luftdichte, 2) + ' kg/m³'], ['G-Kraft', w.g ? `${zahl(w.g.wert, 1)} (Spitze ${zahl(w.g.max, 1)})` : '–'], ['Boost', w.boost ? `${w.boost.an ? 'an' : 'aus'}, Schub ${proz(w.boost.leistung || 0)}, Rest ${proz(w.boost.reserve)}` : '–']]],
    w && ['Reserven', [['Wasserstoff', reserveText('wasserstoff', w.wasserstoff)], ...(w.quantumtank === undefined ? [] : [['Quantumtreibstoff', proz(w.quantumtank)]])]],
    q && ['Quantum', [['Hochlauf', proz(q.hochlauf)], ['Kalibrierung', proz(q.kalibrierung)], ['Ziel', q.ziel?.text || '–'], ['Strecke', q.reststrecke === undefined ? '–' : strecke(q.reststrecke)], ['Ankunft', q.restzeit === undefined ? '–' : 'in ' + dauer(q.restzeit)]]],
    e && ['Weitere Einstellungen', [['Tempomat', e.tempomat ? jaNein(e.tempomat.aktiv) : '–'], ['Abstandswarner beim Landen', e.abstandLandung ? jaNein(e.abstandLandung.aktiv) : '–'], ['Bremse nutzt Boost', jaNein(e.bremseMitBoost)], ['G-Schutz aus bei Boost', jaNein(e.gschutzAusBeiBoost)], ['Namen im HUD', jaNein(e.hudNamen)], ['Kursvorhersage', jaNein(e.kursvorhersage)]]]];
  },
  schiff() {
    const f = m.fahrzeug?.zustand, w = f?.warnung, s = f?.strom;
    return [w && ['Warnlampen', [['Strom', w.strom], ['Waffen', w.waffen], ['Triebwerke', w.triebwerke], ['Schilde', w.schilde], ['Kühlung', w.kuehlung], ['Quantum', w.quantum], ['Radar', w.radar], ['Abstand', w.abstand], ['Treffer', w.treffer], ['Rakete', w.rakete]].map(([n, v]) => [n, LAMPE[v] || '–'])],
    s && ['Systeme', [['Kraftwerk', s.kraftwerk], ['Triebwerke', s.triebwerke], ['Waffen', s.waffen], ['Kühler', s.kuehler], ['Lebenserhaltung', s.lebenserhaltung], ['Schwerkraft', s.schwerkraft], ['Sensoren', s.sensoren], ['Schildgenerator', s.schilde], ['Schildemitter', s.schildemitter]].map(([n, v]) => [n, v ? 'an' : 'aus'])]];
  },
  waffen() {
    const w = m.waffen;
    return w ? [['Waffen', [['Gruppe', w.satz || String(w.satzNr + 1)], ...w.liste.map(x => [x.name, (x.bereit ? 'feuerbereit' : x.strom ? 'nicht bereit' : 'ohne Strom') + (x.imSatz ? '' : ', nicht in der Gruppe')])]],
      ['Gegenmaßnahmen', [...w.abwehr.map(a => [{ 1: 'Täuschkörper', 2: 'Störwolke' }[a.art] || 'Unbekannt', String(a.menge)]), ['Ersatzentfernung ohne Ziel', jaNein(w.einstellungen?.ersatzentfernung)]]]] : [['Waffen', [['Waffensteuerung', 'gerade nicht verfügbar']]]];
  },
  person() {
    const p = m.figur, v = p?.werte, u = p?.umgebung, z = p?.zustand;
    const anteil = n => v[n] && teil(v[n]);
    return [v && ['Reserven', [['Sauerstoff', reserveText('sauerstoff', anteil('sauerstoff'))], ['Essen', reserveText('hunger', anteil('hunger'))], ['Trinken', reserveText('durst', anteil('durst'))]]], v && ['Körper', [['Puls', zahl(v.puls)], ['Körpertemperatur', v.koerpertemperatur ? zahl(v.koerpertemperatur.wert, 1) + ' °C' : '–'], ['Rausch', ['nüchtern', 'angetrunken', 'betrunken', 'Überdosis'][v.rausch] || '–']]],
    u && ['Umgebung', [['Temperatur', zahl(u.temperatur) + ' °C'], ['Atembare Luft', jaNein(u.atembar)], ['Strahlung', zahl(u.strahlung || 0, 2)], ['Luftdruck', zahl(v?.druck || 0, 2) + ' atm'], ['Schwerkraft', zahl(v?.schwerkraft || 0, 2) + ' g'], ['Zuständigkeit', z?.ort?.recht?.text || '–'], ['Waffenruhe', jaNein(z?.ort?.waffenruhe)]]]];
  },
  system() {
    const t = m.spiel?.technik, k = m.kraft, achse = a => ['x', 'y', 'z'].map(n => zahl((a?.[n]?.widerstand || 0) * 100)).join(' / ') + ' %';
    const d = achse2 => ['x', 'y', 'z'].map(n => zahl((achse2?.[n]?.daempfung || 0) * 100)).join(' / ') + ' %';
    return [t ? ['Leistung', [['Bilder je Sekunde', zahl(t.fps)], ['Bildzeit', zahl(t.bildzeit, 1) + ' ms'], ['Hauptprozess', zahl(t.hauptzeit, 1) + ' ms'], ['Renderprozess', zahl(t.renderzeit, 1) + ' ms'], ['Grafikkarte', t.gpuzeit === undefined ? '–' : zahl(t.gpuzeit, 1) + ' ms'], ['Grafikspeicher', t.grafikspeicher ? `${zahl(t.grafikspeicher.belegt)} von ${zahl(t.grafikspeicher.verfuegbar)} MB` : '–']]]
      : ['Leistung', [['Bildrate und Server', 'im Spiel „Game Telemetry Debug Info“ auf Ja stellen']]],
    t && ['Server', [['Bilder je Sekunde', t.server ? zahl(t.server.fps) : '–'], ['Bildzeit', t.server ? `${zahl(t.server.kuerzeste)} bis ${zahl(t.server.laengste)} ms` : '–'], ['Hänger', t.server ? String(t.server.haenger) : '–'], ['Ping', t.netz ? zahl(t.netz.ping) + ' ms' : '–'], ['Paketverlust', t.netz ? zahl(t.netz.verlust, 1) + ' %' : '–'], ['Empfang / Senden', t.netz ? `${viel(t.netz.ein)} / ${viel(t.netz.aus)}` : '–'], ['Shard', t.shard || t.shardId || '–'], ['Zeit im Universum', t.universum ? new Date(t.universum).toLocaleString('de-DE', { timeZone: 'UTC' }) : '–']]],
    ['Ereignisse', (stand.ereignisse || []).length ? stand.ereignisse.slice(-8).reverse().map(e => [EREIGNIS[e.art] || 'Ereignis ' + e.art, new Date(e.zeit).toLocaleTimeString('de-DE')]) : [['Noch keine', '']]],
    k && ['Kraftrückmeldung', [['Waffenrückstoß', proz(k.feuer)], ['Rütteln am Stick', proz(k.ruettler)], ['Widerstand Drehung (x/y/z)', achse(k.drehung)], ['Dämpfung Drehung (x/y/z)', d(k.drehung)], ['Widerstand Schub (x/y/z)', achse(k.schub)], ['Dämpfung Schub (x/y/z)', d(k.schub)]]]];
  },
};

