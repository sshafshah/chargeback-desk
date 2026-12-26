# Chargeback Desk

A small prototype that helps a car rental operator answer one question:
**"Should I challenge this chargeback or agree with the renter, what proof do I need, and by when?"**

Unofficial prototype. Sample data. Nothing is sent to a bank. Not made by 1Now.

**By Shaf Shah**, for the 1Now Client Success and Support assessment. Built using only Claude and Claude Code, with two Claude skills: grill-me and Impeccable. I am not a developer. I chose the problem, directed the work and made the decisions. This is version 3.

## The problem

A renter pays an operator directly. Weeks later the renter tells their bank the payment was wrong, and the bank takes the money back. This is a chargeback. Stripe and Square call it a "dispute".

The operator has a short deadline, can reply only once, and loses automatically if they are late. It is hard to know which proof matters.

**Goal:** the operator never loses because they were late, confused, or missing proof they already had.

## Why this matters

- **On Turo, the operator has help.** When a guest files a chargeback, Turo sends evidence to the payment provider and restricts the guest's account. Source: [Turo chargeback policy for guests](https://help.turo.com/en_us/chargeback-policy-guests-S1reGLMee).
- **With direct bookings, the operator is responsible.** 1Now's Terms, section 5D, say chargebacks "are solely Client's responsibility". Source: [1Now Terms](https://1now.ai/terms).
- **So an operator who moves to direct bookings loses that help.** 1Now already keeps the signed agreement, ID check and trip photos. This tool helps operators use that proof in time. Source: [1Now FAQ](https://1now.ai/faq).

**What I don't know:** I found no figures on how often this happens to 1Now operators. I would test it with a few operators, and measure replies sent on time and money recovered.

## How big could this be?

This is **my estimate, not a 1Now figure**.

| What | Number | Where it comes from |
|---|---|---|
| Bookings shown by 1Now | $9M+ | [1Now website](https://1now.ai/), December 2026 |
| Share charged back | 0.5% | My assumption. The real rate is not public |
| **Money taken back from operators** | **about $45,000** | $9,000,000 x 0.5% |

- **For one operator:** 1Now's example, MileHigh Fleet Rentals, had 290 bookings of about $545 each since March 2026. At 0.5%, that is 1 or 2 chargebacks, or about $790.
- **If the rate is different:** at 0.25% the total is about $22,500. At 1% it is about $90,000.
- **It costs more than the payment:** Mastercard puts the average cost to a business at $128 for each chargeback, in fees and staff time.
- **It is growing:** Mastercard expects chargebacks worldwide to grow 37% from 2025 to 2029.

Source for both Mastercard figures: [What's the true cost of a chargeback?](https://www.mastercard.com/us/en/news-and-trends/Insights/2025/what-s-the-true-cost-of-a-chargeback-in-2025.html)

## How the problem gets closed

| Step | Who | What happens |
|---|---|---|
| 1. Report | Operator | Adds the claim, the payment, the booking and the deadline |
| 2. Advice | The tool | Says: challenge, agree, find proof first, or ask 1Now support |
| 3. Check | 1Now support | Checks the facts and proof, then approves the reply or asks for changes |
| 4. Send | Operator | Sends the reply from their own Stripe or Square account, before the deadline |
| 5. Decide | The bank | Makes the final decision |
| 6. Close | Operator | Records the result, sees the money recovered, and gets a tip for next time |

**When things go wrong**, the tool also handles: missing proof, a different name on the card, money already refunded (all or part), a deadline that is close or missed, an operator who goes quiet, an edited reply that no longer matches the facts, and typing mistakes such as a negative amount.

## How to open it

1. Download this folder.
2. Double-click `index.html`. It opens in your browser. There is nothing to install.
3. To see the tests, double-click `tests.html`.

## 2-minute demo path

Click **Reset demo** first.

1. **My chargebacks.** The yellow sign shows the most urgent case. The table shows every case: what the renter claims, our advice, the time left and who acts next.
2. **Daniel Price.** He was charged twice for the same thing, so the answer is "Agree with the renter".
3. **Priya Nair.** She says she never got the car. Pickup photos are missing, so the answer is "Find proof first".
4. Click **Add the missing proof** and add a photo under **Pickup photos** (or just mark "Have it"). Click **See what to do now**. The answer becomes "Challenge the claim", and the reply is written.
5. Open **1Now support** and review Priya. The page turns blue, because you are now the support person. Show the "What to do" list. Approve the reply. If no file was added, support must confirm they have seen the proof.
6. Go back to Priya. Click **Go to the final check**, tick the boxes and click **I sent it to the bank**.
7. Click **Move forward 1 day** and open **Hannah Brooks**. Only 8 hours are left and support has not checked her case. The operator can still send, with a warning.
8. On **My chargebacks**, choose **Waiting for the bank** and open **Grace Kim**. Click **Record what the bank decided**, then **Bank decided for me**. "You got back $400 of $400." The total "Money recovered" changes too.

To try the form: click **Report a chargeback**, then **Fill with example details**.

Extra cases: **Marcus Lee** (the card has another name), **Omar Reed** (a small amount, and a problem that must be explained honestly), **Elena Ruiz** (only part was refunded).

## How it works

| File | What it does |
|---|---|
| `index.html` | The page that opens the tool |
| `data.js` | The words, the proof lists, the help for support, 11 sample cases and the example case |
| `rules.js` | Every decision, plus the totals, sorting, filters and search. No screen code |
| `app.js` | The screens |
| `styles.css` | The design |
| `tests.html` | 109 tests of the rules |

The answers come from fixed rules, not AI. The same facts always give the same answer. The "How it works" page lists the rules. Inside the code, some parts still use the first names: `FIGHT` means Challenge and `ACCEPT` means Agree.

## Assumptions

- **Stripe:** usually 7 to 21 days to reply, one reply only, and 60 to 75 days for a decision (sometimes up to 3 months). Sources: [responding](https://docs.stripe.com/disputes/responding), [how disputes work](https://docs.stripe.com/disputes/how-disputes-work).
- **Stripe fees in the US:** $15 when a dispute opens, and $15 to challenge it, returned if you win. Source: [Stripe dispute fees](https://support.stripe.com/questions/june-2025-pricing-updates-for-disputes). Your own account may differ.
- **Square:** 7 days to reply, up to 90 days for a decision, and no fee for handling disputes. Source: [Square payment disputes](https://squareup.com/help/us/en/article/3882-payment-disputes-walkthrough).
- A "small amount" is under $100. This is my own choice.
- An amount over $100,000 is probably a typing mistake, so it is not saved. Files can be up to 20 MB. Both limits are my own choice.
- "Money in open cases" adds up every case that is not closed, also those waiting for the bank. The bank has already taken this money.
- 1Now support can see these cases. I don't have access to the real system.
- Always use the deadline shown in the real payment account.

## What I would build next

1. **Deadline reminders** by email or text, because a late reply is an automatic loss.
2. **A test with a few real operators**, to measure replies sent on time and money recovered.
3. **A link to 1Now bookings**, so the facts and proof fill in by themselves.

## Limits

- **No reminders** by email or text. The operator has to open the tool.
- **No logins.** Operator and support share the same screen.
- **A real version needs safe storage for ID photos.** This one keeps everything in one browser on one computer.
- It does not connect to 1Now, Stripe or Square. The operator types the details in.
- It can't promise a win, send anything to a bank, prove who used a card, or give legal advice.
- Images are made smaller to fit. Only the names of PDFs are saved, so keep the original files.
- "Have it" is the operator's word. The tool does not check what is inside a file.
- The check on an edited reply looks at the amount, booking number and renter name. It can't tell if other sentences are true.
- The 109 tests cover the rules, not the screens. The screens were checked with scripts and by eye in Chromium browsers only (Chrome and the browser inside the Claude app), at phone and laptop sizes. They were not tested in Safari or Firefox, on a real phone, or with a screen reader.
- Search, filters and sorting go back to the start when the page is refreshed.

Every screen, rule, proof list and sample case: see [FULL-GUIDE.md](FULL-GUIDE.md).

How I got here, and what I changed along the way: see [JOURNEY.md](JOURNEY.md).

The prompts I gave Claude Code: see [PROMPTS.md](PROMPTS.md).
