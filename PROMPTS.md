# The prompts I used

These are the main prompts I gave Claude Code for versions 2 and 3. I planned them with Claude in chat, and Claude helped me write them. The decisions behind them are in [JOURNEY.md](JOURNEY.md).

Version 1 started from an earlier prompt, which is not included here. In these prompts, "Fight or Accept" and the folder `fight-or-accept` are the old names of this project.

## 1. Build version 2

After version 1, I asked Claude to look for loopholes. This prompt fixes them and changes the names.

~~~text
Build version 2 now. Fix every problem below and change the names. Don't add anything else. Keep it small: my deadline is midnight tonight. Don't use git, and don't rename the project folder.

=== 1. NEW NAMES (everywhere the user can see, plus README, CLAUDE.md, tests and page titles) ===
- App name: "Fight or Accept" -> "Chargeback Desk"
- "Fight" -> "Challenge the claim" (short label: "Challenge")
- "Accept" -> "Agree with the renter" (short label: "Agree")
- "Get proof first" -> "Find proof first"
- "Lost: deadline missed" -> "Deadline missed"
- Keep "Ask 1Now support".
- Change related words too, for example "I want to challenge this instead", "Advise agreeing" and "Advise challenging anyway".
- Never say "refund" for Agree. Explain: "The bank already took the money. Agreeing means the renter keeps it. Don't send it again."
- When telling Mike what to click in Stripe, use Stripe's real button names, "Accept dispute" and "Respond to dispute", and explain them.
- You can keep the old names inside the code if changing them is risky.

=== 2. YOUR 6 FIXES ===
1. Already refunded: ask "Have you already refunded any of this payment?" for EVERY claim except "Not sure", with date and amount. Check it BEFORE the Agree rule:
   - full refund + receipt -> Challenge, so Mike doesn't pay twice
   - full refund, no receipt -> Find proof first
   - part refund -> Ask 1Now support
   - no refund -> continue with the normal rules
2. If support asks for changes or gives advice and Mike does nothing, the case must return to the support list when 2 days or less are left, marked "Waiting for the operator: contact him".
3. If the two typed names are different, don't trust "names match". Ignore capitals, spaces and middle names. If they still differ, answer Ask 1Now support. The reply must never say the names match when they don't.
4. If the edited reply has a different amount, booking number or renter name from the facts, show a clear warning. Show support a label "Edited by the operator" and the original version to compare.
5. Fees: before Mike challenges a small amount, tell him to compare it with the fees in his account. Check Stripe's official pages for the exact US fees. State an amount only if you find it there, and add the link in README. If you can't confirm it, let Mike type the fee himself. Square's help page says it charges no dispute fee, so word it differently. This is a warning, not a new answer.
6. Save the "Report a chargeback" form as a draft while Mike types, and bring it back if he leaves or refreshes. Add "Clear this form".

=== 3. SMALLER FIXES ===
- New case with a past deadline: ask "Is this date right?" before showing "Deadline missed".
- Same booking number already open: warn, but allow it, because one booking can have two payments.
- Let Mike delete a case he added himself, after confirming.
- If support approves with no files uploaded, ask them to confirm: "I have seen the proof somewhere else."

=== 4. EXTRA PROBLEMS FOUND IN A SECOND REVIEW ===
- Impossible facts must ask Mike to fix them, not give an answer: a refund bigger than the payment, a trip that hasn't started when he says the renter got the car, a cancellation before the payment date.
- A reply deadline more than 60 days away: ask him to check it.
- When the card name doesn't match, never show "Proof: Strong". Show "Needs a person to check".
- If the renter reported a problem during the trip, or the damage bill wasn't sent before charging, the reply must not hide it. Show support a clear warning, and tell Mike to explain it honestly.

