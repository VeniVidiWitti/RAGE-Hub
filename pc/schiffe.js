// Schiffe mit Steckplätzen, passende Teile und Händler. Macht aus den großen Quelldateien eine kleine Fassung.
'use strict';
const fs = require('fs'), path = require('path'), { ARTEN, WERTE } = require('../oberflaeche/konfiguration'), ZIEL = path.join(__dirname, '..', 'daten', 'schiffe');
const NAMENLOS = /PLACEHOLDER|^@|^\s*$/, marke = l => (l || []).map(t => t.replace(/^\$/, ''));
const arten = l => (l || []).map(c => [c.Type, (c.SubTypes || []).filter(s => !s.startsWith('$'))]);
const zahl = (z, n = 0) => Number.isFinite(z) && z > 0 ? z.toLocaleString('de-DE', { useGrouping: false, maximumFractionDigits: n }) : '';
// Ein Kennwert je Teil, damit man in der Liste vergleichen kann
function kennwert(art, s) {
  const mit = (z, einheit, n) => zahl(z, n) && zahl(z, n) + ' ' + einheit;
  if (art === 'Shield') return mit(s.Shield?.MaxShieldHealth, 'Schildpunkte');
  if (art === 'PowerPlant') return mit(s.ResourceNetwork?.Generation?.Power, 'Strom');
  if (art === 'Cooler') return mit(s.ResourceNetwork?.Generation?.Coolant, 'Kühlung');
  if (art === 'QuantumDrive') return mit(s.QuantumDrive?.StandardJump?.DriveSpeed / 1e6, 'Mm/s');
  if (art === 'WeaponGun') return mit(s.Weapon?.Damage?.DpsTotal, 'Schaden/s');
  if (art === 'Missile' || art === 'Bomb') return mit(s.Missile?.DamageTotal ?? s.Bomb?.DamageTotal, 'Schaden');
  if (art === 'WeaponMining') return mit(s.MiningLaser?.PowerTransfer, 'Laserleistung');
  return '';
}
const platzAusTeil = p => ({ n: p.PortName, von: p.MinSize, bis: p.MaxSize, arten: arten(p.CompatibleTypes), req: marke(p.RequiredTags), tags: marke(p.PortTags), fest: !!p.Uneditable, da: p.EquippedItem || '' });
const wichtig = a => a.some(([t]) => t in ARTEN);
function teil(x) {
  const s = x.stdItem || {};
  return { id: x.reference, name: s.Name || x.name, art: x.type, unter: x.subType || '', g: x.size, note: s.DescriptionData?.Grade || '', klasse: s.DescriptionData?.Class || '', von: s.Manufacturer?.Code === 'UNKN' ? '' : s.Manufacturer?.Name || '', tags: marke(s.Tags), req: marke(s.RequiredTags), wert: kennwert(x.type, s) || '', w: (WERTE[x.type] || []).map(([, , wo, mal = 1]) => { const z = wo.split('.').reduce((o, k) => o?.[k], s); return Number.isFinite(z) ? +(z * mal).toFixed(3) : null; }), plaetze: (s.Ports || []).map(platzAusTeil).filter(p => wichtig(p.arten)) };
}
function verdichte(schiffe, roh) {
  const teile = roh.filter(x => x.type in ARTEN && !NAMENLOS.test(x.stdItem?.Name || x.name || '')).map(teil), kennt = new Map(teile.map(t => [t.id, t]));
  // Plätze ohne Bedeutung fallen weg, ihre wichtigen Kinder rücken auf
  const lauf = l => (l || []).flatMap(p => {
    const t = kennt.get(p.UUID), a = arten(p.CompatibleTypes), kinder = lauf(p.Loadout), typ = (p.Type || '').split('.')[0];
    if (!(wichtig(a) || typ in ARTEN) || (!p.Editable && !t && !kinder.length)) return kinder;
    return [{ n: p.HardpointName, von: p.MinSize, bis: p.MaxSize, arten: a, req: marke(p.RequiredTags), tags: marke(p.PortTags), fest: !p.Editable, da: t ? t.id : '', kinder }];
  });
  return { teile, schiffe: schiffe.filter(s => !NAMENLOS.test(s.Name || '')).map(s => ({ klasse: s.ClassName, name: s.Name, von: s.Manufacturer?.Name || '', flug: !!s.IsSpaceship, l: s.Length || 0, b: s.Width || 0, h: s.Height || 0, tags: marke(s.PortTags), plaetze: lauf(s.Loadout) })) };
}
const lies = (ordner, n) => JSON.parse(fs.readFileSync(path.join(ordner, n), 'utf8'));
function werft(ordner = ZIEL) {
  let o; try { o = lies(ordner, 'schiffe.json'); } catch (e) { return { fehler: e.code === 'ENOENT' ? 'Die Schiffsdaten fehlen auf diesem PC' : 'Die Schiffsdaten sind nicht lesbar', schiffe: [], teile: [] }; }
  return { version: o.version, schiffe: o.schiffe, teile: o.teile };
}
// Händler je Teil, das günstigste Angebot zuerst: { Teil: [[Platz, Preis, Zeit]] }
function angebote(teile, ordner = ZIEL) {
  let p; try { p = lies(ordner, 'preise.json'); } catch { return { geladen: 0, plaetze: {}, angebote: {} }; }
  const da = new Set(teile.map(t => t.id)), a = {};
  for (const [id, platz, preis, zeit] of p.preise) if (da.has(id) && p.plaetze[platz]) (a[id] ??= []).push([platz, preis, zeit]);
  for (const l of Object.values(a)) l.sort((x, y) => x[1] - y[1]);
  const orte = new Set(Object.values(a).flat().map(x => String(x[0]))); return { geladen: p.geladen, plaetze: Object.fromEntries(Object.entries(p.plaetze).filter(([k]) => orte.has(k))), angebote: a };
}
module.exports = { verdichte, werft, angebote, ZIEL };
