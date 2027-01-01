// Merker aus dem eigenen Discord-Kanal, als eigenes Fenster unter der Merkerliste. Liest nur, solange die Seite Merker offen ist.
'use strict';
let botDa = false, kanalMerker = null, kanalFehler = '', kanalLink = '', kanalInfo = '', kanalUm = 0, kanalLaedt = false; const kanalCodes = new Map();
addEventListener('load', async () => { botDa = !!(await Quelle.discordStand()).bot; zeichneWerkzeug(); });
async function ladeKanal(alles = false) {
  if (kanalLaedt) return; kanalLaedt = true; zeichneWerkzeug();
  const a = await Quelle.discordMerker({ alles }); kanalLaedt = false; kanalUm = Date.now(); kanalFehler = a.fehler || ''; kanalLink = a.einladung || '';
  if (!a.fehler) { kanalMerker = a.merker; kanalInfo = a.stumm ? 'Discord gibt dem Bot die Nachrichten nur leer. Schalte im Discord-Entwicklerportal bei deinem Bot „Message Content Intent“ ein.' : a.mehr ? 'Gezeigt werden die Merker aus den letzten 1000 Nachrichten.' : ''; }
  zeichneWerkzeug();
}
// Codes kommen von außen: leseCode prüft alles, Unlesbares fällt weg
function kanalEintrag(x) {
  if (!kanalCodes.has(x.code)) { const e = leseCode(x.code, kartenSysteme()), u = !e.fehler && e.pos && umgebung(sternkarte.orte, e.pos, e.pos.sys); kanalCodes.set(x.code, e.fehler || (e.pos && !u) ? null : { ...e, ...(e.pos ? { pos: merkPunkt({ ...e.pos, ...u }) } : {}) }); }
  const e = kanalCodes.get(x.code); return e && { ...e, gesendet: x.zeit, absender: x.von };
}
const schonDa = e => eigenes.merker.find(x => e.pos ? x.pos && x.pos.sys === e.pos.sys && x.pos.t === e.pos.t && punktAbstand(x.pos, e.pos) < 1e-6 : !x.pos && x.name === e.name && x.ort === e.ort);
async function uebernimm(e) {
  const da = schonDa(e); if (da) return da.id; const { gesendet, absender, ...m2 } = e, id = neueId();
  return await sichere('merker', [{ ...m2, id, zeit: Date.now(), fremd: true, von: absender || 'Discord' }, ...eigenes.merker]) ? id : '';
}
async function springeZu(e) { const id = await uebernimm(e); if (id) steuereAn(id); }
function kanalBlock() {
  const kopf = el('h2', 'Merker aus Discord'); if (!botDa) return [kopf, el('p', 'Hier erscheinen alle Merker aus eurem Discord-Kanal. Dafür braucht R.A.G.E. Hub einmal den Schlüssel eines Bots, der den Kanal lesen darf.', 'leise'), knopf('Bot einrichten', () => { waehle('optionen'); $('dc-bot')?.scrollIntoView({ block: 'start' }); }, 'leicht')];
  const neu = knopf(kanalLaedt ? 'Lade …' : 'Neu laden', () => ladeKanal(true), 'leicht'); neu.disabled = kanalLaedt;
  const l = sternkarte?.orte.length && kanalMerker ? kanalMerker.map(kanalEintrag).filter(Boolean) : null, weit = e => { const f = standort && e.pos && fuehrung(sternkarte.orte, standort, e.pos); return f?.weit != null ? `${meter(f.weit)} von deinem Standort` : ''; };
  return [el('div', [kopf, neu], 'kanalkopf'), kanalFehler && el('p', kanalFehler, 'f-achtung'), kanalLink && el('p', [el('span', 'Lade ihn über diesen Link auf euren Server ein. Ist der Kanal privat, füge den Bot dort unter „Berechtigungen“ hinzu: '), Object.assign(el('a', 'Bot einladen'), { href: kanalLink, target: '_blank', rel: 'noopener noreferrer' })]), kanalInfo && el('p', kanalInfo, 'leise'),
    l && el('ul', l.length ? l.map(e => { const da = schonDa(e), ziel = da && da.id === zielId; return el('li', [el('div', [el('b', e.name), el('span', [e.art, e.ort || 'Ort unbekannt', e.gesendet && new Date(e.gesendet).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' Uhr', e.absender && 'von ' + e.absender].filter(Boolean).join(' · ')), e.pos && el('span', [punktText(e.pos), weit(e)].filter(Boolean).join(' · ')), e.notiz && el('span', e.notiz)]),
      e.pos ? knopf(ziel ? 'Ziel beenden' : 'Ansteuern', () => ziel ? steuereAn('') : springeZu(e), 'leicht') : el('span', 'Ohne Koordinaten'), da ? el('span', 'Gemerkt') : knopf('Merken', async () => { if (await uebernimm(e)) melde(`„${e.name}“ ist gespeichert`); }, 'leicht')]); }) : [el('li', 'In dem Kanal steht noch kein Merker.')], 'karten'), !l && !kanalFehler && el('p', 'Lade …', 'leise')].filter(Boolean);
}
function zeichneKanal() {
  if (botDa && !kanalLaedt && !kanalFehler && !document.hidden && Date.now() - kanalUm > 60000) { kanalUm = Date.now(); setTimeout(ladeKanal); }
  const vorher = $('m-kanal').querySelector('.karten')?.scrollTop || 0;
  einmal('m-kanal', [botDa, kanalLaedt, kanalUm, kanalFehler, zielId, standort?.t, !!sternkarte, JSON.stringify(eigenes.merker)].join('|'), kanalBlock);
  const k = $('m-kanal').querySelector('.karten'); if (k && k.scrollTop !== vorher) k.scrollTop = vorher;
}
function botWahl() {
  const kopf = el('h2', 'Merker aus Discord lesen'), setze = async (o, text2) => { const a = await Quelle.discordBot(o); if (a.fehler) { melde(a.fehler === 'Gibt es nicht' ? 'Starte R.A.G.E. Hub am PC einmal neu, dann geht das' : a.fehler); return false; } botDa = !o.weg; kanalMerker = null; kanalUm = 0; kanalFehler = kanalLink = kanalInfo = ''; zeichneWerkzeug(); melde(text2); return true; };
  if (botDa) return Object.assign(el('section', [kopf, el('p', 'Der Bot ist eingetragen. Die Merker aus dem Kanal stehen unter Merker, unter deiner eigenen Liste.', 'leise'), knopf('Bot entfernen', () => setze({ weg: true }, 'Gelöscht. Der Bot selbst bleibt in Discord, bis du ihn dort entfernst.'), 'leicht')]), { id: 'dc-bot' });
  return Object.assign(el('section', [kopf, el('p', 'Ein Webhook kann nur schreiben, zum Lesen braucht es einen Bot. Gibt es in eurer Gruppe schon einen, frag dort nach dem Schlüssel, kopiere ihn und tippe auf den Knopf. Sonst legst du selbst einen an:', 'leise'), el('ol', ['Öffne am PC discord.com/developers/applications und klicke auf „New Application“.', 'Gehe links auf „Bot“, schalte „Message Content Intent“ ein und speichere.', 'Klicke dort auf „Reset Token“ und dann auf „Copy“.', 'Tippe hier auf den Knopf. Den Link zum Einladen zeigt dir danach die Seite Merker.'].map(t => el('li', t))),
    Object.assign(el('form', [knopf('Bot-Schlüssel aus Zwischenablage einfügen', () => setze({ holen: true }, 'Der Bot ist eingetragen. Weiter geht es unter Merker.'))], 'startzeile'), { onsubmit: x => x.preventDefault() }), el('p', 'Der Schlüssel ist geheim wie ein Kennwort und wird verschlüsselt auf diesem PC gespeichert. R.A.G.E. Hub liest damit nur diesen einen Kanal und behält daraus nur die Merker.', 'leise')]), { id: 'dc-bot' });
}
