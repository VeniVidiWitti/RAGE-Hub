// Seiten, die auch ohne laufendes Spiel gehen: Aufträge, Baupläne, Raffinerie, Merker, eigene Seite, Optionen.
// Dazu Warnungen, Tastensperre und das drehende Schiff. Nichts hier löst von selbst eine Spielaktion aus.
'use strict';
let eigenes = { raffinerie: [], merker: [], freunde: [], bauplan: { ziel: [], habe: [] }, optionen: {}, eigene: { tasten: [], felder: [] }, bergbau: { laser: [] }, bauen: { plaene: [], lager: [] }, handel: {}, bergung: { ladungen: [] }, hangar: { schiffe: [] }, konfig: {} }, protokoll = [];
const opt = () => ({ warnen: true, ton: true, ansage: false, folgen: false, drehen: true, ankunft: true, ausgeblendet: [], ...eigenes.optionen });
async function sichere(bereich, wert) {
  const vorher = eigenes[bereich]; eigenes[bereich] = wert; zeichneWerkzeug();
  const a = await Quelle.eigenes(bereich, wert);
  if (a.fehler) { eigenes[bereich] = vorher; zeichneWerkzeug(); melde('Nicht gespeichert: ' + a.fehler); }
  return !a.fehler;
}
const el = (art, inhalt, klasse) => { const e = document.createElement(art); if (klasse) e.className = klasse; if (typeof inhalt === 'string') e.textContent = inhalt; else if (inhalt) e.append(...[inhalt].flat().filter(x => x != null && x !== false)); return e; };
const knopf = (t, f, klasse) => { const b = el('button', t, klasse); b.type = 'button'; b.addEventListener('click', () => f(b)); return b; };
const zeit = ms => new Date(ms).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const rest = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return h ? `${h} Std ${Math.floor(s % 3600 / 60)} min` : s >= 60 ? `${Math.floor(s / 60)} min` : `${s} s`; };
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function feld(titel, name, mehr = {}) { const i = Object.assign(document.createElement(mehr.liste ? 'select' : 'input'), { name, maxLength: 120 }, mehr.werte || {}); if (mehr.liste) i.append(...mehr.liste.map(o => new Option(o, o))); const l = el('label', titel); l.append(i); return l; }
function formular(felder, text, fertig) {
  const f = el('form', [...felder, el('button', text)], 'eingabe');
  f.addEventListener('submit', async e => { e.preventDefault(); if (await fertig(Object.fromEntries(new FormData(f)), f)) f.reset(); });
  return f;
}
// Löschen erst beim zweiten Tippen
function loesche(f, titel = 'Löschen') { let uhr; return knopf(titel, b => { if (b.dataset.frage) return f(); b.dataset.frage = 1; b.textContent = 'Wirklich?'; uhr = setTimeout(() => { delete b.dataset.frage; b.textContent = titel; }, 3000); }, 'leicht'); }

