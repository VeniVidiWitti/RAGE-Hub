// Wie lange reichen Sauerstoff, Treibstoff, Essen und Trinken noch? Schätzung aus dem Verbrauch der letzten fünf Minuten.
'use strict';
const RESERVE_FENSTER = 300000;
// Neuer Messwert (Anteil 0 bis 1). Nachgefüllt oder Uhr zurück: von vorn
function reserveNimm(verlauf, anteil, t) {
  const l = verlauf.at(-1); if (!Number.isFinite(anteil)) return verlauf;
  if (l && (anteil > l.a + 0.005 || t < l.t)) return [{ t, a: anteil }];
  if (l && t - l.t < 2000) return verlauf;
  return [...verlauf.filter(e => t - e.t <= RESERVE_FENSTER), { t, a: anteil }];
}
// Restzeit in ms, null wenn es gerade nicht weniger wird oder noch zu wenig bekannt ist
function reserveRest(verlauf) {
  const n = verlauf.length, e = verlauf[n - 1], a = verlauf[0]; if (n < 5) return null;
  const spanne = e.t - a.t, ab = a.a - e.a; if (!(spanne >= 20000 && ab >= 0.01) && !(spanne >= 120000 && ab >= 0.003)) return null;
  const neulich = verlauf.find(x => e.t - x.t <= 90000); if (!(neulich.a - e.a > 1e-5)) return null;   // zuletzt nichts mehr verbraucht
  const tm = verlauf.reduce((s, x) => s + x.t, 0) / n, am = verlauf.reduce((s, x) => s + x.a, 0) / n, je = verlauf.reduce((s, x) => s + (x.t - tm) * (x.a - am), 0) / verlauf.reduce((s, x) => s + (x.t - tm) ** 2, 0);
  const r = je < 0 ? e.a / -je : Infinity; return r < 36000000 ? r : null;
}
if (typeof module !== 'undefined') module.exports = { reserveNimm, reserveRest };

let reserveVerlauf = {}, reserveSchiff = '';
// Bei jeder Meldung des Spiels
function reserveMerke() {
  const f = m.fahrzeug?.zustand, v = m.figur?.werte, t = Date.now(), s = f ? f.klasse || f.name || '' : reserveSchiff;
  if (s !== reserveSchiff) { reserveSchiff = s; delete reserveVerlauf.wasserstoff; }
  for (const [n, a] of [['wasserstoff', f?.flug?.werte?.wasserstoff], ...['sauerstoff', 'hunger', 'durst'].map(n => [n, v?.[n]?.max > 0 ? v[n].wert / v[n].max : undefined])]) reserveVerlauf[n] = reserveNimm(reserveVerlauf[n] || [], a, t);
}
const reserveZeit = n => { const r = reserveRest(reserveVerlauf[n] || []); return r == null ? '' : r < 60000 ? 'reicht keine Minute mehr' : 'reicht noch etwa ' + rest(r); };
const reserveText = (n, a) => a === undefined ? '–' : [proz(a), reserveZeit(n)].filter(Boolean).join(', ');
