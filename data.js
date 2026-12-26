/* data.js
   Words and sample cases. No decisions and no screen code live here.
   Everything is made up. No real people, cars or payments. */

var Data = (function () {
  'use strict';

  var OPERATOR = 'Mike';

  /* ---------- What the renter can claim ---------- */
  var CLAIMS = {
    not_me:        { label: "I didn't make this payment",               says: 'did not make this payment' },
    no_car:        { label: 'I never got the car',                      says: 'never got the car' },
    cancelled:     { label: 'I cancelled, or I should have been refunded', says: 'cancelled or should have been refunded' },
    not_described: { label: "The car wasn't as described",              says: 'got a car that was not as described' },
    twice:         { label: 'I was charged twice',                      says: 'was charged twice' },
    damage:        { label: "I don't agree with a damage charge",       says: 'does not agree with a damage charge' },
    not_sure:      { label: 'Not sure',                                 says: '' }
  };

  /* ---------- Follow-up questions for each claim ----------
     type "choice" = pick one. type "text" / "date" / "money" = type it in.
     "showIf" = only ask when an earlier answer matches.
     "optional" = can be left blank. The reply will then show [ADD THIS]. */
  var YES_NO = [['yes', 'Yes'], ['no', 'No']];
  // Asked for every claim except "Not sure", so the operator never pays twice
  var REFUND = [
    { id: 'refunded', type: 'choice', label: 'Have you already refunded any of this payment?', options: YES_NO,
      hint: 'Count only money you sent back before the chargeback.' },
    { id: 'refundDate', type: 'date', label: 'Refund date', showIf: ['refunded', 'yes'] },
    { id: 'refundAmount', type: 'money', label: 'Refund amount in dollars', showIf: ['refunded', 'yes'] }
  ];
  var QUESTIONS = {
    not_me: [
      { id: 'nameMatch', type: 'choice', label: 'Does the cardholder name match the renter?',
        options: [['yes', 'Yes'], ['no', 'No'], ['unknown', "I don't know"]] }
    ].concat(REFUND),
    no_car: [
      { id: 'gotCar', type: 'choice', label: 'Did the renter really get the car?', options: YES_NO }
    ].concat(REFUND),
    cancelled: [
      { id: 'cancelledInTime', type: 'choice', label: 'Did they cancel in time for a refund under your rules?', options: YES_NO,
        hint: 'If they never cancelled, choose No.' },
      { id: 'cancelDate', type: 'date', label: 'What date did they cancel?', optional: true,
        hint: 'Leave blank if they never cancelled or you are not sure.' }
    ].concat(REFUND),
    not_described: [
      { id: 'reportedDuring', type: 'choice', label: 'Did they report the problem during the trip?', options: YES_NO },
      { id: 'agreedProblem', type: 'choice', label: 'Did you agree there was a problem?', options: YES_NO }
    ].concat(REFUND),
    twice: [
      { id: 'sameThing', type: 'choice', label: 'Were the two payments for the same thing?', options: YES_NO },
      { id: 'payment1For', type: 'text', label: 'What was the first payment for?', optional: true, showIf: ['sameThing', 'no'],
        hint: 'Example: 3-day rental' },
      { id: 'payment2For', type: 'text', label: 'What was the second payment for?', optional: true, showIf: ['sameThing', 'no'],
        hint: 'Example: 2 extra days added later' }
    ].concat(REFUND),
    damage: [
      { id: 'sentBill', type: 'choice', label: 'Did you send the bill and photos before charging?', options: YES_NO },
      { id: 'damageNote', type: 'text', label: 'What was damaged?', optional: true, hint: 'Example: dent in the rear bumper' }
    ].concat(REFUND),
    not_sure: []
  };

  /* ---------- Proof ----------
     reply = the words used in the reply to the bank, only when marked "Have it".
     tip   = shown under "Next time" if this was missing. */
  var PROOF = {
    agreement: {
      label: 'Signed rental agreement',
      why: 'It shows the renter agreed to the rental and the price.',
      where: 'Open the booking in 1Now. The signed agreement is saved with it.',
      reply: 'Signed rental agreement: shows the renter agreed to this rental.',
      tip: 'Get the rental agreement signed before you hand over the keys.' },
    id_check: {
      label: 'ID check',
      why: 'It connects a real person to this booking.',
      where: "Open the booking in 1Now and look for the renter's ID check.",
      reply: 'ID check: shows the ID given for this booking.',
      tip: 'Finish the ID check before every trip.' },
    pickup_photos: {
      label: 'Pickup photos',
      why: 'They show the car, its condition, and that the trip started.',
      where: 'Open the booking in 1Now and look at the trip photos. Also check your phone.',
      reply: 'Pickup photos: show the car at the start of the trip.',
      tip: 'Take pickup photos before every trip.' },
    mileage: {
      label: 'Mileage record',
      why: 'If the miles went up during the trip, the car was used.',
      where: 'Check photos of the dashboard, your trip notes, or your GPS account.',
      reply: 'Mileage record: shows the miles for this trip.',
      tip: 'Take a photo of the mileage at pickup and return.' },
    return_photos: {
      label: 'Return photos',
      why: 'They show the car came back, and in what condition.',
      where: 'Open the booking in 1Now and look at the trip photos. Also check your phone.',
      reply: 'Return photos: show the car at the end of the trip.',
      tip: 'Take return photos after every trip.' },
    messages: {
      label: 'Messages with the renter',
      why: "They show what the renter said at the time, in the renter's own words.",
      where: 'Look in your texts, email and WhatsApp. Take screenshots that show the date.',
      reply: 'Messages with the renter: show what was said at the time.',
      tip: 'Keep renter messages in writing, by text or email.' },
    earlier_bookings: {
      label: 'Earlier bookings by the same person',
      why: 'They show this person has rented and paid you before.',
      where: "Search the renter's name in your 1Now bookings.",
      reply: 'Earlier bookings: show the same person rented before.',
      tip: "Keep a record of each renter's past bookings." },
    cancel_rules: {
      label: 'Cancellation rules shown before payment',
      why: 'The bank wants to see the renter knew the rules before paying.',
      where: 'Take a screenshot of your booking page or agreement where the rules appear.',
      reply: 'Cancellation rules: shown to the renter before payment.',
      tip: 'Show your cancellation rules on the page before the renter pays.' },
    cancel_record: {
      label: 'Cancellation date and time',
      why: 'It shows if they cancelled in time or too late.',
      where: 'Check the booking record, or the message where they cancelled.',
      reply: 'Cancellation record: shows the date and time.',
      tip: 'Ask renters to cancel in writing, so you have the date and time.' },
    refund_receipt: {
      label: 'Refund receipt',
      why: 'It shows the renter already got the money back.',
      where: 'Open the payment in your Stripe or Square account and save the refund page.',
      reply: 'Refund receipt: shows the money was already sent back.',
      tip: 'Save the refund receipt and send it to the renter the same day.' },
    listing: {
      label: 'The car listing as the renter saw it',
      why: 'It shows what you promised.',
      where: "Take a screenshot of the car's page on your booking website.",
      reply: 'Car listing: shows how the car was described.',
      tip: 'Save a copy of the car listing when each booking is made.' },
    receipts_both: {
      label: 'Receipts for both payments',
      why: 'They show there were two separate payments.',
      where: 'Open both payments in your Stripe or Square account and save each receipt.',
      reply: 'Receipts for both payments: show two separate payments.',
      tip: 'Send a separate receipt for every payment.' },
    payment_note: {
      label: 'A note of what each payment was for',
      why: 'It shows the second payment was for something different.',
      where: 'Write one line for each payment. Example: "Payment 2 was for two extra days."',
      reply: 'Payment note: explains what each payment was for.',
      tip: 'Write what each payment is for when you take it.' },
    booking_records: {
      label: 'Booking records',
      why: 'They show the bookings or extra days behind each payment.',
      where: 'Open the booking in 1Now and save the page.',
      reply: 'Booking records: show the booking behind the payments.',
      tip: 'Save extra days as a change on the booking.' },
    agreement_damage: {
      label: 'Signed agreement with the damage section',
      why: 'It shows the renter agreed to pay for damage.',
      where: 'Open the booking in 1Now. Find the damage section in the signed agreement.',
      reply: 'Signed agreement: includes the section about damage.',
      tip: 'Make sure your agreement has a clear damage section.' },
    before_photos: {
      label: 'Before photos',
      why: 'They show the damage was not there at pickup.',
      where: 'Open the booking in 1Now and look at the pickup photos.',
      reply: 'Before photos: show the car at pickup.',
      tip: 'Take pickup photos before every trip.' },
    after_photos: {
      label: 'After photos',
      why: 'They show the damage at return.',
      where: 'Open the booking in 1Now and look at the return photos.',
      reply: 'After photos: show the car at return.',
      tip: 'Take return photos while the renter is still there.' },
    repair_bill: {
      label: 'Repair bill',
      why: 'It shows the amount you charged was the real cost.',
      where: 'Ask your repair shop for a copy of the bill or written quote.',
      reply: 'Repair bill: shows the cost.',
      tip: 'Get a written repair bill before you charge for damage.' },
    bill_message: {
      label: 'Message sent before charging',
      why: 'It shows the renter was told before the charge.',
      where: 'Look in your texts and email.',
      reply: 'Message sent before charging: shows the renter was told.',
      tip: 'Send the bill and photos to the renter before you charge.' }
  };

  /* Each entry in "key" is a group. One item from each group is needed.
     So ['pickup_photos','mileage'] means "either one is enough". */
  var PROOF_FOR_CLAIM = {
    not_me:        { key: [['agreement'], ['id_check']], helpful: ['pickup_photos', 'messages', 'earlier_bookings'] },
    no_car:        { key: [['agreement'], ['pickup_photos', 'mileage']], helpful: ['messages', 'return_photos'] },
    cancelled:     { key: [['cancel_rules'], ['cancel_record']], helpful: ['messages'] },
    refunded:      { key: [['refund_receipt']], helpful: ['messages'] },
    not_described: { key: [['listing'], ['pickup_photos']], helpful: ['messages', 'return_photos'] },
    twice:         { key: [['receipts_both'], ['payment_note']], helpful: ['booking_records'] },
    damage:        { key: [['agreement_damage'], ['before_photos'], ['after_photos'], ['repair_bill']], helpful: ['bill_message'] },
    not_sure:      { key: [], helpful: [] }
  };

  /* ---------- Fees ----------
     US fees from Stripe's own help page, checked Dec 26, 2026:
     https://support.stripe.com/questions/june-2025-pricing-updates-for-disputes
     "Small" is our own choice, not a Stripe or Square rule. */
  var SMALL_AMOUNT = 100;
  var STRIPE_FEES = { opened: 15, challenged: 15 };

  /* ---------- Help for 1Now support ----------
     One entry for each reason a case can be on the support list.
     Words in {braces} are filled in with facts from the case. */
  var SUPPORT_HELP = {
    urgent: {
      title: '2 days or less left',
      steps: ['Contact the operator first. Check that they know the deadline: {deadline}.', 'Then review the case below.'],
      note: 'This is urgent. Your answer for {renter} must be sent by {deadline}. Please tell me today if anything is stopping you.' },
    names: {
      title: "The names don't match",
      steps: ['Ask the operator who the cardholder is, and whether they agreed to this payment.',
        'If yes: get it in writing, then advise challenging.', 'If no, or nobody knows: advise agreeing.'],
      note: "We can't confirm that the name on the card is {renter}. Do you know who the cardholder is, and did they agree to this {amount} payment? If yes, please get it in writing and add it to your proof. If no, or if you don't know, I would advise agreeing with the renter." },
    proof: {
      title: 'Key proof is missing',
      steps: ['Look for this proof: {missing}.', 'Look for trip photos, mileage and messages in the booking.',
        'If nothing is found, tell the operator honestly that the case is weak.'],
      note: "This key proof is still missing for {renter}: {missing}. Please look for it and add it. If you can't find it, the case is weak, and you should know that before you decide." },
    part_refund: {
      title: 'Only part was refunded',
      steps: ['Check how much is still owed: {refund} of {amount} was sent back.', 'Use the refund receipt as proof.'],
      note: 'You refunded {refund} of {amount} to {renter}. Please tell me why the rest is or is not owed, and add the refund receipt to your proof.' },
    agreed: {
      title: 'The operator agreed there was a problem',
      steps: ['Check what was promised in the car listing and in messages.', 'Decide whether agreeing with the renter is fairer.'],
      note: 'You told us you agreed there was a problem with the car. What did you promise {renter}, and what did you do about it? If the car was not what you promised, agreeing with the renter may be fairer.' },
    disagree: {
      title: 'The operator disagrees with the advice',
      steps: ['Listen to the reason.', 'Check for new facts that change the answer.', 'If there are none, explain the advice again in simple words.'],
      note: 'You want to challenge the claim from {renter}. Is there a new fact or proof that we have not seen? If yes, please add it to the case.' },
    help: {
      title: 'The operator asked for help',
      steps: ['Read the question, and answer it first.'],
      note: 'Thank you for asking about the case with {renter}. ' },
    check: {
      title: 'Normal check',
      steps: ['Compare the names, dates and amount in the reply with the facts.', 'Check that the proof is readable.'],
      note: 'Please send your reply for {renter} by {deadline}. You can send it only once.' }
  };
  var SUPPORT_LAST_LINE = 'The bank makes the decision. Your job is to help the operator send an honest, complete reply on time.';

  /* ---------- Limits for what can be typed or added ---------- */
  var MAX_AMOUNT = 100000;   // our own limit, to catch typing mistakes
  var MAX_FILE_MB = 20;      // our own limit, to keep the browser fast

  /* ---------- Hard words, explained where they appear ---------- */
  var WORDS = {
    chargeback: 'A renter asks their bank to take a payment back from you. The bank takes the money first, then asks for your side.',
    dispute: 'The word Stripe and Square use for a chargeback. It means the same thing.',
    proof: 'Anything that shows what really happened, like a signed agreement, photos or messages.',
    'key proof': 'The proof you must have for this kind of claim. Without it, your reply is weak.',
    deadline: 'The last day and time to reply. If you miss it, the renter wins automatically.',
    claim: 'The reason the renter gave their bank.',
    'demo date': 'This prototype has its own calendar. Move it forward to see deadlines get closer.'
  };

  /* ---------- Dates relative to today ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function day(base, offset) {
    var p = base.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + offset);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function have(ids) {
    var out = {};
    ids.forEach(function (id) { out[id] = { have: true, files: [] }; });
    return out;
  }

  /* ---------- The sample cases ----------
     Cases 1 to 9 are the main demo. Case 10 shows a small amount and a problem that was reported.
     Case 11 shows a part refund.
     base = the day the demo starts, like "2026-01-31". */
  function sampleCases(base) {
    function d(n) { return day(base, n); }
    function make(o) {
      var c = {
        id: o.id, renter: o.renter, cardholder: o.cardholder || '', car: o.car, booking: o.booking,
        tripStart: d(o.trip[0]), tripEnd: d(o.trip[1]), amount: o.amount, paymentDate: d(o.paid),
        deadline: d(o.due) + 'T17:00', processor: o.processor, claim: o.claim,
        answers: Object.assign({ refunded: 'no' }, o.answers), proof: have(o.proof || []),
        status: o.status || 'open', sentAt: o.sentAt === undefined ? null : d(o.sentAt) + 'T09:00',
        closedAt: null, recovered: null, withdrawnAt: null, wantsToFight: false,
        reply: null, replyBase: null, checks: {},
        support: { response: null, resent: false, help: null },
        history: [{ at: d(o.reported) + 'T09:00', who: OPERATOR, text: 'Reported the chargeback.' }]
      };
      if (c.sentAt) {
        c.history.push({ at: d(o.sentAt - 1) + 'T09:00', who: '1Now support', text: 'Approved the reply.' });
        c.history.push({ at: c.sentAt, who: OPERATOR, text: 'Recorded: reply sent to the bank.' });
      }
      return c;
    }

    return [
      make({ id: 'c1', renter: 'Sarah Collins', cardholder: 'Sarah Collins', car: '2022 Toyota Camry', booking: 'BK-1042',
        trip: [-30, -26], paid: -32, due: 6, reported: -1, amount: 600, processor: 'stripe', claim: 'not_me',
        answers: { nameMatch: 'yes' }, proof: ['agreement', 'id_check', 'pickup_photos', 'messages', 'earlier_bookings'] }),
      make({ id: 'c2', renter: 'Daniel Price', cardholder: 'Daniel Price', car: '2021 Honda Civic', booking: 'BK-1055',
        trip: [-20, -18], paid: -21, due: 9, reported: -1, amount: 250, processor: 'stripe', claim: 'twice',
        answers: { sameThing: 'yes' }, proof: ['receipts_both'] }),
      make({ id: 'c3', renter: 'Priya Nair', cardholder: 'Priya Nair', car: '2023 Kia Sportage', booking: 'BK-1061',
        trip: [-24, -20], paid: -25, due: 5, reported: -1, amount: 480, processor: 'stripe', claim: 'no_car',
        answers: { gotCar: 'yes' }, proof: ['agreement', 'messages'] }),
      make({ id: 'c4', renter: 'Luis Ortega', cardholder: 'Luis Ortega', car: '2020 Ford Escape', booking: 'BK-1068',
        trip: [-10, -7], paid: -22, due: 10, reported: -1, amount: 350, processor: 'stripe', claim: 'cancelled',
        answers: { cancelledInTime: 'yes', cancelDate: d(-16), refunded: 'no' }, proof: ['cancel_rules', 'cancel_record'] }),
      make({ id: 'c5', renter: 'Hannah Brooks', cardholder: 'Hannah Brooks', car: '2022 Tesla Model 3', booking: 'BK-1033',
        trip: [-40, -36], paid: -31, due: 1, reported: 0, amount: 900, processor: 'square', claim: 'damage',
        answers: { sentBill: 'yes', damageNote: 'Dent and scratches on the rear bumper' },
        proof: ['agreement_damage', 'before_photos', 'after_photos', 'repair_bill', 'bill_message'] }),
      make({ id: 'c6', renter: 'Marcus Lee', cardholder: 'Elaine Porter', car: '2021 BMW 330i', booking: 'BK-1070',
        trip: [-15, -11], paid: -16, due: 8, reported: -1, amount: 700, processor: 'stripe', claim: 'not_me',
        answers: { nameMatch: 'no' }, proof: ['agreement', 'id_check', 'pickup_photos'] }),
      make({ id: 'c7', renter: 'Grace Kim', cardholder: 'Grace Kim', car: '2019 Nissan Altima', booking: 'BK-0987',
        trip: [-60, -57], paid: -61, due: -14, reported: -26, amount: 400, processor: 'stripe', claim: 'no_car',
        answers: { gotCar: 'yes' }, proof: ['agreement', 'pickup_photos', 'messages'], status: 'sent', sentAt: -20 }),
      make({ id: 'c8', renter: 'Tyler Dunn', cardholder: 'Tyler Dunn', car: '2020 Jeep Compass', booking: 'BK-1001',
        trip: [-45, -41], paid: -46, due: -1, reported: -8, amount: 550, processor: 'square', claim: 'no_car',
        answers: { gotCar: 'yes' }, proof: ['agreement'] }),
      make({ id: 'c9', renter: 'Nina Shah', cardholder: 'Nina Shah', car: '2021 Hyundai Elantra', booking: 'BK-1059',
        trip: [-14, -12], paid: -28, due: 8, reported: -1, amount: 300, processor: 'stripe', claim: 'cancelled',
        answers: { cancelledInTime: 'yes', cancelDate: d(-19), refunded: 'yes', refundDate: d(-18), refundAmount: 300 },
        proof: ['refund_receipt'] }),
      make({ id: 'c10', renter: 'Omar Reed', cardholder: 'Omar Reed', car: '2018 Toyota Corolla', booking: 'BK-1064',
        trip: [-18, -16], paid: -19, due: 12, reported: 0, amount: 80, processor: 'stripe', claim: 'not_described',
        answers: { reportedDuring: 'yes', agreedProblem: 'no' }, proof: ['listing', 'pickup_photos', 'messages'] }),
      make({ id: 'c11', renter: 'Elena Ruiz', cardholder: 'Elena Ruiz', car: '2021 Mazda CX-5', booking: 'BK-1072',
        trip: [-9, -6], paid: -23, due: 11, reported: 0, amount: 300, processor: 'stripe', claim: 'cancelled',
        answers: { cancelledInTime: 'yes', cancelDate: d(-13), refunded: 'yes', refundDate: d(-12), refundAmount: 100 },
        proof: ['refund_receipt', 'cancel_rules', 'cancel_record'] })
    ];
  }

  // For the "Fill with example details" button. base = the demo date. Clearly not a real person.
  function exampleCase(base, number) {
    return { renter: 'Example Renter', cardholder: 'Example Renter', car: 'Example Car', booking: 'EXAMPLE-' + number,
      tripStart: day(base, -18), tripEnd: day(base, -15), amount: '420', paymentDate: day(base, -20), deadline: day(base, 7) + 'T17:00',
      processor: 'stripe', claim: 'no_car', answers: { gotCar: 'yes', refunded: 'no' } };
  }

  return { MAX_AMOUNT: MAX_AMOUNT, MAX_FILE_MB: MAX_FILE_MB, WORDS: WORDS, exampleCase: exampleCase, OPERATOR: OPERATOR, CLAIMS: CLAIMS, QUESTIONS: QUESTIONS, PROOF: PROOF,
    PROOF_FOR_CLAIM: PROOF_FOR_CLAIM, SMALL_AMOUNT: SMALL_AMOUNT, STRIPE_FEES: STRIPE_FEES,
    SUPPORT_HELP: SUPPORT_HELP, SUPPORT_LAST_LINE: SUPPORT_LAST_LINE, sampleCases: sampleCases, day: day };
})();
