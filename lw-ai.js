/* LANGUWAY Guide — the central assistant (version 1).
   HONEST SCOPE: a rule-based guide with a fixed knowledge base about the five LANGUWAY projects. It is NOT a generative AI model,
   makes no network calls, cannot see or change any account or database, and has no admin powers. */
(function () {
  'use strict';
  var C = window.LW_CONFIG || {}, S = C.sites || {};
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[ä]/g, 'a').replace(/[ö]/g, 'o').replace(/[ü]/g, 'u').replace(/[ñ]/g, 'n').replace(/[áàâ]/g, 'a').replace(/[éèê]/g, 'e').replace(/[íì]/g, 'i').replace(/[óò]/g, 'o').replace(/[úù]/g, 'u')
      .replace(/[^a-z0-9؀-ۿ\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var KB = [
    { id: 'what', k: ['what is languway', 'about languway', 'about this site', 'who are you', 'ما هو', 'ما هي', 'عن الموقع', 'من انت', 'was ist', 'uber', 'que es', 'sobre', 'quienes'], links: [['nav.about', 'about.html']] },
    { id: 'english', k: ['english', 'انجليزي', 'الانجليزيه', 'englisch', 'ingles'], links: [['ai.l.english', S.english, 'english']] },
    { id: 'german', k: ['german', 'deutsch', 'الماني', 'الالمانيه', 'aleman', 'alemán', 'deutsch lernen'], links: [['ai.l.german', S.german, 'german']] },
    { id: 'spanish', k: ['spanish', 'espanol', 'spanisch', 'اسباني', 'الاسبانيه', 'الاسباني', 'espanol'], links: [['ai.l.spanish', S.spanish, 'spanish']] },
    { id: 'translate', k: ['translate', 'translation', 'translator', 'ترجم', 'ترجمه', 'مترجم', 'ubersetz', 'traduc', 'traducir'], links: [['ai.l.translate', S.translate, 'translate']] },
    { id: 'level', k: ['level', 'placement', 'test', 'a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'مستوى', 'مستواي', 'اختبار', 'تحديد المستوى', 'niveau', 'einstufung', 'nivel', 'prueba'], links: [['ai.l.english', S.english, 'english'], ['ai.l.german', S.german, 'german'], ['ai.l.spanish', S.spanish, 'spanish']] },
    { id: 'account', k: ['account', 'sign up', 'signup', 'register', 'login', 'log in', 'sign in', 'حساب', 'تسجيل', 'دخول', 'انشاء', 'konto', 'anmeld', 'registr', 'cuenta', 'iniciar'], links: [['nav.signin', 'auth.html'], ['nav.account', 'account.html']] },
    { id: 'password', k: ['password', 'forgot', 'reset', 'كلمه المرور', 'كلمه السر', 'نسيت', 'passwort', 'vergessen', 'contrasena', 'olvid'], links: [['nav.signin', 'auth.html']] },
    { id: 'data', k: ['privacy', 'data', 'delete', 'export', 'cookie', 'خصوصيه', 'بيانات', 'حذف', 'تصدير', 'datenschutz', 'loschen', 'privacidad', 'datos', 'borrar'], links: [['footer.privacy', 'privacy.html'], ['nav.account', 'account.html']] },
    { id: 'langs', k: ['language', 'interface', 'explain', 'arabic', 'لغه', 'لغة الواجهه', 'الشرح', 'عربي', 'sprache', 'oberfl', 'idioma', 'interfaz'], links: [['nav.account', 'account.html']] },
    { id: 'tools', k: ['tool', 'tools', 'اداه', 'ادوات', 'werkzeug', 'herramienta'], links: [['nav.tools', 'tools.html']] },
    { id: 'support', k: ['help', 'support', 'contact', 'problem', 'bug', 'مساعده', 'دعم', 'تواصل', 'مشكله', 'hilfe', 'kontakt', 'ayuda', 'contacto', 'problema'], links: [['nav.help', 'help.html']] }
  ];
  var CHIPS = ['english', 'german', 'spanish', 'translate', 'level', 'account', 'data', 'support'];
  function match(text) {
    var n = ' ' + norm(text) + ' ', best = null, bs = 0;
    KB.forEach(function (e) { var s = 0; e.k.forEach(function (w) { var nw = norm(w); if (!nw) return; var hit = nw.length <= 5 ? n.indexOf(' ' + nw + ' ') >= 0 : n.indexOf(nw) >= 0; if (hit) s += nw.length > 3 ? 2 : 1; }); if (s > bs) { bs = s; best = e; } });
    return bs > 0 ? best : null;
  }
  function icon(id) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); var u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + id); s.appendChild(u); return s; }

  document.addEventListener('DOMContentLoaded', function () {
    var open = false, panel, log, input;
    var fab = LW.el('button', { class: 'ai-fab', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'lw-ai' }, [icon('chat'), LW.el('span', { 'data-i18n': 'ai.title', text: LW.t('ai.title') })]);
    function bubble(text, me) { var b = LW.el('div', { class: 'bub' + (me ? ' me' : ''), text: text }); log.appendChild(b); log.scrollTop = log.scrollHeight; return b; }
    function chips(list) {
      var box = LW.el('div', { class: 'chips' });
      list.forEach(function (c) { box.appendChild(c); }); log.appendChild(box); log.scrollTop = log.scrollHeight;
    }
    function topicChips() { return CHIPS.map(function (id) { return LW.el('button', { class: 'chip', type: 'button', text: LW.t('ai.c.' + id), onclick: function () { ask(LW.t('ai.c.' + id), id); } }); }); }
    function answer(entry) {
      if (!entry) { bubble(LW.t('ai.a.fallback')); chips(topicChips()); return; }
      bubble(LW.t('ai.a.' + entry.id));
      var ls = entry.links.filter(function (l) { return l[1]; }).map(function (l) {
        var a = { class: 'chip', href: l[1], text: LW.t(l[0]) }; if (l[2]) { a['data-go'] = l[2]; a.rel = 'noopener'; } return LW.el('a', a);
      });
      if (ls.length) chips(ls);
    }
    function ask(text, forceId) {
      if (!String(text).trim()) return; bubble(text.slice(0, 300), true);
      var e = forceId ? KB.filter(function (x) { return x.id === forceId; })[0] : match(text);
      answer(e);
    }
    function build() {
      log = LW.el('div', { class: 'ai-log', 'aria-live': 'polite' });
      input = LW.el('input', { class: 'in', type: 'text', maxlength: '300', 'data-i18n-ph': 'ai.ph', placeholder: LW.t('ai.ph'), 'aria-label': LW.t('ai.ph') });
      var form = LW.el('form', { class: 'ai-form', onsubmit: function (e) { e.preventDefault(); var v = input.value; input.value = ''; ask(v); } }, [input, LW.el('button', { class: 'btn primary sm', type: 'submit', 'data-i18n': 'ai.send', text: LW.t('ai.send') })]);
      panel = LW.el('section', { class: 'card ai-panel', id: 'lw-ai', role: 'dialog', 'aria-label': 'LANGUWAY Guide' }, [
        LW.el('div', { class: 'ai-head' }, [LW.el('strong', { 'data-i18n': 'ai.title', text: LW.t('ai.title') }), LW.el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', text: '×', onclick: toggle })]),
        LW.el('p', { class: 'small muted', style: null, 'data-i18n': 'ai.note', text: LW.t('ai.note') }), log, form]);
      panel.querySelector('p').setAttribute('class', 'small muted ai-note');
      bubble(LW.t('ai.hello')); chips(topicChips());
    }
    function toggle() {
      open = !open; if (open && !panel) build();
      if (panel) { panel.hidden = !open; if (open) document.body.appendChild(panel); }
      fab.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open && input) input.focus();
    }
    LW.openGuide = function () { if (!open) toggle(); };
    fab.addEventListener('click', toggle);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) toggle(); });
    document.body.appendChild(fab);
    LW.onLang(function () { if (panel) { log.textContent = ''; bubble(LW.t('ai.hello')); chips(topicChips()); } });
  });
})();
