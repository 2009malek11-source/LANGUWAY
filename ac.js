/* LANGUWAY Admin Center. Every number comes from a database function that checks lw_is_admin() on the server (RLS-protected);
   nothing here is a secret and nothing is decorative: when data does not exist yet the page says so. No inline styles (CSP). */
(function () {
  'use strict';
  var ID = window.LWID, SITES = ['main', 'translate', 'english', 'german', 'spanish'];
  var SN = { main: 'الموقع الرئيسي', translate: 'الترجمة', english: 'الإنجليزية', german: 'الألمانية', spanish: 'الإسبانية', database: 'قاعدة البيانات' };
  var NA = 'غير متاح';
  var root = document.getElementById('app');
  var state = { day: '', tab: 'info' };
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- helpers ---------- */
  function el(tag, a, kids) {
    var e = document.createElement(tag);
    if (a) for (var k in a) { if (k === 'text') e.textContent = a[k]; else if (k === 'class') e.className = a[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), a[k]); else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k] === true ? '' : a[k]); }
    (kids || []).forEach(function (c) { if (c == null) return; e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function sv(tag, a, kids) { var e = document.createElementNS(NS, tag); if (a) for (var k in a) e.setAttribute(k, a[k]); (kids || []).forEach(function (c) { e.appendChild(c); }); return e; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }
  function num(n) { if (n == null || n === '') return '—'; return Number(n).toLocaleString('ar-u-nu-latn'); }
  function fmtDate(d) { if (!d) return '—'; var x = new Date(d); return isNaN(x) ? '—' : x.toLocaleString('ar-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }); }
  function fmtDay(d) { var x = new Date(String(d).slice(0, 10) + 'T12:00:00'); return isNaN(x) ? String(d) : x.toLocaleDateString('ar-u-nu-latn', { weekday: 'short', day: 'numeric', month: 'numeric' }); }
  function ago(d) {
    if (!d) return '—'; var s = (Date.now() - new Date(d).getTime()) / 1000; if (isNaN(s)) return '—';
    if (s < 60) return 'الآن'; if (s < 3600) return 'منذ ' + Math.floor(s / 60) + ' د'; if (s < 86400) return 'منذ ' + Math.floor(s / 3600) + ' س'; return 'منذ ' + Math.floor(s / 86400) + ' يوم';
  }
  function dash(v) { return v == null || v === '' ? NA : String(v); }
  function sname(s) { return SN[s] || s; }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function rpc(fn, args) { return ID.rpc(fn, args || {}); }
  function errBox(e) { var c = e && e.code; return el('p', { class: 'err', role: 'alert', text: c === 'forbidden' ? 'هذا الحساب لا يملك صلاحية المدير.' : c === 'session' ? 'انتهت الجلسة. سجّل الدخول من جديد.' : 'تعذّر تحميل البيانات من الخادم. تحقق من الاتصال ثم أعد المحاولة.' }); }
  function load(box, fn, draw) { clear(box).appendChild(el('p', { class: 'muted', text: 'جارٍ التحميل…' })); return fn().then(function (d) { clear(box); draw(d); }, function (e) { clear(box); box.appendChild(errBox(e)); if (e && (e.code === 'session')) { setTimeout(boot, 300); } }); }

  /* ---------- icons ---------- */
  var IC = {
    home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20a15 15 0 0 1 0-20', chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2', bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
    phone: 'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2', shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z', menu: 'M4 7h16M4 12h16M4 17h16', out: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', key: 'M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4', help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01', refresh: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5'
  };
  function icon(n) { return sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, [sv('path', { d: IC[n] || IC.home })]); }

  /* ---------- widgets ---------- */
  function kpi(label, value, sub, tone) { return el('div', { class: 'kpi' + (tone ? ' ' + tone : '') }, [el('small', { text: label }), el('b', { text: value }), sub ? el('span', { text: sub }) : null]); }
  function card(title, body, extra) { var c = el('section', { class: 'card' + (extra ? ' ' + extra : '') }); if (title) c.appendChild(el('h2', { text: title })); (Array.isArray(body) ? body : [body]).forEach(function (b) { if (b) c.appendChild(b); }); return c; }
  function empty(t) { return el('div', { class: 'empty', text: t }); }
  function pill(t, tone) { return el('span', { class: 'pill ' + (tone || 'na'), text: t }); }
  function bars(items, fmt) {
    var arr = Array.isArray(items) ? items : Object.keys(items || {}).map(function (k) { return { label: k, n: items[k] }; });
    arr = arr.filter(function (x) { return x && x.n != null; }).sort(function (a, b) { return b.n - a.n; });
    if (!arr.length) return empty('لا توجد بيانات بعد.');
    var max = Math.max.apply(null, arr.map(function (x) { return +x.n; })) || 1, w = el('div', { class: 'bars' });
    arr.slice(0, 12).forEach(function (x) { var i = el('i'); i.style.width = Math.max(2, Math.round(100 * x.n / max)) + '%'; w.appendChild(el('div', { class: 'bar' }, [el('span', { class: 'l', text: (fmt ? fmt(x.label) : x.label), title: x.label }), el('span', { class: 't' }, [i]), el('span', { class: 'v', text: num(x.n) })])); });
    return w;
  }
  function hours(map) {
    var w = el('div', { class: 'hours' }), mx = 1, i; for (i = 0; i < 24; i++) mx = Math.max(mx, +(map && map[i]) || 0);
    for (i = 0; i < 24; i++) { var b = el('i', { title: i + ':00 — ' + num((map && map[i]) || 0) }); b.style.height = Math.max(3, Math.round(100 * ((map && map[i]) || 0) / mx)) + '%'; w.appendChild(b); }
    return el('div', {}, [w, el('div', { class: 'hlab' }, [el('span', { text: '0' }), el('span', { text: '6' }), el('span', { text: '12' }), el('span', { text: '18' }), el('span', { text: '23' })]), el('p', { class: 'tiny muted', text: 'التوقيت العالمي UTC (ليبيا = UTC+2).' })]);
  }
  /* line chart: series = [{name, cls, values}], labels = [] */
  function line(labels, series, opt) {
    var W = 640, H = 200, P = { l: 34, r: 12, t: 12, b: 26 }, n = labels.length, mx = 1;
    series.forEach(function (s) { s.values.forEach(function (v) { mx = Math.max(mx, +v || 0); }); });
    mx = Math.ceil(mx * 1.15);
    if (n < 1) return empty('لا توجد بيانات بعد.');
    var s = sv('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': (opt && opt.label) || 'رسم بياني' });
    function X(i) { return P.l + (n === 1 ? (W - P.l - P.r) / 2 : i * (W - P.l - P.r) / (n - 1)); }
    function Y(v) { return P.t + (H - P.t - P.b) * (1 - (v || 0) / mx); }
    [0, .5, 1].forEach(function (f) { var y = P.t + (H - P.t - P.b) * f; s.appendChild(sv('line', { class: 'grid-l', x1: P.l, x2: W - P.r, y1: y, y2: y })); var t = sv('text', { x: P.l - 6, y: y + 4, 'text-anchor': 'end' }); t.textContent = num(Math.round(mx * (1 - f))); s.appendChild(t); });
    labels.forEach(function (l, i) { if (n > 8 && i % 2) return; var t = sv('text', { x: X(i), y: H - 6, 'text-anchor': 'middle' }); t.textContent = l; s.appendChild(t); });
    series.forEach(function (se, k) {
      var pts = se.values.map(function (v, i) { return X(i) + ',' + Y(v); });
      if (k === 0 && n > 1) s.appendChild(sv('polygon', { class: 'ar1', points: X(0) + ',' + Y(0) + ' ' + pts.join(' ') + ' ' + X(n - 1) + ',' + Y(0) }));
      s.appendChild(sv('polyline', { class: 'ln ' + se.cls, points: pts.join(' ') }));
      se.values.forEach(function (v, i) { var c = sv('circle', { class: 'dot d' + se.cls.slice(1), cx: X(i), cy: Y(v), r: 3.4 }); var t = sv('title'); t.textContent = se.name + ' · ' + labels[i] + ' · ' + num(v); c.appendChild(t); s.appendChild(c); });
    });
    var lg = el('div', { class: 'legend' }); series.forEach(function (se) { lg.appendChild(el('span', {}, [el('i', { class: 'lg' + se.cls.slice(1) }), se.name])); });
    return el('div', {}, [s, lg]);
  }
  function table(heads, rows, onRow) {
    if (!rows.length) return empty('لا توجد بيانات بعد.');
    var t = el('table'), h = el('tr'); heads.forEach(function (x) { h.appendChild(el('th', { text: x })); }); t.appendChild(el('thead', {}, [h]));
    var b = el('tbody'); rows.forEach(function (r, i) {
      var tr = el('tr', onRow ? { class: 'clk', tabindex: '0', onclick: function () { onRow(i); }, onkeydown: function (e) { if (e.key === 'Enter') onRow(i); } } : null);
      r.forEach(function (c) { tr.appendChild(el('td', null, [c && c.nodeType ? c : String(c == null ? '—' : c)])); }); b.appendChild(tr);
    }); t.appendChild(b); return el('div', { class: 'tbl-wrap' }, [t]);
  }
  function dl(pairs) { var d = el('dl', { class: 'dl' }); pairs.forEach(function (p) { d.appendChild(el('dt', { text: p[0] })); d.appendChild(el('dd', null, [p[1] && p[1].nodeType ? p[1] : String(p[1] == null || p[1] === '' ? NA : p[1])])); }); return d; }
  function statusPill(s) { return s === 'active' ? pill('نشط', 'ok') : s === 'unconfirmed' ? pill('بريد غير مؤكَّد', 'warn') : s === 'banned' ? pill('محظور', 'bad') : pill(s, 'na'); }

  /* ---------- day chips ---------- */
  function dayChips(onPick) {
    var w = el('div', { class: 'chips', role: 'group', 'aria-label': 'اختيار اليوم' }), i, d, lbl;
    function add(val, text) { w.appendChild(el('button', { class: 'chip', type: 'button', 'aria-pressed': String(state.day === val), text: text, onclick: function () { state.day = val; onPick(); } })); }
    add('', 'آخر 7 أيام'); for (i = 0; i < 7; i++) { d = new Date(); d.setDate(d.getDate() - i); lbl = i === 0 ? 'اليوم' : i === 1 ? 'أمس' : fmtDay(ymd(d)); add(ymd(d), lbl); }
    return w;
  }

  /* ---------- shell ---------- */
  var NAV = [['overview', 'نظرة عامة', 'home'], ['users', 'المستخدمون', 'users'], ['sites', 'المواقع الخمسة', 'globe'], ['analytics', 'التحليلات', 'chart'], ['alerts', 'التنبيهات والأخطاء', 'bell'], ['devices', 'الأجهزة والاستخدام', 'phone'], ['notices', 'إشعارات للزوار', 'bell'], ['store', 'المتجر والطلبات', 'menu'], ['inbox', 'رسائل المستخدمين', 'menu'], ['account', 'حسابي وكلمة المرور', 'key'], ['guide', 'دليل الاستخدام', 'help'], ['settings', 'الخصوصية والإعدادات', 'shield']];
  var view, titleEl, sideEl, scrim;
  function theme(t) { try { document.documentElement.setAttribute('data-theme', t); localStorage.setItem('lw.ac.theme', t); } catch (e) { /* ignore */ } }
  function curTheme() { try { return localStorage.getItem('lw.ac.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch (e) { return 'light'; } }
  function shell() {
    clear(root);
    sideEl = el('aside', { class: 'side', id: 'side', 'aria-label': 'القائمة' });
    sideEl.appendChild(el('div', { class: 'brand' }, [el('img', { src: 'logo-mark.png', alt: '' }), el('div', null, [el('b', { text: 'LANGUWAY' }), el('small', { text: 'مركز الإدارة' })])]));
    var nav = el('nav', { class: 'nav' }); NAV.forEach(function (n) { nav.appendChild(el('a', { href: '#/' + n[0], 'data-r': n[0] }, [icon(n[2]), n[1]])); }); sideEl.appendChild(nav);
    sideEl.appendChild(el('div', { class: 'foot' }, ['بيانات المراقبة التفصيلية تُحفظ 7 أيام فقط.', el('br'), 'الحسابات والتقدّم لا تُحذف تلقائياً.']));
    scrim = el('div', { class: 'scrim', onclick: closeMenu });
    titleEl = el('h1', { text: '' });
    var top = el('header', { class: 'top' }, [
      el('button', { class: 'ibtn menu-btn', type: 'button', 'aria-label': 'القائمة', 'aria-controls': 'side', onclick: function () { sideEl.classList.add('open'); scrim.classList.add('open'); } }, [icon('menu')]), titleEl,
      el('a', { class: 'ibtn', href: '#/account', 'aria-label': 'تغيير كلمة المرور', title: 'تغيير كلمة المرور' }, [icon('key'), el('span', { text: 'كلمة المرور' })]),
      el('button', { class: 'ibtn', type: 'button', 'aria-label': 'تحديث', title: 'تحديث', onclick: route }, [icon('refresh')]),
      el('button', { class: 'ibtn', type: 'button', id: 'thm', 'aria-label': 'تبديل الوضع الليلي والنهاري', onclick: function () { theme(curTheme() === 'dark' ? 'light' : 'dark'); paintTheme(); } }, [icon('moon')]),
      el('button', { class: 'ibtn', type: 'button', 'aria-label': 'تسجيل الخروج', title: 'تسجيل الخروج', onclick: function () { ID.logout().then(boot); } }, [icon('out'), el('span', { text: 'خروج' })])]);
    view = el('div', { class: 'page', id: 'view' });
    root.appendChild(el('div', { class: 'shell' }, [sideEl, el('div', { class: 'main' }, [top, el('main', { id: 'main' }, [view])])])); root.appendChild(scrim);
    paintTheme();
  }
  function closeMenu() { sideEl.classList.remove('open'); scrim.classList.remove('open'); }
  function paintTheme() { var b = document.getElementById('thm'); if (!b) return; clear(b).appendChild(icon(curTheme() === 'dark' ? 'sun' : 'moon')); }

  /* ---------- gate (login) ---------- */
  function gate(msg) {
    clear(root);
    var e = el('input', { type: 'email', id: 'ge', autocomplete: 'username', required: true, dir: 'ltr' }), p = el('input', { type: 'password', id: 'gp', autocomplete: 'current-password', required: true, dir: 'ltr' }), m = el('p', { class: 'err', role: 'alert', hidden: true });
    var btn = el('button', { class: 'btn gold', type: 'submit', text: 'دخول' });
    var f = el('form', { novalidate: true }, [el('label', { for: 'ge', text: 'البريد الإلكتروني' }), e, el('label', { for: 'gp', text: 'كلمة المرور' }), p, m, btn]);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault(); m.hidden = true; if (!e.value || !p.value) { m.textContent = 'أدخل البريد وكلمة المرور.'; m.hidden = false; return; }
      btn.disabled = true; btn.textContent = 'جارٍ التحقق…';
      ID.login(e.value.trim(), p.value).then(function () { boot(); }, function (er) { btn.disabled = false; btn.textContent = 'دخول'; var c = er && er.code; m.textContent = c === 'bad_login' ? 'البريد أو كلمة المرور غير صحيحة.' : c === 'verify_email' ? 'البريد غير مؤكَّد بعد.' : c === 'rate_limited' ? 'محاولات كثيرة. انتظر قليلاً.' : 'تعذّر الاتصال بالخادم.'; m.hidden = false; });
    });
    root.appendChild(el('div', { class: 'gate' }, [el('div', { class: 'box' }, [el('img', { src: 'logo-mark.png', alt: '' }), el('h1', { text: 'مركز إدارة LANGUWAY' }), el('p', { text: msg || 'منطقة محمية. الدخول للمدير فقط، والتحقق يتم في قاعدة البيانات وليس في هذه الصفحة.' }), f])]));
  }

  /* ---------- pages ---------- */
  var P = {};
  P.overview = function (v) {
    v.appendChild(dayChips(route));
    var kb = el('div'), body = el('div', { class: 'grid' });
    v.appendChild(kb); v.appendChild(body);
    load(kb, function () { return rpc('admin_ac_overview', { p_day: state.day || null }); }, function (o) {
      var k = el('div', { class: 'kpis' });
      k.appendChild(kpi('إجمالي المستخدمين', num(o.users_total))); k.appendChild(kpi('مستخدمون جدد', num(o.new_users), 'في المدة المختارة'));
      k.appendChild(kpi('مستخدمون نشطون', num(o.active_users), 'سجّلوا جلسة')); k.appendChild(kpi('زوار (جلسات مجهولة)', num(o.visitors)));
      k.appendChild(kpi('الجلسات', num(o.sessions))); k.appendChild(kpi('متوسط مدة الجلسة', o.avg_minutes == null ? '—' : num(o.avg_minutes) + ' د', 'للجلسات الأطول من نبضة'));
      k.appendChild(kpi('أحداث الاستخدام', num(o.events))); k.appendChild(kpi('أخطاء تقنية', num(o.errors), '', o.errors > 0 ? 'bad' : 'ok'));
      kb.appendChild(k);
      if (!o.sessions && !o.events) kb.appendChild(el('p', { class: 'note', text: 'لا توجد جلسات في هذه المدة بعد. تُسجَّل الجلسات فقط لمن وافق على الإحصاء المجهول، وبعد تحديث المواقع الأربعة لترسلها.' }));
      var g = el('div', { class: 'grid g2' });
      g.appendChild(card('النشاط اليومي', line((o.per_day || []).map(function (d) { return fmtDay(d.day); }), [{ name: 'جلسات', cls: 's1', values: (o.per_day || []).map(function (d) { return d.sessions; }) }, { name: 'مستخدمون', cls: 's2', values: (o.per_day || []).map(function (d) { return d.users; }) }, { name: 'أخطاء', cls: 's3', values: (o.per_day || []).map(function (d) { return d.errors; }) }], { label: 'النشاط اليومي' })));
      g.appendChild(card('ساعات الذروة', hours(o.hours)));
      g.appendChild(card('الجلسات حسب الموقع', bars((o.by_site || []).map(function (x) { return { label: x.site, n: x.sessions }; }), sname)));
      var rl = (o.recent_logins || []).map(function (x) { return [x.name || '—', x.email, ago(x.at)]; });
      g.appendChild(card('آخر عمليات الدخول', table(['الاسم', 'البريد', 'متى'], rl, function (i) { location.hash = '#/user/' + o.recent_logins[i].id; })));
      body.appendChild(g);
      var al = el('div'); body.appendChild(al);
      body.appendChild(reportCard(o));
      rpc('admin_ac_alerts').then(function (a) { var list = a.alerts || []; if (!list.length) return; al.appendChild(card('تنبيهات نشطة (' + list.length + ')', list.slice(0, 4).map(alertEl).concat([el('a', { href: '#/alerts', text: 'عرض كل التنبيهات' })]))); }, function () { /* shown elsewhere */ });
    });
  };
  function reportCard(o) {
    var ta = el('textarea', { class: 'report', readonly: true, rows: 12, dir: 'rtl', 'aria-label': 'نص التقرير' }), msg = el('span', { class: 'small muted', role: 'status' });
    function build(al) {
      var L = ['تقرير LANGUWAY — ' + (state.day ? 'يوم ' + state.day : 'آخر 7 أيام'), 'أُنشئ: ' + fmtDate(new Date()), ''];
      L.push('المستخدمون الكلّيون: ' + num(o.users_total)); L.push('مستخدمون جدد: ' + num(o.new_users)); L.push('مستخدمون نشطون: ' + num(o.active_users));
      L.push('زوار (جلسات مجهولة): ' + num(o.visitors)); L.push('الجلسات: ' + num(o.sessions) + (o.avg_minutes == null ? '' : ' (متوسط ' + num(o.avg_minutes) + ' د)'));
      L.push('أحداث الاستخدام: ' + num(o.events)); L.push('أخطاء تقنية: ' + num(o.errors));
      var bs = (o.by_site || []).filter(function (x) { return x && x.sessions != null; }); if (bs.length) { L.push('', 'الجلسات حسب الموقع:'); bs.forEach(function (x) { L.push('- ' + sname(x.site) + ': ' + num(x.sessions)); }); }
      L.push('', al && al.length ? 'تنبيهات نشطة (' + al.length + '):' : 'لا توجد تنبيهات نشطة.'); (al || []).forEach(function (a) { L.push('- ' + a.title + ' — ' + sname(a.site) + ': ' + a.detail); });
      L.push('', 'ملاحظة: الأرقام تشمل فقط من وافق على الإحصاء المجهول.');
      return L.join('\n');
    }
    var mk = el('button', { class: 'btn ghost', type: 'button', text: 'إنشاء التقرير', onclick: function () { msg.textContent = 'جارٍ الإنشاء…'; rpc('admin_ac_alerts').then(function (a) { ta.value = build(a.alerts || []); ta.hidden = false; cp.hidden = false; msg.textContent = 'تم. يمكنك نسخه أو تعديله يدوياً.'; }, function () { ta.value = build([]); ta.hidden = false; cp.hidden = false; msg.textContent = 'تعذّر جلب التنبيهات؛ التقرير بدونها.'; }); } });
    var cp = el('button', { class: 'btn gold', type: 'button', hidden: true, text: 'نسخ التقرير', onclick: function () { ta.removeAttribute('readonly'); ta.select(); var ok = false; function done(k) { ta.setAttribute('readonly', ''); msg.textContent = k ? 'تم النسخ ✓' : 'تعذّر النسخ تلقائياً؛ النص محدَّد فانسخه يدوياً.'; } if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(function () { done(true); }, function () { try { ok = document.execCommand('copy'); } catch (e) { } done(ok); }); else { try { ok = document.execCommand('copy'); } catch (e) { } done(ok); } } });
    ta.hidden = true;
    return card('تقرير جاهز للنسخ', [el('p', { class: 'note', text: 'يجمع أرقام الصفحة (حسب المدة المختارة أعلاه) والتنبيهات النشطة في نص واحد تلصقه في رسالة أو ملاحظة. لا يُرسَل إلى أي جهة؛ يُنشأ في متصفحك فقط.' }), el('div', { class: 'row' }, [mk, cp, msg]), ta]);
  }
  function alertEl(a) { return el('div', { class: 'alert ' + a.level }, [el('div', null, [el('b', { text: a.title + ' — ' + sname(a.site) }), el('span', { class: 'small muted', text: a.detail + (a.impact ? ' · التأثير: ' + a.impact : '') })])]); }

  var usersPage = 0, usersQ = { q: '', site: '', sort: 'created' };
  P.users = function (v) {
    var qi = el('input', { type: 'search', placeholder: 'ابحث بالاسم أو البريد', 'aria-label': 'بحث', value: usersQ.q });
    var sel = el('select', { 'aria-label': 'الموقع' }, [el('option', { value: '', text: 'كل المواقع' })].concat(SITES.filter(function (s) { return s !== 'main' && s !== 'translate'; }).map(function (s) { return el('option', { value: s, text: sname(s) }); })));
    sel.value = usersQ.site;
    var so = el('select', { 'aria-label': 'الترتيب' }, [el('option', { value: 'created', text: 'الأحدث تسجيلاً' }), el('option', { value: 'active', text: 'الأحدث نشاطاً' }), el('option', { value: 'name', text: 'الاسم' })]); so.value = usersQ.sort;
    var box = el('div'), pg = el('div', { class: 'row' });
    function go() { usersQ = { q: qi.value, site: sel.value, sort: so.value }; usersPage = 0; draw(); }
    qi.addEventListener('change', go); sel.addEventListener('change', go); so.addEventListener('change', go);
    var ex = el('button', { class: 'btn ghost', type: 'button', text: 'تصدير CSV', onclick: function () { rpc('admin_ac_users', { p_search: usersQ.q, p_site: usersQ.site || null, p_sort: usersQ.sort, p_limit: 1000, p_offset: 0 }).then(function (r) { csv('users', ['الاسم', 'البريد', 'الإنشاء', 'آخر نشاط', 'الحالة', 'المواقع', 'أيام النشاط 7', 'وافق على الشروط'], (r.rows || []).map(function (u) { return [u.name, u.email, u.created_at, u.last_active, u.status, (u.sites || []).join(' '), u.active_days_7, u.consent ? 'نعم' : 'لا']; })); }); } });
    v.appendChild(card(null, el('div', { class: 'row' }, [el('div', { class: 'grow' }, [qi]), sel, so, ex]))); v.appendChild(el('div', { class: 'grid' }, [box, pg]));
    function draw() {
      load(box, function () { return rpc('admin_ac_users', { p_search: usersQ.q, p_site: usersQ.site || null, p_sort: usersQ.sort, p_limit: 25, p_offset: usersPage * 25 }); }, function (r) {
        var rows = (r.rows || []).map(function (u) {
          var lv = Object.keys(u.levels || {}).map(function (s) { return sname(s) + ': ' + (u.levels[s] == null ? '—' : u.levels[s]); }).join(' · ') || '—';
          return [(u.is_admin ? '★ ' : '') + (u.name || '—'), u.email || '—', (u.sites || []).map(sname).join('، ') || '—', lv, ago(u.last_active), num(u.active_days_7) + ' / 7', statusPill(u.status), u.consent ? pill('وافق', 'ok') : pill('لم يوافق', 'na')];
        });
        clear(pg); box.appendChild(card('المستخدمون (' + num(r.total) + ')', table(['الاسم', 'البريد', 'المواقع', 'المستوى', 'آخر نشاط', 'أيام النشاط', 'الحالة', 'الشروط'], rows, function (i) { location.hash = '#/user/' + r.rows[i].id; })));
        if (usersPage > 0) pg.appendChild(el('button', { class: 'btn ghost', type: 'button', text: 'السابق', onclick: function () { usersPage--; draw(); } }));
        if ((usersPage + 1) * 25 < r.total) pg.appendChild(el('button', { class: 'btn ghost', type: 'button', text: 'التالي', onclick: function () { usersPage++; draw(); } }));
      });
    }
    draw();
  };

  P.user = function (v, id) {
    var box = el('div'); v.appendChild(box);
    load(box, function () { return rpc('admin_ac_user', { p_user: id }); }, function (u) {
      if (!u || !u.basic) { box.appendChild(empty('المستخدم غير موجود.')); return; }
      var b = u.basic;
      box.appendChild(el('p', null, [el('a', { href: '#/users', text: '← كل المستخدمين' })]));
      box.appendChild(card(null, [el('div', { class: 'row' }, [el('div', { class: 'grow' }, [el('h2', { text: (b.name || 'بدون اسم') + (b.is_admin ? ' ★' : '') }), el('span', { class: 'muted', text: b.email || '' })]), b.banned_until && new Date(b.banned_until) > new Date() ? pill('محظور', 'bad') : b.confirmed_at ? pill('نشط', 'ok') : pill('بريد غير مؤكَّد', 'warn'), b.terms_accepted_at ? pill('وافق على الشروط', 'ok') : pill('لم يوافق بعد', 'na')])]));
      var tabs = [['info', 'المعلومات'], ['devices', 'الأجهزة'], ['conn', 'الاتصال'], ['act', 'النشاط'], ['study', 'الدراسة'], ['prog', 'تطور المستوى'], ['ctl', 'التحكم']], tb = el('div', { class: 'tabs', role: 'tablist' }), pane = el('div');
      function show(k) { state.tab = k; var tabHelp = HELP.user[2].filter(function (x) { return x[0] === ({ info: 'المعلومات', devices: 'الأجهزة', conn: 'الاتصال', act: 'النشاط', study: 'الدراسة', prog: 'تطور المستوى', ctl: 'التحكم' })[k]; })[0]; Array.prototype.forEach.call(tb.children, function (x) { x.setAttribute('aria-selected', String(x.getAttribute('data-k') === k)); }); clear(pane); if (tabHelp) pane.appendChild(el('p', { class: 'note', text: '📖 ' + tabHelp[0] + ': ' + tabHelp[1] })); UT[k](pane, u); }
      tabs.forEach(function (t) { tb.appendChild(el('button', { class: 'tab', type: 'button', role: 'tab', 'data-k': t[0], text: t[1], onclick: function () { show(t[0]); } })); });
      box.appendChild(tb); box.appendChild(pane); show(state.tab || 'info');
    });
  };
  var UT = {};
  UT.info = function (p, u) {
    var b = u.basic;
    p.appendChild(card('بيانات الحساب', dl([['المعرّف', b.id], ['الاسم', b.name], ['البريد الإلكتروني', b.email], ['تاريخ الإنشاء', fmtDate(b.created_at)], ['تأكيد البريد', b.confirmed_at ? fmtDate(b.confirmed_at) : 'غير مؤكَّد'], ['آخر دخول', fmtDate(b.last_sign_in_at)], ['طرق الدخول', (b.providers || []).map(function (x) { return x.provider === 'google' ? 'Google' : x.provider === 'email' ? 'بريد وكلمة مرور' : x.provider; }).join('، ')], ['لغة الواجهة', b.ui_lang], ['لغة الشرح', b.explain_lang], ['الفئة العمرية', b.age_band], ['إصدار الشروط الموافَق عليه', b.terms_version], ['تاريخ الموافقة', b.terms_accepted_at ? fmtDate(b.terms_accepted_at) : null]])));
    p.appendChild(el('p', { class: 'note', text: 'لا يمكن لأي نظام عرض كلمة المرور؛ فهي تُخزَّن مشفّرة باتجاه واحد لدى Supabase Auth.' }));
  };
  UT.devices = function (p, u) {
    var d = u.devices || [];
    p.appendChild(card('الأجهزة المستخدمة (آخر 7 أيام)', table(['النوع', 'الطراز', 'النظام', 'إصدار النظام', 'المتصفح', 'إصدار المتصفح', 'الشاشة', 'لغة الجهاز', 'تطبيق مثبّت', 'جلسات', 'آخر ظهور'], d.map(function (x) { return [x.type === 'mobile' ? 'هاتف' : x.type === 'tablet' ? 'لوحي' : x.type === 'desktop' ? 'حاسوب' : dash(x.type), dash(x.model), dash(x.os), dash(x.os_version), dash(x.browser), dash(x.browser_version), x.width ? x.width + '×' + (x.height || '?') : dash(x.screen), dash(x.device_lang), x.installed === 'yes' ? 'نعم' : x.installed === 'no' ? 'لا' : NA, num(x.sessions), ago(x.last_seen)]; }))));
    p.appendChild(el('p', { class: 'note', text: 'القيم المكتوبة «غير متاح» لم يوفّرها المتصفح أو لم يوافق المستخدم على إرسالها. لا تُجمع بصمة خفية للجهاز ولا الموقع الجغرافي.' }));
  };
  UT.conn = function (p, u) {
    var c = u.connection || {}, k = el('div', { class: 'kpis' });
    k.appendChild(kpi('متوسط تحميل الصفحة', c.avg_load_ms == null ? '—' : num(c.avg_load_ms) + ' مللي ث')); k.appendChild(kpi('زمن استجابة الخادم', c.avg_ttfb_ms == null ? '—' : num(c.avg_ttfb_ms) + ' مللي ث'));
    k.appendChild(kpi('أخطاء تقنية', num(c.errors), '', c.errors ? 'bad' : 'ok')); k.appendChild(kpi('حالات انقطاع مسجّلة', num(c.offline_events)));
    p.appendChild(k); p.appendChild(card('نوع الاتصال', bars(c.net || {})));
    p.appendChild(card('آخر الأخطاء', (u.recent_errors || []).length ? table(['الوقت', 'الموقع', 'النوع', 'الرسالة'], u.recent_errors.map(function (e) { return [fmtDate(e.at), sname(e.site), e.kind, e.msg]; })) : empty('لا أخطاء مسجّلة لهذا المستخدم.')));
  };
  UT.act = function (p, u) {
    var d = u.per_day || [], lb = d.map(function (x) { return fmtDay(x.day); });
    p.appendChild(card('النشاط خلال 7 أيام', line(lb, [{ name: 'دقائق الدراسة', cls: 's1', values: d.map(function (x) { return x.minutes; }) }, { name: 'جلسات', cls: 's2', values: d.map(function (x) { return x.sessions; }) }])));
    var g = el('div', { class: 'grid g2' });
    g.appendChild(card('المواقع التي زارها', (u.sites_visited || []).length ? table(['الموقع', 'جلسات', 'آخر زيارة'], u.sites_visited.map(function (s) { return [sname(s.site), num(s.sessions), ago(s.last)]; })) : empty('لا جلسات مسجّلة.')));
    g.appendChild(card('الصفحات الأكثر فتحاً', bars(u.pages || [])));
    p.appendChild(g);
    p.appendChild(card('الجلسات الأخيرة', table(['الموقع', 'البداية', 'آخر نشاط', 'المدة (د)', 'نبضات'], (u.sessions || []).map(function (s) { return [sname(s.site), fmtDate(s.started_at), fmtDate(s.last_seen), num(s.minutes), num(s.pings)]; }))));
  };
  var STUDY_LBL = { lessons_done: 'دروس/مستويات مكتملة', words: 'كلمات', mistakes: 'أخطاء مسجّلة', active_days: 'أيام نشاط', minutes: 'دقائق', xp: 'نقاط خبرة', tests: 'اختبارات', avg_best: 'متوسط أفضل النتائج' };
  UT.study = function (p, u) {
    var st = u.study || [];
    if (!st.length) p.appendChild(empty('لم يحفظ هذا المستخدم أي تقدّم دراسي في المواقع بعد.'));
    st.forEach(function (s) {
      var m = s.summary || {}, c = card(sname(s.site) + ' — آخر حفظ ' + ago(s.updated_at), []);
      if (m.parsed === false) { c.appendChild(empty('تعذّر تحليل بيانات التقدّم لهذا الموقع (تنسيق غير مقروء).')); p.appendChild(c); return; }
      var k = el('div', { class: 'kpis' });
      k.appendChild(kpi('المستوى الحالي', m.level == null ? NA : (s.site === 'german' ? 'المرحلة ' + m.level : m.level)));
      Object.keys(STUDY_LBL).forEach(function (key) { if (m[key] != null) k.appendChild(kpi(STUDY_LBL[key], num(m[key]))); });
      if (m.placed != null) k.appendChild(kpi('اختبار تحديد المستوى', typeof m.placed === 'object' ? 'منجز' : String(m.placed)));
      c.appendChild(k);
      if (m.validated && m.validated.length) c.appendChild(el('p', { class: 'small', text: 'المستويات المعتمدة: ' + m.validated.join('، ') }));
      if (s.weak && s.weak.length) { c.appendChild(el('h3', { text: 'الأخطاء المتكررة / ما يحتاج مراجعة' })); c.appendChild(el('p', { class: 'small', text: s.weak.join('، ') })); }
      p.appendChild(c);
    });
    var ev = u.study_events || [];
    p.appendChild(card('أحداث الدراسة الأخيرة', ev.length ? table(['الوقت', 'الموقع', 'الحدث', 'الدرس', 'النتيجة'], ev.map(function (e) { return [fmtDate(e.at), sname(e.site), e.name === 'lesson_done' ? 'أكمل درساً' : e.name === 'lesson_open' ? 'فتح درساً' : 'اختبار', dash(e.id), e.score == null ? '—' : e.score]; })) : empty('لم تبدأ المواقع بإرسال أحداث الدروس والاختبارات بعد (تحتاج تحديثاً في المواقع). الأرقام أعلاه مأخوذة من التقدّم المحفوظ فعلاً.')));
    p.appendChild(el('p', { class: 'note', text: 'نقاط القوة والضعف تُشتق من البيانات المحفوظة فقط. الموقع الألماني يحفظ قائمة الأخطاء بالتفصيل، أما الإنجليزي والإسباني فيحفظان عددها فقط.' }));
  };
  UT.ctl = function (p, u) {
    var b = u.basic, banned = b.banned_until && new Date(b.banned_until) > new Date(), msg = el('p', { class: 'small', role: 'status' });
    if (b.is_admin) { p.appendChild(card('التحكم', empty('هذا حساب المدير. لا يمكن حظره أو حذفه من هنا.'))); return; }
    function act(fn, args, ok, after) { msg.textContent = 'جارٍ التنفيذ…'; rpc(fn, args).then(function () { msg.textContent = ok; if (after) after(); }, function (e) { msg.textContent = e && e.code === 'forbidden' ? 'ليست لديك صلاحية.' : 'تعذّر التنفيذ.'; }); }
    var ban = el('button', { class: 'btn ' + (banned ? 'ghost' : 'bad'), type: 'button', text: banned ? 'رفع الحظر عن الحساب' : 'حظر الحساب', onclick: function () {
      if (!banned && !confirm('حظر هذا الحساب؟ لن يستطيع تسجيل الدخول حتى ترفع الحظر. بياناته لا تُحذف.')) return;
      act('admin_ac_user_ban', { p_user: b.id, p_ban: !banned }, banned ? 'رُفع الحظر.' : 'تم الحظر.', function () { setTimeout(route, 800); }); } });
    p.appendChild(card('حالة الحساب', [el('p', { class: 'small muted', text: banned ? 'الحساب محظور حالياً.' : 'الحساب غير محظور. الحظر يمنع الدخول فقط ولا يحذف شيئاً.' }), ban]));
    var sel = el('select', { 'aria-label': 'الموقع' }, ['english', 'german', 'spanish'].map(function (x) { return el('option', { value: x, text: sname(x) }); }));
    p.appendChild(card('تصفير التقدّم الدراسي', [el('p', { class: 'small muted', text: 'يحذف تقدّم هذا المستخدم في الموقع المختار فقط. لا يمكن التراجع.' }), el('div', { class: 'row' }, [sel, el('button', { class: 'btn bad', type: 'button', text: 'تصفير', onclick: function () {
      if (!confirm('تصفير تقدّم ' + (b.email || '') + ' في ' + sname(sel.value) + '؟ لا يمكن التراجع.')) return;
      act('admin_ac_user_reset_site', { p_user: b.id, p_site: sel.value }, 'تم تصفير التقدّم.'); } })])]));
    p.appendChild(card('حذف الحساب نهائياً', [el('p', { class: 'small muted', text: 'يحذف الحساب وكل بياناته وتقدّمه في كل المواقع. لا يمكن التراجع.' }), el('button', { class: 'btn bad', type: 'button', text: 'حذف الحساب', onclick: function () {
      var t = prompt('للتأكيد اكتب بريد الحساب بالضبط:\n' + (b.email || '')); if (t == null) return; if (String(t).trim().toLowerCase() !== String(b.email || '').toLowerCase()) { msg.textContent = 'البريد غير مطابق، لم يُحذف شيء.'; return; }
      act('admin_ac_user_delete', { p_user: b.id }, 'تم حذف الحساب.', function () { setTimeout(function () { location.hash = '#/users'; }, 900); }); } })]));
    p.appendChild(msg);
  };
  UT.prog = function (p, u) {
    var sn = u.snapshots || [], by = {};
    sn.forEach(function (x) { (by[x.site] = by[x.site] || []).push(x); });
    var keys = Object.keys(by);
    if (!keys.length) { p.appendChild(empty('لا توجد لقطات بعد. تُؤخذ لقطة يومية لتقدّم كل مستخدم تلقائياً وتتراكم حتى 7 أيام، فتظهر المقارنة بين بداية الأسبوع ونهايته هنا.')); return; }
    keys.forEach(function (s) {
      var a = by[s], f = a[0].s || {}, l = a[a.length - 1].s || {};
      var c = card(sname(s), []);
      c.appendChild(line(a.map(function (x) { return fmtDay(x.day); }), [{ name: 'دروس مكتملة', cls: 's1', values: a.map(function (x) { return (x.s || {}).lessons_done || 0; }) }, { name: 'كلمات', cls: 's2', values: a.map(function (x) { return (x.s || {}).words || 0; }) }]));
      var rows = ['lessons_done', 'words', 'mistakes', 'active_days', 'xp', 'minutes'].filter(function (k) { return f[k] != null || l[k] != null; }).map(function (k) { var d = (+l[k] || 0) - (+f[k] || 0); return [STUDY_LBL[k], num(f[k]), num(l[k]), (d > 0 ? '+' : '') + num(d)]; });
      c.appendChild(el('h3', { text: 'بداية الفترة (' + fmtDay(a[0].day) + ') مقابل آخرها (' + fmtDay(a[a.length - 1].day) + ')' })); c.appendChild(table(['المؤشر', 'البداية', 'الآن', 'الفرق'], rows));
      p.appendChild(c);
    });
  };

  var SC = { main: 1, translate: 1 };
  P.sites = function (v) {
    v.appendChild(dayChips(route));
    var box = el('div'); v.appendChild(box);
    load(box, function () { return rpc('admin_ac_sites', { p_day: state.day || null }); }, function (list) {
      var g = el('div', { class: 'grid g3' });
      list.forEach(function (s) {
        var up = s.up === true ? pill('يعمل', 'ok') : s.up === false ? pill('لا يستجيب', 'bad') : pill('لم يُفحص بعد', 'na');
        var c = card(sname(s.site), [el('div', { class: 'row' }, [up, s.uptime_24h != null ? pill('جاهزية 24 س: ' + s.uptime_24h + '%', s.uptime_24h >= 99 ? 'ok' : 'warn') : null]),
          dl([['المستخدمون', num(s.users)], ['نشطون', num(s.active_users)], ['جدد', num(s.new_users)], ['الجلسات', num(s.sessions)], ['متوسط مدة الاستخدام', s.avg_minutes == null ? '—' : num(s.avg_minutes) + ' د'], ['دروس مكتملة', num(s.lessons_done)], ['متوسط الاختبارات', s.avg_score == null ? 'غير متاح' : s.avg_score], ['أخطاء', num(s.errors)], ['آخر اتصال بقاعدة البيانات', ago(s.last_session || s.last_event)], ['آخر فحص للموقع', ago(s.checked_at)]]),
          el('a', { href: '#/site/' + s.site, text: 'تفاصيل الموقع ←' })]);
        g.appendChild(c);
      });
      box.appendChild(g);
      var cmp = el('div', { class: 'grid g2' });
      cmp.appendChild(card('مقارنة: المستخدمون', bars(list.map(function (s) { return { label: s.site, n: s.users }; }), sname)));
      cmp.appendChild(card('مقارنة: الجلسات', bars(list.map(function (s) { return { label: s.site, n: s.sessions }; }), sname)));
      cmp.appendChild(card('مقارنة: دروس مكتملة', bars(list.map(function (s) { return { label: s.site, n: s.lessons_done }; }), sname)));
      cmp.appendChild(card('مقارنة: الأخطاء', bars(list.map(function (s) { return { label: s.site, n: s.errors }; }), sname)));
      box.appendChild(el('div', { class: 'grid' }, [cmp]));
      box.appendChild(el('p', { class: 'note', text: 'الموقعان الرئيسي والترجمة بلا حسابات تعليمية، لذلك تبقى أرقام «المستخدمين» و«الدروس» لهما صفراً. «يعمل / لا يستجيب» نتيجة فحص حقيقي تجريه قاعدة البيانات كل 10 دقائق.' }));
    });
  };
  P.site = function (v, s) {
    if (SITES.indexOf(s) < 0) { v.appendChild(empty('موقع غير معروف.')); return; }
    v.appendChild(el('p', null, [el('a', { href: '#/sites', text: '← المواقع الخمسة' })]));
    v.appendChild(dayChips(route));
    var box = el('div'); v.appendChild(box);
    load(box, function () { return Promise.all([rpc('admin_ac_sites', { p_day: state.day || null }), rpc('admin_devices', { p_site: s, p_days: 7 }), rpc('admin_errors_grouped', { p_site: s, p_days: 7 })]); }, function (r) {
      var x = r[0].filter(function (q) { return q.site === s; })[0] || {}, d = r[1], e = r[2], k = el('div', { class: 'kpis' });
      k.appendChild(kpi('المستخدمون', num(x.users))); k.appendChild(kpi('نشطون', num(x.active_users))); k.appendChild(kpi('جدد', num(x.new_users))); k.appendChild(kpi('الجلسات', num(x.sessions)));
      k.appendChild(kpi('متوسط المدة', x.avg_minutes == null ? '—' : num(x.avg_minutes) + ' د')); k.appendChild(kpi('دروس مكتملة', num(x.lessons_done))); k.appendChild(kpi('أخطاء', num(x.errors), '', x.errors ? 'bad' : 'ok'));
      k.appendChild(kpi('الحالة', x.up === true ? 'يعمل' : x.up === false ? 'متوقف' : '—', x.uptime_24h != null ? 'جاهزية 24 س: ' + x.uptime_24h + '%' : '', x.up === false ? 'bad' : x.up ? 'ok' : ''));
      box.appendChild(el('h2', { text: sname(s) })); box.appendChild(k);
      var g = el('div', { class: 'grid g2' });
      g.appendChild(card('الأجهزة', bars(d.device || {}))); g.appendChild(card('أنظمة التشغيل', bars(d.os || {}))); g.appendChild(card('المتصفحات', bars(d.browser || {}))); g.appendChild(card('لغات الواجهة', bars(d.ui || {})));
      g.appendChild(card('ساعات الاستخدام', hours(d.hours)));
      g.appendChild(card('السرعة', (d.perf || []).length ? table(['عدد القياسات', 'تحميل الصفحة (مللي ث)', 'استجابة الخادم (مللي ث)'], d.perf.map(function (q) { return [num(q.n), num(q.load), num(q.ttfb)]; })) : empty('لا قياسات سرعة بعد.')));
      box.appendChild(g);
      var eb = el('div'); box.appendChild(eb); errorGroups(eb, e);
      if (!SC[s]) box.appendChild(el('p', null, [el('a', { class: 'btn ghost', href: '#/users', text: 'عرض مستخدمي هذا الموقع', onclick: function () { usersQ.site = s; } })]));
    });
  };

  function errorGroups(box, e) {
    var gr = e.groups || [];
    var c = card('الأخطاء المطلوب حلها (آخر 7 أيام) — ' + num(e.total), []);
    if (!gr.length) { c.appendChild(empty('لا أخطاء مسجّلة في آخر 7 أيام.')); box.appendChild(c); return; }
    c.appendChild(line((e.per_day || []).map(function (d) { return fmtDay(d.day); }), [{ name: 'أخطاء', cls: 's1', values: (e.per_day || []).map(function (d) { return d.n; }) }]));
    var lines = ['تقرير أخطاء LANGUWAY (آخر 7 أيام): ' + e.total + ' خطأ'];
    gr.forEach(function (g, i) {
      var env = [(g.browsers || []).join('/'), (g.systems || []).join('/'), (g.routes || []).join('/')].filter(Boolean).join(' · ');
      c.appendChild(el('div', { class: 'alert' }, [el('div', null, [el('b', { text: '#' + (i + 1) + ' ' + g.msg }), el('span', { class: 'small muted', text: sname(g.site) + ' · ' + g.kind + ' · ' + num(g.n) + ' مرة · أول ظهور ' + fmtDate(g.first_seen) + ' · آخر ظهور ' + fmtDate(g.last_seen) }), env ? el('div', { class: 'tiny muted', text: env }) : null, g.stack ? el('div', { class: 'tiny muted', dir: 'ltr', text: g.stack }) : null])]));
      lines.push('#' + (i + 1) + ' [' + g.site + '/' + g.kind + '] ' + g.n + '× ' + g.msg + (env ? ' | ' + env : '') + (g.stack ? ' | ' + String(g.stack).replace(/\s+/g, ' ') : ''));
    });
    var m = el('p', { class: 'small', role: 'status' });
    c.appendChild(el('button', { class: 'btn gold', type: 'button', text: 'نسخ تقرير الأخطاء', onclick: function () { var t = lines.join('\n'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { m.textContent = 'تم النسخ. الصقه في المحادثة لكي تُحَلّ الأخطاء.'; }, function () { m.textContent = t; }); else m.textContent = t; } }));
    c.appendChild(el('button', { class: 'btn ghost', type: 'button', text: 'تصدير CSV', onclick: function () { csv('errors', ['الموقع', 'النوع', 'الرسالة', 'العدد', 'أول ظهور', 'آخر ظهور'], gr.map(function (g) { return [g.site, g.kind, g.msg, g.n, g.first_seen, g.last_seen]; })); } }));
    c.appendChild(m); box.appendChild(c);
  }

  P.analytics = function (v) {
    var box = el('div'); v.appendChild(box);
    load(box, function () { return rpc('admin_ac_analytics'); }, function (a) {
      var d = a.daily || [], lb = d.map(function (x) { return fmtDay(x.day); }), today = d.length ? d[d.length - 1] : {}, k = el('div', { class: 'kpis' });
      k.appendChild(kpi('نشطون اليوم', num(today.users))); k.appendChild(kpi('نشطون هذا الأسبوع', num(a.wau))); k.appendChild(kpi('زوار اليوم', num(today.visitors))); k.appendChild(kpi('متوسط وقت الدراسة', a.avg_minutes == null ? '—' : num(a.avg_minutes) + ' د', 'لكل جلسة'));
      k.appendChild(kpi('متوسط نتائج الاختبارات', a.quiz_avg && a.quiz_avg.avg != null ? String(a.quiz_avg.avg) : 'غير متاح', a.quiz_avg ? num(a.quiz_avg.n) + ' اختبار مسجّل' : ''));
      box.appendChild(k);
      box.appendChild(card('تطور النشاط (7 أيام)', line(lb, [{ name: 'زوار', cls: 's1', values: d.map(function (x) { return x.visitors; }) }, { name: 'مستخدمون نشطون', cls: 's2', values: d.map(function (x) { return x.users; }) }, { name: 'مستخدمون جدد', cls: 's3', values: d.map(function (x) { return x.new_users; }) }])));
      var g = el('div', { class: 'grid g2' });
      g.appendChild(card('المستخدمون حسب الموقع', bars(a.users_by_site || {}, sname)));
      g.appendChild(card('توزيع المستويات', (a.levels || []).length ? table(['الموقع', 'المستوى', 'عدد المستخدمين'], a.levels.map(function (x) { return [sname(x.site), x.level, num(x.n)]; })) : empty('لا بيانات مستويات بعد.')));
      g.appendChild(card('الأجهزة', bars(a.devices || {}))); g.appendChild(card('أنظمة التشغيل', bars(a.os || {}))); g.appendChild(card('المتصفحات', bars(a.browsers || {})));
      box.appendChild(g);
      var les = el('div', { class: 'grid g3' }); function lessonList(rows) { return rows.length ? table(['الموقع', 'الدرس', 'العدد'], rows.map(function (x) { return [sname(x.site), x.id, num(x.n)]; })) : empty('لا بيانات.'); }
      les.appendChild(card('أكثر الدروس استخداماً', lessonList(a.top_opened || []))); les.appendChild(card('أكثر الدروس إكمالاً', lessonList(a.top_done || [])));
      les.appendChild(card('دروس يتوقف عندها المستخدمون', (a.stuck || []).length ? table(['الموقع', 'الدرس', 'فُتح', 'أُكمل'], a.stuck.map(function (x) { return [sname(x.site), x.id, num(x.opened), num(x.done)]; })) : empty('لا بيانات.')));
      box.appendChild(les);
      if (!a.lesson_events) box.appendChild(el('p', { class: 'note', text: 'قوائم الدروس والاختبارات فارغة لأن المواقع لم تبدأ بعد بإرسال أحداث «فتح درس / إكمال درس / نتيجة اختبار». هذا يحتاج تعديلاً صغيراً في كل موقع تعليمي (مذكور في خطة التعديلات) ولن أعرض أرقاماً مختلقة.' }));
    });
  };

  P.alerts = function (v) {
    var a = el('div'), h = el('div'), e = el('div'); v.appendChild(a); v.appendChild(h); v.appendChild(e);
    load(a, function () { return rpc('admin_ac_alerts'); }, function (r) {
      var list = r.alerts || [];
      a.appendChild(card('التنبيهات', list.length ? list.map(alertEl) : el('div', { class: 'alert ok' }, [el('div', null, [el('b', { text: 'لا توجد مشكلات مكتشفة الآن.' }), el('span', { class: 'small muted', text: 'آخر تقييم: ' + fmtDate(r.checked_at) })])])));
      a.appendChild(card('ما لا يقيسه النظام بعد', el('ul', { class: 'muted' }, (r.not_measured || []).map(function (t) { return el('li', { text: t }); }))));
    });
    load(h, function () { return rpc('admin_ac_health'); }, function (r) {
      h.appendChild(card('حالة الخدمات (فحص حقيقي كل 10 دقائق)', table(['الخدمة', 'الحالة', 'رمز الاستجابة', 'جاهزية 24 س', 'جاهزية 7 أيام', 'آخر فحص'], (r.targets || []).map(function (t) { return [sname(t.target), t.ok === true ? pill('يعمل', 'ok') : t.ok === false ? pill('لا يستجيب', 'bad') : pill('لم يُفحص', 'na'), dash(t.status), t.uptime_24h == null ? '—' : t.uptime_24h + '%', t.uptime_7d == null ? '—' : t.uptime_7d + '%', ago(t.at)]; }))));
    });
    load(e, function () { return rpc('admin_errors_grouped', { p_site: null, p_days: 7 }); }, function (r) { errorGroups(e, r); });
  };

  P.devices = function (v) {
    var site = '', sel = el('select', { 'aria-label': 'الموقع' }, [el('option', { value: '', text: 'كل المواقع' })].concat(SITES.map(function (s) { return el('option', { value: s, text: sname(s) }); }))), box = el('div');
    sel.addEventListener('change', function () { site = sel.value; draw(); }); v.appendChild(card(null, sel)); v.appendChild(box);
    function draw() {
      load(box, function () { return rpc('admin_devices', { p_site: site || null, p_days: 7 }); }, function (d) {
        var k = el('div', { class: 'kpis' }); k.appendChild(kpi('أحداث مسجّلة (7 أيام)', num(d.events))); box.appendChild(k);
        var g = el('div', { class: 'grid g3' });
        [['نوع الجهاز', d.device], ['نظام التشغيل', d.os], ['المتصفح', d.browser], ['حجم الشاشة', d.screen], ['تطبيق مثبّت أم متصفح', d.pwa], ['نوع الاتصال', d.net], ['لغة الواجهة', d.ui], ['نسخة التطبيق', d.version]].forEach(function (x) { g.appendChild(card(x[0], bars(x[1] || {}))); });
        g.appendChild(card('ساعات الاستخدام', hours(d.hours))); g.appendChild(card('أكثر الصفحات زيارة', bars(d.routes || [])));
        g.appendChild(card('السرعة لكل موقع', (d.perf || []).length ? table(['الموقع', 'قياسات', 'تحميل (مللي ث)', 'استجابة (مللي ث)'], d.perf.map(function (q) { return [sname(q.site), num(q.n), num(q.load), num(q.ttfb)]; })) : empty('لا قياسات بعد.')));
        box.appendChild(g);
        box.appendChild(el('p', { class: 'note', text: 'الأرقام تأتي من أحداث مجهولة أرسلها زوار وافقوا على الإحصاء. حقل «؟» يعني أن الحدث لم يتضمن هذه المعلومة.' }));
      });
    }
    draw();
  };

  var INVENTORY = [
    ['الحساب', 'البريد الإلكتروني والاسم الذي يدخله المستخدم، وكلمة المرور (مشفّرة باتجاه واحد لدى Supabase Auth ولا يراها أحد). تُحفظ حتى يحذف المستخدم حسابه.'],
    ['التقدّم الدراسي', 'الدروس والاختبارات والمفردات والأخطاء لكل موقع تعليمي، مرتبطة بالحساب. تُحفظ حتى الحذف.'],
    ['الموافقة', 'إصدار الشروط والخصوصية الذي وافق عليه المستخدم وتاريخ الموافقة. لا يمكن إنشاء حساب بدونها.'],
    ['الإحصاء المجهول (اختياري)', 'نوع الجهاز، نظام التشغيل، المتصفح، حجم الشاشة، لغة الواجهة، نوع الاتصال، سرعة التحميل، نسخة الموقع، الصفحة المفتوحة، وأخطاء تقنية. بلا IP ولا موقع جغرافي ولا بصمة جهاز. تُحفظ 7 أيام ثم تُحذف تلقائياً.'],
    ['الجلسات', 'وقت بداية الجلسة وآخر نشاط فيها، وتُربط بالحساب فقط إذا كان المستخدم مسجّلاً ووافق على الإحصاء. تُحفظ 7 أيام.'],
    ['فحص الخدمات', 'نتيجة فحص دوري لتوفّر المواقع وقاعدة البيانات (رمز الاستجابة والوقت). لا علاقة له بالمستخدمين. يُحفظ 7 أيام.'],
    ['سجل التدقيق', 'عمليات المدير المهمة (مثل تغيير إعدادات الموافقة).']
  ];
  P.account = function (v) {
    var me = v;
    load(me, function () { return ID.me(); }, function (u) {
      var nameIn = el('input', { type: 'text', maxlength: '60', value: u.name || '', 'aria-label': 'الاسم المعروض' }), nm = el('p', { class: 'small', role: 'status' });
      var nb = el('button', { class: 'btn ghost', type: 'button', text: 'حفظ الاسم', onclick: function () { ID.setName(nameIn.value.trim()).then(function () { nm.textContent = 'تم حفظ الاسم.'; }, function () { nm.textContent = 'تعذّر الحفظ.'; }); } });
      var pm = el('p', { class: 'small', role: 'status' }), em = el('p', { class: 'small', role: 'status' });
      var p1 = el('input', { type: 'password', autocomplete: 'new-password', dir: 'ltr', 'aria-label': 'كلمة المرور الجديدة' }), p2 = el('input', { type: 'password', autocomplete: 'new-password', dir: 'ltr', 'aria-label': 'تأكيد كلمة المرور' });
      var pb = el('button', { class: 'btn gold', type: 'button', text: 'تغيير كلمة المرور', onclick: function () {
        pm.textContent = ''; if (p1.value.length < 12) { pm.textContent = 'كلمة المرور يجب ألا تقل عن 12 حرفاً.'; return; } if (p1.value !== p2.value) { pm.textContent = 'التأكيد لا يطابق.'; return; }
        pb.disabled = true; ID.setPassword(p1.value).then(function () { pb.disabled = false; p1.value = p2.value = ''; pm.textContent = 'تم تغيير كلمة المرور. استعملها في الدخول القادم.'; }, function (e) { pb.disabled = false; pm.textContent = e && e.code === 'weak_password' ? 'كلمة المرور ضعيفة أو مسرّبة، اختر أقوى.' : e && e.code === 'same_password' ? 'هي نفس كلمة المرور الحالية.' : 'تعذّر التغيير.'; }); } });
      var ei = el('input', { type: 'email', autocomplete: 'email', dir: 'ltr', 'aria-label': 'البريد الجديد' });
      var eb = el('button', { class: 'btn ghost', type: 'button', text: 'تغيير البريد (اسم المستخدم)', onclick: function () {
        em.textContent = ''; if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ei.value)) { em.textContent = 'بريد غير صالح.'; return; }
        eb.disabled = true; ID.setEmail(ei.value.trim()).then(function () { eb.disabled = false; em.textContent = 'أُرسل رابط تأكيد إلى العنوان الجديد (وربما إلى القديم). لا يتغير البريد حتى تفتح الرابط. الدخول يبقى بالقديم إلى ذلك الحين.'; }, function () { eb.disabled = false; em.textContent = 'تعذّر الإرسال.'; }); } });
      me.appendChild(card('حساب المدير', [dl([['اسم الدخول (البريد)', u.email]]), el('p', { class: 'note', text: 'يوجد حساب مدير واحد فقط، وقاعدة البيانات تمنع إضافة غيره. يمكنك الدخول به من أكثر من جهاز.' }),
        el('h3', { text: 'الاسم المعروض' }), nameIn, nb, nm, el('h3', { text: 'تغيير كلمة المرور' }), el('label', { text: 'كلمة المرور الجديدة (12 حرفاً فأكثر)' }), p1, el('label', { text: 'تأكيد كلمة المرور' }), p2, pb, pm,
        el('h3', { text: 'تغيير البريد' }), el('label', { text: 'البريد الجديد' }), ei, eb, em]));
    });
    v.appendChild(el('p', null, [el('button', { class: 'btn ghost', type: 'button', text: 'تسجيل الخروج من هذا الجهاز', onclick: function () { ID.logout().then(boot); } })]));
  };

  /* ---------- CSV ---------- */
  function csv(name, head, rows) {
    function c(x) { x = x == null ? '' : String(x); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; }
    var t = '\ufeff' + [head].concat(rows).map(function (r) { return r.map(c).join(','); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = name + '-' + ymd(new Date()) + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- notices ---------- */
  P.notices = function (v) {
    var box = el('div'), form = el('div'), msg = el('p', { class: 'small', role: 'status' });
    var site = el('select', { 'aria-label': 'الموقع' }, [el('option', { value: 'all', text: 'كل المواقع' })].concat(SITES.map(function (x) { return el('option', { value: x, text: sname(x) }); })));
    var lvl = el('select', { 'aria-label': 'النوع' }, [['info', 'معلومة'], ['warn', 'تنبيه'], ['critical', 'عاجل / صيانة']].map(function (x) { return el('option', { value: x[0], text: x[1] }); }));
    var ti = el('input', { type: 'text', maxlength: '80', 'aria-label': 'العنوان', placeholder: 'العنوان (حتى 80 حرفاً)' }), bo = el('textarea', { maxlength: '400', rows: '3', 'aria-label': 'النص', placeholder: 'النص (اختياري، حتى 400 حرف)' }), en = el('input', { type: 'datetime-local', 'aria-label': 'ينتهي في' });
    var go = el('button', { class: 'btn gold', type: 'button', text: 'نشر الإشعار', onclick: function () {
      if (!ti.value.trim()) { msg.textContent = 'اكتب عنواناً.'; return; } go.disabled = true;
      rpc('admin_ac_notice_save', { p_id: null, p_site: site.value, p_level: lvl.value, p_title: ti.value.trim(), p_body: bo.value.trim(), p_ends: en.value ? new Date(en.value).toISOString() : null, p_active: true }).then(function () { go.disabled = false; ti.value = bo.value = en.value = ''; msg.textContent = 'نُشر. يظهر في الموقع خلال دقائق لمن يفتحه.'; draw(); }, function () { go.disabled = false; msg.textContent = 'تعذّر النشر.'; });
    } });
    form.appendChild(card('إشعار جديد للزوار', [el('p', { class: 'small muted', text: 'يظهر شريطاً في أعلى الموقع المختار (أو في كل المواقع) لكل من يفتحه. استخدمه للصيانة أو الأخبار أو التنبيه. يمكنك تحديد وقت الانتهاء أو إيقافه يدوياً.' }), el('label', { text: 'الموقع' }), site, el('label', { text: 'النوع' }), lvl, el('label', { text: 'العنوان' }), ti, el('label', { text: 'النص' }), bo, el('label', { text: 'ينتهي تلقائياً في (اختياري)' }), en, go, msg]));
    v.appendChild(form); v.appendChild(box);
    function draw() {
      load(box, function () { return rpc('admin_ac_notices'); }, function (rows) {
        var LV = { info: pill('معلومة', 'ok'), warn: pill('تنبيه', 'warn'), critical: pill('عاجل', 'bad') };
        box.appendChild(card('الإشعارات (' + num(rows.length) + ')', rows.length ? table(['الموقع', 'النوع', 'العنوان', 'ينتهي', 'الحالة', ''], rows.map(function (n) {
          var live = n.active && (!n.ends_at || new Date(n.ends_at) > new Date());
          return [n.site_id === 'all' ? 'الكل' : sname(n.site_id), LV[n.level] || n.level, n.title, n.ends_at ? fmtDate(n.ends_at) : 'بلا نهاية', live ? pill('ظاهر', 'ok') : pill(n.active ? 'منتهٍ' : 'متوقف', 'na'),
            el('div', { class: 'row' }, [el('button', { class: 'btn ghost', type: 'button', text: n.active ? 'إيقاف' : 'تفعيل', onclick: function () { rpc('admin_ac_notice_save', { p_id: n.id, p_site: n.site_id, p_level: n.level, p_title: n.title, p_body: n.body, p_ends: n.ends_at, p_active: !n.active }).then(draw); } }), el('button', { class: 'btn bad', type: 'button', text: 'حذف', onclick: function () { if (confirm('حذف هذا الإشعار؟')) rpc('admin_ac_notice_delete', { p_id: n.id }).then(draw); } })])];
        })) : empty('لا إشعارات بعد.')));
      });
    }
    draw();
  };

  /* ---------- feedback inbox ---------- */
  P.inbox = function (v) {
    var box = el('div'); v.appendChild(box);
    function draw() {
      load(box, function () { return rpc('admin_ac_feedback', { p_limit: 200 }); }, function (r) {
        var rows = r.rows || [];
        box.appendChild(el('p', { class: 'note', text: 'رسائل «أبلغ عن مشكلة» التي يرسلها الزوار من المواقع. لا تتضمن اسماً ولا بريداً ولا أي بيانات تعريف. تبقى حتى تحذفها أنت. غير المقروءة: ' + num(r.unread) }));
        box.appendChild(rows.length ? el('div', { class: 'grid' }, rows.map(function (f) {
          return card(sname(f.site_id) + ' · ' + fmtDate(f.created_at) + (f.is_read ? '' : ' · جديدة'), [el('p', { text: f.message }), el('div', { class: 'row' }, [
            el('button', { class: 'btn ghost', type: 'button', text: f.is_read ? 'علّم كغير مقروءة' : 'علّم كمقروءة', onclick: function () { rpc('admin_ac_feedback_mark', { p_id: f.id, p_read: !f.is_read }).then(draw); } }),
            el('button', { class: 'btn bad', type: 'button', text: 'حذف', onclick: function () { if (confirm('حذف الرسالة؟')) rpc('admin_ac_feedback_delete', { p_id: f.id }).then(draw); } })])], f.is_read ? '' : 'new');
        })) : empty('لا رسائل.'));
      });
    }
    draw();
  };

  P.settings = function (v) {
    var sbox = el('div'), abox = el('div');
    var run = el('p', { class: 'small', role: 'status' });
    function runTask(t, q) { if (!confirm(q)) return; run.textContent = 'جارٍ التنفيذ…'; rpc('admin_ac_run', { p_task: t }).then(function () { run.textContent = 'تم التنفيذ وتسجيله في سجل التدقيق.'; }, function () { run.textContent = 'تعذّر التنفيذ.'; }); }
    v.appendChild(card('تشغيل يدوي', [el('p', { class: 'small muted', text: 'الجدولة التلقائية تعمل وحدها (تنظيف يومي وفحص كل 10 دقائق). هنا تشغّلها فوراً.' }), el('div', { class: 'row' }, [
      el('button', { class: 'btn ghost', type: 'button', text: 'فحص المواقع الآن', onclick: function () { runTask('health', 'تشغيل فحص المواقع الآن؟'); } }),
      el('button', { class: 'btn bad', type: 'button', text: 'تنظيف السجلات الأقدم من 7 أيام الآن', onclick: function () { runTask('purge', 'حذف سجلات المراقبة الأقدم من 7 أيام؟ الحسابات والتقدّم لا يُمسّان.'); } })]), run]));
    v.appendChild(card('ما الذي تجمعه المنظومة؟', el('dl', { class: 'dl' }, INVENTORY.reduce(function (a, x) { a.push(el('dt', { text: x[0] })); a.push(el('dd', { text: x[1] })); return a; }, []))));
    v.appendChild(el('p', { class: 'note', text: 'سياسة الاحتفاظ: السجلات التفصيلية (الأحداث، الأخطاء، الجلسات، فحوص الخدمات، لقطات التقدّم) تُحذف تلقائياً بعد 7 أيام بمهمة يومية في قاعدة البيانات. الحسابات والتقدّم الدراسي لا تُحذف بسبب انتهاء المدة.' }));
    v.appendChild(sbox);
    load(sbox, function () { return rpc('admin_ac_settings'); }, function (s) {
      var on = s.consent_required === true, msg = el('p', { class: 'small', role: 'status' });
      var b = el('button', { class: 'btn ' + (on ? 'ghost' : 'gold'), type: 'button', text: on ? 'إيقاف إلزام الموافقة' : 'تفعيل إلزام الموافقة', onclick: function () {
        if (!on && !confirm('عند التفعيل لن يستطيع أحد إنشاء حساب بالبريد دون الموافقة على الشروط والخصوصية، ولن يُحفظ تقدّم حساب لم يوافق. هل نسخ المواقع المنشورة تدعم ذلك؟ إن لم تكن حُدّثت فسيفشل التسجيل فيها.')) return;
        b.disabled = true; rpc('admin_ac_set', { p_key: 'consent_required', p_value: !on }).then(function () { msg.textContent = 'تم الحفظ وتسجيله في سجل التدقيق.'; setTimeout(route, 700); }, function () { b.disabled = false; msg.textContent = 'تعذّر الحفظ.'; });
      } });
      sbox.appendChild(card('الموافقة على الشروط والخصوصية', [dl([['إلزام الموافقة قبل إنشاء حساب', on ? pill('مفعّل', 'ok') : pill('غير مفعّل بعد', 'warn')], ['إصدار الشروط الحالي', s.terms_version], ['وافقوا على الشروط', num(s.accepted_users) + ' من ' + num(s.total_users)], ['عدد المديرين', num(s.admins)]]), el('p', { class: 'small muted', text: on ? 'الإلزام مفعّل على مستوى قاعدة البيانات.' : 'لا يُفعَّل إلا بعد نشر نسخ المواقع التي ترسل الموافقة، وإلا فشل التسجيل فيها.' }), b, msg]));
    });
    v.appendChild(abox);
    load(abox, function () { return rpc('admin_audit', { p_limit: 40 }); }, function (rows) {
      abox.appendChild(card('سجل تدقيق الإدارة', rows.length ? table(['الوقت', 'العملية', 'التفاصيل'], rows.map(function (r) { return [fmtDate(r.created_at), r.action, JSON.stringify(r.detail || {})]; })) : empty('لا عمليات مسجّلة بعد.')));
    });
  };


  /* ---------- built-in guide: every section explains itself ---------- */
  var HELP = {
    overview: ['ما هي «نظرة عامة»؟', 'هذه الصفحة هي لوحة القيادة: صورة سريعة لحال المنظومة كلها (الموقع الرئيسي والترجمة والإنجليزي والألماني والإسباني) في يوم أو في آخر 7 أيام. اختر المدة من الأزرار في الأعلى، فتتغير كل الأرقام.', [
      ['إجمالي المستخدمين', 'عدد الحسابات المسجّلة في LANGUWAY ID كلها منذ البداية (لا يتأثر باختيار اليوم).'],
      ['مستخدمون جدد', 'حسابات أُنشئت داخل المدة المختارة.'],
      ['مستخدمون نشطون', 'حسابات مسجّلة فتحت أحد المواقع ووافقت على الإحصاء المجهول، فسُجّلت لها جلسة.'],
      ['زوار (جلسات مجهولة)', 'أجهزة مختلفة فتحت المواقع ووافقت على الإحصاء، سواء سجّلت دخولاً أو لا. لا نعرف من هم.'],
      ['الجلسات', 'عدد مرات فتح المواقع. الجلسة تبدأ عند فتح الموقع وتُحدَّث كل دقيقة أثناء بقاء الصفحة ظاهرة.'],
      ['متوسط مدة الجلسة', 'متوسط الدقائق التي بقي فيها الزائر فعلاً. جلسة لحظية (أقل من نبضة) لا تُحسب.'],
      ['أحداث الاستخدام', 'كل ما سجّلته المواقع: زيارة، فتح درس، إكمال درس، نتيجة اختبار، قياس سرعة.'],
      ['أخطاء تقنية', 'أخطاء برمجية حدثت عند الزوار. الرقم الأحمر يعني أن شيئاً يحتاج إصلاحاً (التفاصيل في «التنبيهات والأخطاء»).'],
      ['النشاط اليومي', 'رسم يوضّح كل يوم: الجلسات والمستخدمين والأخطاء. ارتفاع الخط الأحمر مؤشر سيئ.'],
      ['ساعات الذروة', 'في أي ساعة من اليوم يفتح الناس المواقع (بتوقيت UTC؛ ليبيا = UTC+2، أي أضف ساعتين).'],
      ['آخر عمليات الدخول', 'آخر من سجّل دخولاً. اضغط على صف لفتح ملفه الكامل.']],
      'لا ترى أرقاماً؟ فهذا يعني أن لا أحد وافق على الإحصاء بعد أو أن المواقع لم تُحدَّث عند الناس. لا نختلق أرقاماً أبداً.'],
    users: ['ما هي «المستخدمون»؟', 'دليل بكل الحسابات. ابحث بالاسم أو البريد، وفلتر بالموقع، ورتّب بالأحدث تسجيلاً أو نشاطاً أو بالاسم. اضغط على أي صف لفتح ملف المستخدم الكامل. زر «تصدير CSV» ينزّل القائمة كملف يفتح في Excel.', [
      ['المواقع', 'المواقع التعليمية التي حفظ فيها هذا المستخدم تقدّماً.'],
      ['المستوى', 'مستواه الحالي في كل موقع (الإنجليزي والإسباني: A1–C2، الألماني: رقم المرحلة).'],
      ['آخر نشاط', 'متى استخدم آخر مرة أي موقع.'],
      ['أيام النشاط', 'كم يوماً من آخر 7 أيام فتح فيها المواقع.'],
      ['الحالة', 'نشط، أو «بريد غير مؤكَّد» (لم يفتح رابط التأكيد)، أو محظور.'],
      ['الشروط', 'هل وافق على شروط الاستخدام وسياسة الخصوصية؟ بالضبط ما نعرضه عند التسجيل.']]],
    user: ['ما هو «ملف المستخدم»؟', 'كل ما نعرفه عن مستخدم واحد في ستة تبويبات وتبويب للتحكم. لا نعرض كلمة مرور أبداً (لا أحد يستطيع رؤيتها). والمعلومات التقنية لا تظهر إلا إذا وافق المستخدم على الإحصاء.', [
      ['المعلومات', 'بيانات الحساب: الاسم والبريد وتاريخ الإنشاء وطرق الدخول وإصدار الشروط الذي وافق عليه ومتى.'],
      ['الأجهزة', 'الأجهزة التي دخل منها: النوع والنظام والمتصفح وحجم الشاشة. «غير متاح» تعني أن المتصفح لم يعطِ المعلومة.'],
      ['الاتصال', 'سرعة تحميل صفحاته وزمن استجابة الخادم وعدد الأخطاء التي واجهها ونوع الاتصال (4g/wifi…).'],
      ['النشاط', 'الدقائق والجلسات يوماً بيوم، والمواقع التي زارها، وأكثر الصفحات فتحاً.'],
      ['الدراسة', 'مستواه وعدد دروسه المكتملة وكلماته وأخطائه المتكررة (ما يحتاج مراجعة) في كل موقع، وأحدث الدروس والاختبارات.'],
      ['تطور المستوى', 'مقارنة بين بداية الفترة والآن، من لقطة يومية نأخذها تلقائياً وتتراكم حتى 7 أيام.'],
      ['التحكم', 'حظر الحساب (يمنع الدخول دون حذف شيء)، تصفير تقدّمه في موقع واحد، أو حذفه نهائياً. كل عملية تُسجَّل في سجل التدقيق.']]],
    sites: ['ما هي «المواقع الخمسة»؟', 'بطاقة لكل موقع تُظهر حالته الآن وأرقامه، ثم مقارنة بين المواقع. اضغط «تفاصيل الموقع» لمزيد من التفصيل.', [
      ['يعمل / لا يستجيب', 'نتيجة فحص حقيقي تقوم به قاعدة البيانات كل 10 دقائق: تطلب الصفحة الرئيسية للموقع وتنظر هل ردّ بنجاح.'],
      ['جاهزية 24 س', 'نسبة الفحوص الناجحة في آخر 24 ساعة. 100% يعني لم ينقطع الموقع.'],
      ['المستخدمون / نشطون / جدد', 'حسابات لها تقدّم في هذا الموقع / فتحته في المدة / أنشئت في المدة.'],
      ['دروس مكتملة / متوسط الاختبارات', 'تأتي من أحداث ترسلها المواقع التعليمية. تظهر «غير متاح» حتى يبدأ مستخدمون موافقون بالدراسة.'],
      ['آخر اتصال بقاعدة البيانات', 'آخر مرة سجّل فيها الموقع جلسة أو حدثاً. إن كانت قديمة جداً فقد لا يصل الموقع للقاعدة.']],
      'الموقع الرئيسي والترجمة بلا حسابات تعليمية، لذلك أرقام المستخدمين والدروس لهما صفر.'],
    site: ['ما هي «تفاصيل الموقع»؟', 'كل ما يخص موقعاً واحداً: أرقامه، وأجهزة زواره وأنظمتهم ومتصفحاتهم ولغاتهم، وساعات استخدامه، وسرعته، وأخطاؤه المجمّعة.', [
      ['الأجهزة والأنظمة والمتصفحات', 'تساعدك على معرفة أين تختبر الموقع: إن كان 80% من زوارك على أندرويد وكروم فصمّم واختبر لهما أولاً.'],
      ['السرعة', 'متوسط زمن تحميل الصفحة بالمللي ثانية. أقل من 3000 جيد؛ أكثر يعني بطئاً يستحق التحقيق.'],
      ['الأخطاء المجمّعة', 'نجمع الأخطاء المتشابهة في سطر واحد مع عددها وأول وآخر ظهور والمتصفح، وزر «نسخ تقرير الأخطاء» تلصقه لي فأصلحها.']]],
    analytics: ['ما هي «التحليلات»؟', 'نظرة أعمق على سلوك المستخدمين في آخر 7 أيام: كم نشطوا، وماذا درسوا، وأين يتوقفون.', [
      ['نشطون اليوم / هذا الأسبوع', 'المستخدمون المسجّلون الذين فتحوا المواقع اليوم أو خلال 7 أيام (يُحسب كل مستخدم مرة واحدة).'],
      ['زوار اليوم', 'أجهزة مجهولة فتحت الموقع اليوم.'],
      ['متوسط وقت الدراسة', 'الدقائق في الجلسة الواحدة.'],
      ['متوسط نتائج الاختبارات', 'متوسط النسبة المئوية لاختبارات الدروس المسجّلة.'],
      ['توزيع المستويات', 'كم مستخدماً في كل مستوى بكل موقع.'],
      ['أكثر الدروس استخداماً / إكمالاً', 'الدروس الأكثر فتحاً والأكثر إتماماً.'],
      ['دروس يتوقف عندها المستخدمون', 'دروس فُتحت كثيراً وأُكملت قليلاً: على الأرجح صعبة أو فيها مشكلة، راجعها.']],
      'قوائم الدروس تمتلئ فقط حين يدرس مستخدمون وافقوا على الإحصاء.'],
    alerts: ['ما هي «التنبيهات والأخطاء»؟', 'مكان المشكلات: تنبيهات يكتشفها النظام تلقائياً، وحالة الخدمات، وقائمة الأخطاء البرمجية مجمّعة لتحلها.', [
      ['التنبيهات', 'مثل: موقع لا يستجيب، ارتفاع مفاجئ في الأخطاء، بطء الصفحات. كل تنبيه فيه الوقت والموقع والتأثير.'],
      ['ما لا يقيسه النظام بعد', 'صراحةً: أشياء لا نستطيع قياسها حالياً (مثل فشل تسجيل الدخول)، كي لا تظن أنها سليمة لمجرد أنها غير ظاهرة.'],
      ['حالة الخدمات', 'فحص كل 10 دقائق للمواقع الخمسة وقاعدة البيانات، مع نسبة الجاهزية في 24 ساعة و7 أيام.'],
      ['الأخطاء المطلوب حلها', 'كل خطأ مع عدد مرات حدوثه ومتصفحات من حدث لهم. الأكثر تكراراً أولاً.']]],
    devices: ['ما هي «الأجهزة والاستخدام»؟', 'إحصاءات تقنية مجمّعة عن زوار كل المواقع (أو موقع واحد عبر القائمة): نوع الأجهزة، الأنظمة، المتصفحات، أحجام الشاشات، نوع الاتصال، اللغات، وأكثر الصفحات زيارة وسرعتها. كلها مجهولة ولا تُربط بشخص إلا إذا كان مسجّلاً دخوله ووافق.', [
      ['تطبيق مثبّت أم متصفح', 'كم شخصاً ثبّت الموقع كتطبيق (PWA) مقابل فتحه من المتصفح.'],
      ['نسخة التطبيق', 'أي نسخة من الموقع يستخدمها الناس؛ تفيد لمعرفة هل وصل التحديث الأخير.']]],
    notices: ['ما هي «إشعارات للزوار»؟', 'تكتب رسالة قصيرة فتظهر شريطاً أعلى المواقع لكل من يفتحها: صيانة قادمة، خبر، أو تنبيه. اختر الموقع (أو الكل) والنوع (معلومة/تنبيه/عاجل) وحدّد وقت الانتهاء إن أردت، أو أوقفه يدوياً.', [
      ['الإيقاف', 'يخفي الإشعار دون حذفه، فتعيد تفعيله لاحقاً.'],
      ['الظهور', 'يظهر لمن يفتح الموقع بعد النشر. يستطيع الزائر إغلاقه فيختفي في جلسته فقط.']]],
    inbox: ['ما هي «رسائل المستخدمين»؟', 'بلاغات المشكلات والاقتراحات التي يرسلها الزوار من الزر الذهبي L في المواقع. لا تحمل اسماً ولا بريداً. اقرأها وعلّمها «مقروءة» أو احذفها.', []],
    account: ['ما هي «حسابي»؟', 'إدارة حساب المدير نفسه: الاسم وكلمة المرور والبريد (اسم الدخول). يوجد حساب مدير واحد فقط، ويمكنك الدخول به من أي عدد من الأجهزة.', [
      ['تغيير كلمة المرور', 'اكتب كلمة جديدة من 12 حرفاً فأكثر مرتين. استعمل مزيجاً من الحروف والأرقام والرموز ولا تعيد استخدام كلمة من مكان آخر.'],
      ['تغيير البريد', 'يُرسل رابط تأكيد إلى العنوان الجديد؛ لا يتغير الدخول حتى تفتحه.']]],
    settings: ['ما هي «الخصوصية والإعدادات»؟', 'مكان ضبط الموافقة على الشروط، والاطلاع على كل ما تجمعه المنظومة، وتشغيل الصيانة، ومراجعة سجل التدقيق.', [
      ['ما الذي تجمعه المنظومة؟', 'القائمة الكاملة للبيانات ومدة بقاء كل منها. هذا هو نفسه ما نعرضه للمستخدمين في سياسة الخصوصية.'],
      ['إلزام الموافقة', 'إذا فُعّل فلا يستطيع أحد إنشاء حساب بالبريد قبل الموافقة على الشروط والخصوصية.'],
      ['تشغيل يدوي', 'فحص المواقع فوراً، أو حذف سجلات المراقبة الأقدم من 7 أيام فوراً (يحدث تلقائياً كل ليلة).'],
      ['سجل التدقيق', 'قائمة بكل عمليات الإدارة الحساسة: من، ماذا، ومتى.']],
      'الحسابات والتقدّم الدراسي لا تُحذف أبداً بسبب انتهاء الـ 7 أيام.'],
    guide: ['كيف أستخدم هذه اللوحة؟', 'هذا دليل سريع بالمصطلحات والقواعد الأساسية.', []]
  };
  var GLOSSARY = [
    ['جلسة (Session)', 'مرة واحدة فتح فيها شخص موقعاً وبقي. تبدأ عند الفتح، وتتجدد كل دقيقة ما دامت الصفحة ظاهرة، وتنتهي حين يغلقها.'],
    ['مستخدم مسجّل', 'من أنشأ حساب LANGUWAY ID بالبريد أو جوجل.'],
    ['زائر مجهول', 'من فتح موقعاً دون حساب. لا نعرف اسمه ولا عنوانه، فقط نوع جهازه ومتصفحه إن وافق على الإحصاء.'],
    ['الإحصاء المجهول', 'خيار اختياري يوافق عليه الزائر في شريط الخصوصية. بدونه لا نسجّل عنه أي جلسة أو حدث.'],
    ['موافقة الشروط', 'تأكيد من المستخدم على شروط الاستخدام وسياسة الخصوصية عند التسجيل. بدونها لا يُنشأ حساب.'],
    ['7 أيام', 'مدة الاحتفاظ بسجلات المراقبة (أحداث، أخطاء، جلسات، فحوص). تُحذف تلقائياً كل ليلة. الحسابات والتقدّم لا تُحذف.'],
    ['لقطة التقدّم', 'نسخة يومية من أرقام تقدّم المستخدم نأخذها لنقارن بداية الأسبوع بنهايته. تُحذف بعد 7 أيام.'],
    ['PWA (تطبيق مثبّت)', 'موقع ثبّته الزائر على شاشة هاتفه كتطبيق.'],
    ['UTC', 'التوقيت العالمي. ليبيا = UTC+2.'],
    ['سجل التدقيق', 'سجل ثابت لما تفعله كمدير حتى تستطيع مراجعته.'],
    ['الإشعار', 'شريط رسالة تنشره أنت ويراه الزوار في المواقع.'],
    ['غير متاح', 'تعني أن المعلومة لم تصلنا (المتصفح لم يعطها أو لم يوافق المستخدم). لا نقدّر ولا نختلق.']
  ];
  function helpCard(key) {
    var h = HELP[key]; if (!h) return null;
    var d = el('details', { class: 'help' }); try { if (localStorage.getItem('lw.ac.help.' + key) !== 'closed') d.setAttribute('open', ''); } catch (e) { d.setAttribute('open', ''); }
    d.addEventListener('toggle', function () { try { localStorage.setItem('lw.ac.help.' + key, d.open ? 'open' : 'closed'); } catch (e) { /* ignore */ } });
    d.appendChild(el('summary', { text: '📖 شرح هذا القسم: ' + h[0] }));
    d.appendChild(el('p', { text: h[1] }));
    if (h[2] && h[2].length) { var dlx = el('dl', { class: 'dl' }); h[2].forEach(function (x) { dlx.appendChild(el('dt', { text: x[0] })); dlx.appendChild(el('dd', { text: x[1] })); }); d.appendChild(dlx); }
    if (h[3]) d.appendChild(el('p', { class: 'note', text: h[3] }));
    return d;
  }
  P.guide = function (v) {
    v.appendChild(card('مصطلحات تحتاجها', el('dl', { class: 'dl' }, GLOSSARY.reduce(function (a, x) { a.push(el('dt', { text: x[0] })); a.push(el('dd', { text: x[1] })); return a; }, []))));
    v.appendChild(card('قواعد أساسية', el('ul', { class: 'muted' }, ['كل رقم في اللوحة يأتي من قاعدة البيانات مباشرة، ولا توجد أرقام مختلقة. إن لم تصلنا المعلومة تكتب اللوحة «غير متاح» أو «لا توجد بيانات».', 'لا يرى أحد كلمات المرور. ولا نجمع موقعاً جغرافياً ولا بصمة جهاز.', 'التحقق من أنك مدير يتم في قاعدة البيانات نفسها وليس في الصفحة، ولا يمكن لأي مستخدم عادي قراءة هذه البيانات.', 'اضغط على أي صف في الجداول لفتح تفاصيله.', 'في كل قسم صندوق «شرح هذا القسم» في أعلاه، يمكنك طيّه وسيبقى مطوياً.'].map(function (t) { return el('li', { text: t }); }))));
  };


  /* ---------- store: catalog + manual orders (no payment gateway, no card data) ---------- */
  var ORD = { requested: 'طلب جديد', confirmed: 'مؤكد', paid_manual: 'دُفع يدوياً', fulfilled: 'مُسلَّم', cancelled: 'ملغى' };
  function money(c, cur) { return (Number(c || 0) / 100).toLocaleString('ar-u-nu-latn', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + (cur || ''); }
  P.store = function (v) {
    v.appendChild(card('ملاحظة', el('p', { class: 'muted', text: 'هذا المتجر لا يستقبل مدفوعات ولا بيانات بطاقات. المستخدم يرسل «طلباً» وأنت تتواصل معه وتؤكد الاستلام يدوياً. ربط بوابة دفع لا يتم إلا بموافقتك الصريحة. المنتجات تظهر للزوار فقط بعد تفعيلها.' })));
    var pbox = el('div'), obox = el('div'), fbox = el('div'); v.appendChild(fbox); v.appendChild(pbox); v.appendChild(obox);
    var msg = el('p', { class: 'small', role: 'status' });
    function form(p) {
      p = p || {}; clear(fbox);
      var f = { title: el('input', { type: 'text', maxlength: '160', value: p.title || '', 'aria-label': 'العنوان' }),
        kind: el('select', { 'aria-label': 'النوع' }, [['course', 'دورة'], ['book', 'كتاب'], ['bundle', 'باقة'], ['other', 'آخر']].map(function (k) { var o = el('option', { value: k[0], text: k[1] }); if (p.kind === k[0]) o.selected = true; return o; })),
        desc: el('textarea', { rows: '3', maxlength: '2000', 'aria-label': 'الوصف' }), price: el('input', { type: 'number', min: '0', step: '0.01', value: p.price_cents != null ? p.price_cents / 100 : '', dir: 'ltr', 'aria-label': 'السعر' }),
        cur: el('input', { type: 'text', maxlength: '3', value: p.currency || 'USD', dir: 'ltr', 'aria-label': 'العملة' }), disc: el('input', { type: 'number', min: '0', max: '90', value: p.discount_percent || 0, dir: 'ltr', 'aria-label': 'نسبة الخصم' }),
        ends: el('input', { type: 'date', value: p.offer_ends ? String(p.offer_ends).slice(0, 10) : '', dir: 'ltr', 'aria-label': 'نهاية العرض' }),
        site: el('select', { 'aria-label': 'الموقع المرتبط' }, [['', 'بدون'], ['main', 'الرئيسي'], ['english', 'الإنجليزية'], ['german', 'الألمانية'], ['spanish', 'الإسبانية'], ['translate', 'الترجمة']].map(function (k) { var o = el('option', { value: k[0], text: k[1] }); if ((p.site_id || '') === k[0]) o.selected = true; return o; })),
        act: el('input', { type: 'checkbox' }) };
      f.desc.value = p.description || ''; f.act.checked = !!p.active;
      function row(l, n) { return el('label', null, [l, n]); }
      var save = el('button', { class: 'btn gold', type: 'button', text: p.id ? 'حفظ التعديل' : 'إضافة المنتج', onclick: function () {
        var pr = Math.round(parseFloat(f.price.value) * 100);
        if (!f.title.value.trim() || isNaN(pr) || pr < 0) { msg.textContent = 'أدخل عنواناً وسعراً صحيحاً.'; return; }
        var o = { title: f.title.value.trim(), kind: f.kind.value, description: f.desc.value, price_cents: pr, currency: (f.cur.value || 'USD').toUpperCase(), discount_percent: parseInt(f.disc.value || '0', 10), offer_ends: f.ends.value ? f.ends.value + 'T23:59:59Z' : '', site_id: f.site.value, active: f.act.checked };
        if (p.id) o.id = p.id; msg.textContent = 'جارٍ الحفظ…';
        rpc('admin_store_product_upsert', { p: o }).then(function () { msg.textContent = 'تم الحفظ.'; clear(fbox); loadP(); }, function (e) { msg.textContent = 'تعذّر الحفظ: تحقق من القيم (العملة 3 أحرف، الخصم 0–90).'; });
      } });
      fbox.appendChild(card(p.id ? 'تعديل منتج' : 'إضافة منتج', [row('العنوان', f.title), row('النوع', f.kind), row('الوصف', f.desc), row('السعر', f.price), row('العملة (مثل USD)', f.cur), row('نسبة الخصم %', f.disc), row('نهاية العرض (اختياري)', f.ends), row('الموقع المرتبط', f.site),
        el('label', null, [f.act, ' ظاهر للزوار']), el('div', { class: 'row' }, [save, p.id ? el('button', { class: 'btn ghost', type: 'button', text: 'إلغاء', onclick: function () { clear(fbox); form(); } }) : null]), msg]), 'new');
    }
    function loadP() {
      load(pbox, function () { return rpc('admin_store_products'); }, function (list) {
        pbox.appendChild(card('المنتجات (' + num(list.length) + ')', list.length ? table(['العنوان', 'النوع', 'السعر', 'الخصم', 'الحالة', ''], list.map(function (p) {
          return [p.title, p.kind, money(p.price_cents, p.currency), p.discount_percent ? p.discount_percent + '%' : '—', p.active ? 'ظاهر' : 'مخفي',
            el('span', { class: 'row' }, [el('button', { class: 'btn ghost', type: 'button', text: 'تعديل', onclick: function () { form(p); window.scrollTo(0, 0); } }),
              el('button', { class: 'btn ghost', type: 'button', text: 'حذف', onclick: function () { if (confirm('حذف «' + p.title + '» نهائياً؟ الطلبات السابقة تحتفظ بنسخة منه.')) rpc('admin_store_product_delete', { p_id: p.id }).then(loadP); } })])];
        })) : empty('لا توجد منتجات بعد. أضف أول منتج من النموذج أعلاه. لن يظهر للزوار قبل تفعيله.')));
      });
    }
    function invoice(o) {
      rpc('admin_store_invoice', { p_id: o.id }).then(function (i) {
        var lines = (i.lines || []).map(function (l) { return l.title + ' × ' + l.qty + ' = ' + money(l.unit_cents * l.qty, i.currency); });
        var txt = ['فاتورة رقم ' + i.number, 'التاريخ: ' + fmtDate(i.date), 'العميل: ' + (i.customer_email || '—'), 'الحالة: ' + (ORD[i.status] || i.status), ''].concat(lines, ['', 'الإجمالي: ' + money(i.total_cents, i.currency), '', i.note]).join('\n');
        var ta = el('textarea', { rows: '12', readonly: 'readonly', dir: 'rtl', 'aria-label': 'الفاتورة' }); ta.value = txt;
        var box = el('div', null, [ta, el('button', { class: 'btn ghost', type: 'button', text: 'نسخ', onclick: function () { ta.select(); try { document.execCommand('copy'); } catch (e) {} } })]);
        clear(fbox); fbox.appendChild(card('الفاتورة ' + i.number, box, 'new')); window.scrollTo(0, 0);
      });
    }
    function loadO() {
      load(obox, function () { return rpc('admin_store_orders', {}); }, function (list) {
        obox.appendChild(card('الطلبات (' + num(list.length) + ')', list.length ? table(['الرقم', 'العميل', 'الإجمالي', 'الحالة', 'التاريخ', ''], list.map(function (o) {
          var sel = el('select', { 'aria-label': 'الحالة' }, Object.keys(ORD).map(function (k) { var op = el('option', { value: k, text: ORD[k] }); if (o.status === k) op.selected = true; return op; }));
          sel.addEventListener('change', function () { rpc('admin_store_order_set', { p_id: o.id, p_status: sel.value, p_admin_note: null }).then(function () { loadO(); }); });
          return [o.number, o.email || '—', money(o.total_cents, o.currency), sel, fmtDate(o.created_at), el('button', { class: 'btn ghost', type: 'button', text: 'فاتورة', onclick: function () { invoice(o); } })];
        })) : empty('لا توجد طلبات بعد.')));
      });
    }
    form(); loadP(); loadO();
  };

  /* ---------- router ---------- */
  var TITLES = { store: 'المتجر والطلبات', overview: 'نظرة عامة', users: 'المستخدمون', user: 'ملف المستخدم', sites: 'المواقع الخمسة', site: 'تفاصيل الموقع', analytics: 'التحليلات', alerts: 'التنبيهات والأخطاء', devices: 'الأجهزة والاستخدام', settings: 'الخصوصية والإعدادات', notices: 'إشعارات للزوار', inbox: 'رسائل المستخدمين', account: 'حسابي وكلمة المرور', guide: 'دليل الاستخدام' };
  function route() {
    if (!view) return;
    var h = (location.hash || '#/overview').replace(/^#\/?/, ''), parts = h.split('/'), name = parts[0] || 'overview', arg = parts[1] ? decodeURIComponent(parts[1]) : '';
    if (!P[name]) name = 'overview';
    titleEl.textContent = TITLES[name] || '';
    var cur = name === 'user' ? 'users' : name === 'site' ? 'sites' : name;
    Array.prototype.forEach.call(sideEl.querySelectorAll('.nav a'), function (a) { if (a.getAttribute('data-r') === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    closeMenu(); clear(view); window.scrollTo(0, 0); var hc = helpCard(name); if (hc) view.appendChild(hc); P[name](view, arg);
    document.title = (TITLES[name] || 'الإدارة') + ' · مركز إدارة LANGUWAY';
  }
  window.addEventListener('hashchange', route);

  function boot() {
    theme(curTheme());
    if (!ID || !ID.enabled) return gate('الاتصال بالمشروع المركزي غير مفعّل في إعدادات هذا الموقع.');
    if (!ID.signedIn()) return gate();
    rpc('admin_ac_settings').then(function () { shell(); route(); }, function (e) {
      if (e && e.code === 'forbidden') { ID.logout().then(function () { gate('هذا الحساب ليس حساب مدير. سُجّل خروجك.'); }); }
      else if (e && e.code === 'session') gate('انتهت الجلسة. سجّل الدخول من جديد.');
      else gate('تعذّر الاتصال بالخادم. حاول لاحقاً.');
    });
  }
  boot();
})();
