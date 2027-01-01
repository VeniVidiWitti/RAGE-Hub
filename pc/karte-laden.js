// Lädt Kartendateien (Star Citizen Wiki) und UEX-Preise: node pc/karte-laden.js [nur-preise]   Erst nach bergbau-laden.js.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), D = path.join(__dirname, '..', 'daten'), QUELLE = path.join(D, 'bergbau', 'quelle'), HANDEL = path.join(D, 'handel'), R = 'StarCitizenWiki/scunpacked-data';
const kopf = () => ({ headers: { 'user-agent': 'rage-hub' }, signal: AbortSignal.timeout(60000) });
const hol = async u => { const a = await fetch(u, kopf()); if (!a.ok) throw new Error('Antwort ' + a.status); return Buffer.from(await a.arrayBuffer()); };
const lege = (datei, b) => { fs.mkdirSync(path.dirname(datei), { recursive: true }); fs.writeFileSync(datei + '.neu', b); fs.renameSync(datei + '.neu', datei); };
async function ladeKarte() {
  const { commit } = JSON.parse(fs.readFileSync(path.join(QUELLE, 'herkunft.json'))), baum = JSON.parse(await hol(`https://api.github.com/repos/${R}/git/trees/${commit}`)).tree;
  for (const n of ['starmap.json', 'starmap_positions.json']) {
    const f = baum.find(x => x.path === n); if (!f || f.size > 5e6) throw new Error(n + ' fehlt oder ist zu groß');
    const b = await hol(`https://raw.githubusercontent.com/${R}/${commit}/${n}`); if (crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex') !== f.sha) throw new Error('Prüfsumme falsch: ' + n);
    JSON.parse(b); lege(path.join(QUELLE, n), b);
  }
}
// Erst alles prüfen, dann speichern, damit bei einem Fehler die alten Preise bleiben
async function ladePreise(ordner = HANDEL, basis = 'https://api.uexcorp.space/2.0/') {
  const [p, t] = (await Promise.all([hol(basis + 'commodities_prices_all'), hol(basis + 'terminals')])).map(b => { if (b.length > 1e7) throw new Error('Antwort zu groß'); const j = JSON.parse(b); if (j.status !== 'ok' || !Array.isArray(j.data) || !j.data.length) throw new Error('UEX liefert keine Daten'); return j.data; });
  const nimm = (o, f) => Object.fromEntries(f.map(k => [k, o[k]]));
  lege(path.join(ordner, 'preise.json'), JSON.stringify({ geladen: Date.now(),
    preise: p.map(x => nimm(x, ['id_commodity', 'commodity_name', 'id_terminal', 'price_buy', 'price_sell', 'scu_buy', 'scu_buy_avg', 'scu_sell', 'scu_sell_avg', 'status_buy', 'status_sell', 'container_sizes', 'date_modified'])),
    plaetze: t.map(x => nimm(x, ['id', 'name', 'type', 'displayname', 'star_system_name', 'planet_name', 'orbit_name', 'moon_name', 'space_station_name', 'outpost_name', 'city_name', 'max_container_size', 'is_available_live', 'is_auto_load', 'has_freight_elevator', 'has_loading_dock', 'is_refuel', 'is_repair', 'is_refinery', 'is_nqa'])) }));
}
module.exports = { ladePreise, HANDEL };
if (require.main === module) (async () => { if (process.argv[2] !== 'nur-preise') { await ladeKarte(); console.log('Karte geladen, Prüfsummen stimmen'); } await ladePreise(); console.log('Preise geladen'); })().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
