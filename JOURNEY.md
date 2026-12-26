# Journey

Only real decisions, mistakes and fixes. I planned with Claude in chat and built with Claude Code. Claude helped me write these notes.

## The short version

| What I asked for | What Claude did | What I decided |
|---|---|---|
| Help me find a real operator problem | Explained how 1Now, Turo, insurance and payments work, and suggested ideas | Start with damage claims |
| What if the renter disagrees or disappears? | Showed that the operator could still end up paying | Drop damage claims |
| Find a problem that can really be closed | Suggested other ideas, including chargebacks | Choose chargebacks |
| Build version 1 | Built "Fight or Accept" with 9 sample cases and 59 tests | It worked, but I wanted it checked for loopholes |
| Find the loopholes, and prove the problem is real | Found gaps, such as paying a renter twice, and checked the facts | Fix them, and change the name and the words |
| Build version 2 | Built "Chargeback Desk" with 87 tests and help for support | It worked, but my brother found it too basic |
| Make it easy for a beginner | Asked me questions and showed me 3 designs | Choose the "road signs" design |
| Build version 3 | Built the dashboard, with 109 tests | This is the version I am sending |

# Before version 1: ideas I dropped

| Idea | Why I dropped it |
|---|---|
| **Rental damage: who pays?** Claude made an early draft | Too many loopholes. The renter can disagree or disappear, insurance may not pay, and the operator still loses |
| **Large deposits or going to court** | Not realistic for a small operator |
| **The first 30 days for a new operator** | It did not feel like one clear problem that ends |
| **Parking tickets and tolls** | Another public 1Now project already covers it |

I also looked at other public 1Now projects, so I would not repeat an idea. I found none about chargebacks.

**Two mistakes from this stage:** Claude first told me that damage cover would pay a $900 bill. That was wrong, because the example cover had a $1,000 deductible. Claude also built the damage draft before I had agreed to it, so I asked it to explain the plan first from then on.

Version 1 was called "Fight or Accept". Versions 2 and 3 are called "Chargeback Desk".

# Version 1

## Decisions

| Decision | Why |
|---|---|
| Fixed rules, not AI, give the answer | My first prompt asked for clear rules in one file that can be tested |
| Rules and tests were built before the screens | My first prompt asked for this order |
| Square and Stripe get different wording | Checking their public pages showed Square usually gives 7 days and calls the decision final. My first prompt treated both the same |
| A part refund goes to support | "Already refunded, so FIGHT" would be wrong if only part of the money went back |
| The operator can fight even when the tool says ACCEPT | The operator makes the final decision, but support looks first |
| Editing an approved reply sends it back to support | Support approved different words |
| Sample deadlines are at 5 PM and the demo day starts at 9 AM | Moving Hannah forward 1 day leaves 8 hours, so the last-day rule can be shown |
| The support list shows urgent, then difficult, then normal checks | Least time left comes first inside each group |

## Mistakes found and fixed in version 1

| Mistake | Fix |
|---|---|
| Support advised fighting, then approved the reply, and the answer went back to "Ask 1Now support" | Approval now keeps the answer as FIGHT. A test was added |
| The to-do list said "Done: read the reply" when nobody had read it | It now only says what the tool can know: no facts are missing |
| Marcus was told "don't send anything", but saw the sending area below | The reply is now a closed draft until the answer is FIGHT |
| "1Now support: Check your reply" sounded like the operator's job | Changed to "1Now support will check your reply" |
| When support asked for changes, the screen still said "wait for support" | It now says to make the change and send it back |
| The reply said "paid $900 for damage" | Changed to "I charged", because the operator made the charge |
| On a phone, the days left were below the answer and out of view | The days left now come first on a phone |

# Version 2

After version 1, I asked Claude Code to look for loopholes in its own work and to prove that the problem is real. Then I reviewed it with Claude in chat and agreed the list of changes for version 2.

## Decisions

| Decision | Why |
|---|---|
| New name, and "Challenge" and "Agree" in place of "Fight" and "Accept" | My request. "Agree" now explains that the bank already took the money |
| Every claim asks about a refund, before checking if the renter is right | Version 1 could tell the operator to pay the same money back twice |
| Different names on the card go to support for every claim | A typed name is a fact, so it counts more than ticking "names match" |
| Fees are a warning, not a new answer | The operator decides if a small amount is worth it |
| Bad facts are not hidden in the reply | An honest reply is part of the job, so the operator must explain them |
| Each support case has a "What to do" list and a ready note | This tool is for a support role, so support needs help too |
| The 37% win rate was left out | It came from a company that sells chargeback help, so I can't prove it |

