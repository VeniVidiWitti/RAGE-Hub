// Rezepte und Bauliste: verbindet Baupläne, Vorrat und Gesteine. Rechnet nur, löst nichts im Spiel aus.
'use strict';
const planNorm = t => t.normalize('NFKC').replace(/\((?:\w{3}\/\d\/\w|\d+ Varianten[^)]*|Item [^)]*)\)/gi, '').toLowerCase().replace(/[“”„"'’‘]/g, '').replace(/[^a-z0-9äöüß]+/g, ' ').trim();
const rund = n => Math.round(n * 1000) / 1000, stoffId = (n, q) => q ? n + '|' + q : n;
// Was brauchen alle Einträge der Bauliste zusammen? Zutaten zur Auswahl lassen sich nicht ausrechnen und stehen in offen.
function bedarf(plaene, finde) {
  const stoffe = new Map(), offen = [];
  for (const p of plaene) for (const g of finde(p.id)?.gruppen || []) {
    if (g.wahl) { offen.push(p.name); continue; }
    for (const [name, menge, art, q] of g.zutaten) { const id = stoffId(name, q), s = stoffe.get(id) || { id, name, q, art, menge: 0 }; s.menge = rund(s.menge + menge * p.n); stoffe.set(id, s); }
  }
  return { stoffe: [...stoffe.values()].sort((a, b) => a.name.localeCompare(b.name) || a.q - b.q), offen: [...new Set(offen)] };
}
if (typeof module !== 'undefined') module.exports = { planNorm, bedarf, rund };

let kochbuch = null, kochbuchLaeuft = false; const nachRezept = new Map(), nachNorm = new Map();
async function ladeRezepte() {
  if (kochbuch || kochbuchLaeuft) return; kochbuchLaeuft = true;
  const k = await Quelle.rezepte(); kochbuchLaeuft = false; kochbuch = k;
  for (const r of k.liste || []) { nachRezept.set(r.id, r); const n = planNorm(r.name); nachNorm.set(n, [...(nachNorm.get(n) || []), r]); }
  zeichneWerkzeug();
}
const WIRKT = { Integrity: 'Haltbarkeit', 'Impact Force': 'Wucht', 'Coolant Rating': 'Kühlleistung', 'Full Strength Dist.': 'Reichweite bei voller Kraft', 'Max. Distance': 'Reichweite', 'Beam Force': 'Strahlkraft', 'Max. Volume': 'Volumen', 'Laser Power': 'Laserkraft', 'Power Pips': 'Energiepunkte', 'Quantum Speed': 'Quantumtempo', 'Quantum Fuel Burn': 'Quantumverbrauch', 'Min. Assist Distance': 'Zielhilfe nah', 'Max. Assist Distance': 'Zielhilfe fern', 'Max. Shield Strength': 'Schildstärke', Efficiency: 'Wirkungsgrad', Radius: 'Radius', Speed: 'Tempo', 'Recoil Smoothness': 'Rückstoß', 'Recoil Handling': 'Rückstoß', 'Recoil Kick': 'Rückstoß', 'Fire Rate': 'Feuerrate', 'Damage Mitigation': 'Schadensschutz', 'Min Temp': 'Kälteschutz', 'Max Temp': 'Hitzeschutz', 'Radiation Dissipation': 'Strahlungsabbau' };
const mengeText = (m, art) => rund(m).toLocaleString('de-DE', { maximumFractionDigits: 3 }) + ' ' + art;
const bauen = () => ({ plaene: [], lager: [], ...eigenes.bauen });
const imLager = id => bauen().lager.find(l => l.id === id)?.menge || 0;
const lagerMit = (lager, id, menge) => [...lager.filter(l => l.id !== id), ...(menge > 0 ? [{ id, menge: rund(menge) }] : [])];
function setzeAnzahl(r, n) { const b = bauen(), da = b.plaene.some(p => p.id === r.id); return sichere('bauen', { ...b, plaene: n < 1 ? b.plaene.filter(p => p.id !== r.id) : da ? b.plaene.map(p => p.id === r.id ? { ...p, n } : p) : [...b.plaene, { id: r.id, name: r.name + (r.groesse >= 0 && nachNorm.get(planNorm(r.name))?.length > 1 ? ', Größe ' + r.groesse : ''), n }] }); }
// Einmal gebaut: Anzahl senken und die Zutaten vom Vorrat abziehen
function istGebaut(p) { const b = bauen(); let lager = b.lager; for (const s of bedarf([{ ...p, n: 1 }], id => nachRezept.get(id)).stoffe) lager = lagerMit(lager, s.id, (lager.find(l => l.id === s.id)?.menge || 0) - s.menge); sichere('bauen', { lager, plaene: p.n > 1 ? b.plaene.map(x => x.id === p.id ? { ...x, n: x.n - 1 } : x) : b.plaene.filter(x => x.id !== p.id) }); }
// Was fehlt noch von den Erzen, die in einem Gestein stecken?
function nochGebraucht(g) { if (!kochbuch) return ''; return bedarf(bauen().plaene, id => nachRezept.get(id)).stoffe.filter(s => g.teile.some(t => t[0] === steinName(s.name)) && s.menge > imLager(s.id)).map(s => `${s.name} ${mengeText(s.menge - imLager(s.id), s.art)}`).join(', '); }
const steinName = n => n === 'Pressurized Ice' ? 'Ice' : n;
const steineMit = n => { const s = steinName(n), l = (gruben?.gesteine || []).filter(g => g.teile.some(t => t[0] === s)); return l.filter(g => g.name === s).concat(l.filter(g => g.name !== s)); };

function rezeptAnzeige(name) {
  if (!kochbuch) return el('p', 'Lade Rezepte …', 'leise');
  const l = nachNorm.get(planNorm(name)) || []; if (!l.length) return el('p', kochbuch.fehler || 'Zu diesem Bauplan ist kein Rezept bekannt.', 'leise');
  return el('div', l.map(r => {
    const n = bauen().plaene.find(p => p.id === r.id)?.n || 0, b = knopf(n ? 'Steht auf der Bauliste' : 'Auf die Bauliste', () => setzeAnzahl(r, n ? 0 : 1), 'leicht'); b.setAttribute('aria-pressed', !!n);
    return el('section', [el('h3', `Rezept${l.length > 1 && r.groesse >= 0 ? ' für Größe ' + r.groesse : ''}, Bauzeit ${rest(r.dauer * 1000)}`),
      el('ul', r.gruppen.flatMap(g => [g.wahl ? el('li', el('span', `Davon ${g.wahl} auswählen:`)) : null, ...g.zutaten.map(([z, m, art, q]) => el('li', [el('span', [z + (q ? ` ab Qualität ${q}` : ''), g.wirkt.length ? 'gute Qualität hilft: ' + [...new Set(g.wirkt.map(w => WIRKT[w] || w))].join(', ') : ''].filter(Boolean).join(' · ')), el('b', mengeText(m, art))]))].filter(Boolean)), 'zeilen paare'), b]);
  }), 'rezept');
}

let stoffOffen = '';
function zeichneBauliste() {
  const b = bauen(), { stoffe, offen } = kochbuch ? bedarf(b.plaene, id => nachRezept.get(id)) : { stoffe: [], offen: [] };
  einmal('bl-plaene', JSON.stringify(b.plaene) + !!kochbuch, () => {
    if (!b.plaene.length) return [el('p', 'Noch leer. Öffne unter Baupläne einen Bauplan und tippe auf „Auf die Bauliste“.', 'leise')];
    return [el('ul', b.plaene.map(p => { const w = knopf('−', () => setzeAnzahl(p, p.n - 1), 'leicht'), m = knopf('+', () => setzeAnzahl(p, Math.min(99, p.n + 1)), 'leicht'); w.setAttribute('aria-label', p.name + ' weniger'); m.setAttribute('aria-label', p.name + ' mehr'); return el('li', [el('div', el('b', p.name)), w, el('strong', String(p.n)), m, loesche(() => istGebaut(p), 'Gebaut')]); }), 'karten')];
  });
  einmal('bl-stoffe', JSON.stringify(b.plaene) + stoffOffen + erzOffen + !!kochbuch + !!gruben?.gesteine, () => stoffe.map(s => {
    const auf = knopf(s.name + (s.q ? ` ab Qualität ${s.q}` : ''), () => { stoffOffen = stoffOffen === s.id ? '' : s.id; zeichneWerkzeug(); }, 'plan-name'); auf.append(Object.assign(el('small'), { id: 'fehlt-' + s.id })); auf.setAttribute('aria-expanded', stoffOffen === s.id);
    const i = Object.assign(el('input'), { inputMode: 'decimal', maxLength: 9, placeholder: '0', value: imLager(s.id) ? String(imLager(s.id)).replace('.', ',') : '' }); i.setAttribute('aria-label', `Vorrat ${s.name} in ${s.art}`);
    i.addEventListener('change', () => { const n = i.value.trim() ? Number(i.value.trim().replace(',', '.')) : 0; if (!(n >= 0 && n < 1e6)) { melde('Der Vorrat muss eine Zahl sein, zum Beispiel 0,36'); i.value = imLager(s.id) ? String(imLager(s.id)).replace('.', ',') : ''; return; } sichere('bauen', { ...bauen(), lager: lagerMit(bauen().lager, s.id, n) }); });
    const d = el('article', [el('div', [auf, el('label', [el('span', 'Vorrat'), i], 'vorrat')], 'plan-kopf')]);
    if (stoffOffen === s.id) { const l = steineMit(s.name); d.append(el('div', l.length ? l.slice(0, 6).map(g => gesteinZeile(g, `Scan-Zahl ${bz(g.sig)} · ${GERAET[g.art]}`)) : [el('p', 'Dazu steht in den Bergbau-Daten kein Fundort.', 'leise')], 'plaene innen')); }
    return d;
  }));
  for (const s of stoffe) { const f = rund(s.menge - imLager(s.id)); text('fehlt-' + s.id, f > 0 ? `fehlt ${mengeText(f, s.art)} von ${mengeText(s.menge, s.art)}` : `reicht, gebraucht ${mengeText(s.menge, s.art)}`); $('fehlt-' + s.id).classList.toggle('gut', f <= 0); }
  text('bl-info', kochbuch?.fehler || (offen.length ? `Bei ${offen.join(', ')} wählst du Zutaten selbst aus, sie sind hier nicht mitgerechnet.` : stoffe.length ? 'SCU sind raffinierte Mengen. Tippe auf ein Material, um zu sehen, wo du es findest.' : ''));
}
