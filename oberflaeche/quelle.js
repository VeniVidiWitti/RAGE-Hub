// Woher die Daten kommen. Am PC ist das der kleine Server; auf dem Tablet wird nur diese Datei gegen die App getauscht.
'use strict';
const Quelle = {
  starte(beiStand, beiMeldung) {
    const q = new EventSource('/sc/daten');
    q.addEventListener('fassung', e => this.beiFassung(JSON.parse(e.data)));
    q.addEventListener('stand', e => beiStand(JSON.parse(e.data)));
    q.addEventListener('kurs', e => this.beiKurs(JSON.parse(e.data)));
    q.addEventListener('blick', e => this.beiBlick(JSON.parse(e.data)));
    q.addEventListener('meldung', e => beiMeldung(JSON.parse(e.data)));
    q.addEventListener('eigenes', e => this.beiEigenem(JSON.parse(e.data)));
    q.addEventListener('protokoll', e => this.beiProtokoll(JSON.parse(e.data)));
    q.addEventListener('standort', e => this.beiStandort(JSON.parse(e.data)));
    q.addEventListener('preise', e => this.beiPreisen(JSON.parse(e.data)));
    q.addEventListener('ziel', e => this.beiZiel(JSON.parse(e.data)));
    q.addEventListener('gemerkt', e => this.beiGemerkt(JSON.parse(e.data)));
    q.addEventListener('taste', e => this.beiTaste(JSON.parse(e.data)));
    q.addEventListener('hoeren', e => this.beiHoeren(JSON.parse(e.data)));
    q.onerror = () => beiStand({ status: 'server-weg', aktionen: [] });
  },
  beiEigenem() {}, beiProtokoll() {}, beiStandort() {}, beiHoeren() {}, beiFassung() {}, beiKurs() {}, beiBlick() {}, beiPreisen() {}, beiTaste() {}, beiGemerkt() {}, beiZiel() {},
  async bauplaene() { try { return await (await fetch('/bauplaene')).json(); } catch { return { fehler: 'Baupläne ließen sich nicht laden' }; } },
  async hole(pfad, leer) { try { return await (await fetch(pfad)).json(); } catch { return { ...leer, fehler: 'R.A.G.E. Hub am PC antwortet nicht' }; } },
  karte() { return this.hole('/karte', { orte: [], tore: [] }); },
  handel() { return this.hole('/handel', { plaetze: [], waren: [], preise: [] }); },
  logbuch() { return this.hole('/logbuch', { sitzungen: [] }); },
  flugbuch() { return this.hole('/flugbuch', { tage: {} }); },
  logbuchTabelle() { return this.sende('/logbuch-tabelle', {}); },
  werft() { return this.hole('/werft', { schiffe: [], teile: [], plaetze: {}, angebote: {} }); },
  schiff(klasse) { return this.hole('/schiff?klasse=' + encodeURIComponent(klasse), {}); },
  neueTeilPreise() { return this.sende('/teilpreise-laden', {}); },
  standort(o = {}) { return this.sende('/standort', o); },
  anzeige(o) { return this.sende('/anzeige', o); },
  blick(an) { return this.sende('/blick', { an }); },
  discordStand() { return this.hole('/discord/stand', { da: false }); },
  discordZugang(o) { return this.sende('/discord/zugang', o); },
  discordBot(o) { return this.sende('/discord/bot', o); },
  discordMerker(o) { return this.sende('/discord/merker', o); },
  discordTeilen(o) { return this.sende('/discord/teilen', o); },
  teilen(o) { return this.sende('/teilen', o); },
  neuePreise() { return this.sende('/preise-laden', {}); },
  uexStand() { return this.hole('/uex/stand', { zugang: false, bilder: [] }); },
  uexZugang(o) { return this.sende('/uex/zugang', o); },
  uexMelden(o) { return this.sende('/uex/melden', o); },
  async rezepte() { try { return await (await fetch('/rezepte')).json(); } catch { return { fehler: 'Rezepte ließen sich nicht laden', liste: [] }; } },
  async bergbau() { try { return await (await fetch('/bergbau')).json(); } catch { return { fehler: 'Bergbau-Daten ließen sich nicht laden' }; } },
  eigenes(bereich, wert) { return this.sende('/eigenes', { bereich, wert }); },
  async sende(pfad, inhalt) {
    try { return await (await fetch(pfad, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(inhalt) })).json(); }
    catch { return { fehler: 'R.A.G.E. Hub am PC antwortet nicht' }; }
  },
  kennsatzVergessen() { return this.sende('/sc/kennsatz', { vergessen: true }); },
  kennsatz(k) { return this.sende('/sc/kennsatz', { kennsatz: k }); },
  // mehr: { halten: Millisekunden } oder { sicher: true }
  aktion(name, mehr) { return this.sende('/sc/aktion', { name, ...mehr }); },
};
