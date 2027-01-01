// Verdichtet Sternenkarte, Handelsplätze und Preise für die Oberfläche. Orte sind in Millionen Metern (Mm) gespeichert.
'use strict';
const fs = require('fs'), path = require('path'), { ORDNER } = require('./bergbau'), { HANDEL } = require('./karte-laden');
const lies = (o, n) => JSON.parse(fs.readFileSync(path.join(o, n), 'utf8'));
const norm = t => (t || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const ART = { Star: 'stern', Planet: 'planet', Moon: 'mond', LandingZone: 'stadt', Manmade: 'station', Manmade_VisibleOnInteraction: 'station', Outpost: 'posten', Asteroid_ValidQT: 'asteroid', LagrangePoint: 'punkt', PointOfInterest: 'posten' };
const DIENST = [[/^Commodity Trading/, 'Frachthandel'], [/^Vehicle Services/, 'Tanken und Reparatur'], [/^Refinery/, 'Raffinerie'], [/^Hospital/, 'Krankenhaus'], [/^Clinic/, 'Klinik'], [/^Hangar/, 'Hangar'], [/^Landing Pad/, 'Landeplatz'], [/^Docking/, 'Andocken'], [/^Garage/, 'Garage'], [/Ship Items/, 'Schiffsteile'], [/Vehicles/, 'Schiffe kaufen oder mieten'], [/Weapons/, 'Waffen'], [/Armor/, 'Rüstung'], [/Clothing/, 'Kleidung'], [/Food/, 'Essen']];
const abstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function karteAus(positionen, stern) {
  const mehr = new Map(stern.map(x => [x.UUID, x])), gesehen = new Set(), orte = [];
  for (const e of positionen.entities) {
    const art = ART[e.type]; if (!art || !e.name || /PLACEHOLDER|UNINIT|^Comm Array| L\d-[A-Z]$/.test(e.name) || (e.hidden && !['punkt', 'stadt'].includes(art) && !(art === 'station'))) continue;
    const s = e.system + '|' + e.name + '|' + Math.round(e.x / 1e6) + '|' + Math.round(e.y / 1e6); if (gesehen.has(s)) continue; gesehen.add(s);
    const amt = (mehr.get(e.uuid)?.Amenities || []).map(a => a.Name), dienste = [...new Set(amt.map(a => DIENST.find(([r]) => r.test(a))?.[1]).filter(Boolean))];
    orte.push({ name: e.name, art, sys: e.system[0].toUpperCase() + e.system.slice(1), x: e.x / 1e6, y: e.y / 1e6, z: e.z / 1e6, dienste, ...(['stern', 'planet', 'mond'].includes(art) && mehr.get(e.uuid)?.QuantumTravel?.ObstructionRadius > 0 ? { stoss: mehr.get(e.uuid).QuantumTravel.ObstructionRadius / 1e6, an: mehr.get(e.uuid).QuantumTravel.ArrivalRadius / 1e6 } : {}), ...(['planet', 'mond'].includes(art) && mehr.get(e.uuid)?.Size > 0 ? { r: mehr.get(e.uuid).Size / 1e6 } : {}) });
  }
  // Zu welchem Planeten und Mond gehört ein Ort? Der nächste innerhalb seiner Umgebung
  const nah = (o, arten, weit) => { let b = -1, d = weit; orte.forEach((p, i) => { if (p !== o && p.sys === o.sys && arten.includes(p.art)) { const w = abstand(o, p); if (w < d) { d = w; b = i; } } }); return b; };
  orte.forEach((o, i) => { o.planet = o.art === 'stern' ? -1 : nah(o, ['planet'], 700); if (o.art === 'planet' && o.planet > i) o.planet = -1; o.mond = ['posten', 'stadt', 'station'].includes(o.art) ? nah(o, ['mond'], 3) : -1; });
  for (const o of orte) { const k = orte[o.mond] || orte[o.planet]; if (!o.r && k?.r && abstand(o, k) < k.r * 1.1) o.boden = true; }   // dreht sich mit
  for (const o of orte) for (const k of ['x', 'y', 'z']) o[k] = Math.round(o[k] * 1e5) / 1e5;
  // Tore: gleichnamige Stationen auf beiden Seiten
  const tore = []; orte.forEach((o, i) => { const m = o.name.match(/^(\w+) Gateway$/); if (!m) return; const j = orte.findIndex(p => p.sys === m[1] && p.name === o.sys + ' Gateway'); if (j > i) tore.push([i, j]); });
  return { orte, tore };
}
function findeOrt(orte, t) {
  const im = orte.map((o, i) => [o, i]).filter(([o]) => o.sys === t.star_system_name), n = (t.space_station_name || t.outpost_name || t.city_name || '').replace(/ \((Stanton|Pyro|Nyx)[^)]*\)/, '');
  const q = norm(n), gut = ([o]) => ['station', 'stadt', 'posten', 'asteroid'].includes(o.art);
  const f = q && (im.find(([o]) => norm(o.name) === q) || im.filter(gut).find(([o]) => norm(o.name) === q.replace(/station$/, '') || (q.length > 7 && norm(o.name).startsWith(q))));
  if (f) return [f[1], true];
  const g = im.find(([o]) => (o.art === 'mond' && o.name === t.moon_name)) || im.find(([o]) => o.art === 'planet' && o.name === t.planet_name); return g ? [g[1], false] : [-1, false];
}
function karte(ordner = ORDNER) { try { return { ...karteAus(lies(ordner, 'starmap_positions.json'), lies(ordner, 'starmap.json')), stand: lies(ordner, 'herkunft.json').version }; } catch (e) { return { orte: [], tore: [], fehler: e.code === 'ENOENT' ? 'Die Kartendaten fehlen auf diesem PC' : 'Die Karte ist nicht lesbar: ' + e.message }; } }
function handel(orte, ordner = HANDEL, quelle = ORDNER) {
  try {
    const h = lies(ordner, 'preise.json'), mit = new Set(h.preise.map(p => p.id_terminal)), plaetze = [], nr = new Map(), waren = [], wnr = new Map();
    let heikel = new Set(['WiDoW']); try { for (const c of lies(quelle, 'commodities.json')) if (c.CommodityGroups?.includes('Vice') && !/Stims|Spirits/.test(c.Name)) heikel.add(c.Name); } catch { /* ohne Kennzeichnung */ }
    for (const t of h.plaetze) if (t.type === 'commodity' && mit.has(t.id) && t.is_available_live) {
      const [ort, genau] = findeOrt(orte, t); nr.set(t.id, plaetze.length);
      const wo = t.space_station_name || t.outpost_name || t.city_name || t.displayname; plaetze.push({ id: t.id, name: wo, laden: t.name, sys: t.star_system_name, bei: t.moon_name || t.planet_name || '', ort, genau, kiste: t.max_container_size || 0, auto: !!t.is_auto_load, aufzug: !!t.has_freight_elevator });
    }
    const preise = []; for (const p of h.preise) { if (!nr.has(p.id_terminal) || !(p.price_buy > 0 || p.price_sell > 0)) continue; if (!wnr.has(p.commodity_name)) { wnr.set(p.commodity_name, waren.length); waren.push({ id: p.id_commodity, name: p.commodity_name, heikel: heikel.has(p.commodity_name) }); }
      preise.push([wnr.get(p.commodity_name), nr.get(p.id_terminal), p.price_buy || 0, p.price_sell || 0, p.status_buy === 1 ? 0 : p.scu_buy || p.scu_buy_avg || 0, p.scu_sell || p.scu_sell_avg || 0, p.date_modified, p.status_buy || 0, p.status_sell || 0, p.scu_buy ? 0 : 1, p.scu_sell ? 0 : 1, p.container_sizes || '']);   /* 9 und 10: Menge ist nur der Durchschnitt */ }
    return { geladen: h.geladen, plaetze, waren, preise };
  } catch (e) { return { plaetze: [], waren: [], preise: [], fehler: e.code === 'ENOENT' ? 'Es sind noch keine Preise geladen' : 'Die Preise sind nicht lesbar: ' + e.message }; }
}
module.exports = { karte, karteAus, handel, findeOrt };
