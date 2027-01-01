// Design „Legendär“: Schiff und Figur als Prunkstück aus Metall über Glut, dicke abgeschrägte Platten, sehr große Zahlen.
'use strict';
DESIGNS.legendaer = (() => {
  // Symbole der Hauptleiste
  const BILDER = {
    cockpit: 'M16 2l4 11 10 9v4l-10-3-1 6h-6l-1-6-10 3v-4l10-9z', navigation: 'M16 3l11 26-11-7-11 7z', person: 'M11 3h10l2 5-3 7h-8L9 8zM4 29l2-9 7-3h6l7 3 2 9z',
    arbeit: 'M4 11C10 4 22 4 28 11l-3 1c-2-2-4-3-7-3.4V29h-4V8.600C11 9 9 10 7 12z', handel: 'M16 3l12 6-12 6L4 9zM3 12l11.500 6v11L3 23zM29 12l-11.500 6v11L29 23z', hangar: 'M16 2 31 11v20h-5V15H6v16H1V11ZM9 18h14v4H9ZM9 25h14v6H9Z', mehr: 'M4 4h10v10H4zM18 4h10v10H18zM4 18h10v10H4zM18 18h10v10H18z',
  };
  for (const [n, pfad] of Object.entries(BILDER)) $('haupt-' + n).querySelector('svg').insertAdjacentHTML('beforeend', `<g class="s-legendaer"><path d="${pfad}"/></g>`);
  const TASTENBILD = {
    v_toggle_landing_system: '<path d="M14 2h8v14h-8z"/><path class="l" d="M8 27a5 5 0 1 0 10 0a5 5 0 1 0-10 0M18 27a5 5 0 1 0 10 0a5 5 0 1 0-10 0"/>',
    v_lights: '<path d="M3 11l13-7v28L3 25z"/><path class="l" d="M21 9l12-4M21 18h13M21 27l12 4"/>', v_toggle_all_doors: '<path d="M4 3h13v30H4zM19 3h13v30H19z"/>',
    v_toggle_all_doorlocks: '<path d="M5 16h26v17H5z"/><path class="l" d="M10 16V9l4-5h8l4 5v7"/>', v_master_mode_cycle: '<path d="M18 2l5 13 11 10v4l-11-3-5 8-5-8-11 3v-4l11-10z"/>',
    v_vtol_toggle: '<path d="M18 3l11 12h-7v11h-8V15H7zM5 29h26v4H5z"/>', v_power_toggle: '<path d="M21 1L6 20h10l-3 15 17-21H19z"/>', v_atc_request: '<path d="M18 21L8 9h6V2h8v7h6z"/><path class="l" d="M3 22v10h30V22"/>',
  };
  const DREIECK = '<svg class="dreieck" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 1.5 23.5 22H.5zM10.7 8.5v7h2.6v-7zm0 8.6v2.6h2.6v-2.6z"/></svg>';
  // Metall aus den Farben des Designs
  const lauf = (id, lage, ...stufen) => `<linearGradient id="lg-${id}" ${lage}>${stufen.map(([o, f, d = 1]) => `<stop offset="${o}" style="stop-color:var(--${f});stop-opacity:${d}"/>`).join('')}</linearGradient>`;
  const METALL = '<defs>' + lauf('hell', 'x1="0" y1="0" x2="1.1" y2="1.1"', [0, 'text'], [.5, 'leise'], [1, 'linie']) + lauf('mittel', 'x1="-.25" y1="-.25" x2=".7" y2="1.2"', [0, 'leise'], [1, 'linie']) + lauf('dunkel', 'x1="-.9" y1="-.9" x2=".6" y2="1.1"', [0, 'leise'], [1, 'flaeche'])
    + lauf('tief', 'x1="0" y1="0" x2="0" y2="1"', [0, 'linie'], [1, 'flaeche']) + lauf('glas', 'x1="0" y1="0" x2="1" y2="1"', [0, 'hell'], [.35, 'akzent'], [1, 'tief']) + lauf('strahl', 'x1="0" y1="0" x2="0" y2="1"', [0, 'text'], [.18, 'hell'], [1, 'akzent', 0]) + lauf('rand', 'x1="0" y1="0" x2=".6" y2="1"', [0, 'leise'], [.5, 'linie'], [1, 'linie'])
    + ['quer" x2="1" y2="0', 'hoch" x1="0" y1="0" x2="0" y2="1'].map(l => `<linearGradient id="lg-${l}">${[[0, 'kante'], [.008, 'kante'], [.009, 'glut2'], [.5, 'glut1'], [.991, 'glut2'], [.992, 'kante'], [1, 'kante']].map(([o, f]) => `<stop offset="${o}" style="stop-color:var(--${f})"/>`).join('')}</linearGradient>`).join('') + '</defs>';
  const SCHIFF = `<path d="M84 212h32l-7 52h-18z" class="flamme" fill="url(#lg-strahl)"/><path d="M32 388h36l-8 66h-20z" class="flamme" fill="url(#lg-strahl)"/><path d="M160 146l-40 14-6 26 28 8z" fill="url(#lg-dunkel)"/><path d="M142 214L92 262 48 322l10 20 40-8 46-30z" fill="url(#lg-mittel)"/><path d="M142 214L92 262 48 322l8-2 44-46 42-32z" fill="url(#lg-hell)"/><path d="M100 274l44-32v62l-34 20z" fill="url(#lg-dunkel)" opacity=".7"/><path d="M100 104l-18 16-6 76 10 18h14z" fill="url(#lg-hell)"/><path d="M100 104l18 14 4 78-10 18h-12z" fill="url(#lg-dunkel)"/><path d="M88 130h24v8H88z" fill="#000"/><path d="M84 190h32v6H84z" fill="#000"/><path d="M50 250l-20 18-8 100 12 22h16z" fill="url(#lg-hell)"/><path d="M50 250l22 16 6 102-10 22h-18z" fill="url(#lg-dunkel)"/><path d="M34 284h32v9H34zM30 360h42v7H30z" fill="#000"/><path d="M191 26l-10 10-16 56-9 56 28 4z" fill="url(#lg-hell)"/><path d="M200 16l-9 10-7 126h16z" fill="url(#lg-mittel)"/><path d="M156 148l28 4-2 178-32 4-12-42V192z" fill="url(#lg-mittel)"/><path d="M156 148l-18 44v100l12 42-6-44v-96z" fill="url(#lg-hell)"/><path d="M184 152h16v204h-20l2-26z" fill="url(#lg-dunkel)"/><path d="M200 176l-24 8v82l24 8z" fill="url(#lg-hell)"/><path d="M200 184l-17 6v70l17 6z" fill="url(#lg-mittel)"/><path d="M150 334l30-4v44l-22 10-14-24z" fill="url(#lg-dunkel)"/><path d="M160 384l20-8v18h-16z" fill="#000"/><path d="M180 356h20v44h-20z" fill="url(#lg-mittel)"/><path d="M164 394h16l-3 34h-9z" class="flamme" fill="url(#lg-strahl)"/><path d="M150 206h22M150 276h22M168 108l17 4" stroke="#000" stroke-width="2.500" fill="none"/><path d="M200 48l-11 14-5 42 16 12z" fill="url(#lg-glas)"/><path d="M185 84h15" stroke="#000" stroke-width="3"/>`;
  const FIGUR = `<path d="M250 190l-8 46 53 12v-46z" fill="url(#lg-tief)"/><path d="M60 366l38 16 40-34 14 70-12 74-60-2-32-54z" fill="url(#lg-dunkel)"/><path d="M60 366l22 9-8 115-26-54z" fill="url(#lg-mittel)"/><path d="M80 498l58 2-4 64H88z" fill="url(#lg-mittel)"/><path d="M166 378l44 40-6 62 16 84h-46l-16-96z" fill="url(#lg-tief)"/><path d="M212 420l83 12v42l-84-8z" fill="url(#lg-mittel)"/><path d="M211 474l84 8v40l-78-6z" fill="url(#lg-dunkel)"/><path d="M218 524l77 6v34h-70z" fill="url(#lg-mittel)"/><path d="M226 270l69 16v138l-82-12-47-40 2-46 30-26z" fill="url(#lg-mittel)"/><path d="M226 270l69 16v18l-72-14-50 40-5 40-2 2 2-46 30-26z" fill="url(#lg-hell)"/><path d="M186 342l44-28 65 12v78l-74-10-38-30z" fill="url(#lg-dunkel)" opacity=".75"/><path d="M244 216l-42 24 26 30 67 16v-34z" fill="url(#lg-dunkel)"/><path d="M244 216l-42 24 8 10 40-18 45 12v-6z" fill="url(#lg-hell)"/><path d="M202 238l-76 10-54 44-16 70 42 16 42-38 56-40 24-34z" fill="url(#lg-mittel)"/><path d="M202 238l-76 10-54 44 40 6 60-28 48-8z" fill="url(#lg-hell)"/><path d="M72 292l40 6-14 80-42-16z" fill="url(#lg-dunkel)"/><path d="M126 316l60-32" stroke="#000" stroke-width="4"/><path d="M295 8l-50 8-34 38-8 54 8 48 26 40 32 16h26z" fill="url(#lg-mittel)"/><path d="M295 8l-50 8-34 38-8 54 16 4 12-34 64-6z" fill="url(#lg-hell)"/><path d="M295 8l-18 3-5 62 23-1z" fill="url(#lg-mittel)"/><path d="M203 108l16 4 10 44 18 26-10 14-26-40z" fill="url(#lg-dunkel)"/><path d="M295 80l-60 7-11 26 11 38 60 13z" fill="#000"/><path d="M295 87l-55 6-9 21 9 31 55 12z" fill="url(#lg-glas)"/><path d="M262 91l-22 2-9 21 9 31z" style="fill:var(--text)" opacity=".5"/><path d="M295 172l-34-6-6 26 14 18h26z" fill="url(#lg-tief)"/><path d="M295 182h-24M295 192h-22" style="stroke:var(--leise)" stroke-width="3"/>`;
  const HERZ = '<path style="fill:var(--akzent)" d="M335 388l-37-36v-23l15-14h13l9 9 9-9h13l15 14v23z"/><path style="fill:var(--hell)" d="M335 388l-37-36v-23l15-14h13l9 9z"/><path style="fill:var(--text)" d="M335 324v64l-20-36z"/>';

  // Kleine Helfer: nur anfassen, was sich geändert hat
  const setz = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } };
  const schalt = (e, k, an) => { if (e.classList.contains(k) !== !!an) e.classList.toggle(k, !!an); };
  const stelle = (e, name, w) => { if (e['_' + name] !== w) { e['_' + name] = w; e.style.setProperty('--' + name, w); } };
  const wertTeile = t => { const x = /^([\d.,−–-]+)\s*(.*)$/.exec(t); return x ? [x[1].replace('-', '−'), x[2]] : [t, '']; };
  const prozent = a => a == null ? ['–', ''] : [zahl(Math.max(0, Math.min(1, a)) * 100), '%'];
  const wert = (e, [a, b]) => { setz(e.firstChild, a); setz(e.lastChild, b); };
  const ZAHL = '<b><span></span><small></small></b>', barren = (titel, k = '') => `<div class="platte barren ${k}"><i class="stand"></i><i class="kante"></i><span class="titel">${titel}</span>${ZAHL}<em></em></div>`;
  function fuelle(e, anteil) { stelle(e, 'v', anteil == null ? 0 : Math.max(0, Math.min(1, anteil)).toFixed(3)); wert(e.querySelector('b'), prozent(anteil)); }
  const PRUNK = `<div class="prunk"><div class="oben"><div class="wer"><h1></h1><p></p></div><div class="wieviel"><span></span>${ZAHL}</div></div><i class="rinne"><i></i></i></div>`;
  function prunk(e, titel, unter, was, anteil, schlimm) {
    const h = e.querySelector('h1'), p = e.querySelector('p'); if (h._t !== titel) { setz(h, titel); h.className = titel.length > 34 ? 'klein' : titel.length > 17 ? 'mittel' : ''; }
    if (p._t !== unter + schlimm) { p._t = unter + schlimm; p.innerHTML = schlimm ? DREIECK : ''; p.append(unter); }
    setz(e.querySelector('.wieviel > span'), was); wert(e.querySelector('b'), prozent(anteil)); stelle(e, 'v', (anteil ?? 0).toFixed(3)); schalt(e, 'schlimm', schlimm);
  }

  function cockpit(k) {
    k.innerHTML = `<i class="saeule"></i>
      <div class="links"><div class="zeile"><span>Tempo</span><strong class="modus"></strong></div><div class="tempo">${ZAHL}</div>
        <ul class="werte">${['Höhe', 'Steigen', 'Kurs', 'G-Kraft'].map((n, i) => `<li><span>${n}</span>${ZAHL}${i ? '' : '<em></em>'}</li>`).join('')}</ul>
        <div class="tanks">${['Wasserstoff', 'Quantum', 'Boost'].map(n => barren(n)).join('')}</div></div>
      <svg class="schilde" viewBox="0 0 590 526" role="img" aria-label="Schilde rund um das Schiff">${METALL}
        <defs><clipPath id="lg-cv"><path d="M71 2H519L577 60 499 90H91L13 60z"/></clipPath><clipPath id="lg-ch"><path d="M91 434H499L577 464 519 522H71L13 464z"/></clipPath><clipPath id="lg-cl"><path d="M2 76L104 115V409L2 448z"/></clipPath><clipPath id="lg-cr"><path d="M588 76L486 115V409L588 448z"/></clipPath></defs>
        ${[['vorn', 'v', 'M70 0H520L580 60.500 499.500 92H90.500L10 60.500z', 'x="10" y="2" width="570" height="88"', 'quer', 64], ['hinten', 'h', 'M90.500 432H499.500L580 463.500 520 524H70L10 463.500z', 'x="10" y="434" width="570" height="88"', 'quer', 496],
          ['links', 'l', 'M0 73L106 113.500V410.500L0 451z', 'x="0" y="74" width="106" height="376"', 'hoch', 53], ['rechts', 'r', 'M590 73L484 113.500V410.500L590 451z', 'x="484" y="74" width="106" height="376"', 'hoch', 537]].map(([n, c, form, kasten, art, m]) =>
          `<g class="seite" data-s="${n}"><path class="form" d="${form}"/><g clip-path="url(#lg-c${c})"><rect class="innen" ${kasten}/><rect class="fuell ${art}" ${kasten} fill="url(#lg-${art})"/></g>${art === 'quer' ? `<text x="295" y="${m}"><tspan class="warn">▲ </tspan><tspan class="lb"></tspan><tspan class="zl" dx="14"></tspan><tspan class="pz"> %</tspan></text>` : `<text class="lb" x="${m}" y="240"></text><text x="${m}" y="290"><tspan class="zl"></tspan><tspan class="pz"> %</tspan></text>`}</g>`).join('')}
        <g transform="translate(119 92) scale(.88 .8)"><g id="lg-halb">${SCHIFF}</g><g class="schatten"><use href="#lg-halb" transform="matrix(-1 0 0 1 400 0)"/></g></g></svg>
      ${PRUNK}
      <div class="platte ziel"></div>
      <div class="rechts"><div class="platte voll quantum" hidden><p class="was"></p><p class="nach"></p><p class="zeit"></p><p class="rest"></p></div><div class="tasten"></div></div>`;
    const q = s => k.querySelector(s), qa = s => [...k.querySelectorAll(s)], werte = qa('.werte b'), tanks = qa('.tanks .barren'), tempo = q('.tempo b'), ziel = q('.ziel'), quant = q('.quantum'), seiten = Object.fromEntries(qa('.seite').map(g => [g.dataset.s, g])), knoepfe = {};
    function tasten(liste) {
      for (const t of liste) {
        let b = knoepfe[t.id]; if (!b) { b = knoepfe[t.id] = el('button', null, 'platte taste'); b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true">${TASTENBILD[t.id] || ''}</svg><span></span><em></em>`; b.children[1].textContent = t.titel; b.addEventListener('click', () => drueckeTaste(t.id, b)); q('.tasten').append(b); }
        setz(b.lastChild, t.text); schalt(b, 'an', t.an); schalt(b, 'lang', t.titel.length > 12 || t.text.length > 12); if (b.disabled === t.frei) b.disabled = !t.frei;
      }
    }
    function schild(n, anteil, zahlen, gefahr) {
      const g = seiten[n], allein = zahlen === 1, da = zahlen > 1 ? anteil != null || zahlen === 4 : n === 'vorn', lb = g.querySelector('.lb'), quer = n === 'vorn' || n === 'hinten';
      setz(lb, !da ? '' : !zahlen ? 'Keine Schilde' : allein ? 'Schild ringsum' : quer ? 'Schild ' + n : n); setz(g.querySelector('.zl'), !da || !zahlen ? '' : prozent(anteil)[0]); setz(g.querySelector('.pz'), da && zahlen && anteil != null ? ' %' : '');
      stelle(g, 'v', (anteil ?? 0).toFixed(3)); schalt(g, 'schlimm', gefahr); schalt(g, 'leer', zahlen < 4 && !da && !allein);
    }
    return {
      ziel,
      zeichne(d) {
        const s = d.schiff; if (!s) return; const t = Math.abs(s.tempo) >= 1e5 ? [zahl(s.tempo / 1000), 'km/s'] : [zahl(s.tempo), 'm/s'], breit = [...t[0]].reduce((a, z) => a + (z === '.' ? .2 : .427), 0);
        wert(tempo, t); stelle(tempo, 'g', Math.min(164, Math.floor((t[1] === 'm/s' ? 214 : 200) / breit)) + 'px');
        setz(q('.modus'), [s.gelandet ? 'Gelandet' : s.modus, s.gekoppelt === false && 'entkoppelt'].filter(Boolean).join(', '));
        const ho = hoehen(s), hz = q('.werte li'); setz(hz.firstChild, ho.titel); setz(hz.lastChild, ho.klein); wert(werte[0], ho.gross == null ? ['–', ''] : wertTeile(strecke(ho.gross))); wert(werte[1], [zahl(s.steigen).replace('-', '−'), 'm/s']); wert(werte[2], [s.kurs == null ? '–' : zahl(s.kurs) + '°', '']); wert(werte[3], [s.g == null ? '–' : zahl(s.g, 1), '']);
        [s.wasserstoff, s.quantumtank, s.boost].forEach((a, i) => fuelle(tanks[i], a)); schalt(tanks[0], 'knapp', d.vorsicht.wasserstoff); schalt(tanks[1], 'knapp', d.vorsicht.quantumtank);
        for (const n in seiten) schild(n, s.schilde[n], s.schildSeiten, d.gefahr[n]);
        prunk(q('.prunk'), s.name, d.gefahr.huelle ? 'Hülle beschädigt' : [s.hersteller, s.rolle].filter(Boolean).join(', '), 'Hülle', s.huelle, d.gefahr.huelle);
        const x = s.quantum; if (quant.hidden === !!x) quant.hidden = !x; if (x) { setz(q('.was'), x.text); setz(q('.nach'), x.ziel); setz(q('.zeit'), x.zeit); setz(q('.rest'), x.strecke && 'noch ' + x.strecke); }
        const blick = d.ziel && !$('live-blick').hidden; schalt(k, 'z-blick', blick); schalt(k, 'z-band', d.ziel && !blick); schalt(k, 'im-sprung', !!x); schalt(k, 'still', d.still); schalt(k, 'zu', d.gesperrt); schalt(ziel, 'bremsen', d.ziel && $('live').classList.contains('bremsen'));
        tasten(d.tasten);
      },
    };
  }

  // EKG in echter Zeit: kleine Welle, scharfe Spitze, runde Welle. t in Sekunden um die Spitze, rr ist der Abstand zweier Schläge
  const BREIT = 600, HOCH = 190, SCHRITT = 2, WEG = 150, MENGE = BREIT / SCHRITT + 2, glocke = (t, m, s) => Math.exp(-((t - m) ** 2) / (2 * s * s));
  const welle = (t, rr) => { const k = Math.sqrt(Math.min(1, rr / .83)); return .13 * glocke(t, -.17 * k, .024 * k) - .1 * glocke(t, -.03, .009) + glocke(t, 0, .0115) - .24 * glocke(t, .032, .011) + .27 * glocke(t, .29 * k, .05 * k); };

  function person(k) {
    k.innerHTML = `<i class="saeule"></i>
      <svg class="figur" viewBox="0 0 590 564" role="img" aria-label="Deine Figur im Anzug">${METALL}<g id="lg-mann">${FIGUR}</g><g class="schatten"><use href="#lg-mann" transform="matrix(-1 0 0 1 590 0)"/></g></svg>
      <i class="herzglut"></i><svg class="herz" viewBox="295 311 80 80" aria-hidden="true">${HERZ}</svg><canvas class="ekg" width="${BREIT}" height="${HOCH}"></canvas>
      ${PRUNK}
      <div class="links"><div class="zeile"><span>Puls, Schläge/min</span><strong class="lage"></strong></div><div class="puls"></div>
        <ul class="werte">${['Körper', 'Umgebung', 'Atembare Luft', 'Strahlung'].map(n => `<li><span>${n}</span>${ZAHL}</li>`).join('')}</ul></div>
      <div class="rechts">${['Sauerstoff', 'Essen', 'Trinken'].map(n => barren(n, 'vorrat')).join('')}</div>`;
    const q = s => k.querySelector(s), werte = [...k.querySelectorAll('.werte b')], vorrat = [...k.querySelectorAll('.vorrat')], pulsE = q('.puls'), lage = q('.lage'), herz = q('.herz'), glut = q('.herzglut'), cx = q('.ekg').getContext('2d');
    const buf = new Float32Array(MENGE), rgb = farbe('a-rgb'), strich = cx.createLinearGradient(0, 0, BREIT, 0); [[0, `rgb(${rgb} / 0)`], [.16, `rgb(${rgb} / .75)`], [.6, farbe('akzent')], [.9, farbe('text')], [1, farbe('text')]].forEach(a => strich.addColorStop(...a));
    let kopf = 0, phase = 0, rest = 0, voll = false, stehend = '', puls = null;
    const schreib = () => { let schlug = false, h = 0; if (puls) { const vor = phase, rr = 60 / puls; phase += SCHRITT / WEG / rr; schlug = vor < .4 && phase >= .4; if (phase >= 1) phase -= 1; const t = (phase - .4) * rr; h = welle(t, rr) + welle(t + rr, rr) + welle(t - rr, rr); } buf[kopf] = h; kopf = (kopf + 1) % MENGE; return schlug; };
    function male() {
      cx.clearRect(0, 0, BREIT, HOCH); cx.beginPath(); const ab = rest * WEG; for (let i = 0; i < MENGE; i++) { const x = BREIT - (MENGE - 1 - i) * SCHRITT - ab, y = 140 - buf[(kopf + i) % MENGE] * 122; if (i) cx.lineTo(x, y); else cx.moveTo(x, y); }
      cx.lineJoin = 'round'; cx.strokeStyle = puls ? strich : farbe('leise'); if (puls) { cx.globalAlpha = .24; cx.lineWidth = 13; cx.stroke(); cx.globalAlpha = 1; } cx.lineWidth = puls ? 4.5 : 3; cx.stroke();
    }
    function poche() {
      const dauer = Math.min(520, 48000 / puls), bild = (a, b) => [{ transform: 'scale(1)', opacity: a }, { transform: `scale(${b})`, opacity: 1, offset: .18 }, { transform: 'scale(1)', opacity: a }];
      herz.animate(bild(1, 1.2), { duration: dauer, easing: 'ease-out' }); glut.animate(bild(.6, 1.12), { duration: dauer, easing: 'ease-out' });
    }
    return {
      ziel: null,
      zeichne(d) {
        const p = d.person; if (!p) return; puls = p.puls; const hoch = puls >= 130; setz(pulsE, puls == null ? '–' : zahl(puls)); schalt(k, 'hoch', hoch); schalt(k, 'stumm', puls == null); schalt(k, 'still', d.still);
        const l = puls == null ? 'Kein Signal' : hoch ? 'Puls hoch' : ''; if (lage._t !== l) { lage._t = l; lage.innerHTML = hoch ? DREIECK : ''; lage.append(l); }
        wert(werte[0], p.koerper == null ? ['–', ''] : [zahl(p.koerper, 1).replace('-', '−'), '°C']); wert(werte[1], p.umgebung == null ? ['–', ''] : [zahl(p.umgebung).replace('-', '−'), '°C']); wert(werte[2], [p.atembar == null ? '–' : p.atembar ? 'ja' : 'nein', '']); wert(werte[3], [p.strahlung == null ? '–' : zahl(p.strahlung, p.strahlung % 1 ? 2 : 0), '']);
        [['sauerstoff', d.gefahr.sauerstoff], ['essen', false], ['trinken', false]].forEach(([n, rot], i) => { const e = vorrat[i], gelb = !!d.vorsicht[n], w = rot ? 'zu wenig' : gelb ? 'knapp' : ''; fuelle(e, p[n]); schalt(e, 'schlimm', rot); schalt(e, 'knapp', gelb); const m = e.lastChild; if (m._t !== w) { m._t = w; m.innerHTML = w ? DREIECK : ''; m.append(w); } });
        prunk(q('.prunk'), 'Gesundheit', d.gefahr.gesundheit ? 'Schwer verletzt' : [p.name, p.lage].filter(Boolean).join(', '), '', p.gesundheit, d.gefahr.gesundheit);
      },
      bild(t, dt, d, ruhig) {
        if (!voll) { voll = true; for (let i = 0; i < MENGE; i++) schreib(); }
        if (ruhig) { const s = String(puls); if (stehend !== s) { stehend = s; rest = 0; phase = 0; for (let i = 0; i < MENGE; i++) schreib(); male(); } return; }
        rest += dt; let schlug = false; while (rest >= SCHRITT / WEG) { rest -= SCHRITT / WEG; schlug = schreib() || schlug; } male(); if (schlug && puls) poche();
      },
    };
  }
  return { cockpit, person };
})();
