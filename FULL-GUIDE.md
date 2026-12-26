# Chargeback Desk: the full guide

Everything the tool does, screen by screen. For the short version, read [README.md](README.md). For how it was made, read [JOURNEY.md](JOURNEY.md).

## At a glance

- **2 roles:** the operator (Mike, green pages) and 1Now support (blue pages)
- **6 kinds of claim**, plus "Not sure"
- **19 kinds of proof**, each with why it matters and where to find it
- **11 sample cases**, plus an example you can fill in with one click
- **109 automatic tests** of the rules
- **Every step says who does it, and by when**

**Why it matters:** 1Now shows $9M+ in bookings. If 0.5% of that is charged back, operators lose about $45,000. This is my estimate, explained in the [README](README.md).

## 1. My chargebacks (the operator's home page)

- **Totals:** money in open cases, urgent cases and money recovered. They are added up from the cases, never made up.
- **Yellow "Start here" sign:** the open case with the least time left.
- **"How this works" box:** 3 short steps. It can be hidden.
- **Tabs:** Needs an answer, Waiting for the bank, Closed, and All cases.
- **Table:** renter, amount, what they claim, our advice, time left, who acts next, and an Open button.
- **Search** by renter or booking number. **Filter** by advice or by who acts next. **Sort** by renter, amount or time left.
- **Hard words** have a dotted line. Click one to see what it means.
- On a phone, each row becomes a card.

## 2. Report a chargeback

The operator adds:

- **The claim:** what the renter told the bank
- **The payment:** amount, payment date, Stripe or Square, reply deadline and time
- **The booking:** renter name, name on the card, car, booking number, trip start and end
- **A few quick questions** that change with the claim

Every claim except "Not sure" also asks: **"Have you already refunded any of this payment?"** This stops the operator from paying twice.

| The renter says | The tool asks |
| --- | --- |
| I didn't make this payment | Does the cardholder name match the renter? |
| I never got the car | Did the renter really get the car? |
| I cancelled, or I should have been refunded | Did they cancel in time for a refund under your rules?<br>What date did they cancel? |
| The car wasn't as described | Did they report the problem during the trip?<br>Did you agree there was a problem? |
| I was charged twice | Were the two payments for the same thing?<br>What was the first payment for?<br>What was the second payment for? |
| I don't agree with a damage charge | Did you send the bill and photos before charging?<br>What was damaged? |
| Not sure | Shows how to find the real reason in Stripe or Square |

**Helpful extras:** "Fill with example details", "Clear this form", and a saved draft if the operator leaves the page.

### Mistakes it catches

- **Amount:** blank, letters, zero, negative, more than 2 decimals, commas in the wrong place, or over $100,000
- **Dates:** missing, in the future, in the wrong order, or a wrong year
- **Refund:** bigger than the payment, or dated before the payment
- **Trip:** has not started, but the operator says the renter got the car
- **Deadline:** already passed or more than 60 days away. It asks "Is this date right?"
- **Booking number:** already has an open case. It asks if this is a second payment
- **Files:** empty, over 20 MB, or not a picture or PDF

Each error shows next to its field, and what was typed stays there.

## 3. Proof

The operator marks each proof "Have it" or "Missing", and can add pictures or PDFs. Each claim needs different proof.

| Claim | Key proof (all needed) | Helpful proof |
| --- | --- | --- |
| I didn't make this payment | Signed rental agreement<br>ID check | Pickup photos<br>Messages with the renter<br>Earlier bookings by the same person |
| I never got the car | Signed rental agreement<br>Pickup photos **or** Mileage record | Messages with the renter<br>Return photos |
| I cancelled, or I should have been refunded | Cancellation rules shown before payment<br>Cancellation date and time | Messages with the renter |
| Any claim, when the money was already fully refunded | Refund receipt | Messages with the renter |
| The car wasn't as described | The car listing as the renter saw it<br>Pickup photos | Messages with the renter<br>Return photos |
| I was charged twice | Receipts for both payments<br>A note of what each payment was for | Booking records |
| I don't agree with a damage charge | Signed agreement with the damage section<br>Before photos<br>After photos<br>Repair bill | Message sent before charging |

