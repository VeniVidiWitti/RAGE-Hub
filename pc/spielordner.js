// Liest, was Star Citizen als normale Dateien ablegt: das Protokoll Game.log und die deutsche Sprachdatei. Ändert dort nie etwas.
'use strict';
const fs = require('fs'), path = require('path'), { EventEmitter } = require('events');
const ORTE = [...(process.env.SC_ORDNER ? [process.env.SC_ORDNER] : []), 'E:/Roberts Space Industries/StarCitizen/LIVE', 'C:/Program Files/Roberts Space Industries/StarCitizen/LIVE', 'D:/Roberts Space Industries/StarCitizen/LIVE', 'D:/Program Files/Roberts Space Industries/StarCitizen/LIVE'];
const finde = () => ORTE.find(o => fs.existsSync(path.join(o, 'Game.log'))) || null;

// ---- Baupläne: die Sprachdatei nennt zu jedem Auftrag die möglichen Baupläne
function liesBauplaene(inhalt) {
  const titel = new Map(), roh = [];
  for (const zeile of inhalt.split(/\r?\n/)) {
    const i = zeile.indexOf('='); if (i < 1) continue;
    const name = zeile.slice(0, i).replace(/,P$/, '').toLowerCase();
    if (name.includes('title')) titel.set(name, zeile.slice(i + 1));
    else if (/M[ÖO]GLICHE BAUPL/i.test(zeile)) roh.push([name, zeile.slice(i + 1)]);
  }
  const sauber = t => t.replace(/<[^>]*>/g, '').replace(/\[(BP|!)\]/g, '').replace(/~mission\([^)]*\)/g, '…').replace(/\s+/g, ' ').trim();
  const gesehen = new Set(), liste = [];
  for (const [name, w] of roh) {
    const t = w.replaceAll('\\n', '\n'), teil = t.slice(t.search(/M[ÖO]GLICHE BAUPL/i));
    const eins = (re, wo = t) => { const m = wo.match(re); return m ? sauber(m[1]) : ''; };
    const plaene = []; let chance = 0, an = false;
    for (const z of teil.split('\n')) {
      const k = z.match(/^#\s*Baupl[^(:]*(?:\(Chance\s*([\d.,]+)\s*%\))?/i);
      if (k) { an = true; chance = k[1] ? parseFloat(k[1].replace(',', '.')) : 0; continue; }
      const p = an && z.match(/^\s+-\s+(.+)$/);
      if (p) plaene.push([sauber(p[1]), chance]); else if (z.trim() && !/^\s/.test(z)) an = false;
    }
    if (!plaene.length) continue;
    const a = {
      titel: sauber((titel.get(name.replace('desc', 'title')) || '').replace(/<EM\d>[\d.]+ EP<\/EM\d>/g, '')) || name.replace(/_?desc.*$/, '').replaceAll('_', ' '),
      von: eins(/# Ruf: [\d.]+ EP \(([^)]*)\)/), ruf: eins(/# Ruf: ([\d.]+) EP/), lohn: eins(/Baupläne nur für ([^\n]*?) aUEC/), pause: eins(/# Missions-Cooldown: ([^\n]*)/),
      teilbar: /# Mission teilbar: Ja/.test(t), abRuf: eins(/# Min\. (?:\/ Max\. )?Reputation: ([^\n]*)/, teil).replace(/^Keine Angaben$/, ''),
      region: sauber(((teil.match(/# (?:Region|Ort): ?([^\n]*(?:\n\s+- [^\n]+)*)/) || [])[1] || '').replace(/\n\s+- /g, '; ').replace(/^\s*;/, '')), plaene,
    };
    const s = JSON.stringify(a); if (!gesehen.has(s)) { gesehen.add(s); liste.push(a); }
  }
  return liste;
}
function bauplaene(ordner) {
  const wo = ordner && path.join(ordner, 'data', 'Localization', 'german_(germany)', 'global.ini');
  if (!wo || !fs.existsSync(wo)) return { auftraege: [], fehler: 'Keine deutsche Sprachdatei mit Bauplänen gefunden' };
  const t = fs.readFileSync(wo, 'utf8'), auftraege = liesBauplaene(t);
  return { stand: (t.slice(0, 600).match(/Stand: ([\d.]+)/) || [])[1] || '', auftraege, ...(auftraege.length ? {} : { fehler: 'Die Sprachdatei enthält keine Baupläne' }) };
}

// ---- Meldungen des Spiels aus Game.log
const ARTEN = [
  ['bauplan', /^(Bauplan erhalten|Received Blueprint|Blueprint Received)/i], ['raffinerie', /raffiner|refiner|veredel/i],
  ['auftrag', /^(auftrag|contract|neues ziel|new objective|ziel |objective|mission)/i], ['recht', /crimestat|verbrech|rechtsgebiet|jurisdiction|waffenstillstand|armistice|privatgel|private property|kontrollierte. raum|monitored space/i],
  ['hangar', /hangar|landeer|landing/i], ['kanal', /kanal|channel/i],
];
function liesMeldung(zeile) {
  const k = zeile.match(/^<([\dT:.-]+Z)> .*?Added notification "([^"]*)/); if (!k) return null;
  const t = k[2].replace(/<[^>]*>/g, '').trim(), i = t.indexOf(': ');
  if (!t || (i > 0 && t.length - i > 60 && !/bauplan|blueprint|auftrag|contract|objective|ziel/i.test(t.slice(0, i)))) return null;   // lange Texte sind Spieltipps
  if (/~\w+\(/.test(t)) return null;
  return { zeit: Date.parse(k[1]), art: (ARTEN.find(([, re]) => re.test(t)) || ['sonst'])[0], text: t.replace(/\s*:\s*$/, '') };
}
const bauplanName = m => m.art === 'bauplan' ? m.text.replace(/^[^:]*:\s*/, '').trim() : '';

class Protokoll extends EventEmitter {
  constructor(ordner, takt = 2000) { super(); this.datei = ordner && path.join(ordner, 'Game.log'); this.ordner = ordner; this.ab = 0; this.rest = Buffer.alloc(0); this.liste = []; this.lies(); this.uhr = setInterval(() => this.lies(), takt); this.uhr.unref(); }
  lies() {
    if (!this.datei) return;
    let d; try { d = fs.openSync(this.datei, 'r'); } catch { return; }
    try {
      const g = fs.fstatSync(d).size; if (g < this.ab) { this.ab = 0; this.rest = Buffer.alloc(0); this.liste = []; }   // neuer Spielstart
      const neu = [];
      while (this.ab < g) {
        const b = Buffer.alloc(Math.min(1 << 20, g - this.ab)), n = fs.readSync(d, b, 0, b.length, this.ab); if (!n) break;
        this.ab += n; const alles = Buffer.concat([this.rest, b.subarray(0, n)]), e = alles.lastIndexOf(10);
        this.rest = Buffer.from(alles.subarray(e + 1)); if (e < 0) continue;
        for (const z of alles.toString('utf8', 0, e).split('\n')) if (z.includes('Added notification')) { const m = liesMeldung(z); if (m) neu.push(m); }
      }
      if (neu.length) { this.liste = [...this.liste, ...neu].slice(-60); this.emit('neu', neu); }
    } finally { fs.closeSync(d); }
  }
  // Schon früher erhaltene Baupläne aus den aufgehobenen Protokollen
  fruehere() {
    const o = this.ordner && path.join(this.ordner, 'logbackups'), s = new Set(); if (!o || !fs.existsSync(o)) return [];
    for (const f of fs.readdirSync(o).filter(f => f.endsWith('.log'))) for (const z of fs.readFileSync(path.join(o, f), 'utf8').split('\n')) if (/Added notification "[^"]*(Bauplan|Blueprint)/i.test(z)) { const m = liesMeldung(z), n = m && bauplanName(m); if (n) s.add(n); }
    return [...s];
  }
  ende() { clearInterval(this.uhr); }
}

// ---- Eigene Einträge, auf allen Geräten gleich
const BEREICHE = { raffinerie: [], merker: [], freunde: [], bauplan: { ziel: [], habe: [] }, optionen: {}, eigene: { tasten: [], felder: [] }, bergbau: { laser: [] }, bauen: { plaene: [], lager: [] }, handel: {}, bergung: { ladungen: [] }, hangar: { schiffe: [] }, konfig: {} };
class Eigenes {
  constructor(datei) {
    this.datei = datei; this.werte = structuredClone(BEREICHE);
    if (datei && fs.existsSync(datei)) try { const w = JSON.parse(fs.readFileSync(datei, 'utf8')); for (const k in BEREICHE) if (this.passt(k, w[k])) this.werte[k] = w[k]; }
      catch { fs.copyFileSync(datei, datei + '.unlesbar'); console.log('Hinweis: Eigene Einträge waren unlesbar und liegen jetzt in ' + datei + '.unlesbar'); }
  }
  passt(k, w) { return Object.hasOwn(BEREICHE, k) && w !== null && typeof w === 'object' && Array.isArray(w) === Array.isArray(BEREICHE[k]) && Object.keys(BEREICHE[k]).every(f => Array.isArray(BEREICHE[k]) || Array.isArray(w[f])) && (!Array.isArray(w) || (w.length <= (k === 'merker' ? 5000 : 300) && w.every(e => e && typeof e === 'object'))); }
  setze(k, w) {
    if (!this.passt(k, w)) return false;
    this.werte[k] = w;
    if (this.datei) { fs.mkdirSync(path.dirname(this.datei), { recursive: true }); fs.writeFileSync(this.datei + '.neu', JSON.stringify(this.werte, null, 1)); fs.renameSync(this.datei + '.neu', this.datei); }
    return true;
  }
}
module.exports = { finde, bauplaene, liesBauplaene, liesMeldung, bauplanName, Protokoll, Eigenes };
