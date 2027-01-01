// Merker in den eigenen Discord stellen, über einen Webhook, den du dort selbst anlegst. Nur auf Knopfdruck, ein Merker je Druck.
// Die Adresse ist geheim wie ein Kennwort: Sie liegt verschlüsselt auf diesem PC (Tresor) und wird nie angezeigt oder zurückgegeben.
'use strict';
const ADRESSE = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{15,25}\/[\w-]{40,100}$/;
const gueltig = t => typeof t === 'string' && ADRESSE.test(t);
// Zeichen, die Discord als Gestaltung liest, und Erwähnungen entschärfen
const schlicht = (t, n) => String(t ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, n).replace(/([\\*_~`|>\[\]()#])/g, '\\$1');
function baue(o) {
  const titel = schlicht(o.titel, 160), text = schlicht(o.text, 900), notiz = schlicht(o.notiz, 120); if (!titel) throw new Error('Der Merker hat keinen Namen');
  const code = /^COS1-[\w-]{10,2500}$/.test(o.code) ? o.code : '';
  return { embeds: [{ title: titel, color: 0xff8000, description: [notiz && `**${notiz}**`, text, code && 'Code für R.A.G.E. Hub:\n```\n' + code + '\n```'].filter(Boolean).join('\n\n') }], allowed_mentions: { parse: [] } };
}
async function sende(adresse, o) {
  const inhalt = baue(o); let a; try { a = await fetch(adresse + '?wait=true', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(inhalt), redirect: 'error', signal: AbortSignal.timeout(10000) }); } catch { throw new Error('Discord ist gerade nicht erreichbar. Schau dort nach, bevor du noch einmal teilst'); }
  await a.body?.cancel(); if (a.ok) return { ok: true }; throw new Error(a.status === 401 || a.status === 404 ? 'Discord kennt diesen Webhook nicht mehr. Trag unter Optionen einen neuen ein' : a.status === 429 ? 'Zu viel auf einmal, warte kurz' : `Discord hat abgelehnt (${a.status})`);
}
// Lesen: Ein Webhook kann nur schreiben, deshalb liest ein eigener Bot. Er holt nur die Nachrichten des Kanals, in den der Webhook schreibt.
// Weiter geht davon nur, was ein Merker-Code ist, mit Absendername und Uhrzeit. Der übrige Text der Nachrichten wird verworfen.
const API = 'https://discord.com/api/v10', BOT = /^[\w-]{20,40}\.[\w-]{5,10}\.[\w-]{25,60}$/, CODE = /(?<![\w-])(?:COS1-[0-9a-z]{7}[\w-]{8,3500}|PNAV-[\w-]{8,3500})/g, SEITEN = 10;
const botNummer = t => { const n = Buffer.from(String(t).split('.')[0], 'base64url').toString('latin1'); return /^\d{15,25}$/.test(n) ? n : ''; };
const botGueltig = t => typeof t === 'string' && BOT.test(t) && !!botNummer(t);
// Einladung mit genau zwei Rechten: Kanal ansehen und Nachrichtenverlauf lesen
const einladung = (bot, server) => `https://discord.com/oauth2/authorize?client_id=${botNummer(bot)}&scope=bot&permissions=66560` + (/^\d{15,25}$/.test(server || '') ? '&guild_id=' + server : '');
const fehlerMit = (text, art) => Object.assign(new Error(text), { art });
async function hole(url, bot, rest = 3) {
  let a; try { a = await fetch(url, { headers: { 'user-agent': 'DiscordBot (https://localhost, 1)', ...(bot ? { authorization: 'Bot ' + bot } : {}) }, redirect: 'error', signal: AbortSignal.timeout(10000) }); } catch { throw fehlerMit('Discord ist gerade nicht erreichbar'); }
  if (a.status === 429 && rest > 0) { const w = (await a.json().catch(() => ({}))).retry_after; if (w >= 0 && w <= 5) { await new Promise(r => setTimeout(r, w * 1000 + 50)); return hole(url, bot, rest - 1); } throw fehlerMit('Zu viele Abfragen auf einmal, warte kurz'); }
  if (a.ok) return a.json().catch(() => { throw fehlerMit('Discord hat unlesbar geantwortet'); }); await a.body?.cancel();
  if (!bot) throw fehlerMit(a.status === 401 || a.status === 404 ? 'Discord kennt diesen Webhook nicht mehr. Trag unter Optionen einen neuen ein' : `Discord hat abgelehnt (${a.status})`);
  throw a.status === 401 ? fehlerMit('Discord kennt diesen Bot-Schlüssel nicht. Trag unter Optionen den aktuellen ein', 'schluessel') : a.status === 403 || a.status === 404 ? fehlerMit('Der Bot darf den Kanal noch nicht lesen', 'recht') : fehlerMit(a.status === 429 ? 'Zu viele Abfragen auf einmal, warte kurz' : `Discord hat abgelehnt (${a.status})`);
}
// In welchen Kanal und Server der Webhook schreibt
async function kanalVon(adresse, api = API) { const [, id, wort] = adresse.match(/webhooks\/(\d+)\/([\w-]+)$/), k = await hole(`${api}/webhooks/${id}/${wort}`); if (!/^\d{15,25}$/.test(k.channel_id)) throw fehlerMit('Der Webhook nennt keinen Kanal'); return { kanal: k.channel_id, server: k.guild_id || '' }; }
function kurz(n) {
  const e = Array.isArray(n.embeds) ? n.embeds : [], t = [n.content, ...e.flatMap(x => [x?.title, x?.description])].filter(x => typeof x === 'string').join('\n');
  return { id: String(n.id), zeit: Date.parse(n.timestamp) || 0, von: String(n.author?.global_name || n.author?.username || '').slice(0, 40), codes: [...new Set(t.match(CODE) || [])].slice(0, 10), leer: !n.type && !t && !n.attachments?.length };
}
// Neueste zuerst. alt: das vorige Ergebnis, dann reicht meist eine Abfrage. Höchstens die letzten 1000 Nachrichten
async function lies(bot, kanal, alt = null, api = API) {
  const l = []; let vor = '';
  for (let s = 0; s < SEITEN; s++) {
    const p = await hole(`${api}/channels/${kanal}/messages?limit=100${vor && '&before=' + vor}`, bot); if (!Array.isArray(p)) throw fehlerMit('Discord hat unlesbar geantwortet');
    l.push(...p.map(kurz)); if (p.length < 100) return { liste: l, mehr: false }; vor = l.at(-1).id;
    const i = alt ? alt.liste.findIndex(x => x.id === vor) : -1; if (i >= 0) { const g = l.concat(alt.liste.slice(i + 1)); return { liste: g.slice(0, SEITEN * 100), mehr: alt.mehr || g.length > SEITEN * 100 }; }
  }
  return { liste: l, mehr: true };
}
// Ohne die Freigabe „Message Content Intent“ liefert Discord alle Nachrichten leer
const merkerAus = e => { const da = new Set(); return { merker: e.liste.flatMap(n => n.codes.filter(c => !da.has(c) && da.add(c)).map(code => ({ code, zeit: n.zeit, von: n.von }))), mehr: e.mehr, stumm: e.liste.some(n => n.leer) && !e.liste.some(n => n.codes.length) }; };
module.exports = { gueltig, baue, sende, botGueltig, botNummer, einladung, kanalVon, lies, merkerAus };
