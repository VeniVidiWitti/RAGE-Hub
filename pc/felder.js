// Felder der Star-Citizen-Schnittstelle sc.game.telemetry.v1 (Alpha 5.0.0).
// Feldnummern nach dem Star Citizen SDK von Cloud Imperium Games (github.com/cig-oss/starcitizen-sdk).
// Inoffizielles Projekt. Enthält alle Felder; neue, noch unbekannte werden übersprungen.
// Schreibweise: nummer: [name, typ, art]   art: '' immer da, '?' kann fehlen, '*' Liste
'use strict';
const A = 'Verfuegbar';
module.exports = {
  Meldung: { 1: ['kopf', 'Kopf', '?'], 3: ['fahrzeug', 'FahrzeugRahmen', '?'], 4: ['waffen', 'Waffen', '?'], 5: ['ereignisse', 'Ereignisse', '?'], 6: ['figur', 'Figur', '?'], 7: ['kraft', 'Kraft', '?'], 8: ['turm', 'Turm', '?'], 9: ['spiel', 'Spiel', '?'] },
  Kopf: { 1: ['nummer', 'varint', ''], 2: ['zeit', 'varint', ''] },
  Spiel: { 1: ['zustand', 'varint', ''], 2: ['menue', 'bool', ''], 3: ['modus', 'string', ''], 5: ['technik', 'Technik', '?'] },
  Technik: { 1: ['fps', 'float', ''], 2: ['bildzeit', 'float', ''], 3: ['hauptzeit', 'float', ''], 4: ['renderzeit', 'float', ''], 5: ['gpuzeit', 'float', '?'], 6: ['grafikspeicher', 'Grafikspeicher', '?'], 7: ['netz', 'Netz', '?'], 8: ['server', 'Server', '?'], 9: ['universum', 'varint', ''], 10: ['shardId', 'string', '?'], 11: ['shard', 'string', '?'] },
  Grafikspeicher: { 1: ['belegt', 'varint', ''], 2: ['verfuegbar', 'varint', ''] },
  Netz: { 1: ['ping', 'float', ''], 2: ['verlust', 'float', ''], 3: ['ein', 'varint', ''], 4: ['aus', 'varint', ''] },
  Server: { 1: ['fps', 'float', ''], 2: ['kuerzeste', 'float', ''], 3: ['laengste', 'float', ''], 4: ['haenger', 'varint', ''] },
  Kraft: { 2: ['drehung', 'Achsen', '?'], 3: ['schub', 'Achsen', '?'], 4: ['feuer', 'float', ''], 5: ['ruettler', 'float', ''] },
  Achsen: { 1: ['x', 'Achse', '?'], 2: ['y', 'Achse', '?'], 3: ['z', 'Achse', '?'] },
  Achse: { 1: ['widerstand', 'float', ''], 2: ['daempfung', 'float', ''] },
  Turm: { 1: ['nachtsicht', 'bool', ''] },
  Waffen: { 1: ['einstellungen', 'WaffenEinstellungen', '?'], 2: ['satzNr', 'varint', ''], 3: ['satz', 'string', ''], 4: ['liste', 'Waffe', '*'], 5: ['abwehr', 'Abwehr', '*'] },
  WaffenEinstellungen: { 1: ['ersatzentfernung', 'bool', ''], 2: ['gross', 'bool', ''], 3: ['linien', 'bool', ''], 4: ['versetzt', 'bool', ''], 5: ['nachlaufend', 'bool', ''], 6: ['einPunkt', 'bool', ''], 7: ['ausblenden', 'bool', ''], 8: ['fixiert', 'bool', ''] },
  Waffe: { 1: ['name', 'string', ''], 2: ['strom', 'bool', ''], 3: ['bereit', 'bool', ''], 4: ['imSatz', 'bool', ''] },
  Abwehr: { 1: ['art', 'varint', ''], 2: ['menge', 'varint', ''] },
  Verfuegbar: { 1: ['moeglich', 'bool', ''], 2: ['aktiv', 'bool', ''] },
  Messwert: { 1: ['wert', 'float', ''], 2: ['max', 'float', ''] },
  Name: { 1: ['id', 'string', ''], 2: ['text', 'string', ''] },

  FahrzeugRahmen: { 2: ['zustand', 'Fahrzeug', '?'] },
  Fahrzeug: {
    1: ['name', 'string', ''], 2: ['klasse', 'string', ''], 3: ['hersteller', 'string', ''], 4: ['art', 'varint', ''], 5: ['licht', 'bool', ''],
    6: ['tueren', 'Tueren', '?'], 7: ['warnung', 'Warnung', '?'], 8: ['flug', 'Flug', '?'], 9: ['strom', 'Strom', '?'], 10: ['schilde', 'Schilde', '?'],
    11: ['huelle', 'float', '?'], 12: ['hauptmodus', 'Hauptmodus', '?'], 13: ['quantum', 'Quantum', '?'],
  },
  Tueren: { 1: ['offen', 'varint', ''], 2: ['schloss', 'varint', ''] },
  Flug: { 1: ['zustand', 'FlugZustand', '?'], 2: ['einstellungen', 'FlugEinstellungen', '?'], 3: ['werte', 'FlugWerte', '?'] },
  FlugZustand: { 1: ['gelandet', 'bool', ''], 2: ['fahrwerk', 'varint', '?'], 3: ['vtol', 'varint', '?'], 4: ['umbau', 'varint', '?'] },
  FlugEinstellungen: {
    1: ['gekoppelt', A, '?'], 2: ['esp', A, '?'], 3: ['schwerkraft', A, '?'], 4: ['gschutz', A, '?'], 5: ['tempomat', A, '?'], 6: ['bremseMitBoost', 'bool', ''], 7: ['tempolimit', A, '?'], 8: ['abstand', A, '?'],
    9: ['abstandLandung', A, '?'], 10: ['stabilitaet', A, '?'], 11: ['kern', A, '?'], 12: ['hudScm', 'bool', ''], 13: ['hudNav', 'bool', ''], 14: ['hudNamen', 'bool', ''], 15: ['kursvorhersage', 'bool', ''],
    16: ['wind', A, '?'], 17: ['gschutzAusBeiBoost', 'bool', ''], 18: ['lagehaltung', A, '?'], 19: ['nachtsicht', 'bool', ''],
  },
  Warnung: { 1: ['strom', 'varint', ''], 2: ['waffen', 'varint', ''], 3: ['triebwerke', 'varint', ''], 4: ['schilde', 'varint', ''], 5: ['kuehlung', 'varint', ''], 6: ['quantum', 'varint', ''], 7: ['radar', 'varint', ''], 8: ['abstand', 'varint', ''], 9: ['treffer', 'varint', ''], 10: ['rakete', 'varint', ''] },
  FlugWerte: {
    1: ['tempo', 'float', ''], 2: ['wasserstoff', 'float', ''], 3: ['quantumtank', 'float', '?'], 4: ['g', 'Messwert', '?'], 5: ['boost', 'Boost', '?'],
    6: ['hoehe', 'float', '?'], 7: ['bodenabstand', 'float', ''], 8: ['steigen', 'float', ''], 9: ['luftdichte', 'float', ''], 10: ['kurs', 'float', ''],
  },
  Boost: { 1: ['an', 'bool', ''], 2: ['leistung', 'float', ''], 3: ['reserve', 'float', ''], 4: ['kritisch', 'bool', ''] },
  Strom: { 1: ['kraftwerk', 'bool', ''], 2: ['triebwerke', 'bool', ''], 3: ['waffen', 'bool', ''], 4: ['kuehler', 'bool', ''], 5: ['lebenserhaltung', 'bool', ''], 6: ['schwerkraft', 'bool', ''], 7: ['sensoren', 'bool', ''], 8: ['schilde', 'bool', ''], 9: ['schildemitter', 'bool', ''] },
  Schilde: { 1: ['gesamt', 'float', ''], 2: ['seiten', 'float', '*'] },
  Hauptmodus: { 1: ['modus', 'varint', ''], 2: ['bereit', 'bool', ''] },
  Quantum: { 1: ['zustand', 'varint', ''], 2: ['hochlauf', 'float', ''], 3: ['kalibrierung', 'float', ''], 4: ['ziel', 'Name', '?'], 5: ['restzeit', 'float', '?'], 6: ['reststrecke', 'double', '?'] },

  Ereignisse: { 1: ['liste', 'Ereignis', '*'] },
  Ereignis: { 1: ['art', 'varint', ''] },

  Figur: { 1: ['werte', 'Vitalwerte', '?'], 2: ['zustand', 'FigurZustand', '?'], 3: ['umgebung', 'Umgebung', '?'] },
  Vitalwerte: { 1: ['gesundheit', 'Messwert', '?'], 2: ['sauerstoff', 'Messwert', '?'], 3: ['hunger', 'Messwert', '?'], 4: ['durst', 'Messwert', '?'], 5: ['koerpertemperatur', 'Messwert', '?'], 7: ['puls', 'float', ''], 8: ['schwerkraft', 'float', ''], 9: ['druck', 'float', ''], 10: ['rausch', 'varint', ''] },
  FigurZustand: {
    1: ['bewegung', 'varint', ''], 2: ['rolle', 'varint', ''], 3: ['sitz', 'string', ''], 4: ['uec', 'varint', ''], 5: ['sitzmodus', 'varint', '?'], 6: ['ort', 'Ort', '?'],
    7: ['auftrag', 'Auftrag', '?'], 8: ['crimestat', 'varint', ''], 9: ['spieler', 'string', ''],
  },
  Ort: { 1: ['ebenen', 'Name', '*'], 2: ['recht', 'Name', '?'], 3: ['waffenruhe', 'bool', ''] },
  Auftrag: { 1: ['stand', 'varint', ''], 2: ['details', 'AuftragDetails', '?'] },
  AuftragDetails: { 1: ['id', 'string', ''], 2: ['titel', 'string', ''], 3: ['von', 'string', ''], 4: ['ziel', 'AuftragZiel', '?'], 5: ['erledigt', 'varint', ''], 6: ['gesamt', 'varint', ''], 7: ['ende', 'varint', '?'] },
  AuftragZiel: { 1: ['text', 'string', ''] },
  Umgebung: { 1: ['temperatur', 'float', ''], 2: ['strahlung', 'float', ''], 3: ['atembar', 'bool', ''] },

  AktionAnfrage: { 1: ['name', 'string', ''], 2: ['halten', 'varint', '?'] },
  AktionAntwort: { 1: ['status', 'varint', ''], 2: ['text', 'string', ''] },
  AktionsListe: { 1: ['aktionen', 'Aktion', '*'] },
  Aktion: { 1: ['name', 'string', ''], 2: ['gruppe', 'string', ''], 3: ['haltbar', 'bool', ''] },
  Leer: {},
};
