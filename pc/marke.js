// Zielmarker in der Landschaft: rechnet aus Blick und Ziel den Bildpunkt aus. Die Seite schickt das Ziel, der Rest läuft hier, damit der Marker nicht nachhinkt.
'use strict';
const { blickAuf } = require('../oberflaeche/kompass.js');
// ziel: { x, y, z, vx, vy, vz, t } in Metern und Metern je Sekunde, der Boden dreht sich mit dem Planeten. Abstand von der Bildmitte in Bildhöhen oder null, wenn das Ziel nicht im Bild liegt
function bildpunkt(blick, ziel, seiten = 16 / 9) {
  const dt = (blick.t - ziel.t) / 1000; if (!(Math.abs(dt) < 20) || !blick.feld) return null;
  const v = { x: ziel.x + ziel.vx * dt - blick.p.x, y: ziel.y + ziel.vy * dt - blick.p.y, z: ziel.z + ziel.vz * dt - blick.p.z }, weit = Math.hypot(v.x, v.y, v.z); if (!(weit > 3)) return null;
  const a = blickAuf(blick.dir, v); if (!(a.grad < 80)) return null; const r = Math.tan(a.grad * Math.PI / 180) * 0.5 / Math.tan(blick.feld * Math.PI / 360), x = r * a.seite, y = -r * a.hoch;
  return Math.abs(x) < seiten / 2 && Math.abs(y) < 0.5 ? { x, y, weit } : null;
}
const nimmPunkt = o => { const n = ['x', 'y', 'z', 'vx', 'vy', 'vz', 't']; return o && typeof o === 'object' && n.every(k => Number.isFinite(o[k]) && Math.abs(o[k]) < 1e14) ? { ...Object.fromEntries(n.map(k => [k, o[k]])), art: String(o.art || 'Ziel').slice(0, 30), name: String(o.name || '').slice(0, 60) } : null; };
const weitText = w => w < 1000 ? Math.round(w) + ' m' : w < 1e5 ? (w / 1000).toFixed(w < 1e4 ? 2 : 1).replace('.', ',') + ' km' : w < 1e9 ? Math.round(w / 1000) + ' km' : (w / 1e9).toFixed(1).replace('.', ',') + ' Gm';
module.exports = { bildpunkt, nimmPunkt, weitText };