### How strong is it?

- **Strong:** all key proof and at least one helpful item, or a full refund with its receipt
- **Fair:** all key proof
- **Weak:** some key proof is missing
- **Needs a person to check:** the name on the card is not confirmed

It never shows a chance of winning. "Even strong proof can lose. The bank decides."

### All 19 kinds of proof

| Proof | Why it matters | Where to find it |
| --- | --- | --- |
| Signed rental agreement | It shows the renter agreed to the rental and the price. | Open the booking in 1Now. The signed agreement is saved with it. |
| ID check | It connects a real person to this booking. | Open the booking in 1Now and look for the renter's ID check. |
| Pickup photos | They show the car, its condition, and that the trip started. | Open the booking in 1Now and look at the trip photos. Also check your phone. |
| Mileage record | If the miles went up during the trip, the car was used. | Check photos of the dashboard, your trip notes, or your GPS account. |
| Return photos | They show the car came back, and in what condition. | Open the booking in 1Now and look at the trip photos. Also check your phone. |
| Messages with the renter | They show what the renter said at the time, in the renter's own words. | Look in your texts, email and WhatsApp. Take screenshots that show the date. |
| Earlier bookings by the same person | They show this person has rented and paid you before. | Search the renter's name in your 1Now bookings. |
| Cancellation rules shown before payment | The bank wants to see the renter knew the rules before paying. | Take a screenshot of your booking page or agreement where the rules appear. |
| Cancellation date and time | It shows if they cancelled in time or too late. | Check the booking record, or the message where they cancelled. |
| Refund receipt | It shows the renter already got the money back. | Open the payment in your Stripe or Square account and save the refund page. |
| The car listing as the renter saw it | It shows what you promised. | Take a screenshot of the car's page on your booking website. |
| Receipts for both payments | They show there were two separate payments. | Open both payments in your Stripe or Square account and save each receipt. |
| A note of what each payment was for | It shows the second payment was for something different. | Write one line for each payment. Example: "Payment 2 was for two extra days." |
| Booking records | They show the bookings or extra days behind each payment. | Open the booking in 1Now and save the page. |
| Signed agreement with the damage section | It shows the renter agreed to pay for damage. | Open the booking in 1Now. Find the damage section in the signed agreement. |
| Before photos | They show the damage was not there at pickup. | Open the booking in 1Now and look at the pickup photos. |
| After photos | They show the damage at return. | Open the booking in 1Now and look at the return photos. |
| Repair bill | It shows the amount you charged was the real cost. | Ask your repair shop for a copy of the bill or written quote. |
| Message sent before charging | It shows the renter was told before the charge. | Look in your texts and email. |

## 4. The advice

The tool checks these from top to bottom. The first one that fits gives the answer. These are fixed rules, not AI.

|  | Question | Answer |
| --- | --- | --- |
| 1 | Is the case closed? | Show the result |
| 2 | Did the deadline pass with nothing sent? | **Deadline missed** |
| 3 | Was the reply sent? | **Waiting for the bank** |
| 4 | Is the claim "Not sure"? | Find the reason first |
| 5 | Was the money already refunded? | All, with a receipt: **Challenge**. All, no receipt: **Find proof first**. Part: **Ask 1Now support** |
| 6 | Is the renter right? | **Agree with the renter** |
| 7 | Is the card name different, or did the operator agree there was a problem? | **Ask 1Now support** |
| 8 | Is key proof missing? | **Find proof first** |
| 9 | None of these? | **Challenge the claim** |

Wrong or missing details are fixed first. The operator can always disagree with the advice, and support looks at the case with them.

