// Seite Konfiguration: Steckplätze eines Schiffs, passende Teile und Händler. Zeigt nur an, baut im Spiel nichts ein.
'use strict';
// Art aus den Spieldaten: [Gruppe, Stelle auf der Zeichnung von vorn (0) nach hinten (1)]
const ARTEN = { WeaponGun: ['Waffen', .34], Turret: ['Waffen', .4], UtilityTurret: ['Werkzeug', .2], ToolArm: ['Werkzeug', .2], MissileLauncher: ['Raketen und Bomben', .52], GroundVehicleMissileLauncher: ['Raketen und Bomben', .52], Missile: ['Raketen und Bomben', .52], BombLauncher: ['Raketen und Bomben', .58], Bomb: ['Raketen und Bomben', .58], Shield: ['Schilde', .47], PowerPlant: ['Kraftwerk', .62], Cooler: ['Kühler', .7], QuantumDrive: ['Quantenantrieb', .8], JumpDrive: ['Quantenantrieb', .8], Radar: ['Radar', .1], WeaponMining: ['Werkzeug', .2], SalvageHead: ['Werkzeug', .24], SalvageModifier: ['Werkzeug', .24], TractorBeam: ['Werkzeug', .3], TowingBeam: ['Werkzeug', .3], EMP: ['Sonstiges', .55], QuantumInterdictionGenerator: ['Sonstiges', .55], LifeSupportGenerator: ['Lebenserhaltung', .3], FlightController: ['Flugsteuerung', .22] };
const TEILNAME = { WeaponGun: 'Waffe', Turret: 'Aufhängung', UtilityTurret: 'Arm', ToolArm: 'Arm', MissileLauncher: 'Raketenhalter', GroundVehicleMissileLauncher: 'Raketenhalter', Missile: 'Rakete', BombLauncher: 'Bombenhalter', Bomb: 'Bombe', Shield: 'Schild', PowerPlant: 'Kraftwerk', Cooler: 'Kühler', QuantumDrive: 'Quantenantrieb', JumpDrive: 'Sprungmodul', Radar: 'Radar', WeaponMining: 'Bergbaulaser', SalvageHead: 'Bergungskopf', SalvageModifier: 'Bergungsmodul', TractorBeam: 'Traktorstrahl', TowingBeam: 'Schleppstrahl', EMP: 'EMP', QuantumInterdictionGenerator: 'Quantumfalle', LifeSupportGenerator: 'Lebenserhaltung', FlightController: 'Flugsteuerung' };
const KLASSE = { Military: 'Militär', Civilian: 'Zivil', Industrial: 'Industrie', Stealth: 'Tarnung', Competition: 'Rennen' };
const GRUPPENFOLGE = [...new Set(Object.values(ARTEN).map(a => a[0]))];
// Vergleichswerte je Art: [Name, Einheit, Stelle in den Spieldaten, Faktor, weniger ist besser]. Der erste ist der Hauptwert
const WERTE = {
  PowerPlant: [['Strom', '', 'ResourceNetwork.Generation.Power'], ['Haltbarkeit', '', 'Durability.Health'], ['Abstrahlung EM', '', 'Emission.Em.Maximum', 1, true]],
  Cooler: [['Kühlung', '', 'ResourceNetwork.Generation.Coolant'], ['Haltbarkeit', '', 'Durability.Health'], ['Stromverbrauch', '', 'ResourceNetwork.Usage.Power.Maximum', 1, true], ['Abstrahlung EM', '', 'Emission.Em.Maximum', 1, true]],
  Shield: [['Schildpunkte', '', 'Shield.MaxShieldHealth'], ['Aufladung', 'pro s', 'Shield.MaxShieldRegen'], ['Pause nach Treffer', 's', 'Shield.DamagedDelay', 1, true], ['Stromverbrauch', '', 'ResourceNetwork.Usage.Power.Maximum', 1, true]],
  QuantumDrive: [['Tempo', 'Mm/s', 'QuantumDrive.StandardJump.DriveSpeed', 1e-6], ['Aufladezeit', 's', 'QuantumDrive.StandardJump.SpoolUpTime', 1, true], ['Abkühlzeit', 's', 'QuantumDrive.StandardJump.CooldownTime', 1, true], ['Treibstoffverbrauch', '', 'QuantumDrive.FuelRate', 1e9, true]],
  WeaponGun: [['Schaden', 'pro s', 'Weapon.Damage.DpsTotal'], ['Schaden bei Dauerfeuer', 'pro s', 'Weapon.Damage.Sustained'], ['Reichweite', 'm', 'Weapon.EffectiveRange'], ['Geschosstempo', 'm/s', 'Ammunition.Speed']],
  Missile: [['Schaden', '', 'Missile.DamageTotal'], ['Reichweite', 'm', 'Missile.Distance'], ['Zielerfassung', 's', 'Missile.Targeting.LockTime', 1, true]], Bomb: [['Schaden', '', 'Bomb.DamageTotal']],
  Radar: [['Empfindlichkeit IR', '%', 'Radar.Sensitivity.IR', 100], ['Empfindlichkeit EM', '%', 'Radar.Sensitivity.EM', 100], ['Empfindlichkeit CS', '%', 'Radar.Sensitivity.CS', 100]],
  WeaponMining: [['Laserleistung', '', 'MiningLaser.PowerTransfer'], ['Abbauleistung', '', 'MiningLaser.ExtractionThroughput'], ['Beste Entfernung', 'm', 'MiningLaser.OptimalRange']],
  TractorBeam: [['Zugkraft', 'kN', 'TractorBeam.MaxForce', 1e-3], ['Reichweite', 'm', 'TractorBeam.MaxDistance']],
};
// Unterschied zum Serienteil in Prozent, nur bei gleicher Art: [{ name, einheit, wert, prozent, gut }]. prozent null = nicht vergleichbar
function vergleiche(t, serie) {
  return (WERTE[t?.art] || []).map(([name, einheit, , , wenig], i) => {
    const wert = t.w?.[i] ?? null, alt = serie?.art === t.art ? serie.w?.[i] ?? null : null, prozent = wert === null || !alt ? null : Math.round((wert / alt - 1) * 100) || 0;
    return { name, einheit, wenig: !!wenig, wert, prozent, gut: prozent ? (prozent > 0) !== !!wenig : null };
  }).filter(x => x.wert !== null);
}
// Passt das Teil auf den Platz? Art, Größe und die Kennzeichen beider Seiten müssen stimmen. Die Unterart zählt nur, wenn das Teil eine nennt (Quantenantriebe tun das nicht)
function teilPasst(t, p, schiffTags = [], halter = null) {
  return p.arten.some(([a, u]) => a === t.art && (!u.length || !t.unter || t.unter === 'UNDEFINED' || u.includes(t.unter))) && t.g >= p.von && t.g <= p.bis
    && p.req.every(x => t.tags.includes(x)) && t.req.every(x => p.tags.includes(x) || p.req.includes(x) || schiffTags.includes(x) || !!halter?.tags.includes(x));
}
// Alle Teile für einen Platz. Das Serienteil gehört immer dazu, gleichnamige erscheinen nur einmal
function teileFuer(p, teile, kennt, angebote, schiffTags, halter) {
  const serie = kennt.get(p.da), nach = new Map(); if (serie) nach.set(serie.name + serie.g, serie); if (p.fest) return [...nach.values()];
  for (const t of teile) if (teilPasst(t, p, schiffTags, halter)) { const s = t.name + t.g, da = nach.get(s); if (!da || (da !== serie && !angebote[da.id] && angebote[t.id])) nach.set(s, t); }
  return [...nach.values()];
}
// Händler zu einem Teil. UEX kennt je Name nur eine Fassung, deshalb zählen gleichnamige gleicher Art und Größe mit
function haendlerFuer(t, teile, angebote) {
  const l = angebote[t.id] || teile.filter(x => x.name === t.name && x.g === t.g && x.art === t.art).flatMap(x => angebote[x.id] || []), da = new Set();
  return [...l].sort((a, b) => a[1] - b[1]).filter(a => !da.has(a[0]) && da.add(a[0]));
}
// Manche Plätze nennen die Art ihres eigenen Serienteils nicht (Greifarm des ROC, Aufhängungen am Ursa). Dann gilt sie zusätzlich
const mitSerie = (p, kennt) => { const s = kennt.get(p.da); return s && !p.arten.some(([a]) => a === s.art) ? { ...p, arten: [...p.arten, [s.art, [s.unter]]] } : p; };
// Baum der Plätze mit der eigenen Auswahl, von oben nach unten. Ein anderes Teil bringt seine eigenen Plätze mit
function schiffsplaetze(schiff, wahl, kennt) {
  const aus = [], lauf = (l, vor, tiefe, halter, wurzel) => { const zahl = {}; for (const roh of l) {
    const p = mitSerie(roh, kennt);
    zahl[p.n] = (zahl[p.n] || 0) + 1; const id = vor + p.n + (zahl[p.n] > 1 ? '~' + zahl[p.n] : ''), serie = kennt.get(p.da) || null, w = !p.fest && kennt.get(wahl[id]);
    const eigen = w && w !== serie && teilPasst(w, p, schiff.tags, halter) ? w : null, teil = eigen || serie, art = teil?.art || p.arten.find(([a]) => a in ARTEN)?.[0] || 'Turret';
    aus.push({ id, p, tiefe, halter, serie, teil, eigen: !!eigen, art, wurzel: wurzel || id }); lauf(eigen ? eigen.plaetze : p.kinder || teil?.plaetze || [], id + '/', tiefe + 1, teil, wurzel || id);
  } }; lauf(schiff.plaetze, '', 0, null, ''); return aus;
}
// Lage aus dem Namen des Platzes in den Spieldaten. Genaue Koordinaten gibt es dort nicht
function platzLage(name) {
  const w = name.toLowerCase().replace(/hardpoint|class|weapon|missilerack/g, ' ').split(/[^a-z]+/), hat = (...x) => x.some(y => w.includes(y));
  const seite = hat('left', 'l', 'tl', 'bl') ? -1 : hat('right', 'r', 'tr', 'br') ? 1 : 0, tiefe = hat('nose', 'front', 'canard', 'chin') ? -1 : hat('rear', 'back', 'tail', 'aft') ? 1 : 0;
  return { seite, tiefe, fluegel: hat('wing', 'pylon', 'tip'), aussen: hat('outer', 'tip'), innen: hat('inner'), text: [seite < 0 ? 'links' : seite ? 'rechts' : '', tiefe < 0 ? 'vorn' : tiefe ? 'hinten' : '', hat('top', 'upper', 'tl', 'tr') ? 'oben' : hat('bottom', 'belly', 'lower', 'bl', 'br') ? 'unten' : '', hat('outer') ? 'außen' : hat('inner') ? 'innen' : ''].filter(Boolean).join(' ') };
}
// Punkte auf der Zeichnung (0 bis 1). Liegen welche zu dicht, rücken sie auseinander
function platzPunkte(wurzeln, abstand = .085) {
  const l = wurzeln.map((w, i) => { const g = platzLage(w.p.n), y = ARTEN[w.art]?.[1] ?? .5; return { id: w.id, x: .5 + g.seite * (g.aussen ? .4 : g.fluegel ? .3 : .17) + (g.seite ? 0 : ((i % 3) - 1) * .004), y: Math.min(.94, Math.max(.06, (g.fluegel ? Math.max(y, .5) : y) + g.tiefe * .24)) + i * .0005 }; });
  for (let r = 0; r < 120; r++) { let ruhig = true; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x || .001, dy = b.y - a.y || .001, d = Math.hypot(dx, dy); if (d >= abstand) continue; ruhig = false; const s = (abstand - d) / 2 / d; a.x -= dx * s; b.x += dx * s; a.y -= dy * s; b.y += dy * s; } for (const p of l) { p.x = Math.min(.96, Math.max(.04, p.x)); p.y = Math.min(.96, Math.max(.04, p.y)); } if (ruhig) break; }
  return l;
}
const schlicht = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\bedition\b/g, '').split(/[^a-z0-9]+/).filter(Boolean);
// Schiff zum Namen: alle Wörter müssen vorkommen, die einfachste Fassung gewinnt
function schiffNachName(schiffe, name) { const w = schlicht(name); return w.length ? schiffe.filter(s => { const n = schlicht(s.name + ' ' + s.von); return w.every(x => n.includes(x)); }).sort((a, b) => schlicht(a.name).length - schlicht(b.name).length || a.klasse.length - b.klasse.length)[0] || null : null; }
// Das Spiel meldet Klasse und Name. Hinter der Klasse kann eine laufende Nummer stehen
function schiffNachKlasse(schiffe, klasse, name) { const k = String(klasse || '').toLowerCase().replace(/_\d{4,}$/, ''); return (k && schiffe.find(s => s.klasse.toLowerCase() === k)) || schiffNachName(schiffe, name); }
if (typeof module !== 'undefined') module.exports = { ARTEN, WERTE, vergleiche, TEILNAME, teilPasst, teileFuer, haendlerFuer, schiffsplaetze, platzLage, platzPunkte, schiffNachName, schiffNachKlasse };

