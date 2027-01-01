// R.A.G.E. Hub am PC: zeigt die Oberfläche im Browser und verbindet sie mit Star Citizen.
// Start: node pc/server.js [--test]      Nur von diesem PC erreichbar.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { Verbindung } = require('./sc-verbindung'), { bauplaene, bauplanName, Protokoll, Eigenes, finde } = require('./spielordner'), { bergbau } = require('./bergbau'), { rezepte } = require('./rezepte'), { karte, handel } = require('./karte'), { ladePreise, HANDEL } = require('./karte-laden'), uex = require('./uex-melden'), { teilablage, liesStandort, zwischenablage, lausche } = require('./standort'), { Tresor } = require('./kennsatz'), { schaue } = require('./blick'), { werft, angebote, ZIEL: SCHIFFE } = require('./schiffe'), { ladeTeilPreise } = require('./schiffe-laden'), { Logbuch } = require('./logbuch'), { Flugbuch, tabelle, tagVon } = require('./flugbuch'), A = require('./ueberlagerung'), DC = require('./discord');

const { HEIKEL } = require('../oberflaeche/aktionen'), M = require('./marke'), R = require('./rechner');
// Auslösen lässt sich nur, was das Spiel selbst freigibt. HEIKEL braucht zusätzlich eine Bestätigung.
const ANTWORT = { 1: 'ok', 2: 'Diese Aktion kennt das Spiel nicht', 3: 'Geht in dieser Lage nicht', 4: 'Zu schnell getippt', 5: 'Hat nicht geklappt', 6: 'Halten ist nicht erlaubt', 7: 'Vom Spiel gerade gesperrt' };
const ORDNER = path.join(__dirname, '..', 'oberflaeche');
const TYP = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };

function starte({ port = 8795, spiel = 'http://127.0.0.1:2942', test = false, kennsatz = '', kennsatzDatei = null, ordner = null, eigenesDatei = null, flugDatei = null, tabellenOrdner = null, ueberlagerer = null, discordDatei = null, discordSende = DC.sende, botDatei = null, discordApi = undefined, handelOrdner = HANDEL, schiffOrdner = SCHIFFE, preisQuelle = undefined, abgleich = 0, uexZiel = undefined, ablage = zwischenablage, lauscher = lausche, teilen = teilablage, schauer = schaue } = {}) {
  const flugbuch = new Flugbuch(flugDatei), protokoll = new Protokoll(ordner), eigenes = new Eigenes(eigenesDatei);
  let plaene = null, gruben = null, kochbuch = null, sterne = null, markt = null, preisZeit = 0, teilZeit = 0, halle = null, meldeLaeuft = false, standortLaeuft = false, hoerStopp = null, hoerUhr = null, hoertBis = 0;
  // Lesen aus dem Kanal: der Bot-Schlüssel liegt verschlüsselt wie der Webhook und wird nie angezeigt
  const botTresor = new Tresor(botDatei); let botWort = '', kanalDa = null, kanalStand = null, kanalZeit = 0, kanalHolt = null;
  const vergissKanal = () => { kanalDa = kanalStand = null; kanalZeit = 0; };
  async function ausKanal(alles) {
    dcAdresse ||= await dcTresor.hole(); if (!DC.gueltig(dcAdresse)) return { fehler: 'Verbinde zuerst unter Optionen den Webhook, er nennt den Kanal' };
    botWort ||= await botTresor.hole(); if (!DC.botGueltig(botWort)) return { fehler: 'Trag unter Optionen einen Bot ein' };
    const wort = botWort, adresse = dcAdresse; if (kanalDa?.adresse !== adresse) { vergissKanal(); kanalDa = { ...await DC.kanalVon(adresse, discordApi), adresse }; } const k = kanalDa;
    try { if (!kanalStand || Date.now() - kanalZeit > 5000) { const neu = await DC.lies(wort, k.kanal, alles ? null : kanalStand, discordApi); if (k !== kanalDa || wort !== botWort) return { fehler: 'Die Verbindung wurde gerade geändert' }; kanalStand = neu; kanalZeit = Date.now(); } return DC.merkerAus(kanalStand); }
    catch (e) { return { fehler: e.message, ...(e.art === 'recht' ? { einladung: DC.einladung(wort, k.server) } : {}) }; }
  }
  const dcTresor = new Tresor(discordDatei); let dcAdresse = '', dcLaeuft = false, dcZuletzt = { code: '', zeit: 0 };   // Webhook-Adresse, wird nie angezeigt
  const zugang = { token: '', schluessel: '' };   // nur im Arbeitsspeicher, wird nie gespeichert oder angezeigt
  const halleDa = () => { if (!halle) { halle = werft(schiffOrdner); Object.assign(halle, angebote(halle.teile, schiffOrdner)); } return halle; };
  const logbuch = new Logbuch(ordner, { schiff: k => { try { return halleDa().schiffe.find(s => s.klasse.toLowerCase() === k.toLowerCase())?.name; } catch { return ''; } } });
  const marktDa = () => markt ??= handel(karteDa().orte, handelOrdner);
  // Bilder aus dem Ordner des Spiels, neueste zuerst
  const bilder = () => { const l = []; if (ordner) for (const o of ['ScreenShots', path.join('user', 'client', '0', 'ScreenShots')]) { const d = path.join(ordner, o); try { for (const n of fs.readdirSync(d)) if (/\.(jpe?g|png)$/i.test(n)) { const s = fs.statSync(path.join(d, n)); if (s.isFile() && s.size < 4e7) l.push({ name: n, zeit: s.mtimeMs, datei: path.join(d, n) }); } } catch { /* Ordner gibt es noch nicht */ } } return l.sort((a, b) => b.zeit - a.zeit).slice(0, 12); };
  // Kennung der Oberfläche beim Start: Offene Seiten laden sich nach einem Neustart neu, wenn sie sich geändert hat
  const flaeche = path.join(__dirname, '..', 'oberflaeche'), fassung = require('crypto').createHash('sha1').update(fs.readdirSync(flaeche).sort().map(n => { const s = fs.statSync(path.join(flaeche, n)); return n + s.size + '.' + s.mtimeMs; }).join()).digest('hex').slice(0, 12);
  const karteDa = () => sterne ??= karte();
  const v = new Verbindung(spiel), hoerer = new Set();
  const ereignisse = [], tresor = new Tresor(kennsatzDatei); let abgelegt = '';   // abgelegt: dieser Kennsatz liegt schon im Tresor
  let letzte = null, auftrag = null, gesendet = 0, kursGesendet = -1;
  const stand = () => ({ status: v.status, gemerkt: tresor.da, test, aktionen: v.aktionen, haltbar: v.haltbar, ereignisse });
  const sende = (art, daten) => { const t = `event: ${art}\ndata: ${JSON.stringify(daten)}\n\n`; for (const r of hoerer) if (!r.writableNeedDrain) r.write(t); };
  // Mithören nach /showlocation: endet 30 Minuten nach der letzten Eingabe von selbst
  const stilleOhren = () => { const f = hoerStopp; hoerStopp = null; clearTimeout(hoerUhr); hoertBis = 0; if (f) f(); sende('hoeren', { bis: 0 }); };
  const verlaengere = () => { hoertBis = Date.now() + 30 * 60000; clearTimeout(hoerUhr); hoerUhr = setTimeout(stilleOhren, 30 * 60000); hoerUhr.unref(); sende('hoeren', { bis: hoertBis }); };
  const hoereZu = () => { if (!hoerStopp) { const ich = hoerStopp = lauscher(p => { if (hoerStopp === ich) { sende('standort', p); verlaengere(); } }, () => { if (hoerStopp === ich) stilleOhren(); }); } verlaengere(); };
  // Anzeige im Spiel: Genau eine offene Seite rechnet, am liebsten die mit Ziel. Ihr gehört auch die Merker-Taste
  let notizFuer = ''; const notizVomSpiel = t => {   // Kommentar aus dem Eingabefeld im Spiel
    const id = notizFuer, text = t.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 120); notizFuer = ''; if (!id) return; if (text && eigenes.werte.merker.some(e => e.id === id)) { eigenes.setze('merker', eigenes.werte.merker.map(e => e.id === id ? { ...e, notiz: text } : e)); teile('merker'); if (schild) schild.schreib(A.zeileMeldung('Kommentar gespeichert')); } sende('gemerkt', { id: '', von: '' });
  };
  // Auswahl in der Merker-Liste im Spiel. Das Ziel gilt auf allen offenen Seiten
  const ausListe = (t, ich) => {
    const [art, b] = t.split(' '), id = b ? Buffer.from(b, 'base64').toString('utf8') : '', e = eigenes.werte.merker.find(x => x.id === id);
    if (art === 'abwahl') { sende('ziel', { id: '' }); ich.schreib(A.zeileMeldung('Ziel beendet')); } else if (!e) return;
    else if (art === 'loesche') { eigenes.setze('merker', eigenes.werte.merker.filter(x => x !== e)); teile('merker'); if (geber.ziel === id) sende('ziel', { id: '' }); ich.schreib(A.zeileMeldung('Gelöscht: ' + e.name)); }
    else if (!e.pos) ich.schreib(A.zeileMeldung('Achtung: Ohne Stelle gespeichert, bitte dort neu merken')); else if (Date.now() - geber.zeit > 3000) ich.schreib(A.zeileMeldung('Dafür R.A.G.E. Hub am Tablet oder PC öffnen')); else { sende('ziel', { id }); ich.schreib(A.zeileMeldung('Neues Ziel: ' + e.name)); }
  };
  let schild = null, schildVersuch = 0, geber = { id: '', zeit: 0, hatZiel: false, ziel: '', punkt: null }, rechner = null, markeDa = false, blickWeiter = 0, blickVor = null, leisteZeit = 0; const FARBE = { orange: '#ff8000', blau: '#1fa8ff', rot: '#ff2b3d', gruen: '#1fdd7a' };
  const schildWill = () => { const o = eigenes.werte.optionen || {}; return { an: false, taste: 'Num 0', liste: 'Num 3', lage: 'oben', stream: true, marke: true, leiste: true, leisteOrt: 'links', ...o.anzeige, farbe: FARBE[o.farbe] || FARBE.orange }; };
  const schildPruefe = (neu = false) => {
    const o = schildWill(), soll = !!ueberlagerer && o.an === true && v.status === 'verbunden'; if (rechner && !(soll && o.leiste)) { rechner.ende(); rechner = null; } if (!soll) { if (schild) { schild.ende(); schild = null; } return; }
    if (!schild) { if (Date.now() - schildVersuch < 15000) return; schildVersuch = Date.now(); const ich = schild = ueberlagerer(t => { if (schild !== ich) return; if (t === 'taste') { if (Date.now() - geber.zeit < 3000) sende('taste', { id: geber.id }); else ich.schreib(A.zeileMeldung('Zum Merken R.A.G.E. Hub am Tablet oder PC öffnen')); } else if (t === 'liste') ich.schreib(A.zeileListe(eigenes.werte.merker, Date.now() - geber.zeit < 3000 ? geber.ziel : '')); else if (/^(wahl|abwahl|loesche)\b/.test(t)) ausListe(t, ich); else if (t === 'auswahl 0') ich.schreib(A.zeileMeldung('Windows gibt die Liste nicht frei. Nimm das Tablet')); else if (t.startsWith('notiz ')) notizVomSpiel(Buffer.from(t.slice(6), 'base64').toString('utf8')); else if (t === 'notizleer') notizVomSpiel(''); else if (t === 'eingabe 0') { notizFuer = ''; ich.schreib(A.zeileMeldung('Gemerkt. Den Kommentar bitte am Tablet eingeben')); } else if (t === 'aufnahme') console.log('Hinweis: Die Anzeige im Spiel kann in Aufnahmen sichtbar sein'); }, () => { if (schild === ich) schild = null; }); neu = true; }
    if (neu) { schild.schreib(A.zeileEinstellung(o)); if (!o.leiste) schild.schreib(A.zeileLeiste([])); }
    if (Date.now() - geber.zeit > 3000) schild.schreib(A.zeileStand({ art: 'band', oben: '', unten: 'Für Ziele R.A.G.E. Hub am Tablet oder PC öffnen' }));
  };
  // Infozeile: Die Seite schickt Spielwerte, der PC ergänzt seine Auslastung. Einmal je Sekunde reicht
  const nimmLeiste = o => {
    if (!schildWill().leiste || Date.now() - leisteZeit < 950) return; leisteZeit = Date.now(); rechner ||= R.beobachte(); const l = x => Array.isArray(x) ? x.filter(e => Array.isArray(e) && e.every(t => typeof t === 'string')).slice(0, 8).map(e => e.slice(0, 3).map(t => t.replace(/[\t\n]/g, ' ').slice(0, 40))) : [];
    schild.schreib(A.zeileLeiste([...l(o.bild), ...rechner.werte(), ...l(o.leiste)]));
  };
  // Marker in der Landschaft: jeder abgelesene Blick ergibt sofort eine neue Stelle im Bild. Ein einzelner Sprung der Position gilt als Lesefehler
  const setzeMarke = b => {
    const t = blickVor, weit = (a, c) => Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z), sprung = t && b.t - t.t < 1000 && weit(t.p, b.p) > 300 + 4 * (b.t - t.t), fehler = sprung && !t.sprung; blickVor = fehler ? { ...t, t: b.t, sprung: true } : { p: b.p, t: b.t }; if (!schild || fehler) return;
    const z = Date.now() - geber.zeit < 3000 && schildWill().marke && geber.punkt, p = z && M.bildpunkt(b, z); if (p) schild.schreib(A.zeileMarke({ ...p, art: z.art, name: z.name, weit: M.weitText(p.weit) })); else if (markeDa) schild.schreib(A.zeileMarke(null)); markeDa = !!p;
  };
  // Blickrichtung vom Bildschirm: ab Werk aus. Läuft nur nach Zustimmung unter „Optionen“ und solange eine Seite danach fragt
  const pfeilAn = () => eigenes.werte.optionen.pfeil === true;
  let schauStopp = null, schauUhr = null, grundZuletzt = '', grundZeit = 0;
  const schauWeg = () => { const f = schauStopp; schauStopp = null; grundZuletzt = ''; clearTimeout(schauUhr); if (f) f(); };
  const schauHin = () => { if (!schauStopp) { const ich = schauStopp = schauer(b => { if (schauStopp !== ich) return; if (b.grund) { if (b.grund === grundZuletzt && Date.now() - grundZeit < 2000) return; grundZeit = Date.now(); } grundZuletzt = b.grund || ''; if (!b.grund) { setzeMarke(b); if (Date.now() - blickWeiter < 150) return; blickWeiter = Date.now(); } sende('blick', b); }, () => { if (schauStopp === ich) schauStopp = null; }); } clearTimeout(schauUhr); schauUhr = setTimeout(schauWeg, 30000); schauUhr.unref(); };
  // Gleicht Preise selbst mit UEX ab: Waren stündlich, Schiffsteile alle 6 Stunden. Nur wenn eine Anzeige offen ist, schickt keine eigenen Daten mit.
  // Klappt es nicht, bleiben die alten Preise, neuer Versuch nach 10 Minuten
  let gleichtAb = false; const STUNDE = 3600000;
  const gleicheAb = async () => {
    if (gleichtAb || !hoerer.size) return; gleichtAb = true; const jetzt = Date.now();
    try { if (jetzt - (marktDa().geladen || 0) >= STUNDE && jetzt - preisZeit >= STUNDE / 6) { preisZeit = jetzt; await ladePreise(handelOrdner, preisQuelle); markt = null; sende('preise', { art: 'waren' }); } } catch (e) { console.log('Hinweis: Preisabgleich nicht möglich,', e.message); }
    try { if (jetzt - (halleDa().geladen || 0) >= 6 * STUNDE && jetzt - teilZeit >= STUNDE / 6) { teilZeit = jetzt; await ladeTeilPreise(schiffOrdner, preisQuelle); halle = null; sende('preise', { art: 'teile' }); } } catch (e) { console.log('Hinweis: Abgleich der Teilepreise nicht möglich,', e.message); }
    gleichtAb = false;
  };
  const abgleichUhr = abgleich ? setInterval(gleicheAb, abgleich) : null;
  const teile = (k) => sende('eigenes', { [k]: eigenes.werte[k] });
  const erhalten = namen => {
    const b = eigenes.werte.bauplan, neu = [...new Set(namen)].filter(n => n && !b.habe.includes(n));
    if (neu.length) { eigenes.setze('bauplan', { ...b, habe: [...b.habe, ...neu] }); teile('bauplan'); }
  };
  protokoll.on('neu', l => { sende('protokoll', protokoll.liste); erhalten(l.map(bauplanName)); });
  erhalten([...protokoll.fruehere(), ...protokoll.liste.map(bauplanName)]);
  // Erst merken, wenn das Spiel ihn angenommen hat
  v.on('status', async () => { const k = v.kennsatz; if (v.status !== 'verbunden' || !kennsatzDatei || k === abgelegt) return; abgelegt = k; try { await tresor.lege(k); } catch (e) { abgelegt = ''; console.log('Hinweis:', e.message); } sende('stand', stand()); });
  v.on('status', () => { if (v.status !== 'verbunden' && v.status !== 'still') { letzte = null; auftrag = null; flugbuch.pause(); } schildPruefe(); sende('stand', stand()); });
  v.on('aktionen', () => sende('stand', stand()));
  v.on('fehler', t => console.log('Hinweis:', t));
  v.on('meldung', m => {
    // Auftragsdetails kommen nur bei Änderungen, also merken
    const a = m.figur && m.figur.zustand && m.figur.zustand.auftrag;
    if (a) { if (a.details || !auftrag || a.stand !== auftrag.stand) auftrag = a; else a.details = auftrag.details; } else if (m.figur) auftrag = null;
    // Ereignisse stehen nur in einer einzigen Meldung, also getrennt sammeln
    const neu = m.ereignisse ? m.ereignisse.liste : [];
    if (neu.length) { ereignisse.push(...neu.map(e => ({ art: e.art, zeit: Date.now() }))); ereignisse.splice(0, ereignisse.length - 20); sende('stand', stand()); }
    if (neu.some(e => e.art === 2)) {   // Todesort merken, damit man seine Sachen wiederfindet
      const wo = (letzte && letzte.figur && letzte.figur.zustand && letzte.figur.zustand.ort ? letzte.figur.zustand.ort.ebenen : []).map(e => e.text).filter(Boolean);
      if (wo.length) { eigenes.setze('merker', [{ id: 'tod', name: 'Zuletzt gestorben', art: 'Tod', ort: wo.join(', '), notiz: '', zeit: Date.now() }, ...eigenes.werte.merker.filter(e => e.id !== 'tod')]); teile('merker'); }
    }
    delete m.ereignisse; flugbuch.nimm(m);
    letzte = m;
    // Kurs ungebremst für den Live-Kompass, alles andere geht gebündelt
    const kurs = m.fahrzeug?.zustand?.flug?.werte?.kurs; if (Number.isFinite(kurs) && Math.abs(kurs - kursGesendet) > 0.02) { kursGesendet = kurs; sende('kurs', Math.round(kurs * 100) / 100); }
    if (schild) { const w = m.fahrzeug?.zustand?.flug?.werte; schild.schreib(A.zeileKurs(Number.isFinite(w?.hoehe) ? kurs : NaN)); }
    if (Date.now() - gesendet >= 190) { schildPruefe(); gesendet = Date.now(); sende('meldung', m); }   // etwa 5 je Sekunde reichen dem Tablet
  });

  const server = http.createServer(async (req, res) => {
    const json = (code, o) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(o)); };
    const eigen = [`127.0.0.1:${server.address().port}`, `localhost:${server.address().port}`];
    if (!eigen.includes(req.headers.host)) return json(403, { fehler: 'Nur von diesem PC' });
    const pfad = new URL(req.url, 'http://x').pathname;
    res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('cache-control', 'no-store');
    if (req.method === 'POST') {
      // Fremde Webseiten im selben Browser dürfen nichts auslösen
      if (!eigen.map(h => 'http://' + h).includes(req.headers.origin) || req.headers['content-type'] !== 'application/json') return json(403, { fehler: 'Nicht erlaubt' });
      let text = ''; req.setEncoding('utf8');
      for await (const t of req) { text += t; if (text.length > (pfad === '/uex/melden' ? uex.MAX_BILD + 200000 : pfad === '/eigenes' ? 4e6 : pfad === '/teilen' || pfad === '/discord/teilen' ? 9000 : 1000)) return json(413, { fehler: 'Zu lang' }); }
      let o; try { o = JSON.parse(text); } catch { return json(400, { fehler: 'Unlesbar' }); }
      if (pfad === '/logbuch-tabelle') {   // nur auf Knopfdruck, schreibt eine Datei auf diesem PC
        if (!tabellenOrdner) return json(200, { fehler: 'Speichern ist hier nicht eingerichtet' });
        try { const l = await logbuch.lies(), ziel = path.join(tabellenOrdner, `Logbuch ${tagVon(Date.now())}.csv`); await fs.promises.mkdir(tabellenOrdner, { recursive: true }); await fs.promises.writeFile(ziel, tabelle(l.sitzungen, flugbuch.tage)); return json(200, { ok: true, datei: path.basename(tabellenOrdner) + '\\' + path.basename(ziel) }); }
        catch (e) { return json(200, { fehler: e.code === 'EBUSY' || e.code === 'EPERM' ? 'Die Tabelle ist gerade geöffnet, bitte in Excel schließen' : 'Die Tabelle ließ sich nicht speichern' }); }
      }
      if (pfad === '/beenden') { flugbuch.speichere(); json(200, { ok: true }); if (require.main === module) setTimeout(() => process.exit(0), 100); return; }
      if (pfad === '/eigenes') {
        if (typeof o.bereich !== 'string' || !eigenes.setze(o.bereich, o.wert)) return json(400, { fehler: 'Eintrag passt nicht' }); if (o.bereich === 'optionen') { schildVersuch = 0; schildPruefe(true); }
        if (!pfeilAn()) schauWeg(); teile(o.bereich); return json(200, { ok: true });
      }
      if (pfad === '/preise-laden') {   // nur auf Knopfdruck, höchstens einmal je Minute, schickt keine eigenen Daten mit
        if (Date.now() - preisZeit < 60000) return json(200, { fehler: 'Bitte eine Minute warten' });
        preisZeit = Date.now(); try { await ladePreise(handelOrdner, preisQuelle); markt = null; return json(200, { ok: true }); } catch (e) { return json(200, { fehler: e.message }); }
      }
      if (pfad === '/teilpreise-laden') {   // ebenso nur auf Knopfdruck, rund 7 MB
        if (Date.now() - teilZeit < 60000) return json(200, { fehler: 'Bitte eine Minute warten' });
        teilZeit = Date.now(); try { await ladeTeilPreise(schiffOrdner, preisQuelle); halle = null; return json(200, { ok: true }); } catch (e) { return json(200, { fehler: e.message }); }
      }
      if (pfad === '/uex/zugang') {
        if (o.weg === true) { zugang.token = zugang.schluessel = ''; return json(200, { ok: true }); }
        const t = typeof o.token === 'string' ? o.token.trim() : '', k = typeof o.schluessel === 'string' ? o.schluessel.trim() : '';
        if (!uex.zugangGueltig(t) || !uex.zugangGueltig(k)) return json(400, { fehler: 'Token oder Schlüssel fehlt oder ist unvollständig' });
        zugang.token = t; zugang.schluessel = k; return json(200, { ok: true });
      }
      if (pfad === '/uex/melden') {   // nur auf Knopfdruck, eine nach der anderen; echt nur mit Bestätigung und Bild
        if (!zugang.token) return json(200, { fehler: 'Gib zuerst deinen UEX-Zugang ein' });
        if (meldeLaeuft) return json(200, { fehler: 'Es wird gerade schon gesendet' });
        meldeLaeuft = true; try { return json(200, await uex.sende(uex.baue(o, marktDa()), zugang, uexZiel)); } catch (e) { return json(200, { fehler: e.message }); } finally { meldeLaeuft = false; }
      }
      if (pfad === '/discord/zugang') {
        if (o.weg === true) { dcTresor.vergiss(); dcAdresse = ''; vergissKanal(); return json(200, { ok: true }); }
        if (o.holen === true) {   // Adresse aus der Zwischenablage am PC, sie geht nie an die Oberfläche
          try { o.adresse = String(await teilen.holeWebhook() || '').trim(); } catch { return json(200, { fehler: 'Die Zwischenablage am PC ist gerade nicht erreichbar' }); }
          if (!DC.gueltig(o.adresse)) return json(200, { fehler: 'In der Zwischenablage am PC liegt keine Webhook-Adresse. Klicke in Discord zuerst auf „WebHook-URL kopieren“' });
        }
        if (!DC.gueltig(o.adresse)) return json(200, { fehler: 'Das ist keine Webhook-Adresse von Discord' });
        try { await dcTresor.lege(o.adresse); } catch { return json(200, { fehler: 'Windows konnte die Adresse nicht verschlüsseln, sie ist nicht gespeichert' }); } dcAdresse = o.adresse; return json(200, { ok: true });
      }
      if (pfad === '/discord/bot') {
        if (o.weg === true) { botTresor.vergiss(); botWort = ''; vergissKanal(); return json(200, { ok: true }); }
        if (o.holen === true) { try { o.schluessel = String(await teilen.holeBot() || '').trim(); } catch { return json(200, { fehler: 'Die Zwischenablage am PC ist gerade nicht erreichbar' }); } if (!DC.botGueltig(o.schluessel)) return json(200, { fehler: 'In der Zwischenablage am PC liegt kein Bot-Schlüssel' }); }
        if (!DC.botGueltig(o.schluessel)) return json(200, { fehler: 'Das ist kein Bot-Schlüssel von Discord' });
        try { await botTresor.lege(o.schluessel); } catch { return json(200, { fehler: 'Windows konnte den Schlüssel nicht verschlüsseln, er ist nicht gespeichert' }); } botWort = o.schluessel; vergissKanal(); return json(200, { ok: true });
      }
      if (pfad === '/discord/merker') {   // liest nur, schreibt nie in den Kanal
        kanalHolt ||= ausKanal(o.alles === true).catch(e => ({ fehler: e.message.replace('den Kennsatz', 'die Discord-Verbindung') })).finally(() => { kanalHolt = null; }); return json(200, await kanalHolt);
      }
      if (pfad === '/discord/teilen') {   // nur auf Knopfdruck, ein Merker je Druck
        if (dcLaeuft) return json(200, { fehler: 'Es wird gerade noch geteilt' }); if (o.code && o.code === dcZuletzt.code && Date.now() - dcZuletzt.zeit < 10000) return json(200, { fehler: 'Den hast du gerade eben geteilt' }); dcLaeuft = true;
        try { dcAdresse ||= await dcTresor.hole(); if (!DC.gueltig(dcAdresse)) return json(200, { fehler: 'Verbinde zuerst unter Optionen euren Discord' }); await discordSende(dcAdresse, o); dcZuletzt = { code: o.code, zeit: Date.now() }; return json(200, { ok: true }); } catch (e) { return json(200, { fehler: e.message.replace('den Kennsatz', 'die Discord-Adresse') }); } finally { dcLaeuft = false; }
      }
      if (pfad === '/teilen') {   // nur auf Knopfdruck: Merker in die Zwischenablage legen oder einen Code daraus holen, sonst nichts
        try {
          if (o.holen === true) { const c = String(await teilen.hole()).match(/(?:COS1|PNAV)-[A-Za-z0-9_-]{8,3500}/); return json(200, c ? { code: c[0] } : { fehler: 'In der Zwischenablage am PC liegt kein Code von R.A.G.E. Hub oder der Penguin-App' }); }
          if (typeof o.text !== 'string' || !o.text.trim() || o.text.length > 4000 || o.text.includes('\0')) return json(400, { fehler: 'Das lässt sich nicht kopieren' });
          await teilen.setze(o.text); return json(200, { ok: true });
        } catch { return json(200, { fehler: 'Die Zwischenablage am PC ist gerade nicht erreichbar' }); }
      }
      if (pfad === '/anzeige') {
        const id = String(o.id || '').slice(0, 20), t = Date.now(); if (!id) return json(400, { fehler: 'Ungültig' });
        if (typeof o.gemerkt === 'string') { const e = eigenes.werte.merker.find(x => x.id === o.gemerkt); if (schild && (e || notizFuer)) { schild.schreib(A.zeileEingabe(e && 'Gemerkt: ' + e.name)); } notizFuer = e ? e.id : ''; sende('gemerkt', { id: o.gemerkt.slice(0, 40), von: id }); return json(200, { ok: true }); } if (!schild) return json(200, { ok: true, aus: true });
        if (id !== geber.id && t - geber.zeit < 2000 && !(o.hatZiel === true && !geber.hatZiel)) return json(200, { ok: true, andere: true });
        if (typeof o.meldung === 'string') schild.schreib(A.zeileMeldung(o.meldung)); else { geber = { id, zeit: t, hatZiel: o.hatZiel === true, ziel: typeof o.ziel === 'string' ? o.ziel : '', punkt: M.nimmPunkt(o.punkt) }; schild.schreib(A.zeileStand(o)); nimmLeiste(o); } return json(200, { ok: true });
      }
      if (pfad === '/blick') { if (o.an === true && !pfeilAn()) { schauWeg(); return json(403, { fehler: 'Der Live-Pfeil ist aus. Einschalten geht unter „Optionen“' }); } if (o.an === true) schauHin(); else schauWeg(); return json(200, { ok: true }); }   // die Seite erneuert das alle 10 Sekunden, solange ein Ziel angesteuert wird
      if (pfad === '/standort') {   // nur nach Knopfdruck; aus der Zwischenablage gehen ausschließlich die drei Zahlen weiter
        if (standortLaeuft) return json(200, { fehler: 'Wird gerade schon geholt' });
        if (o.stopp === true) { stilleOhren(); return json(200, { ok: true }); }
        standortLaeuft = true; try { hoereZu(); return json(200, liesStandort(await ablage()) || { ok: true }); } catch { return json(200, { fehler: 'Die Zwischenablage ließ sich nicht lesen' }); } finally { standortLaeuft = false; }
      }
      if (pfad === '/sc/kennsatz') {
        if (o.vergessen === true) { tresor.vergiss(); abgelegt = v.kennsatz; sende('stand', stand()); return json(200, { ok: true }); }
        const k = typeof o.kennsatz === 'string' ? o.kennsatz.trim() : '';
        if (!/^[\x20-\x7e]{1,128}$/.test(k)) return json(400, { fehler: 'Der Kennsatz ist leer oder enthält ungültige Zeichen' });
        v.setzeKennsatz(k); return json(200, { ok: true });
      }
      if (pfad === '/sc/aktion') {
        if (typeof o.name !== 'string' || !v.aktionen.includes(o.name)) return json(403, { fehler: v.aktionen.length ? 'Vom Spiel nicht freigegeben' : 'Das Spiel gibt gerade keine Aktionen frei' });
        if (HEIKEL.includes(o.name) && o.sicher !== true) return json(409, { fehler: 'Bitte bestätigen' });
        if (o.halten !== undefined && !(Number.isInteger(o.halten) && o.halten >= 1 && o.halten <= 10000 && v.haltbar.includes(o.name))) return json(400, { fehler: 'Halten geht hier nicht' });
        try { const a = await v.loeseAus(o.name, o.halten); return json(200, a.status === 1 ? { ok: true } : { fehler: ANTWORT[a.status] || 'Unbekannte Antwort' }); }
        catch (e) { return json(200, { fehler: e.message }); }
      }
      return json(404, { fehler: 'Gibt es nicht' });
    }
    if (pfad === '/sc/daten') {
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      hoerer.add(res); req.on('close', () => hoerer.delete(res));
      res.write(`event: stand\ndata: ${JSON.stringify(stand())}\n\nevent: fassung\ndata: ${JSON.stringify(fassung)}\n\n`);
      res.write(`event: eigenes\ndata: ${JSON.stringify(eigenes.werte)}\n\n`); res.write(`event: protokoll\ndata: ${JSON.stringify(protokoll.liste)}\n\n`); res.write(`event: hoeren\ndata: ${JSON.stringify({ bis: hoertBis })}\n\n`);
      if (letzte) res.write(`event: meldung\ndata: ${JSON.stringify(letzte)}\n\n`);
      return;
    }
    if (pfad === '/bergbau') { gruben ??= bergbau(); return json(200, gruben); }
    if (pfad === '/karte') return json(200, karteDa());
    if (pfad === '/werft') { const h = halleDa(), namen = new Set(); return json(200, { ...h, schiffe: h.schiffe.filter(s => s.plaetze.length).map(({ klasse, name, von }) => ({ klasse, name, von })).sort((a, b) => a.name.localeCompare(b.name, 'de') || a.klasse.length - b.klasse.length).filter(s => !namen.has(s.name) && namen.add(s.name)) }); }
    if (pfad === '/schiff') { const s = halleDa().schiffe.find(x => x.klasse === new URL(req.url, 'http://x').searchParams.get('klasse')); return s ? json(200, s) : json(404, { fehler: 'Dieses Schiff steht nicht in den Spieldaten' }); }
    if (pfad === '/handel') return json(200, marktDa());
    if (pfad === '/uex/stand') return json(200, { zugang: !!zugang.token, bilder: bilder().map(b => ({ name: b.name, zeit: b.zeit })) });
    if (pfad === '/uex/bild') {
      const b = bilder().find(x => x.name === new URL(req.url, 'http://x').searchParams.get('name')); if (!b) return json(404, { fehler: 'Bild nicht gefunden' });
      return fs.readFile(b.datei, (e, d) => { if (e) return json(404, { fehler: 'Bild nicht lesbar' }); res.writeHead(200, { 'content-type': /png$/i.test(b.name) ? 'image/png' : 'image/jpeg', 'cross-origin-resource-policy': 'same-origin' }); res.end(d); });
    }
    if (pfad === '/rezepte') { kochbuch ??= rezepte(); return json(200, kochbuch); }
    if (pfad === '/logbuch') return logbuch.lies().then(l => json(200, l), () => json(200, { sitzungen: [], fehler: 'Die Protokolle ließen sich nicht lesen' }));
    if (pfad === '/discord/stand') return json(200, { da: !!dcAdresse || dcTresor.da, bot: !!botWort || botTresor.da });
    if (pfad === '/flugbuch') return json(200, { tage: flugbuch.tage });
    if (pfad === '/bauplaene') { plaene ??= bauplaene(ordner); return json(200, plaene); }
    const datei = path.join(ORDNER, pfad === '/' ? 'index.html' : path.basename(pfad)), typ = TYP[path.extname(datei)];
    fs.readFile(datei, (e, b) => {
      if (e || !typ) return json(404, { fehler: 'Gibt es nicht' });
      res.writeHead(200, { 'content-type': typ + '; charset=utf-8', 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'" }); res.end(b);
    });
  });
  if (kennsatz) v.setzeKennsatz(kennsatz);
  else if (tresor.da) tresor.hole().then(k => { if (k && !v.kennsatz) { abgelegt = k; v.setzeKennsatz(k); } }, e => console.log('Hinweis:', e.message));
  return new Promise((ok, nein) => { server.once('error', nein); server.listen(port, '127.0.0.1', () => ok({ server, v, port: server.address().port, eigenes, protokoll, ende: () => { clearInterval(abgleichUhr); flugbuch.ende(); if (schild) schild.ende(); if (rechner) rechner.ende(); stilleOhren(); schauWeg(); protokoll.ende(); v.schliesse(); server.closeAllConnections(); server.close(); } })); });
}
module.exports = { starte };