const SEITEN = {
  // ---- Aufträge
  auftraege: {
    bau(k) { k.append(el('section', [el('h2', 'Verfolgter Auftrag'), Object.assign(el('dl'), { id: 'a-werte' })]), Object.assign(el('section'), { id: 'a-plaene' }), el('section', [el('h2', 'Meldungen aus dem Spiel'), Object.assign(el('ul', null, 'zeilen'), { id: 'a-log' })])); ladePlaene(); },
    zeichne() {
      const d = m?.figur?.zustand?.auftrag?.details;
      liste('a-werte', d ? [['Titel', d.titel], ['Auftraggeber', d.von || '–'], ['Nächstes Ziel', d.ziel?.text || '–'], ['Erledigt', `${d.erledigt} von ${d.gesamt}`], ['Läuft ab', d.ende ? 'in ' + rest(d.ende - Date.now()) : 'ohne Zeitgrenze']] : [['Auftrag', m ? 'Im Spiel wird gerade keiner verfolgt' : 'Star Citizen ist nicht verbunden']]);
      const norm = t => t.toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').trim(), treffer = d && plaene ? plaene.auftraege.filter(a => norm(a.titel) && norm(d.titel).startsWith(norm(a.titel))) : [];
      einmal('a-plaene', (d?.titel || '') + treffer.length + eigenes.bauplan.habe.length, () => treffer.length ? [el('h2', 'Mögliche Baupläne'), el('ul', [...new Set(treffer.flatMap(a => a.plaene.map(p => p[0])))].map(n => el('li', n + (hatPlan(n) ? ' (hast du)' : ''))), 'zeilen')] : []);
      einmal('a-log', JSON.stringify(protokoll), () => protokoll.length ? [...protokoll].reverse().slice(0, 30).map(e => el('li', [el('time', zeit(e.zeit)), el('span', e.text)])) : [el('li', 'Noch keine Meldungen')]);
    },
  },
  // ---- Baupläne
  bauplan: {
    bau(k) {
      const s = Object.assign(el('input'), { type: 'search', id: 'b-suche', placeholder: 'Bauplan, Auftrag oder Auftraggeber', maxLength: 60 }); s.setAttribute('aria-label', 'Baupläne durchsuchen'); s.addEventListener('input', zeichneWerkzeug);
      const w = el('div', null, 'wahl'); for (const [id, t] of [['alle', 'Alle'], ['fehlt', 'Noch nicht'], ['ziel', 'Gesucht'], ['habe', 'Habe ich']]) w.append(Object.assign(knopf(t, () => { planArt = id; zeichneWerkzeug(); }), { id: 'b-' + id }));
      k.append(el('div', [s, w], 'kopfzeile'), Object.assign(el('p', null, 'leise'), { id: 'b-info' }), Object.assign(el('div', null, 'plaene'), { id: 'b-liste' })); ladePlaene(); ladeRezepte();
    },
    zeichne() {
      for (const a of ['alle', 'fehlt', 'ziel', 'habe']) $('b-' + a).setAttribute('aria-pressed', a === planArt);
      if (!plaene) return text('b-info', 'Lade Baupläne …');
      const q = $('b-suche').value.trim().toLowerCase(), b = eigenes.bauplan;
      einmal('b-liste', [q, planArt, planOffen, JSON.stringify(b), nachPlan.size, !!kochbuch, JSON.stringify(eigenes.bauen)].join('|'), () => {
        const da = [...nachPlan.keys(), ...b.habe.filter(n => !nachPlan.has(n))].filter(n => (planArt === 'alle' || (planArt === 'fehlt' ? !b.habe.includes(n) : b[planArt].includes(n))) && (!q || n.toLowerCase().includes(q) || (nachPlan.get(n) || []).some(([a]) => (a.titel + ' ' + a.von).toLowerCase().includes(q)))).sort((x, y) => x.localeCompare(y, 'de'));
        text('b-info', plaene.fehler || `${da.length} von ${nachPlan.size} Bauplänen` + (da.length > 60 ? ', gezeigt werden die ersten 60. Such nach einem Namen.' : '') + (plaene.stand ? ` · Sprachdatei vom ${plaene.stand}` : ''));
        return da.slice(0, 60).map(planZeile);
      });
    },
  },
  karte: SEITE_KARTE, handel: SEITE_HANDEL, freunde: SEITE_FREUNDE, kompass: SEITE_KOMPASS, bergung: SEITE_BERGUNG, hangar: SEITE_HANGAR, konfig: SEITE_KONFIG, logbuch: SEITE_LOGBUCH,
  bergbau: SEITE_BERGBAU, // steht in bergbau.js
  // ---- Raffinerie
  raffinerie: {
    bau(k) {
      k.append(formular([feld('Raffinerie', 'ort', { werte: { required: true } }), feld('Erz und Menge', 'erz'), feld('Stunden', 'std', { werte: { type: 'number', min: 0, max: 999, value: 0 } }), feld('Minuten', 'min', { werte: { type: 'number', min: 0, max: 59, value: 0 } })], 'Eintragen', async (w) => {
        const ms = (+w.std * 60 + +w.min) * 60000; if (!ms) { melde('Trage die Dauer ein'); return false; }
        return sichere('raffinerie', [...eigenes.raffinerie, { id: neueId(), ort: w.ort.trim(), erz: w.erz.trim(), ende: Date.now() + ms }]);
      }), Object.assign(el('ul', null, 'karten'), { id: 'r-liste' }));
    },
    zeichne() {
      const l = [...eigenes.raffinerie].sort((a, b) => a.ende - b.ende);
      einmal('r-liste', JSON.stringify(l), () => l.length ? l.map(r => el('li', [el('div', [el('b', r.ort), el('span', r.erz || '')]), Object.assign(el('strong'), { id: 'r-' + r.id }), loesche(() => sichere('raffinerie', eigenes.raffinerie.filter(x => x.id !== r.id)))])) : [el('li', 'Kein Auftrag eingetragen. R.A.G.E. Hub meldet sich, wenn einer fertig ist.')]);
      for (const r of l) { const fertig = r.ende <= Date.now(); text('r-' + r.id, fertig ? 'fertig' : 'noch ' + rest(r.ende - Date.now())); $('r-' + r.id).classList.toggle('gut', fertig); }
    },
  },
  // ---- Merker
  merker: {
    bau(k) {
      ladeKarte(); const such = Object.assign(el('input'), { id: 'm-suche', type: 'search', placeholder: 'Merker suchen', maxLength: 60 }); such.setAttribute('aria-label', 'Merker suchen'); such.addEventListener('input', zeichneWerkzeug);
      k.append(Object.assign(el('section'), { id: 'm-standort' }), formular([feld('Name', 'name', { werte: { placeholder: 'geht auch ohne' } }), feld('Art', 'art', { liste: ['Ort', 'Erz', 'Höhle', 'Wrack', 'Handel', 'Gefahr'] }), feld('Notiz', 'notiz')], 'Hier merken', async w => { const r = await merkeHier(w); melde(r.text); return r.ok; }), Object.assign(el('p', null, 'leise'), { id: 'm-mit' }), Object.assign(el('section'), { id: 'm-teilen' }), such, Object.assign(el('p', null, 'leise'), { id: 'm-info' }), Object.assign(el('ul', null, 'karten'), { id: 'm-liste' }), Object.assign(el('section'), { id: 'm-kanal' }), Object.assign(el('section'), { id: 'm-einlesen' }));
    },
    zeichne() {
      const p = merkStelle(); einmal('m-standort', standortStand() + pfeilAn(), standortBlock); text('m-mit', (pfeilAn() ? 'Mit r_DisplayInfo 2 im Spiel wird beim Merken die genaue Stelle abgelesen. Sonst gilt: ' : '') + (p ? kopplung ? `Gemerkt wird, wo dein Schiff jetzt ist${ungenau() > 3e-5 ? `, auf etwa ${meter(ungenau())} genau` : ''}. Zu Fuß oder für die exakte Stelle gib vorher /showlocation ein.` : 'Gemerkt wird dein Standort von ' + zeit(p.zeit) + ' Uhr. Bist du weitergeflogen, gib vorher /showlocation neu ein.' : 'Gib einmal /showlocation ein, dann wird die genaue Stelle gemerkt. Sonst nur der Ortsname.'));
      einmal('m-teilen', discordDa + JSON.stringify(eigenes.merker.find(e => e.id === teilId)) + teilNotiz + !!sternkarte + JSON.stringify(eigenes.optionen?.phasen), teilBlock); einmal('m-einlesen', JSON.stringify(eigenes.freunde), einleseBlock); zeichneKanal();
      const alle = eigenes.merker, q = $('m-suche').value.trim().toLowerCase(), da = alle.filter(e => !q || [e.name, e.art, e.ort, e.notiz, e.von].join(' ').toLowerCase().includes(q)), weit = e => { const f = standort && sternkarte && e.pos && fuehrung(sternkarte.orte, standort, e.pos); return f?.weit != null ? `${meter(f.weit)} von deinem Standort` : ''; };
      zeige('m-suche', alle.length > 5); text('m-info', alle.length > 5 || q ? `${da.length} von ${alle.length} Merkern` + (da.length > 60 ? ', gezeigt werden 60. Such nach einem Namen.' : '') : '');
      einmal('m-liste', JSON.stringify(alle) + standort?.t + q + zielId + teilId + !!sternkarte, () => da.length ? da.slice(0, 60).map(e => el('li', [el('div', [el('b', e.name), el('span', [e.art, e.ort || 'Ort unbekannt', new Date(e.zeit).toLocaleDateString('de-DE'), e.fremd && (e.von ? 'von ' + e.von : 'eingelesen')].filter(Boolean).join(' · ')), e.pos && el('span', [punktText(e.pos), e.pos.pm && `auf ${meter(e.pos.pm)} genau`, weit(e)].filter(Boolean).join(' · ')), e.notiz && el('span', e.notiz)]), e.pos && knopf(e.id === zielId ? 'Ziel beenden' : 'Ansteuern', () => steuereAn(e.id === zielId ? '' : e.id), 'leicht'), knopf('Kommentar', () => oeffneNotiz(e.id), 'leicht'), knopf('Teilen', () => teileMerker(e.id), 'leicht'), loesche(() => sichere('merker', eigenes.merker.filter(x => x.id !== e.id)))])) : [el('li', alle.length ? 'Nichts gefunden.' : 'Noch nichts gemerkt. Tippe auf „Standort holen“, gib im Spielchat /showlocation ein und dann hier auf „Hier merken“.')]);
    },
  },
  // ---- Eigene Seite
  eigene: {
    bau(k) { k.append(Object.assign(el('div', null, 'gitter'), { id: 'e-tasten' }), Object.assign(el('div', null, 'listen'), { id: 'e-felder' }), knopf('Seite bearbeiten', b => { eigBau = !eigBau; b.textContent = eigBau ? 'Fertig' : 'Seite bearbeiten'; zeichneWerkzeug(); }, 'leicht'), Object.assign(el('div'), { id: 'e-wahl' })); },
    zeichne() {
      const e = eigenes.eigene, kennt = alleSchalter(), da = a => stand.aktionen.includes(a);
      einmal('e-tasten', e.tasten.join() + stand.aktionen.length + stand.status, () => {
        const vorher = malen; malen = [];
        const l = e.tasten.filter(n => kennt.has(n)).map(n => da(n) ? schalter(kennt.get(n), da) : el('div', el('span', kennt.get(n)[0] + ' (gerade nicht frei)', 'nur-titel'), 'schalter'));
        for (const n of e.tasten.filter(n => n.startsWith('emote_') && da(n))) l.push(el('div', taste(emoteName(n), n), 'schalter'));
        eigMalen = malen; malen = vorher; return l.length ? l : [el('p', 'Hier stehen die Tasten und Werte, die du auswählst.', 'leise')];
      });
      if (m) eigMalen.forEach(f => f());
      const w = m ? felderAlle().filter(([t]) => e.felder.includes(t)) : [], k = $('e-felder');
      while (k.childElementCount > w.length) k.lastChild.remove();
      w.forEach(([t, p], i) => { let d = k.children[i]; if (!d) { d = el('div'); d.innerHTML = '<h2></h2><dl></dl>'; k.append(d); } d.firstChild.textContent = t; liste(d.lastChild, p); });
      einmal('e-wahl', eigBau + JSON.stringify(e) + stand.aktionen.length + (m ? 1 : 0), () => {
        if (!eigBau) return [];
        const haken = (t, art, n) => { const i = Object.assign(el('input'), { type: 'checkbox', checked: e[art].includes(n) }); i.addEventListener('change', () => sichere('eigene', { ...eigenes.eigene, [art]: i.checked ? [...eigenes.eigene[art], n] : eigenes.eigene[art].filter(x => x !== n) })); return el('label', [i, el('span', t)], 'haken'); };
        const gr = (t, l) => l.length ? el('section', [el('h2', t), el('div', l, 'gitter')]) : null;
        return [gr('Werte', felderAlle().map(([t]) => haken(t, 'felder', t))), ...Object.entries(BEREICHE).flatMap(([, b]) => Object.entries(b).map(([t, l]) => gr(t, l.map(([n, a]) => haken(n, 'tasten', a))))), gr('Emotes', stand.aktionen.filter(a => a.startsWith('emote_')).map(a => haken(emoteName(a), 'tasten', a)))].filter(Boolean);
      });
    },
  },
  // ---- Optionen
  optionen: {
    bau(k) { k.append(Object.assign(el('div'), { id: 'o-liste' })); },
    zeichne() {
      const o = opt();
      einmal('o-liste', JSON.stringify(o) + !!stand.gemerkt + discordDa + botDa, () => {
        const haken = (t, an, f) => { const i = Object.assign(el('input'), { type: 'checkbox', checked: an }); i.addEventListener('change', () => f(i.checked)); return el('label', [i, el('span', t)], 'haken'); };
        const setz = n => w => sichere('optionen', { ...eigenes.optionen, [n]: w });
        return [groesseWahl(), aussehenWahl(), el('section', [el('h2', 'Verhalten'), el('div', [haken('Warnungen einblenden', o.warnen, setz('warnen')), haken('Warnton', o.ton, setz('ton')), haken('Warnung vorlesen, wenn das Gerät sprechen kann', o.ansage, setz('ansage')), haken('Passenden Bereich von selbst zeigen', o.folgen, setz('folgen')), haken('Ziel nach der Ankunft von selbst beenden', o.ankunft, setz('ankunft')), haken('Schiff im Cockpit bewegen', o.drehen, setz('drehen'))], 'gitter')]),
          pfeilWahl(o.pfeil === true, setz('pfeil')), anzeigeWahl(), discordWahl(), botWahl(),
          stand.gemerkt && el('section', [el('h2', 'Kennsatz'), el('p', 'Er ist verschlüsselt auf dem PC gespeichert. R.A.G.E. Hub verbindet sich nach einem Neustart von selbst.', 'leise'), knopf('Gespeicherten Kennsatz löschen', async () => { const a = await Quelle.kennsatzVergessen(); melde(a.fehler || 'Gelöscht. Nach dem nächsten Neustart gibst du ihn wieder ein.'); }, 'leicht')]),
          el('section', [el('h2', 'Sichtbare Bereiche'), el('div', Object.entries(REITER).filter(([id]) => id !== 'optionen' && id !== 'cockpit').map(([id, t]) => haken(t, !o.ausgeblendet.includes(id), an => setz('ausgeblendet')(an ? o.ausgeblendet.filter(x => x !== id) : [...o.ausgeblendet, id]))), 'gitter')]),
          el('section', [el('h2', 'Haftung'), el('p', 'R.A.G.E. Hub ist noch in der Entwicklung und kann Fehler enthalten. Du nutzt es auf eigene Verantwortung. Die Entwickler haften nicht für Schäden und Folgeschäden, etwa Datenverlust, Verluste im Spiel oder Maßnahmen gegen dein Spielkonto, soweit das Gesetz das zulässt.', 'leise')])].filter(Boolean);
      });
    },
  },
};
// ---- Live-Pfeil: ab Werk aus. Einschalten nur nach Hinweis und eigener Bestätigung, der Server prüft das ebenfalls
function pfeilWahl(an, setz) {
  if (an) return el('section', [el('h2', 'Live-Pfeil'), el('p', 'Eingeschaltet, auf deine eigene Verantwortung. Er liest eine Ecke deines Bildschirms, solange ein Ziel angesteuert wird und das Spiel vorne ist, und kurz beim Merken.', 'leise'), knopf('Live-Pfeil ausschalten', () => setz(false), 'leicht')]);
  const ja = Object.assign(el('input'), { type: 'checkbox' }), los = knopf('Live-Pfeil einschalten', () => { if (ja.checked) setz(true); }); los.disabled = true; ja.addEventListener('change', () => { los.disabled = !ja.checked; });
  return el('section', [el('h2', 'Live-Pfeil'), el('p', 'Zeigt im freien All die Richtung zum Ziel. Dafür liest R.A.G.E. Hub am PC die Anzeige „r_DisplayInfo 2“ vom Bildschirm ab. Er greift nicht auf das Spiel zu, drückt keine Tasten, speichert keine Bilder und schickt nichts ins Internet.', 'leise'),
    el('p', 'Achtung: Cloud Imperium Games (CIG) hat sich bisher nicht dazu geäußert, ob das Ablesen des Bildschirms erlaubt ist. Die Nutzungsbedingungen von Star Citizen verbieten nicht genehmigte Programme, die Informationen aus dem Spiel sammeln. Es kann sein, dass CIG den Live-Pfeil dazuzählt, bis hin zu Folgen für dein Spielkonto. Du nutzt ihn auf eigene Verantwortung. Die Entwickler von R.A.G.E. Hub übernehmen dafür keine Haftung, soweit das Gesetz das zulässt.'),
    el('label', [ja, el('span', 'Ich habe das gelesen und schalte den Live-Pfeil auf eigene Verantwortung ein')], 'haken'), los]);
}
let planArt = 'alle', planOffen = '', plaene = null, plaeneLaufen = false, nachPlan = new Map(), eigBau = false, eigMalen = [];
const hatPlan = n => eigenes.bauplan.habe.includes(n);
async function ladePlaene() {
  if (plaene || plaeneLaufen) return; plaeneLaufen = true;
  const p = await Quelle.bauplaene(); plaeneLaufen = false; plaene = { auftraege: [], ...p };
  for (const a of plaene.auftraege) for (const [n, c] of a.plaene) { if (!nachPlan.has(n)) nachPlan.set(n, []); nachPlan.get(n).push([a, c]); }
  zeichneWerkzeug();
}
function planZeile(n) {
  const b = eigenes.bauplan, l = nachPlan.get(n) || [], um = art => () => sichere('bauplan', { ...eigenes.bauplan, [art]: eigenes.bauplan[art].includes(n) ? eigenes.bauplan[art].filter(x => x !== n) : [...eigenes.bauplan[art], n] });
  const auf = knopf(n, () => { planOffen = planOffen === n ? '' : n; zeichneWerkzeug(); }, 'plan-name'); auf.setAttribute('aria-expanded', planOffen === n); auf.append(el('small', l.length === 1 ? '1 Auftrag' : l.length + ' Aufträge'));
  const z = knopf('Suche ich', um('ziel'), 'leicht'), h = knopf('Habe ich', um('habe'), 'leicht'); z.setAttribute('aria-pressed', b.ziel.includes(n)); h.setAttribute('aria-pressed', b.habe.includes(n));
  const d = el('article', [el('div', [auf, z, h], 'plan-kopf')]);
  if (planOffen === n) d.append(rezeptAnzeige(n), el('ul', l.slice(0, 40).map(([a, c]) => el('li', [el('b', a.titel), el('span', [a.von, c ? `Chance ${zahl(c)} %` : 'Chance unbekannt', a.lohn && a.lohn + ' aUEC'].filter(Boolean).join(' · ')), el('span', [a.region, a.abRuf && 'ab ' + a.abRuf, a.teilbar && 'teilbar'].filter(Boolean).join(' · '))])), 'karten'));
  return d;
}
const alleSchalter = () => new Map(Object.values(BEREICHE).flatMap(b => Object.values(b).flat()).map(s => [s[1], s]));
const emoteName = a => { for (const g of Object.values(EMOTES)) if (g[a.slice(6)]) return g[a.slice(6)]; return a.slice(6).replaceAll('_', ' '); };
const felderAlle = () => m ? Object.values(LISTEN).flatMap(f => f().filter(Boolean)) : [];
// Baut einen Teil nur neu, wenn sich sein Inhalt geändert hat
const gebaut = new Map();
function einmal(id, schluessel, f) { const k = $(id); if (gebaut.get(id) === schluessel && k.dataset.da) return; gebaut.set(id, schluessel); k.dataset.da = 1; k.replaceChildren(...f()); }

