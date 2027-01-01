// Macht aus den geladenen Rohdaten (daten/bergbau/quelle) die kleine Tabelle für die Bergbau-Seite.
'use strict';
const fs = require('fs'), path = require('path');
const ORDNER = path.join(__dirname, '..', 'daten', 'bergbau', 'quelle');
const kurz = n => n.replace(/\s*\((Ore|Raw|R|Pure)\)$/, '').replace(/^Raw /, '');
const ART = { SpaceShip_Mineables: 'schiff', GroundVehicle_Mineables: 'roc', FPS_Mineables: 'hand', 'FPS mineables': 'hand' };
const ORTSNAME = { HPP_AaronHalo: 'Aaron-Halo-Gürtel', HPP_Stanton2c_Belt: 'Ring um Yela', HPP_Pyro_DeepSpaceAsteroids: 'Freier Raum in Pyro', AsteroidCluster_Medium_Yield: 'Asteroidenhaufen, mittlerer Ertrag', AsteroidCluster_Low_Yield: 'Asteroidenhaufen, geringer Ertrag' };
const OHNE_ORT = /ResourceRush|Lagrange_(G|Occupied)$/; // in den Daten steht kein Ort dazu, den man anfliegen kann
// Wracks: wie groß ist ihr Anteil an allem, was an einem Ort liegt, und welche ganzen Schiffe gibt es dort?
function wrackteil(roh, orte) {
  const wracks = [], ganz = [...roh.values()].filter(x => /^SalvageableDebris_/.test(x.Key));
  for (const p of orte) {
    if (OHNE_ORT.test(p.Provider.Name) || /Graveyard|SpaceDerelict/.test(p.Provider.Name)) continue;
    const alle = p.Groups.reduce((s, g) => s + (g.GroupProbability || 0), 0), g = p.Groups.filter(g => /^Salvage_/.test(g.GroupName)); if (!g.length || !alle) continue;
    const schiffe = [...new Set(g.flatMap(x => x.Deposits.map(d => ganz.find(y => y.UUID === d.ResourceUUID)?.Name)).filter(Boolean))];
    for (const sys of new Set(p.Locations.map(o => o.System))) wracks.push({ ort: ORTSNAME[p.Provider.Name] || [...new Set(p.Locations.filter(o => o.System === sys).map(o => o.Name))].join(', '), sys, anteil: g.reduce((s, x) => s + x.GroupProbability, 0) / alle, schiffe });
  }
  wracks.sort((a, b) => b.anteil - a.anteil);
  return { wracks, wrackarten: [...ganz.map(x => ({ name: x.Name, sig: x.Signature, ganz: true })), { name: 'Wrackteile oder Schrott', sig: 2000, ganz: false }] };
}
function verdichte(ordner = ORDNER) {
  const lies = n => JSON.parse(fs.readFileSync(path.join(ordner, n), 'utf8'));
  const roh = new Map(lies('resources.json').map(x => [x.UUID, x])), gesteine = new Map();
  for (const p of lies('locations.json')) {
    if (OHNE_ORT.test(p.Provider.Name)) continue;
    const hoehle = /^Loot_Caves/.test(p.Provider.Name), systeme = [...new Set(p.Locations.map(o => o.System))];
    for (const g of p.Groups) for (const d of ART[g.GroupName] ? g.Deposits : []) {
      const x = roh.get(d.ResourceUUID); if (!x?.Signature || !x.Composition) continue;
      const name = kurz(x.Composition.DepositName), id = ART[g.GroupName] + ':' + name;
      if (!gesteine.has(id)) gesteine.set(id, { id, name, art: ART[g.GroupName], sig: x.Signature, stufe: x.Composition.Tier || '', max: 1, orte: [],
        teile: x.Composition.Parts.map(t => [kurz(t.Name), t.MinPercentage, t.MaxPercentage, t.Probability, t.QualityRange?.EffectiveMin ?? null, t.QualityRange?.EffectiveMax ?? null]) });
      const s = gesteine.get(id); if (s.sig !== x.Signature) throw new Error('Zwei Signaturen für ' + id);
      s.max = Math.max(s.max, d.Clustering?.MaxSize || 1);
      for (const sys of systeme) {
        const ort = hoehle ? 'Höhlen' : ORTSNAME[p.Provider.Name] || [...new Set(p.Locations.filter(o => o.System === sys).map(o => o.Name))].join(', ');
        const da = s.orte.find(o => o[0] === ort && o[1] === sys), teil = Math.round(d.RelativeProbability * 1000) / 1000;
        if (da) da[2] = Math.max(da[2], teil); else s.orte.push([ort, sys, teil]);
      }
    }
  }
  for (const s of gesteine.values()) s.orte.sort((a, b) => b[2] - a[2]);
  const { wracks, wrackarten } = wrackteil(roh, lies('locations.json'));
  const laser = [], module = [], gadgets = [];
  for (const f of fs.readdirSync(ordner).filter(f => /^mining_/.test(f)).sort()) {
    if (/template|test|mpuv|vehiclemod|^mining_modules\.json|consumable/.test(f)) continue;
    const s = lies(f).Item.stdItem, l = s.MiningLaser, b = s.MiningModule, w = (l || b)?.Modifiers || {}, id = f.replace(/^mining_(laser|modules|gadget)_|\.json$/g, '');
    const teil = { id, name: (s.Name || (/hyun/.test(f) ? 'Hyun' : id)).replace(/ (Mining Laser|Module)$/, ''), wider: w.Resistance || 0, instabil: w.Instability || 0, fenster: w.OptimalChargeWindow || 0 };
    if (/^mining_laser/.test(f)) { if (s.Size > 0) laser.push({ ...teil, groesse: s.Size, kraft: l.PowerTransfer, min: l.MinPowerTransfer, plaetze: l.ModuleSlots || 0, weite: [l.OptimalRange, l.MaximumRange] }); }
    else if (/^mining_gadget/.test(f)) gadgets.push(teil);
    else module.push({ ...teil, aktiv: b.Type === 'Active', ladungen: b.Type === 'Active' ? b.Charges : 0, dauer: b.Lifetime || 0, faktor: w.DamageMultiplier ?? 1 });
  }
  const ertrag = {};
  for (const y of lies('uex_refineries_yields.json').data) { const m = y.terminal_name.match(/ - (.+)$/); (ertrag[kurz(y.commodity_name)] ??= []).push([m ? m[1] : y.terminal_name, y.star_system_name, y.value]); }
  for (const l of Object.values(ertrag)) l.sort((a, b) => b[2] - a[2]);
  const h = lies('herkunft.json');
  return { stand: h.version, geladen: h.geladen, gesteine: [...gesteine.values()].sort((a, b) => a.sig - b.sig || a.name.localeCompare(b.name)), laser, module, gadgets, ertrag, wracks, wrackarten,
    methoden: lies('uex_refineries_methods.json').data.map(m => [m.name, m.rating_yield, m.rating_cost, m.rating_speed]) };
}
function bergbau(ordner) { try { return verdichte(ordner); } catch (e) { return { fehler: e.code === 'ENOENT' ? 'Die Spieldaten fehlen auf diesem PC. Starte dort „Spieldaten laden.cmd“' : 'Die Bergbau-Daten sind nicht lesbar: ' + e.message }; } }
module.exports = { bergbau, verdichte, ORDNER };
