/* Settings page: appearance, motion, text, install (PWA), share + QR. Everything is stored only in this browser (localStorage "lw.settings"). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, K = 'lw.settings';
  var DEF = { accent: '#1368d8', cta: 'gold', motion: 'full', glass: true, fxHero: true, fxReveal: true, fxHover: true, fxPill: true, fs: 'md', round: 'md', qrStyle: 'rounded', qrLogo: true, qrColor: 'follow', qrCustom: '#1d3fd4', msg: '' };
  var HEX = /^#[0-9a-fA-F]{6}$/;
  function load() {
    var s = {}; try { s = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { s = {}; }
    var o = Object.assign({}, DEF, s);
    function en(v, l, d) { return l.indexOf(v) >= 0 ? v : d; }
    o.cta = en(o.cta, ['gold', 'accent'], 'gold'); o.motion = en(o.motion, ['full', 'reduced', 'none'], 'full'); o.fs = en(o.fs, ['sm', 'md', 'lg', 'xl'], 'md'); o.round = en(o.round, ['sharp', 'md', 'full'], 'md');
    o.qrStyle = en(o.qrStyle, ['rounded', 'dots', 'square'], 'rounded'); o.qrColor = en(o.qrColor, ['follow', 'custom'], 'follow');
    if (!HEX.test(o.accent)) o.accent = DEF.accent; if (!HEX.test(o.qrCustom)) o.qrCustom = DEF.qrCustom; o.msg = String(o.msg || '').slice(0, 140);
    ['glass', 'fxHero', 'fxReveal', 'fxHover', 'fxPill', 'qrLogo'].forEach(function (k) { o[k] = o[k] !== false; });
    return o;
  }
  var S = load();
  function save() { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { /* storage blocked: settings last until reload */ } if (window.LW_APPLY) window.LW_APPLY(); qr(); }
  function radios(name, key, themeMode) {
    [].forEach.call(document.querySelectorAll('input[name="' + name + '"]'), function (r) {
      r.checked = r.value === (themeMode ? LW.themeMode() : S[key]);
      r.addEventListener('change', function () { if (!r.checked) return; if (themeMode) { LW.setThemeMode(r.value); qr(); } else { S[key] = r.value; save(); } });
    });
  }
  function checks(map) { Object.keys(map).forEach(function (id) { var c = $(id), k = map[id]; c.checked = !!S[k]; c.addEventListener('change', function () { S[k] = c.checked; save(); }); }); }
  function say(el, kind, key) { el.className = 'msg' + (kind ? ' ' + kind : ''); el.setAttribute('data-i18n', key); el.textContent = LW.t(key); }

  /* ---- appearance ---- */
  function paintSwatches() { [].forEach.call(document.querySelectorAll('.swatch[data-c]'), function (b) { b.style.background = b.getAttribute('data-c'); b.setAttribute('aria-pressed', b.getAttribute('data-c').toLowerCase() === S.accent.toLowerCase() ? 'true' : 'false'); }); $('acc-custom').value = S.accent; }
  function initLook() {
    radios('theme', null, true); radios('cta', 'cta'); radios('round', 'round'); checks({ 'fx-glass': 'glass' });
    [].forEach.call(document.querySelectorAll('.swatch[data-c]'), function (b) { b.addEventListener('click', function () { S.accent = b.getAttribute('data-c'); paintSwatches(); save(); }); });
    $('acc-custom').addEventListener('input', function () { S.accent = $('acc-custom').value; paintSwatches(); save(); }); paintSwatches();
  }
  function initMotion() { radios('motion', 'motion'); checks({ 'fx-hero': 'fxHero', 'fx-reveal': 'fxReveal', 'fx-hover': 'fxHover', 'fx-pill': 'fxPill' }); }
  function initText() {
    var sel = $('set-lang'); Object.keys(LW.LANGS).forEach(function (k) { sel.appendChild(LW.el('option', { value: k, text: LW.LANGS[k] })); }); sel.value = LW.lang();
    sel.addEventListener('change', function () { LW.setLang(sel.value); }); LW.onLang(function (l) { sel.value = l; });
    radios('fs', 'fs');
  }

  /* ---- install ---- */
  var DEVS = ['ios-safari', 'ios-other', 'and-chrome', 'and-samsung', 'and-firefox', 'desk-chromium', 'desk-safari', 'desk-firefox'];
  function detect() {
    var u = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1);
    if (ios) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(u) ? 'ios-other' : 'ios-safari';
    if (/Android/.test(u)) return /SamsungBrowser/.test(u) ? 'and-samsung' : /Firefox/.test(u) ? 'and-firefox' : 'and-chrome';
    if (/Firefox/.test(u)) return 'desk-firefox';
    if (/Safari/.test(u) && !/Chrome|Chromium|Edg|OPR/.test(u)) return 'desk-safari';
    return 'desk-chromium';
  }
  var N = { 'ios-safari': 5, 'ios-other': 2, 'and-chrome': 3, 'and-samsung': 3, 'and-firefox': 3, 'desk-chromium': 3, 'desk-safari': 2, 'desk-firefox': 2 };
  function steps() {
    var d = $('i-dev').value, ol = $('i-steps'); ol.textContent = '';
    for (var i = 1; i <= N[d]; i++) {
      var li = LW.el('li', {}, [LW.el('span', { text: LW.t('set.ins.' + d + '.' + i) })]), ik = 'set.ins.' + d + '.' + i + '.if';
      if (LW.t(ik) !== ik) li.appendChild(LW.el('p', { class: 'ins-if small' }, [LW.el('strong', { text: LW.t('set.i.if') + ' ' }), LW.t(ik)]));
      ol.appendChild(li);
    }
  }
  function initInstall() {
    var dev = $('i-dev'), btn = $('i-btn'), msg = $('i-msg'); dev.value = detect(); steps(); dev.addEventListener('change', steps); LW.onLang(steps);
    function state() {
      if (LW.isInstalled()) { btn.disabled = true; say(msg, 'ok', 'set.i.done'); }
      else if (LW.install.event) say(msg, 'ok', 'set.i.ready');
    }
    state(); document.addEventListener('lw-install-ready', state);
    document.addEventListener('lw-installed', function () { say(msg, 'ok', 'set.i.ok'); });
    btn.addEventListener('click', function () {
      var ev = LW.install.event;
      if (!ev) { say(msg, 'err', 'set.i.nosup'); $('i-dev').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('i-dev').focus(); return; }
      ev.prompt(); ev.userChoice.then(function (c) { LW.install.event = null; say(msg, c.outcome === 'accepted' ? 'ok' : '', c.outcome === 'accepted' ? 'set.i.ok' : 'set.i.cancel'); });
    });
  }

  /* ---- share + QR ---- */
  var URLX = location.origin + location.pathname.replace(/[^/]*$/, '');
  function msgText() { return S.msg || LW.t('set.sh.msgdef'); }
  function links() {
    var box = $('sh-links'); box.textContent = ''; var t = encodeURIComponent(msgText()), u = encodeURIComponent(URLX);
    [['set.sh.wa', 'https://wa.me/?text=' + t + '%20' + u], ['set.sh.tg', 'https://t.me/share/url?url=' + u + '&text=' + t], ['set.sh.x', 'https://twitter.com/intent/tweet?text=' + t + '&url=' + u],
     ['set.sh.fb', 'https://www.facebook.com/sharer/sharer.php?u=' + u], ['set.sh.mail', 'mailto:?subject=LANGUWAY&body=' + t + '%20' + u], ['set.sh.sms', 'sms:?&body=' + t + '%20' + u]].forEach(function (x) {
      box.appendChild(LW.el('a', { class: 'chip', href: x[1], target: '_blank', rel: 'noopener noreferrer', text: LW.t(x[0]) }));
    });
  }
  var lastSvg = '';
  function qrColors() {
    var base = S.qrColor === 'custom' ? S.qrCustom : S.accent, c = window.LW_COLORS(base, false, 0.36);
    if (S.qrColor === 'custom') return [c.a, c.a];
    return [c.a, c.b];
  }
  function qr() {
    if (!$('qr-img') || !window.LWQR) return; var col = qrColors();
    var svg = LWQR.svg(URLX, { style: S.qrStyle, c1: col[0], c2: col[1], logo: S.qrLogo });
    if (!svg) { $('qr-img').hidden = true; $('qr-err').hidden = false; lastSvg = ''; return; }
    $('qr-img').hidden = false; $('qr-err').hidden = true; lastSvg = svg; $('qr-img').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function download(name, href) { var a = LW.el('a', { href: href, download: name }); document.body.appendChild(a); a.click(); a.remove(); }
  function initShare() {
    var link = $('sh-link'), txt = $('sh-text'); link.value = URLX; txt.value = S.msg; txt.setAttribute('placeholder', LW.t('set.sh.msgdef'));
    txt.addEventListener('input', function () { S.msg = txt.value.slice(0, 140); try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { /* ignore */ } links(); });
    LW.onLang(function () { txt.setAttribute('placeholder', LW.t('set.sh.msgdef')); links(); });
    $('sh-copy').addEventListener('click', function () {
      var m = $('sh-msg'), fallback = function () { link.focus(); link.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } say(m, ok ? 'ok' : 'err', ok ? 'set.sh.copied' : 'set.sh.copyfail'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(URLX).then(function () { say(m, 'ok', 'set.sh.copied'); }, fallback); else fallback();
    });
    if (navigator.share) { var nb = $('sh-native'); nb.hidden = false; nb.addEventListener('click', function () { navigator.share({ title: 'LANGUWAY', text: msgText(), url: URLX }).catch(function () { /* cancelled */ }); }); }
    var so = document.getElementById('set-out');
    if (so && window.LWID && LWID.signedIn()) { so.hidden = false; so.addEventListener('click', function () { LWID.logout().then(function () { location.replace('index.html'); }); }); }
    links(); radios('qrstyle', 'qrStyle'); radios('qrcolor', 'qrColor'); checks({ 'qr-logo': 'qrLogo' });
    $('qr-custom').value = S.qrCustom; $('qr-custom').addEventListener('input', function () { S.qrCustom = $('qr-custom').value; S.qrColor = 'custom'; [].forEach.call(document.querySelectorAll('input[name="qrcolor"]'), function (r) { r.checked = r.value === 'custom'; }); save(); });
    $('qr-svg').addEventListener('click', function () { if (lastSvg) download('languway-qr.svg', URL.createObjectURL(new Blob([lastSvg], { type: 'image/svg+xml' }))); });
    $('qr-png').addEventListener('click', function () {
      if (!lastSvg) return; var im = new Image();
      im.onload = function () { var c = document.createElement('canvas'); c.width = c.height = 1024; var x = c.getContext('2d'); x.drawImage(im, 0, 0, 1024, 1024); c.toBlob(function (b) { if (b) download('languway-qr.png', URL.createObjectURL(b)); }, 'image/png'); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(lastSvg);
    });
    qr();
  }

  function initAccount() {
    $('set-consent').addEventListener('click', function () { LW.resetConsent(); });
    $('set-reset').addEventListener('click', function () {
      try { localStorage.removeItem(K); localStorage.removeItem('lw.theme'); } catch (e) { /* ignore */ }
      if (window.LW_APPLY) window.LW_APPLY(); LW.setThemeMode('light'); location.hash = ''; location.reload();
    });
    try { if (sessionStorage.getItem('lw.reset')) { sessionStorage.removeItem('lw.reset'); } } catch (e) { /* ignore */ }
  }
  document.addEventListener('DOMContentLoaded', function () { initLook(); initMotion(); initText(); initInstall(); initShare(); initAccount(); });
})();