// Merkt die Stelle, an der du gerade bist. Gibt { ok, text, kurz }
async function merkeHier(w) {
  const wo = (m?.figur?.zustand?.ort?.ebenen || []).map(e => e.text).filter(Boolean).join(', '), gelesen = await leseHier(!!w.nurGenau), p = gelesen || merkStelle();
  if (w.nurGenau && !gelesen) { const t = !pfeilAn() ? 'Achtung: Dafür den Live-Pfeil unter Optionen einschalten, nichts gemerkt' : blickGrund === 'groesse' ? 'Achtung: Spiel auf 1440 Zeilen Höhe stellen, nichts gemerkt' : !sternkarte?.orte.length ? 'Achtung: Karte fehlt, nichts gemerkt' : blickGrund === 'anzeige' ? 'Achtung: r_DisplayInfo 2 einschalten, nichts gemerkt' : 'Achtung: Anzeige nicht lesbar, dreh dich etwas. Nichts gemerkt'; return { ok: false, kurz: t, text: t }; }
  if (!p && (standort?.boden || kopplung)) return { ok: false, kurz: 'Nicht gemerkt: Position unbekannt', text: !pfeilAn() ? 'Gib im Spielchat einmal /showlocation ein, dann noch einmal merken' : 'Ich konnte die Position nicht ablesen. Klick ins Spiel und schalte r_DisplayInfo 2 ein, oder gib einmal /showlocation ein' };
  const name = w.name.trim() || w.art + ' ' + zeit(Date.now()), id = neueId(), ok = await sichere('merker', [{ id, name, art: w.art, notiz: w.notiz.trim(), ort: wo, zeit: Date.now(), ...(p ? { pos: merkPunkt(p) } : {}) }, ...eigenes.merker]);
  return { ok, id, kurz: !ok ? 'Nicht gespeichert' : 'Gemerkt: ' + name + (gelesen ? '' : p ? ', nur ungefähr' : ', nur Ortsname'), text: !ok ? 'Der Merker ließ sich nicht speichern' : gelesen ? 'Gemerkt, Stelle genau abgelesen' : p ? pfeilAn() ? 'Gemerkt, aber nur nach dem letzten Standort. Die Anzeige war nicht lesbar' : 'Gemerkt nach deinem letzten Standort' : 'Gemerkt, aber nur mit Ortsnamen' };
}

