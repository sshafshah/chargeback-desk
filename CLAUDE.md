# Chargeback Desk: rules for this project

Prototype for a 1Now job assessment (Client Success & Support). The owner is not a developer. Use simple words and explain what you do. This folder, `chargeback-desk-v3`, is version 3. The folder `fight-or-accept` is version 2, the owner's backup. Never change it.

## Names the user sees
- "Challenge the claim" (short: "Challenge"), "Agree with the renter" (short: "Agree"), "Find proof first", "Ask 1Now support", "Deadline missed".
- The code still uses `FIGHT`, `ACCEPT`, `GET_PROOF`, `ASK_SUPPORT`, `MISSED`. Never show these.
- Never say "refund" for Agree. Say: "The bank already took the money. Agreeing means the renter keeps it. Don't send it again."
- Stripe's real buttons are "Accept dispute" and "Respond to dispute". Explain that "dispute" means chargeback.

## Always
- Plain HTML, CSS and JavaScript. No frameworks, installs, server, accounts or outside services. It must work by double-clicking `index.html`, so no ES modules.
- All decisions live in `rules.js`, with no screen code. Screens live in `app.js`. Words and samples live in `data.js`.
- Run `tests.html` after every change to `rules.js` or `data.js`. Add a test for every rule bug.
- Escape all typed text with `esc()` before showing it.
- Give every button inside a form `type="button"`, unless it saves the form.
- Storage errors show a message and never crash the page. Old saved data must never break the page.
- Sample dates are relative to today.
- Every step says WHO does it and BY WHEN.
- Always show: "Unofficial prototype. Sample data. Nothing is sent to a bank."
- Keep it small. Suggest ideas, don't build them.
- Saved data uses the name `chargeback-desk-v3`. Never touch the saved data of older versions.
- Amounts over $100,000 are not saved: "This amount looks too high. Please check it."

## Design (road signs)
- Calm colours. Only the most urgent case is yellow. Operator pages are green, support pages are blue.
- Every page starts with: what it is, who uses it, what to do. Every case has one main button.
- Hard words use `term()` and get their meaning from `WORDS` in `data.js`.
- Totals are added up from the cases in `rules.js`. Never invent a number.
- On small screens each table row becomes a card. Check 320, 375, 1024 and 1280 wide.
- No outside fonts or images. Icons are small drawings in the code, never emoji.

## Rule order (first match wins)
1. Closed: show the result. 2. Deadline passed, nothing sent: Deadline missed. 3. Reply sent: Waiting. 4. Claim not sure: find the reason.
5. Already refunded: all with receipt = Challenge, all without receipt = Find proof first, part = Ask 1Now support.
6. Renter is right: Agree. 7. Card name differs or unknown, or problem agreed: Ask 1Now support.
8. Key proof missing: Find proof first. 9. Otherwise: Challenge.
Wrong, missing or impossible details are checked before rule 2 and give no answer.

## Reply to the bank
- Under 200 words, polite, factual, in date order. Only facts typed in and proof marked "Have it". Never invent.
- A missing fact shows `[ADD THIS: ...]` and blocks sending.
- Never hide a reported problem, or a damage bill that was not sent first. Never say names match when they don't.
- Support checks every reply. With less than 24 hours left, the operator can send without the check, with a warning.
- Editing an approved reply sends it back to support. Support sees the original next to it.

## Support
- A case comes back to the list when 2 days or less are left and the operator has not finished.
- Each reason has a "What to do" list and a ready note. Notes never invent facts.

## Never
- Show a percentage chance of winning, or promise a win. Say: "Even strong proof can lose. The bank decides."
- Use 1Now's logo, or copy another project's code or design.
- Invent anything in `JOURNEY.md`. Use the owner's own words for their reasons.
- Put anything on GitHub until the owner asks.
