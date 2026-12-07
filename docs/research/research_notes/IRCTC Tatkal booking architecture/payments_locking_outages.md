# IRCTC booking transaction path: payment, seat allocation, waitlist/RAC, and Tatkal-time outages (2018 to 2026)

Labels used: **Confirmed (official)** = IRCTC, Ministry of Railways or PIB document, or an official IRCTC statement quoted verbatim by press. **Reported (credible press)** = mainstream outlet. **Weak** = consumer guide, blog, aggregator or complaint forum. **Inferred** = my reasoning from the cited material.
Research date: 2026-12-07. Several primary pages (PIB, Business Standard, Deccan Herald) returned HTTP 403 to the fetcher. Where only a search snippet or headline was seen, that is stated.

## 1. Payment: IRCTC iPay, Autopay/UPI mandate, refunds for "debited but not booked", duplicate debits

### Takeaway
IRCTC runs its own payment gateway, iPay, launched April 2019. Its "Autopay" mode places a mandate or lien on a UPI account or card and debits only after a PNR is generated. IRCTC's own document justifies Autopay by naming the failure it avoids: money taken but no ticket booked because "Berth choice not met" or "No Room". For non-Autopay payments, IRCTC's long-standing rule is a full refund of fare and IRCTC service charge when money is debited and no ticket is issued. The timeline is "3 working days" in old rules as quoted by third parties. Press and guides report 3 to 7 days in practice. I found no official description of duplicate-debit handling.

