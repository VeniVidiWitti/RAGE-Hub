// Design „Reaktor“: ein großer Ring über die ganze Höhe. Außen Kurs und Tempo oder Puls, innen Schiff, Zielführung oder Herzschlag.
'use strict';
DESIGNS.reaktor = (() => {
  // ---- Zeichen der sechs Hauptpunkte, sichtbar nur in diesem Design
  const ZEICHEN = { cockpit: 'M12 2l3 9 7 5v3l-7-2v3l2 2H7l2-2v-3l-7 2v-3l7-5z', navigation: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M16 8l-2.5 5.5L8 16l2.5-5.5z', person: 'M12 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 21c0-5 3-7 8-7s8 2 8 7', arbeit: 'M14 7l3-4 4 4-4 3h-2l-9 11-3-3L14 9z', handel: 'M12 3l9 4.5v9L12 21l-9-4.5v-9zM3 7.5l9 4.5 9-4.5M12 12v9', hangar: 'M3 21V9l9-6 9 6v12M7 21v-8h10v8M7 17h10', mehr: 'M4 6h16M4 12h16M4 18h16' };
  const NS = 'http://www.w3.org/2000/svg', svg = (html, klasse, box) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', box); s.setAttribute('class', klasse); s.setAttribute('aria-hidden', 'true'); s.innerHTML = html; return s; };
  for (const [g, d] of Object.entries(ZEICHEN)) { const e = document.createElementNS(NS, 'g'); e.setAttribute('class', 's-reaktor'); e.innerHTML = `<path transform="scale(1.333)" d="${d}"/>`; $('haupt-' + g).firstChild.append(e); }

  const T_ZEICHEN = { v_atc_request: 'M12 2v10M8 8l4 4 4-4M3 17h18M6 21h12', v_toggle_landing_system: 'M12 2v9M7 7l5 4 5-4M12 13a4 4 0 1 0 0 8a4 4 0 1 0 0-8', v_master_mode_cycle: 'M4 17a9 9 0 1 1 16 0M12 14l5-5M12 14h.01', v_vtol_toggle: 'M7 21V5M3 9l4-4 4 4M17 21V5M13 9l4-4 4 4', v_lights: 'M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 4H9c0-2 0-3-1-4z', v_toggle_all_doors: 'M5 21V3h14v18M3 21h18M12 3v18M9 12h.01M15 12h.01', v_toggle_all_doorlocks: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2', v_power_toggle: 'M13 2L5 14h6l-1 8 9-13h-7z' };
  const DREIECK = '<svg class="rk-dreieck" viewBox="0 0 24 22" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 0L24 22H0ZM10.7 7h2.6v8h-2.6zM10.7 16.5h2.6v2.6h-2.6z"/></svg>';
  const SEITEN_N = { vorn: 0, rechts: 90, hinten: 180, links: 270 };
  const pol = (r, g) => { const a = (g - 90) * Math.PI / 180; return [(r * Math.cos(a)).toFixed(2), (r * Math.sin(a)).toFixed(2)]; };
  const kurve = (r, a, b) => b - a >= 360 ? `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}` : `M${pol(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pol(r, b)}`;
  const rgb = n => { const h = farbe(n).replace('#', ''), v = h.length === 3 ? [...h].map(c => c + c).join('') : h; return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16)); };
  const misch = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t)), css = f => `rgb(${f})`;
  const setz = (e, t) => { if (e.rkText !== t) { e.rkText = t; e.textContent = t; } }, klasse = (e, k, an) => { if (e.classList.contains(k) !== !!an) e.classList.toggle(k, !!an); };
  const teil = (k, art, kl, inhalt) => { const e = el(art, inhalt, kl); k.append(e); return e; };
  const prozZahl = v => v == null ? '–' : zahl(Math.max(0, Math.min(1, v)) * 100);

  // ---- Großer Ring: Fassung, glühendes Band über 270 Grad, Zeiger mit heißer Spitze
  // Beim Bewegen wird nur das Stück zwischen altem und neuem Wert nachgemalt, der Zeiger wird nur gedreht.
  function ringBau(k) {
    teil(k, 'div', 'rk-schein rk-glut'); teil(k, 'div', 'rk-fassung');
  }
  function bandBau(k) {
    const D = Math.min(1.5, Math.max(1, devicePixelRatio || 1)), c = teil(k, 'canvas', 'rk-band rk-glut'), x = c.getContext('2d'); c.width = c.height = 680 * D; x.setTransform(D, 0, 0, D, 340 * D, 340 * D);
    const S = [0, 0, 0], tief = rgb('tief'), dunkel = rgb('dunkel'), akz = rgb('akzent'), hell = rgb('hell'), text = rgb('text'), glut = misch(tief, S, .25);
    const stufe = t => t < .2 ? misch(glut, dunkel, t / .2) : t < .5 ? misch(dunkel, akz, (t - .2) / .3) : misch(akz, hell, Math.max(0, t - .7) * 1.6), W = g => (g - 225) * Math.PI / 180;
    const male = (von, bis, an) => { for (let i = von; i < bis; i++) { const g = x.createRadialGradient(0, 0, 230, 0, 0, 340), f = stufe(i / 270), p = (r, q) => g.addColorStop((r - 230) / 110, css(q));
      if (an) { p(230, S); p(270, misch(S, f, .07)); p(303, misch(S, f, .32)); p(304, f); p(330, f); p(331, misch(f, text, .38)); p(334, misch(f, text, .38)); p(335, f); p(337, f); p(338, S); }
      else { const r = misch(S, tief, .42); p(230, S); p(303, S); p(304, r); p(305, misch(S, tief, .16)); p(335, misch(S, tief, .16)); p(336, r); p(337, r); p(338, S); }
      x.strokeStyle = g; x.lineWidth = 110; x.beginPath(); x.arc(0, 0, 285, W(i), W(Math.min(270, i + 1.5))); x.stroke(); } };
    male(0, 270, false);
    const z = teil(k, 'canvas', 'rk-zeiger rk-glut'), y = z.getContext('2d'); z.width = 200 * D; z.height = 120 * D; y.setTransform(D, 0, 0, D, 170 * D, 350 * D);
    for (let i = 0; i < 26; i++) { const t = i / 26; y.strokeStyle = `rgba(${hell},${(t * t * .8).toFixed(3)})`; y.lineWidth = 32; y.beginPath(); y.arc(0, 0, 320.5, (-90 - 26 + i) * Math.PI / 180, (-90 - 26 + i + 1.05) * Math.PI / 180); y.stroke(); }
    const nadel = teil(k, 'div', 'rk-nadel-gross rk-glut');
    let gemalt = 0, ist = null, soll = 0, gedreht = null;
    return { stell(anteil) { soll = 270 * Math.max(0, Math.min(1, anteil)); if (ist == null) ist = RUHIG() ? soll : 0; }, zeige(an) { klasse(z, 'rk-weg', !an); klasse(nadel, 'rk-weg', !an); },
      bild(dt, ruhig) { if (ist == null) return; ist = ruhig || Math.abs(soll - ist) < .15 ? soll : ist + (soll - ist) * Math.min(1, dt * 9); const n = Math.round(ist); if (n > gemalt) male(gemalt, n, true); else if (n < gemalt) male(n, Math.min(270, gemalt + 2), false); gemalt = n;
        const g = ist.toFixed(1); if (g !== gedreht) { gedreht = g; z.style.transform = nadel.style.transform = `rotate(${(ist - 135).toFixed(1)}deg)`; z.style.setProperty('--o', Math.min(1, ist / 26).toFixed(2)); } } };
  }
  const RUHIG = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Striche und Zahlen der Skala. zahlen: Anteil 0 bis 1 und Text
  function skala(g, zahlen, teile) {
    let h = ''; for (let i = 0; i <= teile; i++) h += `<path d="M0-301V-295" transform="rotate(${-135 + 270 * i / teile})"/>`;
    for (const [a, t] of zahlen) { const w = -135 + 270 * a, [x, y] = pol(266, a === 0 ? -142 : a === 1 ? 142 : w); h += `<path class="rk-haupt" d="M0-301V-288" transform="rotate(${w})"/><text x="${x}" y="${y}">${t}</text>`; } g.innerHTML = h;
  }
  // ---- Kleine Rundinstrumente, gleiche Form wie der große Ring
  function klein(k, titel, kl) {
    const e = teil(k, 'div', 'rk-klein ' + (kl || '')); e.append(svg(`<path class="rk-spur" d="${kurve(55, -135, 135)}"/><path class="rk-fuell" pathLength="270" d="${kurve(55, -135, 135)}"/><path class="rk-nadel" d="M0-64V-46"/>`, 'rk-glut', '-65 -65 130 130'));
    const w = teil(e, 'b', '', '–'), p = teil(e, 'em', '', '%'), t = teil(e, 'span', '', titel), f = e.querySelector('.rk-fuell'), n = e.querySelector('.rk-nadel'); let alt;
    return (v, art) => { const r = v == null ? null : Math.round(Math.max(0, Math.min(1, v)) * 100), s = r + '|' + (art || ''); if (s === alt) return; alt = s; setz(w, r == null ? '–' : String(r)); setz(p, r == null ? '' : '%'); f.style.strokeDasharray = `${(r || 0) * 2.7} 400`; f.style.visibility = r ? '' : 'hidden'; n.style.visibility = r == null ? 'hidden' : ''; n.setAttribute('transform', `rotate(${-135 + 2.7 * (r || 0)})`); klasse(e, 'rk-rot', art === 'gefahr'); klasse(e, 'rk-gelb', art === 'vorsicht'); t.innerHTML = art ? DREIECK : ''; t.append(titel); };
  }
  function wert(k, titel, kl) { const e = teil(k, 'div', 'rk-wert ' + kl), t = teil(e, 'span', '', titel), b = teil(e, 'b'), z = document.createTextNode(''), s = el('small'); b.append(z, s); return (n, einheit = '', ti) => { if (z.data !== n) { z.data = n; klasse(e, 'rk-lang', n.length > (kl === 'rk-steigen' ? 5 : 7)); } setz(s, einheit); if (ti) setz(t, ti); }; }
  // „34.600,5 Mio. km“ in Zahl und Einheit trennen
  const trenne = t => { const i = t.indexOf(' '); return i < 0 ? [t, ''] : [t.slice(0, i), t.slice(i + 1)]; };
  const scrollHinweis = k => k.append(svg('<path d="M2 2l12 7 12-7"/>', 'rk-tiefer', '0 0 28 11'));
  const merkScroll = () => klasse(document.body, 'rk-tief', $('sc').scrollTop > 24);

  const HAELFTE = '<path class="rk-fluegel" d="M18-28L52-10L84 28L88 58L62 54L20 48Z"/><path class="rk-gondel" d="M54-34Q62-46 70-34L74 34L70 70H54L50 34Z"/><path class="rk-duese" d="M55 72H69L66 84H58Z"/><path d="M52-2H72M51 24H73"/><path class="rk-fluegel" d="M14 46L36 62L38 84L14 76Z"/>';
  const SCHIFF = `<g>${HAELFTE}</g><g transform="scale(-1,1)">${HAELFTE}</g><path class="rk-rumpf" d="M0-104Q11-98 15-78L23-44L25 24L20 74L11 88H-11L-20 74L-25 24L-23-44L-15-78Q-11-98 0-104Z"/><path class="rk-kanzel" d="M0-92Q7-86 9-68L0-61L-9-68Q-7-86 0-92Z"/><path d="M-23-40H23M-24 28H24M-8-24V60M8-24V60"/><path class="rk-duese" d="M-9 90H9L6 102H-6Z"/>`;

  function cockpit(k) {
    const b = teil(k, 'div', 'rk rk-cockpit'); ringBau(b);
    // Kursrose: einmal gemalt, danach nur noch gedreht. Der Deckel verdeckt unten das Viertel, in dem das Tempo steht.
    const rose = teil(b, 'canvas', 'rk-rose rk-glut'); { const D = Math.min(1.5, Math.max(1, devicePixelRatio || 1)), x = rose.getContext('2d'), n = { 0: 'N', 90: 'O', 180: 'S', 270: 'W' }; rose.width = rose.height = 740 * D; x.setTransform(D, 0, 0, D, 370 * D, 370 * D); x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let g = 0; g < 360; g += 5) { x.save(); x.rotate(g * Math.PI / 180); if (g % 30 === 0) { x.fillStyle = farbe(n[g] ? 'akzent' : 'text'); x.font = `600 ${n[g] ? 25 : 20}px Bahnschrift, "Roboto Condensed", sans-serif-condensed, Roboto, sans-serif`; x.fillText(n[g] || g, 0, -355); } else { x.fillStyle = farbe('leise'); x.fillRect(-1, -364, 2, g % 10 ? 7 : 13); } x.restore(); } }
    teil(b, 'div', 'rk-deckel');
    const band = bandBau(b), kern = svg(`<g class="rk-skala rk-glut"></g><g class="rk-mitte"><g class="rk-schilde"></g><g class="rk-schiff" transform="translate(0,-34)">${SCHIFF}</g></g>` + Object.keys(SEITEN_N).map(n => { const [i, a] = n === 'hinten' ? [190, 239] : [193, 300], w = SEITEN_N[n]; return `<path class="rk-sektor rk-s-${n}" d="M${pol(a, w - 37)}A${a} ${a} 0 0 1 ${pol(a, w + 37)}L${pol(i, w + 37)}A${i} ${i} 0 0 0 ${pol(i, w - 37)}Z"/>`; }).join(''), 'rk-kern', '-380 -380 760 760'); b.append(kern);
    const skalaG = kern.querySelector('.rk-skala'), schildeG = kern.querySelector('.rk-schilde');
    teil(b, 'div', 'rk-kurs').append(svg('<path d="M0 0H26L13 14Z"/>', '', '0 0 26 14')); const kurs = teil(b.querySelector('.rk-kurs'), 'b');
    const modus = teil(b, 'div', 'rk-modus rk-frei'), modusT = teil(modus, 'span'), modusW = teil(modus, 'b');
    // Schildwerte: groß um das Schiff, klein neben dem Schiff, wenn die Mitte gebraucht wird
    const gross = {}, kleinS = {}, reihe = teil(b, 'div', 'rk-reihe'); for (const n of ['vorn', 'links', 'hinten', 'rechts']) { const g = teil(b, 'div', 'rk-schild rk-frei rk-g-' + n); g.innerHTML = `${DREIECK}<i>${n}</i><b></b><small>%</small>`; gross[n] = g; const s = teil(reihe, 'div', 'rk-k-' + n); s.innerHTML = `${DREIECK}<i>${n}</i> <b></b>`; kleinS[n] = s; }
    const ohne = teil(b, 'div', 'rk-ohne', 'Kein Signal von den Schilden');
    const huelle = teil(b, 'div', 'rk-huelle'); huelle.innerHTML = `${DREIECK}<i>Hülle</i><b></b>`; const huelleW = huelle.lastChild;
    const tempo = teil(b, 'div', 'rk-tempo'), tempoW = teil(tempo, 'b'), tempoE = teil(tempo, 'small');
    const name = teil(b, 'div', 'rk-name'), nameW = teil(name, 'b'), rolle = teil(name, 'span'), alarm = teil(b, 'div', 'rk-alarm'); alarm.setAttribute('role', 'alert');
    const reise = teil(b, 'div', 'rk-reise'), rText = teil(reise, 'span'), rZiel = teil(reise, 'b'), rWeit = teil(reise, 'strong'), rZeit = teil(reise, 'em');
    const ziel = teil(b, 'div', 'rk-ziel');
    const hoehe = wert(b, 'Höhe', 'rk-hoehe'), hoeheKlein = teil(b, 'p', 'rk-null'), wasser = klein(b, 'Wasserstoff', 'rk-t1'), quant = klein(b, 'Quantum', 'rk-t2'), boost = klein(b, 'Boost', 'rk-t3'), steigen = wert(b, 'Steigen', 'rk-steigen'), g = wert(b, 'G-Kraft', 'rk-gkraft');
    const tasten = teil(b, 'div', 'rk-tasten'), knoepfe = {};
    Object.keys(T_ZEICHEN).forEach((id, i) => { const y = 96 + i * 77, t = teil(tasten, 'button', 'rk-taste'), dy = y < 400 && y + 69 > 400 ? 0 : Math.min(Math.abs(y - 400), Math.abs(y - 331)), l = Math.round(640 + Math.sqrt(390 * 390 - dy * dy) - 860 + 20); t.type = 'button'; t.style.top = y + 'px'; t.style.setProperty('--y', 400 - y + 'px'); t.style.setProperty('--l', l + 'px');
      t.append(svg(`<path d="${T_ZEICHEN[id]}"/>`, '', '0 0 24 24')); const d = teil(t, 'div'); knoepfe[id] = { t, titel: teil(d, 'b'), text: teil(d, 'span') }; t.addEventListener('click', () => { if (!t.disabled) drueckeTaste(id, t); }); });
    scrollHinweis(b);

    let max = 0, schildAlt = '', alarmAlt = '', kursIstR = null, kursSollR = null, roseAlt = '';
    let kmAlt = null;
    function massstab(v) { const km = v >= 10000; let m = 0; for (let e = 100; !m; e *= 10) for (const s of [3, 6, 12, 24]) if (!m && s * e >= v * 1.02) m = s * e; if (m > max || m < max && v < m * .85 || km !== kmAlt) { max = Math.max(m, 300); kmAlt = km; skala(skalaG, [0, 1, 2, 3].map(j => [j / 3, zahl(max / (km ? 1000 : 1) * j / 3)]), 15); } }
    function schilde(s) { const viele = s.schildSeiten; let h = '';
      if (viele === 1) { const v = s.schilde.vorn ?? 0; h = `<path class="rk-spur" d="${kurve(172, 0, 360)}"/>` + (v > 0 ? `<path class="rk-an" d="${kurve(172, -180 * v, 180 * v)}"/>` : ''); }
      else for (const n in SEITEN_N) { const v = s.schilde[n]; if (v == null) continue; const m = SEITEN_N[n], w = viele === 2 ? 168 : 78, l = w * Math.max(0, Math.min(1, v)); h += `<path class="rk-spur" d="${kurve(172, m - w / 2, m + w / 2)}"/>`; if (l > .5) h += `<path class="rk-an${v < .25 ? ' rk-rot' : ''}" d="${kurve(172, m - l / 2, m + l / 2)}"/><path class="rk-kante" d="${kurve(180, m - l / 2, m + l / 2)}"/>`; }
      schildeG.innerHTML = h; }
    return { ziel,
      zeichne(d) {
        merkScroll(); const s = d.schiff; if (!s) return; const q = s.quantum, reist = !!q && !!(q.ziel || q.strecke) && !d.ziel, platz = d.ziel || reist;
        klasse(b, 'rk-mit-ziel', d.ziel); klasse(b, 'rk-reist', reist); klasse(b, 'rk-eng', platz); klasse(b, 'rk-still', d.still); klasse(b, 'rk-gesperrt', d.gesperrt);
        // Tempo
        massstab(s.tempo); band.stell(s.tempo / max); const kms = s.tempo >= 10000, t = zahl(kms ? s.tempo / 1000 : s.tempo); setz(tempoW, t); setz(tempoE, kms ? 'km/s' : 'm/s'); klasse(tempo, 'rk-lang', t.length > 5);
        // Kurs
        kursSollR = s.kurs; setz(kurs, s.kurs == null ? '–' : zahl(((Math.round(s.kurs) % 360) + 360) % 360) + '°'); klasse(rose, 'rk-weg', s.kurs == null);
        // Schilde und Hülle
        const sch = ['vorn', 'rechts', 'hinten', 'links'].map(n => { const v = s.schilde[n]; return v == null ? '' : Math.round(v * 100); }).join() + '|' + s.schildSeiten; if (sch !== schildAlt) { schildAlt = sch; schilde(s); }
        for (const n in SEITEN_N) { const v = s.schilde[n], rot = d.gefahr[n], rundum = s.schildSeiten === 1; for (const e of [gross[n], kleinS[n]]) { klasse(e, 'rk-weg', v == null); klasse(e, 'rk-rot', rot); } setz(gross[n].children[1], rundum ? 'rundum' : n); setz(kleinS[n].children[1], rundum ? 'rundum' : n); setz(gross[n].children[2], prozZahl(v)); setz(kleinS[n].children[2], prozZahl(v) + ' %'); klasse(kern.querySelector('.rk-s-' + n), 'rk-an', rot && !platz); }
        klasse(ohne, 'rk-weg', s.schildSeiten > 0); setz(huelleW, s.huelle == null ? '–' : proz(s.huelle)); klasse(huelle, 'rk-rot', d.gefahr.huelle);
        // Modus oder Quantumantrieb ohne Strecke
        setz(modusT, q && !reist ? 'Antrieb' : s.gekoppelt === false ? 'Entkoppelt' : 'Modus'); setz(modusW, q && !reist ? q.text.replace('Quantum: ', '') : s.gelandet ? 'Gelandet' : s.modus || '–');
        if (reist) { setz(rText, q.text); setz(rZiel, q.ziel || 'Ziel unbekannt'); setz(rWeit, q.strecke || '–'); setz(rZeit, q.zeit ? 'noch ' + q.zeit : ''); }
        // Mit Ziel ist die Mitte belegt, dann steht der Quantumflug links oben
        const ho = hoehen(s), links = !!q && d.ziel; klasse(b, 'rk-q-links', links); if (links) hoehe(q.ziel || q.text, [q.strecke, q.zeit].filter(Boolean).join(', '), q.text); else { const [z, e] = ho.gross == null ? ['–', ''] : trenne(strecke(ho.gross)); hoehe(z, e, ho.titel); } const nn = links ? '' : ho.klein; if (hoeheKlein.textContent !== nn) hoeheKlein.textContent = nn;
        const [sz, se] = Math.abs(s.steigen) >= 10000 ? [zahl(s.steigen / 1000), 'km/s'] : [zahl(s.steigen), 'm/s']; steigen(sz.replace('-', '−'), se); g(s.g == null ? '–' : zahl(s.g, 1));
        wasser(s.wasserstoff, d.vorsicht.wasserstoff && 'vorsicht'); quant(s.quantumtank, d.vorsicht.quantumtank && 'vorsicht'); boost(s.boost);
        setz(nameW, s.name); setz(rolle, s.rolle);
        const a = [d.gefahr.rakete && 'Rakete im Anflug', d.gefahr.gesundheit && 'Gesundheit ' + proz(d.person.gesundheit), d.gefahr.sauerstoff && 'Sauerstoff ' + proz(d.person.sauerstoff)].filter(Boolean)[0] || ''; if (a !== alarmAlt) { alarmAlt = a; alarm.innerHTML = a ? DREIECK : ''; alarm.append(a); klasse(alarm, 'rk-an', a); klasse(name, 'rk-weg', a); }
        for (const x of d.tasten) { const o = knoepfe[x.id]; if (!o) continue; setz(o.titel, x.titel); setz(o.text, x.text || '–'); klasse(o.t, 'rk-an', x.an); if (o.t.disabled === x.frei) o.t.disabled = !x.frei; }
      },
      bild(t, dt, d, ruhig) { merkScroll(); if ($('sc').scrollTop > 780) return; band.bild(dt, ruhig);
        if (kursSollR != null) { if (kursIstR == null || ruhig) kursIstR = kursSollR; const w = ((kursSollR - kursIstR + 540) % 360 + 360) % 360 - 180; kursIstR += Math.abs(w) < .05 ? w : w * Math.min(1, dt * 9); const r = `rotate(${(-kursIstR).toFixed(1)}deg)`; if (r !== roseAlt) { roseAlt = r; rose.style.transform = r; } } },
    };
  }

  function person(k) {
    const b = teil(k, 'div', 'rk rk-person'); ringBau(b); const glut = teil(b, 'div', 'rk-herzglut rk-glut'), ring = teil(b, 'div', 'rk-herzring'), band = bandBau(ring);
    // Zahlen nur dort, wo die Herzlinie nicht durchläuft: 70 und 190 lägen genau auf ihr
    const s = svg(`<g class="rk-skala rk-glut"></g><path class="rk-leben-spur" d="${kurve(234, -135, 135)}"/><path class="rk-leben" pathLength="270" d="${kurve(234, -135, 135)}"/>`, 'rk-kern', '-380 -380 760 760'); ring.append(s); skala(s.querySelector('.rk-skala'), [40, 100, 130, 160, 220].map(v => [(v - 40) / 180, v]), 18); const leben = s.querySelector('.rk-leben');
    const c = teil(b, 'canvas', 'rk-ekg'); c.width = 1280; c.height = 190; const x = c.getContext('2d'), L = [[17, '#000'], [12, `rgba(${rgb('akzent')},.28)`], [6.5, farbe('akzent')], [2.6, farbe('text')]], GRAU = [[17, '#000'], [4, farbe('leise')]];
    const puls = teil(b, 'b', 'rk-puls'), schlag = teil(b, 'div', 'rk-schlaege'), herz = svg('<path d="M15 27C5 19 0 14 0 8A8 8 0 0 1 15 4A8 8 0 0 1 30 8C30 14 25 19 15 27Z"/>', 'rk-herz', '0 0 30 27'), schlagT = el('span'); schlag.append(herz, schlagT);
    const ges = teil(b, 'div', 'rk-gesund'); ges.innerHTML = `<span>${DREIECK}Gesundheit</span><b></b>`; const gesW = ges.lastChild, lage = teil(b, 'div', 'rk-lage');
    const sauer = klein(b, 'Sauerstoff', 'rk-p1'), essen = klein(b, 'Essen', 'rk-p2'), trinken = klein(b, 'Trinken', 'rk-p3'), luft = wert(b, 'Luft', 'rk-luft'), umg = wert(b, 'Umgebung', 'rk-umgebung'), strahl = wert(b, 'Strahlung', 'rk-strahlung'), koerper = wert(b, 'Körpertemperatur', 'rk-koerper');
    const tafel = teil(b, 'div', 'rk-tafel'); scrollHinweis(b);
    let tafelAlt = null, gesAlt = null, bpm = null, phase = .5, kopf = 0, rest = 0, takt = 0, still = false; const Y = new Float32Array(1281), MITTE = 118, V = 246;
    // Zeichnet nur das neue Stück der Linie
    function strich(bis) {
      const von = Math.max(0, bis - 34); x.save(); x.beginPath(); x.rect(von, 0, bis - von + 1, 190); x.clip(); x.clearRect(von, 0, bis - von + 1, 190); x.lineJoin = 'round';
      for (const [w, f] of bpm ? L : GRAU) { x.beginPath(); for (let i = Math.max(0, von - 14); i <= bis; i++) x.lineTo(i, Y[i]); x.lineWidth = w; x.strokeStyle = f; x.stroke(); } x.restore(); x.clearRect(bis + 1, 0, 46, 190);
    }
    function weiter(dt) {
      let s = false, spitze; rest += dt * V; let n = Math.floor(rest); rest -= n;
      while (n-- > 0) { const vor = phase; spitze = false; if (bpm) { phase += bpm / 60 / V; if (vor < .31 && phase >= .31) s = spitze = true; if (phase >= 1) phase -= 1; } Y[kopf] = MITTE - (spitze ? 104 : bpm ? ekgHoehe(phase) * 104 : 0); if (++kopf > 1280) { strich(1280); Y[0] = Y[1280]; kopf = 0; } }
      if (kopf) strich(kopf - 1); if (++takt % 2 === 0) { x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.013)'; x.fillRect(0, 0, 1280, 190); x.globalCompositeOperation = 'source-over'; } return s;
    }
    const voll = () => { x.clearRect(0, 0, 1280, 190); kopf = 0; rest = 0; for (let i = 0; i < 158; i++) weiter(.033); };
    function klopfe() { const d = Math.min(520, 60000 / bpm * .8), o = { duration: d, easing: 'cubic-bezier(.15,.7,.3,1)' }, g = (a, z) => [{ transform: `scale(${a})` }, { transform: `scale(${z})`, offset: .16 }, { transform: `scale(${a})` }]; ring.animate(g(1, 1.018), o); herz.animate(g(1, 1.35), o); glut.animate([{ transform: 'scale(.92)', opacity: .45 }, { transform: 'scale(1.12)', opacity: 1, offset: .16 }, { transform: 'scale(.92)', opacity: .45 }], o); }
    let vorher;
    return {
      zeichne(d) {
        merkScroll(); const p = d.person; if (!p) return; klasse(b, 'rk-still', d.still); const an = p.puls; if (vorher === undefined || (vorher == null) !== (an == null) || still && vorher !== an) { bpm = an; voll(); } bpm = an; vorher = an;
        klasse(b, 'rk-ohne-puls', an == null); setz(puls, an == null ? '–' : zahl(an)); setz(schlagT, an == null ? 'Kein Signal' : 'Schläge pro Minute'); band.stell(an == null ? 0 : (an - 40) / 180); band.zeige(an != null);
        const g = p.gesundheit == null ? '–' : proz(p.gesundheit); if (g !== gesAlt) { gesAlt = g; const [z, e] = trenne(g); gesW.textContent = z; if (e) gesW.append(el('small', e)); leben.style.strokeDasharray = `${270 * (p.gesundheit || 0)} 400`; leben.style.visibility = p.gesundheit ? '' : 'hidden'; }
        klasse(b, 'rk-schwach', d.gefahr.gesundheit); setz(lage, p.lage);
        sauer(p.sauerstoff, d.gefahr.sauerstoff && 'gefahr'); essen(p.essen, d.vorsicht.essen && 'vorsicht'); trinken(p.trinken, d.vorsicht.trinken && 'vorsicht');
        luft(p.atembar == null ? '–' : p.atembar ? 'atembar' : 'nicht atembar'); umg(p.umgebung == null ? '–' : zahl(p.umgebung).replace('-', '−'), p.umgebung == null ? '' : '°C'); strahl(p.strahlung == null ? '–' : zahl(p.strahlung, p.strahlung % 1 ? 1 : 0)); koerper(p.koerper == null ? '–' : zahl(p.koerper, 1), p.koerper == null ? '' : '°C');
        const [t, art] = d.gefahr.sauerstoff ? ['Sauerstoff knapp', 'rk-rot'] : d.gefahr.gesundheit ? ['Gesundheit niedrig', 'rk-rot'] : d.vorsicht.trinken && d.vorsicht.essen ? ['Essen und Trinken knapp', 'rk-gelb'] : d.vorsicht.trinken ? ['Trinken knapp', 'rk-gelb'] : d.vorsicht.essen ? ['Essen knapp', 'rk-gelb'] : ['', '']; if (t !== tafelAlt) { tafelAlt = t; tafel.innerHTML = t ? DREIECK : ''; tafel.append(t); tafel.className = 'rk-tafel ' + (art || 'rk-weg'); }
      },
      bild(t, dt, d, ruhig) { merkScroll(); if ($('sc').scrollTop > 780) return; still = ruhig; band.bild(dt, ruhig); if (!ruhig && weiter(dt) && bpm) klopfe(); },
    };
  }
  return { cockpit, person };
})();
