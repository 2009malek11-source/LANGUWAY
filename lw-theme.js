/* /admin (without .html) -> admin.html, so that <site>/admin opens the control center */
try { if (/\/admin\/?$/.test(location.pathname)) location.replace(location.pathname.replace(/\/admin\/?$/, '/admin.html') + location.search); } catch (e) { /* ignore */ }
/* Applies saved theme + display settings before first paint (no flash). Default: light, blue accent, gold buttons, full motion.
   Exposes LW_APPLY() (re-apply) and LW_COLORS() (site colour helpers, also used for the QR code). Settings live only in this browser (localStorage "lw.settings"). */
(function () {
  var D = document.documentElement;
  function rd(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function sys() { return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  function h2(hex) { var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return [h, s, l]; }
  function x2(h, s, l) { var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    function p(v) { return ('0' + Math.round((v + m) * 255).toString(16)).slice(-2); } return '#' + p(r) + p(g) + p(b); }
  /* returns { a, b } two accent colours (second = hue shifted) with lightness limited so text stays readable; dark=true lightens, otherwise darkens */
  window.LW_COLORS = function (hex, dark, maxL) {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex || '')) hex = '#1368d8';
    var v = h2(hex), l = dark ? Math.max(v[2], 0.62) : Math.min(v[2], maxL || 0.42), s = Math.max(v[1], 0.35);
    return { a: x2(v[0], s, l), b: x2((v[0] + 38) % 360, s, l) };
  };
  window.LW_APPLY = function () {
    var S = {}; try { S = JSON.parse(rd('lw.settings') || '{}') || {}; } catch (e) { S = {}; }
    var mode = rd('lw.theme') || 'light', th = mode === 'system' ? sys() : (mode === 'dark' ? 'dark' : 'light');
    D.setAttribute('data-theme', th);
    function en(v, list, def) { return list.indexOf(v) >= 0 ? v : def; }
    D.setAttribute('data-motion', en(S.motion, ['full', 'reduced', 'none'], 'full'));
    D.setAttribute('data-fs', en(S.fs, ['sm', 'md', 'lg', 'xl'], 'md'));
    D.setAttribute('data-round', en(S.round, ['sharp', 'md', 'full'], 'md'));
    D.setAttribute('data-cta', en(S.cta, ['gold', 'accent'], 'gold'));
    ['glass', 'fxHero', 'fxReveal', 'fxHover', 'fxPill'].forEach(function (k) { D.setAttribute('data-' + k.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); }), S[k] === false ? 'off' : 'on'); });
    var custom = typeof S.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(S.accent) && S.accent.toLowerCase() !== '#1368d8';
    if (custom) { var c = window.LW_COLORS(S.accent, th === 'dark'); D.style.setProperty('--blue', c.a); D.style.setProperty('--brand-grad', 'linear-gradient(90deg,' + c.a + ',' + c.b + ')'); }
    else { D.style.removeProperty('--blue'); D.style.removeProperty('--brand-grad'); }
  };
  window.LW_APPLY();
})();
