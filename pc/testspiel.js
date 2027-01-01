// Testspiel: ahmt die Schnittstelle von Star Citizen nach, damit sich alles ohne Spiel prüfen lässt.
'use strict';
const http2 = require('http2');
const { lies, schreibe, packe, zerleger } = require('./protobuf');
const { alleAktionen } = require('../oberflaeche/aktionen');
const { DIENST } = require('./sc-verbindung');

function starte(port, kennsatz, takt = 50) {
  const z = { licht: true, fahrwerk: 1, tuer: 2, schloss: 2, modus: 2, vtol: 1, strom: true, zuletzt: {}, ausgeloest: [], zuFuss: false, stumm: false };
  const beginn = Date.now();
  let nr = 0;
  const welle = (t, dauer, von, bis) => von + (bis - von) * (0.5 + 0.5 * Math.sin(t / dauer * 2 * Math.PI));
  const meldung = () => {
    const t = (Date.now() - beginn) / 1000;
    const qt = t % 60, reist = qt > 40;
    return {
      kopf: { nummer: ++nr, zeit: Date.now() },
      spiel: { zustand: 3, menue: false, modus: 'Test', technik: { fps: 88, bildzeit: 11.4, hauptzeit: 9.1, renderzeit: 7.7, gpuzeit: 10.8, grafikspeicher: { belegt: 7900, verfuegbar: 11200 }, netz: { ping: 34, verlust: 0.2, ein: 2400000, aus: 310000 }, server: { fps: 27, kuerzeste: 30, laengste: 51, haenger: 2 }, universum: Date.now(), shard: 'Testshard' } },
      ereignisse: z.tot ? (z.tot = false, { liste: [{ art: 2 }] }) : nr === 3 ? { liste: [{ art: 1 }, { art: 3 }] } : undefined,
      waffen: z.zuFuss ? undefined : { einstellungen: { fixiert: true, linien: true }, satzNr: 0, satz: 'Alle Waffen', liste: [{ name: 'Testlaser links', strom: true, bereit: true, imSatz: true }, { name: 'Testlaser rechts', strom: true, bereit: false, imSatz: true }], abwehr: [{ art: 1, menge: 24 }, { art: 2, menge: 6 }] },
      kraft: { feuer: 0.1, ruettler: 0, drehung: { x: { widerstand: 0.2, daempfung: 0.1 } } },
      fahrzeug: z.zuFuss ? undefined : { zustand: {
        name: 'Testschiff', hersteller: 'R.A.G.E. Hub', art: 1, licht: z.licht, tueren: { offen: z.tuer, schloss: z.schloss },
        flug: {
          zustand: { gelandet: false, fahrwerk: z.fahrwerk, vtol: z.vtol }, einstellungen: { gekoppelt: { moeglich: true, aktiv: true }, esp: { moeglich: true, aktiv: true }, gschutz: { moeglich: true, aktiv: true }, stabilitaet: { moeglich: true, aktiv: false }, wind: { moeglich: false, aktiv: false }, tempolimit: { moeglich: true, aktiv: false }, hudScm: true },
          werte: { tempo: welle(t, 24, 40, 226), wasserstoff: 0.82 - (t % 600) / 1500, quantumtank: 0.64, g: { wert: welle(t, 9, 0.6, 4.2), max: 5.1 }, boost: { an: false, reserve: welle(t, 15, 0.4, 1), kritisch: false },
            hoehe: reist ? undefined : welle(t, 40, 1200, 8600), bodenabstand: welle(t, 40, 900, 8100), steigen: welle(t, 20, -60, 60), luftdichte: 0.4, kurs: (t * 4) % 360 },
        },
        strom: { kraftwerk: z.strom, triebwerke: z.strom, waffen: z.strom, schilde: z.strom },
        warnung: { strom: 1, waffen: 1, triebwerke: 1, schilde: 4, kuehlung: 1, quantum: 2, radar: 1, abstand: 1, treffer: 1, rakete: 5 },
        schilde: { gesamt: 0.7, seiten: [welle(t, 11, 0.15, 1), 1, welle(t, 17, 0.5, 1), 0.78] }, huelle: 0.94,
        hauptmodus: { modus: z.modus, bereit: true },
        quantum: reist ? { zustand: 4, hochlauf: 1, kalibrierung: 1, ziel: { id: 'test', text: 'Testhafen' }, restzeit: 60 - qt, reststrecke: (60 - qt) * 2.1e8 } : { zustand: 2, hochlauf: 0, kalibrierung: 0 },
      } },
      figur: {
        werte: { gesundheit: { wert: 100, max: 100 }, sauerstoff: { wert: 97 - (t % 900) / 15, max: 100 }, hunger: { wert: 62, max: 100 }, durst: { wert: 24, max: 100 }, puls: welle(t, 6, 72, 88) },
        zustand: { bewegung: z.zuFuss ? 1 : 3, rolle: z.zuFuss ? 0 : 1, sitz: z.zuFuss ? '' : 'Pilotensitz', sitzmodus: z.zuFuss ? undefined : 2, uec: 1284500 + Math.floor(t / 25) * 1500, crimestat: 0, spieler: 'Testpilot',
          ort: { ebenen: [{ id: 's', text: 'Testsystem' }, { id: 'p', text: 'Testplanet' }, { id: 'o', text: 'Testhafen' }], waffenruhe: false },
          // Details kommen wie im echten Spiel nur, wenn sich der Stand ändert
          auftrag: { stand: 1, details: nr % 400 === 1 ? { titel: 'Testlieferung', von: 'R.A.G.E. Hub', ziel: { text: 'Bring 3 von 5 Kisten zum Testhafen' }, erledigt: 3, gesamt: 5 } : undefined } },
        umgebung: { temperatur: 21, atembar: true },
      },
    };
  };
  const wirkung = {
    v_lights: () => { z.licht = !z.licht; }, v_toggle_landing_system: () => { z.fahrwerk = z.fahrwerk === 1 ? 3 : 1; },
    v_toggle_all_doors: () => { z.tuer = z.tuer === 1 ? 2 : 1; }, v_toggle_all_doorlocks: () => { z.schloss = z.schloss === 1 ? 2 : 1; },
    v_master_mode_cycle: () => { z.modus = z.modus === 1 ? 2 : 1; }, v_vtol_toggle: () => { z.vtol = z.vtol === 1 ? 3 : 1; }, v_power_toggle: () => { z.strom = !z.strom; }, v_atc_request: () => {},
  };
  for (const n of 'agree angry atease attention blah bored bow burp cheer chicken clap come cry dance disagree failure flex flirt gasp gloat greet laugh launch point rude salute sit sleep smell taunt threaten wait wave whistle neu_im_spiel'.split(' ')) wirkung['emote_' + n] = () => {};
  for (const n of [...alleAktionen(), 'v_ganz_neu']) wirkung[n] = wirkung[n] || (() => {});
  const HALTBAR = ['foip_pushtotalk', 'foip_pushtotalk_proximity', 'foip_viewownplayer', 'v_ifcs_speed_limiter_down', 'v_ifcs_speed_limiter_up', 'v_invoke_ping', 'v_scanning_trigger_scan'];
  const server = http2.createServer();
  server.on('stream', (s, h) => {
    s.on('error', () => {});
    const kopf = { ':status': 200, 'content-type': 'application/grpc' };
    if (h.authorization !== 'Bearer ' + server.kennsatz) { s.respond({ ...kopf, 'grpc-status': '16' }, { endStream: true }); return; }
    const ende = b => { s.respond(kopf, { waitForTrailers: true }); s.on('wantTrailers', () => s.sendTrailers({ 'grpc-status': '0' })); s.end(packe(b)); };
    const methode = h[':path'].replace(DIENST, '');
    if (methode === 'TelemetryStream') {
      s.respond(kopf); nr = 0;
      const uhr = setInterval(() => { if (!z.stumm) s.write(packe(schreibe('Meldung', meldung()))); }, takt);
      s.on('close', () => clearInterval(uhr));
    } else if (methode === 'ListTriggerableActions') ende(schreibe('AktionsListe', { aktionen: Object.keys(wirkung).map(name => ({ name, gruppe: 'test', haltbar: HALTBAR.includes(name) })) }));
    else if (methode === 'TriggerGameAction') {
      const nimm = zerleger(b => {
        const { name, halten } = lies('AktionAnfrage', b), jetzt = Date.now();
        let status = 1;
        if (!wirkung[name]) status = 2;
        else if (jetzt - (z.zuletzt[name] || 0) < 200) status = 4;
        else { z.zuletzt[name] = jetzt; wirkung[name](); z.ausgeloest.push(halten ? name + ':' + halten : name); }
        ende(schreibe('AktionAntwort', { status }));
      });
      s.on('data', nimm);
    } else s.respond({ ...kopf, 'grpc-status': '12' }, { endStream: true });
  });
  server.kennsatz = kennsatz; server.zustand = z;
  return new Promise((ok, nein) => { server.once('error', nein); server.listen(port, '127.0.0.1', () => ok(server)); });
}
// Erfundene Spieldateien für den Test
function testordner() {
  const fs = require('fs'), path = require('path'), o = fs.mkdtempSync(path.join(require('os').tmpdir(), 'rage-hub-test-')), s = path.join(o, 'data', 'Localization', 'german_(germany)');
  fs.mkdirSync(s, { recursive: true }); fs.mkdirSync(path.join(o, 'logbackups')); fs.mkdirSync(path.join(o, 'ScreenShots')); fs.writeFileSync(path.join(o, 'ScreenShots', 'Testbild.png'), testbild());
  const auftrag = (n, titel, von, lohn, region, plaene) => [`Test_${n}_Title_001=${titel} <EM4>[BP]</EM4> <EM4>200 EP</EM4>`, `Test_${n}_Desc_001,P=<EM4>[!]</EM4> Baupläne nur für ${lohn} aUEC Mission\\n\\n# Ruf: 200 EP (${von})\\n# Missions-Cooldown: 5 Minuten\\n# Mission teilbar: Ja\\n-----\\nText\\nMÖGLICHE BAUPLÄNE FÜR DIESEN MISSIONSTYP\\n\\n# Min. Reputation: Anwärter (0 Ruf)\\n# Max. Reputation: Keine Angaben\\n\\n# Baupläne (Chance 40%):\\n${plaene.map(p => '    - ' + p).join('\\n')}\\n\\n# Region: ${region}\\n`];
  fs.writeFileSync(path.join(s, 'global.ini'), '\ufeffFrontend_PU_Version,P=Test\\nStand: 01.01.2027\r\n' + [...auftrag('A', 'Testlieferung', 'Testfirma', '27.000', 'Testsystem', ['Testlaser', 'Testkühler']), ...auftrag('B', 'Testjagd', 'Testwache', '44.000', 'Anderes System', ['Testlaser', 'Testhelm'])].join('\r\n'));
  const z = (t, zeit) => `<${zeit}> [Notice] <SHUDEvent_OnNotification> Added notification "${t}" [0] to queue. New queue size: 1, MissionId: [0], ObjectiveId: [] [Test]\n`;
  fs.writeFileSync(path.join(o, 'Game.log'), z('Auftrag angenommen: Testlieferung: ', '2026-12-30T11:00:00.000Z') + z('Essen & Trinken: Dies ist ein langer Spieltipp, der in R.A.G.E. Hub nicht erscheinen soll, weil er stört.', '2026-12-30T11:00:01.000Z') + z('Waffenstillstandszone - Kampfhandlung untersagt!: ', '2026-12-30T11:00:02.000Z'));
  fs.writeFileSync(path.join(o, 'logbackups', 'alt.log'), z('Bauplan erhalten: Testhelm', '2026-12-29T11:00:00.000Z'));
  fs.writeFileSync(path.join(o, 'logbackups', 'Game Build(1) Test.log'), testprotokoll(Date.now() - 26 * 3600000));
  return o;
}
// Erfundene Sitzung von zwei Stunden für das Logbuch, mit dem Namen eines Mitspielers, der nirgends auftauchen darf
function testprotokoll(start) {
  const id = n => `0000000${n}-0000-4000-8000-000000000000`, z = (min, t) => `<${new Date(start + min * 60000).toISOString()}> [Notice] ${t} [Test]\n`, laden = (min, art, was, n, preis, kiosk) => z(min, `<CEntityComponentShopUIProvider::SendShop${art}Request> Sending SShop${art}Request - playerId[1] shopId[2] shopName[SCShop_H_Pharmacy_Levski] kioskId[${kiosk}] client_price[${preis}.000000] itemClassGUID[x] itemName[${was}] quantity[${n}]`), antwort = (min, e, kiosk) => z(min, `<CEntityComponentShopUIProvider::RmShopFlowResponse> Received ShopFlowResponse - playerId[1] shopId[2] shopName[x] kioskId[${kiosk}] kioskState[y] result[${e}] type[Buying]`);
  const an = (min, n, t) => z(min, `<SHUDEvent_OnNotification> Added notification "Auftrag angenommen: ${t}: " [1] to queue. New queue size: 1, MissionId: [${id(n)}], ObjectiveId: []`), aus = (min, n, art, grund) => z(min, `<EndMission> Ending mission for player. MissionId[${id(n)}] Player[Mitspielername] PlayerId[1] CompletionType[${art}] Reason[${grund}]`);
  return 'Kopf ohne Uhrzeit\n' + z(0, '<Init> Start') + laden(5, 'Buy', 'Test_Pen_01', 4, 500, 7) + antwort(5.1, 'Success', 7) + laden(6, 'Buy', 'Carryable_TBO_InventoryContainer_8SCU', 1, 900, 8) + antwort(6.1, 'Fail', 8) + laden(7, 'Buy', 'Ohne_Antwort', 1, 50, 9)
    + an(10, 1, 'Testlieferung <EM4>[BP]*</EM4> <EM4>100 / 200 EP</EM4>') + z(30, `<MissionEnded> Received MissionEnded push message for: mission_id ${id(1)} - mission_state MISSION_STATE_COMPLETED`) + aus(30, 1, 'Complete', 'Mission Ended') + an(40, 2, 'Testjagd') + aus(119, 2, 'Abandon', 'Player left') + an(50, 3, 'Testsuche') + aus(55, 3, 'Abandon', 'Player request')
    + z(60, '<Quantum Drive Arrived - Arrived at Final Destination> [ItemNavigation][CL][1] | NOT AUTH | DRAK_Cutlass_Black_123456789012[123456789012]|CSCItemNavigation::OnQuantumDriveArrived|x')
    + z(70, '<CEntityComponentCommodityUIProvider::SendCommodityBuyRequest> Sending SShopCommodityBuyRequest - playerId[1] shopId[2] shopName[SCShop_Trdpst_Warehouse_OTLW_Int_B] kioskId[3] price[1000.000000] shopPricePerCentiSCU[1.0] resourceGUID[ware-1] autoLoading[0] quantity[1000.000000 cSCU]') + z(90, '<CEntityComponentCommodityUIProvider::SendCommoditySellRequest> Sending SShopCommoditySellRequest - playerId[1] shopId[2] shopName[SCShop_Admin_lt_base_g] kioskId[3] amount[1500.000000] resourceGUID[ware-1] autoLoading[1] quantity[10]')
    + z(95, "<Vehicle Destroyed> Vehicle 'X_1' [1] class 'X' (owner player [1], driver [0]) destroyed: reason [Combat] level [0] -> [2] killer 'Mitspielername' [1]") + z(120, '<SystemQuit> Ende');
}
// Nachgestelltes UEX: merkt sich die letzte Meldung
function uex(port) {
  const s = require('http').createServer(async (q, a) => {
    let t = ''; q.setEncoding('utf8'); for await (const x of q) t += x; const o = JSON.parse(t); s.letzte = { kopf: q.headers, o };
    const f = q.headers.authorization !== 'Bearer testtoken' ? 'no_api_found' : q.headers['secret-key'] !== 'testschluessel' ? 'invalid_secret_key' : !o.screenshot ? 'screenshot_required' : '';
    a.writeHead(f ? 400 : 200, { 'content-type': 'application/json' }); a.end(JSON.stringify(f ? { status: f } : { status: 'ok', data: { ids_reports: o.prices.map((_, i) => o.is_production ? String(i + 1) : '0') } }));
  });
  return new Promise(r => s.listen(port, '127.0.0.1', () => r(s)));
}
// Einfaches Testbild als PNG
function testbild(b = 640, h = 360) {
  const z = require('zlib'), roh = Buffer.alloc((b * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const i = y * (b * 3 + 1) + 1 + x * 3; roh[i] = x * 255 / b; roh[i + 1] = y * 255 / h; roh[i + 2] = (x >> 5 ^ y >> 5) & 1 ? 160 : 60; }
  const teil = (n, d) => { const k = Buffer.concat([Buffer.from(n), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(z.crc32(k)); return Buffer.concat([l, k, c]); }, kopf = Buffer.alloc(13); kopf.writeUInt32BE(b); kopf.writeUInt32BE(h, 4); kopf[8] = 8; kopf[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), teil('IHDR', kopf), teil('IDAT', z.deflateSync(roh)), teil('IEND', Buffer.alloc(0))]);
}
// Wechselt zwischen einem Punkt im All bei Everus Harbor und einem am Boden von Hurston
let ablageNr = 0; const ablage = async () => ablageNr++ % 2 ? 'Coordinates: x:12850457093.0 y:-1000500.5 z:0.0' : 'Coordinates: x:12849949350.6875 y:-903464.4375 z:501489.0625';
// Spielt /showlocation nach: erst All bei Everus Harbor, dann eine Wanderung am Boden von Hurston, das sich dabei dreht
function lauscher(neu) {
  const H = { x: 12850457.093, y: 0, z: 0 }, R = 1000500.5, null0 = Date.now(); let n = 0;
  const uhr = setInterval(() => { const i = n++, t = Date.now(); if (!i) return neu({ x: 12849949350.6875, y: -903464.4375, z: 501489.0625, t });
    const b = Math.min(i - 1, 5) * 0.002, w = -Math.PI / 2 + 2 * Math.PI * (t - null0) / (2.48 * 3600000); neu({ x: H.x * 1000 + R * Math.cos(b) * Math.cos(w), y: R * Math.cos(b) * Math.sin(w), z: R * Math.sin(b), t }); }, 2500);
  return () => clearInterval(uhr);
}
let geteilt = ''; const teilen = { setze: async t => { geteilt = t; }, hole: async () => geteilt, holeWebhook: async () => 'https://discord.com/api/webhooks/' + '1'.repeat(18) + '/' + 'a'.repeat(68), holeBot: async () => TESTBOT };
const TESTBOT = Buffer.from('123456789012345678').toString('base64url') + '.abcdef.' + 'b'.repeat(38);
// Spielt Discord nach: ein Webhook, ein Kanal mit drei Merkern und etwas Gerede
function kanal(port) {
  const { merkerCode } = require('../oberflaeche/freunde.js'), t = Date.now(), p = (x, y, z, mehr) => ({ sys: 'Stanton', x, y, z, t: t - 3600000, genau: true, ...mehr });
  const c = [merkerCode({ name: 'Erzfeld Nord', art: 'Erz', notiz: 'Quantanium, zwei Felsen', ort: 'Stanton, Hurston', pos: p(12849.9, -0.9, 0.6) }, true), merkerCode({ name: 'Altes Wrack', art: 'Wrack', notiz: '', ort: 'Stanton, Hurston', pos: p(12851.457, 0.1, 0.02) }, true), merkerCode({ name: 'Treffpunkt ohne Koordinaten', art: 'Ort', notiz: 'hier sammeln', ort: 'Stanton, Everus Harbor' }, true)];
  const n = [['Testpilot', 'Wer kommt mit?'], ['Gruppen-Webhook', '', c[0]], ['Testpilotin', 'Schaut mal ' + c[1]], ['Gruppen-Webhook', '', c[2]], ['Testpilot', 'Kaputter Code COS1-0000000abcdefghijkl']].map(([von, content, im], i) => ({ id: String(200000000000000000n - BigInt(i)), type: 0, timestamp: new Date(t - i * 5400000).toISOString(), author: { username: von }, content, attachments: [], embeds: im ? [{ title: 'Merker', description: 'Code:\n' + im }] : [] }));
  const s = require('http').createServer((q, a) => { const w = q.url.startsWith('/webhooks/'), ok = w || q.headers.authorization === 'Bot ' + TESTBOT; a.writeHead(ok ? 200 : 401, { 'content-type': 'application/json' }); a.end(JSON.stringify(!ok ? {} : w ? { channel_id: '300000000000000000', guild_id: '400000000000000000' } : n)); });
  return new Promise(r => s.listen(port, '127.0.0.1', () => r(s)));
}
// Spielt die Anzeige nach: steht bei Everus Harbor und dreht sich langsam
function schauer(neu) { let i = 0; const uhr = setInterval(() => { i++; neu({ dir: [Math.round(10 * Math.sin(i / 20)), 5, wenden(i)], p: { x: 12849949350.6875 + i * 200, y: -903464.4375, z: 501489.0625 }, t: Date.now() }); }, 200); return () => clearInterval(uhr); }
const wenden = i => (i * 2 + 180) % 360 - 180;
module.exports = { kanal, schauer, teilen, starte, testordner, testprotokoll, uex, testbild, ablage, lauscher };
