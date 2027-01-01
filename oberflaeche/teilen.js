// Kommentar zu einem Merker, gleich nach der Merker-Taste, und Teilen in den eigenen Discord.
'use strict';
let discordDa = false, teiltGerade = false, notizId = '';
addEventListener('load', async () => { const a = await Quelle.discordStand(); discordDa = !!a.da; zeichneWerkzeug(); });
const notizFeld = Object.assign(document.createElement('form'), { id: 'notizfeld', hidden: true }); document.body.append(notizFeld);
async function sichereNotiz() {
  const e = eigenes.merker.find(x => x.id === notizId), t = notizFeld.elements.notiz?.value.trim() ?? ''; if (!e) return null; if (t === (e.notiz || '')) return e;
  const neu = { ...e, notiz: t }; return await sichere('merker', eigenes.merker.map(x => x.id === e.id ? neu : x)) ? neu : null;
}
function schliesseNotiz(melden = true) { notizId = ''; notizFeld.hidden = true; notizFeld.replaceChildren(); if (melden) Quelle.anzeige({ id: ANZEIGE_ID, gemerkt: '' }); }
async function oeffneNotiz(id, neu = false) {
  if (notizId && notizId !== id) await sichereNotiz(); const e = eigenes.merker.find(x => x.id === id); if (!e) return; notizId = id;
  const fertig = async teilen => { const m2 = await sichereNotiz(); if (!m2) { if (!eigenes.merker.some(x => x.id === notizId)) schliesseNotiz(); return; } schliesseNotiz(); if (teilen) teileMerker(m2.id); else melde('Gespeichert'); };
  const k = Object.assign(el('textarea'), { name: 'notiz', maxLength: 120, rows: 2, value: e.notiz || '', placeholder: 'Zum Beispiel: Quantanium, zwei Felsen' }), weg = knopf('Kopieren statt teilen', async () => { await sichereNotiz(); schliesseNotiz(); waehle('merker'); zeigeCode(id); }, 'leicht');
  notizFeld.replaceChildren(el('h2', (neu ? 'Gemerkt: ' : '') + e.name), el('label', [el('span', 'Kommentar'), k]), el('div', [Object.assign(el('button', 'Speichern'), { type: 'submit' }), discordDa && knopf('Speichern und in Discord teilen', () => fertig(true)), knopf(neu ? 'Ohne Kommentar schließen' : 'Abbrechen', () => schliesseNotiz(), 'leicht'), weg].filter(Boolean), 'startzeile'));
  notizFeld.onsubmit = x => { x.preventDefault(); fertig(false); }; notizFeld.hidden = false; k.focus();
}
// Nach der Merker-Taste öffnen alle Geräte das Feld, nach dem Speichern schließen sie es
Quelle.beiGemerkt = g => { if (g.von === ANZEIGE_ID) return; if (g.id) oeffneNotiz(g.id, true); else if (notizId) schliesseNotiz(false); };
async function inDiscord(e) {
  if (teiltGerade) return; teiltGerade = true; melde('Teile in Discord …');
  try { const a = await Quelle.discordTeilen({ titel: `${e.name} (${e.art})`, text: merkerText(e, false).split('\n').slice(1).join('\n'), notiz: e.notiz || '', code: merkerCode(e, true) }); melde(a.ok ? `„${e.name}“ steht jetzt in Discord` : a.fehler); } finally { teiltGerade = false; }
}
function discordWahl() {
  const kopf = el('h2', 'Merker in Discord teilen');
  if (discordDa) return el('section', [kopf, el('p', '„Teilen“ bei einem Merker stellt ihn sofort in euren Discord, mit Kommentar, Ort und Code. Jeder in dem Kanal kann ihn sehen.', 'leise'), knopf('Verbindung löschen', async () => { const a = await Quelle.discordZugang({ weg: true }); if (a.fehler) return melde(a.fehler); discordDa = false; zeichneWerkzeug(); melde('Gelöscht. Der Webhook selbst bleibt in Discord, bis du ihn dort entfernst.'); }, 'leicht')]);
  const fertig = a => { if (a.fehler) { melde(a.fehler); return false; } discordDa = true; zeichneWerkzeug(); melde('Verbunden. „Teilen“ stellt Merker jetzt in Discord.'); return true; };
  const ausAblage = knopf('Aus Zwischenablage einfügen und verbinden', async () => { ausAblage.disabled = true; const a = await Quelle.discordZugang({ holen: true }); ausAblage.disabled = false; fertig(a.fehler === 'Das ist keine Webhook-Adresse von Discord' ? { fehler: 'Starte R.A.G.E. Hub am PC einmal neu, dann geht das' } : a); });
  const f = formular([feld('Oder Webhook-Adresse selbst einfügen', 'adresse', { werte: { type: 'password', required: true, autocomplete: 'off', maxLength: 250 } })], 'Verbinden', async w => { const a = await Quelle.discordZugang({ adresse: w.adresse.trim() }); return fertig(a); });
  return el('section', [kopf, el('p', 'Am PC in Discord: Kanal bearbeiten > Integrationen > Webhooks > Neuer Webhook > Webhook-URL kopieren. Dann hier auf den Knopf tippen, das geht auch vom Tablet aus. Die Adresse ist geheim wie ein Kennwort und wird verschlüsselt auf diesem PC gespeichert.', 'leise'), Object.assign(el('form', [ausAblage], 'startzeile'), { id: 'dc-ablage', onsubmit: x => x.preventDefault() }), f]);
}
