/* LANGUWAY store page: reads the public catalog and lets a signed-in user send an order REQUEST.
   No payment, no card data. Everything is rendered with textContent (CSP: no inline script/style). */
(function () {
  'use strict';
  var ID = window.LWID, list = document.getElementById('st-list'), msg = document.getElementById('st-msg'), oBox = document.getElementById('st-orders'), oh = document.getElementById('st-oh');
  if (!list) return;
  var ST = { requested: 'قيد المراجعة', confirmed: 'مؤكد', paid_manual: 'تم الدفع (يدوياً)', fulfilled: 'مُسلَّم', cancelled: 'ملغى' };
  var KIND = { course: 'دورة', book: 'كتاب', bundle: 'باقة', other: 'منتج' };
  function el(t, a, k) { var e = document.createElement(t); if (a) for (var x in a) { if (x === 'text') e.textContent = a[x]; else if (x === 'class') e.className = a[x]; else if (x.slice(0, 2) === 'on') e.addEventListener(x.slice(2), a[x]); else e.setAttribute(x, a[x]); } (k || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
  function money(c, cur) { return (Number(c || 0) / 100).toLocaleString('ar-u-nu-latn', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + (cur || ''); }
  function say(t) { msg.textContent = t; msg.hidden = !t; }
  function errText(e) { var m = String((e && (e.message || e.code)) || ''); if (/too_many_open/.test(m)) return 'لديك 5 طلبات قيد المراجعة بالفعل. انتظر معالجتها أو ألغِ بعضها.'; if (/auth|session|28000/.test(m)) return 'سجّل الدخول أولاً لإرسال الطلب.'; return 'تعذّر تنفيذ العملية الآن. حاول لاحقاً.'; }
  function draw(items) {
    list.textContent = '';
    if (!items.length) { list.appendChild(el('div', { class: 'card' }, [el('p', { text: 'لا توجد منتجات معروضة حالياً. سنضيفها هنا عند جاهزيتها.' })])); return; }
    items.forEach(function (p) {
      var price = el('p', null, [p.discount_percent ? el('s', { class: 'muted', text: money(p.price_cents, p.currency) + ' ' }) : null, el('b', { text: money(p.final_cents, p.currency) }), p.discount_percent ? el('span', { text: '  (خصم ' + p.discount_percent + '%)' }) : null]);
      var b = el('button', { class: 'btn primary sm', type: 'button', text: 'اطلب الآن', onclick: function () { order(p, b); } });
      list.appendChild(el('div', { class: 'card' }, [el('p', { class: 'muted small', text: KIND[p.kind] || '' }), el('h3', { text: p.title }), el('p', { text: p.description || '' }), price, b]));
    });
  }
  function order(p, b) {
    if (!ID || !ID.signedIn()) { say('سجّل الدخول بحسابك في LANGUWAY لإرسال طلب.'); return; }
    b.disabled = true; say('جارٍ إرسال الطلب…');
    ID.rpc('store_order_create', { p_items: [{ id: p.id, qty: 1 }], p_note: '' }).then(function (r) { say('تم استلام طلبك رقم ' + r.number + '. سنتواصل معك على بريد حسابك. لم يُخصم منك أي مبلغ.'); b.disabled = false; mine(); }, function (e) { say(errText(e)); b.disabled = false; });
  }
  function mine() {
    if (!ID || !ID.signedIn()) { oh.hidden = true; oBox.textContent = ''; return; }
    ID.rpc('store_my_orders', {}).then(function (rows) {
      oBox.textContent = ''; oh.hidden = !rows.length;
      rows.forEach(function (o) {
        var lines = (o.items || []).map(function (l) { return l.title + ' × ' + l.qty; }).join('، ');
        var kids = [el('b', { text: o.number }), el('p', { text: lines }), el('p', { class: 'muted', text: money(o.total_cents, o.currency) + ' · ' + (ST[o.status] || o.status) })];
        if (o.status === 'requested') kids.push(el('button', { class: 'btn sm danger', type: 'button', text: 'إلغاء الطلب', onclick: function () { ID.rpc('store_order_cancel', { p_id: o.id }).then(mine, function (e) { say(errText(e)); }); } }));
        oBox.appendChild(el('div', { class: 'card' }, kids));
      });
    }, function () {});
  }
  if (!ID || !ID.rpcAnon) { say('الاتصال بالخادم غير مفعّل.'); return; }
  ID.rpcAnon('store_list', {}).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }).then(function (r) { draw(Array.isArray(r) ? r : []); mine(); }, function () { draw([]); say('تعذّر تحميل المنتجات الآن. حاول لاحقاً.'); });
})();
