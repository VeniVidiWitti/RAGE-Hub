// Liest Blickrichtung und Position ab, die das Spiel mit „r_DisplayInfo 2“ selbst oben rechts anzeigt. Ein Bildausschnitt, sonst nichts:
// kein Zugriff auf das Spiel, keine Tasten, nichts wird gespeichert. Nur solange ein Ziel angesteuert wird und Star Citizen vorne ist.
// Ab Werk aus. Läuft erst, wenn es unter „Optionen“ auf eigene Verantwortung eingeschaltet wurde (siehe README, Abschnitt Live-Pfeil).
'use strict';
const { spawn } = require('child_process');
// Feste Schrift des Spiels bei 1440 Zeilen Höhe: 7,5 Punkte je Zeichen, 13 je Zeile, rechtsbündig. Die Namenszeile ganz oben wird ausgelassen.
const B = 660, ZEILE = 13, ZEILEN = 12, OBEN = 16, H = ZEILE * ZEILEN, RAND = 653.5, WEIT = 7.5, ZB = 8, ZH = 10;
// Je nach Zeilenlänge sitzt die Schrift einen halben Punkt weiter links: versatz 0 oder 1. lage: Raster 0/1 bei Versatz 0, 2/3 bei Versatz 1
const platz = (k, versatz) => Math.floor(RAND - versatz / 2 - WEIT * (k + 1)), lage = (k, versatz) => k % 2 + 2 * versatz;
function ausschnitt(bild, zeile, k, versatz = 0) {
  const x0 = platz(k, versatz), y0 = zeile * ZEILE + 3, l = new Float32Array(ZB * ZH); let s = 0; if (x0 < 0) return null;
  for (let y = 0; y < ZH; y++) for (let x = 0; x < ZB; x++) s += l[y * ZB + x] = bild[(y0 + y) * B + x0 + x];
  s /= l.length; let q = 0; for (let i = 0; i < l.length; i++) { l[i] -= s; q += l[i] * l[i]; } 
  // Tinte: Streuung ohne die Randspalten, in die das Nachbarzeichen hineinragt. hell: Die Schrift ist weiß, ohne helle Punkte steht dort nichts
  let m = 0, k2 = 0, hell = 0; for (let y = 0; y < ZH; y++) for (let x = 1; x < ZB - 1; x++) { m += l[y * ZB + x]; hell = Math.max(hell, bild[(y0 + y) * B + x0 + x]); } m /= ZH * (ZB - 2); for (let y = 0; y < ZH; y++) for (let x = 1; x < ZB - 1; x++) k2 += (l[y * ZB + x] - m) ** 2;
  return { l, hell, kraft: Math.sqrt(k2 / (ZH * (ZB - 2))), q: Math.sqrt(q) || 1 };
}
let muster = null; const ladeMuster = () => muster ??= require('./blick-schrift.json').map(m => ({ c: m.c, g: m.g, l: Float32Array.from(m.l) }));
function zeichen(bild, zeile, k, versatz) {
  const a = ausschnitt(bild, zeile, k, versatz); if (!a) return null; let b1 = -1, b2 = -1, c = '?';
  for (const m of ladeMuster()) { if (m.g !== lage(k, versatz)) continue; let s = 0; for (let i = 0; i < a.l.length; i++) s += a.l[i] * m.l[i]; s /= a.q; if (s > b1) { if (m.c !== c) b2 = b1; b1 = s; c = m.c; } else if (s > b2 && m.c !== c) b2 = s; }
  return a.kraft >= 14 && a.hell >= 150 && b1 > 0.8 && b1 - b2 > 0.03 ? c : a.kraft < 14 || a.hell < 150 ? ' ' : '?';
}
const leseMit = (bild, zeile, versatz) => { let t = ''; for (let k = 0; k < 86; k++) { const c = zeichen(bild, zeile, k, versatz); if (c === null) break; t = c + t; } return t; };
// Der richtige Versatz lässt deutlich weniger Zeichen offen
const offen = t => t.split('?').length, leseZeile = (bild, zeile) => { const [a, b] = [0, 1].map(v => leseMit(bild, zeile, v)); return offen(a) <= offen(b) ? a : b; };
// Unlesbar sein dürfen nur Stellen unter 100 Metern, sie zählen als 0
const ZAHL = '(-?\\d+\\.(?:\\d[\\d?]*(?=km)|[\\d?]+(?=m)))(km|m)', ORT = new RegExp(`Root Pos: ${ZAHL} +${ZAHL} +${ZAHL} *$`), ZONE = /Pos: +(-?\d+\.\d+)(km|m) +(-?\d+\.\d+)(km|m) +(-?\d+\.\d+)(km|m) *$/, DIR = /CamDir: +(-?\d{1,3}) +(-?\d{1,3}) +(-?\d{1,3}) +FOV:(?: +(\d{2,3}) )?/;
// Kilometer haben immer vier, Meter zwei Nachkommastellen: Ein unlesbares Zeichen genau davor ist der Punkt
const mitPunkt = t => t.replace(/(\d)\?(?=\d{4}km|\d\dm)/g, '$1.');
// Die Zeile „SolarSystem“ direkt über „Root“ nennt dieselbe Position. Was hinter der einen unlesbar ist, steht oft in der anderen.
// Nur wenn sich die lesbaren Stellen nirgends widersprechen und genug davon gleich sind, sonst bleibt „Root“, wie sie ist
function ergaenze(root, system) {
  const ab = system.search(/Pos: +-?\d/); if (ab < 0 || !/SolarS/.test(system) || !/R[o?]{2}t|Ro[o?][t?]/.test(root)) return root;
  const teil = system.slice(ab), von = root.length - teil.length; if (von < 0) return root; let gleich = 0, neu = '';
  for (let i = 0; i < teil.length; i++) { const r = root[von + i], y = teil[i]; if (r === y && /\d/.test(r)) gleich++; else if (r !== y && r !== '?' && y !== '?') return root; neu += r === '?' ? y : r; }
  return gleich < 12 ? root : root.slice(0, von).replace(/R[o?]{2}[t?] *$/, 'Root ') + neu;
}
// An, aber nicht lesbar? Dann lohnt es sich zu warten
const istAn = zeilen => zeilen.some(t => /CamDir|FOV:|Pos: +-?\d|Zone:/.test(t));
// zonen: Positionen in den Zonen darunter (Schiff, Planet, System) in Metern. Die des Planeten dreht sich mit ihm, siehe messDrehung in kompass.js
// { dir: [Neigung, Rollen, Drehung] in Grad, p: { x, y, z } in Metern } oder null. Jedes unsichere Zeichen macht die Zeile ungültig
function liesAnzeige(bild) {
  let dir = null, p = null, grob = false, feld = 0; const zonen = [];
  let davor = ''; for (let z = 0; z < ZEILEN && !(dir && p); z++) { const roh = leseZeile(bild, z), t = mitPunkt(ergaenze(roh, davor)); davor = roh; let m; if (!dir && (m = t.match(DIR))) { const d = m.slice(1, 4).map(Number); if (d.every(n => Math.abs(n) <= 180)) { dir = d; if (m[4] >= 15 && m[4] <= 150) feld = +m[4]; } } else if (!p && (m = t.match(ORT))) { const n = [0, 1, 2].map(i => m[1 + 2 * i].replace(/\?/g, '0') * (m[2 + 2 * i] === 'km' ? 1000 : 1)); if (n.every(v => Math.abs(v) < 1e12)) { p = { x: n[0], y: n[1], z: n[2] }; grob = m[0].includes('?'); } } else if (!p && (m = t.match(ZONE))) zonen.push([1, 3, 5].map(i => m[i] * (m[i + 1] === 'km' ? 1000 : 1))); }
  return dir && p ? { dir, p, zonen, ...(feld && { feld }), ...(grob && { grob }) } : null;   // grob: Stellen fehlen, taugt nicht zum Messen der Flugrichtung. feld: senkrechtes Blickfeld in Grad
}
const SCHAUE = `$ErrorActionPreference='Stop'
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices; using System.Threading; using System.Diagnostics;
public static class S {
  [StructLayout(LayoutKind.Sequential)] struct R { public int l, t, r, b; } [StructLayout(LayoutKind.Sequential)] struct P { public int x, y; }
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out R r); [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref P p); [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  static bool Lebt(int id) { try { return !Process.GetProcessById(id).HasExited; } catch { return false; } }
  public static void Los(int eltern) {
    SetProcessDPIAware(); int b = ${B}, h = ${H}, n = 0; uint spiel = 0; var roh = new byte[b * h * 4]; var grau = new byte[b * h];
    using (var bild = new Bitmap(b, h, PixelFormat.Format32bppRgb)) using (var g = Graphics.FromImage(bild)) while (true) {
      if (n++ % 40 == 0 && !Lebt(eltern)) return; Thread.Sleep(90);
      IntPtr f = GetForegroundWindow(); uint id; GetWindowThreadProcessId(f, out id); if (id != spiel) { string name = ""; try { name = Process.GetProcessById((int)id).ProcessName; } catch { } if (name != "StarCitizen") { Console.WriteLine("vorne"); continue; } spiel = id; }
      R r; P p = new P(); if (!GetClientRect(f, out r) || !ClientToScreen(f, ref p)) continue; if (r.b != 1440 || r.r < 1200) { Console.WriteLine("groesse"); continue; }
      try { g.CopyFromScreen(p.x + r.r - b, p.y + ${OBEN}, 0, 0, bild.Size); } catch { continue; }
      var d = bild.LockBits(new Rectangle(0, 0, b, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppRgb); Marshal.Copy(d.Scan0, roh, 0, roh.Length); bild.UnlockBits(d);
      for (int i = 0; i < grau.Length; i++) grau[i] = Math.Min(roh[i * 4], Math.Min(roh[i * 4 + 1], roh[i * 4 + 2])); Console.WriteLine(Convert.ToBase64String(grau)); } }
}
'@
[S]::Los(${process.pid})`;
// Meldet { dir, p, t } oder { grund: 'vorne' | 'groesse' | 'anzeige' (aus) | 'unlesbar' (an, aber verdeckt) }. Gibt eine Funktion zum Beenden zurück
function schaue(neu, ende = () => {}) {
  const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(SCHAUE, 'utf16le').toString('base64')], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }); let rest = '';
  p.stdout.setEncoding('latin1').on('data', d => { const z = (rest + d).split('\n'); rest = z.pop(); const l = z.length && z[z.length - 1].trim(); if (!l) return; if (l.length < 20) return neu({ grund: l }); const a = liesAnzeige(Buffer.from(l, 'base64')); neu(a ? { ...a, t: Date.now() } : { grund: istAn([0, 1, 2, 3].map(i => leseZeile(Buffer.from(l, 'base64'), i))) ? 'unlesbar' : 'anzeige' }); });
  p.on('error', ende); p.on('exit', ende); const weg = () => p.kill(); process.once('exit', weg); p.once('exit', () => process.off('exit', weg)); return weg;
}
module.exports = { ergaenze, istAn, liesAnzeige, leseZeile, ausschnitt, schaue, B, H, OBEN };
