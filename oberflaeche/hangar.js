// Hangar-Seite: eigene Schiffe. Rechnet nur, löst nichts im Spiel aus.
'use strict';
const hangarGeld = t => { const z = String(t ?? '').match(/\d[\d.,]*/); if (!z) return 0; let s = z[0].replace(/[.,]$/, ''); const k = s.match(/[.,](\d{1,2})$/); s = (k ? s.slice(0, k.index) : s).replace(/[.,]/g, '') + (k ? '.' + k[1] : ''); return Number(s) || 0; };
// shiplist.json aus der Browser-Erweiterung Hangar XPLOR. Nur bekannte Felder, alles als kurzer Text
function liesHangar(roh) {
  let l; try { l = JSON.parse(String(roh).replace(/^\uFEFF/, '')); } catch { return { fehler: 'Das ist keine JSON-Datei' }; }
  const kurz = (x, n = 80) => (typeof x === 'string' || typeof x === 'number' ? String(x) : '').trim().slice(0, n);
  if (!Array.isArray(l)) return { fehler: 'In der Datei steht keine Schiffsliste' };
  const schiffe = l.filter(s => s && typeof s === 'object' && kurz(s.name || s.ship_name)).slice(0, 1000).map((s, i) => {
    const name = kurz(s.name || s.ship_name), ruf = kurz(s.ship_name), paket = kurz(s.pledge_id, 30);
    return { id: 'x' + (paket || 'o') + '-' + i, quelle: 'xplor', art: 'Hangar', name, ruf: ruf && ruf.toLowerCase() !== name.toLowerCase() ? ruf : '', hersteller: kurz(s.manufacturer_name), paket, paketName: kurz(s.pledge_name, 120), preis: hangarGeld(kurz(s.pledge_cost)), datum: kurz(s.pledge_date, 30), schutz: s.lti === true ? 'LTI' : '', notiz: '' };
  });
  return schiffe.length ? { schiffe } : { fehler: 'In der Datei steht kein Schiff' };
}
// Neu eingelesene ersetzen die früher eingelesenen, von Hand eingetragene bleiben
const mischeHangar = (alt, neu) => [...alt.filter(s => s.quelle !== 'xplor'), ...neu];
// Mehrere Schiffe aus einem Paket tragen alle den Paketpreis, er zählt nur einmal
function hangarSumme(schiffe) { const da = new Set(); let geld = 0; for (const s of schiffe) { if (s.paket) { if (da.has(s.paket)) continue; da.add(s.paket); } geld += s.preis || 0; } return { zahl: schiffe.length, geld, lti: schiffe.filter(s => s.schutz === 'LTI').length }; }
if (typeof module !== 'undefined') module.exports = { hangarGeld, liesHangar, mischeHangar, hangarSumme };

const hangar = () => ({ schiffe: [], ...eigenes.hangar });
async function liesHangarDatei(datei) {
  if (datei.size > 3e6) return melde('Die Datei ist zu groß');
  const a = liesHangar(await datei.text()); if (a.fehler) return melde(a.fehler);
  if (await sichere('hangar', { ...hangar(), schiffe: mischeHangar(hangar().schiffe, a.schiffe) })) melde(a.schiffe.length + (a.schiffe.length === 1 ? ' Schiff' : ' Schiffe') + ' eingelesen');
}
const SEITE_HANGAR = {
  bau(k) {
    const datei = Object.assign(el('input'), { type: 'file', accept: '.json,application/json' }); datei.addEventListener('change', async () => { if (datei.files[0]) await liesHangarDatei(datei.files[0]); datei.value = ''; }); const dl = el('label', 'Datei shiplist.json'); dl.append(datei);
    const such = Object.assign(el('input'), { id: 'x-suche', type: 'search', placeholder: 'Schiff suchen', maxLength: 60 }); such.setAttribute('aria-label', 'Schiff suchen'); such.addEventListener('input', zeichneWerkzeug);
    k.append(el('section', [el('h2', 'Meine Schiffe'), Object.assign(el('dl', null, 'summe'), { id: 'x-summe' }),
      formular([feld('Schiff', 'name', { werte: { required: true } }), feld('Woher', 'art', { liste: ['Hangar', 'Im Spiel gekauft', 'Geliehen'] }), feld('Versicherung', 'schutz', { werte: { placeholder: 'LTI oder 120 Monate' } }), feld('Preis in Dollar', 'preis', { werte: { inputMode: 'decimal', maxLength: 12 } }), feld('Notiz', 'notiz')], 'Eintragen', w => {
        if (!w.name.trim()) return false;
        return sichere('hangar', { ...hangar(), schiffe: [...hangar().schiffe, { id: neueId(), quelle: 'hand', art: w.art, name: w.name.trim(), schutz: w.schutz.trim(), preis: hangarGeld(w.preis), notiz: w.notiz.trim() }] });
      }), such, Object.assign(el('ul', null, 'karten'), { id: 'x-liste' })]),
    el('section', [el('h2', 'Vom RSI-Hangar einlesen'), el('p', 'Die Browser-Erweiterung Hangar XPLOR speichert deinen Hangar auf der RSI-Seite als shiplist.json. Diese Datei wählst du hier, am einfachsten am PC. Früher eingelesene Schiffe werden ersetzt, von Hand eingetragene bleiben. R.A.G.E. Hub braucht dafür keine RSI-Anmeldung.', 'leise'), el('div', [dl], 'eingabe')]));
  },
  zeichne() {
    const h = hangar();
    const s = hangarSumme(h.schiffe), q = $('x-suche').value.trim().toLowerCase(), da = h.schiffe.filter(x => [x.name, x.ruf, x.hersteller, x.art, x.schutz, x.notiz, x.paketName].join(' ').toLowerCase().includes(q)).sort((x, y) => x.name.localeCompare(y.name, 'de'));
    einmal('x-summe', JSON.stringify(s), () => s.zahl ? [['Schiffe', String(s.zahl)], ['Mit LTI', String(s.lti)], ['Wert der Pakete', '$' + s.geld.toLocaleString('de-DE', { useGrouping: false, maximumFractionDigits: 2 })]].map(([t, w]) => el('div', [el('dt', t), el('dd', w)])) : []);
    zeige('x-suche', s.zahl > 5);
    einmal('x-liste', q + JSON.stringify(h.schiffe), () => da.length ? da.map(x => el('li', [el('div', [el('b', x.name + (x.ruf ? ` „${x.ruf}“` : '')), el('span', [x.hersteller, x.art, x.preis && !x.paketName && '$' + x.preis.toLocaleString('de-DE', { useGrouping: false }), x.paketName && `${x.paketName}${x.preis ? ' ($' + x.preis.toLocaleString('de-DE', { useGrouping: false }) + ')' : ''}`, x.datum, x.notiz].filter(Boolean).join(' · '))]), el('strong', x.schutz || '', x.schutz === 'LTI' ? 'gut' : ''), loesche(() => sichere('hangar', { ...hangar(), schiffe: hangar().schiffe.filter(y => y.id !== x.id) }))])) : [el('li', s.zahl ? 'Kein Schiff passt zur Suche.' : 'Noch kein Schiff eingetragen. Trag es oben ein oder lies unten deine Liste von der RSI-Seite ein.')]);
  },
};
