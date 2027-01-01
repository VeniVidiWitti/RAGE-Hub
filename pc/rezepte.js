// Macht aus blueprints.json eine kleine Rezeptliste. Mengen in SCU (raffiniert) oder Stück.
'use strict';
const fs = require('fs'), path = require('path'), { ORDNER } = require('./bergbau');
// In den Spieldaten vertauschte Namen, erkennbar an der Klasse des Gegenstands
const NAME = { BP_CRAFT_qrt_specialist_heavy_arms_01_01_13: 'Antium Arms Maroon', BP_CRAFT_qrt_specialist_heavy_helmet_01_01_12: 'Antium Helmet Jet' };
const zutat = z => [z.Name.replace(/ \((Ore|Raw)\)$/, ''), z.QuantityScu ?? z.Quantity, z.Kind === 'resource' ? 'SCU' : 'Stück', z.MinQuality > 1 ? z.MinQuality : 0];
function gruppe(g) {
  const wirkt = [...new Set((g.Modifiers || []).map(m => m.Name))], kinder = g.Children.flatMap(c => c.Kind === 'group' ? c.Children.map(zutat) : [zutat(c)]);
  // Mehr verlangt als vorhanden heißt: dieselbe Zutat mehrfach. Weniger verlangt heißt: auswählen.
  const mal = g.RequiredCount > kinder.length ? g.RequiredCount / kinder.length : 1;
  return { teil: /PLACEHOLDER/.test(g.Name) ? '' : g.Name, wahl: g.RequiredCount < kinder.length ? g.RequiredCount : 0, wirkt, zutaten: kinder.map(([n, m, a, q]) => [n, m * mal, a, q]) };
}
function verdichte(roh) {
  return roh.filter(b => b.Output?.Name && !/PLACEHOLDER/.test(b.Output.Name)).map(b => ({ id: b.Key, name: NAME[b.Key] || b.Output.Name, groesse: +(b.Output.Class.match(/_s0?(\d+)(_|$)/i)?.[1] ?? -1), dauer: b.Tiers[0].CraftTimeSeconds, immer: !!b.Availability?.Default, gruppen: b.Tiers[0].Requirements.Children.map(gruppe) }));
}
function rezepte(ordner = ORDNER) { try { return { liste: verdichte(JSON.parse(fs.readFileSync(path.join(ordner, 'blueprints.json'), 'utf8'))) }; } catch (e) { return { fehler: e.code === 'ENOENT' ? 'Die Rezepte fehlen auf diesem PC' : 'Die Rezepte sind nicht lesbar: ' + e.message, liste: [] }; } }
module.exports = { rezepte, verdichte };
