// Freundesliste, von Hand gepflegt, und Merker teilen: als Code für R.A.G.E. Hub oder als Text für alle anderen.
// Nichts geht von selbst hinaus: nur auf Knopfdruck, von Hand kopiert oder mit verbundenem Discord (teilen.js).
'use strict';
const MERKER_ARTEN = ['Ort', 'Erz', 'Höhle', 'Wrack', 'Handel', 'Gefahr', 'Tod'];
const pruefSumme = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36).padStart(7, '0'); };
// Merker als Code: Name, Art, Notiz, Ort, System, Koordinaten in Metern, Augenblick, genau, Ungenauigkeit
function merkerCode(e, mitNotiz) {
  const p = e.pos, r = n => Math.round(n * 1e7) / 10, l = [e.name, e.art, mitNotiz ? e.notiz || '' : '', e.ort || '', ...(p ? [p.sys, r(p.x), r(p.y), r(p.z), p.t, p.genau ? 1 : 0, p.pm ? r(p.pm) : 0] : [])];
  const b = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(l)))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); return 'COS1-' + pruefSumme(b) + b;
}
const entpacke = b => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(b.replaceAll('-', '+').replaceAll('_', '/')), z => z.charCodeAt(0))));
// Code der App „Penguin Nav Deck“: rohe Meter aus /showlocation, ohne Uhrzeit. Im All genau, am Boden ist nur die Breite sicher
function lesePnav(b, systeme) {
  try {
    const o = entpacke(b), wort = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '', sys = systeme.find(s => s.toLowerCase() === wort(o.s, 30).toLowerCase()); if (!sys) return { fehler: 'Das Sternensystem im Code kennt deine Karte nicht' };
    if (![o.x, o.y, o.z].every(n => Number.isFinite(n) && Math.abs(n) < 1e12)) throw 0;
    return { name: wort(o.n, 120) || 'Ohne Namen', art: { mining: 'Erz', wreck: 'Wrack', sos: 'Gefahr' }[o.c] || 'Ort', notiz: [o.c === 'sos' && 'Notruf', wort(o.p, 40) && 'Pilot: ' + wort(o.p, 40), wort(o.m, 120)].filter(Boolean).join(' · ').slice(0, 120), ort: [sys, wort(o.b, 60)].filter(Boolean).join(', '), pos: { sys, x: o.x / 1e6, y: o.y / 1e6, z: o.z / 1e6, t: 0, genau: false } };
  } catch { return { fehler: 'Der Code der Penguin-App ist unvollständig oder unlesbar' }; }
}
// Der Code kommt von außen: alles prüfen. Gibt { fehler } oder die Angaben des Merkers, pos nur mit Koordinaten in Mm
function leseCode(t, systeme, jetzt = Date.now()) {
  const c = String(t).match(/COS1-([0-9a-z]{7})([\w-]+)/), pn = !c && String(t).match(/PNAV-([\w-]+)/); if (pn) return lesePnav(pn[1], systeme); if (!c) return { fehler: 'Darin steht kein Code von R.A.G.E. Hub oder der Penguin-App' };
  if (pruefSumme(c[2]) !== c[1]) return { fehler: 'Der Code ist unvollständig oder verändert' };
  try {
    const l = entpacke(c[2]);
    if (!Array.isArray(l) || ![4, 11].includes(l.length) || !l.slice(0, 4).every(x => typeof x === 'string' && x.length <= 300)) throw 0;
    const e = { name: l[0].trim().slice(0, 120) || 'Ohne Namen', art: MERKER_ARTEN.includes(l[1]) ? l[1] : 'Ort', notiz: l[2].slice(0, 120), ort: l[3] }; if (l.length === 4) return e;
    const [sys, x, y, z, zeitpunkt, genau, pm] = l.slice(4); if (!systeme.includes(sys)) return { fehler: 'Das Sternensystem im Code kennt deine Karte nicht' };
    if (![x, y, z].every(n => Number.isFinite(n) && Math.abs(n) < 1e12) || !((zeitpunkt === 0 && genau === 0) || (zeitpunkt > 1.5e12 && zeitpunkt < jetzt + 86400000)) || ![0, 1].includes(genau) || !(pm >= 0 && pm < 1e9)) throw 0;
    return { ...e, pos: { sys, x: x / 1e6, y: y / 1e6, z: z / 1e6, t: zeitpunkt, genau: !!genau, ...(pm ? { pm: pm / 1e6 } : {}) } };
  } catch { return { fehler: 'Der Code ist unlesbar' }; }
}
// Zahlen mit Schrägstrich statt x: y: z:, sonst hielte das Mithören den Text für den eigenen Standort
const punktZeile = p => `Koordinaten aus /showlocation in Metern: ${[p.x, p.y, p.z].map(n => (n * 1e6).toFixed(0)).join(' / ')}`;
// Feste Stelle auf dem Himmelskörper, dieselben Kilometer wie in r_DisplayInfo 2. Sie dreht sich mit und bleibt deshalb gültig
const festZeile = p => p.boden && p.fest ? `Feste Stelle auf ${p.koerper}, wie in r_DisplayInfo 2: ${[p.fest.x, p.fest.y, p.fest.z].map(n => (n * 1000).toFixed(3).replace('.', ',')).join(' / ')} km` : '';
if (typeof module !== 'undefined') module.exports = { merkerCode, leseCode, punktZeile, festZeile };