if (require.main === module) (async () => {
  const test = process.argv.includes('--test'), port = test ? 8796 : 8795;
  try {
    // Läuft schon ein R.A.G.E. Hub, wird es beendet und durch dieses ersetzt
    try {
      const a = await fetch(`http://127.0.0.1:${port}/beenden`, { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${port}` }, body: '{}' });
      if (a.ok) await new Promise(r => setTimeout(r, 600));
    } catch { /* es lief keines */ }
    let ordner = finde();
    if (test) { const spiel = require('./testspiel'); ordner = spiel.testordner(); await spiel.starte(2945, 'testspiel'); await spiel.uex(2946); await spiel.kanal(2947); }
    const s = await starte(test ? { port: 8796, test, discordApi: 'http://127.0.0.1:2947', discordSende: async (a, w) => { console.log('Discord (nur Test):', JSON.stringify(DC.baue(w))); return { ok: true }; }, tabellenOrdner: path.join(ordner, 'Logbuch-Tabellen'), spiel: 'http://127.0.0.1:2945', kennsatz: 'testspiel', ordner, uexZiel: 'http://127.0.0.1:2946/', ablage: require('./testspiel').ablage, lauscher: require('./testspiel').lauscher, teilen: require('./testspiel').teilen, schauer: require('./testspiel').schauer } : { ordner, abgleich: 30000, ueberlagerer: A.ueberlagere, discordDatei: path.join(__dirname, '..', 'daten', 'discord.geheim'), botDatei: path.join(__dirname, '..', 'daten', 'discord-bot.geheim'), flugDatei: path.join(__dirname, '..', 'daten', 'flugbuch.json'), tabellenOrdner: path.join(__dirname, '..', 'Logbuch-Tabellen'), eigenesDatei: path.join(__dirname, '..', 'daten', 'eigenes.json'), kennsatzDatei: path.join(__dirname, '..', 'daten', 'kennsatz.geheim') });
    console.log(`R.A.G.E. Hub${test ? ' (Testdaten)' : ''}: http://127.0.0.1:${s.port}   Beenden mit Strg+C`);
    if (!test) require('./tablet').verbinde({ port });
  } catch (e) { console.log(e.code === 'EADDRINUSE' ? 'Es läuft noch ein altes R.A.G.E. Hub. Bitte dessen schwarzes Fenster schließen und neu starten.' : e.message); process.exit(1); }
})();