=== 5. HELP FOR 1NOW SUPPORT (important: this is my job) ===
On each support case, add a short "What to do" checklist that fits the reason:
- Names don't match: ask the operator who the cardholder is and whether they agreed to the payment. If yes, get it in writing and challenge. If no or unknown, advise agreeing.
- Proof missing: look for trip photos, mileage and messages in the booking. If nothing is found, tell the operator honestly that the case is weak.
- 2 days or less left: contact the operator first, then review.
- Part refund: check how much is still owed and use the refund receipt.
- Operator agreed there was a problem: check what was promised, and whether agreeing is fairer.
- Operator disagrees with the advice: listen to the reason and check for new facts.
- Normal check: compare names, dates and amount with the facts, and check the proof is readable.
Each checklist ends with: "The bank makes the decision. Your job is to help the operator send an honest, complete reply on time."
Add a ready-to-edit note to the operator for each reason. Never invent facts in it.

=== 6. README: "WHY THIS MATTERS" ===
Use these facts with links. Check each one first and tell me if any is wrong:
- On Turo, when a guest files a chargeback, Turo sends evidence to the payment provider and can restrict the guest's account (Turo Chargeback policy for guests).
- With 1Now, the operator is responsible: Terms section 5D says chargebacks "are solely Client's responsibility".
- So an operator who moves to direct bookings loses that help. 1Now already keeps the signed agreement, ID check and trip photos, so this tool helps them use that proof in time.
- Say clearly: I found no figures on how often this happens to 1Now operators. I would test it with a few operators and measure replies sent on time and money recovered.
Remove the 37% win rate and any claim we can't prove. List limits: no reminders by email or text, no logins, and a real version needs safe storage for ID photos.

=== 7. TESTS AND CHECKS ===
- Update all old tests and add one for every fix above.
- Keep the 9 sample cases. Add only what is needed to show the new rules.
- Go through every case as Mike and as support, on laptop and phone sizes. Check that Reset demo brings back all sample cases.
- Search all files for old names the user can still see.
- Make sure old saved data from version 1 can't break version 2.
- JOURNEY.md: add these real changes. Then ask me the 3 "My reasons" questions one at a time, and use my own words.

When finished, give me a short table: what you fixed, how you tested it, and anything still weak. Be honest.
~~~

## 2. Small fixes, a safe copy and two skills

~~~text
Do these 3 steps only. Don't start the redesign yet. Don't use git, npx or developer tools.

1. SMALL FIXES in this folder (version 2)
- rules.js: remove "This happens to many busy operators." I can't prove it.
- README: add "Built using only Claude and Claude Code."
- JOURNEY.md: change "Then I wrote the list of changes for version 2" to "Then I reviewed it with Claude in chat and agreed the list of changes for version 2."
- Run tests.html.

2. KEEP VERSION 2 SAFE
- Move impeccable-main.zip from this folder to my Downloads folder.
- Copy this whole folder to ~/Desktop/chargeback-desk-v3.
- From now on, never change the fight-or-accept folder. It is my backup.

3. SET UP THE SKILLS in ~/.claude/skills
- impeccable: from .claude/skills/impeccable inside impeccable-main.zip
- grill-me AND grilling: from github.com/mattpocock/skills (grill-me needs grilling)
- Read their files first and tell me if anything looks unsafe. Don't run or download any program that comes with them.

At the end, tell me if /grill-me and /impeccable are ready to use, and if I need to reload.
~~~

## 3. Build version 3

My brother found version 2 too basic. This prompt makes Claude ask me questions and show me designs before it builds.

~~~text
Build version 3 of Chargeback Desk, only in ~/Desktop/chargeback-desk-v3. Read CLAUDE.md, README.md and JOURNEY.md there first.

WHY: my brother tested version 2. He said the UI is too basic and looks like generic AI work, and that nothing is intuitive. A person who knows nothing about chargebacks must understand every screen without help.

=== STEP 1: QUESTION ME FIRST ===
Use the grill-me skill to check we are going in the same direction. Ask 8 questions at most, in simple English, with your recommended answer for each. Then write a short summary and wait for my yes.

