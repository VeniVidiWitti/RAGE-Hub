// Logbuch: wertet Game.log und die aufgehobenen Protokolle aus. Liest nur, ändert und speichert nichts, Spielernamen werden nicht übernommen.
'use strict';
const fs = require('fs'), path = require('path');
const WAREN = path.join(__dirname, '..', 'daten', 'bergbau', 'quelle', 'commodities.json');

const ENDE = { Complete: 'fertig', Abandon: 'abgebrochen', Fail: 'gescheitert', Failed: 'gescheitert' };
const sauber = t => t.replace(/<[^>]*>/g, '').replace(/\[(BP|!)\]\*?/g, '').replace(/\b\d+\*?(?: \/ \d+\*?)* EP\b/g, '').replace(/\s+/g, ' ').replace(/[\s:]+$/, '').trim().slice(0, 120);
const wert = (z, n) => (z.match(new RegExp('\\b' + n + '\\[([^\\]]*)\\]')) || [])[1] || '';

// Ein Protokoll ist eine Sitzung. Ergebnis null, wenn keine Zeile eine Uhrzeit hat
function liesSitzung(inhalt) {
  let start = 0, ende = 0; const einkaeufe = [], handel = [], spruenge = [], auftraege = new Map(), offen = [];
  const auftrag = id => { if (!auftraege.has(id)) auftraege.set(id, { id, titel: '', zeit: 0, stand: 'offen', ende: 0 }); return auftraege.get(id); };
  for (const z of inhalt.split('\n')) {
    if (z[0] !== '<' || z[5] !== '-') continue;
    const t = Date.parse(z.slice(1, z.indexOf('>'))); if (!t) continue;
    start ||= t; if (t > ende) ende = t;
    let k;
    if (z.includes('<SHUDEvent_OnNotification>')) {
      if ((k = z.match(/Added notification "(?:Auftrag angenommen|Contract Accepted):\s*([^"]*)".*?MissionId: \[([0-9a-f-]{36})\]/i))) { const a = auftrag(k[2]); a.titel = sauber(k[1]); a.zeit ||= t; }
    } else if (z.includes('<EndMission>')) {
      const id = wert(z, 'MissionId'), art = wert(z, 'CompletionType'); if (!id) continue;
      // „Player left“ heißt: Spiel verlassen, während der Auftrag noch lief. Das ist kein bewusster Abbruch.
      const a = auftrag(id); a.ende = t; a.stand = art === 'Abandon' && /Player left/i.test(wert(z, 'Reason')) ? 'verlassen' : ENDE[art] || 'beendet';
    } else if (z.includes('<MissionEnded>')) {
      if ((k = z.match(/mission_id ([0-9a-f-]{36}) - mission_state MISSION_STATE_(\w+)/i))) { const a = auftrag(k[1]); if (!a.ende) { a.ende = t; a.stand = k[2] === 'COMPLETED' ? 'fertig' : /FAIL/.test(k[2]) ? 'gescheitert' : 'beendet'; } }
    } else if (z.includes('<Quantum Drive Arrived')) {
      if ((k = z.match(/\| ([A-Z0-9]{3,5}_\w+?)_\d{6,}\[/))) spruenge.push({ zeit: t, schiff: k[1] });
    } else if ((k = z.match(/::SendShop(Buy|Sell)Request>/))) {
      const e = { zeit: t, art: k[1] === 'Buy' ? 'kauf' : 'verkauf', laden: wert(z, 'shopName'), was: wert(z, 'itemName'), menge: parseFloat(wert(z, 'quantity')) || 1, betrag: parseFloat(wert(z, 'client_price')) || 0, stand: 'offen' };
      einkaeufe.push(e); offen.push([wert(z, 'kioskId'), e]);
    } else if (z.includes('::RmShopFlowResponse>')) {
      const kiosk = wert(z, 'kioskId'), art = /^Sell/i.test(wert(z, 'type')) ? 'verkauf' : 'kauf', i = offen.findIndex(([o, e]) => o === kiosk && e.art === art && t - e.zeit < 120000);
      if (i >= 0) { offen[i][1].stand = wert(z, 'result') === 'Success' ? 'ja' : 'nein'; offen.splice(i, 1); }
    } else if ((k = z.match(/::SendCommodity(Buy|Sell)Request>/))) {
      const menge = wert(z, 'quantity'); // Kauf steht in Hundertstel SCU (cSCU), Verkauf in SCU
      handel.push({ zeit: t, art: k[1] === 'Buy' ? 'kauf' : 'verkauf', laden: wert(z, 'shopName'), was: wert(z, 'resourceGUID'), scu: (parseFloat(menge) || 0) / (/cSCU/.test(menge) ? 100 : 1), betrag: parseFloat(wert(z, k[1] === 'Buy' ? 'price' : 'amount')) || 0 });
    }
  }
  return start ? { start, ende, einkaeufe, handel, spruenge, auftraege: [...auftraege.values()] } : null;
}

// Lesbare Namen aus den Kennungen des Spiels
const KURZ = { Trdpst: 'Trading Post', OTLW: 'Outlaw', lt: '', base: 'Base', Int: '', ITEM: '' };
const ladenName = s => s.replace(/^SCShop_/, '').split('_').map(t => KURZ[t] ?? t).filter(t => t.length > 1).join(' ').replace(/([a-zäöü])([A-Z])/g, '$1 $2') || 'Unbekannter Laden';
function sachName(k, namen) {
  const n = namen.get(k.toLowerCase()); if (n) return n;
  const b = k.match(/InventoryContainer_(\d+)SCU/); if (b) return `Frachtbehälter ${b[1]} SCU`;
  return k.replace(/^Carryable_/, '').replaceAll('_', ' ') || 'Unbekannt';
}
function liesNamen(inhalt) {
  const m = new Map();
  for (const z of inhalt.split(/\r?\n/)) { const k = z.match(/^item_(?:name_?([^=,]+)|([^=,]+)_name)(?:,P)?=(.+)$/i); if (k) m.set((k[1] || k[2]).toLowerCase(), k[3].trim().slice(0, 120)); }
  return m;
}

class Logbuch {
  constructor(ordner, { schiff = () => '', waren = WAREN } = {}) { this.ordner = ordner; this.schiff = schiff; this.warenDatei = waren; this.merk = new Map(); this.laeuft = null; }
  lies() { return this.laeuft ??= this.sammle().finally(() => { this.laeuft = null; }); }
  async namenDa() {
    if (this.namen) return;
    const ini = path.join(this.ordner, 'data', 'Localization', 'german_(germany)', 'global.ini');
    let namen = new Map(), waren = new Map();
    try { namen = liesNamen(await fs.promises.readFile(ini, 'utf8')); } catch { /* dann mit den Kennungen des Spiels */ }
    try { waren = new Map(JSON.parse(await fs.promises.readFile(this.warenDatei, 'utf8')).map(c => [c.UUID, c.Name])); } catch { /* dann ohne Warennamen */ }
    this.namen = namen; this.waren = waren;
  }
  async sammle() {
    if (!this.ordner) return { sitzungen: [], fehler: 'Star Citizen wurde auf diesem PC nicht gefunden' };
    await this.namenDa();
    const alt = path.join(this.ordner, 'logbackups'), dateien = [];
    try { for (const n of await fs.promises.readdir(alt)) if (/^Game .*\.log$/i.test(n)) dateien.push(path.join(alt, n)); } catch { /* noch keine */ }
    const jetzige = path.join(this.ordner, 'Game.log'); dateien.push(jetzige);
    const roh = new Map(), da = new Set(dateien); let unlesbar = 0;
    for (const d of dateien) {   // nacheinander und mit Pausen, damit der Kompass weiterläuft; unveränderte Dateien nur einmal
      try {
        const s = await fs.promises.stat(d), k = s.size + '.' + s.mtimeMs; let e = this.merk.get(d);
        if (!e || e.k !== k) { e = { k, s: liesSitzung(await fs.promises.readFile(d, 'utf8')) }; this.merk.set(d, e); await new Promise(r => setImmediate(r)); }
        if (e.s) roh.set(e.s.start, { ...e.s, jetzt: d === jetzige && Date.now() - s.mtimeMs < 300000 });
      } catch (e) { if (e.code !== 'ENOENT') unlesbar++; }
    }
    for (const d of this.merk.keys()) if (!da.has(d)) this.merk.delete(d);
    const sitzungen = [...roh.values()].sort((a, b) => a.start - b.start).map(s => ({
      start: s.start, ende: s.ende, jetzt: s.jetzt, auftraege: s.auftraege,
      einkaeufe: s.einkaeufe.map(e => ({ ...e, laden: ladenName(e.laden), was: sachName(e.was, this.namen) })),
      handel: s.handel.map(e => ({ ...e, laden: ladenName(e.laden), was: this.waren.get(e.was) || 'Unbekannte Ware' })),
      spruenge: s.spruenge.map(e => ({ zeit: e.zeit, schiff: this.schiff(e.schiff) || e.schiff.replaceAll('_', ' ') })),
    }));
    return { sitzungen, unlesbar };
  }
}
module.exports = { Logbuch, liesSitzung, liesNamen, ladenName, sachName };
