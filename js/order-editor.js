/* ⬆️⬇️ Teacher screen: the order of the lists (Marcos 12/4: "a teacher area where i could perhaps move certain assignments up or
   down the list based on my need"). One row per site that is on at least one student's list right now. Up / Down / To the top;
   each move is saved (a moment after the last click), and every student's list is shown in this order. */
(function () {
  'use strict';
  var MP = window.MP, SAVE_AFTER_MS = 700;
  var shown = [], saved = null, counts = {}, mine = {}, timer = null, saving = 0;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  /* a site the To-Do List does not know yet ('portal:<game>' from the dashboard): the kids' Go button opens the class portal */
  function siteOf(k) { return MP.sites[k] || { name: 'Another site (the Go button opens the class portal)', pic: '', icon: '📋' }; }
  function status(t) { $('o-status').textContent = t; }

  /* Sites on a list now. Before Mr. O moves anything: where they sit on the lists on average (the dashboard's order).
     After: his order, with any site he never placed after the ones he did. */
  function startOrder(lists, order) {
    var pos = {}, keys = Object.keys(MP.sites);
    counts = {}; mine = {};
    Object.keys(lists).forEach(function (n) {
      (lists[n] ? lists[n].items : []).forEach(function (it, i) {
        counts[it.site] = (counts[it.site] || 0) + 1;
        pos[it.site] = (pos[it.site] || 0) + i;
        if (it.mine) mine[it.site] = true;
      });
    });
    var onLists = Object.keys(counts).sort(function (a, b) {
      return pos[a] / counts[a] - pos[b] / counts[b] || counts[b] - counts[a] || keys.indexOf(a) - keys.indexOf(b);
    });
    return order ? MP.list.sortItems(onLists.map(function (k) { return { site: k }; }), order).map(function (x) { return x.site; }) : onLists;
  }
  /* What is saved: the rows shown, then any site placed before that is on no list right now (kept at the bottom) */
  function fullOrder() { return shown.concat((saved || []).filter(function (k) { return shown.indexOf(k) < 0; })); }

  function row(k, i) {
    var s = siteOf(k), li = el('li', 'o-row');
    li.appendChild(el('span', 'o-num', String(i + 1)));
    var pic = el('span', 'o-pic');
    if (s.pic) { var img = el('img'); img.src = s.pic; img.alt = ''; img.loading = 'lazy'; pic.appendChild(img); } else pic.textContent = s.icon;
    li.appendChild(pic);
    var name = el('span', 'o-name', s.name);
    /* 🆕 (the review 12/4): a site that came onto the lists after Mr. O saved his order sits below the ones he placed until he moves it */
    var isNew = !!saved && saved.indexOf(k) < 0;
    name.appendChild(el('small', null, 'On ' + counts[k] + (counts[k] === 1 ? " student's list" : " students' lists") + (mine[k] ? ' · 📌 your assignments' : '') +
      (isNew ? ' · 🆕 new — move it where you want it' : '')));
    li.appendChild(name);
    [['up', '⬆️ Up', i === 0], ['down', '⬇️ Down', i === shown.length - 1], ['top', '⏫ To the top', i === 0]].forEach(function (b) {
      var btn = el('button', 'o-btn', b[1]); btn.type = 'button'; btn.dataset.move = b[0]; btn.dataset.site = k; btn.disabled = b[2];
      btn.setAttribute('aria-label', b[1].replace(/^\S+ /, '') + ': ' + s.name);
      li.appendChild(btn);
    });
    return li;
  }
  function render(focus) {
    var list = $('o-list');
    list.innerHTML = '';
    shown.forEach(function (k, i) { list.appendChild(row(k, i)); });
    $('o-empty').classList.toggle('hidden', shown.length > 0);
    $('o-reset').disabled = !saved;
    if (focus) {
      var btns = list.querySelectorAll('.o-btn[data-site="' + CSS.escape(focus.site) + '"]');
      var b = [].filter.call(btns, function (x) { return x.dataset.move === focus.move && !x.disabled; })[0] || [].filter.call(btns, function (x) { return !x.disabled; })[0];
      if (b) b.focus();
    }
  }
  function save() {
    var mineNow = ++saving, order = fullOrder();
    status('⏳ Saving…');
    MP.list.saveOrder(order).then(function (ok) {
      if (mineNow !== saving) return;
      if (ok) saved = order;
      status(!ok ? '⚠️ Not saved. Check the connection. Then move a site again.'
        : MP.list.isSample() ? '✅ Saved on this computer only. (Guest view: nothing is sent.)'
        : "✅ Saved. Every student's list uses this order now.");
      $('o-reset').disabled = !saved;
    });
  }
  function move(k, how) {
    var i = shown.indexOf(k);
    if (i < 0) return;
    var to = how === 'top' ? 0 : how === 'up' ? i - 1 : i + 1;
    if (to < 0 || to >= shown.length || to === i) return;
    var next = shown.filter(function (x) { return x !== k; });
    next.splice(to, 0, k);
    shown = next;
    saved = saved || [];   // the reset button wakes up at the first move
    render({ site: k, move: how === 'top' ? 'down' : how });
    status('⏳ Saving…');
    clearTimeout(timer);
    timer = setTimeout(save, SAVE_AFTER_MS);
  }
  function reset() {
    clearTimeout(timer);
    var mineNow = ++saving;
    status('⏳ Saving…');
    MP.list.saveOrder(null).then(function (ok) {
      if (mineNow !== saving) return;
      if (!ok) { status('⚠️ Not saved. Check the connection. Then try again.'); return; }
      saved = null;
      open().then(function () { if (mineNow === saving) status("✅ Back to the dashboard's order."); });
    });
  }
  function open() {
    $('o-list').innerHTML = '';
    status('⏳ Getting the lists…');
    return MP.list.loadAll().then(function (r) {
      saved = r.order;
      shown = startOrder(r.lists, r.order);
      render(null);
      status(r.from === 'none' ? '⚠️ The lists did not load. Check the connection.' : saved ? 'This is your order.' : "This is the dashboard's order. Move a site to make your own.");
    });
  }
  function listen() {
    $('o-list').addEventListener('click', function (e) { var b = e.target.closest('.o-btn'); if (b && !b.disabled) move(b.dataset.site, b.dataset.move); });
    $('o-reset').addEventListener('click', reset);
  }
  MP.orderEditor = { open: open, listen: listen };
})();
