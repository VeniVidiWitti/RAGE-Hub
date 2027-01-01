// Holt die Koordinaten, die /showlocation im Spiel in die Windows-Zwischenablage legt. Nur nach einem Tippen auf „Standort holen“.
// Danach wird eine Weile mitgehört, damit der genaue Augenblick bekannt ist: Planeten drehen sich mit bis zu 700 m je Sekunde.
// Alles andere in der Zwischenablage wird verworfen, nie gespeichert, angezeigt oder weitergegeben.
'use strict';
const { execFile, spawn } = require('child_process');
const Z = '(-?\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)', MUSTER = new RegExp(`\\bx\\s*[:=]\\s*${Z}[\\s,;]+y\\s*[:=]\\s*${Z}[\\s,;]+z\\s*[:=]\\s*${Z}(?![\\d.])`, 'i');
// Meter im Sonnensystem, oder null
function liesStandort(t) {
  const m = typeof t === 'string' && t.length <= 500 && t.match(MUSTER); if (!m) return null;
  const [x, y, z] = m.slice(1).map(Number); return [x, y, z].every(n => Number.isFinite(n) && Math.abs(n) < 1e12) ? { x, y, z } : null;
}
const BEFEHL = '$t = Get-Clipboard -Raw; if ($t -and $t.Length -le 500) { [Console]::Out.Write($t) }';
const zwischenablage = () => new Promise((ok, nein) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', BEFEHL], { windowsHide: true, timeout: 8000, maxBuffer: 20000 }, (e, t) => e ? nein(new Error('Die Zwischenablage ließ sich nicht lesen')) : ok(t)));
// Meldet jede neue Kopie mit x:, y: und z: samt Uhrzeit. Windows zählt Änderungen mit, der Inhalt wird nur dann gelesen. Endet mit R.A.G.E. Hub.
const LAUSCHE = `$ErrorActionPreference='SilentlyContinue'
Add-Type -Namespace C -Name Z -MemberDefinition '[DllImport("user32.dll")] public static extern uint GetClipboardSequenceNumber();'
$n=[C.Z]::GetClipboardSequenceNumber(); [Console]::Out.WriteLine('bereit'); $i=0
while($true){ Start-Sleep -Milliseconds 80; $i++; if($i%25 -eq 0 -and -not (Get-Process -Id ${process.pid})){exit}
 $j=[C.Z]::GetClipboardSequenceNumber(); if($j -ne $n){ $n=$j; $ms=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds(); $t=$null; foreach($v in 1..5){ $t=Get-Clipboard -Raw; if($t){break}; Start-Sleep -Milliseconds 30 }
  if($t -and $t.Length -le 500 -and $t -match 'x\\s*[:=].+y\\s*[:=].+z\\s*[:=]'){ [Console]::Out.WriteLine("$ms " + ($t -replace '\\s+',' ')) } } }`;
function lausche(neu, ende = () => {}) {
  const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(LAUSCHE, 'utf16le').toString('base64')], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }); let rest = '';
  p.stdout.setEncoding('utf8').on('data', d => { const z = (rest + d).split('\n'); rest = z.pop().slice(-1000); for (const l of z) { const m = l.trim().match(/^(\d{13}) (.*)$/), s = m && liesStandort(m[2]); if (s) neu({ ...s, t: +m[1] }); } });
  p.on('error', ende); p.on('exit', ende); const weg = () => p.kill(); process.once('exit', weg); p.once('exit', () => process.off('exit', weg)); return weg;
}
// Merker teilen: legt Text auf Knopfdruck in die Zwischenablage, holt daraus nur einen Code von R.A.G.E. Hub. Der Text geht als Umgebungswert hinein, nie als Befehl
const WEBHOOK = 'https://((ptb|canary)\\.)?discord(app)?\\.com/api/webhooks/[0-9]{15,25}/[A-Za-z0-9_-]{40,100}(?![A-Za-z0-9_/?-])';
const BOTWORT = '(?<![A-Za-z0-9_.-])[A-Za-z0-9_-]{20,40}\\.[A-Za-z0-9_-]{5,10}\\.[A-Za-z0-9_-]{25,60}(?![A-Za-z0-9_.-])';
const teilablage = {
  setze: t => new Promise((ok, nein) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '$ErrorActionPreference="Stop"; Set-Clipboard -Value $env:COS_TEXT'], { windowsHide: true, timeout: 8000, env: { ...process.env, COS_TEXT: t } }, e => e ? nein(new Error('Zwischenablage')) : ok())),
  hole: () => new Promise((ok, nein) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "$t = Get-Clipboard -Raw; if ($t -cmatch '(COS1|PNAV)-[A-Za-z0-9_-]{8,3500}') { [Console]::Out.Write($matches[0]) }"], { windowsHide: true, timeout: 8000, maxBuffer: 20000 }, (e, t) => e ? nein(new Error('Zwischenablage')) : ok(t))),
  // Nur auf Knopfdruck: gibt allein eine Webhook-Adresse oder einen Bot-Schlüssel von Discord heraus, nie den übrigen Inhalt
  holeBot: () => ausAblage(BOTWORT),
  holeWebhook: () => ausAblage(WEBHOOK),
};
const ausAblage = muster => new Promise((ok, nein) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "$t = Get-Clipboard -Raw; if ($t -cmatch '" + muster + "') { [Console]::Out.Write($matches[0]) }"], { windowsHide: true, timeout: 8000, maxBuffer: 20000 }, (e, t) => e ? nein(new Error('Zwischenablage')) : ok(t)));
module.exports = { WEBHOOK, BOTWORT, teilablage, liesStandort, zwischenablage, lausche };
