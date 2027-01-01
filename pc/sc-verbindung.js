// Verbindung zum Spiel: gRPC über HTTP/2 mit dem Kennsatz aus den Spieloptionen.
'use strict';
const http2 = require('http2');
const { EventEmitter } = require('events');
const { lies, schreibe, packe, zerleger } = require('./protobuf');
const DIENST = '/sc.game.telemetry.v1.GameTelemetryService/';

class Verbindung extends EventEmitter {
  constructor(adresse) {
    super();
    this.adresse = adresse; this.kennsatz = ''; this.status = 'kennsatz-fehlt'; this.aktionen = []; this.haltbar = [];
    this.wartezeit = 1000; this.lauf = 0;
  }
  setze(status) { if (this.status !== status) { this.status = status; this.emit('status', status); } }
  setzeKennsatz(k) { this.kennsatz = k; this.wartezeit = 1000; this.verbinde(); }

  verbinde() {
    this.schliesse();
    if (!this.kennsatz) return this.setze('kennsatz-fehlt');
    const lauf = ++this.lauf;
    this.setze('sucht');
    const sitzung = this.sitzung = http2.connect(this.adresse);
    let fertig = false;
    const ende = (code) => {
      if (fertig || lauf !== this.lauf) return;
      fertig = true;
      clearInterval(this.wache); sitzung.destroy(); this.aktionen = [];
      if (code === 16) return this.setze('kennsatz-falsch');   // erst nach neuer Eingabe wieder versuchen
      this.setze(code === 14 ? 'spiel-ohne-kennsatz' : 'sucht');
      this.wartezeit = Math.min(this.wartezeit * 1.6, 10000);
      this.uhr = setTimeout(() => this.verbinde(), this.wartezeit);
    };
    sitzung.on('error', () => ende());
    sitzung.on('close', () => ende());

    const strom = this.oeffne(sitzung, 'TelemetryStream', schreibe('Leer', {}));
    let letzte = Date.now();
    const nimm = zerleger(b => {
      const m = lies('Meldung', b);
      letzte = Date.now(); this.wartezeit = 1000;
      if (this.status !== 'verbunden') {
        this.setze('verbunden');
        this.ladeAktionen();
      }
      this.emit('meldung', m);
    });
    strom.on('data', d => { try { nimm(d); } catch (e) { this.emit('fehler', e.message); ende(); } });
    strom.on('grpc-ende', ende);
    this.wache = setInterval(() => { if (this.status === 'verbunden' && Date.now() - letzte > 5000) this.setze('still'); }, 1000);
  }

  oeffne(sitzung, methode, inhalt) {
    const s = sitzung.request({
      ':method': 'POST', ':path': DIENST + methode, 'content-type': 'application/grpc', te: 'trailers',
      authorization: 'Bearer ' + this.kennsatz,
    });
    let code;
    const merke = h => { if (h['grpc-status'] !== undefined) code = Number(h['grpc-status']); };
    s.on('response', merke); s.on('trailers', merke);
    s.on('error', () => {});
    s.on('close', () => s.emit('grpc-ende', code));
    s.end(packe(inhalt));
    return s;
  }

  rufe(methode, inhalt, antwortTyp) {
    return new Promise((ok, nein) => {
      if (!this.sitzung || this.sitzung.destroyed || this.status !== 'verbunden') return nein(new Error('Keine Verbindung zum Spiel'));
      const s = this.oeffne(this.sitzung, methode, inhalt);
      const uhr = setTimeout(() => { s.close(); nein(new Error('Das Spiel antwortet nicht')); }, 4000);
      let antwort;
      const nimm = zerleger(b => { antwort = lies(antwortTyp, b); });
      s.on('data', d => { try { nimm(d); } catch (e) { nein(e); } });
      s.on('grpc-ende', code => { clearTimeout(uhr); code === 0 ? ok(antwort || lies(antwortTyp, Buffer.alloc(0))) : nein(new Error('Spiel meldet Fehler ' + code)); });
    });
  }
  async ladeAktionen() {
    try {
      const l = (await this.rufe('ListTriggerableActions', schreibe('Leer', {}), 'AktionsListe')).aktionen;
      this.haltbar = l.filter(a => a.haltbar).map(a => a.name); this.aktionen = l.map(a => a.name);
    }
    catch (e) { this.aktionen = []; this.emit('fehler', 'Aktionsliste: ' + e.message); }
    this.emit('aktionen', this.aktionen);
  }
  loeseAus(name, halten) { return this.rufe('TriggerGameAction', schreibe('AktionAnfrage', { name, halten: halten || undefined }), 'AktionAntwort'); }

  schliesse() { clearTimeout(this.uhr); clearInterval(this.wache); this.lauf++; if (this.sitzung) this.sitzung.destroy(); }
}
module.exports = { Verbindung, DIENST };