**Agree** means: the bank already took the money, the renter keeps it, and the operator should not send it again.

## 5. Messages it writes

The tool writes the words. **It does not send emails or messages.** The operator copies and sends them.

**Reply to the bank**
- Uses only the facts typed in and the proof marked "Have it"
- Lists what happened in date order, why the claim is wrong, and the proof attached
- Shows [ADD THIS] for a missing fact, and can't be marked as sent until it is filled in
- Says honestly if the renter reported a problem, or if a damage bill was not sent before charging
- Can be edited, copied, printed or saved as a PDF
- Warns if an edited reply has a different amount, booking number or name

**Message to the renter**
- A polite message asking what happened, or saying the operator agrees

**Notes from support to the operator**
- A ready note for each kind of problem, which support can edit

### Example: the reply for Priya, once the pickup photos are found

```text
Hello,

I am replying about the $480 payment from Priya Nair for booking BK-1061 (2023 Kia Sportage).

What happened:
- Dec 1, 2026: Priya Nair paid $480.
- Dec 2, 2026: Rental start date (end date: Dec 6, 2026).

The renter says they never got the car.
The renter did get the car. See proof 2.

Proof attached:
1. Signed rental agreement: shows the renter agreed to this rental.
2. Pickup photos: show the car at the start of the trip.
3. Messages with the renter: show what was said at the time.

Please review this proof. Thank you.
```

## 6. 1Now support

Support sees every case that needs a person: **urgent** first, then **difficult**, then **normal checks**.

| Why the case is there | What support does |
| --- | --- |
| 2 days or less left | Contact the operator first. Check that they know the deadline: (date and time).<br>Then review the case below. |
| The names don't match | Ask the operator who the cardholder is, and whether they agreed to this payment.<br>If yes: get it in writing, then advise challenging.<br>If no, or nobody knows: advise agreeing. |
| Key proof is missing | Look for this proof: (the missing proof).<br>Look for trip photos, mileage and messages in the booking.<br>If nothing is found, tell the operator honestly that the case is weak. |
| Only part was refunded | Check how much is still owed: (part) of (the total) was sent back.<br>Use the refund receipt as proof. |
| The operator agreed there was a problem | Check what was promised in the car listing and in messages.<br>Decide whether agreeing with the renter is fairer. |
| The operator disagrees with the advice | Listen to the reason.<br>Check for new facts that change the answer.<br>If there are none, explain the advice again in simple words. |
| The operator asked for help | Read the question, and answer it first. |
| Normal check | Compare the names, dates and amount in the reply with the facts.<br>Check that the proof is readable. |

**Support can:** approve the reply, ask for changes, advise agreeing, or advise challenging anyway.

- With no files uploaded, support must confirm: "I have seen the proof somewhere else."
- If the operator edits an approved reply, it comes back to support with the original next to it.
- If the operator goes quiet, the case comes back when 2 days or less are left: "Waiting for the operator: contact him."
- With less than 24 hours left, the operator can send without waiting for support, with a warning.

## 7. Sending and closing the case

1. **Final check:** right booking, right amount, readable files, and "I can send this only once".
2. **Send:** the operator sends the reply in their own account. The tool explains the real buttons, such as Stripe's "Accept dispute" and "Respond to dispute".
3. **Wait:** Stripe usually takes 60 to 75 days, sometimes up to 3 months. Square takes up to 90 days from the start.
4. **Record the result:** won (with the amount) or lost.
5. **Next time:** a tip to help prevent the same problem.

**It also handles:** a claim the renter withdrew, a reply that was already sent, a wrong deadline, a case closed by mistake, and a case added by mistake. Every case keeps a **history** of who did what, and when.

**Fees:** for payments under $100 it warns the operator to compare the amount with the fees. In the US, Stripe charges $15 for a chargeback and $15 more to challenge it, and returns only the second if you win.

## 8. The sample cases