let offeneSeite = '';
function zeichneWerkzeug() {
  const s = SEITEN[tab], da = stand.status === 'verbunden' || stand.status === 'still';
  zeige('werkzeug', !!s);
  if (s) { zeige('einrichten', false); zeige('cockpit', false); if (offeneSeite !== tab) { $('werkzeug').replaceChildren(); $('werkzeug').dataset.seite = offeneSeite = tab; s.bau($('werkzeug')); } s.zeichne(); }
  else { offeneSeite = ''; zeige('einrichten', !da); zeige('cockpit', da && !!m); }
  zeichneLive();
  const weg = opt().ausgeblendet; for (const id of Object.keys(REITER)) $('tab-' + id).hidden = weg.includes(id) && id !== tab;
  zeichneDesign();
}

// ---- Tastensperre: gilt für dieses Gerät. Aufheben durch eine Sekunde Halten.
let sperrUhr;
$('sperre').addEventListener('click', () => { if (!gesperrt && !$('sperre').dataset.eben) setzeSperre(true); delete $('sperre').dataset.eben; });
$('sperre').addEventListener('pointerdown', () => { if (gesperrt) sperrUhr = setTimeout(() => { $('sperre').dataset.eben = 1; setzeSperre(false); }, 1000); });
for (const e of ['pointerup', 'pointerleave', 'pointercancel']) $('sperre').addEventListener(e, () => clearTimeout(sperrUhr));
$('sperre').addEventListener('contextmenu', e => e.preventDefault());
function setzeSperre(an) { gesperrt = an; text('sperre', an ? 'Gesperrt, zum Lösen halten' : 'Tasten sperren'); $('sperre').setAttribute('aria-pressed', an); document.body.classList.toggle('gesperrt', an); }

