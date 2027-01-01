// Bergbau-Seite: Scan-Zahl deuten, Brech-Rechner, Fundorte und Raffinerien. Rechnet nur, löst nichts im Spiel aus.
'use strict';
const SCHIFFE = { prospector: ['Prospector', 1, 1, 'shin_klein_s1'], mole: ['MOLE', 2, 3, 'grin_arbor_s2'], golem: ['Golem', 1, 1, 'drak_golem_s1'], hyun: ['Hyun', 1, 1, 'gama_hyun_s1'] };
const SCHROTT = [1700, 1850, 2000, 2400, 3000]; // Signaturen von Wrackteilen
// Welche Gesteine passen zu einer Scan-Zahl? Mehrere gleiche Steine zählen zusammen.
function deute(gesteine, zahl) {
  const l = [], wrack = SCHROTT.filter(s => zahl % s === 0 && zahl / s <= 12).map(s => zahl / s);
  for (const g of gesteine) for (let n = 1; n <= Math.max(12, g.max); n++) { const ab = zahl - g.sig * n; if (Math.abs(ab) <= zahl * 0.003) l.push({ g, n, ab, ueblich: n <= g.max }); }
  const genau = l.filter(x => !x.ab);
  return { genau: !!genau.length || !!wrack.length, wrack: wrack.length ? Math.min(...wrack) : 0, liste: (genau.length || wrack.length ? genau : l).sort((a, b) => b.ueblich - a.ueblich || Math.abs(a.ab) - Math.abs(b.ab) || a.n - b.n) };
}
// Kraft und Widerstand eines Lasers mit seinen Modulen. aktiv: gezündete Module mitrechnen
function laserwerte(laser, module, aktiv) {
  let kraft = laser.kraft, wider = 1 + laser.wider / 100, instabil = 1 + laser.instabil / 100;
  for (const m of module) if (aktiv || !m.aktiv) { kraft *= m.faktor; wider *= 1 + m.wider / 100; instabil *= 1 + m.instabil / 100; }
  return { kraft, wider, instabil };
}
// Ein Stein lädt sich auf, wenn Kraft × (1 − Widerstand) größer ist als Masse × 0,2. Nimmt so wenige Laser wie möglich.
const VERLUST = 0.2;
function brich(masse, widerstand, werte, gadget) {
  let best = null, hoechst = 0;
  for (let maske = 1; maske < 1 << werte.length; maske++) {
    const teil = werte.map((w, i) => [w, i]).filter(([, i]) => maske & 1 << i), kraft = teil.reduce((s, [w]) => s + w.kraft, 0);
    const wider = Math.max(0, Math.min(1, widerstand / 100 * teil.reduce((s, [w]) => s * w.wider, 1) * (gadget ? 1 + gadget.wider / 100 : 1)));
    const schub = wider < 1 ? masse * VERLUST / (1 - wider) / kraft : Infinity, neu = { geht: schub <= 1, schub, laser: teil.map(([, i]) => i), wider };
    hoechst = Math.max(hoechst, kraft * (1 - wider) / VERLUST);
    const besser = !best || (neu.geht !== best.geht ? neu.geht : neu.geht && neu.laser.length !== best.laser.length ? neu.laser.length < best.laser.length : neu.schub < best.schub);
    if (besser) best = neu;
  }
  return { ...best, hoechst };
}
if (typeof module !== 'undefined') module.exports = { deute, laserwerte, brich, SCHIFFE };

