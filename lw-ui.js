/* LANGUWAY MAIN – shared UI: theme, language (i18n), navigation, consent, anonymous statistics, reveal animations. */
(function () {
  'use strict';
  var LANGS = { en: 'English', ar: 'العربية', de: 'Deutsch', es: 'Español' };
  var RTL = { ar: 1 };
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsw(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  var D = window.LW_I18N || { en: {} };
  var LW = window.LW = { LANGS: LANGS, cbs: [] };

  /* ---------- tiny DOM helper (always textContent; never innerHTML with data) ---------- */
  LW.el = function (tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in (attrs || {})) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    }
    [].concat(kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  };

  /* ---------- i18n ---------- */
  LW.lang = function () { return document.documentElement.getAttribute('lang') || 'en'; };
  LW.t = function (key, lang) { var l = lang || LW.lang(); return (D[l] && D[l][key]) || (D.en && D.en[key]) || key; };
  function detect() {
    var c = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    c = String(c).slice(0, 2).toLowerCase(); return LANGS[c] ? c : 'en';
  }
  function apply(lang) {
    var h = document.documentElement; h.setAttribute('lang', lang); h.setAttribute('dir', RTL[lang] ? 'rtl' : 'ltr');
    [].forEach.call(document.querySelectorAll('[data-i18n]'), function (n) { n.textContent = LW.t(n.getAttribute('data-i18n'), lang); });
    [].forEach.call(document.querySelectorAll('[data-i18n-ph]'), function (n) { n.setAttribute('placeholder', LW.t(n.getAttribute('data-i18n-ph'), lang)); });
    [].forEach.call(document.querySelectorAll('[data-i18n-aria]'), function (n) { n.setAttribute('aria-label', LW.t(n.getAttribute('data-i18n-aria'), lang)); });
    var tk = document.body.getAttribute('data-title'); if (tk) document.title = LW.t(tk, lang) + ' · LANGUWAY';
    var sel = document.getElementById('lw-lang'); if (sel) sel.value = lang;
    LW.cbs.forEach(function (f) { try { f(lang); } catch (e) { /* keep going */ } });
  }
  LW.setLang = function (lang) { if (!LANGS[lang]) return; lsw('lw.ui', lang); apply(lang); };
  LW.onLang = function (f) { LW.cbs.push(f); };

  /* ---------- theme (dark by default, choice saved) ---------- */
  function paintTheme(t) { [].forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (b) { b.setAttribute('aria-checked', t === 'dark' ? 'true' : 'false'); }); var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'light' ? '#f4f7ff' : '#050a1c'); }
  function setMode(m) { lsw('lw.theme', m); if (window.LW_APPLY) window.LW_APPLY(); paintTheme(LW.theme()); }
  LW.setThemeMode = setMode;
  LW.themeMode = function () { return ls('lw.theme') || 'light'; };
  LW.theme = function () { return document.documentElement.getAttribute('data-theme') || 'light'; };
  if (window.matchMedia) { try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (LW.themeMode() === 'system') setMode('system'); }); } catch (e) { /* old browser */ } }

  /* ---------- install prompt + service worker (PWA) ---------- */
  LW.install = { event: null };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); LW.install.event = e; document.dispatchEvent(new Event('lw-install-ready')); });
  window.addEventListener('appinstalled', function () { LW.install.event = null; document.dispatchEvent(new Event('lw-installed')); });
  LW.isInstalled = function () { return !!((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone); };
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* the site works without it */ }); });
  }

  /* ---------- consent + anonymous statistics (only if the central project is connected) ---------- */
  LW.consent = function () { try { return JSON.parse(ls('lw.consent') || 'null'); } catch (e) { return null; } };
  var q = [], timer = 0;
  function dev() { return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop'; }
  function browser() { var u = navigator.userAgent; return /Edg\//.test(u) ? 'edge' : /OPR\//.test(u) ? 'opera' : /Firefox\//.test(u) ? 'firefox' : /Chrome\//.test(u) ? 'chrome' : /Safari\//.test(u) ? 'safari' : 'other'; }
  function osName() { var u = navigator.userAgent; return /Android/.test(u) ? 'android' : /iPhone|iPad|iPod/.test(u) ? 'ios' : /Windows/.test(u) ? 'windows' : /Mac OS/.test(u) ? 'macos' : /CrOS/.test(u) ? 'chromeos' : /Linux/.test(u) ? 'linux' : 'other'; }
  function scr() { var w = window.innerWidth || 1024; return w < 400 ? 'xs' : w < 600 ? 's' : w < 1000 ? 'm' : w < 1400 ? 'l' : 'xl'; }
  function pwa() { try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone ? 'yes' : 'no'; } catch (e) { return 'no'; } }
  function net() { try { return (navigator.connection && navigator.connection.effectiveType) || ''; } catch (e) { return ''; } }
  function scrub(t) { return String(t || '').replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[jwt]').replace(/(password|token|apikey|key|secret|authorization)["'=:\s]+[^\s"',;]+/gi, '$1=[x]').replace(/([?#][^\s)]*)/g, '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[mail]').slice(0, 400); }
  var seenErr = {}, errN = 0;
  function reportError(kind, msg, stack) {
    var m = scrub(msg), h = kind + m; if (seenErr[h] || errN >= 10) return; seenErr[h] = 1; errN++;
    if (!statsOn()) return;
    var page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
    LWID.rpcAnon('central_log_error', { p_site: LWID.cfg.siteId || 'main', p_errors: [{ kind: kind, msg: m, stack: scrub(stack).slice(0, 600), d: dev(), b: browser(), os: osName(), scr: scr(), pwa: pwa(), net: net(), v: 'main', ui: LW.lang(), route: page }] }).catch(function () { /* never throw from the monitor */ });
  }
  window.addEventListener('error', function (e) { reportError('js', e.message, e.error && e.error.stack); });
  window.addEventListener('unhandledrejection', function (e) { var r = e.reason; reportError('promise', r && (r.message || r.code || r), r && r.stack); });
  window.addEventListener('load', function () { setTimeout(function () { try { var n = performance.getEntriesByType('navigation')[0]; if (n) LW.track('perf', { load: Math.round(n.loadEventEnd), dom: Math.round(n.domContentLoadedEventEnd), ttfb: Math.round(n.responseStart) }); } catch (e) { /* ignore */ } }, 0); });
  function statsOn() { var c = LW.consent(); return !!(window.LWID && LWID.enabled && c && c.stats === true); }
  LW.track = function (name, props) {
    if (!statsOn()) return;
    q.push(Object.assign({ n: String(name).slice(0, 40), d: dev(), b: browser(), os: osName(), scr: scr(), pwa: pwa(), net: net(), v: 'main', ui: LW.lang(), day: new Date().toISOString().slice(0, 10) }, props || {}));
    if (q.length > 50) q.shift(); clearTimeout(timer); timer = setTimeout(flush, 8000);
  };
  function flush(keep) {
    if (!statsOn() || !q.length) return; var batch = q; q = [];
    LWID.rpcAnon('central_log', { p_site: LWID.cfg.siteId || 'main', p_events: batch }, !!keep).catch(function () { /* statistics must never break the page */ });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(true); });

  /* session heartbeat (same consent as the statistics): start + a ping each minute while the page is visible; lets the admin see real usage time */
  var SID = ''; try { SID = sessionStorage.getItem('lw.sid') || ''; if (!SID) { SID = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); sessionStorage.setItem('lw.sid', SID); } } catch (e) { SID = ''; }
  function sessInfo() {
    var i = { d: dev(), b: browser(), os: osName(), scr: scr(), w: window.innerWidth, h: window.innerHeight, dl: (navigator.language || '').slice(0, 10), pwa: pwa(), net: net(), ui: LW.lang(), v: 'main' };
    try { if (navigator.connection && navigator.connection.rtt != null) i.rtt = navigator.connection.rtt; var n = performance.getEntriesByType('navigation')[0]; if (n && n.loadEventEnd) { i.load = Math.round(n.loadEventEnd); i.ttfb = Math.round(n.responseStart); } } catch (e) { /* ignore */ }
    return i;
  }
  function beat() {
    if (!SID || !statsOn() || document.visibilityState === 'hidden') return;
    var a = { p_site: LWID.cfg.siteId || 'main', p_sid: SID, p_info: sessInfo() };
    (LWID.signedIn() ? LWID.rpc('central_session', a) : LWID.rpcAnon('central_session', a)).catch(function () { /* never break the page */ });
  }
  setTimeout(beat, 2500); setInterval(beat, 60000);

  function consentBanner() {
    if (!(window.LWID && LWID.enabled) || LW.consent()) return;
    var b = LW.el('div', { class: 'card banner', role: 'dialog', 'aria-labelledby': 'cb-t' }, [
      LW.el('h3', { id: 'cb-t', 'data-i18n': 'consent.title', text: LW.t('consent.title') }),
      LW.el('p', { class: 'small muted', 'data-i18n': 'consent.text', text: LW.t('consent.text') }),
      LW.el('div', { class: 'row' }, [
        LW.el('button', { class: 'btn primary sm', type: 'button', 'data-i18n': 'consent.yes', text: LW.t('consent.yes'), onclick: function () { lsw('lw.consent', JSON.stringify({ stats: true, at: new Date().toISOString() })); b.remove(); LW.track('view', { s: document.body.getAttribute('data-page') || '' }); } }),
        LW.el('button', { class: 'btn sm', type: 'button', 'data-i18n': 'consent.no', text: LW.t('consent.no'), onclick: function () { lsw('lw.consent', JSON.stringify({ stats: false, at: new Date().toISOString() })); b.remove(); } }),
        LW.el('a', { class: 'small', href: 'privacy.html', 'data-i18n': 'footer.privacy', text: LW.t('footer.privacy') })
      ])]);
    document.body.appendChild(b);
  }
  LW.resetConsent = function () { try { localStorage.removeItem('lw.consent'); } catch (e) { /* ignore */ } consentBanner(); };

  /* ---------- language suggestion (never switches silently) ---------- */
  function suggest(d) {
    if (d === 'en' || ls('lw.ui') || ls('lw.suggested')) return; lsw('lw.suggested', '1');
    var b = LW.el('div', { class: 'card banner', role: 'dialog', 'aria-label': 'Language' }, [
      LW.el('p', { text: LW.t('lang.suggest', d) }),
      LW.el('div', { class: 'row' }, [
        LW.el('button', { class: 'btn primary sm', type: 'button', text: LANGS[d], onclick: function () { LW.setLang(d); b.remove(); } }),
        LW.el('button', { class: 'btn sm', type: 'button', text: 'English', onclick: function () { lsw('lw.ui', 'en'); b.remove(); } })
      ])]);
    document.body.appendChild(b);
  }

  /* ---------- drawer (side menu), bottom navigation, user chip ---------- */
  function drawerInit() {
    var mb = document.getElementById('lw-menu'), dr = document.getElementById('lw-drawer'), sc = document.getElementById('lw-scrim'), cl = document.getElementById('lw-close');
    if (!mb || !dr || !sc) return;
    function set(o) { dr.classList.toggle('open', o); sc.classList.toggle('open', o); mb.setAttribute('aria-expanded', o ? 'true' : 'false'); if (o) { cl.focus(); } else { mb.focus(); } }
    mb.addEventListener('click', function () { set(!dr.classList.contains('open')); });
    sc.addEventListener('click', function () { set(false); }); cl.addEventListener('click', function () { set(false); });
    dr.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a'); if (a && a.getAttribute('href').charAt(0) !== '#') set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dr.classList.contains('open')) set(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900 && dr.classList.contains('open')) set(false); });
  }
  function bottomNavInit(page) {
    var bn = document.getElementById('lw-bnav'); if (!bn) return;
    var links = [].slice.call(bn.querySelectorAll('a'));
    function mark() {
      var key = page === 'home' ? 'home' : page === 'learn' ? 'learn' : page === 'help' ? 'help' : page === 'settings' ? 'settings' : page === 'account' ? (location.hash === '#stats' ? 'stats' : '') : '';
      var idx = -1; links.forEach(function (a, i) { var on = a.getAttribute('data-bn') === key; if (on) { idx = i; a.setAttribute('aria-current', 'page'); } else a.removeAttribute('aria-current'); });
      var pill = bn.querySelector('.pill'); if (pill) { pill.hidden = idx < 0; if (idx >= 0) bn.style.setProperty('--i', idx); }
    }
    mark(); window.addEventListener('hashchange', mark);
  }
  function userInit() {
    var signed = !!(window.LWID && LWID.signedIn()), s = signed ? (LWID.session() || {}) : {};
    var label = String(s.name || s.email || '').trim();
    var av = document.getElementById('lw-avatar'), dav = document.getElementById('dr-avatar'), acct = document.getElementById('lw-acct');
    var href = signed ? 'account.html' : 'auth.html';
    if (av) { av.setAttribute('href', href); av.setAttribute('data-i18n-aria', signed ? 'nav.account' : 'nav.signin'); av.setAttribute('aria-label', LW.t(signed ? 'nav.account' : 'nav.signin')); if (signed && label) av.textContent = label.charAt(0); }
    if (dav && signed && label) dav.textContent = label.charAt(0);
    if (acct) { acct.setAttribute('data-i18n', signed ? 'nav.account' : 'nav.signin'); acct.textContent = LW.t(signed ? 'nav.account' : 'nav.signin'); acct.setAttribute('href', href); }
    var nm = document.getElementById('dr-name'), ml = document.getElementById('dr-mail'), din = document.getElementById('dr-in'), dout = document.getElementById('dr-out');
    if (signed) {
      if (nm) { nm.removeAttribute('data-i18n'); nm.textContent = s.name || s.email || ''; } if (ml) ml.textContent = s.name ? (s.email || '') : '';
      if (din) din.hidden = true; if (dout) { dout.hidden = false; dout.addEventListener('click', function () { LWID.logout().then(function () { window.location.replace('index.html'); }); }); }
    }
  }

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    var page = document.body.getAttribute('data-page') || '';
    var saved = ls('lw.ui'); apply(saved && LANGS[saved] ? saved : 'en');
    var sel = document.getElementById('lw-lang');
    if (sel) { Object.keys(LANGS).forEach(function (k) { sel.appendChild(LW.el('option', { value: k, text: LANGS[k] })); }); sel.value = LW.lang(); sel.addEventListener('change', function () { LW.setLang(sel.value); }); }
    [].forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (b) { b.addEventListener('click', function () { setMode(LW.theme() === 'light' ? 'dark' : 'light'); }); });
    paintTheme(LW.theme());
    drawerInit(); bottomNavInit(page);
    [].forEach.call(document.querySelectorAll('.nav a, .dr-nav a'), function (a) { if (a.getAttribute('data-page') === page) a.setAttribute('aria-current', 'page'); });
    userInit();
    [].forEach.call(document.querySelectorAll('.year'), function (n) { n.textContent = new Date().getFullYear(); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .12 });
      [].forEach.call(document.querySelectorAll('.reveal'), function (n) { io.observe(n); });
    } else { [].forEach.call(document.querySelectorAll('.reveal'), function (n) { n.classList.add('in'); }); }
    /* outbound project links are counted (anonymously, after consent) */
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[data-go]'); if (a) LW.track('go', { s: a.getAttribute('data-go') }); });
    consentBanner(); suggest(detect());
    LW.track('view', { s: page });
  });
  /* theme is applied before first paint by the tiny script in <head> (lw-theme.js) */
})();