// ---- Warnungen: nur beim Eintreten, nicht dauernd
const WARNUNG = {
  rakete: ['Rakete im Anflug', () => m.fahrzeug?.zustand?.warnung?.rakete >= 3], schild: ['Schilde unter 25 %', () => m.fahrzeug?.zustand?.strom?.schilde && m.fahrzeug.zustand.schilde?.gesamt < 0.25],
  huelle: ['Hülle unter 40 %', () => m.fahrzeug?.zustand?.huelle < 0.4], wasserstoff: ['Wasserstoff unter 15 %', () => m.fahrzeug?.zustand?.flug?.werte?.wasserstoff < 0.15],
  quantum: ['Quantumtreibstoff unter 15 %', () => m.fahrzeug?.zustand?.flug?.werte?.quantumtank < 0.15], luft: ['Sauerstoff unter 25 %', () => knapp('sauerstoff', 0.25)], leben: ['Gesundheit unter 35 %', () => knapp('gesundheit', 0.35)],
  essen: ['Du solltest essen', () => knapp('hunger', 0.2)], trinken: ['Du solltest trinken', () => knapp('durst', 0.2)],
  auftrag: ['Der Auftrag läuft in 5 Minuten ab', () => { const e = m.figur?.zustand?.auftrag?.details?.ende; return e && e > Date.now() && e - Date.now() < 300000; }],
};
const knapp = (n, g) => { const w = m.figur?.werte?.[n]; return !!w && w.max > 0 && w.wert / w.max < g; };
const aktiv = new Set(), gemeldet = new Set(); let warnUhr, klang, ersteMeldung = true;
function warne(t) {
  const o = opt(); if (!o.warnen) return;
  text('warnung', t); zeige('warnung', true); clearTimeout(warnUhr); warnUhr = setTimeout(() => zeige('warnung', false), 6000);
  if (o.ton) try { klang ??= new AudioContext(); const j = klang.currentTime; for (const [i, h] of [660, 880].entries()) { const s = klang.createOscillator(), g = klang.createGain(); s.frequency.value = h; g.gain.setValueAtTime(0.0001, j + i * 0.16); g.gain.exponentialRampToValueAtTime(0.2, j + i * 0.16 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, j + i * 0.16 + 0.15); s.connect(g).connect(klang.destination); s.start(j + i * 0.16); s.stop(j + i * 0.16 + 0.16); } } catch { /* ohne Ton */ }
  if (o.ansage && 'speechSynthesis' in window) { const s = new SpeechSynthesisUtterance(t); s.lang = 'de-DE'; speechSynthesis.speak(s); }
}
$('warnung').addEventListener('click', () => zeige('warnung', false));
addEventListener('pointerdown', () => { klang ??= new AudioContext(); if (klang.state === 'suspended') klang.resume(); }, { once: true });

