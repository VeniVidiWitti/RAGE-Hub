// Salvage-Seite: Schicht mitrechnen, Wracks erkennen, Fundorte und Käufer. Rechnet nur, löst nichts im Spiel aus.
'use strict';
const RMC = 'Recycled Material Composite', BAU = 'Construction Materials';
// Summe einer Schicht. preis: { rmc, bau } je SCU beim besten Käufer
function schicht(ladungen, preis, start, jetzt) {
  const s = { rmc: 0, bau: 0, kosten: 0 }; for (const l of ladungen) for (const k in s) s[k] += l[k] || 0;
  const wert = s.rmc * preis.rmc + s.bau * preis.bau, gewinn = wert - s.kosten, std = start ? (jetzt - start) / 3600000 : 0;
  return { ...s, wert, gewinn, jeStunde: std >= 1 / 6 ? gewinn / std : null };
}
// Welche Wracks passen zu einer Scan-Zahl?
const deuteWrack = (arten, zahl) => arten.filter(a => zahl > 0 && zahl % a.sig === 0 && zahl / a.sig <= (a.ganz ? 3 : 15)).map(a => ({ ...a, n: zahl / a.sig })).sort((a, b) => a.n - b.n);
if (typeof module !== 'undefined') module.exports = { schicht, deuteWrack };