Everything is made up. The dates move with the day the demo starts. These are for 26 December 2026.

| Renter | Amount | Car and booking | Paid | Trip | Reply deadline | Claim | Answer |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Sarah Collins** | $600 (Stripe) | 2022 Toyota Camry, BK-1042 | Nov 24, 2026 | Nov 26, 2026 to Nov 30, 2026 | Jan 1, 2027 | I didn't make this payment | Challenge the claim |
| **Daniel Price** | $250 (Stripe) | 2021 Honda Civic, BK-1055 | Dec 5, 2026 | Dec 6, 2026 to Dec 8, 2026 | Jan 4, 2027 | I was charged twice | Agree with the renter |
| **Priya Nair** | $480 (Stripe) | 2023 Kia Sportage, BK-1061 | Dec 1, 2026 | Dec 2, 2026 to Dec 6, 2026 | Dec 31, 2026 | I never got the car | Find proof first |
| **Luis Ortega** | $350 (Stripe) | 2020 Ford Escape, BK-1068 | Dec 4, 2026 | Dec 16, 2026 to Dec 19, 2026 | Jan 5, 2027 | I cancelled, or I should have been refunded | Agree with the renter |
| **Hannah Brooks** | $900 (Square) | 2022 Tesla Model 3, BK-1033 | Nov 25, 2026 | Nov 16, 2026 to Nov 20, 2026 | Dec 27, 2026 | I don't agree with a damage charge | Challenge the claim |
| **Marcus Lee** | $700 (Stripe) | 2021 BMW 330i, BK-1070 | Dec 10, 2026 | Dec 11, 2026 to Dec 15, 2026 | Jan 3, 2027 | I didn't make this payment | Ask 1Now support |
| **Grace Kim** | $400 (Stripe) | 2019 Nissan Altima, BK-0987 | Oct 26, 2026 | Oct 27, 2026 to Oct 30, 2026 | Dec 12, 2026 | I never got the car | Waiting for the bank |
| **Tyler Dunn** | $550 (Square) | 2020 Jeep Compass, BK-1001 | Nov 10, 2026 | Nov 11, 2026 to Nov 15, 2026 | Dec 25, 2026 | I never got the car | Deadline missed |
| **Nina Shah** | $300 (Stripe) | 2021 Hyundai Elantra, BK-1059 | Nov 28, 2026 | Dec 12, 2026 to Dec 14, 2026 | Jan 3, 2027 | I cancelled, or I should have been refunded | Challenge the claim |
| **Omar Reed** | $80 (Stripe) | 2018 Toyota Corolla, BK-1064 | Dec 7, 2026 | Dec 8, 2026 to Dec 10, 2026 | Jan 7, 2027 | The car wasn't as described | Challenge the claim |
| **Elena Ruiz** | $300 (Stripe) | 2021 Mazda CX-5, BK-1072 | Dec 3, 2026 | Dec 17, 2026 to Dec 20, 2026 | Jan 6, 2027 | I cancelled, or I should have been refunded | Ask 1Now support |

**What each one shows**

- **Sarah:** strong proof
- **Daniel:** the renter is right
- **Priya:** proof is missing
- **Luis:** cancelled in time and is owed the money
- **Hannah:** damage, and only 1 day left
- **Marcus:** the card belongs to someone called Elaine Porter
- **Grace:** already sent, waiting for the bank
- **Tyler:** the deadline was missed
- **Nina:** already refunded in full
- **Omar:** a small amount, and a problem reported during the trip
- **Elena:** refunded $100 of $300

## 9. The demo buttons

- **Move forward 1 day:** shows what happens as a deadline gets close.
- **Reset demo:** brings back every sample case.

## 10. What it does not do

It does not send anything to a bank, Stripe, Square or a renter. It has no logins and no email or text reminders. It does not check what is inside a file. It is not connected to 1Now, it does not give legal advice, and it can't promise a win.
