// Werft: schwere Blöcke zwischen Trägern, Füllstände als Plattenpegel, riesige Zahlen. Farben kommen aus design.css.
'use strict';
DESIGNS.werft = (() => {
  const SEITEN4 = ['vorn', 'hinten', 'links', 'rechts'], ACHTUNG = '<svg class="w-acht" viewBox="0 0 44 40" aria-hidden="true"><path fill-rule="evenodd" d="M22 0 44 40H0ZM19 13v13h6V13Zm0 16v6h6v-6Z"/></svg>';
  // ---- Symbole der Hauptpunkte, einmal je Laden angehängt. Andere Designs sehen sie nicht (design-werft.css).
  const HAUPT = { cockpit: 'M16 1 30 31 16 24 2 31Z', navigation: 'M16 0C7.5 0 3 6 3 12.5 3 20 16 32 16 32s13-12 13-19.5C29 6 24.5 0 16 0Zm0 7.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z', person: 'M10 0h12v12H10ZM4 15h24v17H4Z', arbeit: 'M1 5 8 0h15l7 7v7H20v18h-8V14H1Z', handel: 'M0 2h32v8H0ZM3 13h26v18H3Zm8 4v5h10v-5Z', hangar: 'M16 2 31 11v20h-5V15H6v16H1V11ZM9 18h14v4H9ZM9 25h14v6H9Z', mehr: 'M0 3h32v6H0ZM0 13h32v6H0ZM0 23h32v6H0Z' };
  for (const [id, d] of Object.entries(HAUPT)) { const g = document.createElementNS(NS, 'g'), p = document.createElementNS(NS, 'path'); g.setAttribute('class', 's-werft'); p.setAttribute('d', d); p.setAttribute('fill-rule', 'evenodd'); g.append(p); $('haupt-' + id).firstChild.append(g); }
  const TASTENBILD = {
    v_toggle_landing_system: 'M21 0h8v14h14v8H29v6a11 11 0 1 1-8 0v-6H7v-8h14Zm4 33a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z', v_lights: 'M4 8h14c10 0 14 8 14 17s-4 17-14 17H4ZM37 9h13v6H37ZM37 22h13v6H37ZM37 35h13v6H37Z',
    v_toggle_all_doors: 'M4 2h42v46H4Zm6 6v34h12V8Zm18 0v34h12V8Z', v_toggle_all_doorlocks: 'M6 21h5v-7a14 14 0 0 1 28 0v7h5v28H6Zm12 0h14v-7a7 7 0 0 0-14 0Z', v_master_mode_cycle: 'M25 0 48 48 25 37 2 48Z',
    v_vtol_toggle: 'M21 50V20H9L25 2l16 18H29v30Z', v_power_toggle: 'M30 0 6 29h15l-4 21 27-31H28Z', v_atc_request: 'M20 0h10v20h12L25 38 8 20h12ZM2 42h46v8H2Z',
  };
  // ---- Schiff von oben, selbst gezeichnet: linke Hälfte, die rechte ist gespiegelt
  const HAELFTE = '<path class="p2" d="M128 82 102 108v22l26-10Z"/><path class="p2" d="M120 126 44 194 20 266v38l50-8 50-32Z"/><path class="p1" d="M114 140 56 192 36 252h36l42-34Z"/><path class="ph" d="M114 140 56 192l-5 15 63-52Z"/><path class="p0" d="M64 208h12v32H64ZM82 194h12v32H82Z"/>'
    + '<path class="pa" d="M20 266l9-27v63l-9 2Z"/><path class="p1" d="M52 132h9v52h-9Z"/><path class="ph" d="M50 126h13v14H50Z"/><path class="p1" d="M66 236l8-10h26l8 10v74H66Z"/><path class="ph" d="M66 236l8-10h26l8 10v10H66Z"/><path class="p0" d="M74 256h26v7H74ZM74 270h26v7H74ZM74 284h26v7H74Z"/><path class="p2" d="M70 314h34l-5 15H75Z"/><path class="pa schub" d="M77 332h20v9H77Z"/>';
  const schiffBild = kreuz => `<svg class="w-rumpf" viewBox="16 0 288 346" role="img" aria-label="Schiff von oben"><g class="t-links">${HAELFTE}</g><g class="t-rechts" transform="matrix(-1 0 0 1 320 0)">${HAELFTE}</g>`
    + '<g class="t-vorn"><path class="p1" d="M140 20l8-16h24l8 16 18 56v42h-76V76Z"/><path class="ph" d="M140 20l8-16h24l8 16 4 12h-48ZM122 76l6-18v60h-6ZM198 76l-6-18v60h6Z"/><path class="p0" d="M146 38h28l12 36-9 12h-34l-9-12Z"/><path class="pa" d="M149 44h8v36h-12l-5-7ZM171 44h-8v36h12l5-7Z"/><path class="p0" d="M136 98h48v6h-48Z"/></g>'
    + '<g class="t-mitte"><path class="p1" d="M112 124h96l6 12v80l-8 8h-92l-8-8v-80Z"/><path class="ph" d="M112 124h96l6 12H106ZM106 196h16v20l-8 8-8-8ZM214 196h-16v20l8 8 8-8Z"/><path class="p0" d="M130 146h60l8 8v50l-8 8h-60l-8-8v-50Z"/>'
    + (kreuz ? '<path class="pa" d="M152 154h16v17h17v16h-17v17h-16v-17h-17v-16h17Z"/>' : '<path class="p1" d="M160 160l19 11v18l-19 11-19-11v-18Z"/><path class="pa" d="M149 138h7v36h-7ZM164 138h7v36h-7Z"/>') + '</g>'
    + '<g class="t-hinten"><path class="p1" d="M112 230h96v50l-14 20h-68l-14-20Z"/><path class="ph" d="M112 230h96v10h-96Z"/><path class="p0" d="M130 250h60v7h-60ZM130 264h60v7h-60ZM136 278h48v7h-48Z"/><path class="p2" d="M132 304h56l-7 18h-42Z"/><path class="pa schub" d="M142 326h36v11h-36Z"/></g></svg>';

  // ---- Bausteine
  const setz = (e, t) => { if (e.w !== t) { e.w = t; e.textContent = t; } }, klasse = (e, k, an) => { an = !!an; if (e.classList.contains(k) !== an) e.classList.toggle(k, an); };
  // Schrift so groß wie möglich: höchstens max, sonst passend zur Breite. Rechnet statt zu messen
  const passe = (e, t, max, breite) => { if (e.w === t && e.g === max) return; setz(e, t); e.g = max; let n = 0; for (const c of t) n += '.,: '.includes(c) ? .26 : .49; e.style.fontSize = Math.min(max, Math.floor(breite / Math.max(n, .5))) + 'px'; };
  const block = (k, html = '') => { const e = el('section', null, k); e.innerHTML = html; return e; };
  function pegel(e) {   // e enthält .w-zahl > b + small und .w-pegel > i
    const b = e.querySelector('.w-zahl b'), s = e.querySelector('.w-zahl small'), i = e.querySelector('.w-pegel i'), hoch = i.parentNode.classList.contains('hoch'); let alt;
    return v => { const r = v == null ? null : Math.round(Math.max(0, Math.min(1, v)) * 100); if (r === alt) return; alt = r; setz(b, r == null ? '–' : String(r)); s.hidden = r == null; i.style.transform = `scale${hoch ? 'Y' : 'X'}(${(r || 0) / 100})`; };
  }
  const messer = (titel, k = '', hoch = '') => `<div class="w-messer ${k}"><span class="w-name">${titel}</span><span class="w-zahl"><b>–</b><small>%</small></span><span class="w-pegel ${hoch}"><i></i></span></div>`;
  function alarm() {
    const e = block('w-alarm', ACHTUNG + '<b role="status"></b><i class="w-blitz"></i>'), t = e.querySelector('b'); let alt = [], zuletzt = 0; e.hidden = true;
    return { e, zeige(d) {
      const g = d.gefahr, da = Object.keys(g).filter(k => g[k]), s = d.schiff, p = d.person, r = n => proz(n), schild = SEITEN4.filter(k => g[k]);
      const alleGleich = s?.schildSeiten === 1 && schild.length;
      const satz = [g.rakete && 'Rakete im Anflug', alleGleich ? 'Schild ' + r(s.schilde.vorn) : schild.length > 2 ? 'Schilde fast weg' : schild.map(k => `Schild ${k} ${r(s.schilde[k])}`).join(', '), g.huelle && 'Hülle ' + r(s.huelle), g.gesundheit && 'Gesundheit ' + r(p.gesundheit), g.sauerstoff && 'Sauerstoff ' + r(p.sauerstoff)].filter(Boolean).join(', ');
      if (e.hidden === !!da.length) e.hidden = !da.length; if (da.length) passe(t, satz, 34, e.dataset.breit ? 740 : 400);
      if (da.some(k => !alt.includes(k)) && Date.now() - zuletzt > 5000) { zuletzt = Date.now(); e.classList.remove('neu'); void e.offsetWidth; e.classList.add('neu'); } alt = da;
    } };
  }

  function cockpit(k) {
    const w = block('w-cockpit'), links = block('w-links'), mitte = block('w-mitte'), a = alarm(), ziel = block('w-ziel');
    const schiff = block('w-schiff w-block', `<div class="w-titel"><b></b><span></span></div>${messer('Schild vorn', 'quer vorn')}<div class="w-mittelteil">${messer('Schild links', 'seite links', 'hoch')}<div class="w-bild"></div>${messer('Schild rechts', 'seite rechts', 'hoch')}</div>${messer('Schild hinten', 'quer hinten')}${messer('Hülle', 'huelle')}`);
    const quantum = block('w-quantum', '<div><span></span><b></b></div><div><b></b><span></span></div>'), tempo = block('w-tempo w-block', '<b></b><div class="w-modus"><b></b><span></span></div><div class="w-einheit">Tempo<b></b></div>');
    const werte = block('w-werte', ['Höhe', 'Steigen', 'Kurs', 'G-Kraft'].map(t => `<div class="w-block"><span class="w-name">${t}</span><b>–</b>${t === 'Höhe' ? '<em></em>' : ''}</div>`).join('')), tanks = block('w-tanks w-block', messer('Wasserstoff') + messer('Quantum') + messer('Boost')), tasten = block('w-tasten w-block');
    links.append(tempo, werte, tanks); mitte.append(a.e, quantum, ziel, schiff); w.append(links, mitte, tasten); k.append(w); quantum.hidden = ziel.hidden = true;
    const q = s => schiff.querySelector(s), schild = Object.fromEntries(SEITEN4.map(n => [n, { e: q('.w-messer.' + n), setze: pegel(q('.w-messer.' + n)) }])), huelle = { e: q('.huelle'), setze: pegel(q('.huelle')) };
    const tankE = [...tanks.children], tank = tankE.map(pegel), wertE = [...werte.querySelectorAll('b')], [titel, rolle] = q('.w-titel').children, [zTempo, dModus, dEinheit] = tempo.children, [qText, qZiel, qZeit, qWeit] = quantum.querySelectorAll('span, b');
    let bild = null, tastenIds = '', tastenE = [];
    return { ziel, zeichne(d) {
      const s = d.schiff; if (!s) return; const kreis = !$('live-blick').hidden, blick = d.ziel && (kreis || d.inGefahr || !!s.quantum), eng = blick;   // Mit Blickkreis, oder wenn es in der Mitte zu voll würde, rückt das Schiff nach links
      klasse(w, 'still', d.still); klasse(w, 'gesperrt', d.gesperrt); klasse(w, 'blick', blick); klasse(w, 'band', d.ziel && !kreis); if (ziel.hidden === d.ziel) ziel.hidden = !d.ziel;
      const platz = blick ? links : mitte; if (schiff.parentNode !== platz) blick ? links.prepend(schiff) : mitte.append(schiff);
      a.zeige(d);
      const name = [s.hersteller, s.name].filter(Boolean).join(' '); passe(titel, name, eng ? 26 : 34, eng ? 250 : 370); setz(rolle, s.rolle);
      const kreuz = /apollo|cutlass red|ursa medivac|terrapin medic/i.test(s.name); if (bild !== kreuz) { bild = kreuz; q('.w-bild').innerHTML = schiffBild(kreuz); }
      klasse(schiff, 'ohne-schild', !s.schildSeiten); klasse(schiff, 'ohne-seiten', s.schildSeiten < 4); klasse(schiff, 'rundum', s.schildSeiten === 1);
      setz(schild.vorn.e.firstChild, s.schildSeiten === 1 ? 'Schild' : s.schildSeiten ? 'Schild vorn' : 'Kein Schild');
      for (const n of SEITEN4) { schild[n].setze(s.schilde[n]); klasse(schild[n].e, 'gf', d.gefahr[n]); klasse(schiff, 'g-' + n, d.gefahr[n]); }
      huelle.setze(s.huelle); klasse(huelle.e, 'gf', d.gefahr.huelle); klasse(schiff, 'g-huelle', d.gefahr.huelle);
      const schnell = s.tempo >= 1e5; passe(zTempo, zahl(schnell ? s.tempo / 1000 : s.tempo), eng ? 68 : 230, eng ? 190 : 252); setz(dEinheit.lastChild, schnell ? 'km/s' : 'm/s');
      passe(dModus.firstChild, s.gelandet ? 'Gelandet' : s.modus, eng ? 27 : 46, 96); setz(dModus.lastChild, s.gekoppelt === false ? 'entkoppelt' : '');
      const ho = hoehen(s), hb = werte.firstChild; setz(hb.firstChild, ho.titel); setz(hb.lastChild, ho.klein); klasse(hb, 'zwei', !!ho.klein);
      [ho.gross == null ? '–' : strecke(ho.gross), zahl(s.steigen).replace('-', '−') + ' m/s', s.kurs == null ? '–' : zahl(s.kurs) + '°', s.g == null ? '–' : zahl(s.g, 1) + ' g'].forEach((t, i) => passe(wertE[i], t, eng ? 36 : 48, eng ? 92 : 156));
      [s.wasserstoff, s.quantumtank, s.boost].forEach((v, i) => tank[i](v)); klasse(tankE[0], 'vs', d.vorsicht.wasserstoff); klasse(tankE[1], 'vs', d.vorsicht.quantumtank);
      const f = s.quantum; if (quantum.hidden === !!f) quantum.hidden = !f; if (f) { setz(qText, f.text + (f.ziel ? ' nach' : '')); passe(qZiel, f.ziel || '–', 44, 280); passe(qZeit, f.zeit || '–', 44, 150); setz(qWeit, f.strecke ? 'noch ' + f.strecke : ''); }
      const ids = d.tasten.map(t => t.id).join(); if (ids !== tastenIds) { tastenIds = ids; tastenE = d.tasten.map(t => { const b = el('button', null, 'w-taste'); b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 50 50" aria-hidden="true"><path fill-rule="evenodd" d="${TASTENBILD[t.id] || 'M8 8h34v34H8Z'}"/></svg><span></span><b></b>`; b.children[1].textContent = t.titel; b.addEventListener('click', () => drueckeTaste(t.id, b)); return b; }); tasten.replaceChildren(...tastenE); }
      d.tasten.forEach((t, i) => { const b = tastenE[i]; passe(b.children[2], t.text || '–', 32, 150); klasse(b, 'an', t.an); klasse(b, 'fehlt', !t.frei); if (b.disabled === t.frei) b.disabled = !t.frei; const p = String(t.an); if (b.p !== p) { b.p = p; b.setAttribute('aria-pressed', p); } });
    }, bild() {} };
  }

  function person(k) {
    const w = block('w-person'), a = alarm(); a.e.dataset.breit = 1;
    const ekg = block('w-ekg w-block', '<canvas width="846" height="302"></canvas><i class="w-stift"></i><div class="w-ekgkopf"><b>Herzschlag</b><span></span></div>'), puls = block('w-puls', '<div><span>Schläge pro Minute</span><svg viewBox="0 0 62 56" aria-hidden="true"><path d="M10 0h14l7 7 7-7h14l10 10v16L31 56 0 26V10Z"/></svg></div><b></b>');
    const unten = block('w-unten', messer('Gesundheit', 'gesund w-block') + ['Sauerstoff', 'Essen', 'Trinken'].map(t => messer(t, 'stand w-block', 'hoch').replace('<span class="w-pegel', `<span class="w-marke" hidden>${ACHTUNG}Knapp</span><span class="w-pegel`)).join('') + '<div class="w-umfeld">' + ['Körper', 'Umgebung', 'Atembare Luft', 'Strahlung'].map(t => `<div class="w-block"><span class="w-name">${t}</span><b>–</b></div>`).join('') + '</div>');
    ekg.append(a.e); w.append(ekg, puls, unten); k.append(w);
    const [cv, stift, kopf] = ekg.children, g = cv.getContext('2d'), B = cv.width, H = cv.height, NULLL = 216.5, HUB = 142, TEMPO = 169, LUECKE = 54, zPuls = puls.lastChild, herz = puls.querySelector('svg');
    const [gE, sE, eE, tE] = unten.querySelectorAll('.w-messer'), [zG, zS, zE, zT] = [gE, sE, eE, tE].map(pegel), umfeld = [...unten.querySelectorAll('.w-umfeld b')];
    const strich = farbe('akzent'), fuell = farbe('tief'), grau = farbe('leise'), leer = farbe('linie');
    let x = 0, phase = 0, py = NULLL, ppx = 0, ppy = NULLL, takt = null, stehend = '', voll = false;
    // Zeichnet nur das neue Stück. Die Phase läuft durch, deshalb springt beim Taktwechsel nichts
    function schreibe(dt) {
      const ende = x + dt * TEMPO; let schlag = false; g.clearRect(x + 7, 0, ende - x + LUECKE, H); if (!stehend && ende + LUECKE > B) g.clearRect(0, 0, ende + LUECKE - B, H);
      while (x < ende) {
        const nx = Math.min(x + .75, ende), vor = phase; let spitze = false; if (takt) { phase += (nx - x) / TEMPO * takt / 60; if (vor < .31 && phase >= .31) schlag = spitze = true; if (phase >= 1) phase %= 1; }
        const y = NULLL - (spitze ? 1 : takt ? ekgHoehe(phase) : 0) * HUB; g.globalCompositeOperation = 'destination-over'; g.fillStyle = takt ? fuell : leer; g.fillRect(Math.floor(x), y, Math.ceil(nx) - Math.floor(x), H - y);
        g.globalCompositeOperation = 'source-over'; g.strokeStyle = takt ? strich : grau; g.lineWidth = takt ? 9 : 5; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(ppx, ppy); g.lineTo(x, py); g.lineTo(nx, y); g.stroke();
        ppx = x; ppy = py; x = nx; py = y; if (x >= B) { x = 0; ppx = 0; ppy = y; break; }
      }
      return schlag;
    }
    function fuelle(runden) { g.clearRect(0, 0, B, H); x = 0; ppx = 0; ppy = py; for (let i = Math.floor(runden * B / TEMPO * 60); i > 0; i--) { if (runden <= 1 && x > B - 5) break; schreibe(1 / 60); } voll = true; }
    return { ziel: null, zeichne(d) {
      const p = d.person; if (!p) return; klasse(w, 'still', d.still); a.zeige(d); klasse(ekg, 'mit-alarm', !a.e.hidden);
      takt = p.puls; passe(zPuls, takt == null ? '–' : zahl(takt), 262, 396); klasse(puls, 'leer', takt == null); setz(kopf.lastChild, takt == null ? 'Kein Signal' : p.lage);
      zG(p.gesundheit); zS(p.sauerstoff); zE(p.essen); zT(p.trinken); klasse(gE, 'gf', d.gefahr.gesundheit); klasse(sE, 'gf', d.gefahr.sauerstoff);
      for (const [e, v] of [[eE, d.vorsicht.essen], [tE, d.vorsicht.trinken]]) { klasse(e, 'vs', v); const m = e.querySelector('.w-marke'); if (m.hidden === !!v) m.hidden = !v; }
      [p.koerper == null ? '–' : zahl(p.koerper, 1) + ' °C', p.umgebung == null ? '–' : zahl(p.umgebung) + ' °C', p.atembar == null ? '–' : p.atembar ? 'Ja' : 'Nein', p.strahlung == null ? '–' : zahl(p.strahlung, p.strahlung % 1 ? 2 : 0)].forEach((t, i) => passe(umfeld[i], t, 54, 142));
    }, bild(t, dt, d, ruhig) {
      if (ruhig || d.still) { const s = String(Math.round(takt || 0)); if (stehend !== s) { stehend = s; phase = 0; py = NULLL; fuelle(1); stift.hidden = true; } return; }
      if (stehend) { stehend = ''; stift.hidden = false; } if (!voll) fuelle(1.7);
      const schlag = schreibe(dt); stift.style.transform = `translateX(${x.toFixed(1)}px)`;
      if (schlag) herz.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)', offset: .25 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
    } };
  }
  return { cockpit, person };
})();
