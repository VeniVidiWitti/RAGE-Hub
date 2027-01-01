// Preise an UEX melden. Steht immer zuerst auf Test, echt nur mit Bild und Nachfrage. Es geht nur raus, was hier eingetippt und in der Vorschau gezeigt wird.
// Der Ort aus dem Spiel wird bewusst nicht übernommen: Daten der Star-Citizen-Schnittstelle bleiben auf PC und Tablet.
'use strict';
const LAGER = [['', 'keine Angabe'], ['1', 'Leer'], ['2', 'Sehr wenig'], ['3', 'Wenig'], ['4', 'Mittel'], ['5', 'Viel'], ['6', 'Sehr viel'], ['7', 'Voll'], ['fehlt', 'Gibt es hier nicht mehr']];
// Zahl aus deutscher Eingabe, leer ergibt null, Unsinn NaN
function meldeZahl(t) { t = String(t).trim().replace(/\s/g, ''); if (!t) return null; if (!/^\d+([.,]\d+)*$/.test(t)) return NaN; return Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/\.(?=\d{3}(\D|$))/g, '')); }
// Macht aus den angehakten Zeilen die Meldung oder nennt den ersten Fehler
function meldeZeilen(zeilen) {
  const l = zeilen.filter(z => z.an); if (!l.length) return { fehler: 'Hake mindestens eine Ware an' };
  const r = []; for (const z of l) {
    const o = { ware: z.ware, art: z.art }; if (z.lager === 'fehlt') { r.push({ ...o, fehlt: true }); continue; }
    o.preis = meldeZahl(z.preis); if (!(o.preis > 0)) return { fehler: 'Trag bei ' + z.name + ' einen Preis ein' };
    const n = meldeZahl(z.menge); if (n != null) { if (!Number.isInteger(n)) return { fehler: 'Die Menge bei ' + z.name + ' ist keine ganze Zahl' }; o.menge = n; }
    if (z.lager) o.lager = Number(z.lager); r.push(o);
  }
  return { zeilen: r };
}
// Preise, die mehr als ein Viertel vom bisherigen abweichen, sind oft Tippfehler
function preisWarnung(zeilen) {
  return zeilen.filter(z => z.an && z.lager !== 'fehlt' && z.altPreis > 0).map(z => ({ name: z.name, art: z.art, neu: meldeZahl(z.preis), alt: z.altPreis })).filter(z => Math.abs(z.neu / z.alt - 1) > 0.25);
}
// Gezogenes Rechteck auf das Bild begrenzen, zu kleine gelten als Versehen
function ausschnitt(a, b, breite, hoehe) {
  const k = (v, m) => Math.round(Math.min(Math.max(v, 0), m)), x = k(Math.min(a.x, b.x), breite), y = k(Math.min(a.y, b.y), hoehe), w = k(Math.max(a.x, b.x), breite) - x, h = k(Math.max(a.y, b.y), hoehe) - y;
  return w < 40 || h < 40 ? null : { x, y, w, h };
}
if (typeof module !== 'undefined') module.exports = { meldeZahl, meldeZeilen, ausschnitt, preisWarnung };