const bergung = () => ({ ladungen: [], ...eigenes.bergung });
const lies = id => { const t = $(id).value.trim(); if (!t) return 0; const n = Number(/,/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/\.(?=\d{3}(\D|$))/g, '')); return n >= 0 && n < 1e10 ? n : NaN; };
const besterPreis = ware => kaeufer(sternkarte, markt, ware, 1, -1).sort((a, b) => b.preis - a.preis)[0]?.preis || 0;
const gewinnText = n => (n < 0 ? '−' : '+') + bz(Math.abs(n)) + ' aUEC';
const SEITE_BERGUNG = {
  bau(k) {
    const f = el('form', [zahlfeld('RMC in SCU', 's-rmc', '0', 8), zahlfeld('Baumaterial in SCU', 's-bau', '0', 8), zahlfeld('Kosten in aUEC', 's-kosten', '0', 12), el('button', 'Eintragen')], 'eingabe');
    f.addEventListener('submit', async e => { e.preventDefault(); const l = { rmc: lies('s-rmc'), bau: lies('s-bau'), kosten: lies('s-kosten') }; if (Object.values(l).some(Number.isNaN) || !Object.values(l).some(Boolean)) return melde('Trag mindestens eine Zahl ein, zum Beispiel 12');
      const b = bergung(), jetzt = Date.now(); if (await sichere('bergung', { start: b.start || jetzt, ladungen: [...b.ladungen, { id: neueId(), zeit: jetzt, ...l }].slice(-300) })) { for (const i of ['s-rmc', 's-bau', 's-kosten']) { $(i).value = ''; delete getippt[i]; } zeichneWerkzeug(); } });
    k.append(el('div', [Object.assign(el('p', null, 'leise'), { id: 's-info' }), knopf('Bergungstasten öffnen', () => waehle('arbeit'), 'leicht')], 'startzeile'),
      el('section', [el('h2', 'Meine Schicht'), Object.assign(el('dl', null, 'summe'), { id: 's-summe' }), f, Object.assign(el('p'), { id: 's-vorschau' }), Object.assign(el('div', null, 'startzeile'), { id: 's-knoepfe' }), Object.assign(el('ul', null, 'karten'), { id: 's-liste' })]),
      el('section', [el('h2', 'Wer zahlt am meisten?'), Object.assign(el('div', null, 'gestein breit'), { id: 's-kaeufer' })]),
      el('section', [el('h2', 'Was ist das für ein Wrack?'), el('div', [zahlfeld('Scan-Zahl', 's-rs', 'zum Beispiel 6000', 9)], 'eingabe'), Object.assign(el('div'), { id: 's-treffer' })]),
      el('section', [el('h2', 'Wo liegen Wracks?'), Object.assign(el('div'), { id: 's-orte' })])); ladeKarte(); ladeGruben();
  },
  zeichne() {
    if (!markt || !sternkarte || !gruben) return text('s-info', 'Lade Daten …');
    text('s-info', markt.fehler || preisStand());
    const b = bergung(), start = startOrt(), preis = { rmc: besterPreis(RMC), bau: besterPreis(BAU) }, s = schicht(b.ladungen, preis, b.start, Date.now()), minute = Math.floor(Date.now() / 60000);
    einmal('s-summe', JSON.stringify(b) + minute + markt.geladen, () => [['Läuft seit', b.start ? rest(Date.now() - b.start) : 'noch nicht gestartet'], ['RMC', mengeText(s.rmc, 'SCU')], ['Baumaterial', mengeText(s.bau, 'SCU')], ['Wert bis zu', bz(s.wert) + ' aUEC'], ['Gewinn', gewinnText(s.gewinn)], ['Je Stunde', s.jeStunde == null ? 'ab 10 Minuten' : gewinnText(s.jeStunde)]].map(([t, w]) => el('div', [el('dt', t), el('dd', w)])));
    const v = { rmc: lies('s-rmc'), bau: lies('s-bau'), kosten: lies('s-kosten') }, da = Object.values(v).some(Boolean);
    text('s-vorschau', Object.values(v).some(Number.isNaN) ? 'Das ist keine Zahl.' : da ? `Diese Ladung: ${gewinnText(schicht([v], preis).gewinn)}. So siehst du vorab, ob sich ein Bergungsauftrag lohnt.` : '');
    einmal('s-knoepfe', !!b.start + '|' + b.ladungen.length, () => [b.start ? loesche(() => sichere('bergung', { ladungen: [] }), 'Schicht beenden und leeren') : knopf('Schicht starten', () => sichere('bergung', { ...bergung(), start: Date.now() }), 'leicht')]);
    einmal('s-liste', JSON.stringify(b.ladungen), () => [...b.ladungen].reverse().slice(0, 30).map(l => el('li', [el('div', [el('b', [l.rmc && mengeText(l.rmc, 'SCU') + ' RMC', l.bau && mengeText(l.bau, 'SCU') + ' Baumaterial', l.kosten && bz(l.kosten) + ' aUEC Kosten'].filter(Boolean).join(', ')), el('span', zeit(l.zeit))]), loesche(() => sichere('bergung', { ...bergung(), ladungen: bergung().ladungen.filter(x => x.id !== l.id) }))])));
    einmal('s-kaeufer', [s.rmc, s.bau, start, markt.geladen].join('|'), () => [['RMC', RMC, s.rmc], ['Baumaterial', BAU, s.bau]].map(([t, w, n]) => el('div', [el('h3', `${t}, ${n ? 'für deine ' + mengeText(n, 'SCU') : 'gerechnet mit 100 SCU'}`), ...kaeuferListe(w, n || 100, 4)])));
    const rs = alsZahl('s-rs');
    einmal('s-treffer', String(rs), () => { if (!(rs > 0)) return []; const l = deuteWrack(gruben.wrackarten, rs); return [l.length ? el('ul', l.map(a => el('li', [el('span', a.name), el('b', a.n === 1 ? '1 Stück' : a.n + ' Stück')])), 'zeilen paare') : el('p', 'Dazu passt kein Wrack.', 'leise'), gruben.gesteine.some(g => rs % g.sig === 0 && rs / g.sig <= 12) ? el('p', 'Die Zahl passt auch zu Gestein, schau dafür unter Bergbau nach.', 'leise') : null].filter(Boolean); });
    einmal('s-orte', gruben.stand, () => { const y = [...(gruben.ertrag['Construction Material Salvage'] || [])].slice(0, 4); return [el('ul', gruben.wracks.slice(0, 14).map(w => el('li', [el('span', `${w.ort} (${w.sys})` + (w.schiffe.length ? ', selten ganze Schiffe: ' + w.schiffe.join(', ') : '')), el('b', bz(w.anteil * 100) + ' %')])), 'zeilen paare'), el('p', 'Anteil der Wracks an allem, was dort liegt, aus den Spieldaten gerechnet. Bergungsaufträge und Wracks von Spielern sind nicht dabei.', 'leise'), y.length ? el('p', 'Unverarbeitetes Baumaterial raffinierst du am besten hier: ' + y.map(([o, sy, w]) => `${o}${o.includes('(') ? '' : ` (${sy})`} ${vz(w)}`).join(', ') + '.') : null].filter(Boolean); });
  },
};