let kfWerft = null, kfKennt = new Map(), kfSchiffe = new Map(), kfHand = '', kfGemeldet = '', kfPlatz = '', kfLaedt = false;
async function ladeWerft() { if (kfWerft || kfLaedt) return; kfLaedt = true; const w = await Quelle.werft(); kfLaedt = false; kfKennt = new Map(w.teile.map(t => [t.id, t])); kfWerft = w; zeichneWerkzeug(); if (w.fehler) kfWerft = null; }
async function ladeSchiff(klasse) { if (kfSchiffe.has(klasse)) return; kfSchiffe.set(klasse, null); const s = await Quelle.schiff(klasse); if (s.fehler) { kfSchiffe.delete(klasse); return melde(s.fehler); } kfSchiffe.set(klasse, s); zeichneWerkzeug(); }
// Eigene Symbole je Gruppe, 24 x 24
const KF_BILD = { Waffen: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 7a5 5 0 1 0 .01 0', 'Raketen und Bomben': 'M12 3c3 3 3 6 3 11H9c0-5 0-8 3-11zM9 14l-3 4h3M15 14l3 4h-3M12 17v4', Schilde: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z', Kraftwerk: 'M13 3L6 13h5l-1 8 8-11h-5z', 'Kühler': 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9', Quantenantrieb: 'M4 6l6 6-6 6M12 6l6 6-6 6', Radar: 'M5 19a14 14 0 0 1 14-14M9 19a10 10 0 0 1 10-10M14 19a5 5 0 0 1 5-5', Werkzeug: 'M6 18L16 8M12 4c4 0 8 4 8 8M4 20l2-2', Sonstiges: 'M12 5v14M5 12h14', Lebenserhaltung: 'M12 20C5 15 4 11 5 8c1-3 5-3 7 0 2-3 6-3 7 0 1 3 0 7-7 12z', Flugsteuerung: 'M12 3l4 9h5l-9 9-9-9h5z' };
const kfSymbol = art => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${KF_BILD[ARTEN[art]?.[0]] || KF_BILD.Sonstiges}"/>`; return s; };
const kfGeld = z => z.toLocaleString('de-DE', { useGrouping: false }) + ' aUEC';
// Prozent in Farbe: Grün ist besser, Rot schlechter als das Serienteil
const kfProzent = v => !v || v.prozent === null ? null : el('span', v.prozent ? `${v.prozent > 0 ? '+' : '−'}${Math.abs(v.prozent).toLocaleString('de-DE', { useGrouping: false })} %` : 'gleich', 'kf-prozent' + (v.prozent ? v.gut ? ' besser' : ' schlechter' : ''));
const kfWahl = klasse => (eigenes.konfig || {})[klasse] || {};
function kfSetze(klasse, wahl) { const k = { ...eigenes.konfig }; if (Object.keys(wahl).length) k[klasse] = wahl; else delete k[klasse]; return sichere('konfig', k); }
// Eigene, schlichte Zeichnung von oben, nur Länge und Breite stammen vom Schiff
function kfZeichnung(s) {
  const v = Math.min(1.15, Math.max(.3, (s.b || 10) / (s.l || 20))), h = Math.min(520, 440 / v), b = h * v, r = Math.min(b * .3, h * .16), o = 280 - h / 2, u = 280 + h / 2, x = d => 240 + d, y = f => o + h * f, f = b / 2, breit = v > .5;
  const halb = k => `M240 ${o}L${x(k * r * .55)} ${y(.13)}L${x(k * r)} ${y(.33)}` + (breit ? `L${x(k * f)} ${y(.62)}L${x(k * f)} ${y(.76)}L${x(k * r * 1.1)} ${y(.74)}` : `L${x(k * f)} ${y(.4)}L${x(k * f)} ${y(.82)}L${x(k * r)} ${y(.86)}`) + `L${x(k * r * .9)} ${y(.95)}L${x(k * r * .35)} ${u}L240 ${u}`;
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', '0 0 480 560'); e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<g class="kf-rumpf"><path d="${halb(1)}"/><path d="${halb(-1)}"/></g><g class="kf-linien"><path d="M240 ${y(.09)}l${r * .3} ${h * .07}l${-r * .3} ${h * .09}l${-r * .3} ${-h * .09}z"/><path d="M${x(-r)} ${y(.33)}H${x(r)}M${x(-r * .95)} ${y(.6)}H${x(r * .95)}M${x(-r * .95)} ${y(.86)}H${x(r * .95)}"/></g><g class="kf-duesen"><path d="M${x(-r * .75)} ${y(.95)}h${r * .4}v10h${-r * .4}zM${x(r * .35)} ${y(.95)}h${r * .4}v10h${-r * .4}z"/></g>`;
  return { e, o, h, b };
}
const SEITE_KONFIG = {
  bau(k) {
    const wahl = Object.assign(el('select'), { id: 'kf-schiff' }); wahl.addEventListener('change', () => { kfHand = wahl.value; kfPlatz = ''; zeichneWerkzeug(); }); const l = el('label', 'Schiff'); l.append(wahl);
    k.append(el('div', [el('div', [l], 'eingabe'), Object.assign(el('p', null, 'leise'), { id: 'kf-info' })], 'kf-kopf'), el('div', [Object.assign(el('div'), { id: 'kf-bild' }), Object.assign(el('section'), { id: 'kf-teil' })], 'kf-feld'), Object.assign(el('div'), { id: 'kf-liste' }), Object.assign(el('div'), { id: 'kf-fuss' })); ladeWerft();
  },
  zeichne() {
    const w = kfWerft; if (!w) return text('kf-info', 'Lade Schiffe und Teile …'); if (w.fehler) return text('kf-info', w.fehler);
    const f = m?.fahrzeug?.zustand, gemeldet = f ? schiffNachKlasse(w.schiffe, f.klasse, f.name)?.klasse || '' : '';
    if (gemeldet !== kfGemeldet) { if (gemeldet) { kfHand = ''; kfPlatz = ''; } kfGemeldet = gemeldet; }
    const meine = [...new Set(hangar().schiffe.map(s => schiffNachName(w.schiffe, s.name)?.klasse).filter(Boolean))], klasse = kfHand || gemeldet || meine[0] || w.schiffe[0]?.klasse || '';
    einmal('kf-schiff', JSON.stringify([gemeldet, meine]), () => {
      const nach = new Map(w.schiffe.map(s => [s.klasse, s])), gr = (t, x) => { const g = document.createElement('optgroup'); g.label = t; g.append(...x.map(s => new Option(s.name, s.klasse))); return g; }, da = new Set([gemeldet, ...meine]);
      return [gemeldet && gr('Du sitzt in', [nach.get(gemeldet)]), gr('Mein Hangar', meine.filter(x => x !== gemeldet).map(x => nach.get(x))), gr('Alle', w.schiffe.filter(s => !da.has(s.klasse)))].filter(g => g && g.childElementCount);
    });
    if ($('kf-schiff').value !== klasse) $('kf-schiff').value = klasse;
    const s = kfSchiffe.get(klasse); if (!s) { ladeSchiff(klasse); return; }
    const gewaehlt = kfWahl(klasse), plaetze = schiffsplaetze(s, gewaehlt, kfKennt), wurzeln = plaetze.filter(x => x.id === x.wurzel), glieder = id => plaetze.filter(x => x.wurzel === id);
    // Angetippt wird die Stelle am Schiff. Gemeint ist meist die Waffe oder Rakete darin, nicht ihre Halterung
    const ziel = id => { const l = glieder(id), frei = l.filter(x => !x.p.fest); return (frei.find(x => !['Turret', 'MissileLauncher', 'GroundVehicleMissileLauncher', 'BombLauncher'].includes(x.art)) || frei[0] || l[0])?.id || ''; };
    if (!plaetze.some(x => x.id === kfPlatz)) kfPlatz = ziel((wurzeln.find(x => ['Turret', 'WeaponGun'].includes(x.art) && glieder(x.id).some(y => !y.p.fest)) || wurzeln.find(x => !x.p.fest) || wurzeln[0])?.id);
    const p = plaetze.find(x => x.id === kfPlatz), geaendert = plaetze.filter(x => x.eigen).length, waehlePlatz = id => { kfPlatz = id; zeichneWerkzeug(); };
    text('kf-info', !f && !kfHand ? 'Du sitzt in keinem Schiff, das vom Spiel gemeldet wird. Gezeigt wird die Serienausstattung, wähle links dein Schiff.' : 'Gezeigt wird die Serienausstattung mit deiner Auswahl. Was wirklich eingebaut ist, verrät das Spiel nicht.');
    const schluessel = klasse + JSON.stringify(gewaehlt), namen = new Map(), zahl = {};
    // Lage der Halterung gilt auch für das Teil darin. Bleiben Namen gleich, wird gezählt
    for (const x of plaetze) { const wo = platzLage(x.p.n).text || platzLage(x.id.split('/').at(-2) || '').text || platzLage(x.wurzel).text, n = (x.art === 'Turret' && /turret/i.test(x.teil?.name || '') ? 'Turm' : TEILNAME[x.art] || 'Teil') + (wo ? ' ' + wo : ''); namen.set(x.id, n); zahl[n] = (zahl[n] || 0) + 1; }
    const lauf = {}; for (const [id, n] of namen) if (zahl[n] > 1) namen.set(id, n + ' ' + (lauf[n] = (lauf[n] || 0) + 1)); const titel = x => namen.get(x.id);
    einmal('kf-bild', schluessel + kfPlatz, () => {
      const z = kfZeichnung(s), viele = wurzeln.length > 30; return [z.e, ...platzPunkte(wurzeln, viele ? .07 : .095).map(q => { const x = wurzeln.find(y => y.id === q.id), b = knopf('', () => waehlePlatz(ziel(q.id)), 'kf-punkt'); b.append(kfSymbol((glieder(q.id).find(y => y.art !== 'Turret') || x).art)); b.style.left = q.x * 100 + '%'; b.style.top = q.y * 100 + '%'; b.classList.toggle('klein', viele); b.classList.toggle('eigen', plaetze.some(y => y.wurzel === q.id && y.eigen)); b.classList.toggle('fest', glieder(q.id).every(y => y.p.fest)); b.setAttribute('aria-pressed', p?.wurzel === q.id); b.setAttribute('aria-label', titel(x)); return b; })];
    });
    einmal('kf-teil', schluessel + kfPlatz + w.geladen, () => {
      if (!p) return [el('p', 'Für dieses Schiff stehen keine Steckplätze in den Spieldaten.')];
      const l = teileFuer(p.p, w.teile, kfKennt, w.angebote, s.tags, p.halter).sort((a, b) => b.g - a.g || (b.w?.[0] || 0) - (a.w?.[0] || 0) || a.name.localeCompare(b.name, 'de')), preis = t => haendlerFuer(t, w.teile, w.angebote)[0]?.[1];
      const waehle1 = id => { const n = { ...gewaehlt }; for (const a of Object.keys(n)) if (a === p.id || a.startsWith(p.id + '/')) delete n[a]; if (id && id !== p.serie?.id) n[p.id] = id; if (JSON.stringify(n) === JSON.stringify(gewaehlt)) zu(false); else kfSetze(klasse, n); };
      // Eigene Auswahlliste, weil Android in seiner keine Farben zeigt
      const inhalt = t => [el('span', [el('b', t ? t.name : 'Leer'), el('span', t ? [t === p.serie && 'Serie', !t.wert && 'Größe ' + t.g, t.note && 'Güte ' + t.note, KLASSE[t.klasse] || t.klasse, t.wert, preis(t) && 'ab ' + kfGeld(preis(t))].filter(Boolean).join(' · ') : 'ab Werk')], 'kf-name'), t && t !== p.serie && kfProzent(vergleiche(t, p.serie)[0])].filter(Boolean);
      const option = t => { const b = knopf('', () => waehle1(t?.id || ''), 'kf-option'); b.append(...inhalt(t)); b.setAttribute('aria-pressed', (t?.id || '') === (p.teil?.id || '')); return b; };
      const gr = (t, x) => x.length ? [el('p', t, 'leise'), ...x.map(option)] : [], liste = el('div', [...(p.serie ? [] : [option(null)]), ...gr('Im Handel', l.filter(preis)), ...gr('Kein Händler gemeldet', l.filter(t => !preis(t)))], 'kf-optionen'), auf = knopf('', () => zu(liste.hidden), 'kf-option');
      const zu = an => { liste.hidden = !an; auf.setAttribute('aria-expanded', an); if (an) { const da = liste.querySelector('[aria-pressed=true]'); if (da) liste.scrollTop = da.offsetTop - liste.offsetTop - 60; } };
      auf.id = 'kf-wahl'; auf.append(...inhalt(p.teil)); auf.disabled = p.p.fest; zu(false);
      const lab = el('div', [el('p', p.p.fest ? 'Fest eingebaut' : l.length === 1 ? 'Nur ein passendes Teil' : `${l.length} passende Teile, zum Auswählen antippen`, 'leise'), auf, liste]), werte = vergleiche(p.teil, p.serie);
      const kauf = p.teil ? haendlerFuer(p.teil, w.teile, w.angebote) : [], groesse = p.p.von === p.p.bis ? 'Größe ' + p.p.bis : `Größe ${p.p.von} bis ${p.p.bis}`;
      const mit = glieder(p.wurzel);
      return [el('h2', titel(p)), mit.length > 1 && el('div', mit.map(x => { const b = knopf(titel(x), () => waehlePlatz(x.id), 'kf-mit'); b.setAttribute('aria-pressed', x.id === p.id); return b; }), 'kf-reihe'), el('p', [groesse, p.halter && 'in ' + p.halter.name, p.eigen && 'geändert, Serie ist ' + (p.serie?.name || 'leer')].filter(Boolean).join(' · '), 'leise'), lab,
        p.teil && el('p', [p.teil.von, 'Größe ' + p.teil.g, p.teil.note && 'Güte ' + p.teil.note, KLASSE[p.teil.klasse] || p.teil.klasse].filter(Boolean).join(' · ')),
        werte.length && el('ul', werte.map(v => el('li', [el('span', v.name + (v.wenig ? ' (weniger ist besser)' : '')), el('b', [v.wert.toLocaleString('de-DE', { useGrouping: false, maximumFractionDigits: v.wert < 100 ? 1 : 0 }), v.einheit].filter(Boolean).join(' ')), p.eigen && kfProzent(v)].filter(Boolean))), 'kf-werte'), p.eigen && werte.some(v => v.prozent !== null) && el('p', 'Verglichen mit dem Serienteil ' + p.serie.name + '. Grün ist besser, Rot ist schlechter.', 'leise'),
        p.teil && el('h3', 'Hier kaufen'), p.teil && el('ul', kauf.length ? kauf.map(([o, g, z]) => { const [n, ort, sys] = w.plaetze[o], tage = Math.max(0, Math.floor((Date.now() / 1000 - z) / 86400)); return el('li', [el('div', [el('b', n), el('span', [ort, sys].filter(Boolean).join(', ') + ' · ' + (tage ? `vor ${tage} ${tage === 1 ? 'Tag' : 'Tagen'} gemeldet` : 'heute gemeldet'))]), el('strong', kfGeld(g))]); }) : [el('li', p.p.fest ? 'Dieses Teil ist fest eingebaut und lässt sich nicht tauschen.' : w.geladen ? 'Dafür hat bei UEX niemand einen Händler gemeldet. Manche Teile gibt es nur als Beute, Belohnung oder zum Selberbauen.' : 'Die Preise der Teile fehlen noch.')], 'karten')].filter(Boolean);
    });
    einmal('kf-liste', schluessel + kfPlatz, () => GRUPPENFOLGE.map(g => [g, plaetze.filter(x => ARTEN[x.art]?.[0] === g)]).filter(([, l]) => l.length).map(([g, l]) => el('section', [el('h2', g), el('div', l.map(x => { const b = knopf('', () => { waehlePlatz(x.id); $('kf-teil').scrollIntoView({ block: 'nearest' }); }, 'kf-zeile'); b.append(el('b', titel(x)), el('span', x.teil?.name || 'leer')); const pz = x.eigen && kfProzent(vergleiche(x.teil, x.serie)[0]); if (pz) b.append(pz); b.classList.toggle('eigen', x.eigen); b.setAttribute('aria-pressed', x.id === kfPlatz); return b; }), 'kf-gitter')])));
    einmal('kf-fuss', schluessel + geaendert + w.geladen, () => [geaendert ? el('div', [el('p', geaendert === 1 ? 'Ein Teil ist geändert.' : geaendert + ' Teile sind geändert.'), loesche(() => kfSetze(klasse, {}), 'Alles auf Serie zurück')], 'kf-kopf') : null,
      el('div', [el('p', `Die Zeichnung ist ein eigenes Schema nach Länge und Breite des Schiffs (${s.l} × ${s.b} m). Die Lage der Punkte kommt aus den Namen der Steckplätze und ist ungefähr. Spieldaten ${w.version}, Preise von Spielern bei UEX gemeldet${w.geladen ? ', geladen ' + new Date(w.geladen).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + ', Abgleich alle 6 Stunden' : ''}.`, 'leise'),
        knopf('Preise der Teile neu laden', async b => { b.disabled = true; b.textContent = 'Lade …'; const a = await Quelle.neueTeilPreise(); if (a.fehler) { melde(a.fehler); b.disabled = false; b.textContent = 'Preise der Teile neu laden'; return; } kfWerft = null; gebaut.delete('kf-fuss'); await ladeWerft(); melde('Preise der Teile sind neu geladen'); }, 'leicht')], 'kf-kopf')].filter(Boolean));
  },
};