let meldeStand = 0, meldung = null, meldeUex = { zugang: false, bilder: [] };
const meldeNeu = () => { meldeStand++; if (tab === 'handel') zeichneWerkzeug(); };
const leereMeldung = () => ({ schritt: 'form', terminal: 0, zeilen: [], notiz: '', bild: null, rahmen: null, fertig: null, laeuft: false, antwort: '', echt: false, frage: false, fertigGesendet: false });
async function meldeOeffnen() { meldung ||= leereMeldung(); meldeUex = await Quelle.uexStand(); meldeNeu(); }
const meldeWare = (p, art) => ({ ware: markt.waren[p[0]].id, name: markt.waren[p[0]].name, art, an: false, altPreis: art === 'buy' ? p[2] : p[3], preis: String(art === 'buy' ? p[2] : p[3]).replace('.', ','), menge: '', lager: '', alt: art === 'buy' ? p[4] : p[5], zeit: p[6] });
function meldeTerminal(id) {
  const n = markt.plaetze.findIndex(p => p.id === id), l = markt.preise.filter(p => p[1] === n);
  meldung.bild?.b.close();   // ein Bild gehört immer zu genau einem Terminal
  Object.assign(meldung, { bild: null, rahmen: null, terminal: n < 0 ? 0 : id, antwort: '', zeilen: [...l.filter(p => p[2] > 0).map(p => meldeWare(p, 'buy')), ...l.filter(p => p[3] > 0).map(p => meldeWare(p, 'sell'))].sort((a, b) => a.art.localeCompare(b.art) || a.name.localeCompare(b.name)) }); meldeNeu();
}
const platzName = p => p.name + (p.laden && p.laden !== p.name ? ', ' + p.laden : '');
function meldeZeile(z) {
  const c = Object.assign(el('input'), { type: 'checkbox', checked: z.an }); c.addEventListener('change', () => { z.an = c.checked; });
  const hake = () => { z.an = c.checked = true; }, f = (n, platz) => { const i = Object.assign(el('input'), { value: z[n], placeholder: platz, inputMode: 'decimal', maxLength: 14, autocomplete: 'off' }); i.setAttribute('aria-label', (n === 'preis' ? 'Preis je SCU, ' : 'Menge in SCU, ') + z.name); i.addEventListener('input', () => { z[n] = i.value; hake(); }); return i; };
  const s = el('select'); s.setAttribute('aria-label', 'Lagerstand, ' + z.name); s.append(...LAGER.map(([w, t]) => new Option(t, w, false, w === z.lager))); s.addEventListener('change', () => { z.lager = s.value; hake(); });
  return el('li', [el('label', [c, el('span', [el('b', z.name), el('small', z.zeit ? altText(z.zeit) + (z.alt ? `, zuletzt etwa ${bz(z.alt)} SCU` : '') : 'neu an diesem Terminal')])], 'melde-ware'), ...[['Preis für 1 SCU', f('preis', 'Pflicht')], [z.art === 'buy' ? 'Vorrat in SCU' : 'Bedarf in SCU', f('menge', 'freiwillig')], ['Lagerstand', s]].map(([titel, feld]) => el('div', [el('small', titel), feld], 'melde-feld'))]);
}
async function meldeBild(blob, name) {
  try { const b = await createImageBitmap(blob); if (b.width < 40 || b.height < 40) throw 0; meldung?.bild?.b.close(); Object.assign(meldung, { bild: { b, name }, rahmen: null, fertig: null, antwort: '' }); meldeNeu(); } catch { melde('Dieses Bild lässt sich nicht öffnen'); }
}
async function meldeVomPc(name) { try { const a = await fetch('/uex/bild?name=' + encodeURIComponent(name)); if (!a.ok) throw 0; await meldeBild(await a.blob(), name); } catch { melde('Das Bild ist nicht mehr da'); } }
function zuschneiden() {
  const { b } = meldung.bild, k = Math.min(1, 1200 / b.width), c = Object.assign(el('canvas', null, 'schnitt'), { width: Math.round(b.width * k), height: Math.round(b.height * k) }), g = c.getContext('2d'); let von = null, neu = null;
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Dein Screenshot. Zieh ein Rechteck um das Terminal.');
  const male = r => { g.drawImage(b, 0, 0, c.width, c.height); if (!r) return; g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, r.x, r.y, r.w, r.h, r.x * k, r.y * k, r.w * k, r.h * k); g.strokeStyle = farbe('akzent'); g.lineWidth = 3; g.strokeRect(r.x * k, r.y * k, r.w * k, r.h * k); };
  const wo = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * b.width, y: (e.clientY - r.top) / r.height * b.height }; };
  c.addEventListener('pointerdown', e => { von = wo(e); neu = null; try { c.setPointerCapture(e.pointerId); } catch { /* geht auch ohne */ } }); c.addEventListener('pointermove', e => { if (von) male(neu = ausschnitt(von, wo(e), b.width, b.height)); });
  c.addEventListener('pointerup', () => { if (!von) return; von = null; if (neu) meldung.rahmen = neu; male(meldung.rahmen); }); c.addEventListener('pointercancel', () => { von = null; male(meldung.rahmen); }); male(meldung.rahmen);
  return c;
}
// Das fertige Bild enthält nur die Bildpunkte im Rahmen, der Rest wird nicht mitgeschickt
async function schneide() {
  const { b } = meldung.bild, r = meldung.rahmen || { x: 0, y: 0, w: b.width, h: b.height }, k = Math.min(1, 2560 / r.w), c = Object.assign(el('canvas', null, 'schnitt fertig'), { width: Math.max(1, Math.round(r.w * k)), height: Math.max(1, Math.round(r.h * k)) });
  c.getContext('2d').drawImage(b, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height); const text64 = c.toDataURL('image/jpeg', 0.88).split(',')[1]; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Bild, das mitgeschickt wird'); return { c, text64 };
}
async function meldePruefen() {
  if (!meldung.terminal) return melde('Wähle zuerst das Terminal'); const e = meldeZeilen(meldung.zeilen); if (e.fehler) return melde(e.fehler);
  if (meldung.echt && !meldung.bild) return melde('Echte Meldungen gehen nur mit Bild vom Terminal');
  meldung.fertig = { zeilen: e.zeilen, bild: meldung.bild ? await schneide() : null }; if (meldung.fertig.bild?.text64.length > 10 * 1024 * 1024) return melde('Das Bild ist zu groß, schneide es enger zu');
  Object.assign(meldung, { schritt: 'vorschau', antwort: '', frage: false, warnung: preisWarnung(meldung.zeilen) }); meldeNeu(); $('h-melden').scrollIntoView({ block: 'start' });
}
async function meldeSenden() {
  const x = meldung, echt = x.echt; if (x.laeuft || x.fertigGesendet) return; if (echt && !x.frage) { x.frage = true; x.antwort = ''; return meldeNeu(); }
  x.laeuft = true; x.frage = false; x.antwort = ''; meldeNeu();
  const a = await Quelle.uexMelden({ terminal: x.terminal, zeilen: x.fertig.zeilen, notiz: x.notiz, bild: x.fertig.bild?.text64, ...(echt ? { echt: true, sicher: true } : {}) }); x.laeuft = false; x.fertigGesendet = echt && !!a.ok; x.antwort = a.ok ? echt ? 'UEX hat deine Meldung angenommen. Danke fürs Beitragen!' : 'UEX hat die Testmeldung angenommen. Veröffentlicht wurde nichts.' : a.fehler || 'Unbekannte Antwort'; x.gut = !!a.ok; meldeNeu();
}
function meldeZugang() {
  const p = (titel, n) => { const i = Object.assign(el('input'), { type: 'password', autocomplete: 'off', maxLength: 300, name: n }); return el('label', [el('span', titel), i]); }, f = el('form', [p('Zugangstoken aus „My Apps“', 'token'), p('Geheimer Schlüssel aus deinem UEX-Profil', 'schluessel'), el('button', 'Übernehmen')], 'eingabe');
  f.addEventListener('submit', async e => { e.preventDefault(); const a = await Quelle.uexZugang({ token: f.elements.token.value, schluessel: f.elements.schluessel.value }); if (a.fehler) return melde(a.fehler); f.reset(); meldeUex.zugang = true; meldeNeu(); });
  return [el('h3', 'Dein UEX-Zugang'), f, el('p', 'Bleibt nur im Arbeitsspeicher deines PCs, bis du R.A.G.E. Hub beendest, und geht nur an UEX.', 'leise')];
}
function meldeForm() {
  const x = meldung, t = el('select'); t.append(new Option('Terminal wählen', 0), ...[...new Set(markt.plaetze.map(p => p.sys))].sort().map(s => { const g = el('optgroup'); g.label = s; g.append(...markt.plaetze.filter(p => p.sys === s).sort((a, b) => a.name.localeCompare(b.name)).map(p => new Option(platzName(p), p.id, false, p.id === x.terminal))); return g; })); t.addEventListener('change', () => meldeTerminal(Number(t.value)));
  const teile = [el('div', [el('label', [el('span', 'An welchem Terminal stehst du?'), t])], 'eingabe')];
  if (x.terminal) {
    teile.push(el('div', [el('h3', 'Was trage ich wo ein?'), el('ul', [['Preis für 1 SCU (Pflicht)', 'Der Preis, der jetzt am Terminal steht, nicht der Gesamtpreis. Schreib ihn ganz aus: 8,37K heißt 8370. Eingetragen ist schon der letzte gemeldete Preis.'], ['Vorrat oder Bedarf in SCU (freiwillig)', 'Die Menge, die das Terminal anzeigt, nicht deine eigene Ladung. Siehst du keine, lass das Feld leer.'], ['Lagerstand (freiwillig)', 'Wie voll das Lager laut Terminal ist, von Leer bis Voll.'], ['Haken', 'Nur angehakte Waren werden gemeldet. Änderst du etwas, kommt der Haken von selbst. Stimmt der alte Preis noch, setz ihn selbst.']].map(([a, b]) => el('li', [el('b', a), el('span', b)])))], 'melde-hilfe'));
    for (const [art, titel] of [['buy', 'Du kannst kaufen'], ['sell', 'Du kannst verkaufen']]) { const l = x.zeilen.filter(z => z.art === art); if (l.length) teile.push(el('h3', titel), el('ul', l.map(meldeZeile), 'melde-liste')); }
    const w = el('select'), a = el('select'); w.append(new Option('Ware wählen', 0), ...markt.waren.filter(y => y.id).sort((p, q) => p.name.localeCompare(q.name)).map(y => new Option(y.name, y.id))); a.append(new Option('Kaufen', 'buy'), new Option('Verkaufen', 'sell'));
    teile.push(el('div', [el('label', [el('span', 'Ware fehlt in der Liste?'), w]), el('label', [el('span', 'Art'), a]), knopf('Hinzufügen', () => { const y = markt.waren.find(v => v.id === Number(w.value)); if (!y) return melde('Wähle eine Ware'); if (x.zeilen.some(z => z.ware === y.id && z.art === a.value)) return melde('Die Ware steht schon da'); const u = markt.preise.filter(v => markt.waren[v[0]] === y).map(v => v[a.value === 'buy' ? 2 : 3]).filter(v => v > 0).sort((v, w2) => v - w2); x.zeilen.push({ ware: y.id, name: y.name, art: a.value, an: true, altPreis: u[u.length >> 1] || 0, preis: '', menge: '', lager: '' }); meldeNeu(); }, 'leicht')], 'eingabe'));
    const datei = Object.assign(el('input'), { type: 'file', accept: 'image/png,image/jpeg' }); datei.addEventListener('change', () => { if (datei.files[0]) meldeBild(datei.files[0], datei.files[0].name); });
    teile.push(el('h3', 'Bild vom Terminal'), el('p', 'In den ersten 90 Tagen verlangt UEX zu jeder Meldung eins. Screenshots aus dem Spielordner stehen hier, nach einem neuen tippst du auf „Aktualisieren“.', 'leise'),
      el('div', [...meldeUex.bilder.slice(0, 6).map(b => { const k = knopf(new Date(b.zeit).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }), () => meldeVomPc(b.name)); k.setAttribute('aria-pressed', x.bild?.name === b.name); return k; }), knopf('Aktualisieren', meldeOeffnen, 'leicht')], 'wahl'), el('label', [el('span', 'Oder am PC eine Datei wählen'), datei], 'datei'));
    if (x.bild) teile.push(el('p', 'Zieh ein Rechteck um das Terminal. Name, Chat und Kontostand sollten draußen bleiben, nur der helle Teil wird mitgeschickt.'), zuschneiden(), el('div', [knopf('Ganzes Bild nehmen', () => { x.rahmen = null; meldeNeu(); }, 'leicht'), knopf('Bild entfernen', () => { x.bild.b.close(); x.bild = x.rahmen = null; meldeNeu(); }, 'leicht')], 'startzeile'));
    const n = Object.assign(el('input'), { value: x.notiz, maxLength: 300, placeholder: 'freiwillig' }); n.addEventListener('input', () => { x.notiz = n.value; }); teile.push(el('div', [el('label', [el('span', 'Notiz für UEX'), n])], 'eingabe'), knopf('Vorschau ansehen', meldePruefen, 'haupt'));
  }
  return teile;
}
function meldeVorschau() {
  const x = meldung, p = markt.plaetze.find(y => y.id === x.terminal), l = x.fertig.zeilen.map(z => el('li', [el('span', `${markt.waren.find(w => w.id === z.ware)?.name}, ${z.art === 'buy' ? 'Kaufen' : 'Verkaufen'}`), el('b', z.fehlt ? 'gibt es nicht mehr' : [z.preis.toLocaleString('de-DE', { useGrouping: false }) + ' aUEC je SCU', z.menge != null && bz(z.menge) + ' SCU', z.lager && 'Lager: ' + LAGER.find(q => q[0] === String(z.lager))[1]].filter(Boolean).join(', '))]));
  return [el('h3', 'Das wird gesendet'), el('p', `${platzName(p)} (${p.sys})`), el('ul', l, 'zeilen paare'), x.notiz.trim() ? el('p', 'Notiz: ' + x.notiz.trim()) : null, x.fertig.bild ? x.fertig.bild.c : el('p', 'Ohne Bild. Das geht nur im Test, und neue Melder lehnt UEX dann ab.', 'leise'),
    x.warnung.length ? el('div', [el('p', 'Stimmt das? Diese Preise weichen stark vom bisherigen ab:', 'schlecht'), el('ul', x.warnung.map(w => el('li', [el('span', `${w.name}, ${w.art === 'buy' ? 'Kaufen' : 'Verkaufen'}`), el('b', `${w.neu.toLocaleString('de-DE', { useGrouping: false })} statt ${w.alt.toLocaleString('de-DE', { useGrouping: false })} aUEC`)])), 'zeilen paare')]) : null,
    x.frage ? el('p', 'Wirklich veröffentlichen? Die Preise sind dann für alle UEX-Nutzer sichtbar und lassen sich von hier nicht zurückholen. Auf dem Bild muss das Terminal mit genau diesen Preisen zu sehen sein.', 'schlecht') : null,
    x.antwort ? el('p', x.antwort, x.gut ? 'gut' : 'schlecht') : null, el('div', x.fertigGesendet ? [knopf('Nächste Meldung', () => { x.bild?.b.close(); meldung = { ...leereMeldung(), echt: true }; meldeNeu(); }, 'haupt')] : x.frage ? [knopf('Abbrechen', () => { x.frage = false; meldeNeu(); }, 'leicht'), knopf('Ja, veröffentlichen', meldeSenden, 'haupt')]
      : [Object.assign(knopf('Zurück', () => { x.schritt = 'form'; x.antwort = ''; meldeNeu(); }, 'leicht'), { disabled: x.laeuft }), Object.assign(knopf(x.laeuft ? 'Sendet …' : x.echt ? 'Veröffentlichen' : 'Als Test an UEX schicken', meldeSenden, 'haupt'), { disabled: x.laeuft })], 'startzeile')].filter(Boolean);
}
function meldeSeite() {
  if (!meldung) return [el('div', [knopf('Preise melden', meldeOeffnen, 'leicht')], 'startzeile')];
  const zu = knopf('Schließen', () => { meldung.bild?.b.close(); meldung = null; meldeNeu(); }, 'leicht'), kopf = [el('div', [el('h2', 'Preise melden'), zu, meldeUex.zugang && knopf('Zugang vergessen', async () => { await Quelle.uexZugang({ weg: true }); meldeUex.zugang = false; meldeNeu(); }, 'leicht')], 'startzeile'), meldeUex.zugang && !meldung.fertigGesendet && el('div', [[false, 'Test'], [true, 'Echt']].map(([w, t]) => { const b = knopf(t, () => { if (meldung.laeuft) return; Object.assign(meldung, { echt: w, frage: false, antwort: '', schritt: 'form' }); meldeNeu(); }); b.setAttribute('aria-pressed', meldung.echt === w); return b; }), 'wahl'),
    el('p', meldung.echt ? 'Echt: Deine Meldung wird für alle UEX-Nutzer sichtbar.' : 'Test: UEX prüft die Meldung nur und veröffentlicht nichts.', meldung.echt ? 'schlecht' : '')].filter(Boolean);
  if (!markt.waren.some(w => w.id > 0)) return [...kopf, el('p', 'Tippe oben einmal auf „Preise neu laden“. Deinen gespeicherten Preisen fehlen noch die Warennummern, die UEX zum Melden braucht.')];
  return [...kopf, ...(!meldeUex.zugang ? meldeZugang() : meldung.schritt === 'vorschau' ? meldeVorschau() : meldeForm())];
}