// ---- Bereich folgt der Lage, falls eingeschaltet. Wechselt nur, wenn sich die Lage ändert.
let lage = '';
const lageTab = () => { const z = m.figur?.zustand, o = z?.sitzmodus; if (!m.fahrzeug?.zustand) return z?.bewegung === 3 ? '' : 'cockpit'; return { 3: 'waffen', 4: 'waffen', 5: 'waffen', 6: 'arbeit', 7: 'arbeit', 8: 'flug', 11: 'arbeit' }[o] || 'cockpit'; };

// ---- Schiff im Schildring: einfacher eigener Körper, neigt sich nach Kursänderung und Steigen. Ein Eindruck, keine Messung.
const PUNKTE = [[0, 0, 52], [-9, 5, 6], [9, 5, 6], [0, -7, 0], [-46, 0, -26], [46, 0, -26], [-12, 5, -34], [12, 5, -34], [0, -9, -34], [-46, 1, -36], [46, 1, -36]];
const FLAECHEN = [[0, 1, 3], [0, 3, 2], [0, 2, 1], [1, 4, 6], [4, 9, 6], [2, 7, 5], [5, 7, 10], [1, 6, 8, 3], [2, 3, 8, 7], [1, 2, 7, 6], [6, 7, 8]];
const polys = FLAECHEN.map(() => { const p = document.createElementNS(NS, 'polygon'); $('holo').append(p); return p; });
let kursAlt, neig = 0, nick = 0, zielNeig = 0, zielNick = 0, bildZeit = 0;
function holo(t) {
  requestAnimationFrame(holo);
  if (t - bildZeit < 45 || $('flug').hidden || $('sc').hidden || $('cockpit').hidden || document.body.classList.contains('mit-buehne')) return; bildZeit = t;
  const ruhig = !opt().drehen || matchMedia('(prefers-reduced-motion: reduce)').matches;
  neig += ((ruhig ? 0 : zielNeig) - neig) * 0.12; nick += ((ruhig ? 0 : zielNick) - nick) * 0.12;
  const r = neig, n = 0.95 + nick, cr = Math.cos(r), sr = Math.sin(r), cn = Math.cos(n), sn = Math.sin(n);
  const p = PUNKTE.map(([x, y, z]) => { const a = x * cr - y * sr, b = x * sr + y * cr; return [110 + a, 110 - (z * sn - b * cn), b * sn + z * cn]; });
  const f = FLAECHEN.map(l => { const [a, b, c] = l.map(i => p[i]), kreuz = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); return { l, tief: l.reduce((s, i) => s + p[i][2], 0) / l.length, hell: Math.min(1, 0.45 + kreuz / 2600) }; }).sort((a, b) => a.tief - b.tief);
  f.forEach((x, i) => { polys[i].setAttribute('points', x.l.map(j => p[j][0].toFixed(1) + ',' + p[j][1].toFixed(1)).join(' ')); polys[i].style.fillOpacity = x.hell; });
}
requestAnimationFrame(holo);

