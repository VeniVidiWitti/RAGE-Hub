// Lädt nur blueprints.json, passend zum Stand der Bergbau-Daten: node pc/rezepte-laden.js   Erst nach bergbau-laden.js.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), ZIEL = path.join(__dirname, '..', 'daten', 'bergbau', 'quelle');
(async () => {
  const { commit, version } = JSON.parse(fs.readFileSync(path.join(ZIEL, 'herkunft.json'))), R = 'StarCitizenWiki/scunpacked-data', kopf = { headers: { 'user-agent': 'rage-hub' }, signal: AbortSignal.timeout(60000) };
  const liste = await (await fetch(`https://api.github.com/repos/${R}/git/trees/${commit}`, kopf)).json(), f = liste.tree.find(x => x.path === 'blueprints.json');
  if (!f || f.size > 6e6) throw new Error('Datei fehlt oder ist größer als erwartet');
  const a = await fetch(`https://raw.githubusercontent.com/${R}/${commit}/blueprints.json`, kopf); if (!a.ok) throw new Error(a.status);
  const b = Buffer.from(await a.arrayBuffer()); if (crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex') !== f.sha) throw new Error('Prüfsumme falsch');
  JSON.parse(b); fs.writeFileSync(path.join(ZIEL, 'blueprints.json'), b); console.log(version, (b.length / 1e6).toFixed(2), 'MB, Prüfsumme stimmt');
})().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
