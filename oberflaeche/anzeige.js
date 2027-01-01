// Anzeige im Spiel und Merker-Taste: Diese Seite rechnet, das Fenster am PC zeigt es über Star Citizen.
'use strict';
const ANZEIGE_ID = Math.random().toString(36).slice(2), anzeigeOpt = () => ({ an: false, taste: 'Num 0', liste: 'Num 3', lage: 'oben', stream: true, marke: true, quanten: true, leiste: true, leisteOrt: 'links', ...opt().anzeige });
let anzeigeZeit = 0, anzeigeLaeuft = false, anzeigeWeg = { was: '', wert: null }, merktGerade = false;
// Nächster Schritt der Reise, wenn das Ziel nicht direkt erreichbar ist
function anzeigeSchritt() {
  const z = zielMerker()?.pos, p = standort; if (!z || !p || p.verloren || !sternkarte) return null; const was = [p.t, p.x, zielId].join('|');
  if (anzeigeWeg.was !== was) anzeigeWeg = { was, wert: zielRoute(p, z)?.schritte[0] || null }; return anzeigeWeg.wert;
}
// Ohne Ziel nie ganz leer, sonst sieht es aus wie ein Fehler
function anzeigeLeer(imAll, kurs) { return imAll ? { art: 'text', oben: 'Kein Ziel gewählt', unten: 'Im All zeigt die Anzeige nur den Weg zu einem Merker' } : kurs ? { art: 'band', oben: '', unten: '' } : { art: 'text', oben: 'R.A.G.E. Hub ist bereit', unten: 'Der Kompass läuft, sobald du am Steuer sitzt' }; }
// Ziel für den Marker in der Landschaft: Punkt und Bewegung in Metern, der PC rechnet daraus mit jedem Blick die Stelle im Bild
function anzeigePunkt() {
  const a = anzeigeOpt().marke && allZiel(), b = a && a.grad != null && blickFrisch(), K = b && a.boden && koerperVon(a.ort); if (!b) return null; const o = K ? punktZurZeit(a.ort, K, b.t) : a.ort, n = K ? punktZurZeit(a.ort, K, b.t + 1000) : o; if (!o || !n) return null;
  return { x: o.x * 1e6, y: o.y * 1e6, z: o.z * 1e6, vx: (n.x - o.x) * 1e6, vy: (n.y - o.y) * 1e6, vz: (n.z - o.z) * 1e6, t: b.t, art: a.name ? 'Sprungpunkt' : 'Ziel', name: a.name || zielMerker().name };
}
// Winkel bis zum Ziel: nach rechts und nach oben
const zielWinkel = a => { const g = a.grad / GRAD, r = Math.sin(g) * a.seite; return { rechts: Math.atan2(r, Math.cos(g)) * GRAD, hoch: Math.asin(Math.max(-1, Math.min(1, Math.sin(g) * a.hoch))) * GRAD }; };
function anzeigeWerte() {
  const sq = anzeigeOpt().quanten && quantenFlug, fz = m?.fahrzeug?.zustand; if (sq && sq.start > 0) return { art: 'quantum', oben: sq.ziel || 'Quantenflug', unten: [fz?.hersteller, fz?.name].filter(Boolean).join(' '), x: 1 - sq.rest / sq.start, weit: fz?.quantum?.restzeit === undefined ? '–' : dauer(fz.quantum.restzeit).replace(' min', ''), name: sq.tempo > 0 ? zahl(sq.tempo / 1000) : '–' };
  const name = zielMerker()?.name; if (!name) return anzeigeLeer(liveAll, kursSoll != null);
  const pos = zielMerker().pos; if (pos.boden && !(pos.genau && DREHUNG[pos.koerper])) return { art: !liveAll && kursSoll != null ? 'band' : 'text', oben: 'Ziel: ' + name, unten: `Genaue Stelle unbekannt, nur grob bei ${pos.koerper}` };   // ohne Uhrzeit gibt es keinen Weg
  const a = liveAll ? allZiel() : null, z = liveAll ? null : liveZiel();
  if (a) { const oben = a.ab ? `Richtung ${a.name}, nach ${zahl(a.ab * 1000)} km abbrechen` : a.name ? `Nächster Sprungpunkt: ${a.name}, ${meter(a.weit)}` : `Ziel: ${name}, ${meter(a.weit)}`; if (a.grad == null) return { art: 'text', oben, unten: pfeilAn() ? 'Für den Pfeil r_DisplayInfo 2 einschalten' : 'Die Richtung zeigt nur der Live-Pfeil (Optionen)' }; const r = Math.sqrt(a.grad / 180), f = a.flug, fr = f && Math.sqrt(f.grad / 180); return { art: 'blick', oben, unten: drehWort(a), x: r * a.seite, y: r * a.hoch, ...(f && { fx: fr * f.seite, fy: fr * f.hoch }), bremsen: !!a.bremse?.jetzt, ...zielWinkel(a), weit: a.ab ? zahl(a.ab * 1000) + ' km' : weitKurz(a.weit * 1e6), name: a.ab ? `Richtung ${a.name}, dann abbrechen` : a.name || name, hinweis: a.bremse?.jetzt || a.bremse?.in < 10 || a.grad < 3 ? drehWort(a) : '' }; }
  const k = kursSoll; if (z && k != null) return { art: 'band', oben: `Ziel: ${name}, ${meter(z.weit)}`, unten: drehText(z.kurs, k), ziel: z.kurs, rechts: wende(z.kurs - k), x: Math.sign(wende(z.kurs - k)) * Math.sqrt(Math.abs(wende(z.kurs - k)) / 180), weit: weitKurz(z.weit * 1e6), name };
  const s = anzeigeSchritt(); return { art: liveAll ? 'text' : 'band', oben: 'Ziel: ' + name, unten: s?.art === 'sprung' ? 'Nächster Sprungpunkt: ' + s.name : !standort || standort.verloren ? pfeilAn() ? 'Standort unbekannt: r_DisplayInfo 2 kurz einschalten' : 'Standort unbekannt: /showlocation eingeben' : '' };
}
// Ein Rechenfehler darf die Anzeige nie stumm schalten
function anzeigeSicher() { try { return anzeigeWerte(); } catch (e) { console.error('Anzeige im Spiel:', e); return { art: 'text', oben: 'Ziel: ' + (zielMerker()?.name || '–'), unten: 'Der Weg lässt sich gerade nicht berechnen' }; } }
function anzeigeDazu() { try { return { punkt: anzeigePunkt(), ...(anzeigeOpt().leiste && bordLeiste()) }; } catch (e) { console.error('Anzeige im Spiel:', e); return {}; } }
async function sendeAnzeige() {
  if (!anzeigeOpt().an || anzeigeLaeuft || Date.now() - anzeigeZeit < 190) return; anzeigeZeit = Date.now(); if (!sternkarte) ladeKarte();
  anzeigeLaeuft = true; try { await Quelle.anzeige({ id: ANZEIGE_ID, hatZiel: !!zielMerker(), ziel: zielMerker() ? zielId : '', ...anzeigeSicher(), ...anzeigeDazu() }); } finally { anzeigeLaeuft = false; }
}
// In der Liste im Spiel gewählt oder beendet
Quelle.beiZiel = z => { if (zielId !== z.id) steuereAn(z.id); };
// Merker-Taste am PC gedrückt: genau eine offene Seite bekommt das und merkt
Quelle.beiTaste = async t => {
  if (t.id !== ANZEIGE_ID || merktGerade) return; merktGerade = true; Quelle.anzeige({ id: ANZEIGE_ID, meldung: 'Merke die Stelle …' });
  try { await ladeKarte(); const r = await merkeHier({ name: '', art: 'Ort', notiz: '', nurGenau: true }); melde(r.text); Quelle.anzeige({ id: ANZEIGE_ID, meldung: r.kurz }); if (r.ok) { oeffneNotiz(r.id, true); Quelle.anzeige({ id: ANZEIGE_ID, gemerkt: r.id }); } } finally { merktGerade = false; }
};
function anzeigeWahl() {
  const o = anzeigeOpt(), setz = x => sichere('optionen', { ...eigenes.optionen, anzeige: { ...anzeigeOpt(), ...x } }), wahl = (name, liste, wert, f) => { const s = el('select', liste.map(([w, t]) => Object.assign(el('option', t), { value: w, selected: w === wert }))); s.addEventListener('change', () => f(s.value)); return el('label', [el('span', name), s]); };
  const haken = (name, text) => { const i = Object.assign(el('input'), { type: 'checkbox', checked: o[name] }); i.addEventListener('change', () => setz({ [name]: i.checked })); return el('label', [i, el('span', text)], 'haken'); };
  // Ab Werk aus: Einschalten nur nach Hinweis und eigener Bestätigung
  if (!o.an) {
    const ja = Object.assign(el('input'), { type: 'checkbox' }), los = knopf('Anzeige im Spiel einschalten', () => { if (ja.checked) setz({ an: true }); }); los.disabled = true; ja.addEventListener('change', () => { los.disabled = !ja.checked; });
    return el('section', [el('h2', 'Anzeige im Spiel'), el('p', 'Zeigt Kompass, Ziel, Quantenflug und Reserven in einem eigenen, durchsichtigen Fenster über Star Citizen. Es greift nicht auf das Spiel zu und drückt keine Tasten. Solange das Spiel vorne ist, achtet es auf zwei Tasten im Ziffernblock: eine zum Merken, eine für die Merker-Liste.', 'leise'),
      el('p', 'Achtung: Uns ist keine Aussage von Cloud Imperium Games (CIG) bekannt, ob solche Anzeigen erlaubt sind. Folgen für dein Spielkonto lassen sich nicht ausschließen. In Streams und Aufnahmen ist die Anzeige ab Werk sichtbar, das kannst du nach dem Einschalten ändern. Du nutzt sie auf eigene Verantwortung. Die Entwickler von R.A.G.E. Hub übernehmen dafür keine Haftung, soweit das Gesetz das zulässt.'),
      el('label', [ja, el('span', 'Ich habe das gelesen und schalte die Anzeige auf eigene Verantwortung ein')], 'haken'), los]);
  }
  return el('section', [el('h2', 'Anzeige im Spiel'), el('div', [haken('an', 'Kompass und Ziel über Star Citizen zeigen'), haken('marke', 'Marker am Ziel in der Landschaft (braucht den Live-Pfeil)'), haken('quanten', 'Quantenflug mit Tempo und Restzeit'), haken('leiste', 'Zeile mit Leistung, Tageszeit und Reserven'), haken('stream', 'Anzeige auch in Streams und Aufnahmen zeigen')], 'gitter'),
    el('div', [...[['Merken', 'taste', 'liste'], ['Merker-Liste', 'liste', 'taste']].map(([t, n, andere]) => wahl(t + ', Taste am PC', [['', 'keine'], ...[...Array(10).keys()].map(i => ['Num ' + i, 'Ziffernblock ' + i])], o[n], w => { if (w && w === o[andere]) { melde('Diese Taste ist schon vergeben'); gebaut.delete('o-liste'); return zeichneWerkzeug(); } setz({ [n]: w }); })), wahl('Platz im Bild', [['oben', 'oben in der Mitte'], ['unten', 'unten in der Mitte']], o.lage, lage => setz({ lage })), wahl('Platz der Zeile', [['links', 'oben links'], ['mitte', 'oben in der Mitte']], o.leisteOrt, leisteOrt => setz({ leisteOrt }))], 'anzeigewahl'),
    el('p', 'Der Marker in der Landschaft und die Merker-Taste brauchen den Live-Pfeil und r_DisplayInfo 2, sonst weiß R.A.G.E. Hub nicht, wohin du schaust. Star Citizen muss randlos im Vollbild laufen. Zum Merken: r_DisplayInfo 2 in der Konsole einschalten, Taste drücken, mit r_DisplayInfo 0 wieder ausschalten. Beim Kommentar und in der Liste bekommt R.A.G.E. Hub kurz Tastatur und Maus, das Schiff reagiert dann nicht. R.A.G.E. Hub drückt selbst keine Tasten. Im Stream erscheint die Anzeige nur, wenn du den ganzen Bildschirm überträgst, auch Kommentarfeld und Merker-Liste. Zuschauer sehen dann dein Ziel und deine Merker.', 'leise')]);
}