function beiMeldung() {
  reserveMerke(); bordMerke(); sendeAnzeige();
  for (const [id, [t, f]] of Object.entries(WARNUNG)) { const an = !!f(); if (an && !aktiv.has(id)) { aktiv.add(id); if (!ersteMeldung) warne([t, reserveZeit({ luft: 'sauerstoff', wasserstoff: 'wasserstoff', essen: 'hunger', trinken: 'durst' }[id])].filter(Boolean).join(', ')); } else if (!an) aktiv.delete(id); }
  ersteMeldung = false;
  const w = m.fahrzeug?.zustand?.flug?.werte;
  if (w) { if (kursAlt !== undefined) { const d = ((w.kurs - kursAlt + 540) % 360) - 180; zielNeig = Math.max(-0.7, Math.min(0.7, d * 0.12)); } kursAlt = w.kurs; zielNick = Math.max(-0.4, Math.min(0.4, w.steigen / Math.max(60, w.tempo) * 0.5)); }
  const l = lageTab(); if (l !== lage) { const erste = !lage; lage = l; if (l && !erste && opt().folgen && !SEITEN[tab]) waehle(l); }
}
setInterval(() => {
  for (const r of eigenes.raffinerie) if (r.ende <= Date.now() && !gemeldet.has(r.id)) { gemeldet.add(r.id); if (Date.now() - r.ende < 60000) warne('Raffinerie fertig: ' + r.ort); }
  if (['raffinerie', 'auftraege', 'logbuch'].includes(tab)) zeichneWerkzeug();
}, 1000);
Quelle.beiEigenem = w => { eigenes = { ...eigenes, ...w }; zeichneWerkzeug(); };
Quelle.beiProtokoll = l => { const neu = protokoll.length && l.length ? l.filter(e => e.zeit > protokoll.at(-1).zeit) : []; protokoll = l; for (const e of neu) if (['bauplan', 'raffinerie'].includes(e.art)) warne(e.text); zeichneWerkzeug(); };

