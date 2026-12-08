/* Home page: real progress card + guide tile. Nothing is simulated:
   - not connected  -> says so
   - not signed in  -> asks to sign in
   - signed in      -> reads the user's own saved progress through the central function my_sites() */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NAMES = { english: 'LanguWay English', german: 'LanguWay German', spanish: 'LanguWay Spanish' };
  var C = 2 * Math.PI * 34;
  function ring(n) { $('hp-num').textContent = n === null ? '–' : n + '/3'; $('hp-ring').setAttribute('stroke-dasharray', (n ? (n / 3) * C : 0).toFixed(1) + ' ' + C.toFixed(1)); }
  function msg(key) { var m = $('hp-msg'); m.setAttribute('data-i18n', key); m.textContent = LW.t(key); }
  function btn(key, href) { var b = $('hp-cont'); b.setAttribute('data-i18n', key); b.textContent = LW.t(key); b.setAttribute('href', href); b.removeAttribute('data-go'); }

  function render() {
    if (!LWID.enabled) { ring(null); msg('prog.off'); btn('prog.choose', 'learn.html'); return; }
    if (!LWID.signedIn()) { ring(null); msg('prog.signin'); btn('nav.signin', 'auth.html'); return; }
    LWID.rpc('my_sites').then(function (rows) {
      var seen = {}, last = null;
      (rows || []).forEach(function (r) { if (NAMES[r.site]) { seen[r.site] = 1; if (!last || new Date(r.updated) > new Date(last.updated)) last = r; } });
      ring(Object.keys(seen).length);
      if (last) { var m = $('hp-msg'); m.removeAttribute('data-i18n'); m.textContent = LW.t('acc.lastsync') + ' ' + new Date(last.updated).toLocaleDateString(LW.lang()) + ' · ' + NAMES[last.site]; var b = $('hp-cont'); b.removeAttribute('data-i18n'); b.textContent = LW.t('prog.cont') + ' →'; b.setAttribute('href', LW_CONFIG.sites[last.site]); b.setAttribute('data-go', last.site); }
      else { msg('prog.none'); btn('prog.choose', 'learn.html'); }
    }, function (er) { ring(null); var m = $('hp-msg'); m.removeAttribute('data-i18n'); m.textContent = LW.t('err.' + ((er && er.code) || 'server_error')); btn('prog.choose', 'learn.html'); });
  }
  document.addEventListener('DOMContentLoaded', function () {
    render();
    [].forEach.call(document.querySelectorAll('[data-act="guide"]'), function (b) { b.addEventListener('click', function () { if (LW.openGuide) LW.openGuide(); }); });
  });
})();
