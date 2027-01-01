// Kleiner Leser und Schreiber für Protocol Buffers (proto3), gesteuert von felder.js.
'use strict';
const F = require('./felder');
const DRAHT = { varint: 0, bool: 0, double: 1, float: 5, string: 2 };
const LEER = { varint: 0, bool: false, double: 0, float: 0, string: '' };
const draht = t => (t in DRAHT ? DRAHT[t] : 2);

function lies(typ, buf) {
  const felder = F[typ], o = {};
  for (const [name, t, art] of Object.values(felder)) {
    if (art === '*') o[name] = [];
    else if (art === '' && t in LEER) o[name] = LEER[t];
  }
  let p = 0;
  const brauche = n => { if (p + n > buf.length) throw new Error('Meldung unvollständig'); };
  const varint = () => {
    let w = 0n, s = 0n;
    for (;;) {
      brauche(1);
      const b = buf[p++];
      w |= BigInt(b & 127) << s;
      if (!(b & 128)) return w;
      if ((s += 7n) > 63n) throw new Error('Zahl zu lang');
    }
  };
  const einzel = (t, w) => {
    if (w === 0) { const v = varint(); return t === 'bool' ? v !== 0n : Number(BigInt.asIntN(64, v)); }
    if (w === 5) { brauche(4); const v = buf.readFloatLE(p); p += 4; return v; }
    if (w === 1) { brauche(8); const v = buf.readDoubleLE(p); p += 8; return v; }
    const n = Number(varint()); brauche(n);
    const teil = buf.subarray(p, p + n); p += n;
    return t === 'string' ? teil.toString('utf8') : t in F ? lies(t, teil) : teil;
  };
  while (p < buf.length) {
    const kopf = Number(varint()), w = kopf & 7, feld = felder[kopf >>> 3];
    if (![0, 1, 2, 5].includes(w)) throw new Error('Unbekannter Feldtyp ' + w);
    if (!feld) { einzel('', w); continue; }
    const [name, t, art] = feld;
    if (art === '*' && w === 2 && draht(t) !== 2) {           // gepackte Zahlenliste
      const n = Number(varint()); brauche(n);
      const ende = p + n;
      while (p < ende) o[name].push(einzel(t, draht(t)));
    } else if (w !== draht(t)) einzel('', w);                  // Typ hat sich geändert: überspringen
    else if (art === '*') o[name].push(einzel(t, w));
    else o[name] = einzel(t, w);
  }
  return o;
}

function varintBytes(n) {
  let v = BigInt.asUintN(64, BigInt(Math.trunc(Number(n))));
  const b = [];
  do { let x = Number(v & 127n); v >>= 7n; if (v) x |= 128; b.push(x); } while (v);
  return Buffer.from(b);
}
function schreibe(typ, o) {
  const teile = [];
  const wert = (t, v) => {
    if (t === 'varint' || t === 'bool') return varintBytes(v);
    if (t === 'float') { const b = Buffer.alloc(4); b.writeFloatLE(v); return b; }
    if (t === 'double') { const b = Buffer.alloc(8); b.writeDoubleLE(v); return b; }
    const b = t === 'string' ? Buffer.from(v) : schreibe(t, v);
    return Buffer.concat([varintBytes(b.length), b]);
  };
  for (const [nr, [name, t, art]] of Object.entries(F[typ])) {
    const v = o[name];
    if (v === undefined || v === null) continue;
    if (art === '*' && draht(t) !== 2) {
      const b = Buffer.concat(v.map(x => wert(t, x)));
      if (b.length) teile.push(varintBytes(nr * 8 + 2), varintBytes(b.length), b);
    } else for (const x of art === '*' ? v : [v]) {
      if (art === '' && t in LEER && x === LEER[t]) continue;  // proto3 lässt Standardwerte weg
      teile.push(varintBytes(nr * 8 + draht(t)), wert(t, x));
    }
  }
  return Buffer.concat(teile);
}

const packe = b => { const k = Buffer.alloc(5); k.writeUInt32BE(b.length, 1); return Buffer.concat([k, b]); };
// Zerlegt den gRPC-Strom in einzelne Nachrichten
function zerleger(beiNachricht) {
  let rest = Buffer.alloc(0);
  return stueck => {
    rest = rest.length ? Buffer.concat([rest, stueck]) : stueck;
    while (rest.length >= 5) {
      const n = rest.readUInt32BE(1);
      if (n > 4194304) throw new Error('Nachricht zu groß');
      if (rest.length < 5 + n) return;
      if (rest[0] !== 0) throw new Error('Komprimierte Nachricht');
      const teil = rest.subarray(5, 5 + n);
      rest = rest.subarray(5 + n);
      beiNachricht(teil);
    }
  };
}
module.exports = { lies, schreibe, packe, zerleger };