=== STEP 2: LET ME CHOOSE THE DESIGN ===
Use the impeccable skill to suggest 3 clearly different, unique designs. Show me a simple preview of the main screen for each, and say which you recommend and why. Don't build until I choose one. Use only the skill's written advice. Ask me before running or downloading any program.
Avoid the generic AI look. Don't copy 1Now's logo or branding.

=== STEP 3: BUILD IT ===
Dashboard
- Use a clear dashboard with a proper table: renter, amount, what they claim, our advice, time left, who acts next, and an open button.
- Put urgent cases first. Add simple sorting, filters and search.
- Show a few totals at the top, such as money at risk, urgent cases and money recovered. Calculate them only from the cases. Never invent numbers.
- Give 1Now support the same kind of table.
- On a phone, turn each row into an easy card.

Easy to understand
- Every tab starts with a short explanation: what this page is, who uses it, and what to do here.
- Explain hard words like chargeback, dispute, proof and deadline where they appear.
- Every case shows clear steps, where I am now, and one main next button.
- Give every button a clear label. Empty screens and errors must say what to do next.
- "Report a chargeback": add a "Fill with example details" button that fills a clearly labelled sample case, with dates based on the demo date.

=== DON'T BREAK THESE ===
- Keep the same decisions in rules.js, the names (Challenge, Agree, Find proof first, Ask 1Now support), all the sample cases, the support checklists, the demo clock and Reset demo.
- Plain HTML, CSS and JavaScript. It must open by double-clicking index.html and work without internet. No outside fonts or images.
- Use a new storage name, chargeback-desk-v3, so versions 2 and 3 don't mix their saved data.
- Never show a chance of winning. Keep the "Unofficial prototype. Sample data." message.

=== STEP 4: TEST EVERYTHING ===
- Check every input: empty, spaces only, letters in the amount, zero, negative, very large, too many decimals, wrong or impossible dates, past and far deadlines, refund bigger than the payment, very long text, symbols and code, wrong file types and large files.
- Show each error next to its field, in simple words, and keep what the user typed.
- Click every button, tab, link, filter and pop-up as Mike and as support, on laptop and phone sizes. Look for overlapping, cut-off or unreadable text.
- Test the keyboard, page refresh, the back button, printing and Reset demo.
- Do the full demo: Daniel, then Priya from missing proof to sent, then Grace's win.
- Run tests.html and add tests for anything new. Fix every bug you find.

=== STEP 5: FINISH ===
- Update README and JOURNEY.md with real changes only. Say that my brother's feedback led to version 3, and that I used the Impeccable and grill-me skills with Claude Code.
- Ask me the 3 "My reasons" questions one at a time. Use my own words and only fix grammar.
- Give me a short table: what changed, how you tested it, and what is still weak. Be honest.
- Don't put anything online or on GitHub until I ask.

My deadline is midnight tonight. Keep the work focused and don't add other features.
~~~

## 4. My answer to its questions and designs

Claude Code showed me 3 designs: road signs, time bars, and whose turn. I chose road signs.

~~~text
Yes, build design A with your answers to Q1 to Q4.
- Q1: keep the $4,360 total, but call it "Money in open cases", because the bank has already taken the money.
- Q5: No. Only update README.md and JOURNEY.md. I'll do the Loom script, GitHub steps and email separately.
- Keep the colours calm, so the table is easy to read and only the most urgent case stands out.
- Skip the 3 "My reasons" questions. I'll add them later.
Build and test everything without stopping. Never change the fight-or-accept folder.
~~~

## 5. One more check

I asked what happens if someone types a negative amount. It was already blocked, but very large amounts were not.

~~~text
Also: if an amount is over $100,000, don't save it. Show "This amount looks too high. Please check it." Add a test for this and for negative amounts.
~~~
