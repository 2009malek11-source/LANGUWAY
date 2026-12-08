/* LANGUWAY central admin dashboard (read-only). Every number comes from the central project's admin_* functions,
   which refuse anyone who is not listed in the admins table. Nothing is simulated: with no connection it shows no data. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var T = function (k) { return LW.t(k); };
  var NS = 'http://www.w3.org/2000/svg';
  var PROJECTS = [['all', 'adm.overview', 'main'], ['main', 'adm.p.main', 'main'], ['translate', 'adm.p.translate', 'tr'], ['english', 'adm.p.english', 'en'], ['german', 'adm.p.german', 'de'], ['spanish', 'adm.p.spanish', 'es']];
  var cur = 'all', userPage = 0;

  function gate(kind, key) { var g = $('adm-gate'); g.hidden = false; g.className = 'notice ' + kind; g.querySelector('p').setAttribute('data-i18n', key); g.querySelector('p').textContent = T(key); $('adm-main').hidden = true; }
  function kpi(box, n, labelKey) { box.appendChild(LW.el('div', { class: 'card kpi' }, [LW.el('div', { class: 'n', text: String(n) }), LW.el('div', { class: 'l', 'data-i18n': labelKey, text: T(labelKey) })])); }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  function spark(rows) {
    var w = 600, h = 90, svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); svg.setAttribute('class', 'spark'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('adm.chart'));
    if (!rows.length) { var t = document.createElementNS(NS, 'text'); t.setAttribute('x', 10); t.setAttribute('y', 50); t.setAttribute('fill', 'currentColor'); t.textContent = T('adm.nodata'); svg.appendChild(t); return svg; }
    var max = Math.max.apply(null, rows.map(function (r) { return r.n; })) || 1, step = rows.length > 1 ? (w - 20) / (rows.length - 1) : 0;
    var pts = rows.map(function (r, i) { return (10 + i * step).toFixed(1) + ',' + (h - 12 - (r.n / max) * (h - 28)).toFixed(1); }).join(' ');
    var pl = document.createElementNS(NS, 'polyline'); pl.setAttribute('points', pts); pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', '#f2c14e'); pl.setAttribute('stroke-width', '3'); pl.setAttribute('stroke-linejoin', 'round'); svg.appendChild(pl);
    var lab = document.createElementNS(NS, 'text'); lab.setAttribute('x', 10); lab.setAttribute('y', 14); lab.setAttribute('fill', 'currentColor'); lab.setAttribute('font-size', '20'); lab.textContent = 'max ' + max + ' · ' + rows[0].day + ' → ' + rows[rows.length - 1].day; svg.appendChild(lab);
    return svg;
  }
  function list(box, titleKey, obj) {
    var rows = Array.isArray(obj) ? obj.map(function (x) { return [x.name, x.n]; }) : Object.keys(obj || {}).map(function (k) { return [k, obj[k]]; });
    var total = rows.reduce(function (a, r) { return a + Number(r[1]); }, 0) || 1;
    var c = LW.el('div', { class: 'card' }, [LW.el('h3', { 'data-i18n': titleKey, text: T(titleKey) })]);
    if (!rows.length) c.appendChild(LW.el('p', { class: 'muted small', text: T('adm.nodata') }));
    rows.forEach(function (r) {
      var b = LW.el('div', { class: 'bar' }, [LW.el('i')]); b.firstChild.style.width = Math.round(r[1] / total * 100) + '%';
      c.appendChild(LW.el('div', {}, [LW.el('div', { class: 'row small' }, [LW.el('span', { text: String(r[0]) }), LW.el('strong', { text: String(r[1]) })]), b]));
    });
    box.appendChild(c);
  }

  function renderTabs() {
    var box = $('adm-tabs'); clear(box);
    PROJECTS.forEach(function (p) { box.appendChild(LW.el('button', { class: 'tab', type: 'button', role: 'tab', 'aria-selected': p[0] === cur ? 'true' : 'false', 'data-i18n': p[1], text: T(p[1]), onclick: function () { cur = p[0]; userPage = 0; renderTabs(); load(); } })); });
  }
  function load() {
    var k = $('adm-kpis'), body = $('adm-body'); clear(k); clear(body);
    if (cur === 'all') {
      LWID.rpc('admin_overview').then(function (o) {
        kpi(k, o.users_total, 'adm.k.users'); kpi(k, o.users_confirmed, 'adm.k.confirmed'); kpi(k, o.users_google, 'adm.k.google');
        kpi(k, o.users_new_7d, 'adm.k.new'); kpi(k, o.users_new_30d, 'adm.k.new30'); kpi(k, o.users_active_7d, 'adm.k.active'); kpi(k, o.signins_24h, 'adm.k.in24');
        kpi(k, o.events_7d, 'adm.k.events'); kpi(k, o.events_total, 'adm.k.evtotal'); kpi(k, o.errors_7d, 'adm.k.errors'); kpi(k, o.certs, 'adm.k.certs'); kpi(k, o.push, 'adm.k.push');
        body.appendChild(LW.el('p', { class: 'muted small', 'data-i18n': 'adm.note', text: T('adm.note') }));
        sitesTable(body);
        var c1 = LW.el('div', { class: 'card wide' }, [LW.el('h3', { 'data-i18n': 'adm.k.signups', text: T('adm.k.signups') })]); c1.appendChild(spark(o.signups_daily || [])); body.appendChild(c1);
        var c2 = LW.el('div', { class: 'card wide' }, [LW.el('h3', { 'data-i18n': 'adm.k.daily30', text: T('adm.k.daily30') })]); c2.appendChild(spark(o.events_daily || [])); body.appendChild(c2);
        var g = LW.el('div', { class: 'grid wide' }); list(g, 'adm.k.bysite', o.by_site || {}); list(g, 'adm.k.top30', o.top_events || []); list(g, 'adm.k.dev30', o.devices || {}); list(g, 'adm.k.uil30', o.ui_langs || {}); body.appendChild(g);
        devices(body, 'all'); errGroups(body, 'all'); users(body); audit(body);
      }, fail);
    } else {
      LWID.rpc('admin_site_stats', { p_site: cur, p_days: 14 }).then(function (s) {
        var ev = (s.daily || []).reduce(function (a, r) { return a + r.n; }, 0);
        kpi(k, s.learners, 'adm.k.learners'); kpi(k, s.active_7d, 'adm.k.active'); kpi(k, ev, 'adm.k.events'); kpi(k, s.errors, 'adm.k.errors');
        var c = LW.el('div', { class: 'card wide' }, [LW.el('h3', { 'data-i18n': 'adm.k.daily', text: T('adm.k.daily') })]); c.appendChild(spark(s.daily || [])); body.appendChild(c);
        var g = LW.el('div', { class: 'grid wide' }); list(g, 'adm.k.top', s.top_events || []); list(g, 'adm.k.devices', s.devices || {}); list(g, 'adm.k.uil', s.ui_langs || {}); body.appendChild(g);
        devices(body, cur); errGroups(body, cur); errors(body, cur);
      }, fail);
    }
  }
  function fail(er) { if (er && er.code === 'forbidden') gate('bad', 'adm.forbidden'); else if (er && er.code === 'session') gate('warn', 'adm.signin'); else { var m = $('adm-err'); m.hidden = false; m.textContent = T('err.' + ((er && er.code) || 'server_error')); } }



  function devices(body, site) {
    var c = LW.el('div', { class: 'card wide' }, [LW.el('h3', { 'data-i18n': 'adm.dev.h', text: T('adm.dev.h') })]), g = LW.el('div', { class: 'grid' }), box = LW.el('div');
    c.appendChild(box); body.appendChild(c);
    LWID.rpc('admin_devices', { p_site: site === 'all' ? null : site, p_days: 7 }).then(function (d) {
      [['adm.dev.device', d.device], ['adm.dev.os', d.os], ['adm.dev.browser', d.browser], ['adm.dev.screen', d.screen], ['adm.dev.pwa', d.pwa], ['adm.dev.net', d.net], ['adm.dev.ui', d.ui], ['adm.dev.version', d.version], ['adm.dev.hours', d.hours]].forEach(function (x) { list(g, x[0], x[1] || {}); });
      list(g, 'adm.dev.routes', d.routes || []);
      box.appendChild(g);
      var pc = LW.el('div', { class: 'card' }, [LW.el('h3', { 'data-i18n': 'adm.dev.perf', text: T('adm.dev.perf') })]);
      if (!(d.perf || []).length) pc.appendChild(LW.el('p', { class: 'muted small', text: T('adm.nodata') }));
      (d.perf || []).forEach(function (r) { pc.appendChild(LW.el('p', { class: 'small', text: r.site + ' · n=' + r.n + ' · ' + r.load + ' / ' + r.ttfb + ' ms' })); });
      box.appendChild(pc);
    }, function () { box.appendChild(LW.el('p', { class: 'muted small', text: T('adm.nodata') })); });
  }
  function errGroups(body, site) {
    var c = LW.el('div', { class: 'card wide' }, [LW.el('h3', { 'data-i18n': 'adm.eg.h', text: T('adm.eg.h') })]), msg = LW.el('p', { class: 'msg small', role: 'status' });
    LWID.rpc('admin_errors_grouped', { p_site: site === 'all' ? null : site, p_days: 7 }).then(function (r) {
      c.appendChild(LW.el('p', {}, [LW.el('strong', { text: String(r.total) + ' ' }), T('adm.eg.total')]));
      if (!(r.groups || []).length) { c.appendChild(LW.el('p', { class: 'muted small', text: T('adm.eg.none') })); body.appendChild(c); return; }
      var dh = LW.el('h4', { 'data-i18n': 'adm.eg.daily', text: T('adm.eg.daily') }); c.appendChild(dh); c.appendChild(spark(r.per_day || []));
      var lines = ['LANGUWAY error report (7 days): ' + r.total + ' errors'];
      r.groups.forEach(function (g, i) {
        var meta = g.site + ' · ' + g.kind + ' · ' + g.n + '×  ' + T('adm.eg.seen') + ': ' + (g.first_seen || '').slice(5, 16).replace('T', ' ') + ' / ' + (g.last_seen || '').slice(5, 16).replace('T', ' ');
        var env = [(g.browsers || []).join('/'), (g.systems || []).join('/'), (g.routes || []).join('/')].filter(Boolean).join(' · ');
        c.appendChild(LW.el('div', { class: 'card' }, [LW.el('p', { class: 'small' }, [LW.el('strong', { text: '#' + (i + 1) + ' ' + g.msg })]), LW.el('p', { class: 'muted small', text: meta }), env ? LW.el('p', { class: 'muted small', text: env }) : null, g.stack ? LW.el('p', { class: 'muted small', text: g.stack }) : null]));
        lines.push('#' + (i + 1) + ' [' + g.site + '/' + g.kind + '] ' + g.n + '× ' + g.msg + (env ? ' | ' + env : '') + (g.stack ? ' | ' + g.stack.replace(/\s+/g, ' ') : ''));
      });
      c.appendChild(LW.el('button', { class: 'btn sm', type: 'button', 'data-i18n': 'adm.eg.copy', text: T('adm.eg.copy'), onclick: function () {
        var t = lines.join('\n'); var done = function () { msg.textContent = T('adm.eg.copied'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { msg.textContent = t; }); else msg.textContent = t;
      } }));
      c.appendChild(msg); body.appendChild(c);
    }, function () { c.appendChild(LW.el('p', { class: 'muted small', text: T('adm.nodata') })); body.appendChild(c); });
  }

  function sitesTable(body) {
    var c = LW.el('div', { class: 'card wide' }, [LW.el('h3', { 'data-i18n': 'adm.sites', text: T('adm.sites') })]), wrap = LW.el('div', { class: 'tbl-wrap' });
    LWID.rpc('admin_sites_summary').then(function (rows) {
      var t = LW.el('table', { class: 'tbl' }), hd = LW.el('tr');
      ['adm.s.site', 'adm.s.learners', 'adm.s.active', 'adm.s.ev7', 'adm.s.evall', 'adm.s.err', 'adm.k.certs', 'adm.k.push', 'adm.s.last'].forEach(function (k) { hd.appendChild(LW.el('th', { 'data-i18n': k, text: T(k) })); });
      t.appendChild(hd);
      (rows || []).forEach(function (r) { var tr = LW.el('tr'); [r.site, r.learners, r.active_7d, r.events_7d, r.events_total, r.errors_7d, r.certs, r.push, (r.last_event || '').slice(0, 16).replace('T', ' ') || '—'].forEach(function (x) { tr.appendChild(LW.el('td', { text: String(x) })); }); t.appendChild(tr); });
      wrap.appendChild(t);
    }, fail);
    c.appendChild(wrap); body.appendChild(c);
  }
  function audit(body) {
    var c = LW.el('div', { class: 'card wide' }, [LW.el('h3', { 'data-i18n': 'adm.audit', text: T('adm.audit') })]);
    LWID.rpc('admin_audit', { p_limit: 30 }).then(function (rows) {
      if (!rows.length) c.appendChild(LW.el('p', { class: 'muted small', text: T('adm.noaudit') }));
      rows.forEach(function (r) { c.appendChild(LW.el('p', { class: 'small', text: (r.created_at || '').slice(0, 16).replace('T', ' ') + ' · ' + r.action + ' · ' + JSON.stringify(r.detail || {}) })); });
    }, function () { c.appendChild(LW.el('p', { class: 'muted small', text: T('adm.nodata') })); });
    body.appendChild(c);
  }
  function detail(id, box) {
    clear(box);
    LWID.rpc('admin_user_detail', { p_user: id }).then(function (d) {
      var rows = [['ID', d.id], ['E-mail', d.email], ['Name', d.display_name], ['UI / explain lang', (d.ui_lang || '—') + ' / ' + (d.explain_lang || '—')], ['Age band', d.age_band], ['Created', d.created_at], ['Confirmed', d.confirmed_at], ['Last sign-in', d.last_sign_in_at], ['Banned until', d.banned_until],
        ['Sign-in methods', (d.identities || []).map(function (i) { return i.provider + ' (' + (i.created_at || '').slice(0, 10) + ')'; }).join(', ')], ['Admin', d.is_admin ? 'yes' : 'no'], ['Certificates', d.certs], ['Push subscriptions', d.push]];
      var c = LW.el('div', { class: 'card wide' }, [LW.el('h3', { 'data-i18n': 'adm.detail', text: T('adm.detail') })]);
      rows.forEach(function (r) { c.appendChild(LW.el('p', { class: 'small' }, [LW.el('strong', { text: r[0] + ': ' }), String(r[1] == null ? '—' : r[1])])); });
      c.appendChild(LW.el('h4', { 'data-i18n': 'adm.d.progress', text: T('adm.d.progress') }));
      (d.progress || []).forEach(function (p) { c.appendChild(LW.el('p', { class: 'small', text: p.site + ' · ' + (p.updated_at || '').slice(0, 16).replace('T', ' ') + ' · ' + p.bytes + ' B · ' + (p.keys || []).join(', ') })); });
      if (!(d.progress || []).length) c.appendChild(LW.el('p', { class: 'muted small', text: T('adm.nodata') }));
      c.appendChild(LW.el('button', { class: 'btn sm', type: 'button', 'data-i18n': 'adm.d.close', text: T('adm.d.close'), onclick: function () { clear(box); } }));
      box.appendChild(c);
    }, fail);
  }

  function users(body) {
    var c = LW.el('div', { class: 'card wide' }, [LW.el('h3', { 'data-i18n': 'adm.users', text: T('adm.users') })]);
    var q = LW.el('input', { class: 'in', type: 'search', maxlength: '60', 'data-i18n-ph': 'adm.search', placeholder: T('adm.search'), 'aria-label': T('adm.search') });
    var wrap = LW.el('div', { class: 'tbl-wrap' }), more = LW.el('div', { class: 'row' }), dbox = LW.el('div');
    function go() {
      LWID.rpc('admin_users', { p_search: q.value, p_limit: 25, p_offset: userPage * 25 }).then(function (rows) {
        clear(wrap); var t = LW.el('table', { class: 'tbl' }), hd = LW.el('tr');
        ['adm.u.email', 'adm.u.name', 'adm.u.methods', 'adm.u.confirmed', 'adm.u.created', 'adm.u.last', 'adm.u.sites'].forEach(function (k) { hd.appendChild(LW.el('th', { 'data-i18n': k, text: T(k) })); });
        t.appendChild(hd);
        rows.forEach(function (r) { var tr = LW.el('tr', { class: 'clk', tabindex: '0', onclick: function () { detail(r.id, dbox); dbox.scrollIntoView && dbox.scrollIntoView({ block: 'nearest' }); } }); [r.email + (r.is_admin ? ' ★' : ''), r.display_name || '—', (r.providers || []).join(', ') || '—', r.confirmed ? '✓' : '✗', (r.created_at || '').slice(0, 10), (r.last_sign_in_at || '').slice(0, 10) || '—', (r.sites || []).join(', ') || '—'].forEach(function (x) { tr.appendChild(LW.el('td', { text: String(x) })); }); t.appendChild(tr); });
        if (!rows.length) t.appendChild(LW.el('tr', {}, [LW.el('td', { colspan: '7', class: 'muted', text: T('adm.nodata') })]));
        wrap.appendChild(t);
        clear(more);
        more.appendChild(LW.el('button', { class: 'btn sm', type: 'button', disabled: userPage === 0 ? 'disabled' : false, text: '‹', 'aria-label': 'Previous', onclick: function () { userPage = Math.max(0, userPage - 1); go(); } }));
        more.appendChild(LW.el('button', { class: 'btn sm', type: 'button', disabled: rows.length < 25 ? 'disabled' : false, text: '›', 'aria-label': 'Next', onclick: function () { userPage++; go(); } }));
      }, fail);
    }
    var to = 0; q.addEventListener('input', function () { clearTimeout(to); to = setTimeout(function () { userPage = 0; go(); }, 350); });
    c.appendChild(q); c.appendChild(wrap); c.appendChild(more); c.appendChild(dbox); body.appendChild(c); go();
  }
  function errors(body, site) {
    var c = LW.el('div', { class: 'card wide' }, [LW.el('h3', { 'data-i18n': 'adm.errors', text: T('adm.errors') })]);
    LWID.rpc('admin_errors', { p_site: site === 'all' ? null : site, p_limit: 30 }).then(function (rows) {
      if (!rows.length) c.appendChild(LW.el('p', { class: 'muted small', text: T('adm.noerr') }));
      rows.forEach(function (r) { c.appendChild(LW.el('p', { class: 'small' }, [LW.el('strong', { text: r.day + ' · ' + r.site_id + ' · ' + r.kind + ' — ' }), r.msg])); });
    }, function () { c.appendChild(LW.el('p', { class: 'muted small', text: T('adm.nodata') })); });
    body.appendChild(c);
  }

  function health() {
    var box = $('adm-health'); clear(box);
    var items = [['LANGUWAY MAIN', location.href.replace(/[^/]*$/, '')], ['LanguWay English', LW_CONFIG.sites.english], ['LanguWay German', LW_CONFIG.sites.german], ['LanguWay Spanish', LW_CONFIG.sites.spanish], ['LanguWay Translator', LW_CONFIG.sites.translate]];
    items.forEach(function (it) {
      var dot = LW.el('span', { class: 'dot' }), st = LW.el('span', { class: 'muted small', text: '…' });
      box.appendChild(LW.el('p', {}, [dot, LW.el('strong', { text: it[0] + ' ' }), st]));
      var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 8000), t0 = Date.now();
      fetch(it[1], { mode: 'no-cors', cache: 'no-store', signal: ctl.signal }).then(function () { clearTimeout(to); dot.className = 'dot up'; st.textContent = T('adm.reach') + ' · ' + (Date.now() - t0) + ' ms'; },
        function () { clearTimeout(to); dot.className = 'dot down'; st.textContent = T('adm.unreach'); });
    });
    var dot2 = LW.el('span', { class: 'dot' }), st2 = LW.el('span', { class: 'muted small', text: '…' });
    box.appendChild(LW.el('p', {}, [dot2, LW.el('strong', { text: 'LANGUWAY ID (Supabase Auth) ' }), st2]));
    LWID.health().then(function (ok) { dot2.className = 'dot ' + (ok ? 'up' : 'down'); st2.textContent = ok ? T('adm.reach') : T('adm.unreach'); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!LWID.enabled) return gate('info', 'adm.off');
    if (!LWID.signedIn()) return gate('warn', 'adm.signin');
    $('adm-main').hidden = false; $('adm-gate').hidden = true;
    renderTabs(); load(); health();
    LW.onLang(function () { renderTabs(); });
  });
})();
