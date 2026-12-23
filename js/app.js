/* Screens: sign in → 📋 the kid's list (each item = the portal card's picture and name, what to do, and a Go button).
   Teacher Access: PIN → pick a student → see that student's list the way the student sees it. Nothing is ever sent. */
// A refresh opens at the top of the page (Marcos 12/10, a picture of a refreshed page cut off at the top: "when i
// refresh, why is it starting there … im referring to the spot on the page"; 12/11 "Yes, all 38"). Chrome otherwise
// puts a refreshed page back near where it was scrolled.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
(function () {
  'use strict';
  var MP = window.MP, LOGIN_KEY = 'todo_student_v1', TEACHER_KEY = 'todo_teacher', RELOAD_AFTER_MS = 30000;
  var STATE = {
    none:    { chip: '⬜ Not started yet', css: 'none' },
    working: { chip: '✏️ You started. Now finish it!', css: 'working' },
    retry:   { chip: '🔁 Try this part again.', css: 'retry' },
    next:    { chip: '➡️ Do the next part.', css: 'next' },
    week:    { chip: "📅 This is this week's goal.", css: 'next' }   // 12/23 Lexia: the site does not know how many units a student has
  };
  /* 🏫 At school only (12/4, Marcos: "the one thing I want grayed out are tests and SBAC practices. Everything else can be
     done from home except these."): away from school, by the test sites' own school day (school-clock.js: Monday–Friday
     8:40–3:10 on a school day, the time from the site's address), a test (the dashboard sends test: true) or an SBAC
     practice is gray, with no Go button, and says why. Never in the guest view (the test sites' rule). */
  var SCHOOL_WHY = {
    test: ['This is a test.', 'You will take it at school.'],
    sbac: ['This is SBAC practice.', 'You will do it at school.'],
    arena: ['This is the IXL Arena.', 'You will do it at school.']   // 12/9: "At school only"
  }, SCHOOL_CHECK_MS = 30000;
  var name = '', teacherView = false, turn = 0, loadedAt = 0, lastR = null, lastAtSchool = null;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function show(which) {
    ['login', 'list', 'teacher'].forEach(function (s) { $(s + '-screen').classList.toggle('hidden', s !== which); });
    window.scrollTo(0, 0);
  }
  function firstName(n) { return n.indexOf(',') > 0 ? n.split(',')[1].trim() : n; }
  function isStudent(n) { return n !== MP.roster.TEACHER_NAME && MP.roster.ROSTER.some(function (s) { return s.name === n; }); }
  /* js/say.js's words (no emoji, sets said like Math Fact Review), then the site's own spoken() words: "Mr. O" → "Mister O" */
  function say(t) { MP.voice.say(MP.say.toSay(t)); }

  /* ── sign in (Multi-Digit Multiplication's, without guests: a guest has no list) ── */
  function fillRoster() {
    var sel = $('name-select'), pick = $('t-student');
    MP.roster.ROSTER.forEach(function (s) {
      if (s.name === MP.roster.TEACHER_NAME) return;
      var o = el('option', null, s.name); o.value = s.name; sel.appendChild(o);
      var t = el('option', null, s.name); t.value = s.name; pick.appendChild(t);
    });
  }
  function nameChosen() {
    $('login-error').textContent = '';
    $('pin-section').classList.toggle('hidden', !$('name-select').value);
    if ($('name-select').value) $('student-pin').focus();
  }
  function tryLogin() {
    var v = $('name-select').value, pin = $('student-pin').value.trim(), err = $('login-error');
    err.textContent = '';
    if (!v) { err.textContent = '⚠️ Please select your name.'; return; }
    if (!pin) { err.textContent = '⚠️ Please enter your student number.'; return; }
    var s = MP.roster.ROSTER.filter(function (x) { return x.name === v; })[0];
    if (!s || s.id !== pin) { err.textContent = '❌ Incorrect student number. Try again.'; return; }
    $('student-pin').value = '';
    try { sessionStorage.setItem(LOGIN_KEY, v); } catch (e) { /* asked again after a reload */ }
    openList(v, false);
  }
  function signOut() {
    turn++; name = ''; MP.voice.stop();
    try { sessionStorage.removeItem(LOGIN_KEY); } catch (e) { /* nothing kept */ }
    $('name-select').value = ''; nameChosen(); show('login');
  }

  /* ── 🏫 at school only ── */
  function atSchoolNow() { return !window.SchoolClock || SchoolClock.atSchool(); }
  function schoolOnly(it) {   // '' = it can be done here and now; 'test' | 'sbac' = gray, and why
    if (window.SHARE_MODE || atSchoolNow()) return '';
    return /^sbac-/.test(it.site) ? 'sbac' : it.site === 'ixl-arena' ? 'arena' : it.test ? 'test' : '';
  }
  /* where to start: the first one that can be done here and now */
  function startLine(items, shut) {
    var open = [];
    items.forEach(function (it, i) { if (!shut[i]) open.push(i + 1); });
    var k = items.length - open.length;
    if (!k) return 'Start with number 1.';
    if (!open.length) return items.length === 1 ? 'It is at school only.' : 'They are all at school only.';
    return k + (k === 1 ? ' is' : ' are') + ' at school only. Start with number ' + open[0] + '.';
  }
  /* 8:40 in the morning and 3:10 in the afternoon: the list grays and un-grays on its own, without a word said */
  function schoolCheck() {
    if (lastR && name && !$('list-screen').classList.contains('hidden') && atSchoolNow() !== lastAtSchool) render(lastR, false, true);
  }

  /* ── the list ── */
  function openList(n, asTeacher) {
    name = n; teacherView = asTeacher;
    document.body.classList.toggle('teacher-view', asTeacher);
    $('teacher-bar').classList.toggle('hidden', !asTeacher);
    $('student-bar').classList.toggle('hidden', asTeacher);
    $('signout-btn').classList.toggle('hidden', asTeacher);
    $('teacher-what').textContent = '👀 ' + n + "'s list, the way " + firstName(n) + ' sees it · nothing is saved';
    $('hi-name').textContent = firstName(n);
    show('list');
    load(true);
  }
  function load(sayIt) {
    var mine = ++turn;
    lastR = null;
    $('items').innerHTML = '';
    $('list-head').textContent = '⏳ Getting your list…';
    $('list-say').classList.add('hidden');
    $('list-note').textContent = '';
    MP.list.load(name).then(function (r) { if (mine === turn) { loadedAt = Date.now(); render(r, sayIt); } });
  }
  function headLine(r) {
    var who = teacherView ? firstName(name) + ' has' : 'You have';
    if (!r.list) return r.from === 'none' ? '⚠️ Your list did not load.' : '📋 Your list is not ready yet.';
    var n = r.list.items.length;
    if (!n) return teacherView ? '✅ ' + firstName(name) + ' is all done. Nothing is on the list.' : '✅ You are all done! Nothing is on your list.';
    return who + ' ' + n + (n === 1 ? ' thing' : ' things') + ' to finish.';
  }
  function render(r, sayIt, quiet) {
    lastR = r; lastAtSchool = atSchoolNow();
    var head = headLine(r), items = r.list ? r.list.items : [], shut = items.map(schoolOnly), start = startLine(items, shut);
    $('items').innerHTML = '';
    $('list-head').textContent = head;
    /* "Hi!" with no name (12/4, Ava): a name is never sent to Microsoft, and a name in the line would put two voices in one line */
    $('list-say').dataset.say = (teacherView ? '' : 'Hi! ') + head + (items.length ? ' ' + start : '');
    $('list-say').classList.remove('hidden');
    $('list-note').textContent = r.from === 'sample' ? '👀 A made-up sample list. Nothing is saved or sent.'
      : r.from === 'device' ? '⚠️ This is your list from before. The newest list did not load.'
      : !r.list ? 'Ask Mr. O for help. Then press "Check my list again."'
      : items.length ? start : 'Great job! Check back tomorrow.';
    $('all-done').classList.toggle('hidden', !(r.list && !items.length));
    items.forEach(function (it, i) { $('items').appendChild(card(it, i + 1, shut[i])); });
    if (!quiet) $('list-head').focus();
    if (sayIt && !teacherView) say($('list-say').dataset.say);
  }
  function card(it, n, shut) {
    var site = MP.sites[it.site] || { name: 'Mr. O\'s Class Portal', url: 'https://mroteacher.com/class-portal/', pic: '', icon: '📋' };
    var st = STATE[it.state], li = el('li', 'item ' + st.css + (shut ? ' shut' : ''));
    var num = el('span', 'num', String(n)); num.setAttribute('aria-hidden', 'true');
    var pic = el('div', 'pic');
    if (site.pic) { var img = el('img'); img.src = site.pic; img.alt = ''; img.loading = 'lazy'; pic.appendChild(img); } else pic.textContent = site.icon;
    var body = el('div', 'body');
    var top = el('div', 'top');
    var spoken = [site.name + '.'].concat(it.mine ? ['Mister O picked this for you.'] : [], it.lines, it.note ? [it.note] : [], [st.chip],
      shut ? ['At school only.'].concat(SCHOOL_WHY[shut]) : []).join(' ');
    var sayBtn = el('button', 'say', '🔊'); sayBtn.type = 'button'; sayBtn.dataset.say = spoken; sayBtn.setAttribute('aria-label', 'Listen to number ' + n);
    top.appendChild(sayBtn); top.appendChild(el('h2', 'site', site.name));
    body.appendChild(top);
    if (it.mine) body.appendChild(el('p', 'mine', '📌 Mr. O picked this for you.'));
    var what = el('ul', 'what');
    it.lines.forEach(function (l) { what.appendChild(el('li', null, l)); });
    body.appendChild(what);
    if (it.note) body.appendChild(el('p', 'note', it.note));
    body.appendChild(el('p', 'chip ' + st.css, st.chip));
    if (shut) {   // no Go button: a gray box that says why
      var box = el('p', 'shut-box');
      box.appendChild(document.createTextNode('🏫 At school only'));
      box.appendChild(el('span', 'btn-sub', SCHOOL_WHY[shut].join(' ')));
      body.appendChild(box);
    } else {
      var go = el('a', 'go'); go.href = site.url; go.target = '_blank'; go.rel = 'noopener';
      go.appendChild(document.createTextNode('▶️ Go to ' + site.name));
      go.appendChild(el('span', 'btn-sub', 'Opens in a new tab. Your list stays here.'));
      body.appendChild(go);
    }
    li.appendChild(num); li.appendChild(pic); li.appendChild(body);
    return li;
  }

  /* ── Teacher Access: Mr. O's PIN, then any student's list ── */
  function unlocked() { try { return sessionStorage.getItem(TEACHER_KEY) === '1'; } catch (e) { return false; } }
  function openTeacher() {
    $('pin-modal').classList.add('hidden'); MP.voice.stop(); turn++;
    document.body.classList.remove('teacher-view');
    $('t-sample').classList.toggle('hidden', !MP.list.isSample());
    show('teacher');
    MP.orderEditor.open();
  }
  function askPin() {
    $('pin-modal-input').value = ''; $('pin-modal-error').textContent = '';
    $('pin-modal').classList.remove('hidden'); $('pin-modal-input').focus();
  }
  function pinOk() {
    var me = MP.roster.ROSTER.filter(function (s) { return s.name === MP.roster.TEACHER_NAME; })[0];
    if (me && $('pin-modal-input').value.trim() === me.id) { try { sessionStorage.setItem(TEACHER_KEY, '1'); } catch (e) { /* asked again */ } openTeacher(); }
    else { $('pin-modal-error').textContent = '❌ Incorrect PIN. Try again.'; $('pin-modal-input').value = ''; $('pin-modal-input').focus(); }
  }
  function exitTeacher() {
    try { sessionStorage.removeItem(TEACHER_KEY); } catch (e) { /* nothing kept */ }
    document.body.classList.remove('teacher-view'); name = ''; show('login');
  }

  function listen() {
    $('name-select').addEventListener('change', nameChosen);
    $('sign-in').addEventListener('click', tryLogin);
    $('student-pin').addEventListener('keydown', function (e) { if (e.key === 'Enter') tryLogin(); });
    document.querySelectorAll('.js-signout').forEach(function (b) { b.addEventListener('click', signOut); });
    $('reload-btn').addEventListener('click', function () { load(true); });
    document.addEventListener('click', function (e) { var b = e.target.closest('.say[data-say]'); if (b) say(b.dataset.say); });
    $('teacher-link').addEventListener('click', function () { if (unlocked()) openTeacher(); else askPin(); });
    $('pin-ok').addEventListener('click', pinOk);
    $('pin-cancel').addEventListener('click', function () { $('pin-modal').classList.add('hidden'); });
    $('pin-modal-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') pinOk(); if (e.key === 'Escape') $('pin-modal').classList.add('hidden'); });
    $('t-see').addEventListener('click', function () { if ($('t-student').value) openList($('t-student').value, true); });
    $('t-exit').addEventListener('click', exitTeacher);
    $('teacher-back').addEventListener('click', openTeacher);
    MP.orderEditor.listen();
    if (window.SchoolClock) SchoolClock.whenKnown(schoolCheck);
    setInterval(schoolCheck, SCHOOL_CHECK_MS);
    /* back from a site in another tab: the newest list, without a word said */
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && name && !$('list-screen').classList.contains('hidden') && Date.now() - loadedAt > RELOAD_AFTER_MS) load(false);
    });
  }
  function begin() {
    fillRoster(); listen();
    var keptName = '';
    try { keptName = sessionStorage.getItem(LOGIN_KEY) || ''; } catch (e) { /* none */ }
    if (window.SHARE_MODE) {   // Guest view: no sign-in, a sample list; a teacher/admin guest gets the Teacher screen with no PIN
      document.querySelector('.login-box').classList.add('hidden');
      document.querySelector('.teacher-link').classList.add('hidden');   // the teacher/admin guest gets its own card instead
      $('guest-start').classList.remove('hidden');
      $('guest-start').addEventListener('click', function () { openList('Guest', false); });
      if (window.SHARE_TEACHER) window.SHARE_OPEN_TEACHER = openTeacher;
      show('login');
    }
    else if (location.hash === '#teacher' && unlocked()) openTeacher();
    else if (isStudent(keptName)) openList(keptName, false);
    else show('login');
  }
  begin();
})();
