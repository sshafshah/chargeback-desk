/* rules.js
   Every decision the tool makes. No screen code lives here.
   The same case and the same time always give the same answer. */

var Rules = (function () {
  'use strict';

  var HOUR = 60 * 60 * 1000;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* ================= Dates and money ================= */

  // Reads "2026-01-31" or "2026-01-31T17:00" as local time. Returns null if it is not a real date.
  function parse(s) {
    var m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
    return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayString(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayNumber(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / (24 * HOUR)); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes()); }

  function showDate(s) {
    var d = s instanceof Date ? s : parse(s);
    return d ? MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : '';
  }
  function showTime(s) {
    var d = s instanceof Date ? s : parse(s);
    if (!d) return '';
    var h = d.getHours();
    return ((h % 12) || 12) + ':' + pad(d.getMinutes()) + (h < 12 ? ' AM' : ' PM');
  }

  function toAmount(v) {
    if (typeof v === 'number') return v;
    var s = String(v == null ? '' : v).trim().replace(/^(-?)\$\s*/, '$1');
    // Commas only between thousands, so "600,50" is a mistake and never becomes 60050
    return /^-?(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(s) ? Number(s.replace(/,/g, '')) : NaN;
  }
  function money(v) {
    var n = toAmount(v);
    if (!isFinite(n)) return '';
    var parts = n.toFixed(2).split('.');
    var whole = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return '$' + whole + (parts[1] === '00' ? '' : '.' + parts[1]);
  }

  function payApp(c) { return c.processor === 'square' ? 'Square' : 'Stripe'; }

  /* ================= Time left ================= */

  function timeLeft(c, now) {
    var due = parse(c.deadline);
    if (!due) return { known: false, passed: false, hours: null, days: null, urgent: false, lastDay: false, text: 'No deadline' };
    var hours = (due - now) / HOUR;
    var days = dayNumber(due) - dayNumber(now);
    var passed = hours <= 0;
    var text;
    if (passed) text = 'Deadline passed';
    else if (hours < 1) text = 'Less than 1 hour left';
    else if (hours < 24) { var h = Math.floor(hours); text = h + (h === 1 ? ' hour left' : ' hours left'); }
    else text = days + (days === 1 ? ' day left' : ' days left');
    return {
      known: true, passed: passed, hours: hours, days: days, text: text,
      urgent: !passed && days <= 2,       // 2 days or less goes to support as urgent
      lastDay: !passed && hours < 24      // under 24 hours: Mike may send without a support check
    };
  }

  /* ================= Checking what was typed in ================= */

  var NUMBER_HELP = 'Use numbers only, with 2 decimals at most, like 600 or 600.50.';
  // More than 5 years away from the demo date is a typing mistake
  function oddYear(d, now) { return Math.abs(d.getFullYear() - now.getFullYear()) > 5; }

  // Can this file be added as proof? Returns a message, or '' when it is fine.
  function fileProblem(f) {
    var pdf = isPdf(f), image = /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name);
    if (!pdf && !image) return f.name + ' was not added. Use a picture or a PDF.';
    if (!f.size) return f.name + ' was not added. The file is empty.';
    if (f.size > Data.MAX_FILE_MB * 1024 * 1024) return f.name + ' was not added. It is too big. Use a file under ' + Data.MAX_FILE_MB + ' MB.';
    return '';
  }
  function isPdf(f) { return f.type === 'application/pdf' || (!f.type && /\.pdf$/i.test(f.name)); }

  // Which follow-up questions apply right now
  function questionsFor(c) {
    var a = c.answers || {};
    return (Data.QUESTIONS[c.claim] || []).filter(function (q) {
      return !q.showIf || a[q.showIf[0]] === q.showIf[1];
    });
  }

  // Returns a list of { field, msg }. An empty list means everything is fine.
  function problems(c, now) {
    var out = [];
    function add(field, msg) { out.push({ field: field, msg: msg }); }
    var paid = parse(c.paymentDate), due = parse(c.deadline), amount = toAmount(c.amount);
    var start = parse(c.tripStart), end = parse(c.tripEnd), a = c.answers || {};

    if (!String(c.renter || '').trim()) add('renter', "Add the renter's name.");
    if (String(c.amount == null ? '' : c.amount).trim() === '') add('amount', 'Add the amount that was taken.');
    else if (!isFinite(amount)) add('amount', NUMBER_HELP);
    else if (amount <= 0) add('amount', 'The amount must be more than $0.');
    else if (amount > Data.MAX_AMOUNT) add('amount', 'This amount looks too high. Please check it.');
    if (!paid) add('paymentDate', 'Add the date the renter paid.');
    else if (paid > now) add('paymentDate', 'The payment date is in the future. Please check it.');
    else if (oddYear(paid, now)) add('paymentDate', 'Please check the year.');
    if (!due) add('deadline', 'Add the reply deadline. You can find it in your Stripe or Square account.');
    else if (paid && due < paid) add('deadline', 'The deadline is before the payment date. Please check both dates.');
    else if (oddYear(due, now)) add('deadline', 'Please check the year.');
    if (start && oddYear(start, now)) add('tripStart', 'Please check the year.');
    if (end && oddYear(end, now)) add('tripEnd', 'Please check the year.');
    if (start && end && end < start) add('tripEnd', 'The trip ends before it starts. Please check both dates.');
    if (c.processor !== 'stripe' && c.processor !== 'square') add('processor', 'Choose Stripe or Square.');
    if (!Data.CLAIMS[c.claim]) add('claim', 'Choose what the renter claims.');

    questionsFor(c).forEach(function (q) {
      var v = a[q.id];
      if (q.type === 'choice') {
        if (!q.options.some(function (o) { return o[0] === v; })) add(q.id, 'Please answer: ' + q.label);
      } else if (q.type === 'money') {
        if (String(v == null ? '' : v).trim() === '') add(q.id, 'Add the amount you refunded.');
        else if (!isFinite(toAmount(v))) add(q.id, NUMBER_HELP);
        else if (toAmount(v) <= 0) add(q.id, 'The amount must be more than $0.');
      } else if (q.type === 'date' && (!q.optional || v)) {
        var d = parse(v);
        if (!d) add(q.id, 'Add this date: ' + q.label);
        else if (d > now) add(q.id, 'This date is in the future. Please check it.');
        else if (q.id === 'refundDate' && paid && d < paid) add(q.id, 'The refund is before the payment. Please check both dates.');
        else if (q.id === 'cancelDate' && paid && d < paid) add(q.id, 'The cancellation is before the payment. Please check both dates.');
      }
    });
    // Facts that can't both be true
    if (a.refunded === 'yes' && toAmount(a.refundAmount) > amount && amount > 0) {
      add('refundAmount', 'The refund is bigger than the payment. Please check both amounts.');
    }
    if (c.claim === 'no_car' && a.gotCar === 'yes' && start && start > now) {
      add('tripStart', "You said the renter got the car, but the trip hasn't started. Please check the trip start date.");
    }
    return out;
  }

  // Things that may be right, but are worth asking about before saving. They never block Mike.
  function doubleChecks(c, others, now) {
    var out = [], due = parse(c.deadline), booking = plain(c.booking);
    if (due && due <= now) {
      out.push({ kind: 'date', msg: 'The deadline you typed, ' + showDate(due) + ' at ' + showTime(due) + ', has already passed.' });
    } else if (due && due - now > 60 * 24 * HOUR) {
      out.push({ kind: 'date', msg: 'The deadline you typed, ' + showDate(due) + ', is more than 60 days away. Most deadlines are much sooner.' });
    }
    if (booking && others.some(function (o) { return o.id !== c.id && plain(o.booking) === booking && !decide(o, now).closed; })) {
      out.push({ kind: 'booking', msg: 'You already have an open case for booking ' + clean(c.booking) + '. That is fine if this is a different payment.' });
    }
    return out;
  }

  /* ================= Names ================= */

  function plain(s) { return clean(s).toLowerCase().replace(/\s/g, ''); }
  // Ignores capitals, spaces, accents, dots, middle names, and endings like "Jr"
  function nameParts(s) {
    return clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.,'\u2019]/g, '').replace(/-/g, ' ')
      .split(' ').filter(function (w) { return w && !/^(jr|sr|ii|iii|iv)$/.test(w); });
  }
  function namesDiffer(c) {
    var a = nameParts(c.renter), b = nameParts(c.cardholder);
    if (!a.length || !b.length || a.join('') === b.join('')) return false;
    return a[0] !== b[0] || a[a.length - 1] !== b[b.length - 1];
  }
  // True when a person must check whose card it is
  function nameProblem(c) {
    return c.claim !== 'not_sure' && !isFullRefund(c) && (namesDiffer(c) || (c.claim === 'not_me' && (c.answers || {}).nameMatch !== 'yes'));
  }

  /* ================= Proof ================= */

  function has(c, id) { return !!(c.proof && c.proof[id] && c.proof[id].have === true); }

  function isRefunded(c) { return c.claim !== 'not_sure' && (c.answers || {}).refunded === 'yes'; }
  function isPartRefund(c) { return isRefunded(c) && toAmount(c.answers.refundAmount) < toAmount(c.amount); }
  function isFullRefund(c) { return isRefunded(c) && !isPartRefund(c); }

  function proofPlan(c) {
    var plan = Data.PROOF_FOR_CLAIM[c.claim] || Data.PROOF_FOR_CLAIM.not_sure;
    if (isFullRefund(c)) return Data.PROOF_FOR_CLAIM.refunded;
    if (isPartRefund(c)) return { key: [['refund_receipt']].concat(plan.key), helpful: plan.helpful };
    return plan;
  }

  function proofState(c) {
    var plan = proofPlan(c), missingKey = [], haveIds = [];
    plan.key.forEach(function (group) {
      var got = group.filter(function (id) { return has(c, id); });
      if (got.length) haveIds = haveIds.concat(got); else missingKey.push(group);
    });
    var haveHelpful = plan.helpful.filter(function (id) { return has(c, id); });
    var strength = null;
    if (plan.key.length) {
      if (nameProblem(c)) strength = 'Needs a person to check';
      else if (missingKey.length) strength = 'Weak';
      else if (haveHelpful.length || isFullRefund(c)) strength = 'Strong';
      else strength = 'Fair';
    }
    return {
      strength: strength,
      missingKey: missingKey,
      missingKeyNames: missingKey.map(groupName),
      missingHelpful: plan.helpful.filter(function (id) { return !has(c, id); }),
      haveIds: haveIds.concat(haveHelpful)
    };
  }
  function groupName(group) {
    return group.map(function (id, i) {
      var s = Data.PROOF[id].label;
      return i ? s.charAt(0).toLowerCase() + s.slice(1) : s;
    }).join(' or ');
  }

  /* ================= THE DECISION =================
     Checked from top to bottom. The first rule that fits wins. */

  function ruleAnswer(c, now) {
    var t = timeLeft(c, now), a = c.answers || {}, app = payApp(c), p = proofState(c);
    // topic = which "What to do" help 1Now support sees
    function is(answer, rule, reasons, topic) { return { answer: answer, rule: rule, reasons: reasons, topic: topic }; }

    // Rule 1: already closed
    if (c.status === 'won') return is('WON', 1, ['You got back ' + money(c.recovered) + ' of ' + money(c.amount) + '.']);
    if (c.status === 'lost') return is('LOST', 1, ['The bank decided for the renter. ' + money(c.amount) + ' was not recovered.']);
    if (c.status === 'accepted') {
      return is('ACCEPTED', 1, [c.acceptedBecauseRight
        ? 'You agreed because the renter was right.'
        : 'You chose to agree with the renter.', 'The renter keeps the ' + money(c.amount) + ". Don't send it again."]);
    }

    // Rule 3 is checked with rule 2, because rule 2 only applies when nothing was sent
    if (c.status === 'sent') {
      return is('WAITING', 3, ['Your reply was sent on ' + showDate(c.sentAt) + '. The bank is looking at it now.',
        "You can't add more proof now."]);
    }

    // Details that make a decision impossible
    var bad = problems(c, now);
    if (bad.length) return is('FIX_DETAILS', 0, [bad[0].msg, "The tool can't give a safe answer until this is fixed."]);

    // Rule 2: too late, nothing sent
    if (t.passed) {
      return is('MISSED', 2, ['The deadline was ' + showDate(c.deadline) + ' at ' + showTime(c.deadline) + ', and no reply was recorded.',
        'When no reply arrives in time, the renter wins automatically.']);
    }

    // Rule 4: we don't know the claim
    if (c.claim === 'not_sure') {
      return is('FIND_REASON', 4, ['The right proof depends on what the renter claimed.',
        'Open the chargeback in ' + app + ' and read the reason there first.']);
    }

    // Rule 5: already refunded. Checked before "the renter is right", so Mike never pays twice
    if (isFullRefund(c)) {
      return has(c, 'refund_receipt')
        ? is('FIGHT', 5, ['You already refunded ' + money(a.refundAmount) + ' and you have the receipt.', 'Challenge this so you do not pay twice.'])
        : is('GET_PROOF', 5, ['You already refunded ' + money(a.refundAmount) + ', but the refund receipt is missing.',
          'Find it before you reply, so you do not pay twice.'], 'proof');
    }
    if (isPartRefund(c)) {
      return is('ASK_SUPPORT', 5, ['You refunded ' + money(a.refundAmount) + ' of ' + money(c.amount) + '.',
        'Only part of the money went back, so a person should check what is still owed.'], 'part_refund');
    }

    // Rule 6: the renter is right
    var meaning = "The renter is right. The bank already took the money. Agreeing means the renter keeps it. Don't send it again.";
    if (c.claim === 'no_car' && a.gotCar === 'no') return is('ACCEPT', 6, ['You told us the renter never got the car.', meaning]);
    if (c.claim === 'cancelled' && a.cancelledInTime === 'yes') return is('ACCEPT', 6, ['They cancelled in time, and you had not sent the money back.', meaning]);
    if (c.claim === 'twice' && a.sameThing === 'yes') return is('ACCEPT', 6, ['Both payments were for the same thing.', meaning]);

    // Rule 7: a person should look at this
    if (nameProblem(c)) {
      return is('ASK_SUPPORT', 7, [namesDiffer(c)
        ? 'The name on the card, ' + clean(c.cardholder) + ', is not the name of the renter, ' + clean(c.renter) + '.'
        : a.nameMatch === 'no' ? 'The name on the card is not the name of the renter.'
        : "We don't know if the name on the card matches the renter.",
        'The card may be stolen, so a person should look at this before you reply.'], 'names');
    }
    if (c.claim === 'not_described' && a.agreedProblem === 'yes') {
      return is('ASK_SUPPORT', 7, ['You agreed there was a problem with the car.',
        'That makes this harder to challenge. Support can help you choose.'], 'agreed');
    }

    // Rule 8: key proof missing
    if (p.missingKey.length) {
      return is('GET_PROOF', 8, ['Key proof is missing: ' + p.missingKeyNames.join('; ') + '.',
        'You can reply only once, so find it before you send anything.'], 'proof');
    }

    // Rule 9
    return is('FIGHT', 9, ['You have all the key proof for this claim.', disclosures(c).length
      ? 'But one fact may help the renter. Explain it honestly in your reply.'
      : "The facts you gave us don't support the renter's claim."]);
  }

  /* ================= Support =================
     An answer from support counts only while the facts stay the same.
     An approved reply counts only while the words stay the same. */

  function factsKey(c) {
    var haves = Object.keys(Data.PROOF).filter(function (id) { return has(c, id); });
    return JSON.stringify([c.renter, c.cardholder, c.car, c.booking, c.tripStart, c.tripEnd, String(toAmount(c.amount)),
      c.paymentDate, c.claim, c.answers || {}, haves]);
  }

  function supportView(c) {
    var s = c.support || {}, r = s.response || null;
    var sameFacts = !!r && r.facts === factsKey(c);
    var sameWords = !!r && r.replyText === currentReply(c);
    return {
      response: r, resent: !!s.resent, help: s.help || null,
      adviceStands: sameFacts && !s.resent,
      cleared: sameFacts && sameWords && !s.resent && (r.type === 'approve' || r.type === 'advise_fight')
    };
  }

  // The full picture for one case at one moment. Screens should only use this.
  function decide(c, now) {
    var base = ruleAnswer(c, now), t = timeLeft(c, now), p = proofState(c), s = supportView(c);
    var open = ['FIX_DETAILS', 'FIND_REASON', 'ACCEPT', 'ASK_SUPPORT', 'GET_PROOF', 'FIGHT'].indexOf(base.answer) !== -1;
    var d = {
      toolAnswer: base.answer, answer: base.answer, rule: base.rule, reasons: base.reasons, fromSupport: false,
      open: open, closed: ['WON', 'LOST', 'ACCEPTED', 'MISSED'].indexOf(base.answer) !== -1,
      time: t, proof: p, strength: p.strength, support: s
    };

    // Support's advice becomes the answer Mike sees. He still makes the final decision.
    var decidable = open && base.answer !== 'FIX_DETAILS' && base.answer !== 'FIND_REASON';
    if (decidable && s.adviceStands) {
      var type = s.response.type;
      if (type === 'advise_fight' || type === 'approve') d.answer = 'FIGHT';
      if (type === 'advise_accept' && !c.wantsToFight) d.answer = 'ACCEPT';
      if (d.answer !== base.answer) {
        d.fromSupport = true;
        d.reasons = ['1Now support looked at your case and advises this. Read their note below.', 'You still make the final decision.'];
      }
    }
    d.hasReply = decidable && (d.answer !== 'ACCEPT' || !!c.wantsToFight);
    d.gaps = d.hasReply ? countGaps(currentReply(c)) : 0;

    // Why is this case with support?
    var why = [];
    if (open) {
      if (t.urgent) why.push({ kind: 'urgent', topic: 'urgent', text: t.lastDay ? 'Less than 24 hours left' : '2 days or less left' });
      var disagrees = c.wantsToFight && (base.answer === 'ACCEPT' || d.answer === 'ACCEPT' || (s.response && s.response.type === 'advise_accept'));
      if (disagrees) why.push({ kind: 'difficult', topic: 'disagree', text: 'The advice was to agree with the renter, but the operator wants to challenge' + (s.help && s.help.note ? ': "' + s.help.note + '"' : '') });
      else if (s.help) why.push({ kind: 'difficult', topic: 'help', text: 'The operator asked for help' + (s.help.note ? ': "' + s.help.note + '"' : '') });
      if (base.answer === 'ASK_SUPPORT' || base.answer === 'GET_PROOF') why.push({ kind: 'difficult', topic: base.topic, text: base.answer === 'GET_PROOF' ? 'Key proof missing: ' + p.missingKeyNames.join('; ') : base.reasons[0].replace(/^You /, 'The operator ') });
      if (d.hasReply && d.gaps === 0 && d.answer === 'FIGHT') why.push({ kind: 'check', topic: 'check', text: 'The reply needs a check before it is sent' });
    }
    var r = s.response, waiting = why.length > 0;
    if (r && !s.resent && !s.help) {
      if (r.type === 'changes' || r.type === 'advise_accept') waiting = false;  // Mike's turn until he sends it back
      else waiting = waiting && !s.cleared;                                     // edited after approval: check again
    }
    // Support already answered, but Mike has not finished and time is short: show the case again
    d.followUp = open && !!r && !waiting && t.urgent;
    if (d.followUp) {
      why = [{ kind: 'follow', topic: 'urgent', text: 'Waiting for the operator: contact him' }, { kind: 'urgent', topic: 'urgent', text: t.text }];
    }
    d.why = why;
    d.withSupport = waiting;                    // support must answer
    d.inQueue = waiting || d.followUp;          // support should see it
    d.priority = why.some(function (w) { return w.kind === 'urgent'; }) ? 'urgent'
      : why.some(function (w) { return w.kind === 'difficult'; }) ? 'difficult' : 'normal';

    d.send = sendState(c, d);
    return d;
  }

  // May Mike send the reply now?
  function sendState(c, d) {
    if (!d.hasReply) return { ok: false, unchecked: false, why: 'There is no reply to send for this answer.' };
    var text = currentReply(c);
    if (!text.trim()) return { ok: false, unchecked: false, why: 'The reply is empty.' };
    if (d.gaps) return { ok: false, unchecked: false, why: 'Fill in every [ADD THIS] in the reply first.' };
    if (replyIsStale(c)) return { ok: false, unchecked: false, why: 'Your facts or proof changed after you edited the reply. Choose which words to keep first.' };
    if (d.support.cleared) return { ok: true, unchecked: false, why: '1Now support has checked this reply.' };
    if (d.time.lastDay) return { ok: true, unchecked: true, why: 'Less than 24 hours left. You can send this now, even though support has not checked it.' };
    if (d.support.response && !d.withSupport) return { ok: false, unchecked: false, why: "Read support's note, make your changes, then send it back to them." };
    return { ok: false, unchecked: false, why: 'Wait for 1Now support to check the reply. You can send it only once.' };
  }

  // Can support press "Approve the reply"?
  function approveState(c, d) {
    if (!d.hasReply) return { ok: false, why: 'There is no reply to approve for this case.' };
    if (d.gaps || !currentReply(c).trim()) return { ok: false, why: 'The reply still has gaps. Ask for changes.' };
    if (replyIsStale(c)) return { ok: false, why: 'The facts changed after the operator edited this reply. Ask for changes.' };
    if (d.answer === 'FIGHT' || c.wantsToFight) return { ok: true, why: '' };
    return { ok: false, why: 'The tool does not say "Challenge" yet. If you think he should send it, choose "Advise challenging anyway".' };
  }

  var ORDER = { urgent: 0, difficult: 1, normal: 2 };
  function supportQueue(cases, now) {
    return cases.map(function (c) { return { c: c, d: decide(c, now) }; })
      .filter(function (x) { return x.d.inQueue; })
      .sort(function (x, y) {
        return ORDER[x.d.priority] - ORDER[y.d.priority] || (x.d.time.hours || 0) - (y.d.time.hours || 0);
      });
  }

  // "What to do" for support: one block for each reason, with a note that is ready to edit
  function supportHelp(c, d) {
    var a = c.answers || {}, seen = [];
    var facts = { renter: clean(c.renter), amount: money(c.amount), refund: money(a.refundAmount),
      missing: d.proof.missingKeyNames.join('; '), deadline: showDate(c.deadline) + ', ' + showTime(c.deadline) };
    function fill(s) { return s.replace(/\{(\w+)\}/g, function (m, k) { return facts[k]; }); }
    d.why.forEach(function (w) { if (seen.indexOf(w.topic) === -1) seen.push(w.topic); });
    return seen.map(function (topic) {
      var h = Data.SUPPORT_HELP[topic];
      return { topic: topic, title: h.title, steps: h.steps.map(fill), note: fill(h.note) };
    });
  }

  // True when at least one piece of proof used in the reply has a file
  function hasFiles(c) { return proofList(c).some(function (id) { return (c.proof[id].files || []).length > 0; }); }

  /* ================= The reply to the bank =================
     Uses only facts typed in and proof marked "Have it". A missing fact becomes [ADD THIS: ...]. */

  function gap(what) { return '[ADD THIS: ' + what + ']'; }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function endDot(s) { return /[.!?\]]$/.test(s) ? s : s + '.'; }

  function timeline(c) {
    var a = c.answers || {}, out = [];
    function add(date, order, text) { if (parse(date)) out.push({ date: date, order: order, text: text }); }
    var name = clean(c.renter) || gap('renter name');
    add(c.paymentDate, 1, c.claim === 'damage' ? 'I charged ' + name + ' ' + money(c.amount) + ' for damage.' : name + ' paid ' + money(c.amount) + '.');
    if (parse(c.tripStart) && parse(c.tripEnd)) add(c.tripStart, 2, (c.claim === 'cancelled' ? 'Booked start date' : 'Rental start date') + ' (end date: ' + showDate(c.tripEnd) + ').');
    if (c.claim === 'cancelled') add(a.cancelDate, 3, 'The renter cancelled.');
    if (isRefunded(c)) add(a.refundDate, 4, 'I refunded ' + money(a.refundAmount) + '.');
    return out.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : x.order - y.order; });
  }

  // Facts that don't help Mike, but must not be hidden from the bank
  function disclosures(c) {
    var a = c.answers || {}, out = [];
    if (c.claim === 'not_described' && a.reportedDuring === 'yes') out.push('The renter reported a problem during the trip.');
    if (c.claim === 'not_described' && a.agreedProblem === 'yes') out.push('I agreed there was a problem with the car.');
    if (c.claim === 'damage' && a.sentBill === 'no') out.push('I did not send the bill and photos before charging.');
    return out;
  }

  function whyWrong(c) {
    var a = c.answers || {}, out = [], ids = proofList(c);
    // "See proof 1 and 3." Only points to proof marked "Have it".
    function see(list) {
      var nums = list.map(function (id) { return ids.indexOf(id) + 1; }).filter(function (n) { return n > 0; })
        .sort(function (x, y) { return x - y; });
      if (nums.length) out.push('See proof ' + (nums.length > 1 ? nums.slice(0, -1).join(', ') + ' and ' : '') + nums[nums.length - 1] + '.');
    }
    var tell = disclosures(c);
    if (isFullRefund(c)) {
      out.push('I already sent the full amount back, so this payment should not be returned a second time.');
      see(['refund_receipt']);
      return out.concat(tell);
    }
    if (isPartRefund(c)) {
      out.push(gap('why the rest of the money is not owed'));
      see(['refund_receipt']);
    }
    out = out.concat(tell);
    if (tell.length) out.push(gap(c.claim === 'damage' ? 'why, and when you told the renter' : 'what you did about the problem'));
    if (c.claim === 'not_me') {
      if (a.nameMatch === 'yes' && !namesDiffer(c)) out.push('The cardholder name matches the renter on this booking.');
      else out.push(gap('why this payment was allowed on this card'));
      see(['agreement', 'id_check', 'earlier_bookings']);
    } else if (c.claim === 'no_car') {
      if (a.gotCar === 'yes') out.push('The renter did get the car.');
      else out.push(gap('why you think the renter is wrong'));
      see(['pickup_photos', 'mileage', 'return_photos']);
    } else if (c.claim === 'cancelled') {
      if (a.cancelledInTime === 'no') {
        if (!parse(a.cancelDate)) out.push(gap('the date they cancelled, or that they never cancelled'));
        out.push(isPartRefund(c) ? 'The renter did not cancel in time under my cancellation rules.' : 'No refund was due under my cancellation rules.');
      } else if (!isPartRefund(c)) out.push(gap('why you think the renter is wrong'));
      see(['cancel_rules', 'cancel_record']);
    } else if (c.claim === 'not_described') {
      if (a.agreedProblem !== 'yes') out.push('I do not agree that the car was different from the listing.');
      see(['listing', 'pickup_photos']);
      if (a.reportedDuring === 'no') out.push('The renter did not report a problem during the trip.');
    } else if (c.claim === 'twice') {
      if (a.sameThing === 'no') {
        out.push('The two payments were for different things.');
        out.push('First payment: ' + endDot(clean(a.payment1For) || gap('what it was for')));
        out.push('Second payment: ' + endDot(clean(a.payment2For) || gap('what it was for')));
      } else out.push(gap('why you think the renter is wrong'));
      see(['receipts_both', 'payment_note', 'booking_records']);
    } else if (c.claim === 'damage') {
      out.push('The charge was for this damage: ' + endDot(clean(a.damageNote) || gap('what was damaged')));
      see(['agreement_damage', 'before_photos', 'after_photos', 'repair_bill']);
      if (a.sentBill === 'yes') out.push('I sent the renter the bill and photos before charging.');
      if (a.sentBill === 'yes') see(['bill_message']);
    }
    return out;
  }

  function proofList(c) { return proofState(c).haveIds; }

  function draftReply(c) {
    var ids = proofList(c), lines = [];
    lines.push('Hello,');
    lines.push('');
    lines.push('I am replying about the ' + (money(c.amount) || gap('amount')) + ' payment from ' + (clean(c.renter) || gap('renter name')) +
      ' for booking ' + (clean(c.booking) || gap('booking number')) + ' (' + (clean(c.car) || gap('car')) + ').');
    lines.push('');
    lines.push('What happened:');
    if (!parse(c.paymentDate)) lines.push('- ' + gap('payment date'));
    timeline(c).forEach(function (e) { lines.push('- ' + showDate(e.date) + ': ' + e.text); });
    if (!parse(c.tripStart) || !parse(c.tripEnd)) lines.push('- ' + gap('trip start and end dates'));
    lines.push('');
    lines.push('The renter says they ' + ((Data.CLAIMS[c.claim] || {}).says || gap('what the renter claims')).replace(/^was /, 'were ').replace(/^does /, 'do ') + '.');
    lines.push(whyWrong(c).join(' '));
    lines.push('');
    lines.push('Proof attached:');
    if (ids.length) ids.forEach(function (id, i) { lines.push((i + 1) + '. ' + Data.PROOF[id].reply); });
    else lines.push(gap('at least one piece of proof'));
    lines.push('');
    lines.push('Please review this proof. Thank you.');
    return lines.join('\n');
  }

  function currentReply(c) { return typeof c.reply === 'string' ? c.reply : draftReply(c); }
  // Mike edited the reply, and later changed the facts or proof
  function replyIsStale(c) { return typeof c.reply === 'string' && c.replyBase !== draftReply(c); }
  // Does an edited reply still agree with the facts? Returns plain warnings. They never block Mike.
  function replyChecks(c) {
    if (typeof c.reply !== 'string') return [];
    var text = c.reply, first = draftReply(c), out = [];
    function count(where, what) { return what ? plain(where).split(plain(what)).length - 1 : 0; }
    function amounts(s) { return (s.match(/\$\s?\d[\d,]*(?:\.\d+)?/g) || []).map(function (x) { x = x.replace(/,+$/, ''); return money(x) || x; }); }
    function codes(s) { return s.match(/\b[A-Za-z]{1,5}-?\d{3,}\b/g) || []; }
    function extra(find) {
      var known = find(first);
      return find(text).filter(function (x, i, all) { return x && known.indexOf(x) === -1 && all.indexOf(x) === i; });
    }
    var amount = money(c.amount), newAmounts = extra(amounts), newCodes = extra(codes);
    if (newAmounts.length) out.push('The reply says ' + newAmounts.join(' and ') + ', but the payment in your facts is ' + amount + '.');
    else if (amounts(text).indexOf(amount) === -1) out.push('The reply no longer says the amount in your facts, ' + amount + '.');
    if (clean(c.booking) && !count(text, c.booking)) out.push('The reply no longer says the booking number in your facts, ' + clean(c.booking) + '.');
    if (newCodes.length) out.push('The reply says ' + newCodes.join(' and ') + ', which is not in your facts.');
    if (count(text, c.renter) < count(first, c.renter)) out.push('The renter name in your facts, ' + clean(c.renter) + ', was changed or removed in the reply.');
    disclosures(c).forEach(function (s) {
      if (!count(text, s)) out.push('This sentence was changed or removed: "' + s + '" Make sure the reply still says it honestly.');
    });
    return out;
  }

  function countGaps(text) { return (String(text).match(/\[\s*ADD THIS/gi) || []).length; }
  function countWords(text) { return String(text).split(/\s+/).filter(function (w) { return /[A-Za-z0-9]/.test(w); }).length; }

  function renterMessage(c, d) {
    var first = clean(c.renter).split(' ')[0] || 'there';
    var about = 'the ' + money(c.amount) + ' payment' + (clean(c.booking) ? ' for booking ' + clean(c.booking) : '');
    if (d.answer === 'ACCEPT' || d.answer === 'ACCEPTED') {
      return 'Hi ' + first + ',\n\nThank you for raising this. I looked at ' + about + ', and I agree with you. ' +
        "Your bank is handling the money, so I won't send it separately.\n\nI'm sorry for the trouble.";
    }
    return 'Hi ' + first + ',\n\nI saw that you asked your bank about ' + about + ". I'm sorry if something went wrong. " +
      "Could you tell me what happened? I'd like to understand and help if I can.\n\nThank you.";
  }

  /* ================= Who does what, by when ================= */

  function planDates(c, now) {
    var due = parse(c.deadline);
    if (!due) return { mike: 'today', support: 'today', send: 'before the deadline' };
    function before(n) {
      var d = addDays(due, -n);
      return dayNumber(d) <= dayNumber(now) ? 'today' : 'by ' + showDate(d);
    }
    return { mike: before(2), support: before(1), send: 'by ' + showDate(due) + ', ' + showTime(due) };
  }

  function decisionTime(c) {
    return c.processor === 'square'
      ? 'up to 90 days from when the chargeback started'
      : 'usually 60 to 75 days, sometimes up to 3 months';
  }

  // What to click in the real account. "Dispute" is the word Stripe and Square use for a chargeback.
  function clickToAgree(c) {
    return c.processor === 'square'
      ? 'Open the dispute in Square. When it asks if you want to challenge it, choose "No".'
      : 'Open the dispute in Stripe and click "Accept dispute".';
  }
  function clickToChallenge(c) {
    return c.processor === 'square'
      ? 'Open the dispute in Square. When it asks if you want to challenge it, choose "Yes".'
      : 'Open the dispute in Stripe and click "Respond to dispute".';
  }

  // Each step: { who: 'operator' | 'support' | 'bank', text, by, done }
  function todo(c, now) {
    var d = decide(c, now), by = planDates(c, now), app = payApp(c), out = [], r = d.support.response;
    function add(who, text, when, done) { out.push({ who: who, text: text, by: when, done: !!done }); }
    if (d.answer === 'FIX_DETAILS') add('operator', 'Fix the details in step 1.', 'today');
    if (d.answer === 'FIND_REASON') {
      add('operator', 'Open the chargeback in ' + app + ' and read the reason.', 'today');
      add('operator', 'Come back and choose that claim in step 1.', 'today');
      if (d.withSupport) add('support', 'will help find the reason, because time is short.', by.support);
    }
    if (d.answer === 'WAITING') {
      add('operator', 'Send the reply.', 'sent ' + showDate(c.sentAt), true);
      add('bank', 'will look at the proof and decide.', decisionTime(c));
      add('operator', 'Check ' + app + ' for the decision, then record it here.', 'once a week');
    }
    if (d.answer === 'ACCEPT') {
      if (c.wantsToFight) add('support', 'will look at your reason for challenging and advise you.', by.support);
      else {
        add('operator', 'Check that you agree the renter is right.', by.mike);
        add('operator', clickToAgree(c), by.send);
        add('operator', 'Record it here.', 'the same day');
        add('bank', 'closes the case. The renter keeps the money.', 'after you agree');
      }
    }
    if (d.answer === 'GET_PROOF') {
      d.proof.missingKeyNames.forEach(function (n) { add('operator', 'Find this proof: ' + n + '.', by.mike); });
      add('support', r && !d.withSupport ? 'looked at the case. See the note above.' : "will look at the case and advise you, even if you can't find the proof.", by.support, r && !d.withSupport);
      if (r && !d.withSupport) add('operator', "Read support's note. Send the case back when you are ready.", by.mike);
      add('operator', 'Send the reply in ' + app + '.', by.send);
    }
    if (d.answer === 'ASK_SUPPORT') {
      if (d.time.lastDay) add('operator', 'Contact 1Now support now. If they have not answered, decide yourself. Do not miss the deadline.', 'today');
      else add('operator', "Don't send anything to the bank yet.", 'now');
      add('support', r && !d.withSupport ? 'looked at the case. See the note above.' : 'will look at the case and advise you: challenge or agree.', by.support, r && !d.withSupport);
      if (r && !d.withSupport) add('operator', "Read support's note. Send the case back when you are ready.", by.mike);
      add('operator', 'Make the final decision and act on it in ' + app + '.', by.send);
    }
    if (d.answer === 'FIGHT') {
      add('operator', d.gaps ? 'Fill in every missing fact in the reply.' : 'the reply has all the facts it needs.', by.mike, !d.gaps);
      if (r && r.type === 'changes' && !d.withSupport) add('operator', 'Make the change support asked for, then send it back.', by.mike);
      add('support', d.support.cleared ? 'checked the reply.' : 'will check the reply.', by.support, d.support.cleared);
      add('operator', clickToChallenge(c) + ' Then send your reply and proof. You can do this only once.', by.send);
      add('bank', 'will look at the proof and decide.', decisionTime(c));
    }
    return out;
  }

  // One sentence for the case, and a brief version for the table
  function nextStep(c, now) {
    var d = decide(c, now), by = planDates(c, now), app = payApp(c), r = d.support.response;
    function s(who, text, when, brief) { return { who: who, text: text, by: when, brief: brief }; }
    switch (d.answer) {
      case 'WON': case 'LOST': case 'ACCEPTED': case 'MISSED':
        return s('none', 'Nothing more to do. See what to do next time.', '', 'Nothing more to do');
      case 'WAITING': return s('bank', 'is deciding. You only need to wait.', decisionTime(c), 'Decides');
      case 'FIX_DETAILS': return s('operator', 'Fix the details in step 1.', 'today', 'Fix the details');
      case 'FIND_REASON': return s('operator', 'Open ' + app + ' and read the reason for the chargeback.', 'today', 'Find the reason');
    }
    if (r && !d.withSupport && r.type === 'changes') return s('operator', "Read support's note and make the change they asked for.", by.mike, 'Make the change');
    if (d.send.ok && d.send.unchecked && (d.answer === 'FIGHT' || c.wantsToFight)) return s('operator', "Send your reply today, even if support hasn't checked it.", by.send, 'Send your reply today');
    if (d.answer === 'ACCEPT') {
      if (c.wantsToFight) return s('support', 'will look at your reason for challenging and advise you.', by.support, 'Advises you');
      return s('operator', 'Agree with the renter in ' + app + ', because ' + (d.fromSupport ? 'support advises it.' : 'the renter is right.'), by.send, 'Agree in ' + app);
    }
    if (d.answer === 'GET_PROOF') {
      return s('operator', 'Find this proof: ' + d.proof.missingKeyNames.join('; ') + '.' +
        (d.time.lastDay ? " If you can't, send what you have before the deadline." : ''), by.mike, 'Find the missing proof');
    }
    if (d.answer === 'ASK_SUPPORT' && d.time.lastDay) return s('operator', 'Decide today: challenge or agree. Contact 1Now support now.', by.send, 'Decide today');
    if (d.answer === 'ASK_SUPPORT') return s('support', 'will look at this case and advise you.', by.support, 'Advises you');
    if (d.gaps) return s('operator', 'Finish the reply. Some facts are missing.', by.mike, 'Finish the reply');
    if (d.support.cleared) return s('operator', 'Send your reply from ' + app + '. Support has checked it.', by.send, 'Send your reply');
    return s('support', 'will check your reply before you send it.', by.support, 'Checks your reply');
  }

  /* ================= The two tables ================= */

  function groupOf(d) { return d.open ? 'open' : d.closed ? 'closed' : 'waiting'; }
  var GROUPS = { open: 0, waiting: 1, closed: 2 };

  // Totals come only from the cases. Money in open cases = every case that is not closed.
  function totals(cases, now) {
    var t = { money: 0, urgent: 0, recovered: 0, open: 0, waiting: 0, closed: 0, all: cases.length };
    cases.forEach(function (c) {
      var d = decide(c, now), n = toAmount(c.amount);
      t[groupOf(d)]++;
      if (!d.closed && isFinite(n)) t.money += n;
      if (d.open && d.time.urgent) t.urgent++;
      if (d.answer === 'WON') t.recovered += toAmount(c.recovered) || 0;
    });
    return t;
  }

  function matches(c, search) { var s = plain(search); return !s || (plain(c.renter) + ' ' + plain(c.booking)).indexOf(s) !== -1; }
  function sortRows(rows, sort, down) {
    function hours(x) { return x.d.time.hours === null ? Infinity : x.d.time.hours; }
    function compare(x, y) {
      if (sort === 'amount') return (toAmount(x.c.amount) || 0) - (toAmount(y.c.amount) || 0);
      if (sort === 'renter') return clean(x.c.renter).localeCompare(clean(y.c.renter));
      return hours(x) === hours(y) ? 0 : hours(x) - hours(y);
    }
    return rows.sort(function (x, y) {
      // By time: cases that need an answer always come before waiting and closed ones
      var g = sort === 'time' ? GROUPS[groupOf(x.d)] - GROUPS[groupOf(y.d)] : 0;
      return g || compare(x, y) * (down ? -1 : 1) || (hours(x) === hours(y) ? 0 : hours(x) - hours(y));
    });
  }

  // o: { view: 'open' | 'waiting' | 'closed' | 'all', advice, who, search, sort: 'time' | 'amount' | 'renter', down }
  function listCases(cases, now, o) {
    var rows = cases.map(function (c) { return { c: c, d: decide(c, now), step: nextStep(c, now) }; }).filter(function (x) {
      return (o.view === 'all' || groupOf(x.d) === o.view) && (!o.advice || x.d.answer === o.advice) &&
        (!o.who || x.step.who === o.who) && matches(x.c, o.search);
    });
    return sortRows(rows, o.sort || 'time', o.down);
  }
  // o: { kind: 'urgent' | 'difficult' | 'normal', search, sort, down }. No sort = most important first.
  function listSupport(cases, now, o) {
    var rows = supportQueue(cases, now).filter(function (x) { return (!o.kind || x.d.priority === o.kind) && matches(x.c, o.search); });
    return o.sort ? sortRows(rows, o.sort, o.down) : rows;
  }
  // The case to look at first: the open case with the least time left
  function firstCase(cases, now) { return listCases(cases, now, { view: 'open', sort: 'time' })[0] || null; }

  // The 4 steps of a case, and which are done
  function steps(c, now) {
    var d = decide(c, now), sent = !!c.sentAt;
    var details = d.answer !== 'FIX_DETAILS' && d.answer !== 'FIND_REASON';
    return [
      { label: 'What happened', done: details },
      { label: 'Your proof', done: details && !d.proof.missingKey.length },
      { label: 'What to do now', done: sent || d.closed },
      { label: d.closed ? 'Case closed' : 'The bank decides', done: d.closed }
    ];
  }

  /* ================= Things to watch for ================= */

  function warnings(c, forSupport) {
    var a = c.answers || {}, out = [];
    if (c.claim === 'not_described' && a.reportedDuring === 'yes') {
      out.push(forSupport ? 'The renter reported a problem during the trip. Check that the reply says so, and says what the operator did about it.'
        : 'The renter reported a problem during the trip. Say so in your reply, and explain honestly what you did about it.');
    }
    if (c.claim === 'damage' && a.sentBill === 'no') {
      out.push(forSupport ? 'The bill and photos were not sent before charging. Check that the reply says so, and explains why.'
        : 'You did not send the bill and photos before charging. Say so in your reply, and explain honestly why.');
    }
    return out;
  }

  // A small amount may cost more to challenge than it brings back. This is only a warning.
  function feeWarning(c) {
    if (!(toAmount(c.amount) < Data.SMALL_AMOUNT)) return '';
    if (c.processor === 'square') {
      return 'This is a small amount. Square says it charges no fee to handle a chargeback, so compare ' + money(c.amount) + ' with your time.';
    }
    return "This is a small amount. In the US, Stripe's standard fee to challenge is " + money(Data.STRIPE_FEES.challenged) + ', and you get it back only if you win. (The ' +
      money(Data.STRIPE_FEES.opened) + ' fee for the chargeback itself is charged either way.) Compare ' + money(c.amount) + ' with the fees in your own Stripe account before you challenge.';
  }

  /* ================= Next time: 1 or 2 tips ================= */

  function nextTime(c, now) {
    var d = decide(c, now), tips = [], p = d.proof;
    function add(t) { if (t && tips.indexOf(t) === -1 && tips.length < 2) tips.push(t); }
    if (d.answer === 'MISSED') add('Report a chargeback here on the day you hear about it, so the deadline is tracked.');
    if (c.claim === 'twice' && (c.answers || {}).sameThing === 'yes') add('Before you charge again, check if the booking is already paid.');
    if (c.claim === 'cancelled' && (c.answers || {}).cancelledInTime === 'yes' && (c.answers || {}).refunded === 'no') add('When someone cancels in time, send the money back the same day.');
    if (c.claim === 'no_car' && (c.answers || {}).gotCar === 'no') add("If you can't provide the car, send the money back the same day.");
    if (nameProblem(c)) add('Before the trip, check that the name on the card matches the renter.');
    if (d.answer !== 'ACCEPTED') {
      p.missingKey.forEach(function (g) { add(Data.PROOF[g[0]].tip); });
      if (c.claim === 'damage' && (c.answers || {}).sentBill === 'no') add(Data.PROOF.bill_message.tip);
      p.missingHelpful.forEach(function (id) { add(Data.PROOF[id].tip); });
    }
    if (!tips.length) add('You had the proof ready this time. Keep saving it with every booking.');
    return tips;
  }

  return {
    parse: parse, dayString: dayString, addDays: addDays, showDate: showDate, showTime: showTime,
    toAmount: toAmount, money: money, payApp: payApp, timeLeft: timeLeft, questionsFor: questionsFor, problems: problems,
    doubleChecks: doubleChecks, namesDiffer: namesDiffer, supportHelp: supportHelp, hasFiles: hasFiles, replyChecks: replyChecks,
    disclosures: disclosures, feeWarning: feeWarning, clickToAgree: clickToAgree, clickToChallenge: clickToChallenge,
    fileProblem: fileProblem, isPdf: isPdf, totals: totals, listCases: listCases, listSupport: listSupport, firstCase: firstCase, steps: steps,
    has: has, proofPlan: proofPlan, proofState: proofState, decide: decide, approveState: approveState,
    supportQueue: supportQueue, factsKey: factsKey, timeline: timeline, proofList: proofList, draftReply: draftReply,
    currentReply: currentReply, replyIsStale: replyIsStale, countGaps: countGaps, countWords: countWords,
    renterMessage: renterMessage, todo: todo, nextStep: nextStep, warnings: warnings, nextTime: nextTime, decisionTime: decisionTime
  };
})();