### Cited Findings
- **Confirmed (official):** iPay is "IRCTC's own payment gateway", launched in Apr-2019. It handled 5.8% of online rail bookings at launch, which rose to 13%, and it has processed more than 1.25 lakh transactions in a day. Modes listed are Credit Card, Debit Card, UPI, Netbanking, Wallet and "Autopay". It is also live for air ticketing, tourism and i-mudra. — [IRCTC iPay document, dated 04-08-2021 per filename](https://www.irctc.com/assets/images/IRCTC%20I%20pay%2004082021pdf.pdf)
- **Confirmed (official):** Autopay: "a user has to allow for debit to his UPI bank account / other payment instrument through a mandate facility which creates a lien on his payment instrument." "The user's bank account will get debited only once the system generates the PNR." The document says Autopay helps "where ticket does not get booked even after deduction of payment from the user's Bank account due to 'Berth choice not met' or 'No Room' scenarios." — [IRCTC iPay document (2021)](https://www.irctc.com/assets/images/IRCTC%20I%20pay%2004082021pdf.pdf)
- **Confirmed (official):** Tatkal with Autopay: if a Tatkal waitlisted ticket stays waitlisted after chart preparation, "only applicable Charge (Cancellation Charges, IRCTC Convenience Fee and Mandate Charges)" is deducted and the lien is released. The document also says that "money will only debited once the waitlisted ticket under Tatkal quota gets confirmed." — [IRCTC iPay document (2021)](https://www.irctc.com/assets/images/IRCTC%20I%20pay%2004082021pdf.pdf)
  - *Flag, internal tension:* the second sentence implies no debit until confirmation. The first implies charges are taken from a non-confirmed Tatkal waitlisted ticket. Read together, the lien covers the fare and only charges are debited if the ticket never confirms. The document does not reconcile the two explicitly.
- **Confirmed (official):** The booking flow in the same document runs: search, select train, log in plus captcha, enter passenger details, review, then the payment page where "IRCTC iPay" is listed first, then pay, then "your ticket will get instantly booked". Login comes after train selection in this flow. — [IRCTC iPay document (2021)](https://www.irctc.com/assets/images/IRCTC%20I%20pay%2004082021pdf.pdf)
- **Reported:** iPay launch coverage is dated Feb 12, 2021. — [Business Today, 2021-02-12](https://www.businesstoday.in/technology/story/irctc-launches-payment-gateway-ipay-for-easy-railway-ticket-payment-transactions-287381-2021-02-12)
  - *Flag:* this conflicts with IRCTC's "Apr-2019" launch date. The likely reading is that the 2021 coverage reflects a relaunch or wider rollout alongside the new website, but I did not verify that.
- **Reported:** Autopay was re-covered as a feature in Nov 2024 coverage ("pay only for confirmed tickets"). — [Lokmat Times](https://www.lokmattimes.com/business/irctc-introduces-auto-pay-feature-pay-only-for-confirmed-train-tickets-a510); [Channel IAM, 2024-11-02](https://en.channeliam.com/2024/11/02/irctc-autopay-tatkal-train-booking). In my judgment this is re-coverage of a 2021 feature, not a new launch.
- **Weak:** iPay is described as having nil charges for UPI. — [Bajaj Finserv](https://www.bajajfinserv.in/irctc-upi-charges). Not verified officially.
- **Confirmed (official rule, via reproduction):** For a "reservation failed transaction", "If amount getting debited from customer account and ticket not issued, IRCTC will refund the entire Fare and IRCTC service charges electronically." — [IRCTC Refund Rules w.e.f. 12 Nov 2015 (copy hosted by IRTSA)](https://mail.irtsa.net/pdfdocs/IRCTC-Refund-Rules-wef-12-Nov-2015.pdf). The excerpt I saw does not state a day count.
- **Weak:** The rule is quoted as "within 3 working days", with bank or card charges possibly not refunded. — [erail.in](https://erail.in/info/Failed-Transaction-Refund)
- **Reported / Weak, conflicting timelines:** One account gives 3 to 7 working days. — [Paytm support](https://paytm.com/support/paytm-travel/paytm-money-deducted-train-booking-failed)
- **Reported:** On RailOne (the Railways' newer app), a failed booking paid via R-Wallet is usually refunded within a few hours, up to 24 hours, and only back to the wallet. UPI, card and netbanking refunds take 3 to 7 days. The article was updated 2026-11-11 and concerns a 2026-10-10 disruption. — [Upstox, updated 2026-11-11](https://upstox.com/news/personal-finance/latest-updates/money-deducted-but-tatkal-ticket-not-booked-on-rail-one-app-know-the-2-refund-scenarios/article-203294/)
- **Confirmed (official statement quoted in press):** IRCTC replied to a passenger on X: "You will be charged for booked ticket only, amount deducted will revert back." — [Upstox, updated 2026-11-11](https://upstox.com/news/personal-finance/latest-updates/money-deducted-but-tatkal-ticket-not-booked-on-rail-one-app-know-the-2-refund-scenarios/article-203294/)
- **Reported:** If a lower berth or other berth option is chosen and cannot be met, the ticket is not booked but the full amount is still deducted, then refunded. — [Zee Business](https://zeebiz.com/india/news-indian-railways-irctccoin-ticket-booking-lower-berth-reservation-money-deducted-seats-not-booked-refund-explained-78493)
- **Bank FAQ:** "Payment Settled but Ticket Not Booked" is attributed to a berth choice not being available. — [ICICI Bank IRCTC FAQ](https://icicibank.com/personal-banking/faq/internet-banking/irctc-ticket-booking-faqs)
- **Reported (2024):** Refunds have been made faster, with passengers getting money back in about an hour. I did not fetch this article, so its scope (cancellation vs failed transaction) is unverified. — [ETV Bharat, ~2024-03-14 per URL](https://etvbharat.com/en/!bharat/passengers-to-get-money-back-in-one-hour-as-irctc-refunds-get-faster-enn24031402147)

### Inferences
- **Inferred:** The fact that IRCTC itself names "No Room" and "Berth choice not met" as post-debit failures means that, for standard (non-Autopay) payments, the gateway debit comes before the final PRS allocation. Availability is not guaranteed by a hold during payment. Autopay is IRCTC's mitigation: authorise first, capture after PNR. This is close to an industry "authorise/capture" or reserve-then-capture pattern, applied to the money side, not the seat side.
- **Inferred:** The refund path ("failed transaction history", automatic reversal) suggests reconciliation-based compensation, not a real-time rollback.

### Gaps
- I found no official IRCTC description of duplicate-debit or double-charge handling, idempotency keys, or retry semantics.
- I found no official, current (2025 to 2026) IRCTC page stating the failed-transaction refund timeline. The "3 working days" figure is sourced only to third-party reproductions.
- I found no official statement of a payment-page time limit (how long a user may stay on the gateway before the booking is abandoned).
- I found no RBI/NPCI document specific to IRCTC Autopay. Mandate charges are mentioned by IRCTC but not quantified.
- The current list of supported banks and gateways was not found in an official source.

## 2. Seat locking: is a berth held before or during payment?

### Takeaway
No official source says IRCTC/PRS locks a berth before payment. The only official evidence is IRCTC's own iPay document. It describes tickets failing after the debit due to "No Room" or "Berth choice not met". That is consistent with allocation happening after payment, against live availability. Industry-style "inventory hold with TTL" is **not confirmed** for IRCTC.

### Cited Findings
- **Confirmed (official):** Payment can be deducted and the ticket still not booked because of "No Room" or "Berth choice not met". — [IRCTC iPay document (2021)](https://www.irctc.com/assets/images/IRCTC%20I%20pay%2004082021pdf.pdf)
- **Weak (consumer complaints):** Users report the message "No seat available: Transaction dropped" after payment. — [consumercomplaints.in](https://www.consumercomplaints.in/irctc-no-seat-available-transaction-dropped-message-appears-c1062412)
- **Weak (consumer complaint):** A Tatkal ticket was booked as waitlisted (WL) even though "book only if confirm berths are allotted" was selected. This is a single unverified complaint. — [consumercomplaints.in](https://www.consumercomplaints.in/indian-railway-catering-tourism-corporation-irctc-tatkal-ticket-is-booked-in-wl-even-we-selected-option-as-book-only-if-confirm-berths-are-allotted-c2021559)
- **Reported:** In 2026, a "confirmed" ticket was allotted berth 54 in a coach with 52 berths. This shows an allocation-data defect, not a locking issue. — [Business Today, 2026-11-28](https://www.businesstoday.in/india/story/confirmed-ticket-missing-berth-indian-railways-allots-seat-no-54-in-coach-with-just-52-berths-570029-2026-11-28)

### Inferences
- **Inferred:** The sequence most consistent with the evidence is as follows. The availability shown on search is a snapshot. The user pays at the gateway. On a successful payment callback, IRCTC submits the booking to PRS (run by CRIS), which allocates against current availability at that moment. If no berth is left (or the requested berth preference cannot be met), the transaction is dropped and refunded. Otherwise the booking is accepted as CNF, RAC or WL depending on availability and the passenger's options.
- **Inferred:** This explains how a user who sees "AVAILABLE" at Tatkal opening can end up WL or "No Room" after paying. Inventory moved while the user was on the payment page.

### Gaps
- I found no official or credible technical description (CRIS, IRCTC or Parliament) of the PRS "allocation after payment" sequence, or of any temporary berth hold during payment.
- No source states whether quota counters are decremented at booking-request time or at PNR time.

## 3. Waitlist/RAC and Tatkal waitlist as they relate to booking order

### Takeaway
Within the booking path, the outcome (CNF/RAC/WL) is decided at allocation time, which comes after payment. Tatkal waitlisted tickets that stay waitlisted at charting are cancelled automatically with charges deducted. Under Autopay only charges are taken and the lien is released. This research found little official detail on charting order.

### Cited Findings
- **Confirmed (official):** A Tatkal WL ticket that stays WL after chart preparation has only cancellation charges, IRCTC convenience fee and mandate charges deducted under Autopay, and the lien is released. — [IRCTC iPay document (2021)](https://www.irctc.com/assets/images/IRCTC%20I%20pay%2004082021pdf.pdf)
- **Reported:** Waitlisted ticket cancellation charge (Rs 100 deducted) and IRCTC's response are covered here. Not fetched. — [Zee News](https://zeenews.india.com/mobility/url-indian-railways-ticket-cancellation-rule-update-rs-100-waitlisted-ticket-irctc-2814034.html)

### Inferences
- **Inferred:** Because allocation happens on submission, the order in which payments complete (not when "Book Now" was clicked) determines who gets CNF vs WL at Tatkal opening.

### Gaps
- Detailed rules for RAC/WL promotion order at charting and for Tatkal WL priority were not researched in depth here. Other researchers may cover this. I did not fetch an official Railway Board circular.

## 4. Queueing / waiting room, maintenance windows, session timeouts

### Takeaway
I found **no official confirmation** that IRCTC uses a virtual waiting room or queue page. The only claim is from a consumer guide. Documented official peak-load measures are: a nightly booking cutoff (historically a closure around 23:45 to 00:30); anti-bot measures and mass deactivation of IDs; Aadhaar authentication for Tatkal from 1 July 2025; and a 30-minute block on agents at Tatkal opening. Outage messages seen by users are "maintenance activity" or "e-ticketing service will not be available. Please try later."

### Cited Findings
- **Weak:** One guide claims IRCTC uses a "virtual waiting room/queue system" at peak and says refreshing sends users back in the queue. It is unsourced and not corroborated by any official or press source I found. — [citizennest.com guide](https://www.citizennest.com/guide/irctc-tatkal-booking-not-working-fix)
- **Reported:** IRCTC extended the nightly booking window by 15 minutes to 23:45, after which the central server closed for about 45 minutes (to about 00:30). The change was credited to new servers. Undated in the snippet; ET is cited. — [Swarajya](https://swarajyamag.com/amp/story/insta%2Fbook-rail-e-tickets-till-1145-pm-irctc-extends-booking-time-by-15-minutes-thanks-to-new-servers)
  - *Flag:* a user quoted by Business Standard in Nov 2023 said the site is closed 23:30 to 00:30. I found no current official timing. The commonly cited "23:45 to 00:20" window is **not confirmed** by anything I found.
- **Reported:** Outage-time user messages include "unable to perform action due to maintenance activity" and "e-ticketing service will not be available. Please try later." — [India.com](https://www.india.com/news/india/irctc-app-and-website-faces-massive-outage-passengers-unable-to-book-train-tatkal-tickets-due-to-maintenance-activity-7493784/); [Business Today, 2024-12-31](https://www.businesstoday.in/amp/india/story/irctc-website-down-site-and-app-experience-major-outage-ahead-of-new-year-third-in-a-month-459099-2024-12-31)
- **Reported:** About 2.5 crore IRCTC user IDs were deactivated as a fraud and bot crackdown, per a written reply to Parliament. — [Business Standard, 2025-07-26](https://www.business-standard.com/india-news/irctc-blocks-25-million-user-ids-reason-ticket-fraud-prevention-125072600601_1.html); [DeshGujarat, 2025-06-04](https://deshgujarat.com/2025/06/04/indian-railways-cracks-down-on-tatkal-booking-bots-2-5-crore-irctc-ids-deactivated/)
- **Reported:** Later coverage cites about 3.02 crore suspicious IDs deactivated in under 12 months, from a parliamentary answer by Minister Ashwini Vaishnaw. — [Millennium Post](https://www.millenniumpost.in/big-stories/irctc-deactivates-302-cr-suspicious-user-ids-in-less-than-12-months-639567)
- **Reported:** From 1 July 2025, Tatkal tickets can be booked on the IRCTC website or app only by Aadhaar-authenticated users, and authorised agents may not book Tatkal in the first 30 minutes after opening. — [Deccan Herald (snippet)](https://www.deccanherald.com/amp/story/india%2Frailways-to-mandate-e-aadhaar-for-tatkal-tickets-3572082); [India TV, 2025-07-26](https://www.indiatvnews.com/technology/news/big-crackdown-by-railways-tatkal-rules-changed-2-5-crore-fake-accounts-deleted-2025-07-26-1000654)
- **Reported (search-summary level, not verified):** Bot traffic was up to 50% of login attempts in the first minutes of Tatkal. A March 2026 report says that of 9,753 crore portal hits from July to December 2025, 6,265 crore were flagged as suspicious and denied. These figures are unusually large, and I could not trace them to an official document. — [Goodreturns](https://www.goodreturns.in/news/irctc-aadhaar-kyc-crackdown-deactivates-suspicious-user-ids-011-1490949.html); [Angel One](https://www.angelone.in/news/economy/over-3-crore-suspicious-user-ids-deactivated-by-indian-railways-in-less-than-12-months-here-s-why)
- **Weak:** Session timeouts are claimed at "5 minutes of inactivity" and multiple tabs are said to be flagged. Both come from unofficial guides only. — [citizennest.com](https://www.citizennest.com/guide/irctc-ticket-not-booked-error)

### Inferences
- **Inferred:** IRCTC's confirmed admission controls are identity-based: login and captcha, Aadhaar-gated Tatkal, ID deactivation, and the agent time-window ban. They are not queue-based, at least not publicly documented.

### Gaps
- No official statement confirms or denies a virtual waiting room, rate limiter or admission queue.
- No official session-timeout or payment-page timeout values were found.
- No official current nightly maintenance window was found.

## 5. Outages at or near Tatkal time: dates, what failed, official explanations, fixes

### Takeaway
There have been repeated outages, especially around the 10:00 (AC) and 11:00 (non-AC) Tatkal openings: Nov 2023, three in Dec 2024 (9, 26 and 31 Dec), Oct 2025 (17 and 25 Oct, festive rush), and a RailOne/e-ticketing disruption on 10 Oct 2026. Official explanations were sparse and generic: "maintenance activity", "technical reasons", and later "issues were temporary... service... normal now". **I found no official claim of a DDoS attack and no CERT-In involvement** for any of these outages.

### Cited Findings
- **Reported, 2023-11-23:** E-ticket booking was down for about 2 hours. IRCTC said service was affected "due to technical reasons". — [Business Standard, 2023-11-23](https://business-standard.com/india-news/irctc-website-down-e-ticket-booking-services-resume-after-2-hour-outage-123112300529_1.html) (fetch blocked; title and snippet only); [Business Today, 2023-11-23](https://www.businesstoday.in/latest/trends/story/irctcs-e-ticket-booking-gets-temporarily-affected-due-to-technical-reasons-netizens-say-please-fix-quickly-406852-2023-11-23)
- **Reported, Dec 2024 ("third in a month"):** 9 Dec 2024, about 1 hour; 26 Dec 2024, about 1.5 hours; 31 Dec 2024, a major outage around 10 AM affecting login and purchases. The earlier two are described as "maintenance activity", but the article quotes no official source for that, and no official statement on 31 Dec. Users blamed the captcha server; that is unverified. No DownDetector figures are given. — [Business Today, 2024-12-31](https://www.businesstoday.in/amp/india/story/irctc-website-down-site-and-app-experience-major-outage-ahead-of-new-year-third-in-a-month-459099-2024-12-31)
- **Reported, 2024-12-26:** Service was restored after about 1.5 hours. — [Zee Business](https://zeebiz.com/indian-railways/news-irctc-server-down-passengers-unable-to-book-tatkal-tickets-due-to-massive-outage-irctc-app-and-website-down-335243); [Business Standard, 2024-12-26](https://www.business-standard.com/india-news/irctc-down-outage-website-app-train-tatkal-eticket-booking-124122600217_1.html) (fetch blocked)
- **Reported (snippet only, date unknown):** A senior IRCTC official attributed one multi-day disruption to a "technical snag". — [Deccan Herald, "Rlys tackle glitches in online ticketing"](https://www.deccanherald.com/india/rlys-tackle-glitches-online-ticketing-2415424) (403 on fetch)
- **Reported, 2025-10-17:** Diwali rush, site crashed before Tatkal bookings. — [Business Standard, 2025-10-17](https://www.business-standard.com/india-news/diwali-rush-irctc-website-crashes-before-tatkal-bookings-users-frustrated-125101700604_1.html) (403 on fetch). A status tracker lists the outage at about 4 hours (weak). — [isitdownjustmeorforeveryone](https://isitdownjustmeorforeveryone.com/status/irctc/)
- **Reported, 2025-10-25 (Chhath rush):** Downdetector showed the problem starting about 10:00, at the AC Tatkal window. 52% of reports concerned the app and 44% the website. "No official statement has been issued by IRCTC". — [Lokmat Times](https://www.lokmattimes.com/technology/irctc-down-indian-railways-ticket-booking-website-crashes-again-during-tatkal-hours-amid-chhath-festival-rush-a517/)
- **Reported:** Some reports note that outages began at about 09:50 and critics questioned whether the timing benefits agents. There is no evidence or official response. — [search summary of Outlook India / others](https://www.outlookindia.com/national/irctc-website-down-for-third-time-this-month-tatkal-ticket-bookings-affected)
- **Confirmed (official statement quoted), 2026-10-10:** IRCTC on X said "these issues were temporary and e-ticketing service through all the channels is normal now." — [Upstox, updated 2026-11-11](https://upstox.com/news/personal-finance/latest-updates/money-deducted-but-tatkal-ticket-not-booked-on-rail-one-app-know-the-2-refund-scenarios/article-203294/)
- **DDoS / CERT-In:** No search result contained an official IRCTC or Ministry DDoS claim or any CERT-In involvement. — [search summary, this session](https://www.business-standard.com/india-news/irctc-down-outage-website-app-train-tatkal-eticket-booking-124122600217_1.html)

### Inferences
- **Inferred:** Official messaging consistently labels peak-time failures as "maintenance" or "technical reasons" and does not publish root causes or postmortems.

### Gaps
- No official root-cause analysis for any outage was found.
- No DownDetector peak counts were found, except Lokmat's percentage split for 25 Oct 2025.
- I did not find specific outage reports for January, April or July 2025 in this pass. I cannot confirm them and they should not be asserted.

## 6. Capacity and response-time improvements announced after outages

### Takeaway
The official PIB release of 29 June 2025 announced a new PRS targeting over 1.5 lakh tickets per minute, against 32,000 per minute then, and over 40 lakh enquiries per minute, against 4 lakh then. It was to be ready by year end 2025. In June 2026 the Railway Minister announced a new IRCTC website by 15 July 2026, prompted by CAPTCHA complaints. Whether either is fully live, and at what measured capacity, was not confirmed.

### Cited Findings
- **Confirmed (official, PIB headline seen; page 403 on fetch):** The new PRS is capable of generating over 1.5 lakh tickets per minute, about 5 times the current 32,000, and is to be ready by year end. The release is dated 29 June 2025 per search summary. — [PIB PRID 2140614](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2140614&reg=48&lang=2)
- **Contradictions:** Other outlets report targets of "1 lakh per minute" or an earlier "2.25 lakh per minute", and a baseline of 25,000 per minute. — [Trak.in](https://trak.in/stories/irctc-can-now-handle-1-lakh-tickets-per-minute-with-upgraded-passenger-reservation-system/); [Deccan Herald](https://www.deccanherald.com/national/railways-to-upgrade-ticket-booking-capacity-to-225l-a-minute-1187527.html). Prefer the PIB figures.
- **Reported, 2026-06-11:** Minister Ashwini Vaishnaw announced a new IRCTC website "by 15th July", following a student's complaint about CAPTCHA (ANI). No features or capacity figures were given. — [Business Today, 2026-06-11](https://www.businesstoday.in/india/story/fed-up-with-captcha-ashwini-vaishnaw-announces-new-irctc-website-by-july-15-536395-2026-06-11)
- **Reported, 2026-07-16:** The redesigned site is described, with fewer pop-ups and repeated CAPTCHAs, a fare calendar and multi-class availability, and it repeats the 1.5 lakh/min and 40 lakh enquiries/min targets. The body says "is set to introduce", so its live status is unclear. Queues and payment are not mentioned. — [Channel IAM, 2026-07-16](https://en.channeliam.com/2026/07/16/irctc-new-ticket-booking-website-upgrade/)
- **Reported:** Earlier server upgrades extended nightly booking to 23:45. — [Swarajya](https://swarajyamag.com/amp/story/insta%2Fbook-rail-e-tickets-till-1145-pm-irctc-extends-booking-time-by-15-minutes-thanks-to-new-servers)

### Gaps
- No official confirmation was found that the new PRS reached the 1.5 lakh/min target in production, or of its go-live date.
- No official response-time or SLA numbers were found.

## 7. Generic patterns: confirmed IRCTC practice vs industry pattern only

### Takeaway
Of the four generic patterns, only a form of **deferred capture (authorise-then-debit-on-PNR)** is confirmed IRCTC practice, through iPay Autopay. Identity-based admission control (Aadhaar for Tatkal, agent time-window ban, ID deactivation, captcha) is confirmed. A virtual waiting room, berth inventory locking during payment, and idempotent payment keys are **not confirmed**.

### Cited Findings
| Pattern | Status for IRCTC | Evidence |
|---|---|---|
| Virtual waiting room / queue page | **Not confirmed.** Only one unsourced consumer guide claims it. | [citizennest](https://www.citizennest.com/guide/irctc-tatkal-booking-not-working-fix) |
| Admission control | **Confirmed in identity/policy form:** Aadhaar-only Tatkal (1 Jul 2025), agents barred for the first 30 minutes, about 2.5 to 3 crore IDs deactivated, captcha at login. Rate-limit or queue form is **not confirmed**. | [Business Standard 2025-07-26](https://www.business-standard.com/india-news/irctc-blocks-25-million-user-ids-reason-ticket-fraud-prevention-125072600601_1.html); [IRCTC iPay doc](https://www.irctc.com/assets/images/IRCTC%20I%20pay%2004082021pdf.pdf) |
| Inventory (berth) locking during payment | **Not confirmed. Official evidence points the other way:** post-debit "No Room" or "Berth choice not met" failures. | [IRCTC iPay doc](https://www.irctc.com/assets/images/IRCTC%20I%20pay%2004082021pdf.pdf) |
| Idempotent payments / dedup | **Not confirmed.** Only compensating refunds ("amount deducted will revert back") are documented. | [Upstox quoting IRCTC on X](https://upstox.com/news/personal-finance/latest-updates/money-deducted-but-tatkal-ticket-not-booked-on-rail-one-app-know-the-2-refund-scenarios/article-203294/) |
| Authorise-then-capture (lien/mandate) | **Confirmed:** iPay Autopay debits only once the PNR is generated. | [IRCTC iPay doc](https://www.irctc.com/assets/images/IRCTC%20I%20pay%2004082021pdf.pdf) |

### Inferences
- **Inferred:** Any write-up that describes IRCTC as "locking a seat for N minutes while you pay" or "putting you in a virtual queue" would be presenting an industry pattern as IRCTC fact. The record does not support either.

### Gaps
- There is no public CRIS/IRCTC engineering documentation on the PRS transaction model, concurrency control, or payment idempotency.
