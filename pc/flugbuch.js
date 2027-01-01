// Flugbuch: schreibt je Tag und Schiff mit, was das Spiel meldet: Flugzeit, Strecke, Verbrauch und Guthaben. Bleibt auf diesem PC.
'use strict';
const fs = require('fs'), path = require('path');
const LEER = { sek: 0, weg: 0, sprung: 0, h2: 0, qt: 0, rein: 0, raus: 0 }, OHNE = 'zu Fuß';
const tagVon = t => { const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };

class Flugbuch {
  constructor(datei = null) {
    this.datei = datei; this.tage = {}; this.neu = false; this.pause();
    if (datei && fs.existsSync(datei)) try { const w = JSON.parse(fs.readFileSync(datei, 'utf8')); if (!w.tage || typeof w.tage !== 'object') throw 0; this.tage = w.tage; }
      catch { try { fs.copyFileSync(datei, datei + '.unlesbar'); } catch { /* dann ohne Kopie */ } console.log('Hinweis: Das Flugbuch war unlesbar und liegt jetzt in ' + datei + '.unlesbar'); }
    this.uhr = setInterval(() => this.speichere(), 20000); this.uhr.unref();
  }
  // Verbindung weg oder anderer Spieler: nichts über die Lücke hinweg rechnen
  pause() { this.t = 0; this.schiff = null; this.tank = {}; this.reise = null; this.geld = null; this.wartet = null; }
  zeile(t, s) { const tag = this.tage[tagVon(t)] ??= {}, k = s?.klasse || OHNE; this.neu = true; return tag[k] ??= { name: s?.name || OHNE, ...LEER }; }
  nimm(m, t = Date.now()) {
    if (m.spiel && m.spiel.zustand !== 3) { this.pause(); return; }
    const f = m.fahrzeug?.zustand, w = f?.flug?.werte, z = m.figur?.zustand, dt = this.t ? (t - this.t) / 1000 : 0; this.t = t;
    if (z?.spieler && this.spieler && z.spieler !== this.spieler) { this.geld = null; this.wartet = null; this.schiff = null; } if (z?.spieler) this.spieler = z.spieler;
    if (w) {
      const klasse = f.klasse || f.name || 'unbekannt', gleich = this.schiff?.klasse === klasse; if (!gleich) { this.schiff = { klasse, name: f.name || klasse }; this.tank = {}; this.reise = null; }
      const q = f.quantum, reist = q?.zustand === 4;
      if (gleich && dt > 0 && dt <= 2 && !f.flug.zustand?.gelandet) { const e = this.zeile(t, this.schiff); e.sek += dt; if (!reist && Number.isFinite(w.tempo)) e.weg += w.tempo * dt; }
      if (reist && Number.isFinite(q.reststrecke)) { const d = this.reise - q.reststrecke; if (this.reise != null && d > 0 && dt <= 2) this.zeile(t, this.schiff).sprung += d; this.reise = q.reststrecke; } else if (!reist) this.reise = null;
      for (const [n, a] of [['h2', w.wasserstoff], ['qt', w.quantumtank]]) {   // kleines Zittern zählt nicht, ein großer Satz heißt anderes Schiff oder getankt
        if (!Number.isFinite(a)) continue; const d = this.tank[n] - a; if (this.tank[n] === undefined || d < -0.002 || d > 0.2) this.tank[n] = a; else if (d > 0.002) { this.zeile(t, this.schiff)[n] += d; this.tank[n] = a; }
      }
    } else { this.tank = {}; this.reise = null; }
    // Guthaben: erst buchen, wenn der neue Stand eine Sekunde hält. 0 meldet das Spiel auch beim Laden
    const u = z?.uec; if (!Number.isFinite(u) || u <= 0) return; if (this.geld === null) { this.geld = u; return; }
    if (u === this.geld) this.wartet = null; else if (this.wartet?.u !== u) this.wartet = { u, t }; else if (t - this.wartet.t >= 1000) { const d = u - this.geld; this.zeile(t, this.schiff)[d > 0 ? 'rein' : 'raus'] += Math.abs(d); this.geld = u; this.wartet = null; }
  }
  speichere() {
    if (!this.neu || !this.datei) return;
    try { fs.mkdirSync(path.dirname(this.datei), { recursive: true }); fs.writeFileSync(this.datei + '.neu', JSON.stringify({ tage: this.tage })); fs.renameSync(this.datei + '.neu', this.datei); this.neu = false; } catch (e) { console.log('Hinweis: Das Flugbuch ließ sich nicht speichern,', e.message); }
  }
  ende() { clearInterval(this.uhr); this.speichere(); }
}

// Logbuch und Flugbuch als Tabelle für Excel: Strichpunkt, Dezimalkomma, keine Tausenderpunkte
const zelle = w => { let t = typeof w === 'number' ? String(Math.round(w * 100) / 100).replace('.', ',') : String(w ?? ''); if (typeof w !== 'number' && /^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[;"\r\n]/.test(t) ? '"' + t.replaceAll('"', '""') + '"' : t; };
const AUSGANG = { ja: 'bestätigt', nein: 'abgelehnt', offen: 'ohne Bestätigung' }, ENDE = { fertig: 'abgeschlossen', offen: 'Ausgang unbekannt', verlassen: 'lief beim Verlassen noch' };
function tabelle(sitzungen, tage) {
  const l = [], datum = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }), zeit = t => new Date(t).toLocaleTimeString('de-DE');
  for (const s of sitzungen) {
    l.push([s.start, 'Sitzung', '', '', (s.ende - s.start) / 60000, 'Minuten', '', '']);
    for (const e of s.einkaeufe) l.push([e.zeit, e.art === 'kauf' ? 'Einkauf im Laden' : 'Verkauf im Laden', e.was, e.laden, e.menge, 'Stück', e.betrag, AUSGANG[e.stand]]);
    for (const e of s.handel) l.push([e.zeit, e.art === 'kauf' ? 'Ware gekauft' : 'Ware verkauft', e.was, e.laden, e.scu, 'SCU', e.betrag, 'nur Anfrage']);
    for (const e of s.spruenge) l.push([e.zeit, 'Quantensprung', e.schiff, '', 1, 'Sprung', '', '']);
    for (const a of s.auftraege) l.push([a.ende || a.zeit, 'Auftrag', a.titel || 'ohne Titel', '', '', '', '', ENDE[a.stand] || a.stand]);
  }
  for (const [tag, schiffe] of Object.entries(tage)) for (const e of Object.values(schiffe)) { const t = new Date(tag + 'T00:00:00').getTime(); for (const [art, menge, einheit, betrag] of [['Flugzeit', e.sek / 60, 'Minuten', ''], ['Strecke ohne Sprünge', e.weg / 1000, 'km', ''], ['Sprungstrecke', e.sprung / 1e9, 'Mio. km', ''], ['Guthaben dazu', '', '', e.rein], ['Guthaben weg', '', '', e.raus]]) if (menge || betrag) l.push([t, art, e.name, '', menge, einheit, betrag, 'Tageswert']); }
  return '\ufeff' + [['Datum', 'Uhrzeit', 'Art', 'Was', 'Ort', 'Menge', 'Einheit', 'Betrag in aUEC', 'Stand'], ...l.sort((a, b) => a[0] - b[0]).map(([t, ...r]) => [datum(t), r.at(-1) === 'Tageswert' ? '' : zeit(t), ...r])].map(z => z.map(zelle).join(';')).join('\r\n') + '\r\n';
}
module.exports = { Flugbuch, tabelle, tagVon };