let gruben = null, grubenLaufen = false, erzOffen = '';
const GERAET = { schiff: 'Schiff', roc: 'ROC', hand: 'Handgerät' }, STUFE = { common: 'häufig', uncommon: 'ungewöhnlich', rare: 'selten', epic: 'sehr selten', legendary: 'legendär' };
const vz = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n).toLocaleString('de-DE', { useGrouping: false, maximumFractionDigits: 1 }) + ' %';
const bz = n => n.toLocaleString('de-DE', { useGrouping: false, maximumFractionDigits: 0 });
const auswahl = (titel, paare, wert, f) => { const s = el('select'); s.append(...paare.map(([w, t]) => new Option(t, w, false, w === wert))); s.addEventListener('change', () => f(s.value)); return el('label', [el('span', titel), s]); };
const getippt = {}; // bleibt beim Wechsel des Bereichs stehen
const zahlfeld = (titel, id, platz, max) => { const i = Object.assign(el('input'), { id, inputMode: 'decimal', autocomplete: 'off', maxLength: max, placeholder: platz, value: getippt[id] || '' }); i.addEventListener('input', () => { getippt[id] = i.value; zeichneWerkzeug(); }); return el('label', [el('span', titel), i]); };
const alsZahl = id => { const t = $(id).value.trim().replace(/\s/g, ''); return t ? Number(t.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')) : NaN; };
async function ladeGruben() { if (gruben || grubenLaufen) return; grubenLaufen = true; const g = await Quelle.bergbau(); grubenLaufen = false; gruben = g; zeichneWerkzeug(); }
// Gespeicherte Ausrüstung, geprüft gegen das, was es gibt
function ausruestung() {
  const b = eigenes.bergbau || {}, schiff = Object.hasOwn(SCHIFFE, b.schiff) ? b.schiff : 'prospector', [, groesse, anzahl, serie] = SCHIFFE[schiff];
  const laser = Array.from({ length: anzahl }, (_, i) => {
    const [id, ...mod] = String(b.laser?.[i] || '').split('|'), l = gruben.laser.find(x => x.id === id && x.groesse === groesse) || gruben.laser.find(x => x.id === serie);
    return { l, module: Array.from({ length: l.plaetze }, (_, j) => gruben.module.find(m => m.id === mod[j]) || null) };
  });
  return { schiff, laser, gadget: gruben.gadgets.find(g => g.id === b.gadget) || null };
}
const merkeAusruestung = a => sichere('bergbau', { schiff: a.schiff, gadget: a.gadget?.id || '', laser: a.laser.map(x => [x.l?.id || '', ...x.module.map(m => m?.id || '')].join('|')) });
const wirkung = m => [m.faktor && m.faktor !== 1 && 'Kraft ' + vz((m.faktor - 1) * 100), m.wider && 'Widerstand ' + vz(m.wider), m.instabil && 'Instabilität ' + vz(m.instabil), m.fenster && 'Ladefenster ' + vz(m.fenster)].filter(Boolean).join(', ');
function zeigeErz(id) { erzOffen = erzOffen === id ? '' : id; zeichneWerkzeug(); }

const SEITE_BERGBAU = {
  bau(k) {
    k.append(Object.assign(el('p', null, 'leise'), { id: 'g-info' }),
      el('section', [el('h2', 'Was ist das für ein Stein?'), el('div', [zahlfeld('Scan-Zahl', 'g-rs', 'zum Beispiel 7170', 9)], 'eingabe'), Object.assign(el('div', null, 'plaene'), { id: 'g-treffer' })]),
      el('section', [el('h2', 'Schaffe ich ihn?'), el('div', [zahlfeld('Masse', 'g-masse', 'aus dem Scan', 9), zahlfeld('Widerstand in %', 'g-wider', '0 bis 100', 5)], 'eingabe'), Object.assign(el('div', null, 'urteil'), { id: 'g-urteil' }), Object.assign(el('div'), { id: 'g-geraet' })]),
      el('section', [el('h2', 'Meine Bauliste'), Object.assign(el('div'), { id: 'bl-plaene' }), Object.assign(el('p', null, 'leise'), { id: 'bl-info' }), Object.assign(el('div', null, 'plaene'), { id: 'bl-stoffe' })]),
      el('section', [el('h2', 'Alle Gesteine'), Object.assign(el('div', null, 'plaene'), { id: 'g-alle' })]));
    ladeGruben(); ladeRezepte();
  },
  zeichne() {
    if (!gruben || gruben.fehler) return text('g-info', gruben?.fehler || 'Lade Bergbau-Daten …');
    text('g-info', `Spieldaten ${gruben.stand.split('.').slice(0, 3).join('.').replace('-LIVE', '')} vom Star Citizen Wiki, Raffinerien von UEX`);
    zeichneBauliste();
    const rs = alsZahl('g-rs');
    einmal('g-treffer', rs + erzOffen + !!kochbuch + JSON.stringify(eigenes.bauen), () => {
      if (!(rs > 0)) return $('g-rs').value.trim() ? [el('p', 'Das ist keine Zahl.', 'leise')] : [];
      const d = deute(gruben.gesteine, rs), z = d.liste.slice(0, 8).map(x => gesteinZeile(x.g, `${x.n === 1 ? 'einzelner Stein' : x.n + ' Steine'}${x.ueblich ? '' : ', ungewöhnlich viele'}${x.ab ? `, weicht um ${Math.abs(x.ab)} ab` : ''}`, true));
      if (d.wrack) z.push(el('p', d.wrack === 1 ? 'Kann auch ein Wrackteil sein.' : `Kann auch zu ${d.wrack} Wrackteilen gehören.`, 'leise'));
      if (!d.genau && z.length) z.unshift(el('p', 'Nichts passt genau. Am nächsten liegen:', 'leise'));
      return z.length ? z : [el('p', 'Dazu passt kein Gestein. Vielleicht liegen verschiedene Steine beieinander, dann flieg näher heran.', 'leise')];
    });
    einmal('g-alle', erzOffen, () => gruben.gesteine.map(g => gesteinZeile(g, `${bz(g.sig)} · ${GERAET[g.art]}${STUFE[g.stufe] ? ' · ' + STUFE[g.stufe] : ''}`)));
    const a = ausruestung();
    einmal('g-geraet', JSON.stringify(eigenes.bergbau), () => {
      const nurGroesse = SCHIFFE[a.schiff][1], neu = f => w => { const n = ausruestung(); f(n, w); merkeAusruestung(n); };
      return [el('div', [auswahl('Schiff', Object.entries(SCHIFFE).map(([id, s]) => [id, s[0]]), a.schiff, w => sichere('bergbau', { ...eigenes.bergbau, schiff: w, laser: [] })), auswahl('Gadget am Stein', [['', 'keins'], ...gruben.gadgets.map(g => [g.id, `${g.name} (${wirkung(g)})`])], a.gadget?.id || '', neu((n, w) => { n.gadget = gruben.gadgets.find(g => g.id === w); }))], 'eingabe'),
        ...a.laser.map((x, i) => el('div', [auswahl(a.laser.length > 1 ? 'Laser ' + (i + 1) : 'Laser', gruben.laser.filter(l => l.groesse === nurGroesse).map(l => [l.id, `${l.name} (Kraft ${bz(l.kraft)}, Widerstand ${vz(l.wider)})`]), x.l.id, neu((n, w) => { n.laser[i] = { l: gruben.laser.find(l => l.id === w), module: n.laser[i].module }; })),
          ...x.module.map((m, j) => auswahl('Modul ' + (j + 1), [['', 'leer'], ...gruben.module.map(o => [o.id, `${o.name}${o.aktiv ? ', zum Zünden' : ''}${wirkung(o) ? ' (' + wirkung(o) + ')' : ''}`])], m?.id || '', neu((n, w) => { n.laser[i].module[j] = gruben.module.find(o => o.id === w); })))], 'eingabe'))];
    });
    const masse = alsZahl('g-masse'), wider = alsZahl('g-wider');
    einmal('g-urteil', [masse, wider, JSON.stringify(eigenes.bergbau)].join('|'), () => {
      if (!(masse > 0) || !(wider >= 0 && wider <= 100)) return [el('p', 'Trag Masse und Widerstand aus dem Scan ein. Beim Widerstand geht 0 bis 100.', 'leise')];
      const rechne = (aktiv, g = a.gadget) => brich(masse, wider, a.laser.map(x => laserwerte(x.l, x.module.filter(Boolean), aktiv)), g), ruhe = rechne(false), zuend = a.laser.some(x => x.module.some(m => m?.aktiv)) ? rechne(true) : null;
      const e = ruhe.geht || !zuend ? ruhe : zuend, wer = r => a.laser.length > 1 ? ` mit Laser ${r.laser.map(i => i + 1).join(' und ')}` : '';
      const l = [el('strong', ruhe.geht ? 'Ja, das geht' + wer(ruhe) : zuend?.geht ? 'Ja, mit gezündeten Modulen' + wer(zuend).replace(' mit', ' an') : 'Nein, der Stein ist zu stark', e.geht ? 'gut' : 'schlecht')];
      if (e.geht) l.push(el('p', `Er lädt sich ab etwa ${Math.max(1, Math.ceil(e.schub * 100))} % Laserleistung auf. Fang knapp darüber an.`));
      if (e.hoechst >= 1) l.push(el('p', `Bei diesem Widerstand schaffst du höchstens Masse ${bz(Math.floor(e.hoechst))}.`, 'leise'));
      if (!e.geht) { const hilft = gruben.gadgets.filter(g => g.id !== a.gadget?.id && rechne(!!zuend, g).geht).map(g => g.name); l.push(el('p', hilft.length ? 'Reichen würde es mit dem Gadget ' + hilft.join(' oder ') + '.' : 'Auch ein anderes Gadget reicht nicht. Du brauchst mehr Laser oder ein anderes Schiff.')); }
      return l;
    });
  },
};
function gesteinZeile(g, dazu, mitBedarf) {
  const auf = knopf(g.name, () => zeigeErz(g.id), 'plan-name'), d = el('article', [el('div', [auf], 'plan-kopf')]); auf.append(el('small', dazu)); auf.setAttribute('aria-expanded', erzOffen === g.id);
  const noch = mitBedarf && nochGebraucht(g); if (noch) { d.append(el('p', 'Brauchst du noch: ' + noch, 'noch')); }
  if (erzOffen !== g.id) return d;
  const zeilen = l => el('ul', l.map(([a, b]) => el('li', [el('span', a), el('b', b)])), 'zeilen paare'), y = gruben.ertrag[g.name];
  d.append(el('div', [
    el('div', [el('h3', 'Darin steckt'), zeilen(g.teile.map(([n, a, b, p, q1, q2]) => [n + (q1 != null ? `, Qualität ${bz(q1)} bis ${bz(q2)}` : '') + (p < 1 ? `, in ${bz(p * 100)} % der Steine` : ''), a === b ? bz(a) + ' %' : `${bz(a)} bis ${bz(b)} %`]))]),
    el('div', [el('h3', 'Wo es vorkommt'), zeilen(g.orte.slice(0, 12).map(([o, s, t]) => [`${o} (${s})`, bz(t * 100) + ' %'])), el('p', `Anteil an allen Steinen dort, die man mit ${g.art === 'schiff' ? 'dem Schiff' : g.art === 'roc' ? 'dem ROC' : 'dem Handgerät'} abbaut.${g.orte.length > 12 ? ` ${g.orte.length - 12} weitere Orte haben weniger.` : ''}`, 'leise')]),
    y ? el('div', [el('h3', 'Beste Raffinerien'), zeilen(y.slice(0, 5).map(([o, s, w]) => [o.includes('(') ? o : `${o} (${s})`, vz(w)])), el('p', 'Ertrag gegenüber normal, von Spielern gemeldet.', 'leise')]) : null,
  ].filter(Boolean), 'gestein'));
  return d;
}
