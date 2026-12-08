/* Page logic for auth.html and account.html. All dynamic text goes through textContent. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function say(node, kind, key) { if (!node) return; node.className = 'msg' + (kind ? ' ' + kind : ''); node.setAttribute('data-i18n', key || ''); node.textContent = key ? LW.t(key) : ''; }
  function errKey(e) { return 'err.' + ((e && e.code) || 'server_error'); }
  function offNotice(id) { var n = $(id); if (n) n.hidden = !!LWID.enabled; }

  /* ================= AUTH ================= */
  function auth() {
    offNotice('id-off');
    var forms = { login: $('f-login'), signup: $('f-signup'), forgot: $('f-forgot'), reset: $('f-reset') };
    function show(name) {
      Object.keys(forms).forEach(function (k) { forms[k].hidden = k !== name; });
      [].forEach.call(document.querySelectorAll('.tab'), function (t) { t.setAttribute('aria-selected', t.getAttribute('data-tab') === name ? 'true' : 'false'); });
      var tabs = $('auth-tabs'); if (tabs) tabs.hidden = (name === 'reset');
    }
    [].forEach.call(document.querySelectorAll('.tab'), function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-tab')); }); });
    var fl = $('go-forgot'); if (fl) fl.addEventListener('click', function () { show('forgot'); });
    if (!LWID.enabled) [].forEach.call(document.querySelectorAll('form button[type=submit]'), function (b) { b.disabled = true; });

    var kind = LWID.consumeHash();
    if (kind === 'recovery') { show('reset'); }
    else if (kind) { window.location.replace('account.html'); return; }
    else if (LWID.signedIn()) { window.location.replace('account.html'); return; }
    else show('login');

    function busy(form, on) { [].forEach.call(form.querySelectorAll('button[type=submit]'), function (b) { b.disabled = on || !LWID.enabled; }); }

    forms.login.addEventListener('submit', function (e) {
      e.preventDefault(); var m = forms.login.querySelector('.msg'), em = $('l-email').value.trim(), pw = $('l-pass').value;
      if (!LWID.emailOk(em)) return say(m, 'err', 'err.bad_email');
      busy(forms.login, true); say(m, '', 'msg.wait');
      LWID.login(em, pw).then(function () { window.location.replace('account.html'); }, function (er) { busy(forms.login, false); say(m, 'err', errKey(er)); });
    });
    forms.signup.addEventListener('submit', function (e) {
      e.preventDefault(); var m = forms.signup.querySelector('.msg');
      var nm = $('s-name').value.trim(), em = $('s-email').value.trim(), pw = $('s-pass').value, pw2 = $('s-pass2').value;
      if (!LWID.emailOk(em)) return say(m, 'err', 'err.bad_email');
      var pi = LWID.passwordIssue(pw); if (pi) return say(m, 'err', 'err.' + pi);
      if (pw !== pw2) return say(m, 'err', 'err.pw_mismatch');
      if (!$('s-terms').checked || !$('s-age').checked) return say(m, 'err', 'err.need_terms');
      busy(forms.signup, true); say(m, '', 'msg.wait');
      LWID.signup(nm, em, pw).then(function (r) { if (r.verify) { busy(forms.signup, false); say(m, 'ok', 'msg.check_email'); } else window.location.replace('account.html'); },
        function (er) { busy(forms.signup, false); say(m, 'err', errKey(er)); });
    });
    forms.forgot.addEventListener('submit', function (e) {
      e.preventDefault(); var m = forms.forgot.querySelector('.msg'), em = $('f-email').value.trim();
      if (!LWID.emailOk(em)) return say(m, 'err', 'err.bad_email');
      busy(forms.forgot, true); say(m, '', 'msg.wait');
      /* the same neutral answer is shown whether or not the address exists */
      LWID.recover(em).then(function () { busy(forms.forgot, false); say(m, 'ok', 'msg.recover_sent'); }, function (er) { busy(forms.forgot, false); say(m, er.code === 'rate_limited' || er.code === 'network' ? 'err' : 'ok', er.code === 'rate_limited' || er.code === 'network' ? errKey(er) : 'msg.recover_sent'); });
    });
    forms.reset.addEventListener('submit', function (e) {
      e.preventDefault(); var m = forms.reset.querySelector('.msg'), pw = $('r-pass').value, pw2 = $('r-pass2').value;
      var pi = LWID.passwordIssue(pw); if (pi) return say(m, 'err', 'err.' + pi);
      if (pw !== pw2) return say(m, 'err', 'err.pw_mismatch');
      busy(forms.reset, true);
      LWID.setPassword(pw).then(function () { say(m, 'ok', 'msg.pw_changed'); setTimeout(function () { window.location.replace('account.html'); }, 1200); }, function (er) { busy(forms.reset, false); say(m, 'err', errKey(er)); });
    });
  }

  /* ================= ACCOUNT ================= */
  function account() {
    offNotice('id-off');
    var out = $('acc-out'), main = $('acc-main');
    if (!LWID.signedIn()) { out.hidden = false; main.hidden = true; return; }
    out.hidden = true; main.hidden = false;
    var S = LWID.session(); $('acc-email').textContent = S.email || '';

    function load() {
      if (!LWID.enabled) return;
      LWID.rpc('profile_get').then(function (p) {
        p = p || {}; $('p-name').value = p.display_name || S.name || '';
        $('p-ui').value = p.ui_lang || LW.lang(); $('p-explain').value = p.explain_lang || LW.lang(); $('p-age').value = p.age_band || '';
        if (p.ui_lang && LW.LANGS[p.ui_lang] && !localStorage.getItem('lw.ui')) LW.setLang(p.ui_lang);
      }, function (er) { if (er.code === 'session') { LWID.logout(); window.location.replace('auth.html'); } });
      LWID.rpc('my_sites').then(function (rows) { renderSites(rows || []); }, function () { renderSites([]); });
    }
    function renderSites(rows) {
      var box = $('acc-sites'); box.textContent = '';
      var names = { english: 'LanguWay English', german: 'LanguWay German', spanish: 'LanguWay Spanish' };
      var by = {}; rows.forEach(function (r) { by[r.site] = r; });
      ['english', 'german', 'spanish'].forEach(function (k) {
        var r = by[k];
        box.appendChild(LW.el('div', { class: 'card a-' + ({ english: 'en', german: 'de', spanish: 'es' })[k] }, [
          LW.el('h3', { text: names[k] }),
          LW.el('p', { class: 'small muted', text: r ? LW.t('acc.lastsync') + ' ' + new Date(r.updated).toLocaleDateString(LW.lang()) : LW.t('acc.nodata') }),
          LW.el('a', { class: 'btn sm', href: LW_CONFIG.sites[k], 'data-go': k, text: LW.t('btn.open') })]));
      });
    }
    $('f-profile').addEventListener('submit', function (e) {
      e.preventDefault(); var m = $('f-profile').querySelector('.msg');
      if (!LWID.enabled) return say(m, 'err', 'err.not_connected');
      LWID.rpc('profile_put', { p_name: $('p-name').value, p_ui: $('p-ui').value, p_explain: $('p-explain').value, p_age: $('p-age').value })
        .then(function () { LW.setLang($('p-ui').value); say(m, 'ok', 'msg.saved'); }, function (er) { say(m, 'err', errKey(er)); });
    });
    $('b-export').addEventListener('click', function () {
      var m = $('data-msg'); if (!LWID.enabled) return say(m, 'err', 'err.not_connected');
      LWID.rpc('my_export').then(function (d) {
        var a = LW.el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })), download: 'my-languway-data.json' });
        document.body.appendChild(a); a.click(); a.remove(); say(m, 'ok', 'msg.exported');
      }, function (er) { say(m, 'err', errKey(er)); });
    });
    $('b-del-site').addEventListener('click', function () {
      var m = $('data-msg'), site = $('d-site').value; if (!LWID.enabled) return say(m, 'err', 'err.not_connected');
      if (!window.confirm(LW.t('acc.confirm_site'))) return;
      LWID.rpc('site_delete_my_data', { p_site: site }).then(function () { say(m, 'ok', 'msg.deleted'); load(); }, function (er) { say(m, 'err', errKey(er)); });
    });
    $('b-del-acct').addEventListener('click', function () {
      var m = $('data-msg'); if (!LWID.enabled) return say(m, 'err', 'err.not_connected');
      if ($('d-word').value.trim().toUpperCase() !== 'DELETE') return say(m, 'err', 'err.type_delete');
      if (!window.confirm(LW.t('acc.confirm_acct'))) return;
      LWID.rpc('delete_my_account').then(function () { return LWID.logout(); }).then(function () { window.location.replace('index.html'); }, function (er) { say(m, 'err', errKey(er)); });
    });
    $('b-logout').addEventListener('click', function () { LWID.logout().then(function () { window.location.replace('index.html'); }); });
    $('b-consent').addEventListener('click', function () { LW.resetConsent(); });
    load();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var p = document.body.getAttribute('data-page');
    if (p === 'auth') auth(); else if (p === 'account') account();
  });
})();
