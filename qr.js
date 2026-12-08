/* LWQR — small QR-code generator written for LANGUWAY (byte mode, versions 1-10, error-correction M/Q/H) with a rounded, logo-ready SVG renderer.
   No third-party code. Runs fully in the browser; the text never leaves the device. */
(function () {
  'use strict';
  var EXP = [], LOG = [], i, x = 1;
  for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function gen(n) { var p = [1], j, k; for (k = 0; k < n; k++) { var q = []; for (j = 0; j <= p.length; j++) q[j] = 0; for (j = 0; j < p.length; j++) { q[j] ^= p[j]; q[j + 1] ^= mul(p[j], EXP[k]); } p = q; } return p; }
  function rs(data, n) { var g = gen(n), r = [], k; for (k = 0; k < n; k++) r[k] = 0; data.forEach(function (d) { var f = d ^ r[0]; r.shift(); r.push(0); if (f) for (k = 0; k < n; k++) r[k] ^= mul(g[k + 1], f); }); return r; }
  /* [ecc codewords per block, blocks in group 1, data per block, blocks in group 2, data per block] */
  var T = {
    M: [0, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]],
    Q: [0, [13, 1, 13], [22, 1, 22], [18, 2, 17], [26, 2, 24], [18, 2, 15, 2, 16], [24, 4, 19], [18, 2, 14, 4, 15], [22, 4, 18, 2, 19], [20, 4, 16, 4, 17], [24, 6, 19, 2, 20]],
    H: [0, [17, 1, 9], [28, 1, 16], [22, 2, 13], [16, 4, 9], [22, 2, 11, 2, 12], [28, 4, 15], [26, 4, 13, 1, 14], [26, 4, 14, 2, 15], [24, 4, 12, 4, 13], [28, 6, 15, 2, 16]]
  };
  var FB = { L: 1, M: 0, Q: 3, H: 2 };
  var AL = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

  function dataCap(t) { return t[1] * t[2] + (t[3] || 0) * (t[4] || 0); }
  function bytesOf(str) { return window.TextEncoder ? Array.prototype.slice.call(new TextEncoder().encode(str)) : unescape(encodeURIComponent(str)).split('').map(function (c) { return c.charCodeAt(0); }); }

  function codewords(bytes, ver, lvl) {
    var t = T[lvl][ver], cap = dataCap(t), bits = [];
    function put(v, len) { for (var k = len - 1; k >= 0; k--) bits.push((v >> k) & 1); }
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    for (var z = 0; z < 4 && bits.length < cap * 8; z++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    var data = []; for (var p = 0; p < bits.length; p += 8) { var v = 0; for (var q = 0; q < 8; q++) v = (v << 1) | bits[p + q]; data.push(v); }
    for (var pad = 0; data.length < cap; pad++) data.push(pad % 2 ? 0x11 : 0xec);
    var blocks = [], pos = 0, g;
    for (g = 0; g < t[1]; g++) { blocks.push(data.slice(pos, pos + t[2])); pos += t[2]; }
    for (g = 0; g < (t[3] || 0); g++) { blocks.push(data.slice(pos, pos + t[4])); pos += t[4]; }
    var ecs = blocks.map(function (b) { return rs(b, t[0]); }), out = [], maxD = Math.max(t[2], t[4] || 0), k;
    for (k = 0; k < maxD; k++) blocks.forEach(function (b) { if (k < b.length) out.push(b[k]); });
    for (k = 0; k < t[0]; k++) ecs.forEach(function (e) { out.push(e[k]); });
    return out;
  }

  function matrix(ver, cw, lvl) {
    var n = 17 + 4 * ver, m = [], f = [], r, c;
    for (r = 0; r < n; r++) { m[r] = []; f[r] = []; for (c = 0; c < n; c++) { m[r][c] = 0; f[r][c] = false; } }
    function fn(xx, yy, v) { m[yy][xx] = v ? 1 : 0; f[yy][xx] = true; }
    function finder(cx, cy) { for (var dy = -1; dy <= 7; dy++) for (var dx = -1; dx <= 7; dx++) { var xx = cx + dx, yy = cy + dy; if (xx < 0 || yy < 0 || xx >= n || yy >= n) continue; fn(xx, yy, (dx >= 0 && dx <= 6 && (dy === 0 || dy === 6)) || (dy >= 0 && dy <= 6 && (dx === 0 || dx === 6)) || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)); } }
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
    for (c = 8; c < n - 8; c++) { fn(c, 6, c % 2 === 0); fn(6, c, c % 2 === 0); }
    var al = AL[ver], last = al.length - 1;
    al.forEach(function (ay, a) { al.forEach(function (ax, b) { if ((a === 0 && b === 0) || (a === 0 && b === last) || (a === last && b === 0)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) fn(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    function formatBits(mask) { var d = (FB[lvl] << 3) | mask, rem = d, k; for (k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537); return ((d << 10) | rem) ^ 0x5412; }
    function drawFormat(mask) {
      var b = formatBits(mask), k; function bit(j) { return ((b >>> j) & 1) === 1; }
      for (k = 0; k <= 5; k++) fn(8, k, bit(k)); fn(8, 7, bit(6)); fn(8, 8, bit(7)); fn(7, 8, bit(8)); for (k = 9; k < 15; k++) fn(14 - k, 8, bit(k));
      for (k = 0; k < 8; k++) fn(n - 1 - k, 8, bit(k)); for (k = 8; k < 15; k++) fn(8, n - 15 + k, bit(k)); fn(8, n - 8, true);
    }
    drawFormat(0);
    if (ver >= 7) { var rem = ver, k2; for (k2 = 0; k2 < 12; k2++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25); var vb = (ver << 12) | rem; for (k2 = 0; k2 < 18; k2++) { var bt = ((vb >>> k2) & 1) === 1, aa = n - 11 + (k2 % 3), bb = Math.floor(k2 / 3); fn(aa, bb, bt); fn(bb, aa, bt); } }
    /* place data */
    var bits = [], idx = 0, up = true; cw.forEach(function (b) { for (var k = 7; k >= 0; k--) bits.push((b >> k) & 1); });
    for (c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (var i2 = 0; i2 < n; i2++) { r = up ? n - 1 - i2 : i2; for (var k3 = 0; k3 < 2; k3++) { var cc = c - k3; if (!f[r][cc]) { m[r][cc] = idx < bits.length ? bits[idx++] : 0; } } } up = !up; }
    var data = m.map(function (row) { return row.slice(); });
    function mb(k, y, xx) { switch (k) { case 0: return (y + xx) % 2 === 0; case 1: return y % 2 === 0; case 2: return xx % 3 === 0; case 3: return (y + xx) % 3 === 0; case 4: return (Math.floor(y / 2) + Math.floor(xx / 3)) % 2 === 0; case 5: return (y * xx) % 2 + (y * xx) % 3 === 0; case 6: return ((y * xx) % 2 + (y * xx) % 3) % 2 === 0; default: return ((y + xx) % 2 + (y * xx) % 3) % 2 === 0; } }
    var best = -1, bestScore = 1e9, bestM = null;
    for (var mask = 0; mask < 8; mask++) {
      for (r = 0; r < n; r++) for (c = 0; c < n; c++) m[r][c] = (f[r][c] ? m[r][c] : (data[r][c] ^ (mb(mask, r, c) ? 1 : 0)));
      drawFormat(mask); var sc = penalty(m, n); if (sc < bestScore) { bestScore = sc; best = mask; bestM = m.map(function (row) { return row.slice(); }); }
    }
    return { n: n, m: bestM, f: f, mask: best, ver: ver };
  }
  function penalty(m, n) {
    var s = 0, r, c, k, run, dark = 0, pat1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], pat2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    function lines(get) { for (var a = 0; a < n; a++) { run = 1; for (var b = 1; b < n; b++) { if (get(a, b) === get(a, b - 1)) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; } for (var b2 = 0; b2 <= n - 11; b2++) { var ok1 = true, ok2 = true; for (k = 0; k < 11; k++) { var v = get(a, b2 + k); if (v !== pat1[k]) ok1 = false; if (v !== pat2[k]) ok2 = false; } if (ok1) s += 40; if (ok2) s += 40; } } }
    lines(function (a, b) { return m[a][b]; }); lines(function (a, b) { return m[b][a]; });
    for (r = 0; r < n - 1; r++) for (c = 0; c < n - 1; c++) { var v = m[r][c]; if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) s += 3; }
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) dark += m[r][c];
    s += (Math.ceil(Math.abs(dark * 20 - n * n * 10) / (n * n)) - 1) * 10; return s;
  }
  function make(text, lvl) {
    lvl = lvl || 'H'; var bytes = bytesOf(String(text));
    for (var v = 1; v <= 10; v++) { var cap = dataCap(T[lvl][v]); if (4 + (v < 10 ? 8 : 16) + 8 * bytes.length <= cap * 8) return matrix(v, codewords(bytes, v, lvl), lvl); }
    return null;
  }

  /* ---------- rounded SVG renderer ---------- */
  function rr(x, y, w, r) { return 'M' + (x + r) + ' ' + y + 'h' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r + 'v' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 -' + r + ' ' + r + 'h-' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 -' + r + ' -' + r + 'v-' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' -' + r + 'z'; }
  var HEX = /^#[0-9a-fA-F]{6}$/;
  function svg(text, o) {
    o = o || {}; var q = make(text, 'H'); if (!q) return null;
    var c1 = HEX.test(o.c1) ? o.c1 : '#1d3fd4', c2 = HEX.test(o.c2) ? o.c2 : c1, style = o.style === 'dots' || o.style === 'square' ? o.style : 'rounded';
    var n = q.n, M = 3, W = n + 2 * M, S = 10, d = '', ring = style === 'square' ? 0 : 1;
    var lg = o.logo !== false, L = lg ? (Math.floor(n * 0.2) | 1) : 0, a0 = Math.floor((n - L) / 2), a1 = a0 + L;
    var fin = [[0, 0], [n - 7, 0], [0, n - 7]];
    function inFinder(x, y) { return fin.some(function (p) { return x >= p[0] - 1 && x <= p[0] + 7 && y >= p[1] - 1 && y <= p[1] + 7; }); }
    var out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W * S + ' ' + W * S + '" width="' + W * S + '" height="' + W * S + '" role="img" aria-label="QR code">',
      '<defs><linearGradient id="qc" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="' + W * S + '" y2="' + W * S + '"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>',
      '<linearGradient id="qg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a1"/><stop offset=".5" stop-color="#e2b34a"/><stop offset="1" stop-color="#b07d1c"/></linearGradient>',
      '<radialGradient id="qb" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2a4cc8"/><stop offset="1" stop-color="#0a1330"/></radialGradient></defs>',
      '<rect width="' + W * S + '" height="' + W * S + '" rx="' + (style === 'square' ? 0 : 3.2 * S) + '" fill="#ffffff"/>'];
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (!q.m[y][x] || inFinder(x, y)) continue;
      if (lg && x >= a0 - 1 && x <= a1 && y >= a0 - 1 && y <= a1) continue;
      var px = (x + M) * S, py = (y + M) * S;
      if (style === 'dots') d += 'M' + (px + S / 2 - 4.7) + ' ' + (py + S / 2) + 'a4.7 4.7 0 1 0 9.4 0a4.7 4.7 0 1 0 -9.4 0z';
      else if (style === 'rounded') d += rr(px + 0.4, py + 0.4, S - 0.8, 3.4);
      else d += 'M' + px + ' ' + py + 'h' + S + 'v' + S + 'h-' + S + 'z';
    }
    out.push('<path fill="url(#qc)" d="' + d + '"/>');
    fin.forEach(function (p) {
      var fx = (p[0] + M) * S, fy = (p[1] + M) * S;
      out.push('<path fill="url(#qc)" fill-rule="evenodd" d="' + rr(fx, fy, 7 * S, ring ? (o.fo != null ? o.fo : 1.2) * S : 0) + rr(fx + S, fy + S, 5 * S, ring ? (o.fo != null ? o.fo * .65 : 0.8) * S : 0) + '"/>');
      out.push('<path fill="url(#qc)" d="' + rr(fx + 2 * S, fy + 2 * S, 3 * S, ring ? (o.fo != null ? o.fo * .46 : 0.55) * S : 0) + '"/>');
    });
    if (lg) {
      var lx = (a0 + M) * S, size = L * S, cx = lx + size / 2, k = size / 64 * 0.92;
      out.push('<rect x="' + (lx - 0.6 * S) + '" y="' + (lx - 0.6 * S) + '" width="' + (size + 1.2 * S) + '" height="' + (size + 1.2 * S) + '" rx="' + (size * 0.3) + '" fill="#ffffff"/>');
      out.push('<g transform="translate(' + (cx - 32 * k) + ' ' + (cx - 32 * k) + ') scale(' + k + ')"><circle cx="32" cy="32" r="29" fill="url(#qb)" stroke="url(#qg)" stroke-width="3"/>' +
        '<ellipse cx="32" cy="32" rx="29" ry="10" fill="none" stroke="url(#qg)" stroke-width="1.6" opacity=".7" transform="rotate(-24 32 32)"/>' +
        '<path d="M24 15v29h19" fill="none" stroke="url(#qg)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="46" cy="17" r="3.2" fill="url(#qg)"/></g>');
    }
    out.push('</svg>'); return out.join('');
  }
  window.LWQR = { make: make, svg: svg };
})();