let teilId = '', teilNotiz = false, freundId = '';
const kartenSysteme = () => [...new Set(sternkarte?.orte.map(o => o.sys) || [])];
// Am Boden hilft anderen nur ein Außenposten in der Nähe, denn die Koordinaten wandern mit der Drehung
function naherPosten(p) {
  const K = p.boden && p.genau && koerperVon(p), d = K && drehungVon(K); if (!d) return ''; const f = festeLage(K, p, p.t, d.stunden);
  const n = postenAuf(sternkarte, K).map(o => { const q = festeLage(K, postenJetzt(K, o, d.phase, p.t, d.stunden), p.t, d.stunden); return { name: o.name, ...bogen(K.r, q, f) }; }).sort((a, b) => a.weit - b.weit)[0];
  return n ? n.weit < 0.0005 ? `Direkt bei ${n.name}` : `Von ${n.name} aus ${meter(n.weit)} Richtung ${HIMMEL[Math.round(n.kurs / 45) % 8]} (Kurs ${Math.round(n.kurs) % 360}°)` : '';
}
function merkerText(e, mitNotiz) {
  const p = e.pos; return [`${e.name} (${e.art})`, 'Star Citizen, ' + (e.ort || p?.sys || 'Ort unbekannt'), p && (e.ort?.includes(p.sys) ? '' : p.sys + ': ') + punktText(p), p && naherPosten(p), p && festZeile(p), p && punktZeile(p), p?.boden && p.t > 0 && `Gemessen am ${new Date(p.t).toLocaleString('de-DE')} Uhr. Der Himmelskörper dreht sich, die Zahlen aus /showlocation gelten nur für diesen Augenblick.`, p?.pm && `Auf etwa ${meter(p.pm)} genau`, mitNotiz && e.notiz].filter(Boolean).join('\n');
}
// Mit Discord geht der Merker sofort hinaus, sonst erscheinen Code und Text zum Kopieren
function teileMerker(id) { const e = eigenes.merker.find(x => x.id === id); if (discordDa && e && teilId !== id) inDiscord(e); else zeigeCode(id); }
function zeigeCode(id) { teilId = teilId === id ? '' : id; teilNotiz = false; zeichneWerkzeug(); if (teilId) $('m-teilen').scrollIntoView({ block: 'center' }); }
async function kopiereAmPc(t, was) { const a = await Quelle.teilen({ text: t }); melde(a.ok ? `${was} liegt in der Zwischenablage am PC. Füge ihn dort mit Strg+V ein.` : a.fehler === 'Gibt es nicht' ? 'Starte R.A.G.E. Hub am PC einmal neu, dann geht das' : a.fehler); }
function teilBlock() {
  const e = eigenes.merker.find(x => x.id === teilId); if (!e) return [];
  const i = Object.assign(el('input'), { type: 'checkbox', checked: teilNotiz }); i.addEventListener('change', () => { teilNotiz = i.checked; zeichneWerkzeug(); }); const c = merkerCode(e, teilNotiz), t = merkerText(e, teilNotiz);
  return [el('h2', 'Teilen: ' + e.name), !discordDa && el('p', 'Tipp: Unter Mehr > Optionen kannst du euren Discord verbinden. Dann geht „Teilen“ mit einem Tipp.', 'leise'), e.notiz && el('label', [i, el('span', 'Notiz mitschicken')], 'haken'), el('h3', 'Hat dein Freund R.A.G.E. Hub?'), el('p', c, 'teiltext'), knopf('Code kopieren', () => kopiereAmPc(c, 'Der Code')), el('h3', 'Für alle anderen'), el('p', t, 'teiltext'), knopf('Text kopieren', () => kopiereAmPc(t, 'Der Text')), knopf('Schließen', () => zeigeCode(e.id), 'leicht')].filter(Boolean);
}
async function leseEin(t, von) {
  if (!sternkarte?.orte.length) { melde('Die Karte ist noch nicht geladen'); return false; }
  const e = leseCode(t, kartenSysteme()); if (e.fehler) { melde(e.fehler); return false; }
  const nah = p => p && e.pos && p.sys === e.pos.sys && p.t === e.pos.t && punktAbstand(p, e.pos) < 1e-6; if (eigenes.merker.some(x => e.pos ? nah(x.pos) : !x.pos && x.name === e.name && x.ort === e.ort)) { melde('Diesen Merker hast du schon'); return false; }
  const u = e.pos && umgebung(sternkarte.orte, e.pos, e.pos.sys); if (e.pos && !u) { melde('Zu diesen Koordinaten gibt es keine Karte'); return false; }
  const ok = await sichere('merker', [{ ...e, id: neueId(), zeit: Date.now(), fremd: true, von, ...(e.pos ? { pos: merkPunkt({ ...e.pos, ...u }) } : {}) }, ...eigenes.merker]); if (ok) melde(`„${e.name}“ ist gespeichert`); return ok;
}
const freundName = () => $('m-von')?.value || '';
async function holeCode() { const a = await Quelle.teilen({ holen: true }); if (a.code) leseEin(a.code, freundName()); else melde(a.fehler === 'Gibt es nicht' ? 'Starte R.A.G.E. Hub am PC einmal neu, dann geht das' : a.fehler || 'In der Zwischenablage am PC liegt kein passender Code'); }
function einleseBlock() {
  const wahl = Object.assign(el('select'), { id: 'm-von' }); wahl.append(new Option('niemand Bestimmtem', ''), ...[...eigenes.freunde].sort((a, b) => a.name.localeCompare(b.name, 'de')).map(f => new Option(f.name, f.name)));
  return [el('h2', 'Merker von Freunden einlesen'), el('p', 'Kopiere den Code am PC, zum Beispiel aus Discord, und tippe dann hier. Es gehen Codes von R.A.G.E. Hub (COS1-…) und vom Penguin Nav Deck (PNAV-…).', 'leise'), el('div', [knopf('Code vom PC holen', holeCode), el('label', ['Von ', wahl])], 'startzeile'), formular([feld('Oder Code hier einfügen', 'code', { werte: { maxLength: 4000, autocomplete: 'off' } })], 'Einlesen', w => leseEin(w.code, freundName()))];
}

