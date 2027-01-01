// Meldet Preise an UEX, normalerweise als Test (is_production 0). Echt nur mit echt UND sicher (Nachfrage bestätigt) und nie ohne Bild.
// Hier kommt nur hinein, was du selbst abtippst, und dein Bild. Daten aus der Star-Citizen-Schnittstelle dürfen nicht nach außen.
'use strict';
const ZIEL = 'https://api.uexcorp.uk/2.0/data_submit', MAX_BILD = 10 * 1024 * 1024;
const TEXT = {
  no_api_found: 'UEX kennt das Zugangstoken nicht', missing_secret_key: 'UEX vermisst den geheimen Schlüssel', invalid_secret_key: 'Der geheime Schlüssel stimmt nicht', not_allowed: 'UEX lehnt die Anmeldung ab. Prüfe Token und Schlüssel',
  user_not_found: 'UEX findet dein Konto nicht als Melder', user_not_allowed: 'Dein UEX-Konto darf noch keine Preise melden. Du musst dort zuerst als Datarunner eingetragen sein', user_disabled: 'Dein UEX-Konto ist für Meldungen gesperrt',
  screenshot_required: 'UEX verlangt ein Bild vom Terminal', screenshot_length_exceeds_limit: 'Das Bild ist UEX zu groß', image_upload_error: 'UEX konnte das Bild nicht verarbeiten', image_storage_error: 'UEX konnte das Bild nicht speichern',
  duplicated_report: 'Das hast du in den letzten 5 Minuten schon gemeldet. Waren davor in der Liste können gespeichert sein', too_many_reports: 'Zu viele Meldungen in kurzer Zeit', requests_limit_reached: 'Zu viele Anfragen, warte etwas', terminal_not_found: 'UEX kennt dieses Terminal nicht', not_allowed_player_terminal: 'Dieses Terminal gehört einem Spieler', service_unavailable: 'UEX ist gerade nicht erreichbar',
};
const zugangGueltig = t => typeof t === 'string' && /^[\x21-\x7e]{8,300}$/.test(t);
const zahl = (x, max) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max;
// Prüft die Eingabe und baut daraus genau das, was gesendet wird. Unbekannte Felder fallen weg.
function baue(o, markt) {
  const nein = t => { throw new Error(t); };
  if (!markt.plaetze.some(p => p.id === o.terminal)) nein('Wähle ein Terminal');
  if (!Array.isArray(o.zeilen) || !o.zeilen.length || o.zeilen.length > 200) nein('Es ist keine Ware ausgewählt');
  const da = new Set(), prices = o.zeilen.map(z => {
    const w = markt.waren.find(x => Number.isInteger(x.id) && x.id === z?.ware); if (!w) nein('Eine Ware ist unbekannt');
    if (z.art !== 'buy' && z.art !== 'sell') nein('Kauf oder Verkauf fehlt'); const s = w.id + z.art; if (da.has(s)) nein(w.name + ' steht doppelt da'); da.add(s);
    if (z.fehlt === true) return { id_commodity: w.id, is_missing: 1 };
    if (!zahl(z.preis, 1e8) || !z.preis) nein('Der Preis fehlt bei ' + w.name);
    const p = { id_commodity: w.id, ['price_' + z.art]: z.preis, is_missing: 0 };
    if (z.menge != null) { if (!zahl(z.menge, 1e7) || !Number.isInteger(z.menge)) nein('Die Menge stimmt nicht bei ' + w.name); p['scu_' + z.art] = z.menge; }
    if (z.lager != null) { if (!Number.isInteger(z.lager) || z.lager < 1 || z.lager > 7) nein('Der Lagerstand stimmt nicht bei ' + w.name); p['status_' + z.art] = z.lager; }
    return p;
  });
  const r = { id_terminal: o.terminal, type: 'commodity', is_production: o.echt === true ? 1 : 0, prices };
  if (o.notiz != null && typeof o.notiz !== 'string') nein('Die Notiz ist unlesbar');
  if (o.notiz?.trim()) r.details = o.notiz.trim().slice(0, 300);
  if (o.bild) { if (typeof o.bild !== 'string' || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(o.bild)) nein('Das Bild ist unlesbar'); if (o.bild.length > MAX_BILD) nein('Das Bild ist größer als 10 MB'); r.screenshot = o.bild; }
  if (r.is_production) { if (o.sicher !== true) nein('Bitte bestätigen'); if (!r.screenshot) nein('Echte Meldungen gehen nur mit Bild vom Terminal'); }
  return r;
}
async function sende(meldung, zugang, ziel = ZIEL) {
  const unklar = meldung.is_production ? '. Unklar, ob die Meldung ankam. Sieh erst bei UEX nach, bevor du sie noch einmal schickst' : '';
  let a; try { a = await fetch(ziel, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000), headers: { 'content-type': 'application/json', authorization: 'Bearer ' + zugang.token, 'secret-key': zugang.schluessel, 'user-agent': 'rage-hub' }, body: JSON.stringify(meldung) }); }
  catch (e) { throw new Error(e.name === 'TimeoutError' ? 'UEX hat nicht rechtzeitig geantwortet' + unklar : 'UEX ist nicht erreichbar' + unklar); }
  let j; try { j = JSON.parse(await a.text()); } catch { throw new Error('UEX antwortet unlesbar (' + a.status + ')' + unklar); }
  if (a.ok && j?.status === 'ok') return { ok: true };
  const s = String(j?.status || a.status).replace(/[^\w ]/g, '').slice(0, 60); throw new Error(TEXT[s] || 'UEX lehnt die Meldung ab: ' + s);
}
module.exports = { baue, sende, zugangGueltig, MAX_BILD };