## Loopholes found in version 1 and fixed

| Problem | Fix |
|---|---|
| "I was charged twice" never asked about a refund | Every claim now asks |
| If the operator did nothing after support answered, the case stayed hidden with 1 day left | It comes back marked "Waiting for the operator: contact him" |
| Two different typed names still gave "Fight" | Now "Ask 1Now support" |
| $600 could be changed to $6,000 in the reply with no warning | The operator and support both see a warning, and support sees the original |
| Leaving the form lost everything | The form is saved while typing |

## Mistakes made while building version 2

| Mistake | Fix |
|---|---|
| "Clear this form" saved the case, because the browser treated it as the save button | Found by testing in the browser. The rule tests could not see it |
| A ready note for support said "I compared your reply" before anyone had | The note no longer claims this |
| A case with a reported problem still said "the facts don't support the renter's claim" | It now says one fact may help the renter, and to explain it honestly |

# Version 3

My brother tested version 2. He said the design was too basic, looked like generic AI work, and was not intuitive. That feedback led to version 3.

I used two skills with Claude Code. **grill-me** made Claude ask me questions before building. **Impeccable** gave written design advice. Claude Code then showed me 3 designs, and I chose design A, the "road signs" one. The decisions in the rules stayed the same.

## Decisions

| Decision | Why |
|---|---|
| Each kind of advice looks like a road sign | I chose this design. The sign and the words always say the same thing |
| Calm colours, and only the most urgent case stands out | My request, so the table is easy to read |
| The $4,360 total is called "Money in open cases" | My request, because the bank has already taken the money |
| A table with search, filters and sorting, for the operator and for support | So a busy list is easy to use. On a phone each row becomes a card |
| Support pages are blue and operator pages are green | One person plays both roles in the demo, so it must be clear whose page it is |
| Hard words have a dotted line. Click one to see what it means | A person who knows nothing about chargebacks must understand every screen |
| Every case shows 4 steps, "You are here", and one main button | So it is clear what to do next |
| An amount over $100,000 is not saved | My request. It is probably a typing mistake |
| Version 3 saves its data under its own name | So versions 2 and 3 never mix |

## Mistakes found and fixed in version 3

| Mistake | Fix |
|---|---|
| "600,50" was read as $60,050 | It now asks you to fix the amount. A test was added |
| After fixing some errors in the form, the Save button could stop working | Found by testing in the browser. Two bugs were fixed |
| "Correct the deadline" accepted the year 9999 | It now says "Please check the year." |
| On a phone, the menu was wider than the screen and one amount moved to a second line | Fixed, then checked again at 6 screen sizes |
| When the operator asked to challenge instead of agree, the big sign did not mention it | It now says support will look at it first |
| While building, a script changed 2 files in my version 2 backup by mistake | Claude Code restored them at once and checked that every file was the same as before |

# My reasons

**Why I chose chargebacks**

I wanted a real problem that a support person can help to close. Damage claims depended too much on the renter and the insurance company. A chargeback has a deadline, a list of proof and a final answer, so there is a clear end.

It also matters for 1Now operators. On Turo, Turo sends evidence to the payment provider. With direct bookings, 1Now's Terms make the operator responsible. But 1Now already keeps much of the proof, so support can help the operator use it in time.

**What I changed or disagreed with**

- I dropped the damage idea after asking what happens if the renter disagrees or disappears.
- I did not like the words "Fight" and "Accept", so I changed them to "Challenge the claim" and "Agree with the renter".
- After version 1, I asked for a check for loopholes, and for proof that the problem matters.
- I asked what my job would be as 1Now support. That led to the "What to do" list on each support case.
- I asked what happens if someone types a negative amount. It was already blocked, but the check showed that very large amounts were accepted. Now they are not.
- I wanted a quick way to show the form, so version 3 has "Fill with example details".
- I used my brother's feedback to ask for a clearer design.

**What I would build next**

Deadline reminders by email or text, because a late reply is an automatic loss. Before that, I would test this with a few real operators.