// In der alten Tablet-App liegt oben rechts deren Schließen-Knopf, dafür Platz lassen
document.body.classList.toggle('im-fenster', window.top !== window);
// ---- Neue Fassung nach einem Neustart von R.A.G.E. Hub: Seite neu laden, aber nie mitten in einer Eingabe. Bereich, Ziel und Tastensperre bleiben.
let fassungAlt = '', ladeUhr;
const tipptGerade = () => document.activeElement?.matches('input:not([type=checkbox]), textarea, select') || [...document.querySelectorAll('form input:not([type=checkbox]):not([type=file]), form textarea')].some(i => i.value !== i.defaultValue && i.offsetParent);
function ladeNeu() { if (tipptGerade()) { ladeUhr = setTimeout(ladeNeu, 2000); return; } try { sessionStorage.setItem('neuladen', JSON.stringify({ tab, zielId, gesperrt })); } catch { /* dann ohne */ } location.reload(); }
Quelle.beiFassung = f => { if (!fassungAlt) fassungAlt = f; else if (f !== fassungAlt) { clearTimeout(ladeUhr); ladeNeu(); } };
try { const w = JSON.parse(sessionStorage.getItem('neuladen')); sessionStorage.removeItem('neuladen'); if (w) { zielId = String(w.zielId || ''); if (w.gesperrt) setzeSperre(true); if (Object.hasOwn(REITER, w.tab)) waehle(w.tab); } } catch { /* normaler Start */ }
// ---- Start, wenn alle Teile geladen sind
seite(); uhr(); setInterval(uhr, 1000); zeichneStand();
Quelle.starte(s => {
  stand = s;
  if (s.status !== 'verbunden' && s.status !== 'still') m = null;
  zeichneStand();
}, neu => { m = probiere(neu); zeichne(); });
