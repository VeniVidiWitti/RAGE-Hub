// Lädt Schiffe und Teile (Star Citizen Wiki, 67 MB) und die Händlerpreise der Teile (UEX): node pc/schiffe-laden.js [nur-preise]
// Erst nach bergbau-laden.js. Schiffe nur nach einem Spiel-Update nötig. Gespeichert wird nur die verdichtete Fassung.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { verdichte, ZIEL } = require('./schiffe'), R = 'StarCitizenWiki/scunpacked-data', HERKUNFT = path.join(__dirname, '..', 'daten', 'bergbau', 'quelle', 'herkunft.json');
const hol = async (u, zeit = 60000) => { const a = await fetch(u, { headers: { 'user-agent': 'rage-hub' }, signal: AbortSignal.timeout(zeit) }); if (!a.ok) throw new Error('Antwort ' + a.status); return Buffer.from(await a.arrayBuffer()); };
const lege = (datei, o) => { fs.mkdirSync(path.dirname(datei), { recursive: true }); fs.writeFileSync(datei + '.neu', JSON.stringify(o)); fs.renameSync(datei + '.neu', datei); };
async function ladeSchiffe() {
  const { commit, version } = JSON.parse(fs.readFileSync(HERKUNFT)), baum = JSON.parse(await hol(`https://api.github.com/repos/${R}/git/trees/${commit}`)).tree;
  const [schiffe, teile] = await Promise.all(['ships.json', 'ship-items.json'].map(async n => {
    const f = baum.find(x => x.path === n); if (!f || f.size > 9e7) throw new Error(n + ' fehlt oder ist zu groß');
    const b = await hol(`https://raw.githubusercontent.com/${R}/${commit}/${n}`, 180000); if (crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex') !== f.sha) throw new Error('Prüfsumme falsch: ' + n);
    return JSON.parse(b);
  }));
  const o = verdichte(schiffe, teile); lege(path.join(ZIEL, 'schiffe.json'), { version, ...o }); return o;
}
// Erst alles prüfen, dann speichern, damit bei einem Fehler die alten Preise bleiben
async function ladeTeilPreise(ordner = ZIEL, basis = 'https://api.uexcorp.space/2.0/') {
  const [p, t] = (await Promise.all(['items_prices_all', 'terminals'].map(n => hol(basis + n)))).map(b => { if (b.length > 3e7) throw new Error('Antwort zu groß'); const j = JSON.parse(b); if (j.status !== 'ok' || !Array.isArray(j.data) || !j.data.length) throw new Error('UEX liefert keine Daten'); return j.data; });
  const kauf = p.filter(x => x.item_uuid && x.price_buy > 0), da = new Set(kauf.map(x => x.id_terminal));
  const ort = x => [x.space_station_name || x.outpost_name || x.city_name, x.moon_name || x.planet_name || x.orbit_name].filter((o, i, l) => o && l.indexOf(o) === i).join(', ');
  lege(path.join(ordner, 'preise.json'), { geladen: Date.now(), plaetze: Object.fromEntries(t.filter(x => da.has(x.id) && x.is_available_live !== 0).map(x => [x.id, [x.name, ort(x), x.star_system_name || '']])), preise: kauf.map(x => [x.item_uuid, x.id_terminal, x.price_buy, x.date_modified]) });
}
module.exports = { ladeSchiffe, ladeTeilPreise };
if (require.main === module) (async () => { if (process.argv[2] !== 'nur-preise') { const o = await ladeSchiffe(); console.log(o.schiffe.length, 'Schiffe,', o.teile.length, 'Teile, Prüfsummen stimmen'); } await ladeTeilPreise(); console.log('Preise der Teile geladen'); })().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
