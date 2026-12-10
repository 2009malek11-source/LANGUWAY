/* LANGUWAY ID client (Supabase Auth over plain fetch; no third-party library).
   Uses the same session key and shape as the learning sites (lg.central.sess) so sign-in is shared on this origin.
   Inert until lw-config.js holds real values. Only the public anon key is ever used here. */
(function () {
  'use strict';
  var cfg = Object.assign({ enabled: false, url: '', anonKey: '', google: false }, window.LW_CONFIG || {});
  var valid = !!cfg.enabled && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url) && String(cfg.anonKey).length > 20;
  var SK = 'lg.central.sess';
  function ls(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsw(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  function lsd(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  function err(code, x) { var e = { code: code }; if (x) for (var k in x) e[k] = x[k]; return e; }

  function call(path, opt, token) {
    if (!valid) return Promise.reject(err('not_connected'));
    var ctl = window.AbortController ? new AbortController() : null, t = ctl && setTimeout(function () { ctl.abort(); }, 20000);
    var h = { 'content-type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + (token || cfg.anonKey) };
    return fetch(cfg.url + path, { method: opt.method || 'POST', signal: ctl ? ctl.signal : undefined, headers: h, body: opt.body === undefined ? undefined : JSON.stringify(opt.body) })
      .then(function (r) {
        if (t) clearTimeout(t);
        return r.text().then(function (x) { var j = null; try { j = x ? JSON.parse(x) : null; } catch (e) { /* not json */ } return { ok: r.ok, status: r.status, json: j }; });
      }, function () { if (t) clearTimeout(t); throw err('network'); });
  }
  function authErr(r) {
    var m = String((r.json && (r.json.msg || r.json.error_description || r.json.message)) || '').toLowerCase();
    if (/invalid login|invalid credentials/.test(m)) return err('bad_login');
    if (/already|registered/.test(m)) return err('email_taken');
    if (/confirm/.test(m)) return err('verify_email');
    if (/rate|too many|seconds/.test(m)) return err('rate_limited');
    if (/password/.test(m)) return err('weak_password');
    return err('server_error');
  }
  function sess() { return ls(SK); }
  function setSess(a, email, name) {
    var u = a.user || {};
    var s = { access: a.access_token, refresh: a.refresh_token, exp: Date.now() + (a.expires_in || 3600) * 1000 - 30000,
      email: email || u.email || '', name: name || (u.user_metadata && u.user_metadata.name) || '' };
    lsw(SK, s); return s;
  }
  function fresh() {
    var s = sess(); if (!s) return Promise.reject(err('session'));
    if (Date.now() < s.exp) return Promise.resolve(s);
    return call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: s.refresh } }).then(function (r) {
      if (!r.ok || !r.json || !r.json.access_token) { lsd(SK); throw err('session'); }
      return setSess(r.json, s.email, s.name);
    });
  }
  var COMMON = ['password', '12345678', '123456789', 'qwertyui', 'iloveyou', '11111111', 'abcdefgh', 'password1', 'languway'];
  function passwordIssue(p) {
    p = String(p || '');
    if (p.length < 8) return 'pw_short';
    if (p.length > 72) return 'pw_long';
    if (/^(.)\1+$/.test(p) || COMMON.indexOf(p.toLowerCase()) >= 0) return 'pw_common';
    return '';
  }
  function emailOk(e) { return /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(e || '')); }
  function redirect() { return encodeURIComponent(location.origin + location.pathname.replace(/[^/]*$/, '') + 'auth.html'); }


  /* ---------- Google (PKCE; Client Secret lives ONLY in the Supabase dashboard, never here) ---------- */
  var PK = 'lw.pkce', TERMS = 'draft-1';
  function b64u(buf) { var b = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) b += String.fromCharCode(a[i]); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function pkce() {
    var v = b64u(crypto.getRandomValues(new Uint8Array(48)));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)).then(function (h) { return { v: v, c: b64u(h) }; });
  }
  function backUrl(page) { return encodeURIComponent(location.origin + location.pathname.replace(/[^/]*$/, '') + page); }
  function googleOn() { return valid && cfg.google === true && !!window.crypto && !!crypto.subtle; }
  function userInfo(u) {
    u = u || {}; var md = u.user_metadata || {};
    return { email: u.email || '', name: md.name || md.full_name || '', identities: (u.identities || []).map(function (i) { return { id: i.identity_id || i.id, provider: i.provider }; }) };
  }
  function pwIdentity(u) { return (u.identities || []).some(function (i) { return i.provider === 'email'; }); }
  var G = {
    available: googleOn,
    /* sign up / sign in with Google (Supabase creates the account on first use; identities with the same verified e-mail are the provider's own automatic linking) */
    start: function () {
      if (!googleOn()) return Promise.reject(err('google_off'));
      return pkce().then(function (k) {
        try { sessionStorage.setItem(PK, JSON.stringify({ v: k.v, m: 'signin', c: 1 })); } catch (e) { throw err('google_fail'); }
        location.assign(cfg.url + '/auth/v1/authorize?provider=google&redirect_to=' + backUrl('auth.html') + '&code_challenge=' + k.c + '&code_challenge_method=s256');
      });
    },
    /* link Google to the account that is signed in now */
    link: function () {
      if (!googleOn()) return Promise.reject(err('google_off'));
      return Promise.all([pkce(), fresh()]).then(function (a) {
        var k = a[0], s = a[1];
        try { sessionStorage.setItem(PK, JSON.stringify({ v: k.v, m: 'link' })); } catch (e) { throw err('google_fail'); }
        return call('/auth/v1/user/identities/authorize?provider=google&skip_http_redirect=true&redirect_to=' + backUrl('account.html') + '&code_challenge=' + k.c + '&code_challenge_method=s256', { method: 'GET' }, s.access);
      }).then(function (r) {
        if (!r.ok || !r.json || !/^https:\/\//.test(r.json.url || '')) throw err('google_fail');
        location.assign(r.json.url);
      });
    },
    /* call on the page Google returns to; returns 'signin' | 'link' | '' | 'fail' */
    finish: function () {
      var q = new URLSearchParams(location.search), code = q.get('code'), bad = q.get('error') || q.get('error_description');
      var h = new URLSearchParams(location.hash.replace(/^#/, '')); if (!bad) bad = h.get('error') || h.get('error_description');
      if (!code && !bad) return Promise.resolve('');
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
      var st = null; try { st = JSON.parse(sessionStorage.getItem(PK) || 'null'); sessionStorage.removeItem(PK); } catch (e) { /* ignore */ }
      if (bad || !code || !st || !st.v) return Promise.resolve('fail');
      return call('/auth/v1/token?grant_type=pkce', { body: { auth_code: code, code_verifier: st.v } }).then(function (r) {
        if (!r.ok || !r.json || !r.json.access_token) return 'fail';
        setSess(r.json);
        /* the person ticked the Terms + Privacy box before choosing Google: record it (best effort) */
        if (st.c && st.m === 'signin') { return call('/rest/v1/rpc/consent_accept', { body: { p_version: TERMS } }, r.json.access_token).then(function () { return st.m; }, function () { return st.m; }); }
        return st.m;
      }, function () { return 'fail'; });
    }
  };

  var ID = window.LWID = {
    google: G,
    enabled: valid, cfg: cfg, passwordIssue: passwordIssue, emailOk: emailOk,
    signedIn: function () { return !!sess(); },
    session: sess,
    termsVersion: TERMS,
    /* has this signed-in person accepted the Terms + Privacy Policy? {accepted, required} */
    consentStatus: function () { return ID.rpc('consent_status', {}).then(function (r) { return r || {}; }); },
    consentAccept: function () { return ID.rpc('consent_accept', { p_version: TERMS }).then(function () { return true; }); },
    signup: function (name, email, pass) {
      return call('/auth/v1/signup?redirect_to=' + redirect(), { body: { email: email, password: pass, data: { name: String(name || '').slice(0, 60), site: 'main', consent_version: TERMS, consent_at: new Date().toISOString() } } }).then(function (r) {
        if (!r.ok) throw authErr(r);
        if (!r.json || !r.json.access_token) return { ok: true, verify: true };
        setSess(r.json, email, name); return { ok: true, verify: false };
      });
    },
    login: function (email, pass) {
      return call('/auth/v1/token?grant_type=password', { body: { email: email, password: pass } }).then(function (r) {
        if (!r.ok || !r.json || !r.json.access_token) throw authErr(r);
        setSess(r.json); return { ok: true };
      });
    },
    recover: function (email) {
      return call('/auth/v1/recover?redirect_to=' + redirect(), { body: { email: email } }).then(function (r) { if (!r.ok) throw authErr(r); return true; });
    },
    setPassword: function (pass) {
      return fresh().then(function (s) { return call('/auth/v1/user', { method: 'PUT', body: { password: pass } }, s.access); })
        .then(function (r) { if (!r.ok) throw authErr(r); return true; });
    },

    /* account details: who am I, which sign-in methods exist */
    me: function () {
      return fresh().then(function (s) { return call('/auth/v1/user', { method: 'GET' }, s.access); }).then(function (r) {
        if (!r.ok || !r.json) throw authErr(r);
        var u = userInfo(r.json); u.hasPassword = pwIdentity(r.json); return u;
      });
    },
    setName: function (name) {
      return fresh().then(function (s) { return call('/auth/v1/user', { method: 'PUT', body: { data: { name: String(name || '').slice(0, 60) } } }, s.access).then(function (r) { if (!r.ok) throw authErr(r); setSess({ access_token: s.access, refresh_token: s.refresh, expires_in: Math.max(60, Math.round((s.exp - Date.now()) / 1000)) }, s.email, String(name || '').slice(0, 60)); return true; }); });
    },
    /* Supabase sends a confirmation link to the new address; nothing changes until it is opened */
    setEmail: function (email) {
      return fresh().then(function (s) { return call('/auth/v1/user?redirect_to=' + redirect(), { method: 'PUT', body: { email: email } }, s.access); }).then(function (r) { if (!r.ok) throw authErr(r); return true; });
    },
    unlinkGoogle: function () {
      return fresh().then(function (s) {
        return call('/auth/v1/user', { method: 'GET' }, s.access).then(function (r) {
          if (!r.ok || !r.json) throw authErr(r);
          var ids = r.json.identities || [], g = ids.filter(function (i) { return i.provider === 'google'; })[0];
          if (!g) return true; if (ids.length < 2) throw err('last_identity');
          return call('/auth/v1/user/identities/' + encodeURIComponent(g.identity_id || g.id), { method: 'DELETE' }, s.access).then(function (d) { if (!d.ok) throw authErr(d); return true; });
        });
      });
    },
    logout: function () {
      var s = sess(); lsd(SK);
      return s && valid ? call('/auth/v1/logout', {}, s.access).then(function () { return true; }, function () { return true; }) : Promise.resolve(true);
    },
    rpc: function (fn, args) {
      return fresh().then(function (s) { return call('/rest/v1/rpc/' + fn, { body: args || {} }, s.access); }).then(function (r) {
        if (!r.ok) throw err(r.status === 401 ? 'session' : (r.status === 403 || (r.json && r.json.code === '42501')) ? 'forbidden' : 'server_error');
        return r.json;
      });
    },
    rpcAnon: function (fn, args, keepalive) {
      if (!valid) return Promise.reject(err('not_connected'));
      return fetch(cfg.url + '/rest/v1/rpc/' + fn, { method: 'POST', keepalive: !!keepalive, headers: { 'content-type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey }, body: JSON.stringify(args || {}) });
    },
    /* handles the link opened from a confirmation / recovery e-mail: tokens arrive in the URL fragment and are removed at once */
    consumeHash: function () {
      var h = location.hash; if (!h || h.indexOf('access_token=') < 0) return '';
      var p = {}; h.slice(1).split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
      if (!p.access_token || !p.refresh_token) return '';
      setSess({ access_token: p.access_token, refresh_token: p.refresh_token, expires_in: parseInt(p.expires_in, 10) || 3600 });
      return p.type || 'signin';
    },
    health: function () {
      if (!valid) return Promise.resolve(false);
      return fetch(cfg.url + '/auth/v1/health', { headers: { apikey: cfg.anonKey } }).then(function (r) { return r.ok; }, function () { return false; });
    }
  };
})();
