// Auslastung des PCs für die Infozeile im Spiel: Prozessor und Speicher von Windows, Grafikkarte vom NVIDIA-Treiber. Läuft nur, solange die Zeile gezeigt wird.
'use strict';
const os = require('os'), { spawn } = require('child_process');
const zeiten = () => os.cpus().reduce((s, c) => { const g = Object.values(c.times).reduce((a, b) => a + b, 0); return { ruhe: s.ruhe + c.times.idle, ganz: s.ganz + g }; }, { ruhe: 0, ganz: 0 });
function leseGrafik(t) { const z = String(t).trim().split(/, */).map(Number); return z.length === 2 && z.every(Number.isFinite) ? { gpu: z[0], vram: z[1] / 1024 } : null; }
function beobachte() {
  let alt = zeiten(), cpu = null, grafik = null, rest = '', weg = false, p = null;
  const uhr = setInterval(() => { const n = zeiten(), d = n.ganz - alt.ganz; if (d > 0) cpu = 100 * (1 - (n.ruhe - alt.ruhe) / d); alt = n; }, 2000); uhr.unref();
  try { p = spawn('nvidia-smi', ['--query-gpu=utilization.gpu,memory.used', '--format=csv,noheader,nounits', '-l', '2'], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }); p.on('error', () => { grafik = null; }); p.on('exit', () => { grafik = null; }); p.stdout.setEncoding('latin1').on('data', d => { const z = (rest + d).split('\n'); rest = z.pop(); for (const l of z) grafik = leseGrafik(l) || grafik; }); } catch { /* ohne NVIDIA-Karte fehlen diese Werte */ }
  const ende = () => { if (weg) return; weg = true; clearInterval(uhr); process.off('exit', ende); if (p) p.kill(); }; process.once('exit', ende);
  return { ende, werte: () => [cpu != null && ['CPU', Math.round(cpu) + ' %'], ['RAM', Math.round(100 * (1 - os.freemem() / os.totalmem())) + ' %'], grafik && ['GPU', Math.round(grafik.gpu) + ' %'], grafik && ['VRAM', grafik.vram.toFixed(1).replace('.', ',') + ' GB']].filter(Boolean) };
}
module.exports = { beobachte, leseGrafik };
