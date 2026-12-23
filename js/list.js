/* A kid's list: read from the sheet's hidden todo-list tab (one row per kid, sent by the Teacher Dashboard's 📋 Who Owes What),
   checked, and kept on this device so a slow sheet still shows the last list.
   The row's wrongQuestions holds { v: 1, at: ms, items: [{ site, mine, lines: [..], state, note }] }.
   state: 'none' (not started) · 'working' (started, not finished) · 'retry' (do a part again) · 'next' (the next part) ·
   'week' (a goal for this week: how far a student got is not known here). */
(function () {
  'use strict';
  var SHEET_URL = 'https://script.google.com/macros/s/AKfycbzv8CWv1yyi8NeH04now9UxVL4IZm5yMqqsEGMcgGdrcAOWVB-aSp5siTvSSJXIUpzFMA/exec';
  var TAB = 'todo-list', WAIT_MS = 10000, DEVICE_KEY = 'todo_list_v1:';
  var STATES = ['none', 'working', 'retry', 'next', 'week'];
  /* 🧪 Sample lists (the 12/4 mock-up): every kid sees a made-up list and the sheet is never asked. Off since the dashboard's
     sender (todo.js) was built 12/4: the lists come from the todo-list tab. NOTE: the first read of a missing tab makes the
     sheet create it (Code.js getSheet) — the dashboard's first read does that anyway. */
  var SAMPLE = false;
  /* the Guest view (share.js ?share=…) always shows the sample lists: it never reads or writes the sheet */
  function sampleOn() { return SAMPLE || window.SHARE_MODE === true; }

  function text(v, max) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; }
  /* Only what the page can show: known keys, plain strings, a known state. Anything else in the row is dropped. */
  function cleanItem(it) {
    if (!it || typeof it !== 'object') return null;
    var site = MP.siteKey(text(it.site, 60));   // 12/23: an old 'portal:' key → the site's own (js/sites.js)
    if (!site) return null;
    var lines = Array.isArray(it.lines) ? it.lines.map(function (l) { return text(l, 160); }).filter(Boolean).slice(0, 6) : [];
    return { site: site, mine: it.mine === true, lines: lines, note: text(it.note, 160),
      state: STATES.indexOf(it.state) >= 0 ? it.state : 'none', test: it.test === true };   // test: the dashboard says it is a test
  }
  function cleanList(raw) {
    var data = raw;
    if (typeof raw === 'string') { try { data = JSON.parse(raw); } catch (e) { return null; } }
    if (!data || typeof data !== 'object' || !Array.isArray(data.items)) return null;
    return { at: Number(data.at) || 0, items: data.items.map(cleanItem).filter(Boolean).slice(0, 30) };
  }

  function keep(name, list) { try { localStorage.setItem(DEVICE_KEY + name, JSON.stringify(list)); } catch (e) { /* not kept on this device */ } }
  function kept(name) { try { return cleanList(localStorage.getItem(DEVICE_KEY + name)); } catch (e) { return null; } }

  /* ── ⬆️⬇️ Mr. O's order (Marcos 12/4: "move certain assignments up or down the list based on my need"): one order of site
     keys for the whole class, kept as one more row on the same tab (name ~order), so a kid's one read brings both.
     No order saved = the lists keep the dashboard's own order. ── */
  var ORDER_NAME = '~order', ORDER_ID = 'TD-ORDER', ORDER_DEVICE = 'todo_order_v1', MAX_SCORE = 1e15;
  function cleanOrder(raw) {
    var data = raw;
    if (typeof raw === 'string') { if (!raw.trim()) return null; try { data = JSON.parse(raw); } catch (e) { return null; } }
    if (!Array.isArray(data)) return null;
    var seen = {};
    var keys = data.map(function (k) { return MP.siteKey(text(k, 60)); }).filter(function (k) { if (!k || seen[k]) return false; seen[k] = true; return true; });
    return keys.length ? keys.slice(0, 80) : null;
  }
  /* The items in Mr. O's order. A site he never placed keeps its place after the ones he did, in the dashboard's order.
     A new array; the list it was given is left as it was. */
  function sortItems(items, order) {
    if (!order || !order.length) return items.slice();
    var at = function (it) { var i = order.indexOf(it.site); return i < 0 ? order.length : i; };
    return items.map(function (it, i) { return { it: it, i: i }; })
      .sort(function (a, b) { return at(a.it) - at(b.it) || a.i - b.i; })
      .map(function (x) { return x.it; });
  }
  function keptOrder() { try { return cleanOrder(localStorage.getItem(ORDER_DEVICE)); } catch (e) { return null; } }
  function keepOrder(order) { try { if (order) localStorage.setItem(ORDER_DEVICE, JSON.stringify(order)); else localStorage.removeItem(ORDER_DEVICE); } catch (e) { /* not kept */ } }
  function orderFrom(rows, rowName) {
    var want = rowName || ORDER_NAME;
    var row = (rows || []).filter(function (r) { return r && r.name === want; })[0];
    return row ? cleanOrder(row.wrongQuestions) : null;
  }
  /* ⬆️⬇️ One kid's own order (Marcos 12/9: "can i move the kid's list on the dashboard as well" → one kid only): one more row on the
     same tab, name "~order|<kid>", saved by ⬆️⬇️ under the kid's name on the dashboard's Who Owes What. That kid's list: the sites
     placed for them first, in that order; the rest in Mr. O's class order. Kept on this device like the class order. */
  var KID_ORDER = '~order|';
  function kidOrderFrom(rows, name) { return orderFrom(rows, KID_ORDER + name); }
  function keptKidOrder(name) { try { return cleanOrder(localStorage.getItem(ORDER_DEVICE + ':' + name)); } catch (e) { return null; } }
  function keepKidOrder(name, order) {
    try { if (order) localStorage.setItem(ORDER_DEVICE + ':' + name, JSON.stringify(order)); else localStorage.removeItem(ORDER_DEVICE + ':' + name); } catch (e) { /* not kept */ }
  }
  function postOrder(order, at) {
    return fetch(SHEET_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'submit', game: TAB, sessionId: ORDER_ID, name: ORDER_NAME, form: 'order', score: at, maxScore: MAX_SCORE,
        correct: 0, total: 0, percent: 0, done: false, tabSwitches: 0, wrongQuestions: order ? JSON.stringify(order) : '' }) })
      .catch(function () { /* checked by the read-back */ });
  }
  /* Save, read back, send again if it did not land (up to 3 sends). → true once the sheet holds this order, false if it did
     not, null if a newer save (a later move, or the reset) took its place: that one is never sent again and never kept here
     (the review 12/4: an older save sent again after "Back to the dashboard's order" put the old order back).
     null for `order` = back to the dashboard's. */
  var orderLatest = 0;
  function saveOrder(order) {
    var clean = order ? cleanOrder(order) : null;
    if (sampleOn()) { keepOrder(clean); return Promise.resolve(true); }   // sample lists: this computer only, the sheet is never touched
    var at = Math.max(Date.now(), orderLatest + 1);
    orderLatest = at;
    function current() { return orderLatest === at; }
    function onSheet(rows) {   // the order row's time: this save's (= at), a newer one's (another computer's Teacher screen), or older
      var r = (rows || []).filter(function (x) { return x && x.name === ORDER_NAME; })[0];
      return r ? Number(r.score) || 0 : 0;
    }
    function attempt(n) {
      if (!current()) return Promise.resolve(null);
      return postOrder(clean, at).then(function () { return new Promise(function (ok) { setTimeout(ok, 1500 * n); }); })
        .then(function () { return current() ? readTab() : 'newer'; })
        .then(function (rows) {
          if (rows === 'newer' || !current()) return null;
          var t = onSheet(rows);
          if (t === at) { keepOrder(clean); return true; }   // this save is the one on the sheet
          if (t > at) return null;                           // a newer save from another computer: never send this one over it
          return n < 3 ? attempt(n + 1) : false;
        });
    }
    return attempt(1);
  }

  function readTab() {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, WAIT_MS);
    return fetch(SHEET_URL + '?action=leaderboard&game=' + TAB, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (rows) { clearTimeout(timer); return Array.isArray(rows) ? rows : null; })
      .catch(function () { clearTimeout(timer); return null; });
  }

  /* A list put in Mr. O's order, then the kid's own order on top of it (a new list object) */
  function ordered(list, order, kidOrder) { return list ? { at: list.at, items: sortItems(sortItems(list.items, order), kidOrder) } : null; }

  /* → { list, from: 'sheet' | 'device' | 'none' | 'sample' } · list null = no list for this kid yet. Already in Mr. O's order. */
  function load(name) {
    if (sampleOn()) return Promise.resolve({ list: ordered(sampleFor(name), keptOrder()), from: 'sample' });
    return readTab().then(function (rows) {
      if (!rows) return { list: ordered(kept(name), keptOrder(), keptKidOrder(name)), from: kept(name) ? 'device' : 'none' };
      var row = rows.filter(function (r) { return r && r.name === name; })[0];
      var list = row ? cleanList(row.wrongQuestions) : null, order = orderFrom(rows), kidOrder = kidOrderFrom(rows, name);
      if (list) keep(name, list);
      keepOrder(order);
      keepKidOrder(name, kidOrder);
      return { list: ordered(list, order, kidOrder), from: 'sheet' };
    });
  }
  /* For the Teacher screen: every student's list in the dashboard's own order (not sorted), and the saved order.
     → { lists: { name: list }, order, from: 'sheet' | 'none' | 'sample' } */
  function loadAll() {
    var names = MP.roster.ROSTER.map(function (s) { return s.name; }).filter(function (n) { return n !== MP.roster.TEACHER_NAME; });
    if (sampleOn()) {
      var lists = {};
      names.forEach(function (n) { lists[n] = sampleFor(n); });
      return Promise.resolve({ lists: lists, order: keptOrder(), from: 'sample' });
    }
    return readTab().then(function (rows) {
      if (!rows) return { lists: {}, order: keptOrder(), from: 'none' };
      var lists = {};
      rows.forEach(function (r) { if (r && names.indexOf(r.name) >= 0) { var l = cleanList(r.wrongQuestions); if (l) lists[r.name] = l; } });
      return { lists: lists, order: orderFrom(rows), from: 'sheet' };
    });
  }

  /* ── 🧪 sample lists for the mock-up: made-up work, the kinds Who Owes What lists today. One kid in five is all done. ── */
  var SAMPLES = [
    [{ site: 'math-fact-review', mine: true, state: 'working', lines: ['Multiplication: the 6s.', 'Get 20 right.'], note: 'You have 8 right so far.' },
     { site: 'multi-digit-multiplication', mine: true, state: 'none', lines: ['The Short Way: 3-digit times 1-digit.', 'Get 10 right.'] },
     { site: 'math-module-5', state: 'next', lines: ['Do Practice B next.'] },
     { site: 'sbac-inferences-info', state: 'retry', lines: ['Do Practice A again.'], note: 'Your best try was 55%.' },
     { site: 'gk-hub', mine: true, state: 'none', lines: ['Take the Math Quiz.'] }],
    [{ site: 'math-fact-review', mine: true, state: 'none', lines: ['Addition and Subtraction: Mixed 1 to 4.', 'Get 25 right.'] },
     { site: 'animal-adaptations', state: 'working', lines: ['Finish the Review.'] }],
    [{ site: 'sbac-base-ten', state: 'next', lines: ['Do the Warm-Up next.'] },
     { site: 'inference-practice', state: 'working', lines: ['Finish Level 1.'] },
     { site: 'vocab-practice', state: 'none', lines: ['Do the Week 3 words.'] }],
    [{ site: 'math-module-5', state: 'retry', lines: ['Do the Review again.'], note: 'Your best try was 62%.' }],
    []
  ];
  function sampleFor(name) {
    var i = MP.roster.ROSTER.map(function (s) { return s.name; }).indexOf(name);
    return cleanList({ at: Date.now(), items: SAMPLES[Math.max(0, i) % SAMPLES.length] });
  }

  window.MP = window.MP || {};
  window.MP.list = { load: load, loadAll: loadAll, saveOrder: saveOrder, sortItems: sortItems, cleanList: cleanList, cleanOrder: cleanOrder,
    isSample: sampleOn };
})();
