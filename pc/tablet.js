// Richtet die Kabelverbindung zum Tablet ein, solange R.A.G.E. Hub am PC läuft: Port 8795 des PCs wird dort als 127.0.0.1:8795 erreichbar.
// Installiert und ändert am Tablet nichts, die Weiterleitung verschwindet beim Abziehen.
'use strict';
const { execFile } = require('child_process'), fs = require('fs'), path = require('path');
// adb: eigene Angabe, Ordner „platform-tools“ neben dieser App, Android Studio oder der Suchpfad
const ADB = [process.env.ADB, path.join(__dirname, '..', 'platform-tools', 'adb.exe'), path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk', 'platform-tools', 'adb.exe')].find(p => p && fs.existsSync(p)) || 'adb';
const los = (a, adb) => new Promise((ok, nein) => execFile(adb, a, { timeout: 8000, windowsHide: true }, (e, t) => e ? nein(e) : ok(String(t))));
// Nur Geräte am Kabel, die USB-Debugging für diesen PC erlaubt haben. Geräte über WLAN (Adresse mit Port) und Emulatoren bleiben außen vor
const tablets = t => t.split(/\r?\n/).map(z => z.match(/^(\S+)\s+(device|unauthorized)\b.*?(?:model:(\S+))?$/)).filter(Boolean).map(z => ({ id: z[1], frei: z[2] === 'device', modell: z[3] || t.split(/\r?\n/).find(x => x.startsWith(z[1]))?.match(/model:(\S+)/)?.[1] || '' }));
function verbinde({ port = 8795, adb = ADB, takt = 5000, sag = t => console.log(t), befehl = a => los(a, adb) } = {}) {
  let uhr, zuletzt = '', ende = false; const melde = t => { if (t !== zuletzt) { zuletzt = t; if (t) sag(t); } };
  const runde = async () => {
    try {
      const l = tablets(await befehl(['devices', '-l'])).filter(x => !/:\d+$|^emulator-|_adb-tls/.test(x.id)), frei = l.filter(x => x.frei);
      for (const g of frei) if (!(await befehl(['-s', g.id, 'reverse', '--list'])).includes(`tcp:${port} tcp:${port}`)) await befehl(['-s', g.id, 'reverse', `tcp:${port}`, `tcp:${port}`]);
      if (frei.length) melde('Über das Kabel verbunden: ' + frei.map(g => g.modell || 'Android-Gerät').join(', ') + `. Dort im Browser öffnen: http://127.0.0.1:${port}`);
      else melde(l.length ? 'Das Gerät fragt nach USB-Debugging, bitte dort erlauben' : zuletzt ? 'Kein Gerät angesteckt' : '');
    } catch { /* adb fehlt oder antwortet nicht, R.A.G.E. Hub läuft auch ohne Tablet */ }
    if (!ende) uhr = setTimeout(runde, takt);
  };
  const erste = runde(); return { erste, ende: () => { ende = true; clearTimeout(uhr); } };
}
module.exports = { verbinde, tablets };