const SEITE_FREUNDE = {
  bau(k) {
    k.append(el('p', 'Deine eigene Liste. Das Spiel meldet weder Freunde noch wer online ist, deshalb trägst du sie selbst ein. Nur der Name ist nötig.', 'leise'),
      Object.assign(formular([feld('Name im Spiel', 'name', { werte: { required: true, autocomplete: 'off' } }), feld('Org', 'org'), feld('Schiff', 'schiff'), feld('Rolle', 'rolle', { werte: { placeholder: 'z. B. Bergbau' } }), feld('Notiz', 'notiz')], 'Speichern', async w => {
        const f = Object.fromEntries(Object.entries(w).map(([n, v]) => [n, v.trim()])); if (!f.name) { melde('Trage einen Namen ein'); return false; }
        if (eigenes.freunde.some(x => x.id !== freundId && x.name.toLowerCase() === f.name.toLowerCase())) { melde(`${f.name} steht schon in der Liste`); return false; }
        const alt = eigenes.freunde.find(x => x.id === freundId), ok = await sichere('freunde', alt ? eigenes.freunde.map(x => x === alt || x.id === alt.id ? { ...x, ...f } : x) : [...eigenes.freunde, { id: neueId(), ...f }]); if (!ok) return false;
        if (alt && alt.name !== f.name && eigenes.merker.some(e => e.von === alt.name)) await sichere('merker', eigenes.merker.map(e => e.von === alt.name ? { ...e, von: f.name } : e)); freundId = ''; zeichneWerkzeug(); return true;
      }), { id: 'f-form' }), Object.assign(knopf('Ändern abbrechen', () => { freundId = ''; $('f-form').reset(); zeichneWerkzeug(); }, 'leicht'), { id: 'f-abbruch' }));
    const s = Object.assign(el('input'), { id: 'f-suche', type: 'search', placeholder: 'Name, Org, Schiff oder Rolle suchen', maxLength: 60 }); s.setAttribute('aria-label', 'Freunde suchen'); s.addEventListener('input', zeichneWerkzeug); k.append(s, Object.assign(el('ul', null, 'karten'), { id: 'f-liste' }));
  },
  zeichne() {
    const alle = eigenes.freunde, q = $('f-suche').value.trim().toLowerCase(), zahlVon = n => eigenes.merker.filter(e => e.von === n).length, da = alle.filter(f => !q || [f.name, f.org, f.schiff, f.rolle, f.notiz].join(' ').toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'de')); zeige('f-suche', alle.length > 5 || !!q); zeige('f-abbruch', !!freundId);
    einmal('f-liste', JSON.stringify(alle) + q + freundId + da.map(f => zahlVon(f.name)), () => da.length ? da.map(f => { const n = zahlVon(f.name); return el('li', [el('div', [el('b', f.name), el('span', [f.org, f.schiff, f.rolle].filter(Boolean).join(' · ')), f.notiz && el('span', f.notiz), n > 0 && el('span', n === 1 ? '1 Merker geteilt' : `${n} Merker geteilt`)]), knopf('Ändern', () => { freundId = f.id; for (const x of ['name', 'org', 'schiff', 'rolle', 'notiz']) $('f-form').elements[x].value = f[x] || ''; zeichneWerkzeug(); $('f-form').scrollIntoView({ block: 'center' }); }, 'leicht'), loesche(() => { if (freundId === f.id) { freundId = ''; $('f-form').reset(); } sichere('freunde', eigenes.freunde.filter(x => x.id !== f.id)); })]); }) : [el('li', alle.length ? 'Nichts gefunden.' : 'Noch niemand eingetragen.')]);
  },
};
