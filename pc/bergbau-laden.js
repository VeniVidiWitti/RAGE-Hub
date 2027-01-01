// Lädt die Bergbau-Daten: node pc/bergbau-laden.js   Einmal am Anfang und nach einem Spiel-Update nötig.
// Quellen: StarCitizenWiki/scunpacked-data (Spieldaten, © Cloud Imperium, nicht weitergeben) und uexcorp.space.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), ZIEL = path.join(__dirname, '..', 'daten', 'bergbau', 'quelle'), R = 'StarCitizenWiki/scunpacked-data';
const hol = async u => { const a = await fetch(u, { headers: { 'user-agent': 'rage-hub' }, signal: AbortSignal.timeout(40000) }); if (!a.ok) throw new Error(a.status + ' ' + u); return Buffer.from(await a.arrayBuffer()); };
(async () => {
  const c = JSON.parse(await hol(`https://api.github.com/repos/${R}/commits?per_page=1`))[0];
  const baum = JSON.parse(await hol(`https://api.github.com/repos/${R}/git/trees/${c.sha}?recursive=1`)).tree.filter(f => f.type === 'blob');
  const will = baum.filter(f => /^resources\/(resources|locations|commodities)\.json$/.test(f.path) || /^items\/mining_(laser|modules|consumable|gadget)[a-z0-9_]*\.json$/.test(f.path));
  const summe = will.reduce((s, f) => s + f.size, 0); console.log(c.commit.message.split('\n')[0], will.length, 'Dateien', (summe / 1e6).toFixed(2), 'MB');
  if (will.length > 90 || summe > 8e6) throw new Error('Deutlich mehr als erwartet, nichts geladen');
  let i = 0; const los = async () => { while (i < will.length) { const f = will[i++], b = await hol(`https://raw.githubusercontent.com/${R}/${c.sha}/${f.path}`);
    if (crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex') !== f.sha) throw new Error('Prüfsumme falsch: ' + f.path); JSON.parse(b); fs.writeFileSync(path.join(ZIEL, path.basename(f.path)), b); } };
  fs.mkdirSync(ZIEL, { recursive: true }); await Promise.all([los(), los(), los(), los(), los(), los()]);
  for (const n of ['refineries_yields', 'refineries_methods']) { const b = await hol('https://api.uexcorp.space/2.0/' + n); if (JSON.parse(b).status !== 'ok') throw new Error('UEX ' + n); fs.writeFileSync(path.join(ZIEL, 'uex_' + n + '.json'), b); }
  fs.writeFileSync(path.join(ZIEL, 'herkunft.json'), JSON.stringify({ version: c.commit.message.split('\n')[0], commit: c.sha, geladen: new Date().toISOString() }, null, 1)); console.log('fertig, alle Prüfsummen stimmen');
})().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
