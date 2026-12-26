/* app.js
   Draws the screens and saves the data. All decisions come from rules.js. */

(function () {
  'use strict';

  var R = Rules, D = Data;
  var STORE = 'chargeback-desk-v3';  // its own name, so versions 1 and 2 never mix with version 3
  var main = document.getElementById('main');
  var dialog = document.getElementById('dialog');
  var state, draft = null, draftErrors = [], draftBack = false, supportDraft = blankSupport();
  var list = blankList(), supportList = blankSupportList();  // search, filters and sorting of the two tables
  var fileNotes = {};                                        // problems with files, shown next to each proof

  var ANSWERS = {
    FIGHT:       { big: 'Challenge the claim', small: 'Challenge', tone: 'fight' },
    ACCEPT:      { big: 'Agree with the renter', small: 'Agree', tone: 'accept' },
    GET_PROOF:   { big: 'Find proof first', tone: 'proof' },
    ASK_SUPPORT: { big: 'Ask 1Now support', tone: 'ask' },
    FIND_REASON: { big: 'Find the reason first', tone: 'proof' },
    FIX_DETAILS: { big: 'Fix the details first', tone: 'proof' },
    WAITING:     { big: 'Waiting for the bank', tone: 'wait' },
    WON:         { big: 'You won', tone: 'won' },
    LOST:        { big: 'Lost', tone: 'closed' },
    ACCEPTED:    { big: 'You agreed with the renter', small: 'Agreed', tone: 'closed' },
    MISSED:      { big: 'Deadline missed', tone: 'closed' }
  };
  // Small road signs. The words next to them always say the same thing.
  var SIGNS = {
    fight:  '<circle cx="12" cy="12" r="11" fill="#00704a"/><path d="M6.5 12h10M12.5 7.5 17 12l-4.5 4.5" stroke="#fff"/>',
    accept: '<circle cx="12" cy="12" r="10" fill="#fff" stroke="#13241c"/><path d="m7.5 12.5 3 3 6-7" stroke="#13241c"/>',
    proof:  '<rect x="4.2" y="4.2" width="15.6" height="15.6" rx="2.5" fill="#ffc72c" stroke="#13241c" stroke-width="1.5" transform="rotate(45 12 12)"/><path d="M12 7.500v5.500M12 16.300v.2" stroke="#13241c"/>',
    ask:    '<rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#0b4a8f"/><path d="M9 9.200a3 3 0 1 1 4.3 2.700c-.9.5-1.3 1-1.3 2M12 17.300v.2" stroke="#fff"/>',
    wait:   '<circle cx="12" cy="12" r="10" fill="#fff" stroke="#5a6a61"/><path d="M12 6.500V12l3.5 2.2" stroke="#5a6a61"/>',
    won:    '<circle cx="12" cy="12" r="11" fill="#00704a"/><path d="m7 12.5 3.3 3.300L17 8.5" stroke="#fff"/>',
    closed: '<circle cx="12" cy="12" r="10" fill="#fff" stroke="#5a6a61"/><path d="M7.5 12h9" stroke="#5a6a61"/>'
  };
  function sign(tone) { return '<svg class="sign" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + SIGNS[tone] + '</svg>'; }
  function advice(answer) { return '<span class="advice">' + sign(ANSWERS[answer].tone) + '<span>' + short(answer) + '</span></span>'; }
  function short(answer) { return ANSWERS[answer].small || ANSWERS[answer].big; }
  var RESPONSES = {
    approve:       { label: 'Approve the reply', help: 'The reply is correct and ready to send.' },
    changes:       { label: 'Ask for changes', help: 'Say what to add or fix. A note is required.' },
    advise_accept: { label: 'Advise agreeing', help: 'Say why agreeing with the renter is better. A note is required.' },
    advise_fight:  { label: 'Advise challenging anyway', help: 'Say why it is worth sending. A note is required.' }
  };
  var RESPONSE_DONE = {
    approve: '1Now support approved your reply', changes: '1Now support asked for changes',
    advise_accept: '1Now support advises agreeing with the renter', advise_fight: '1Now support advises challenging the claim'
  };
  function blankSupport() { return { id: '', type: '', note: '', steps: {} }; }
  function blankList() { return { view: 'open', advice: '', who: '', search: '', sort: 'time', down: false }; }
  function blankSupportList() { return { kind: '', search: '', sort: '', down: false }; }

  /* ================= Small helpers ================= */

  // Makes typed text safe to show, so it can never run as code
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function el(id) { return document.getElementById(id); }
  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }
  function lines(s) { return esc(s).replace(/\n/g, '<br>'); }

  function today() { return R.dayString(new Date()); }
  function now() { return R.parse(D.day(state.base, state.offset) + 'T09:00'); }
  function stamp() { return D.day(state.base, state.offset) + 'T09:00'; }
  function find(id) { return state.cases.filter(function (c) { return c.id === id; })[0]; }
  function log(c, who, text) { c.history.push({ at: stamp(), who: who, text: text }); }

  function who(w) {
    var names = { operator: 'You', support: '1Now support', bank: 'The bank' };
    return names[w] ? '<span class="who">' + names[w] + '</span>' : '';
  }
  // A hard word with a dotted line. Pressing it shows what it means.
  function term(word, text) {
    return '<button type="button" class="term" data-act="term" data-word="' + word + '" aria-expanded="false">' + (text || word) + '</button>';
  }
  // Explains "dispute" the first time it appears in a sentence. Give it safe text only.
  function explain(html) { return html.replace(/\bdispute\b/, term('dispute')); }
  function hideTip() {
    var tip = el('tip');
    if (tip.hidden) return;
    tip.hidden = true;
    var on = document.querySelector('.term[aria-expanded=true]');
    if (on) on.setAttribute('aria-expanded', 'false');
  }

  /* ================= Saving ================= */

  function fresh() { return { base: today(), offset: 0, touched: false, nextId: 1, cases: D.sampleCases(today()) }; }

  function startedAgain() { storageMessage('The saved data could not be read, so the sample cases are shown.', 'The demo started again.'); }

  function load() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORE)); }
    catch (e) { startedAgain(); }
    var good = saved && Array.isArray(saved.cases) && R.parse(saved.base) && typeof saved.offset === 'number' && isFinite(saved.offset) &&
      saved.cases.every(function (c) {
        return c && c.id && D.CLAIMS[c.claim] && c.answers && c.proof && c.support && c.checks && Array.isArray(c.history) &&
          Object.keys(c.proof).every(function (id) { return D.PROOF[id] && c.proof[id] && Array.isArray(c.proof[id].files); });
      });
    if (saved && !good) startedAgain();
    if (good && saved.draft && (typeof saved.draft !== 'object' || !saved.draft.answers)) saved.draft = null;
    // An untouched demo always restarts from today, so the sample dates stay right
    state = good && (saved.touched || saved.base === today()) ? saved : fresh();
  }

  function save() {
    state.touched = true;
    try { localStorage.setItem(STORE, JSON.stringify(state)); storageMessage(''); return true; }
    catch (e) {
      storageMessage('Your last change could not be saved, because the browser storage is full or blocked. ' +
        'You can keep working, but changes may be lost when you close this page. Removing uploaded images can help.');
      return false;
    }
  }
  function storageMessage(text, title) {
    el('storage-warning').innerHTML = text ? '<p class="alert"><strong>' + esc(title || 'Not saved.') + '</strong> ' + esc(text) + '</p>' : '';
  }

  var flashTimer;
  function flash(text) {
    clearTimeout(flashTimer);
    el('flash').innerHTML = text ? '<p class="flash">' + esc(text) + '</p>' : '';
    if (text) flashTimer = setTimeout(function () { el('flash').innerHTML = ''; }, 7000);
  }

  /* ================= Pop-up questions ================= */

  // o: { title, html, ok, cancel, onOk(formData) -> may return an error message }
  function ask(o) {
    dialog.innerHTML = '<form method="dialog" novalidate><h2 id="dialog-title">' + esc(o.title) + '</h2>' + o.html +
      '<p class="error" id="dialog-error" role="alert"></p><div class="row">' +
      '<button type="submit" class="btn primary" value="ok">' + esc(o.ok) + '</button>' +
      '<button type="button" class="btn" id="dialog-cancel">' + esc(o.cancel || 'Go back') + '</button></div></form>';
    var form = dialog.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var must = form.querySelector('input[data-must]');
      if (must && !must.checked) { el('dialog-error').textContent = 'Please tick the box first.'; must.focus(); return; }
      var problem = o.onOk(form);
      if (problem) { el('dialog-error').textContent = problem; return; }
      if (dialog.open) dialog.close();
    });
    el('dialog-cancel').addEventListener('click', function () { dialog.close(); });
    dialog.showModal();
  }
  function mustTick(text) { return '<label class="tick"><input type="checkbox" data-must> <span>' + esc(text) + '</span></label>'; }

  /* ================= Moving between screens ================= */

  function route() { return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); }
  function go(hash) { if (location.hash === hash) render(true); else location.hash = hash; }

  function render(moved) {
    hideTip();
    var r = route(), focusId = !moved && document.activeElement ? document.activeElement.id : '';
    var c = r[0] === 'case' || r[0] === 'pack' || (r[0] === 'support' && r[1]) ? find(r[1]) : null;
    var html;
    if (!r.length) html = homeScreen();
    else if (r[0] === 'new') html = detailsScreen(null);
    else if (r[0] === 'how') html = howScreen();
    else if (r[0] === 'support' && !r[1]) html = supportScreen();
    else if (['case', 'pack', 'support'].indexOf(r[0]) === -1) html = '<h1>Page not found</h1><p class="lead">This page does not exist. Go back to your list to continue.</p><a class="btn primary" href="#/">Go to my chargebacks</a>';
    else if (!c) html = '<h1>Case not found</h1><p class="lead">It may have been deleted, or removed by “Reset demo”. Go back to your list to continue.</p><a class="btn primary" href="#/">Go to my chargebacks</a>';
    else if (r[0] === 'support') html = supportCaseScreen(c);
    else if (r[0] === 'pack') html = packScreen(c);
    else if (r[2] === '1' && R.decide(c, now()).open) html = detailsScreen(c);
    else if (r[2] === '2' && R.decide(c, now()).open) html = proofScreen(c);
    else html = answerScreen(c);
    main.innerHTML = html;
    document.body.className = r[0] === 'support' ? 'as-support' : '';
    drawFrame(r);
    var h1 = main.querySelector('h1');
    document.title = (h1 ? h1.textContent + ' - ' : '') + 'Chargeback Desk';
    if (moved) { window.scrollTo({ top: 0, behavior: 'instant' }); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); } }
    else if (focusId && el(focusId)) el(focusId).focus({ preventScroll: true });
  }

  function drawFrame(r) {
    var count = R.supportQueue(state.cases, now()).length;
    function link(href, text, on) { return '<a href="' + href + '"' + (on ? ' aria-current="page"' : '') + '>' + text + '</a>'; }
    el('nav').innerHTML =
      link('#/', 'My chargebacks', !r.length || ['new', 'case', 'pack'].indexOf(r[0]) !== -1) +
      link('#/support', '1Now support <span class="count">' + count + '<span class="sr"> waiting</span></span>', r[0] === 'support') +
      link('#/how', 'How it works', r[0] === 'how');
    el('viewer').textContent = r[0] === 'support' ? 'Viewing as 1Now support' : r[0] === 'how' ? '' : 'Viewing as ' + D.OPERATOR + ', the car rental operator';
    var old = state.base !== today();
    el('demo').innerHTML = '<p>' + term('demo date', 'Demo date') + ' <strong>' + R.showDate(now()) + ', 9:00 AM</strong>' +
      (old ? '<br><small>This demo started on ' + R.showDate(state.base) + '. Reset it to start from today.</small>' : '') + '</p>' +
      '<div class="row"><button type="button" class="btn small" id="b-day" data-act="day">Move forward 1 day</button>' +
      '<button type="button" class="btn small" id="b-reset" data-act="reset">Reset demo</button></div>';
  }

  /* ================= The two tables ================= */

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  // The roles keep this a table for screen readers when a phone shows it as cards
  function head(t, cols) {
    return '<thead role="rowgroup"><tr role="row">' + cols.map(function (c) {
      var on = c[1] && t.sort === c[1];
      return '<th role="columnheader" scope="col"' + (c[2] ? ' class="' + c[2] + '"' : '') + (on ? ' aria-sort="' + (t.down ? 'descending' : 'ascending') + '"' : '') + '>' +
        (c[1] ? '<button type="button" class="sort" id="sort-' + c[1] + '" data-act="sort" data-sort="' + c[1] + '">' + c[0] + '<svg viewBox="0 0 12 14" aria-hidden="true"><path class="up" d="M6 1 10 6H2z"/><path class="dn" d="M6 13 2 8h8z"/></svg></button>' : c[0] || '<span class="sr">Open</span>') + '</th>';
    }).join('') + '</tr></thead>';
  }
  function cell(label, html, cls) { return '<td role="cell" data-label="' + label + '"' + (cls ? ' class="' + cls + '"' : '') + '><div>' + html + '</div></td>'; }
  function select(id, label, options, value, cls) {
    return '<label class="filter' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span><select id="' + id + '" data-filter="' + id + '">' + options.map(function (o) {
      return '<option value="' + o[0] + '"' + (o[0] === value ? ' selected' : '') + '>' + o[1] + '</option>';
    }).join('') + '</select></label>';
  }
  function searchBox(id, value) {
    return '<label class="filter grow"><span>Search</span><input type="search" id="' + id + '" data-filter="' + id + '" value="' + esc(value) + '" placeholder="Renter or booking number" maxlength="80" autocomplete="off"></label>';
  }
  var SORTS = [['time:', 'Least time left'], ['time:1', 'Most time left'], ['amount:1', 'Highest amount'], ['amount:', 'Lowest amount'], ['renter:', 'Renter, A to Z'], ['renter:1', 'Renter, Z to A']];

  function timeCell(x) {
    var c = x.c, d = x.d;
    if (d.answer === 'WAITING') return 'Sent ' + R.showDate(c.sentAt);
    if (d.answer === 'MISSED') return 'Deadline passed';
    if (d.closed) return 'Closed ' + R.showDate(c.closedAt);
    return d.time.urgent ? '<strong class="hot">' + d.time.text + '</strong>' : d.time.text;
  }

  // The one big yellow sign. It is yellow only when a case is urgent.
  function startSign(x, href, button, text) {
    if (!x) return '';
    return '<section class="start' + (x.d.time.urgent ? ' urgent' : '') + '" aria-label="Start here"><div><h2>' + (x.d.time.urgent ? 'Start here: ' : 'Next: ') + esc(x.c.renter) + '</h2>' +
      '<p>' + R.money(x.c.amount) + '. ' + text + '</p><a class="btn dark" href="' + href + '">' + esc(button) + '</a></div>' +
      (x.d.time.known ? '<p class="big-time"><strong>' + esc(x.d.time.text.split(' ').slice(0, x.d.time.hours < 1 ? 3 : 1).join(' ')) + '</strong> ' + esc(x.d.time.text.split(' ').slice(x.d.time.hours < 1 ? 3 : 1).join(' ')) + '</p>' : '') + '</section>';
  }

  /* ================= HOME ================= */

  function homeScreen() {
    var t = R.totals(state.cases, now()), first = R.firstCase(state.cases, now());
    return '<div class="intro"><div><h1>My chargebacks</h1>' +
      '<p class="lead">A ' + term('chargeback') + ' is when a renter asks their bank to take a payment back from you. This page is for you, the car rental operator. ' +
        (first ? (first.d.time.urgent ? 'Start with the yellow sign, then work down the list.' : 'Nothing is urgent. Start at the top of the list.') : 'Nothing needs an answer right now.') + '</p>' +
      '<dl class="totals"><div><dd>' + R.money(t.money) + '</dd><dt>Money in open cases</dt></div>' +
        '<div><dd>' + t.urgent + '</dd><dt>' + (t.urgent === 1 ? 'Urgent case' : 'Urgent cases') + '</dt></div>' +
        '<div><dd>' + R.money(t.recovered) + '</dd><dt>Money recovered</dt></div></dl></div>' +
      (first ? startSign(first, '#/case/' + esc(first.c.id), 'Open ' + first.c.renter.trim().split(/\s+/)[0] + '\'s case', who(first.step.who) + ' ' + esc(first.step.text) + (first.step.by ? ' ' + esc(cap(first.step.by)) + '.' : '')) : '') + '</div>' +
      (state.hideHow ? '' : howBox()) +
      '<section class="table-section" aria-labelledby="list-title"><div class="table-head"><h2 id="list-title">Your cases</h2><a class="btn primary" href="#/new">Report a chargeback</a></div>' +
      '<div class="views" role="group" aria-label="Show">' + [['open', 'Needs an answer', t.open], ['waiting', 'Waiting for the bank', t.waiting], ['closed', 'Closed', t.closed], ['all', 'All cases', t.all]].map(function (v) {
        return '<button type="button" id="view-' + v[0] + '" data-act="view" data-view="' + v[0] + '" aria-pressed="' + (list.view === v[0]) + '">' + v[1] + ' (' + v[2] + ')</button>';
      }).join('') + '</div>' +
      '<div class="filters">' + searchBox('q', list.search) +
        select('advice', 'Our advice', [['', 'All advice']].concat(Object.keys(ANSWERS).map(function (k) { return [k, short(k)]; })), list.advice) +
        select('turn', 'Who acts next', [['', 'Everyone'], ['operator', 'You'], ['support', '1Now support'], ['bank', 'The bank']], list.who) +
        select('order', 'Sort by', SORTS, list.sort + ':' + (list.down ? 1 : ''), 'phone-only') + '</div>' +
      '<div id="list">' + caseTable() + '</div></section>';
  }

  function howBox() {
    return '<section class="how"><h2>How this works</h2><ol>' +
      '<li><h3>Report it</h3><p>Tell us what happened on the day you hear about a chargeback.</p></li>' +
      '<li><h3>Get advice</h3><p>We say if you should challenge or agree, and which ' + term('proof') + ' you need.</p></li>' +
      '<li><h3>Reply before the ' + term('deadline') + '</h3><p>1Now support checks your reply. You send it, and the bank decides.</p></li></ol>' +
      '<button type="button" class="link" data-act="hide-how">Hide this</button></section>';
  }

  function caseTable() {
    var rows = R.listCases(state.cases, now(), list), first = R.firstCase(state.cases, now());
    if (!rows.length) return emptyTable();
    return '<table class="cases" role="table"><caption class="sr">Your chargeback cases. Use the buttons in the header to sort.</caption>' +
      head(list, [['Renter', 'renter'], ['Amount', 'amount', 'num'], ['What they claim'], ['Our advice'], ['Time left', 'time'], ['Who acts next'], ['']]) +
      '<tbody role="rowgroup">' + rows.map(function (x) {
        var c = x.c, star = first && first.d.time.urgent && first.c === c, name = esc(c.renter);
        return '<tr role="row"' + (star ? ' class="top-case"' : '') + ' data-href="#/case/' + esc(c.id) + '">' +
          cell('Renter', '<strong>' + name + '</strong>', 'name') + cell('Amount', R.money(c.amount), 'num') + cell('What they claim', '“' + esc(D.CLAIMS[c.claim].label) + '”', 'claim') +
          cell('Our advice', advice(x.d.answer)) + cell('Time left', timeCell(x), 'time') +
          cell('Who acts next', x.step.who === 'none' ? '<span class="soft">' + esc(x.step.brief) + '</span>' : who(x.step.who) + ' <span class="soft">' + esc(x.step.brief) + '</span>') +
          cell('', '<a class="open" href="#/case/' + esc(c.id) + '">Open<span class="sr"> ' + name + '</span></a>', 'go') + '</tr>';
      }).join('') + '</tbody></table><p class="hint" role="status">' + plural(rows.length, 'case', 'cases') + ' shown.</p>';
  }

  function emptyTable() {
    var filtered = list.search.trim() || list.advice || list.who;
    if (filtered) return '<div class="empty" role="status"><h3>No case matches</h3><p>Check the spelling, or clear the search and filters to see your cases again.</p>' + btn('clear-list', 'Clear search and filters') + '</div>';
    var text = { open: ['Nothing needs an answer', 'When a renter files a chargeback, report it here the same day.'], waiting: ['Nothing is with the bank', 'After you send a reply, the case moves here until the bank decides.'],
      closed: ['No closed cases yet', 'A case moves here when the bank decides, when you agree with the renter, or when the deadline is missed.'], all: ['No cases yet', 'When a renter files a chargeback, report it here the same day.'] }[list.view];
    return '<div class="empty" role="status"><h3>' + text[0] + '</h3><p>' + text[1] + '</p>' + (list.view === 'open' || list.view === 'all' ? '<a class="btn" href="#/new">Report a chargeback</a>' : '<button type="button" class="btn" data-act="view" data-view="open">See cases that need an answer</button>') + '</div>';
  }

  /* ================= Top of a case ================= */

  function caseHead(c, step) {
    var d = R.decide(c, now()), steps = R.steps(c, now()), here = d.closed ? 4 : d.answer === 'WAITING' ? 4 : Number(step);
    return '<p class="back"><a href="#/">Back to my chargebacks</a></p><p class="case-title"><strong>' + esc(c.renter) + '</strong> ' + R.money(c.amount) + ' <span>“' + esc((D.CLAIMS[c.claim] || {}).label) + '”</span></p>' +
      '<nav aria-label="Steps of this case" class="steps"><ol>' + steps.map(function (s, i) {
        var n = i + 1, now_ = n === here, mark = s.done && !now_;
        var inside = '<span class="dot" aria-hidden="true">' + (mark ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 12.5 4 4 8-9"/></svg>' : n) + '</span>' +
          '<span class="step-text"><b>' + s.label + '</b><small>' + (now_ ? 'You are here' : s.done ? 'Done' : n === 2 && /^ACCEPT/.test(d.answer) && !c.wantsToFight ? 'Not needed' : d.closed ? 'Not done' : n === 2 ? 'Not complete' : 'Later') + '</small></span>';
        return '<li class="' + (now_ ? 'here' : mark ? 'done' : '') + '">' + (d.open && n < 4 ? '<a href="#/case/' + esc(c.id) + '/' + n + '"' + (now_ ? ' aria-current="step"' : '') + '>' + inside + '</a>' : '<div' + (now_ ? ' aria-current="step"' : '') + '>' + inside + '</div>') + '</li>';
      }).join('') + '</ol></nav>';
  }

  // The side box: the main facts of one case
  function glance(c, d) {
    var rows = [['Renter', esc(c.renter) || 'Not given'], ['Amount', R.money(c.amount) || 'Not given'], ['They ' + term('claim'), '“' + esc((D.CLAIMS[c.claim] || {}).label) + '”'], ['Paid with', R.payApp(c)],
      ['Booking', esc(c.booking) || 'Not given'], ['Car', esc(c.car) || 'Not given']];
    return '<aside class="side">' + (d.open && d.time.known ? '<div class="clock' + (d.time.urgent ? ' urgent' : '') + '"><strong>' + d.time.text + '</strong><span>' + cap(term('deadline', 'Deadline')) + ': ' + R.showDate(c.deadline) + ', ' + R.showTime(c.deadline) + '</span></div>' : '') +
      '<div class="card"><h2>This case</h2><dl class="mini">' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl></div></aside>';
  }

  /* ================= STEP 1: What happened? ================= */

  function blankCase() {
    return { id: '', renter: '', cardholder: '', car: '', booking: '', tripStart: '', tripEnd: '', amount: '', paymentDate: '',
      deadline: '', processor: '', claim: '', answers: {}, proof: {}, status: 'open', sentAt: null, closedAt: null, recovered: null,
      withdrawnAt: null, wantsToFight: false, reply: null, replyBase: null, checks: {},
      support: { response: null, resent: false, help: null }, history: [] };
  }

  function errorSpot(id) { return '<p class="error" id="e-' + id + '"></p>'; }
  function field(id, label, input, hint, optional) {
    return '<div class="field" data-field="' + id + '"><label for="f-' + id + '">' + esc(label) + (optional ? ' <span class="opt">(optional)</span>' : '') + '</label>' +
      (hint ? '<p class="hint" id="h-' + id + '">' + esc(hint) + '</p>' : '') + input + errorSpot(id) + '</div>';
  }
  function described(id, hint) { return ' aria-describedby="' + (hint ? 'h-' + id + ' ' : '') + 'e-' + id + '"'; }
  function input(id, type, value, hint, extra) {
    return '<input id="f-' + id + '" name="' + id + '" type="' + type + '" value="' + esc(value) + '"' + (extra || '') + described(id, hint) + '>';
  }
  function choices(id, label, options, value, hint, cls) {
    return '<fieldset class="field ' + (cls || '') + '" data-field="' + id + '" id="f-' + id + '" tabindex="-1"' + described(id, hint) + '><legend>' + esc(label) + '</legend>' +
      (hint ? '<p class="hint" id="h-' + id + '">' + esc(hint) + '</p>' : '') +
      '<div class="choices">' + options.map(function (o) {
        return '<label class="choice"><input type="radio" name="' + id + '" value="' + esc(o[0]) + '" id="f-' + id + '-' + esc(o[0]) + '"' + (value === o[0] ? ' checked' : '') + '> <span>' + esc(o[1]) + '</span></label>';
      }).join('') + '</div>' + errorSpot(id) + '</fieldset>';
  }

  // Writes each error next to its field. The form is not drawn again, so nothing Mike typed is lost.
  function showErrors(form) {
    form.querySelectorAll('.field[data-field]').forEach(function (box) {
      var id = box.dataset.field, e = draftErrors.filter(function (x) { return x.field === id; })[0], node = el('f-' + id);
      box.classList.toggle('bad', !!e);
      el('e-' + id).textContent = e ? e.msg : '';
      if (e) node.setAttribute('aria-invalid', 'true'); else node.removeAttribute('aria-invalid');
    });
  }

  function detailsScreen(c) {
    var id = c ? c.id : '';
    if (!draft || draft.id !== id) {
      draftBack = !c && !!state.draft;
      draft = c ? copyOf(c) : state.draft ? Object.assign(blankCase(), copyOf(state.draft)) : blankCase();
    }
    draftErrors = [];
    var f = draft, due = String(f.deadline || '').split('T');
    return (c ? caseHead(c, '1') : '<p class="back"><a href="#/">Back to my chargebacks</a></p>') +
      '<h1>' + (c ? 'What happened' : 'Report a chargeback') + '</h1><p class="lead">' + (c ? 'These are the facts you gave us. If something is wrong, change it here and save.' :
        'Use this page on the day you hear about a ' + term('chargeback') + '. It is for you, the car rental operator. Copy the details in, and we will tell you what to do next.') + '</p>' +
      (c ? '' : '<div class="example"><p><strong>Just trying it out?</strong> We can fill in a made-up renter for you.</p>' + btn('example', 'Fill with example details') + '</div>') +
      (draftBack ? '<p class="info">We kept what you typed last time.</p>' : '') +
      '<div class="cols"><form id="details" novalidate><div class="alert" id="errors" role="alert" tabindex="-1" hidden></div>' +
      '<section class="card"><h2>What the renter says</h2>' +
      choices('claim', 'What does the renter claim?', Object.keys(D.CLAIMS).map(function (k) { return [k, D.CLAIMS[k].label]; }), f.claim, 'This is the reason the renter gave their bank. You can see it in Stripe or Square.', 'list') +
      '<div id="follow">' + followUp(f) + '</div></section>' +
      '<section class="card"><h2>The payment</h2><div class="grid">' +
      field('amount', 'Amount the bank took, in dollars', input('amount', 'text', f.amount, true, ' inputmode="decimal" autocomplete="off" maxlength="30"'), 'Example: 600 or 600.50') +
      field('paymentDate', 'Date the renter paid', input('paymentDate', 'date', f.paymentDate, true), 'You can find it in the payment details.') + '</div>' +
      choices('processor', 'Where was it paid?', [['stripe', 'Stripe'], ['square', 'Square']], f.processor) +
      '<div class="grid">' +
      field('deadline', 'Reply deadline: date', input('deadline', 'date', due[0] || '', true), 'The last day to reply. Copy it from Stripe or Square.') +
      field('deadlineTime', 'Reply deadline: time', input('deadlineTime', 'time', due[1] || '17:00', true), 'If you only see a date, keep 5:00 PM to be safe.') + '</div></section>' +
      '<section class="card"><h2>The booking</h2><div class="grid">' +
      field('renter', 'Renter name', input('renter', 'text', f.renter, '', ' autocomplete="off" maxlength="80"')) +
      field('cardholder', 'Name on the card', input('cardholder', 'text', f.cardholder, '', ' autocomplete="off" maxlength="80"'), '', true) +
      field('car', 'Car', input('car', 'text', f.car, '', ' autocomplete="off" maxlength="80"'), '', true) +
      field('booking', 'Booking number', input('booking', 'text', f.booking, '', ' autocomplete="off" maxlength="40"'), '', true) +
      field('tripStart', 'Trip start', input('tripStart', 'date', f.tripStart), '', true) +
      field('tripEnd', 'Trip end', input('tripEnd', 'date', f.tripEnd), '', true) + '</div>' +
      '<p class="hint">You can leave the optional ones blank now. Your reply to the bank will show [ADD THIS] until you add them.</p></section>' +
      '<div class="row"><button class="btn primary" type="submit">Save and check my proof</button>' + (c ? '<a class="btn" href="#/case/' + esc(c.id) + '/3">Leave without saving</a>' : btn('clear-form', 'Clear this form')) + '</div>' +
      (c ? '' : '<p class="hint">We keep what you type, so you can stop and come back.</p>') + '</form>' +
      (c ? glance(c, R.decide(c, now())) : '<aside class="side"><div class="card prep"><h2>Have these open</h2><ul><li>The chargeback in your Stripe or Square account. They call it a ' + term('dispute') + '.</li><li>The booking in 1Now.</li></ul>' +
        '<h2>What happens next</h2><ol><li>You save this page.</li><li>We show which ' + term('proof') + ' you need.</li><li>We say if you should challenge or agree.</li></ol></div></aside>') + '</div>';
  }

  function followUp(f) {
    if (!f.claim) return '';
    if (f.claim === 'not_sure') {
      return '<div class="panel"><h3>Find the reason first</h3><p>Open the chargeback in your Stripe or Square account. Read the reason, then choose the claim that fits:</p><ul>' +
        '<li><strong>Fraudulent, or not recognized:</strong> “I didn\'t make this payment”</li><li><strong>Product not received:</strong> “I never got the car”</li>' +
        '<li><strong>Credit not processed, or canceled:</strong> “I cancelled, or I should have been refunded”</li>' +
        '<li><strong>Product unacceptable:</strong> “The car wasn\'t as described”</li><li><strong>Duplicate:</strong> “I was charged twice”</li></ul>' +
        '<p>You can save now and come back. We will keep track of the deadline.</p></div>';
    }
    return '<div class="panel"><h3>A few quick questions</h3>' + R.questionsFor(f).map(function (q) {
      var v = f.answers[q.id];
      if (q.type === 'choice') return choices(q.id, q.label, q.options, v, q.hint);
      return field(q.id, q.label, input(q.id, q.type === 'date' ? 'date' : 'text', v, q.hint, q.type === 'money' ? ' inputmode="decimal"' : ' maxlength="120"'), q.hint, q.optional);
    }).join('') + '</div>';
  }

  function readDetails(form) {
    ['renter', 'cardholder', 'car', 'booking', 'tripStart', 'tripEnd', 'amount', 'paymentDate'].forEach(function (k) { draft[k] = form.elements[k].value.trim(); });
    draft.deadline = form.elements.deadline.value ? form.elements.deadline.value + 'T' + (form.elements.deadlineTime.value || '17:00') : '';
    draft.processor = (form.querySelector('[name=processor]:checked') || {}).value || '';
    draft.claim = (form.querySelector('[name=claim]:checked') || {}).value || '';
    (D.QUESTIONS[draft.claim] || []).forEach(function (q) {
      var node = q.type === 'choice' ? form.querySelector('[name=' + q.id + ']:checked') : form.querySelector('[name=' + q.id + ']');
      if (node) draft.answers[q.id] = node.value.trim();
    });
  }

  // Saves an unfinished report while Mike types
  function keepDraft(form) {
    readDetails(form);
    if (draft.id) return;
    var empty = blankCase(), same = JSON.stringify(Object.assign({}, draft, { answers: {} })) === JSON.stringify(empty);
    state.draft = same && !Object.keys(draft.answers).length ? null : copyOf(draft);
    save();
  }

  // After a failed save: when a field is fixed, its error goes away at once
  function stillWrong(form) {
    var left = R.problems(draft, now());
    draftErrors = draftErrors.filter(function (e) {
      var node = form.elements[e.field], same = left.filter(function (p) { return p.field === e.field; })[0];
      if (node && node.validity && node.validity.badInput) return true;
      if (same) e.msg = same.msg;
      return !!same;
    });
    form.querySelectorAll('#errors li').forEach(function (li) { li.classList.toggle('fixed', !draftErrors.some(function (e) { return e.field === li.dataset.for; })); });
  }

  function saveDetails(form) {
    readDetails(form);
    draftErrors = R.problems(draft, now());
    // A half-typed date looks empty to the page, so ask the browser about it
    form.querySelectorAll('input[type=date], input[type=time]').forEach(function (n) {
      if (!n.validity.badInput) return;
      draftErrors = draftErrors.filter(function (e) { return e.field !== n.name; });
      draftErrors.push({ field: n.name, msg: n.type === 'time' ? 'This time is not complete.' : 'This date is not complete, or it is not a real date.' });
    });
    if (draftErrors.length) {
      var order = Array.prototype.map.call(form.querySelectorAll('.field[data-field]'), function (b) { return b.dataset.field; }), seen = {};
      draftErrors = draftErrors.filter(function (e) { return !seen[e.field] && (seen[e.field] = true); })
        .sort(function (a, b) { return order.indexOf(a.field) - order.indexOf(b.field); });
      showErrors(form);
      var box = el('errors');
      box.hidden = false;
      box.innerHTML = '<strong>' + (draftErrors.length === 1 ? 'Please fix this:' : 'Please fix these ' + draftErrors.length + ' things:') + '</strong><ul>' +
        draftErrors.map(function (e) { return '<li data-for="' + e.field + '"><a href="#f-' + e.field + '" data-act="jump" data-field="' + e.field + '">' + esc(e.msg) + '</a></li>'; }).join('') + '</ul>';
      box.focus({ preventScroll: true }); box.scrollIntoView({ block: 'center' });
      return;
    }
    showErrors(form); el('errors').hidden = true;
    var before = find(draft.id);
    var checks = R.doubleChecks(draft, state.cases, now()).filter(function (k) {
      return !before || (k.kind === 'date' ? before.deadline !== draft.deadline : before.booking !== draft.booking);
    });
    if (!checks.length) { finishDetails(); return; }
    ask({ title: checks.length > 1 ? 'Please check these' : checks[0].kind === 'date' ? 'Is this date right?' : 'Is this a second payment?',
      html: checks.map(function (k) { return '<p>' + esc(k.msg) + '</p>'; }).join(''), ok: 'Yes, save it', cancel: 'Go back and fix it', onOk: finishDetails });
  }

  function finishDetails() {
    // Keep only answers that belong to this claim
    var keep = {};
    R.questionsFor(draft).forEach(function (q) { if (draft.answers[q.id]) keep[q.id] = q.type === 'money' ? R.toAmount(draft.answers[q.id]) : draft.answers[q.id]; });
    draft.answers = keep;
    draft.amount = R.toAmount(draft.amount);
    var old = find(draft.id), c = draft;
    if (old) {
      if (JSON.stringify(old) !== JSON.stringify(c)) {
        if (old.claim !== c.claim || JSON.stringify(old.answers) !== JSON.stringify(c.answers)) c.wantsToFight = false;
        c.checks = {};
        log(c, D.OPERATOR, 'Changed the case details.');
      }
      state.cases[state.cases.indexOf(old)] = c;
    } else {
      c.id = 'n' + (state.nextId++);
      c.own = true;
      log(c, D.OPERATOR, 'Reported the chargeback.');
      state.cases.push(c);
    }
    draft = null;
    if (!old) state.draft = null;
    save();
    go('#/case/' + c.id + (c.claim === 'not_sure' || !R.decide(c, now()).open ? '/3' : '/2'));
  }

  /* ================= STEP 2: What proof do we have? ================= */

  function strengthBox(p) {
    if (!p.strength) return '';
    var text = { Strong: 'You have all the key proof, and more.', Fair: 'You have all the key proof. Helpful proof would make it stronger.', Weak: 'Some key proof is missing.',
      'Needs a person to check': 'The name on the card is not confirmed, so proof alone is not enough. 1Now support will help.' }[p.strength];
    if (p.strength === 'Strong' && p.haveIds.length === 1) text = 'You have the key proof you need.';
    var bars = { Weak: 1, Fair: 2, Strong: 3 }[p.strength];
    return '<div class="card strength"><h2>Your proof: ' + p.strength + '</h2>' + (bars ? '<span class="bars" aria-hidden="true">' + [1, 2, 3].map(function (n) { return '<i' + (n <= bars ? ' class="on"' : '') + '></i>'; }).join('') + '</span>' : '') +
      '<p>' + text + ' Even strong proof can lose. The bank decides.</p></div>';
  }

  function proofScreen(c) {
    var d = R.decide(c, now()), plan = R.proofPlan(c);
    if (!plan.key.length) {
      return caseHead(c, '2') + '<h1>Your proof</h1><p class="lead">We need to know what the renter claims before we can say which ' + term('proof') + ' matters.</p><a class="btn primary" href="#/case/' + esc(c.id) + '/1">Choose the claim</a>';
    }
    return caseHead(c, '2') + '<h1>Your proof</h1><p class="lead">' + cap(term('proof', 'Proof')) + ' shows the bank what really happened. For each item, choose “Have it” or “Missing”. It is fine to be missing some. We will tell you what to do.</p>' +
      '<div class="cols"><div>' +
      '<section><h2>' + term('key proof', 'Key proof') + '</h2><p>You need all of this.</p>' + plan.key.map(function (g) {
        return g.length > 1 ? '<div class="either"><p><strong>You need only one of these:</strong></p>' + g.map(function (id) { return proofItem(c, id); }).join('') + '</div>' : proofItem(c, g[0]);
      }).join('') + '</section>' +
      '<section><h2>Helpful proof</h2><p>One or more of these makes your reply stronger.</p>' + plan.helpful.map(function (id) { return proofItem(c, id); }).join('') + '</section>' +
      '<div class="row"><a class="btn primary" href="#/case/' + esc(c.id) + '/3">See what to do now</a></div></div>' +
      '<aside class="side"><div id="strength" role="status">' + strengthBox(d.proof) + '</div>' + glance(c, d).replace('<aside class="side">', '').replace('</aside>', '') + '</aside></div>';
  }

  function proofItem(c, id) {
    var item = D.PROOF[id], p = c.proof[id] || { have: false, files: [] }, files = p.files || [], notes = fileNotes[c.id + id] || [];
    return '<div class="proof ' + (p.have ? 'have' : 'missing') + '" id="p-' + id + '"><fieldset><legend>' + esc(item.label) + '</legend>' +
      '<p>' + esc(item.why) + '</p><p class="soft"><strong>Where to find it:</strong> ' + esc(item.where) + '</p>' +
      '<div class="choices">' +
      '<label class="choice"><input type="radio" id="p-' + id + '-y" name="p-' + id + '" data-proof="' + id + '" value="1"' + (p.have ? ' checked' : '') + '> <span>Have it</span></label>' +
      '<label class="choice"><input type="radio" id="p-' + id + '-n" name="p-' + id + '" data-proof="' + id + '" value=""' + (p.have ? '' : ' checked') + '> <span>Missing</span></label></div></fieldset>' +
      '<div class="upload"><input class="sr" type="file" id="u-' + id + '" data-upload="' + id + '" accept="image/*,.pdf,application/pdf" multiple aria-describedby="uh-' + id + ' ue-' + id + '">' +
      '<label class="btn small file" for="u-' + id + '">Add a picture or PDF<span class="sr"> for ' + esc(item.label) + '</span></label>' +
      '<span class="hint" id="uh-' + id + '">Optional. Under ' + D.MAX_FILE_MB + ' MB each.</span></div>' +
      '<div class="error" id="ue-' + id + '" role="alert">' + notes.map(function (n) { return '<p>' + esc(n) + '</p>'; }).join('') + '</div>' +
      (files.length ? '<ul class="files">' + files.map(function (f, i) {
        return '<li>' + (safeImage(f.data) ? '<img src="' + esc(f.data) + '" alt="">' : '') + '<span>' + esc(f.name) + (f.data ? '' : '<small>Only the name is saved here. Keep the file, and attach it yourself.</small>') +
          (p.have ? '' : '<small>Not used while this is marked Missing.</small>') + '</span>' +
          '<button type="button" class="btn small" data-act="remove-file" data-proof-id="' + id + '" data-i="' + i + '">Remove<span class="sr"> ' + esc(f.name) + '</span></button></li>';
      }).join('') + '</ul>' : '') + '</div>';
  }
  function safeImage(s) { return typeof s === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s); }

  function setProof(c, id, have) {
    if (!c.proof[id]) c.proof[id] = { have: false, files: [] };
    if (c.proof[id].have === have) return;
    c.proof[id].have = have;
    c.checks = {};
    log(c, D.OPERATOR, 'Marked “' + D.PROOF[id].label + '” as ' + (have ? 'Have it.' : 'Missing.'));
  }

  // Makes a picture smaller so it fits in the browser's storage
  function shrink(file) {
    return new Promise(function (done) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1000 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
        var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        try { done(cv.toDataURL('image/jpeg', 0.7)); } catch (e) { done(null); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); done(null); };
      img.src = url;
    });
  }

  function upload(c, id, picked) {
    var files = Array.prototype.slice.call(picked), notes = [], added = 0;
    var chain = Promise.resolve();
    files.forEach(function (file) {
      var problem = R.fileProblem(file), pdf = R.isPdf(file);
      if (problem) { notes.push(problem); return; }
      chain = chain.then(function () { return pdf ? null : shrink(file); }).then(function (data) {
        // A normal picture type that can't be opened is damaged, or not really a picture
        if (!pdf && !data && /^image\/(jpeg|png|gif|webp|bmp|svg\+xml)$/.test(file.type)) { notes.push(file.name + ' was not added. This picture can\'t be opened. Try another file.'); return; }
        var item = { name: file.name, data: data };
        setProof(c, id, true);
        c.proof[id].files.push(item);
        log(c, D.OPERATOR, 'Added the file “' + file.name + '”.');
        added++;
        if (!pdf && !data) notes.push('This browser can\'t open ' + file.name + ', so only its name was saved.');
        if (!save() && data) {
          item.data = null;  // too big for the storage: keep the name, drop the picture
          if (save()) notes.push(file.name + ' was too big for the browser storage, so only its name was saved.');
          else item.data = data;  // nothing can be saved at all: keep the picture while the page is open
        }
      });
    });
    chain.then(function () {
      fileNotes[c.id + id] = notes;
      if (added) flash(plural(added, 'file', 'files') + ' added.');
      if (route()[1] === c.id && route()[2] === '2') render();
    });
  }

  /* ================= STEP 3: What now? ================= */

  function bigSign(tone, small, title, body) {
    return '<div class="answer tone-' + tone + '"><p class="kicker">' + small + '</p><h1>' + title + '</h1>' + body + '</div>';
  }
  var STATUS_HELP = { closed: 'This case is closed. You can read what happened below.', wait: 'Your part is done for now. The bank is looking at your reply.' };

  function answerScreen(c) {
    var d = R.decide(c, now()), a = ANSWERS[d.answer];
    var body = d.reasons.map(function (r) { return '<p>' + esc(r) + '</p>'; }).join('') + mainAction(c, d);
    return caseHead(c, '3') +
      '<p class="lead">' + (d.open ? 'This page tells you, the operator, what to do now, who does it, and by when. Start with the big sign.' : STATUS_HELP[d.closed ? 'closed' : 'wait']) + '</p>' +
      '<div class="cols"><div>' + bigSign(a.tone, d.open ? (d.fromSupport ? '1Now support\'s advice' : 'Our advice') : 'Status', a.big, body) +
      (d.open ? openCase(c, d) : d.answer === 'WAITING' ? waitingCase(c, d) : closedCase(c, d)) +
      (d.rule ? '<p class="rule"><a href="#/how">Why this answer? It comes from rule ' + d.rule + ' on “How it works”.</a></p>' : '') + deleteBox(c) + historyBox(c) + '</div>' + glance(c, d) + '</div>';
  }

  // type="button" matters: without it, a button inside a form also saves the form
  function btn(act, text, primary) { return '<button type="button" class="btn' + (primary ? ' primary' : '') + '" id="b-' + act + '" data-act="' + act + '">' + esc(text) + '</button>'; }
  function scrollBtn(to, text) { return '<button type="button" class="btn primary" id="b-next" data-act="scroll" data-to="' + to + '">' + esc(text) + '</button>'; }

  // The one main button of the page
  function mainAction(c, d) {
    var base = '#/case/' + esc(c.id), out = '', r = d.support.response;
    if (d.answer === 'FIX_DETAILS') out = '<a class="btn primary" href="' + base + '/1">Fix the details</a>';
    else if (d.answer === 'FIND_REASON') out = '<a class="btn primary" href="' + base + '/1">I found the reason</a>';
    else if (d.answer === 'WAITING') out = scrollBtn('decided', 'Record what the bank decided');
    else if (!d.open) out = d.answer === 'MISSED' ? scrollBtn('wrong', 'Is this wrong? Fix it') : '';
    else if (r && !d.withSupport && r.type === 'changes') out = scrollBtn('support-note', 'See what support asked for');
    else if (d.answer === 'ACCEPT' && !c.wantsToFight) out = btn('accept', 'Agree with the renter', true) + btn('fight-instead', 'I want to challenge this instead');
    else if (d.send.ok) out = scrollBtn('send', 'Go to the final check');
    else if (d.answer === 'GET_PROOF') out = '<a class="btn primary" href="' + base + '/2">Add the missing proof</a>';
    else if (d.answer === 'FIGHT') out = scrollBtn('reply-section', d.gaps ? 'Fill in the missing facts' : 'Read your reply');
    if (d.withSupport && !d.send.ok) out += '<p class="with">' + (d.answer === 'ACCEPT' && c.wantsToFight ? 'You asked to challenge this instead. Support looks at it with you first. ' : '') + '<strong>Now with 1Now support.</strong> In this demo you can play both roles: <a href="#/support/' + esc(c.id) + '">see this case as support</a>.</p>';
    return out ? '<div class="row">' + out + '</div>' : '';
  }

  function supportNote(c, d) {
    var r = d.support.response;
    if (!r) return '';
    return '<section class="note" id="support-note"><h2>' + RESPONSE_DONE[r.type] + '</h2><p class="by">' + R.showDate(r.at) + '</p>' + (r.note ? '<blockquote>' + lines(r.note) + '</blockquote>' : '') +
      (!d.withSupport && (r.type === 'changes' || (r.type === 'advise_accept' && c.wantsToFight)) ? '<p>' + who('operator') + ' make your changes, then send it back.</p><div class="row">' + btn('resend', 'Send back to 1Now support', true) + '</div>' : '') +
      (d.withSupport ? '<p>The case is with 1Now support again.</p>' : '') + '</section>';
  }

  function todoList(c) {
    return '<ol class="todo">' + R.todo(c, now()).map(function (t) {
      return '<li class="' + (t.done ? 'done' : '') + '">' + who(t.who) + '<span class="what">' + (t.done ? '<b>Done:</b> ' : '') + explain(esc(t.text)) + '</span><span class="by">' + esc(cap(t.by)) + '</span></li>';
    }).join('') + '</ol>';
  }

  function openCase(c, d) {
    var app = R.payApp(c), warn = R.warnings(c), fight = d.hasReply;
    if (fight && R.feeWarning(c)) warn = warn.concat(R.feeWarning(c));
    // Before the answer is "Challenge", the reply is only a draft, so keep it out of the way (except on the last day)
    var draftOnly = d.answer !== 'FIGHT' && !c.wantsToFight && !d.time.lastDay;
    var reply = fight ? replyBox(c) + '<div id="send">' + sendBox(c, d) + '</div>' : '';
    return (c.withdrawnAt ? '<div class="alert"><strong>The renter says they withdrew the claim.</strong> ' + (d.answer === 'ACCEPT' ? 'The bank may not have closed it. Check ' + app + ' before you agree.' : 'Send your proof anyway before the deadline. The bank may not have closed it.') + '</div>' : '') +
      supportNote(c, d) +
      (warn.length ? '<div class="alert"><strong>Good to know</strong><ul>' + warn.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' : '') +
      (d.answer === 'ACCEPT' && !c.wantsToFight ? '<section class="card"><h2>What agreeing means</h2><ul>' + agreeMeans(c) + '</ul></section>' : '') +
      '<section><h2>The plan</h2><p>Who does what, and by when.</p><div id="todo">' + todoList(c) + '</div></section>' +
      (d.answer === 'FIGHT' || d.answer === 'GET_PROOF' ? strengthBox(d.proof) : '') +
      (!fight ? '' : draftOnly ? '<section class="fold"><details id="draft-reply"><summary>Draft reply, in case you challenge the claim</summary>' + reply + '</details></section>' : reply) +
      '<section class="fold"><details><summary>Message to the renter</summary><p>' + who('operator') + ' can send this today. It is polite and does not replace your reply to the bank.</p>' +
        '<textarea id="renter-message" readonly rows="8" aria-label="Message to the renter">' + esc(R.renterMessage(c, d)) + '</textarea><div class="row"><button type="button" class="btn" data-act="copy" data-from="renter-message">Copy the message</button></div></details></section>' +
      '<section class="fold"><details id="other"><summary>Something else happened, or I need help</summary><p>Choose what happened. Each button asks you to confirm or records it in the history.</p><div class="row">' +
        (d.support.help ? '' : btn('help', 'Ask 1Now support for help')) +
        (c.wantsToFight ? btn('undo-fight', 'I changed my mind about challenging') : '') +
        (d.answer !== 'ACCEPT' || c.wantsToFight ? btn('accept', 'I want to agree with the renter instead') : '') +
        (c.withdrawnAt ? '' : btn('withdrawn', 'Renter says they withdrew it')) +
        btn('already-sent', 'I already sent a reply in ' + app) + btn('won', 'Bank decided for me') + btn('lost', 'Bank decided for the renter') +
      '</div></details></section>';
  }
  function agreeMeans(c) {
    return '<li>The bank already took the ' + R.money(c.amount) + '. Agreeing means the renter keeps it.</li><li>Don\'t send it again.</li><li>You can\'t undo it.</li>';
  }
  // Only cases Mike added himself can be deleted
  function deleteBox(c) {
    return c.own ? '<section class="fold"><details><summary>Added by mistake?</summary><p>You can delete this case, because you added it yourself.</p>' + btn('delete', 'Delete this case') + '</details></section>' : '';
  }

  function replyBox(c) {
    return '<section id="reply-section" class="card" tabindex="-1"><h2>Your reply to the bank</h2><p>We wrote this for you. It uses only what you told us and the ' + term('proof') + ' marked “Have it”. You can change the words.</p>' +
      '<div id="reply-notes">' + replyNotes(c) + '</div>' +
      '<label class="sr" for="reply">Reply to the bank</label><textarea id="reply" rows="20" maxlength="6000" spellcheck="true">' + esc(R.currentReply(c)) + '</textarea>' +
      '<p class="hint" id="reply-count">' + replyCount(c) + '</p>' +
      '<div class="row"><button type="button" class="btn" data-act="copy" data-from="reply">Copy the reply</button><a class="btn" href="#/pack/' + esc(c.id) + '">Print or save as PDF</a></div></section>';
  }
  function replyCount(c) {
    var n = R.countWords(R.currentReply(c));
    return n + ' words. ' + (n >= 200 ? 'Try to keep it under 200, so the bank reads all of it.' : '');
  }
  function replyNotes(c) {
    var gaps = R.countGaps(R.currentReply(c)), out = '', checks = R.replyChecks(c);
    if (checks.length) out += '<div class="alert"><strong>Your reply does not match your facts</strong><ul>' + checks.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div>';
    if (gaps) out += '<p class="alert"><strong>' + gaps + (gaps === 1 ? ' fact is' : ' facts are') + ' missing.</strong> Look for [ADD THIS] in the reply. Replace it with a true fact, or delete that part if it does not apply.</p>';
    if (R.replyIsStale(c)) out += '<div class="alert"><strong>Your facts or proof changed after you edited this reply.</strong> Check that every word is still true.<div class="row">' + btn('rebuild', 'Write it again from my facts') + btn('keep-words', 'I checked it. Keep my words') + '</div></div>';
    else if (typeof c.reply === 'string') out += '<p>You edited this reply. ' + btn('rebuild', 'Undo my edits') + '</p>';
    return out;
  }

  var CHECKS = [['booking', 'It is the right booking.'], ['amount', 'It is the right amount.'], ['readable', 'All proof files open and are easy to read.'], ['once', 'I understand I can send this only once.']];

  function sendBox(c, d) {
    var s = d.send, app = R.payApp(c);
    var list = CHECKS.slice();
    if (s.unchecked) list.push(['unchecked', 'I understand that support has not checked this.']);
    var all = s.ok && list.every(function (k) { return c.checks[k[0]]; });
    return '<section class="card"><h2>Final check</h2><p>The last step before you send your reply to the bank.</p>' +
      '<p class="gate ' + (s.ok ? (s.unchecked ? 'warn' : 'ok') : 'no') + '"><strong>' + (s.ok ? (s.unchecked ? 'Warning: not checked by support.' : 'Ready to send.') : 'Not ready to send.') + '</strong> ' + esc(s.why) + '</p>' +
      (s.ok ? '<div class="checks">' + list.map(function (k) {
          return '<label class="tick"><input type="checkbox" id="k-' + k[0] + '" data-check="' + k[0] + '"' + (c.checks[k[0]] ? ' checked' : '') + '> <span>' + k[1] + '</span></label>';
        }).join('') + (s.unchecked ? '' : '<p class="tick auto"><b aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 5 5L19.5 7"/></svg></b> <span>Done: 1Now support checked it.</span></p>') + '</div>' +
        (R.replyChecks(c).length ? '<p class="alert"><strong>Check the reply first.</strong> It does not match your facts. See the warning above the reply.</p>' : '') +
        '<p>' + who('operator') + ' do this by ' + R.showDate(c.deadline) + ', ' + R.showTime(c.deadline) + ':</p><ol><li>' + esc(R.clickToChallenge(c)) + ' “Dispute” is the word ' + app + ' uses for a chargeback.</li><li>Paste the reply and attach your proof files.</li><li>Send it. Then come back and record it here.</li></ol>' +
        '<div class="row"><button class="btn primary" id="b-sent" data-act="sent"' + (all ? '' : ' aria-disabled="true" aria-describedby="sent-help"') + '>I sent it to the bank</button></div>' +
        (all ? '' : '<p class="hint" id="sent-help">Tick every box above first.</p>') : '') + '</section>';
  }

  // Updates everything around the reply box while Mike types, without moving his cursor
  function refreshAroundReply(c) {
    var d = R.decide(c, now());
    el('reply-notes').innerHTML = replyNotes(c);
    el('reply-count').textContent = replyCount(c);
    el('send').innerHTML = sendBox(c, d);
    el('todo').innerHTML = todoList(c);
    drawFrame(route());
  }

  function waitingCase(c) {
    var app = R.payApp(c), days = Math.round((now() - R.parse(c.sentAt)) / 86400000);
    return (c.withdrawnAt ? '<div class="alert"><strong>The renter says they withdrew the claim.</strong> Your proof is already sent, so you are covered. Wait for ' + app + ' to show that it is closed.</div>' : '') +
      (days > 90 ? '<div class="alert"><strong>This is taking longer than usual.</strong> Check ' + app + ' for the decision, or contact them.</div>' : '') +
      '<section><h2>The plan</h2><p>The bank decides. Expected time: ' + R.decisionTime(c) + '. It has been ' + plural(days, 'day', 'days') + '.</p>' + todoList(c) + '</section>' +
      '<section class="card" id="decided" tabindex="-1"><h2>Has the bank decided?</h2><p>Look in your ' + app + ' account. When you see the decision, record it here.</p><div class="row">' + btn('won', 'Bank decided for me') + btn('lost', 'Bank decided for the renter') + (c.withdrawnAt ? '' : btn('withdrawn', 'Renter says they withdrew it')) + '</div></section>' +
      '<section class="fold"><details><summary>I recorded this by mistake</summary><p>Use this only if you have not sent the reply yet.</p>' + btn('not-sent', 'I have not sent it yet') + '</details></section>';
  }

  function closedCase(c, d) {
    var app = R.payApp(c), extra = '';
    if (d.answer === 'LOST') {
      extra = '<section class="card"><h2>Can I appeal?</h2><p>' + (c.processor === 'square' ? 'Square says the bank\'s decision is final. If something looks wrong, contact Square.' :
        'Most decisions are final. You can check for an appeal option in your Stripe account. An appeal can cost extra and has its own deadline.') + '</p></section>';
    }
    if (d.answer === 'MISSED') {
      extra = '<section class="card" id="wrong" tabindex="-1"><h2>Is this wrong?</h2><p>If you did send a reply, or the ' + term('deadline') + ' was typed wrong, you can fix it.</p><div class="row">' + btn('already-sent', 'I did send a reply in ' + app) + btn('fix-deadline', 'Correct the deadline') + '</div></section>';
    }
    return '<section class="card tips"><h2>Next time</h2><p>A small habit that helps you keep your money:</p><ul>' + R.nextTime(c, now()).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></section>' + extra +
      (d.answer !== 'MISSED' ? '<section class="fold"><details><summary>Closed by mistake?</summary><p>You can open this case again. It does not change anything at the bank.</p>' + btn('reopen', 'Reopen this case') + '</details></section>' : '');
  }

  function historyBox(c) {
    return '<section class="fold"><details><summary>History (' + c.history.length + ')</summary><ul class="history">' + c.history.slice().reverse().map(function (h) {
      return '<li><span class="by">' + R.showDate(h.at) + '</span> <strong>' + esc(h.who) + ':</strong> ' + esc(h.text) + '</li>';
    }).join('') + '</ul></details></section>';
  }

  /* ================= Print pack ================= */

  function packScreen(c) {
    var d = R.decide(c, now()), ids = R.proofList(c), pics = [], attach = [];
    var ready = d.send.ok || c.status === 'sent' || d.closed;
    ids.forEach(function (id, i) {
      var files = (c.proof[id].files || []);
      files.forEach(function (f) {
        if (safeImage(f.data)) pics.push({ n: i + 1, label: D.PROOF[id].label, f: f });
        else attach.push((i + 1) + '. ' + D.PROOF[id].label + ': ' + f.name);
      });
      if (!files.length) attach.push((i + 1) + '. ' + D.PROOF[id].label + ': no file added here');
    });
    return '<div class="no-print"><p class="back"><a href="#/case/' + esc(c.id) + '/3">Back to the case</a></p><h1>Print or save as PDF</h1>' +
      '<p>In the print window, choose “Save as PDF” to keep a copy.</p>' +
      (ready ? '' : '<p class="alert"><strong>This is a draft.</strong> ' + esc(d.send.why) + '</p>') +
      (attach.length ? '<div class="alert"><strong>These are not inside this pack. Attach them yourself in ' + R.payApp(c) + ':</strong><ul>' + attach.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div class="row"><button class="btn primary" data-act="print">Print or save as PDF</button></div></div>' +
      '<article class="pack">' + (ready ? '' : '<p class="draft">DRAFT - NOT READY TO SEND</p>') +
      '<h2>Reply to chargeback: booking ' + (esc(c.booking) || '[ADD THIS]') + '</h2><p class="pack-reply">' + lines(R.currentReply(c)) + '</p>' +
      '<h3>Timeline</h3><ul>' + R.timeline(c).map(function (e) { return '<li><strong>' + R.showDate(e.date) + ':</strong> ' + esc(e.text) + '</li>'; }).join('') + '</ul>' +
      '<h3>Proof list</h3>' + (ids.length ? '<ol>' + ids.map(function (id) {
        var names = (c.proof[id].files || []).map(function (f) { return f.name + (safeImage(f.data) ? '' : ' (separate file)'); });
        return '<li>' + esc(D.PROOF[id].label) + (names.length ? ': ' + esc(names.join(', ')) : '') + '</li>';
      }).join('') + '</ol>' : '<p>No proof yet.</p>') +
      pics.map(function (p) { return '<figure><img src="' + esc(p.f.data) + '" alt="' + esc(p.label) + '"><figcaption>Proof ' + p.n + ': ' + esc(p.label) + ' (' + esc(p.f.name) + ')</figcaption></figure>'; }).join('') +
      '<p class="pack-foot">Unofficial prototype. Sample data. Nothing is sent to a bank.</p></article>';
  }

  /* ================= 1NOW SUPPORT ================= */

  function proofNames(ids) { return ids.map(function (id) { return D.PROOF[id].label; }); }
  function whyList(d) {
    return '<ul class="why">' + d.why.map(function (w) { return '<li>' + (w.kind === 'follow' ? '<b>' + esc(w.text) + '</b>' : '<b>' + { urgent: 'Urgent', difficult: 'Difficult', check: 'Reply check' }[w.kind] + '</b> ' + esc(w.text)) + '</li>'; }).join('') + '</ul>';
  }
  function editedTag(c) { return typeof c.reply === 'string' ? '<span class="tag">Edited by the operator</span>' : ''; }
  function supportWarnings(c, d) {
    var list = R.warnings(c, true).concat(R.replyChecks(c));
    if (d.hasReply && R.feeWarning(c)) list.push('This is a small amount. Check that the operator compared it with the fees or the time it takes.');
    return list.length ? '<div class="alert"><strong>Watch for</strong><ul>' + list.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' : '';
  }
  // The edited reply next to the one written from the facts
  function replyCompare(c) {
    var now_ = '<p class="reply-read">' + lines(R.currentReply(c)) + '</p>';
    if (typeof c.reply !== 'string') return now_;
    return '<p>' + editedTag(c) + '</p><div class="compare"><div><h3>What the operator will send</h3>' + now_ + '</div><div><h3>Original, written from the facts</h3><p class="reply-read">' + lines(R.draftReply(c)) + '</p></div></div>';
  }
  function proofSummary(d) {
    var have = proofNames(d.proof.haveIds), miss = d.proof.missingKeyNames.map(function (n) { return n + ' (key)'; }).concat(proofNames(d.proof.missingHelpful));
    return '<dl class="facts"><div><dt>Have</dt><dd>' + (esc(have.join('; ')) || 'Nothing yet') + '</dd></div><div><dt>Missing</dt><dd>' + (esc(miss.join('; ')) || 'Nothing') + '</dd></div></dl>';
  }

  function supportScreen() {
    var queue = R.supportQueue(state.cases, now()), first = queue[0], n = { urgent: 0, difficult: 0, normal: 0 };
    queue.forEach(function (x) { n[x.d.priority]++; });
    return '<div class="intro"><div><h1>1Now support</h1>' +
      '<p class="lead">This page is for the 1Now support team. Each case here needs a person to look at it. Open a case, check the facts and the ' + term('proof') + ', then tell the operator what to do. Support advises. The operator makes the final decision.</p>' +
      '<dl class="totals"><div><dd>' + n.urgent + '</dd><dt>Urgent, 2 days or less left</dt></div><div><dd>' + n.difficult + '</dd><dt>Difficult, needs advice</dt></div><div><dd>' + n.normal + '</dd><dt>Normal reply ' + (n.normal === 1 ? 'check' : 'checks') + '</dt></div></dl></div>' +
      (first ? startSign(first, '#/support/' + esc(first.c.id), 'Review ' + first.c.renter.trim().split(/\s+/)[0] + '\'s case', whyShort(first)) : '') + '</div>' +
      (queue.length ? '<section class="table-section" aria-labelledby="queue-title"><div class="table-head"><h2 id="queue-title">Waiting for support (' + queue.length + ')</h2></div>' +
        '<div class="filters">' + searchBox('sq', supportList.search) + select('kind', 'Type', [['', 'All types'], ['urgent', 'Urgent'], ['difficult', 'Difficult'], ['normal', 'Normal checks']], supportList.kind) +
        select('sorder', 'Sort by', [['', 'Most important first']].concat(SORTS), supportList.sort ? supportList.sort + ':' + (supportList.down ? 1 : '') : '') + '</div>' +
        '<div id="list">' + supportTable() + '</div></section>'
        : '<div class="empty"><h2>Nothing is waiting</h2><p>Every case has been answered. New cases appear here when an operator needs help or a reply needs a check.</p><a class="btn" href="#/">See the operator\'s cases</a></div>');
  }

  // The short reason a case is here: the same titles as the "What to do" lists
  function whyShort(x) {
    var seen = [];
    x.d.why.forEach(function (w) { var s = w.kind === 'follow' ? w.text : D.SUPPORT_HELP[w.topic].title; if (seen.indexOf(s) === -1 && !(w.kind === 'urgent' && x.d.why.length > 1)) seen.push(s); });
    return esc(seen.map(function (s) { return s === 'Normal check' ? 'The reply needs a check' : s; }).join('. ')) + '.';
  }

  function supportTable() {
    var rows = R.listSupport(state.cases, now(), supportList), first = R.supportQueue(state.cases, now())[0];
    if (!rows.length) return '<div class="empty" role="status"><h3>No case matches</h3><p>Check the spelling, or clear the search and filters to see every waiting case.</p>' + btn('clear-support', 'Clear search and filters') + '</div>';
    return '<table class="cases" role="table"><caption class="sr">Cases waiting for 1Now support. Use the buttons in the header to sort.</caption>' +
      head(supportList, [['Renter', 'renter'], ['Amount', 'amount', 'num'], ['What they claim'], ['The tool says'], ['Time left', 'time'], ['Why it is here'], ['']]) +
      '<tbody role="rowgroup">' + rows.map(function (x) {
        var c = x.c, star = first.c === c && x.d.time.urgent, name = esc(c.renter);
        return '<tr role="row"' + (star ? ' class="top-case"' : '') + ' data-href="#/support/' + esc(c.id) + '">' +
          cell('Renter', '<strong>' + name + '</strong>', 'name') + cell('Amount', R.money(c.amount), 'num') + cell('What they claim', '“' + esc(D.CLAIMS[c.claim].label) + '”', 'claim') +
          cell('The tool says', advice(x.d.answer)) + cell('Time left', timeCell(x), 'time') + cell('Why it is here', whyShort(x) + (typeof c.reply === 'string' ? ' ' + editedTag(c) : '')) +
          cell('', '<a class="open" href="#/support/' + esc(c.id) + '">Review<span class="sr"> ' + name + '</span></a>', 'go') + '</tr>';
      }).join('') + '</tbody></table><p class="hint" role="status">' + plural(rows.length, 'case', 'cases') + ' shown.</p>';
  }

  function supportCaseScreen(c) {
    var d = R.decide(c, now()), back = '<p class="back"><a href="#/support">Back to the support list</a></p>';
    if (!d.inQueue) return back + '<h1>' + esc(c.renter) + '</h1><p class="lead">This case is not waiting for support now. Go back to the list to pick another one.</p><a class="btn primary" href="#/support">Go to the support list</a>';
    if (supportDraft.id !== c.id) { supportDraft = blankSupport(); supportDraft.id = c.id; }
    var can = R.approveState(c, d), a = c.answers;
    var facts = [['Claim', D.CLAIMS[c.claim].label]].concat(R.questionsFor(c).map(function (q) {
      var v = a[q.id];
      if (q.type === 'choice') v = (q.options.filter(function (o) { return o[0] === v; })[0] || [])[1];
      if (q.type === 'date') v = R.showDate(v);
      if (q.type === 'money') v = R.money(v);
      return [q.label, v || 'Not given'];
    }), [['Renter', c.renter], ['Name on the card', c.cardholder || 'Not given'], ['Car', c.car || 'Not given'], ['Booking', c.booking || 'Not given'],
      ['Payment', R.money(c.amount) + ' on ' + R.showDate(c.paymentDate) + ', ' + R.payApp(c)]]);
    var clock = '<div class="clock' + (d.time.urgent ? ' urgent' : '') + '"><strong>' + d.time.text + '</strong><span>' + term('deadline', 'Deadline') + ': ' + R.showDate(c.deadline) + ', ' + R.showTime(c.deadline) + '</span></div>';
    return back + '<h1>' + esc(c.renter) + ', ' + R.money(c.amount) + '</h1>' +
      '<p class="lead">You are the support person. Follow the “What to do” list, check the facts, then send ' + D.OPERATOR + ', the operator, your answer at the bottom.</p>' +
      '<div class="cols"><div>' +
      '<section class="card"><h2>Why it is here</h2>' + whyList(d) + '<p class="tool-says">The tool says: ' + advice(d.answer) + '</p>' + (d.fromSupport ? '' : '<p>' + esc(d.reasons[0]) + '</p>') + '</section>' + helpBox(c, d) +
      (d.support.response ? '<section class="note"><h2>Last answer: ' + RESPONSES[d.support.response.type].label + '</h2>' + (d.support.response.note ? '<blockquote>' + lines(d.support.response.note) + '</blockquote>' : '') + '<p>' + (d.followUp ? 'The operator has not finished. Contact him now. You can also send a new answer below.' : 'Something changed since then, or the operator asked again.') + '</p></section>' : '') +
      supportWarnings(c, d) +
      '<section class="card"><h2>Proof' + (d.strength ? ': ' + d.strength : '') + '</h2>' + proofSummary(d) + supportFiles(c) + '</section>' +
      (d.hasReply ? '<section class="card"><h2>The reply to the bank</h2>' + replyCompare(c) + '</section>' : '') +
      '<section class="card" id="your-answer" tabindex="-1"><h2>Your answer to ' + D.OPERATOR + '</h2><form id="support-form" novalidate><fieldset class="field"><legend>What do you advise?</legend><div class="choices list">' +
      Object.keys(RESPONSES).map(function (k) {
        var off = k === 'approve' && !can.ok;
        return '<label class="choice' + (off ? ' off' : '') + '"><input type="radio" name="type" id="s-' + k + '" value="' + k + '"' + (supportDraft.type === k && !off ? ' checked' : '') + (off ? ' disabled' : '') + ' aria-describedby="s-type-error"> <span><strong>' + RESPONSES[k].label + '</strong><small>' + esc(off ? can.why : RESPONSES[k].help) + '</small></span></label>';
      }).join('') + '</div><p class="error" id="s-type-error" role="alert"></p></fieldset>' +
      '<div class="field"><label for="s-note">Note to ' + D.OPERATOR + '</label><p class="hint" id="s-hint">Use simple words. Say what to do next. You can add a ready note from the list above, then change it.</p><textarea id="s-note" name="note" rows="5" maxlength="900" aria-describedby="s-hint s-error">' + esc(supportDraft.note) + '</textarea><p class="error" id="s-error" role="alert"></p></div>' +
      '<button class="btn primary" type="submit">Send to ' + D.OPERATOR + '</button></form></section></div>' +
      '<aside class="side">' + clock + '<div class="card"><h2>Facts from the operator</h2><dl class="mini">' + facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl></div>' +
      '<button type="button" class="btn wide" data-act="scroll" data-to="your-answer">Go to your answer</button></aside></div>';
  }
  // "What to do": the steps for each reason, and a note that is ready to edit
  function helpBox(c, d) {
    return '<section class="card help"><h2>What to do</h2><p>Tick each step as you go.</p>' + R.supportHelp(c, d).map(function (h) {
      return '<h3>' + esc(h.title) + '</h3>' + h.steps.map(function (s, i) {
        var k = h.topic + i;
        return '<label class="tick"><input type="checkbox" id="w-' + k + '" data-step="' + k + '"' + (supportDraft.steps[k] ? ' checked' : '') + '> <span>' + esc(s) + '</span></label>';
      }).join('') + '<button type="button" class="btn small" id="n-' + h.topic + '" data-act="use-note" data-topic="' + h.topic + '">Use the ready note<span class="sr"> for: ' + esc(h.title) + '</span></button>';
    }).join('') + '<p class="last"><strong>' + esc(D.SUPPORT_LAST_LINE) + '</strong></p></section>';
  }
  function supportFiles(c) {
    var out = [];
    R.proofList(c).forEach(function (id) {
      (c.proof[id].files || []).forEach(function (f) { out.push('<li>' + (safeImage(f.data) ? '<img src="' + esc(f.data) + '" alt="' + esc(D.PROOF[id].label) + '">' : '') + '<span>' + esc(D.PROOF[id].label) + ': ' + esc(f.name) + '</span></li>'); });
    });
    return out.length ? '<ul class="files">' + out.join('') + '</ul>' : '<p class="hint">No files were uploaded. The operator marked these as “Have it”.</p>';
  }

  function sendSupportAnswer(form) {
    var type = (form.querySelector('[name=type]:checked') || {}).value, note = form.elements.note.value.trim(), c = find(route()[1]);
    el('s-type-error').textContent = ''; el('s-error').textContent = '';
    if (!type) { el('s-type-error').textContent = 'Choose what you advise first.'; form.querySelector('[name=type]:not(:disabled)').focus(); return; }
    if (type !== 'approve' && !note) { el('s-error').textContent = 'Add a note, so ' + D.OPERATOR + ' knows what to do.'; el('s-note').focus(); return; }
    // Approving means Mike can send it, so someone must have seen the proof
    if ((type === 'approve' || type === 'advise_fight') && R.decide(c, now()).hasReply && !R.hasFiles(c)) {
      ask({ title: 'No proof files are uploaded', html: '<p>The operator marked proof as “Have it”, but added no files. The reply can be sent only once.</p>' + mustTick('I have seen the proof somewhere else.'), ok: 'Send my answer',
        onOk: function () { log(c, '1Now support', 'Confirmed: I have seen the proof somewhere else.'); finishSupport(c, type, note); } });
      return;
    }
    finishSupport(c, type, note);
  }
  function finishSupport(c, type, note) {
    c.support = { resent: false, help: null, response: { type: type, note: note, at: stamp(), facts: R.factsKey(c), replyText: R.currentReply(c) } };
    c.checks = {};
    // Fresh advice to agree: Mike sees it first, and can still choose to challenge
    if (type === 'advise_accept') c.wantsToFight = false;
    log(c, '1Now support', RESPONSES[type].label + '.' + (note ? ' Note: ' + note : ''));
    supportDraft = blankSupport();
    save(); go('#/support');
    flash('Sent to ' + D.OPERATOR + '. The case is back in the operator\'s list with the next step.' + (R.decide(c, now()).followUp ? ' It stays here too, because 2 days or less are left.' : ''));
  }

  /* ================= HOW IT DECIDES ================= */

  function howScreen() {
    var rules = [
      ['Is the case already closed?', 'Show the result.'],
      ['Did the deadline pass with nothing sent?', '<b>Deadline missed</b>.'],
      ['Was the reply already sent?', 'Waiting for the bank.'],
      ['Is the claim “Not sure”?', 'Find the reason first. The proof depends on it.'],
      ['Did you already refund the renter?', 'All of it, with the receipt: <b>Challenge the claim</b>, so you do not pay twice. All of it, but no receipt: <b>Find proof first</b>. Only part of it: <b>Ask 1Now support</b>.'],
      ['Is the renter right?', '<b>Agree with the renter</b>. This means the car was never provided, they cancelled in time and did not get the money back, or they paid twice for the same thing.'],
      ['Does a person need to look?', '<b>Ask 1Now support</b>. The name on the card is different or unknown, or you agreed there was a problem.'],
      ['Is key proof missing?', '<b>Find proof first</b>. Support looks at it too.'],
      ['None of the above?', '<b>Challenge the claim</b>. You have the key proof.']
    ];
    var assume = [
      ['you have 7 to 21 days and can reply only once with Stripe', 'Stripe\'s public documentation says so'],
      ['Square is stricter: usually 7 days, and the bank\'s decision is final', 'Square\'s public help pages say so. Always use the deadline in your real account'],
      ['a decision takes 60 to 75 days, sometimes up to 3 months', 'Stripe\'s public documentation says so. Square says up to 90 days from the start'],
      ['1Now has the signed agreement, ID check and trip photos', 'its public pages describe them'],
      ['1Now support can see these cases', 'this is a prototype and I don\'t have access to the real system'],
      ['support checks every reply first', 'it can be sent only once'],
      ['a part refund needs a person', 'some of the money may still be owed'],
      ['names are the same if only capitals, spaces or middle names differ', 'people type names in different ways'],
      ['under $100 is a small amount', 'Stripe\'s US fees are $15 for each chargeback and $15 more to challenge it. The $100 limit is my own choice'],
      ['a deadline more than 60 days away may be a typing mistake', 'most deadlines are 21 days or less'],
      ['“2 days left” counts calendar days, but the 24-hour rule counts real hours', 'days are easy to plan with, and the last day needs to be exact']
    ];
    var answers = [['FIGHT', 'You have the key proof. Send your reply and proof to the bank.'], ['ACCEPT', 'The renter is right. The bank already took the money. Agreeing means the renter keeps it. Don\'t send it again.'],
      ['GET_PROOF', 'Something important is missing. Find it before you reply.'], ['ASK_SUPPORT', 'A person should look at this before you decide.']];
    return '<h1>How it works</h1><p class="lead">This page is for anyone who is new here. It explains the hard words, the four answers, and how the tool chooses between them. There is nothing to fill in.</p>' +
      '<section><h2>What happens in a chargeback</h2><ol class="story"><li><strong>The renter asks their bank for the money back.</strong> The bank takes it from you straight away.</li><li><strong>You get one chance to reply.</strong> The deadline is often 7 to 21 days away, and you can send your side only once.</li><li><strong>The bank decides.</strong> It looks at your reply and proof. This can take 2 to 3 months.</li></ol></section>' +
      '<section><h2>Words to know</h2><dl class="words">' + Object.keys(D.WORDS).filter(function (w) { return w !== 'demo date'; }).map(function (w) { return '<div><dt>' + cap(w) + '</dt><dd>' + esc(D.WORDS[w]) + '</dd></div>'; }).join('') + '</dl></section>' +
      '<section><h2>The four answers</h2><ul class="answers">' + answers.map(function (a) { return '<li>' + sign(ANSWERS[a[0]].tone) + '<div><strong>' + ANSWERS[a[0]].big + '</strong><p>' + a[1] + '</p></div></li>'; }).join('') + '</ul></section>' +
      '<section><h2>How the tool chooses</h2><p>It asks these questions from top to bottom. The first “yes” gives the answer. It uses fixed rules, not AI, so the same facts always give the same answer.</p>' +
      '<ol class="rules">' + rules.map(function (r) { return '<li><strong>' + r[0] + '</strong><br>' + r[1] + '</li>'; }).join('') + '</ol><p>You always make the final decision. Support only advises.</p></section>' +
      '<section><h2>How strong is the proof?</h2><ul><li><strong>Strong:</strong> all key proof, plus at least 1 helpful item. A full refund with its receipt also counts as Strong.</li><li><strong>Fair:</strong> all key proof.</li><li><strong>Weak:</strong> any key proof is missing.</li><li><strong>Needs a person to check:</strong> the name on the card is not confirmed.</li></ul><p>Even strong proof can lose. The bank decides.</p></section>' +
      '<section><h2>When does 1Now support step in?</h2><ul><li>2 days or less are left.</li><li>Key proof is missing.</li><li>The answer is <b>Ask 1Now support</b>.</li><li>You ask for help, or you want to challenge when the advice is to agree.</li><li>Support answered, but you have not finished and 2 days or less are left. Then support contacts you.</li><li>Every reply gets a check before you send it.</li></ul>' +
      '<p><strong>Safety rule:</strong> with less than 24 hours left, you can send your reply even if support has not checked it. You should never miss a deadline because of us.</p></section>' +
      '<section class="fold"><details><summary>What I assumed</summary><ul>' + assume.map(function (a) { return '<li>I assumed ' + a[0] + ', because ' + a[1] + '.</li>'; }).join('') + '</ul></details></section>' +
      '<section><h2>What this tool can\'t do</h2><ul><li>Promise that you will win.</li><li>Send anything to a bank, Stripe or Square.</li><li>Prove who used a card.</li><li>Give legal advice.</li></ul></section>' +
      '<div class="row"><a class="btn primary" href="#/">Go to my chargebacks</a></div>';
  }

  /* ================= Buttons ================= */

  function closeCase(c, status, text) { c.status = status; c.closedAt = stamp(); log(c, D.OPERATOR, text); save(); go('#/case/' + c.id); }

  var actions = {
    skip: function () { main.focus(); },
    jump: function (c, t) { var n = el('f-' + t.dataset.field); if (n) { n.focus(); n.scrollIntoView({ block: 'center' }); } },
    day: function () { state.offset++; save(); render(); flash('It is now ' + R.showDate(now()) + '.'); },
    reset: function () {
      ask({ title: 'Reset the demo?', html: '<p>This removes every change and brings back the ' + D.sampleCases(today()).length + ' sample cases. You can\'t undo it.</p>', ok: 'Reset demo',
        onOk: function () {
          state = fresh(); draft = null; supportDraft = blankSupport(); list = blankList(); supportList = blankSupportList(); fileNotes = {};
          save(); state.touched = false;
          try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* message already shown */ }
          go('#/'); flash('The demo is back to the start.');
        } });
    },
    term: function (c, t) {
      var tip = el('tip'), open = t.getAttribute('aria-expanded') === 'true';
      hideTip();
      if (open) return;
      tip.innerHTML = '<strong>' + esc(cap(t.dataset.word)) + '</strong> ' + esc(D.WORDS[t.dataset.word]);
      tip.hidden = false; t.setAttribute('aria-expanded', 'true');
      var b = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      tip.style.left = Math.max(12, Math.min(b.left, document.documentElement.clientWidth - w - 12)) + 'px';
      tip.style.top = (b.bottom + h + 12 < innerHeight ? b.bottom + 8 : Math.max(8, b.top - h - 8)) + 'px';
    },
    scroll: function (c, t) { var n = el(t.dataset.to); if (!n) return; n.scrollIntoView(); n.tabIndex = -1; n.focus({ preventScroll: true }); },
    'hide-how': function () { state.hideHow = true; save(); render(); flash('Hidden. You can always read it under “How it works”.'); },
    view: function (c, t) { list.view = t.dataset.view; render(); el('view-' + list.view).focus({ preventScroll: true }); },
    sort: function (c, t) {
      var o = route()[0] === 'support' ? supportList : list, k = t.dataset.sort;
      if (o.sort === k) o.down = !o.down; else { o.sort = k; o.down = k === 'amount'; }
      render();
    },
    'clear-list': function () { list = Object.assign(blankList(), { view: list.view }); render(); el('q').focus(); },
    'clear-support': function () { supportList = blankSupportList(); render(); el('sq').focus(); },
    example: function () {
      function fill() {
        draft = Object.assign(blankCase(), D.exampleCase(R.dayString(now()), state.nextId));
        state.draft = copyOf(draft); draftBack = false; save(); render(true); draftBack = false;
        flash('Example details added. This is not a real person.');
      }
      if (!state.draft) { fill(); return; }
      ask({ title: 'Replace what you typed?', html: '<p>The example details will replace everything in this form.</p>', ok: 'Use the example', onOk: fill });
    },
    'clear-form': function () {
      ask({ title: 'Clear this form?', html: '<p>This removes everything you typed in this form.</p>', ok: 'Clear this form',
        onOk: function () { state.draft = null; draft = null; draftBack = false; save(); render(true); } });
    },
    delete: function (c) {
      ask({ title: 'Delete this case?', html: '<p>This removes ' + esc(c.renter) + ', ' + R.money(c.amount) + ', and any files you added. You can\'t undo it. It does not change anything at the bank.</p>', ok: 'Delete this case',
        onOk: function () { state.cases.splice(state.cases.indexOf(c), 1); save(); go('#/'); flash('The case was deleted.'); } });
    },
    'use-note': function (c, t) {
      var box = el('s-note'), note = R.supportHelp(c, R.decide(c, now())).filter(function (h) { return h.topic === t.dataset.topic; })[0].note;
      if (box.value.indexOf(note) === -1) box.value = (box.value.trim() ? box.value.trim() + '\n\n' : '') + note;
      supportDraft.note = box.value;
      el('s-error').textContent = ''; box.focus(); box.scrollIntoView({ block: 'center' });
    },
    // Printing is blocked when the page is shown inside another site, so say so
    print: function () {
      if (window.self === window.top) window.print();
      else ask({ title: 'Printing is not available here', html: '<p>The online demo can\'t print. Download the project and open index.html on your computer to print or save as PDF.</p>', ok: 'OK', onOk: function () {} });
    },
    copy: function (c, t) {
      var box = el(t.dataset.from), ok = function () { flash('Copied.'); };
      function old() { box.select(); try { if (document.execCommand('copy')) return ok(); } catch (e) { /* fall through */ } flash('Your browser blocked copying. The text is selected, so press Ctrl+C, or Command+C on a Mac.'); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(ok, old); else old();
    },
    'remove-file': function (c, t) {
      var gone = c.proof[t.dataset.proofId].files.splice(Number(t.dataset.i), 1)[0];
      log(c, D.OPERATOR, 'Removed the file “' + gone.name + '”.'); save(); render(); flash('File removed.');
    },
    rebuild: function (c) { c.reply = null; c.replyBase = null; c.checks = {}; log(c, D.OPERATOR, 'Went back to the reply written from the facts.'); save(); render(); },
    'keep-words': function (c) { c.replyBase = R.draftReply(c); c.checks = {}; log(c, D.OPERATOR, 'Checked the edited reply and kept the words.'); save(); render(); },
    help: function (c) {
      ask({ title: 'Ask 1Now support for help', html: '<div class="field"><label for="d-note">What do you need help with? <span class="opt">(optional)</span></label><textarea id="d-note" rows="3" maxlength="300"></textarea></div>', ok: 'Ask for help',
        onOk: function (f) { var n = f.querySelector('#d-note').value.trim(); c.support.help = { note: n, at: stamp() }; log(c, D.OPERATOR, 'Asked 1Now support for help.' + (n ? ' “' + n + '”' : '')); save(); render(); flash('Sent to 1Now support.'); } });
    },
    resend: function (c) { c.support.resent = true; log(c, D.OPERATOR, 'Sent the case back to 1Now support.'); save(); render(); flash('Sent back to 1Now support.'); },
    'fight-instead': function (c) {
      ask({ title: 'Challenge this instead?', html: '<p>It is your decision. The facts you gave us say the renter is right, or support advised agreeing, so support will look at it with you first.</p><div class="field"><label for="d-note">Why do you want to challenge the claim?</label><textarea id="d-note" rows="3" maxlength="300"></textarea></div>', ok: 'Send to 1Now support',
        onOk: function (f) {
          var n = f.querySelector('#d-note').value.trim(); if (!n) return 'Please write a short reason.';
          c.wantsToFight = true; c.support.help = { note: n, at: stamp() }; log(c, D.OPERATOR, 'Wants to challenge the claim instead of agreeing. “' + n + '”'); save(); render(true); flash('Sent to 1Now support.');
        } });
    },
    'undo-fight': function (c) { c.wantsToFight = false; c.support.help = null; log(c, D.OPERATOR, 'Changed their mind about challenging the claim.'); save(); render(true); },
    accept: function (c) {
      var app = R.payApp(c), d = R.decide(c, now());
      ask({ title: 'Agree with the renter?', html: '<p>' + who('operator') + ' do this in your ' + app + ' account first, by ' + R.showDate(c.deadline) + '. This tool can\'t do it for you.</p><p><strong>' + esc(R.clickToAgree(c)) + '</strong> “Dispute” is the word ' + app + ' uses for a chargeback.</p><ul>' + agreeMeans(c) + '</ul>' + mustTick('I did this in ' + app + ', and I understand it can\'t be undone.'), ok: 'Record that I agreed',
        onOk: function () { c.acceptedBecauseRight = d.toolAnswer === 'ACCEPT'; closeCase(c, 'accepted', 'Agreed with the renter.'); } });
    },
    sent: function (c, t) {
      if (t.getAttribute('aria-disabled')) { flash('Tick every box in the final check first.'); return; }
      var un = R.decide(c, now()).send.unchecked;
      c.status = 'sent'; c.sentAt = stamp(); c.support.help = null;
      log(c, D.OPERATOR, 'Recorded: reply sent to the bank.' + (un ? ' Support had not checked it, because less than 24 hours were left.' : '')); save(); render(true); flash('Recorded. Well done, you sent it on time.');
    },
    'already-sent': function (c) {
      ask({ title: 'When did you send the reply?', html: '<div class="field"><label for="d-date">Date sent</label><input type="date" id="d-date" value="' + R.dayString(now()) + '"></div>' + mustTick('I sent it in ' + R.payApp(c) + ' before the deadline.'), ok: 'Record it',
        onOk: function (f) {
          var v = f.querySelector('#d-date').value, x = R.parse(v);
          if (!x || x > now()) return 'Add a real date that is not in the future.';
          if (R.parse(c.paymentDate) && x < R.parse(c.paymentDate)) return 'That is before the payment date. Please check it.';
          if (x > R.parse(c.deadline)) return 'That is after the deadline, so the bank would not count it.';
          c.status = 'sent'; c.sentAt = v + 'T09:00'; c.support.help = null; log(c, D.OPERATOR, 'Recorded: a reply was already sent on ' + R.showDate(v) + '.'); save(); render(true);
        } });
    },
    'not-sent': function (c) { c.status = 'open'; c.sentAt = null; c.checks = {}; log(c, D.OPERATOR, 'Corrected: the reply was not sent yet.'); save(); render(true); },
    withdrawn: function (c) { c.withdrawnAt = stamp(); log(c, D.OPERATOR, 'The renter says they withdrew the claim.'); save(); render(true); flash('Recorded. This does not close the case yet.'); },
    won: function (c) {
      ask({ title: 'Good news. How much came back?', html: '<div class="field"><label for="d-amount">Amount you got back, in dollars</label><input id="d-amount" inputmode="decimal" value="' + esc(c.amount) + '"></div>', ok: 'Save the result',
        onOk: function (f) {
          var n = R.toAmount(f.querySelector('#d-amount').value);
          if (!(n > 0) || n > c.amount) return 'Add an amount between $0.01 and ' + R.money(c.amount) + '.';
          c.recovered = n; closeCase(c, 'won', 'The bank decided for the operator. ' + R.money(n) + ' came back.');
        } });
    },
    lost: function (c) {
      ask({ title: 'The bank decided for the renter?', html: '<p>This closes the case. You can reopen it if this is a mistake.</p>', ok: 'Save the result', onOk: function () { closeCase(c, 'lost', 'The bank decided for the renter.'); } });
    },
    reopen: function (c) { c.status = c.sentAt ? 'sent' : 'open'; c.closedAt = null; c.recovered = null; log(c, D.OPERATOR, 'Reopened the case.'); save(); render(true); flash('The case is open again.'); },
    'fix-deadline': function (c) {
      var p = c.deadline.split('T');
      ask({ title: 'Correct the deadline', html: '<p>Copy it from the chargeback in ' + R.payApp(c) + '.</p><div class="grid"><div class="field"><label for="d-date">Date</label><input type="date" id="d-date" value="' + esc(p[0]) + '"></div><div class="field"><label for="d-time">Time</label><input type="time" id="d-time" value="' + esc(p[1]) + '"></div></div>', ok: 'Save the deadline',
        onOk: function (f) {
          var v = f.querySelector('#d-date').value + 'T' + (f.querySelector('#d-time').value || '17:00'), x = R.parse(v);
          if (!x) return 'Add a real date.';
          if (x <= now()) return 'That deadline has also passed. Check it in ' + R.payApp(c) + '.';
          var wrong = R.problems(Object.assign({}, c, { deadline: v }), now()).filter(function (p) { return p.field === 'deadline'; })[0];
          if (wrong) return wrong.msg;
          c.deadline = v; log(c, D.OPERATOR, 'Corrected the deadline to ' + R.showDate(v) + '.'); save(); render(true);
        } });
    }
  };

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (!t) {
      hideTip();
      // A click anywhere on a table row opens the case. The Open link does the same for keyboards.
      var row = e.target.closest('tr[data-href]');
      if (row && !e.target.closest('a') && !String(getSelection())) location.hash = row.dataset.href;
      return;
    }
    if (t.dataset.act !== 'term') hideTip();
    if (t.tagName === 'A') e.preventDefault();
    var r = route();
    actions[t.dataset.act](r[1] ? find(r[1]) : null, t);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });
  window.addEventListener('scroll', hideTip, { passive: true });
  window.addEventListener('resize', hideTip);

  // Search and filters: only the table is drawn again, so the cursor stays in the search box
  function filterChanged(t) {
    var v = t.value, k = t.dataset.filter, s = v.split(':');
    if (k === 'q') list.search = v;
    if (k === 'sq') supportList.search = v;
    if (k === 'advice') list.advice = v;
    if (k === 'turn') list.who = v;
    if (k === 'kind') supportList.kind = v;
    if (k === 'order') { list.sort = s[0]; list.down = !!s[1]; }
    if (k === 'sorder') { supportList.sort = s[0]; supportList.down = !!s[1]; }
    el('list').innerHTML = route()[0] === 'support' ? supportTable() : caseTable();
  }

  document.addEventListener('submit', function (e) {
    if (e.target.id === 'details') { e.preventDefault(); saveDetails(e.target); }
    if (e.target.id === 'support-form') { e.preventDefault(); sendSupportAnswer(e.target); }
  });

  document.addEventListener('change', function (e) {
    var t = e.target, r = route(), c = r[1] ? find(r[1]) : null;
    if (t.dataset.filter) { if (t.tagName === 'SELECT') filterChanged(t); }
    else if (t.form && t.form.id === 'details') {
      var form = t.form;  // keep it: drawing the questions again can remove this button from the form
      keepDraft(form);
      if (t.type === 'radio') {
        el('follow').innerHTML = followUp(draft);
        if (el(t.id)) el(t.id).focus();
        if (draftErrors.length) { stillWrong(form); showErrors(form); }
      }
    } else if (t.dataset.step) { supportDraft.steps[t.dataset.step] = t.checked; }
    else if (t.dataset.proof) { setProof(c, t.dataset.proof, t.value === '1'); save(); render(); }
    else if (t.dataset.upload && t.files.length) upload(c, t.dataset.upload, t.files);
    else if (t.dataset.check) { c.checks[t.dataset.check] = t.checked; save(); el('send').innerHTML = sendBox(c, R.decide(c, now())); el(t.id).focus(); }
    else if (t.id === 'reply') { log(c, D.OPERATOR, 'Edited the reply.'); save(); }
    else if (t.form && t.form.id === 'support-form' && t.name === 'type') { supportDraft.type = t.value; el('s-type-error').textContent = ''; el('s-error').textContent = ''; }
  });

  document.addEventListener('input', function (e) {
    var t = e.target, r = route(), c = r[1] ? find(r[1]) : null;
    if (t.dataset.filter) { if (t.tagName === 'INPUT') filterChanged(t); return; }
    if (t.form && t.form.id === 'details') {
      if (t.type !== 'radio') { keepDraft(t.form); if (draftErrors.length) { stillWrong(t.form); showErrors(t.form); } }
      return;
    }
    if (t.id === 'reply') {
      var base = R.draftReply(c);
      if (typeof c.reply !== 'string') c.replyBase = base;
      c.reply = t.value === base ? null : t.value;
      c.checks = {};
      save(); refreshAroundReply(c);
    } else if (t.id === 's-note') supportDraft.note = t.value;
  });

  window.addEventListener('hashchange', function () {
    if (dialog.open) dialog.close();
    if (route()[2] !== '1' && route()[0] !== 'new') draft = null;
    render(true);
  });

  load();
  try { render(false); }
  catch (e) { state = fresh(); startedAgain(); location.hash = '#/'; render(false); }
})();
