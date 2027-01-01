// Visier: Blick durch ein gewölbtes Helmglas. Tasten und Hauptpunkte liegen unten auf einem gemeinsamen großen Bogen.
'use strict';
DESIGNS.visier = (() => {
  const R = 4600, tief = x => R - Math.sqrt(R * R - (x - 640) ** 2);   // so weit steigt der Bogen neben der Mitte an
  const WARN = '<svg class="v-warn" viewBox="0 0 34 32" aria-hidden="true"><path d="M17 1 33 31H1z" fill="currentColor"/><path d="M17 11v10M17 24v4" stroke="var(--loch, #000)" stroke-width="3.5"/></svg>';
  const DREIECK = t => WARN + `<span>${t}</span>`, ganz = r => Math.round(Math.max(0, Math.min(1, r)) * 100);
  const bau = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content; };
  // Merkt sich, was dasteht, und fasst die Seite nur bei einer Änderung an
  const merke = () => { const alt = {}; return (n, w, tu) => { if (alt[n] !== w) { alt[n] = w; tu(w); } }; };
  const setzeText = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const paar = (e, wert, einheit) => { setzeText(e.firstChild, wert); setzeText(e.lastChild, einheit); };
  const teile = t => { const i = t.indexOf(' '); return i < 0 ? [t, ''] : [t.slice(0, i), t.slice(i + 1)]; };
  function aufBogen(e, x, y, b) { e.style.cssText += `width:${b}px;left:${x - b / 2}px;top:${(y - tief(x)).toFixed(1)}px;transform:rotate(${(-Math.asin((x - 640) / R) * 180 / Math.PI).toFixed(2)}deg)`; }

  // ---- Symbole der Hauptpunkte, dazu ein kleiner Hinweis unter „Person“
  const SYMBOLE = { cockpit: 'M12 3l8 17-8-4-8 4z', navigation: 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18M15.5 8.5l-2 5-5 2 2-5z', person: 'M12 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7', arbeit: 'M4 20 14 10M8 5c5-2 10 1 11 7M8 5l3 1M19 12l-2-2', handel: 'M4 8h14l-4-4M20 16H6l4 4', hangar: 'M3 21V9l9-6 9 6v12M7 21v-8h10v8M7 17h10', mehr: 'M5 7h14M5 12h14M5 17h14' };
  for (const [g, d] of Object.entries(SYMBOLE)) $('haupt-' + g).querySelector('svg').insertAdjacentHTML('beforeend', `<g class="s-visier" transform="scale(1.3333)" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></g>`);
  const knapp = document.createElement('small'); knapp.className = 'v-knapp'; $('haupt-person').append(knapp);
  const zeigeKnapp = d => { const t = [d.vorsicht.trinken && 'Trinken', d.vorsicht.essen && 'Essen'].filter(Boolean).join(', '), h = t ? DREIECK(t + ' knapp') : ''; if (knapp.dataset.t !== t) { knapp.dataset.t = t; knapp.innerHTML = h; } };

  // Gefahren, die in der gezeigten Ansicht keinen eigenen Platz haben
  function alarm(d, person) {
    const g = d.gefahr, a = []; if (g.rakete) a.push('Rakete im Anflug');
    if (person) { const s = ['vorn', 'hinten', 'links', 'rechts'].filter(n => g[n]); if (s.length) a.push(d.schiff.schildSeiten === 1 ? 'Schild bricht' : 'Schild ' + s.join(' und ') + ' bricht'); if (g.huelle) a.push(`Hülle nur ${ganz(d.schiff.huelle)} %`); }
    else { if (g.gesundheit) a.push(`Gesundheit ${ganz(d.person.gesundheit)} %`); if (g.sauerstoff) a.push(`Sauerstoff ${ganz(d.person.sauerstoff)} %`); }
    return a.slice(0, 2).join(', ');
  }
  const zeigeAlarm = (e, t) => { e.hidden = !t; if (t) e.innerHTML = DREIECK(t); };

  // ---- Schiff als Drahtkörper: eigene Form, einmal räumlich berechnet
  const MX = 270, MY = 203, M = 178, NEIG = 43 * Math.PI / 180, AB = 5;
  const P = (x, y, z) => { const s = y * Math.cos(NEIG) + z * Math.sin(NEIG), t = z * Math.cos(NEIG) - y * Math.sin(NEIG), f = AB / (AB + t); return [MX + M * x * f, MY - M * s * f, t]; };
  const FLAECHEN = (() => {
    const alle = [], platte = p => alle.push({ p, art: 1, zwei: true });
    const rumpf = (sek, n = 10, art = 0) => {
      const ringe = sek.map(([z, cx, cy, w, h]) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [cx + w * Math.sign(c) * Math.abs(c) ** .72, cy + h * Math.sign(s) * Math.abs(s) ** .72, z]; }));
      for (let r = 0; r < ringe.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; alle.push({ p: [ringe[r][i], ringe[r][j], ringe[r + 1][j], ringe[r + 1][i]], art }); }
      alle.push({ p: ringe[0].slice().reverse(), art }, { p: ringe.at(-1), art: art || 3 });
    };
    rumpf([[1.08, 0, -.03, .03, .02], [.96, 0, -.02, .1, .055], [.74, 0, 0, .165, .1], [.46, 0, .02, .2, .14], [.1, 0, .03, .25, .17], [-.3, 0, .03, .27, .18], [-.68, 0, .03, .24, .16], [-.92, 0, .02, .15, .1]], 12);
    rumpf([[.86, 0, .07, .03, .015], [.74, 0, .1, .085, .05], [.56, 0, .13, .1, .075], [.36, 0, .16, .07, .05]], 8, 2);
    for (const k of [1, -1]) {
      rumpf([[.34, k * .48, -.02, .045, .04], [.2, k * .48, -.01, .105, .1], [-.1, k * .49, 0, .13, .13], [-.48, k * .49, 0, .13, .13], [-.84, k * .48, 0, .105, .1], [-.98, k * .48, 0, .075, .07]], 8);
      platte([[k * .2, .06, .22], [k * .4, .05, .06], [k * .4, .05, -.5], [k * .2, .06, -.58]]); platte([[k * .6, .02, -.1], [k * .93, -.08, -.62], [k * .93, -.08, -.9], [k * .6, .02, -.68]]);
      platte([[k * .49, .12, -.42], [k * .6, .42, -.84], [k * .6, .42, -1.04], [k * .49, .1, -.86]]); platte([[k * .13, .01, .78], [k * .34, -.02, .52], [k * .34, -.02, .42], [k * .18, .01, .5]]);
    }
    return alle.map(({ p, art, zwei }) => {
      const q = p.map(x => P(...x)), u = p[1].map((v, i) => v - p[0][i]), w = p[2].map((v, i) => v - p[0][i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
      return { d: 'M' + q.map(x => x[0].toFixed(1) + ' ' + x[1].toFixed(1)).join('L') + 'Z', a: q.reduce((s, x, i) => { const y = q[(i + 1) % q.length]; return s + x[0] * y[1] - y[0] * x[1]; }, 0), t: q.reduce((s, x) => s + x[2], 0) / q.length, hell: Math.abs(n[1] / l * .85 + n[0] / l * .3 + n[2] / l * .1), art, zwei };
    }).filter(f => f.zwei || f.a <= 0).sort((a, b) => b.t - a.t);
  })();
  function schiffBild() {
    const rgb = farbe('a-rgb').split(/\s+/).map(Number);
    return FLAECHEN.map(f => `<path d="${f.d}" fill="${f.art === 3 ? 'var(--akzent)' : `rgb(${rgb.map(v => Math.round(v * (.02 + .15 * f.hell ** 2.2))).join()})`}" stroke="var(--${f.art === 2 ? 'text' : f.art === 1 ? 'akzent' : 'hell'})" stroke-width="${f.art === 2 ? 1.5 : 1.2}" stroke-linejoin="round"/>`).join('');
  }
  // Schildbogen im Raum. mitte in Grad (0 = vorn), w = halbe Breite, anteil 0 bis 1
  const pt = (az, br, r) => { const a = az * Math.PI / 180, b = br * Math.PI / 180; return P(r * Math.cos(b) * Math.sin(a), r * Math.sin(b) - .05, r * Math.cos(b) * Math.cos(a)); };
  const zug = (a, b, br, r = 1.42, vor = 'M') => { let s = ''; const n = Math.max(2, Math.ceil(Math.abs(b - a) / 4)); for (let i = 0; i <= n; i++) { const q = pt(a + (b - a) * i / n, br, r); s += (i ? 'L' : vor) + q[0].toFixed(1) + ' ' + q[1].toFixed(1); } return s; };
  const feld = (a, b, o, r) => zug(a, b, 0, r) + zug(b, a, o, r, 'L') + 'Z';
  function schildBogen(mitte, w, v, rot) {
    if (rot) return `<path d="${zug(mitte - w, mitte + w, 0)}" fill="none" stroke="var(--gefahr)" stroke-width="1.5" stroke-dasharray="3 9"/>` + (v < .01 ? '' : [[-.92, -.72, 1.46, 0], [-.55, -.45, 1.37, 1], [-.22, -.05, 1.45, 0], [.15, .25, 1.35, 2], [.42, .65, 1.45, 0], [.82, .95, 1.38, 1]].map(([a, b, r, br]) => `<path d="${feld(mitte + a * w, mitte + b * w, br + 3, r)}" fill="var(--gefahr)"/>`).join(''));
    const l = w * v, nah = mitte === 180 || w > 100, o = mitte ? 14 : 7, strich = (br, d, al) => `<path d="${zug(mitte - l, mitte + l, br)}" fill="none" stroke="var(--akzent)" stroke-width="${d}" opacity="${al}" stroke-linecap="round"/>`;
    return `<path d="${zug(mitte - w, mitte + w, 0)}" fill="none" stroke="var(--linie)" stroke-width="2.5"/>` + (v < .01 ? '' : nah ? strich(0, 6, 1) : `<path d="${feld(mitte - l, mitte + l, o)}" fill="var(--akzent)" fill-opacity=".14"/>` + strich(0, 6, 1) + strich(o * .4, 1.8, .8) + strich(o * .72, 1.4, .55) + strich(o, 1.2, .4));
  }

  // ---- Cockpit
  const LX = y => 12 + ((y - 218) / 218) ** 2 * 38;   // gewölbte Kante der Seitenfelder
  const TANKS = [['huelle', 'Hülle'], ['wasserstoff', 'Wasserstoff'], ['quantumtank', 'Quantum'], ['boost', 'Boost']];
  const TASTENBILD = { v_toggle_landing_system: 'M12 3v10M7 8h10M12 13l-4 4M12 13l4 4M6 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0', v_lights: 'M11 5a7 7 0 0 0 0 14zM15 7l6-2M15 12h7M15 17l6 2', v_toggle_all_doors: 'M5 21V3h14v18M3 21h18M12 3v18M9 12h.01M15 12h.01', v_toggle_all_doorlocks: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3', v_master_mode_cycle: 'M12 3l7 17-7-4-7 4z', v_vtol_toggle: 'M12 20V5M6 11l6-6 6 6M5 20h14', v_power_toggle: 'M13 2 5 14h6l-1 8 8-12h-6z', v_atc_request: 'M12 3v11M7 9l5 5 5-5M4 20h16' };
  // Höhenleiter: Schrittweite wächst mit der Höhe
  function leiter(h, abNull) {
    if (h == null) return ['', ''];
    const schritt = h < 1e4 ? 20 : 10 ** Math.max(2, Math.floor(Math.log10(h)) - 2) * 2, px = 21 / schritt, von = Math.ceil((h - 200 / px) / schritt), bis = Math.floor((h + 200 / px) / schritt); let p = '', t = '';
    for (let i = von; i <= bis; i++) {
      if (abNull && i < 0) continue; const y = 218 - (i * schritt - h) * px, x = LX(y), g = i % 5 === 0; p += `M${x.toFixed(1)} ${y.toFixed(1)}h${g ? 17 : 9}`;
      if (g && Math.abs(y - 218) > 15) { const w = i * schritt; t += `<text x="${(x + 23).toFixed(1)}" y="${(y + 6).toFixed(1)}">${w < 1e4 && h < 1e4 ? zahl(w) : w >= 1e9 ? zahl(w / 1e9, 1) : zahl(w / 1000)}</text>`; }
    }
    return [p, t];
  }
  // Kursband: ein Stück von 150 Grad, gedreht um den Mittelpunkt des großen Kreises
  const BR = 2530, GRAD = 8.2 / BR, WIND = { 0: 'N', 90: 'O', 180: 'S', 270: 'W' };
  function band(mitte) {
    let h = ''; for (let g = Math.ceil((mitte - 75) / 2) * 2; g <= mitte + 75; g += 2) {
      const a = (g - mitte) * GRAD, s = Math.sin(a), c = Math.cos(a), gr = g % 10 === 0, r2 = BR - (gr ? 18 : 9), y = r => (14 + BR - c * r).toFixed(1), x = r => (640 + s * r).toFixed(1);
      h += `<path d="M${x(BR)} ${y(BR)}L${x(r2)} ${y(r2)}" stroke="var(--${gr ? 'text' : 'neben'})" stroke-width="${gr ? 2.2 : 1.4}"/>`;
      if (gr) { const n = ((g % 360) + 360) % 360, r = BR - 40; h += `<text x="${x(r)}" y="${y(r)}" transform="rotate(${(a * 180 / Math.PI).toFixed(2)} ${x(r)} ${y(r)})" fill="var(--${WIND[n] ? 'akzent' : 'text'})">${WIND[n] || n}</text>`; }
    } return h;
  }

  function cockpit(k) {
    let kante = ''; for (let y = 0; y <= 436; y += 12) kante += (y ? 'L' : 'M') + LX(y).toFixed(1) + ' ' + y;
    const RX = y => 360 - LX(y), stueck = (a, b) => { let p = ''; for (let i = 0; i <= 14; i++) { const y = a + (b - a) * i / 14; p += (i ? 'L' : 'M') + RX(y).toFixed(1) + ' ' + y.toFixed(1); } return p; };
    k.append(bau(`
      <div class="v-kurs"><div class="v-band"><svg width="1280" height="90" text-anchor="middle" font-size="21"></svg></div><p class="v-licht"><i>Kurs</i><b></b></p></div>
      <p class="v-alarm gefahrfeld" hidden></p>
      <div class="v-seite v-links"><svg width="360" height="436"><path d="${kante}" fill="none" stroke="var(--linie)" stroke-width="2"/><path class="striche" stroke="var(--neben)" stroke-width="1.8"/><g class="zahlen" font-size="17" fill="var(--neben)"></g><path class="zeiger" d="M14 218l15-9v18zM29 217h72v2h-72z" fill="var(--akzent)"/></svg>
        <div class="v-wert t"><div class="v-licht"><b></b><i></i></div><p></p></div><div class="v-wert h"><div class="v-licht"><b></b><i></i></div><p></p><small class="v-null"></small></div>
        <div class="v-wert s"><div class="v-licht"><b></b><i>m/s</i></div><p>Steigen</p></div><div class="v-wert g"><div class="v-licht"><b></b><i>g</i></div><p>G-Kraft</p></div></div>
      <div class="v-seite v-rechts"><svg width="360" height="436"></svg><div class="v-wert n"><strong></strong><p></p></div>${TANKS.map((x, i) => `<div class="v-wert k" style="top:${71 + i * 92}px"><div class="v-licht">${WARN}<b></b><i>%</i></div><p></p></div>`).join('')}</div>
      <div class="v-schiff"><svg viewBox="0 0 540 440"><g class="boegen"></g><g class="rumpf">${schiffBild()}</g><g class="boegen hinten"></g></svg>${['vorn', 'hinten', 'links', 'rechts'].map(n => `<p class="v-schild ${n}" hidden>${WARN}<span></span><b class="v-licht"></b><i>%</i></p>`).join('')}<p class="v-ohne" hidden>Keine Schilde gemeldet</p></div>
      <div class="v-sprung" hidden><svg viewBox="-280 -190 560 380">${Array.from({ length: 44 }, (_, i) => { const a = i * 2.399, r = 175 + (i * 37 % 40), l = 45 + (i * 53 % 70); return `<path d="M${(Math.cos(a) * r * 1.05).toFixed(1)} ${(Math.sin(a) * r * .72).toFixed(1)}L${(Math.cos(a) * (r + l) * 1.05).toFixed(1)} ${(Math.sin(a) * (r + l) * .72).toFixed(1)}"/>`; }).join('')}</svg><p class="art"></p><p class="wohin"></p><p class="weit v-licht"></p><p class="zeit"></p></div>
      <div class="v-ziel"></div><div class="v-tasten"></div><svg class="v-mehr" viewBox="0 0 44 12" aria-hidden="true"><path d="M4 2l18 8 18-8"/></svg>`));
    const q = s => k.querySelector(s), neu = merke(), gummi = q('.v-band svg'), wort = q('.v-kurs b'), schilde = q('.v-schiff');
    const seite = Object.fromEntries(['t', 'h', 's', 'g', 'n'].map(n => [n, q('.v-wert.' + n)])), tank = [...k.querySelectorAll('.v-wert.k')];
    const tasten = TASTEN.map(([id, titel], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'v-taste'; b.innerHTML = `<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TASTENBILD[id] || ''}"/></svg><b></b></span><small></small>`; b.lastChild.textContent = titel; b.addEventListener('click', () => drueckeTaste(id, b)); aufBogen(b, 640 + (i - 3.5) * 156, 545, 148); q('.v-tasten').append(b); return b; });
    let mitte = null, zeigt = null, letzteLeiter = 0;
    const gross = (e, t, stufen) => { const n = stufen.find(s => t.length <= s[0]) || stufen.at(-1); neu('gr' + stufen[0][1], n[1], v => { e.style.fontSize = v + 'px'; }); };
    const stelleBand = kurs => {
      const ab = mitte == null ? 999 : ((kurs - mitte + 540) % 360) - 180; if (Math.abs(ab) > 14) { mitte = Math.round(kurs / 10) * 10; gummi.innerHTML = band(mitte); }
      gummi.style.transform = `rotate(${(-(((kurs - mitte + 540) % 360) - 180) * GRAD * 180 / Math.PI).toFixed(3)}deg)`;
    };
    return {
      ziel: q('.v-ziel'),
      zeichne(d) {
        const s = d.schiff, g = d.gefahr; if (!s) return; zeigeKnapp(d);
        const blick = d.ziel && !$('live-blick').hidden, sprung = !!s.quantum;
        neu('lage', [d.still && 'still', d.ziel && (blick ? 'blick' : 'streifen'), sprung && 'sprung'].filter(Boolean).join(' '), v => { k.className = 'b-cockpit ' + v; });
        neu('alarm', alarm(d, false), t => zeigeAlarm(q('.v-alarm'), t));
        const kurs = s.kurs == null ? null : Math.round(s.kurs) % 360; neu('kurs', kurs, v => { setzeText(wort, v == null ? '–' : v + '°'); q('.v-band').hidden = v == null; if (v == null) zeigt = null; });
        const [tw, te] = s.tempo < 1e4 ? [zahl(s.tempo), 'm/s'] : [zahl(s.tempo / 1000), 'km/s']; paar(seite.t.firstChild, tw, te); gross(seite.t.firstChild, tw, [[3, 118], [5, 92], [7, 70], [99, 54]]);
        neu('modus', [s.gelandet ? 'Gelandet' : 'Tempo', s.modus && 'Modus ' + s.modus, s.gekoppelt === false && 'entkoppelt'].filter(Boolean).join(', '), v => { seite.t.lastChild.textContent = v; });
        const ho = hoehen(s), [hw, he] = ho.gross == null ? ['–', ''] : teile(strecke(ho.gross)); setzeText(seite.h.children[1], ho.titel); setzeText(seite.h.lastChild, ho.klein); paar(seite.h.firstChild, hw, he); gross(seite.h.firstChild, hw, [[6, 62], [9, 48], [99, 38]]);
        paar(seite.s.firstChild, (s.steigen < -.5 ? '−' : '') + zahl(Math.abs(s.steigen)), 'm/s'); paar(seite.g.firstChild, s.g == null ? '–' : zahl(s.g, 1), s.g == null ? '' : 'g');
        const jetzt = performance.now(); if (jetzt - letzteLeiter > 120) { letzteLeiter = jetzt; neu('leiter', ho.gross == null ? null : ho.titel + Math.round(ho.gross * 10 / (ho.gross < 1e4 ? 5 : ho.gross / 800)), () => { const [p, t] = leiter(ho.gross, s.boden != null); q('.striche').setAttribute('d', p); q('.zahlen').innerHTML = t; q('.zeiger').style.display = ho.gross == null ? 'none' : ''; }); }
        neu('name', s.name, v => { seite.n.firstChild.textContent = v; }); neu('rolle', [s.hersteller, s.rolle].filter(Boolean).join(', '), v => { seite.n.lastChild.textContent = v; });
        neu('tanks', TANKS.map(([n]) => s[n] == null ? '-' : ganz(s[n])).join() + g.huelle + d.vorsicht.wasserstoff + d.vorsicht.quantumtank, () => {
          let bild = ''; TANKS.forEach(([n, titel], i) => {
            const v = s[n], o = 72 + i * 92, u = o + 78, rot = n === 'huelle' && g.huelle, gelb = !!d.vorsicht[n], e = tank[i]; bild += `<path d="${stueck(o, u)}" class="spur"/>`;
            if (v != null) { const y = u - 78 * Math.max(0, Math.min(1, v)); bild += (v > .005 ? `<path d="${stueck(y, u)}" class="${rot ? 'rot' : gelb ? 'gelb' : 'voll'}"/>` : '') + `<path d="M${(RX(y) - 13).toFixed(1)} ${y.toFixed(1)}h26" class="marke"/>`; }
            e.classList.toggle('gefahrfeld', rot); e.classList.toggle('gelb', gelb); setzeText(e.querySelector('b'), v == null ? '–' : '' + ganz(v)); setzeText(e.querySelector('i'), v == null ? '' : '%'); setzeText(e.lastChild, rot ? 'Hülle beschädigt' : gelb ? titel + ' knapp' : titel);
          }); q('.v-rechts > svg').innerHTML = bild;
        });
        const nr = s.schildSeiten, lagen = nr === 1 ? [['vorn', 0, 179]] : nr === 2 ? [['vorn', 0, 76], ['hinten', 180, 76]] : nr ? [['vorn', 0, 40], ['links', 270, 40], ['rechts', 90, 40], ['hinten', 180, 40]] : [];
        neu('schilde', nr + Object.values(s.schilde).map(v => v == null ? '-' : ganz(v)).join() + ['vorn', 'hinten', 'links', 'rechts'].map(n => +g[n]).join(''), () => {
          const bild = ['', '']; for (const [n, m0, w] of lagen) if (s.schilde[n] != null) bild[n === 'hinten' ? 1 : 0] += schildBogen(m0, w, Math.max(0, Math.min(1, s.schilde[n])), g[n]);
          k.querySelectorAll('.boegen').forEach((e, i) => { e.innerHTML = bild[i]; }); q('.v-ohne').hidden = nr > 0;
          for (const n of ['vorn', 'hinten', 'links', 'rechts']) { const e = q('.v-schild.' + n), v = s.schilde[n], da = lagen.some(l => l[0] === n); e.hidden = !da; if (!da) continue; e.classList.toggle('gefahrfeld', g[n]); setzeText(e.querySelector('b'), v == null ? '–' : '' + ganz(v)); setzeText(e.querySelector('i'), v == null ? '' : '%'); setzeText(e.querySelector('span'), nr === 1 ? g[n] ? 'Schild bricht' : 'Schild' : n === 'vorn' ? g[n] ? 'Schild vorn bricht' : 'Schild vorn' : g[n] && n === 'hinten' ? 'Schild hinten bricht' : n); }
        });
        neu('sprung', s.quantum ? Object.values(s.quantum).join('|') : '', () => { const e = q('.v-sprung'), z = s.quantum; e.hidden = !z; if (z) for (const [n, t] of [['art', z.text], ['wohin', z.ziel], ['weit', z.strecke], ['zeit', z.zeit]]) e.querySelector('.' + n).textContent = t; });
        d.tasten.forEach((t, i) => neu('t' + i, t.text + t.an + t.frei + d.gesperrt, () => { const b = tasten[i], fehlt = t.text === 'nicht vorhanden'; b.disabled = !t.frei; b.classList.toggle('an', t.an); b.classList.toggle('fehlt', fehlt); setzeText(b.querySelector('b'), t.text || '–'); }));
      },
      bild(t, dt, d, ruhig) {
        const s = d.schiff?.kurs; if (s == null || d.ziel || d.schiff.quantum) return;
        if (zeigt == null || ruhig) { if (zeigt !== s) stelleBand(zeigt = s); return; }
        const ab = ((s - zeigt + 540) % 360) - 180; if (Math.abs(ab) < .03) return; zeigt = (zeigt + ab * Math.min(1, dt * 7) + 360) % 360; stelleBand(zeigt);
      },
    };
  }

  // ---- Person: Körper aus waagerechten Lichtschnitten, der Anteil bis zur Gesundheit leuchtet
  const KH = 612, KO = 8, SCHNITT = .0118, KOERPER = (() => {
    const teile = [
      { v: 1, von: .485, k: [[.40, .052, .050], [.52, .050, .054], [.60, .052, .047], [.71, .053, .032], [.78, .056, .036], [.90, .058, .021], [.94, .060, .020], [.965, .064, .030], [.985, .068, .034]] },
      { v: 1, von: .172, k: [[.172, .100, .020], [.195, .118, .034], [.25, .136, .031], [.35, .156, .024], [.40, .164, .026], [.49, .182, .017], [.52, .187, .021], [.55, .188, .019], [.58, .186, .008]] },
      { von: .115, k: [[.115, 0, .027], [.14, 0, .028], [.155, 0, .045], [.175, 0, .094], [.20, 0, .108], [.26, 0, .104], [.32, 0, .092], [.39, 0, .074], [.44, 0, .082], [.485, 0, .096], [.505, 0, .085]] },
      { von: 0, k: [[0, 0, .014], [.010, 0, .032], [.033, 0, .046], [.06, 0, .049], [.088, 0, .044], [.112, 0, .034], [.130, 0, .020]] }];
    const lies = (k, t) => { for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) { const u = (t - k[i][0]) / (k[i + 1][0] - k[i][0]), e = u * u * (3 - 2 * u); return [k[i][1] + (k[i + 1][1] - k[i][1]) * u, k[i][2] + (k[i + 1][2] - k[i][2]) * e]; } return null; };
    const schnitte = []; for (let t = .985; t > 0; t -= SCHNITT) { let h = ''; for (const e of teile) { const w = t >= e.von && lies(e.k, t); if (w) for (const s of e.v ? [-1, 1] : [1]) h += `<ellipse cx="${(640 + s * w[0] * KH).toFixed(1)}" cy="${(KO + t * KH).toFixed(1)}" rx="${(w[1] * KH).toFixed(1)}" ry="${(w[1] * KH * .2).toFixed(1)}"/>`; } schnitte.push([1 - t, h]); }
    return schnitte;
  })();
  const FELDER = [['sauerstoff', 'Sauerstoff', 131, 144], ['essen', 'Essen', 289, 126], ['trinken', 'Trinken', 436, 126], ['koerper', 'Körpertemperatur', 806, 146], ['umgebung', 'Umgebung', 944, 104], ['atembar', 'Atembare Luft', 1068, 118], ['strahlung', 'Strahlung', 1196, 92]];
  const W = 1280, HOCH = 214, GRUND = 150, SCHRITT = 2, N = W / SCHRITT, TEMPO = 250;
  const buckel = (t, m0, b) => Math.exp(-((t - m0) ** 2) / (2 * b * b));
  // Zeit in Sekunden ab der Zacke. Bei schnellem Puls rücken die Wellen zusammen, die Zacke bleibt scharf
  function welle(ph, puls) { const T = 60 / puls, f = Math.sqrt(T / .833); let y = 0; for (const v of [0, -1]) { const t = (ph + v) * T; y += .13 * buckel(t, -.165 * f, .024 * f) - .12 * buckel(t, -.03, .0085) + buckel(t, 0, .0105) - .27 * buckel(t, .031, .01) + .25 * buckel(t, .27 * f, (t < .27 * f ? .052 : .036) * f); } return y; }

  function person(k) {
    k.append(bau(`<svg class="v-koerper" width="1280" height="640"></svg><div class="v-herzlicht"></div><svg class="v-herz" viewBox="0 0 42 40"><path d="M21 38C8 28 2 21 2 12.5 2 6 7 2 12 2c4 0 7 2 9 6 2-4 5-6 9-6 5 0 10 4 10 10.5C40 21 34 28 21 38z"/></svg><canvas class="v-ekg" width="${W}" height="${HOCH}"></canvas>
      <p class="v-wer"></p><div class="v-puls"><div class="v-licht"></div><p><b>Puls</b> <span></span></p></div><div class="v-gesund"><div class="v-licht">${WARN}<b></b><i>%</i></div><p>Gesundheit</p></div><p class="v-alarm gefahrfeld" hidden></p>
      <div class="v-felder">${FELDER.map(([n], i) => `<div class="v-feld" data-n="${n}"><div>${WARN}<b></b><i></i></div>${i < 3 ? '<u><s></s></u>' : ''}<p></p></div>`).join('')}</div><svg class="v-mehr" viewBox="0 0 44 12" aria-hidden="true"><path d="M4 2l18 8 18-8"/></svg>`));
    const q = s => k.querySelector(s), neu = merke(), felder = [...k.querySelectorAll('.v-feld')], C = q('.v-ekg').getContext('2d'), herz = q('.v-herz'), schein = q('.v-herzlicht'); felder.forEach((e, i) => aufBogen(e, FELDER[i][2], 528, FELDER[i][3]));
    const AKZENT = farbe('akzent'), HELL = farbe('text'), GRAU = farbe('leise'), spur = new Float32Array(N); let kopf = 0, phase = .5, rest = 0, puls = null, still = '';
    const weiter = n => { for (let i = 0; i < n; i++) { if (puls) { phase = (phase + SCHRITT / TEMPO * puls / 60) % 1; spur[kopf] = welle(phase, puls); } else spur[kopf] = 0; kopf = (kopf + 1) % N; } };
    function male(ganzHell) {
      C.clearRect(0, 0, W, HOCH); C.lineJoin = 'round'; C.lineCap = 'butt'; const LUECKE = ganzHell ? 0 : 22, TEILE = 14, n = N - LUECKE, H = i => GRUND - spur[i] * 122; let grenze = 0;
      for (let j = 0; j < TEILE; j++) {   // älteste zuerst, verblasst wie auf einem Leuchtschirm
        const a = grenze, al = ganzHell ? 1 : .2 + .8 * (j / (TEILE - 1)) ** 1.3; let b = Math.min(n - 1, Math.floor((j + 1) * n / TEILE)); while (b < n - 1 && Math.abs(spur[(kopf + LUECKE + b) % N]) > .04) b++; grenze = b;
        C.beginPath(); let vor = -1; for (let x = a; x <= b; x++) { const i = (kopf + LUECKE + x) % N; if (vor < 0 || i < vor) C.moveTo(i * SCHRITT, H(i)); else C.lineTo(i * SCHRITT, H(i)); vor = i; }
        C.strokeStyle = puls ? AKZENT : GRAU; C.globalAlpha = al * .22; C.lineWidth = 13; C.stroke(); C.globalAlpha = al; C.lineWidth = 4.5; C.stroke(); if (puls && j > TEILE - 5) { C.strokeStyle = HELL; C.globalAlpha = ganzHell ? .5 : (j - TEILE + 5) / 4 * .9; C.lineWidth = 1.8; C.stroke(); }
      }
      if (!ganzHell) { const i = (kopf - 1 + N) % N, punkt = (r, f, al) => { C.globalAlpha = al; C.fillStyle = f; C.beginPath(); C.arc(i * SCHRITT, H(i), r, 0, 7); C.fill(); }; punkt(15, puls ? AKZENT : GRAU, .3); punkt(6, puls ? HELL : GRAU, 1); }
      C.globalAlpha = 1; const s = puls && !ganzHell ? Math.exp(-phase * 60 / puls * 6.5) : 0;
      schein.style.transform = `scale(${(.72 + .4 * s).toFixed(3)})`; schein.style.opacity = puls ? (.35 + .65 * s).toFixed(3) : 0; herz.style.transform = `scale(${(1 + .24 * s).toFixed(3)})`;
    }
    return {
      ziel: null,
      zeichne(d) {
        const p = d.person, g = d.gefahr; if (!p) return; zeigeKnapp(d);
        const anfang = puls === null && p.puls && !k.dataset.da; if (puls && !p.puls) spur.fill(0); puls = p.puls; if (anfang) { weiter(N + 480); } if (!k.dataset.da) { k.dataset.da = 1; male(false); }
        neu('lage', d.still, v => { k.className = 'b-person' + (v ? ' still' : ''); }); neu('alarm', alarm(d, true), t => zeigeAlarm(q('.v-alarm'), t));
        neu('wer', [p.name, p.lage].filter(Boolean).join(', '), t => { q('.v-wer').textContent = t; });
        neu('puls', p.puls == null ? null : Math.round(p.puls), v => { q('.v-puls .v-licht').textContent = v ?? '–'; q('.v-puls span').textContent = v == null ? 'Kein Signal' : 'Schläge pro Minute'; k.classList.toggle('ohne-puls', v == null); });
        neu('gesund', (p.gesundheit == null ? '–' : ganz(p.gesundheit)) + '|' + g.gesundheit, () => { const e = q('.v-gesund'), v = p.gesundheit; e.classList.toggle('gefahrfeld', g.gesundheit); e.querySelector('b').textContent = v == null ? '–' : ganz(v); e.querySelector('i').textContent = v == null ? '' : '%'; e.lastChild.textContent = g.gesundheit ? 'Gesundheit niedrig' : 'Gesundheit'; q('.v-koerper').innerHTML = `<g>${KOERPER.map(([h, s]) => `<g class="${v != null && h - .015 <= v ? g.gesundheit ? 'rot' : 'an' : 'aus'}">${s}</g>`).join('')}</g>`; });
        FELDER.forEach(([n, titel], i) => neu(n, String(p[n] == null ? null : i < 3 ? ganz(p[n]) : p[n]) + !!g[n] + !!d.vorsicht[n], () => {
          const e = felder[i], v = p[n], rot = !!g[n], gelb = !!d.vorsicht[n] || (n === 'atembar' && v === false); e.classList.toggle('gefahrfeld', rot); e.classList.toggle('gelb', gelb); e.classList.toggle('leer', v == null);
          const w = v == null ? ['–', ''] : i < 3 ? ['' + ganz(v), '%'] : n === 'koerper' ? [zahl(v, 1), '°C'] : n === 'umgebung' ? [zahl(v), '°C'] : n === 'atembar' ? [v ? 'ja' : 'nein', ''] : [zahl(v, v % 1 ? 1 : 0), '']; e.querySelector('b').textContent = w[0]; e.querySelector('i').textContent = w[1];
          e.lastChild.textContent = titel + (rot || (gelb && i < 3) ? ' knapp' : ''); if (i < 3) e.querySelector('s').style.width = (v == null ? 0 : ganz(v)) + '%';
        }));
      },
      bild(t, dt, d, ruhig) {
        if (ruhig) { const z = 'r' + Math.round(puls || 0); if (still !== z) { still = z; weiter(N); male(true); } return; }
        still = ''; rest += dt * TEMPO / SCHRITT; const n = Math.floor(rest); rest -= n; if (n) { weiter(n); male(false); }
      },
    };
  }
  return { cockpit, person };
})();
