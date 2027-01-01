// Merkt sich den Kennsatz auf diesem PC. Windows verschlüsselt ihn (DPAPI): Lesen kann ihn nur dieses Windows-Konto auf diesem PC.
// Er geht über die Eingabe hinein und heraus, steht also nie in einem Befehl, einer Umgebung oder im Protokoll.
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const wandle = (art, text) => new Promise((ok, nein) => {
  const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String([Console]::In.ReadToEnd().Trim()); [Console]::Out.Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::${art}($b,$null,'CurrentUser')))`], { windowsHide: true, timeout: 10000, stdio: ['pipe', 'pipe', 'ignore'] });
  let t = ''; const fehler = () => nein(new Error('Windows konnte den Kennsatz nicht ' + (art === 'Protect' ? 'verschlüsseln' : 'entschlüsseln')));
  p.stdout.on('data', d => { t += d; }); p.stdin.on('error', () => {}); p.on('error', fehler); p.on('close', c => c === 0 && t ? ok(Buffer.from(t, 'base64')) : fehler()); p.stdin.end(text.toString('base64'));
});
class Tresor {
  constructor(datei) { this.datei = datei; }
  get da() { return !!this.datei && fs.existsSync(this.datei); }
  async hole() { return this.da ? (await wandle('Unprotect', fs.readFileSync(this.datei))).toString('utf8') : ''; }
  async lege(k) { if (!this.datei) return; const b = await wandle('Protect', Buffer.from(k, 'utf8')); fs.mkdirSync(path.dirname(this.datei), { recursive: true }); fs.writeFileSync(this.datei + '.neu', b); fs.renameSync(this.datei + '.neu', this.datei); }
  vergiss() { if (this.datei) fs.rmSync(this.datei, { force: true }); }
}
module.exports = { Tresor };
