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
module.exports = { gueltig, baue, sende };
