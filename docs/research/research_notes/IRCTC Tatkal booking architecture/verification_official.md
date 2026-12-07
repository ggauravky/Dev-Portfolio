# Verification against original official sources

Checked on 2026-12-07. PIB pages were read in a real browser (WebFetch got HTTP 403). Parliament answers were downloaded as the official PDF/DOCX from sansad.in (`getFile`), found through the sansad.in Lok Sabha question API and the Rajya Sabha `rsdoc.nic.in` question search. eparlib.sansad.in refused connections, and indianrailways.gov.in was serving a "Site Under Construction" 404 page for every upload path tried.

Quotes are verbatim and 25 words or fewer.

---

## 1. PIB PRID 2227511: Akamai, bot share, 60.43 billion blocked

**Status: PARTIALLY VERIFIED.** The numbers are right. The "Akamai = CDN/WAF/DNS" framing is not in the source.

- URL: https://pib.gov.in/PressReleasePage.aspx?PRID=2227511
- Posted: **13 Feb 2026, 3:53 PM**, PIB Delhi, Ministry of Railways
- Parliament: **Rajya Sabha** written reply by Ashwini Vaishnaw. The release does not give a question number. The underlying answer is **RS Unstarred Q. No. 1675, answered 13.02.2026, "Curbing fraud in tatkal ticket booking"** (asked by Shri Pramod Tiwari): https://sansad.in/getFile/annex/270/AU1675_EBmrBA.pdf?source=pqars
- Headline: "60.43 Billion Malicious Bot Requests Blocked in Last Six Months of December 2025, Protecting the Integrity of the E-Ticketing System"
- Akamai: "Anti-bot solutions such as AKAMAI are deployed to filter non-genuine users". Akamai is named **only as an anti-bot solution**.
- CDN/WAF/DNS are listed separately with no vendor named: "The enterprise level Content Delivery Network (CDN), anti–bot, secure DNS and Web Application Firewall (WAF) services … have been deployed."
- December 2025: "Out of 14.28 billion requests, 07.25 billion were bots." That works out to 50.77%, so **~50.8% is correct, but the percentage is computed, not stated.**
- Monthly bot counts given in the release (Jul–Dec 2025): 5.03, 5.07, 12.05, 17.00, 14.03 and 7.25 billion. They sum to **60.43 billion**, which matches the headline.
- The same release says "About 3.03 crore suspicious user IDs have been deactivated in the year 2025."
- **Fix for the post:** say "anti-bot solutions such as Akamai", plus an enterprise CDN, secure DNS and WAF from an unnamed vendor. Don't say Akamai provides all four unless you have another source for it.

## 2. PIB PRID 2140614: new PRS capacity

**Status: VERIFIED.**

- URL: https://pib.gov.in/PressReleasePage.aspx?PRID=2140614
- Posted: **29 Jun 2025, 6:31 PM**. This is **not a Parliament reply**. It reports the Railway Minister's review of the reforms.
- Headline: "New Passenger Reservation System Capable of generating over 1.5 lakh rail tickets per minute … to be ready by year end."
- Body: "The new PRS will allow over 1.5 lakh ticket bookings per minute. This will be an increase of roughly five times from 32,000 tickets per minute"
- Enquiries: "Ticket Enquiry Capacity to Rise Tenfold—From 4 Lakh to Over 40 Lakh Enquiries Per Minute in New PRS System"
- Timeline: the sub-heading reads "Modern Passenger Reservation System (PRS) by December 2025". The release also says the project "is being executed for the last few months by CRIS."
- Note: later Parliament replies give the current capacity as **25,000**/min, not 32,000 (see claim 3). The post should acknowledge the mismatch.

## 3. PIB PRID 2154363: 25,000 tickets/min, more than 4x

**Status: VERIFIED.**

- URL: https://pib.gov.in/PressReleasePage.aspx?PRID=2154363
- Posted: **08 Aug 2025, 7:04 PM**. It reports a written reply in the **Rajya Sabha**.
- Underlying answer: **RS Starred Q. No. 225, answered 08.08.2025, "Revamping of Passenger Reservation System of Railways"**: https://sansad.in/getFile/annex/268/AS225_yz4UeL.pdf?source=pqars
- Quote: "The present PRS can book about 25,000 ticket per minute and new system is designed for more than 4 times this capacity."
- Headline: "Current Passenger Reservation System Being Upgraded to Handle Over 100000 Tickets Per Minute From Existing 25,000"
- Other details in the release: "The current PRS system was deployed in 2010 and runs over itanium servers and open VMS". The revamp is "through Centre for Railway Information Systems (CRIS)".
- The Lok Sabha gave the same figure in **LS Unstarred Q. No. 4574, answered 20.08.2025, "Passenger Reservation System"**: "Presently, the booking capacity of current PRS is about 25,000 tickets per minute." and "designed for more than 04 times the present capacity." https://sansad.in/getFile/lsapps/loksabhaquestions/annex/185/AU4574_Po0ILS.pdf?source=lsapps

## 4. PIB relid 144930 (2016): e-ticketing in-house at CRIS

**Status: VERIFIED.**

- URL: https://pib.gov.in/newsite/PrintRelease.aspx?relid=144930
- Title: "Clarification regarding website of IRCTC Which sells E-Ticket of Indian Railways". Dated **05-May-2016 18:44 IST**. It is a ministry clarification, not a Parliament reply.
- Quote: "E-ticketing system is managed in-house by CRIS, the IT arm of Indian Railways. The Data centre is in the premises of CRIS."
- Also in the release: "About 5.48 lakh tickets were booked in a single day in April 2016 with 2.66 lakh peak concurrent users. About 13,600 tickets per minute were booked."

## 5. Railway Board CC 08 of 2025 (Tatkal Aadhaar / agent window)

**Status: PARTIALLY VERIFIED.** The contents are confirmed by an official PIB release. I could not open the circular PDF itself.

- Official PDF: https://indianrailways.gov.in/railwayboard/uploads/directorate/traffic_comm/Comm_Cir_2025/CC%2008%20of%202025.pdf returned **HTTP 404** ("Site Under Construction") in both curl and the browser, and the Wayback Machine has no copy. The Central Railway mirror (ARN No. 06 of 2025, `cr.indianrailways.gov.in/cris//uploads/files/1751436456415-ARN No. 06 of 2025.pdf`) also returns 404.
- Number and date come from search-engine snippets of the official PDF and from an **unofficial** transcription (stationmasternews.blogspot.com): letter **No. 2025/TG-I/20/P/Tatkal Modification, dated 10.06.2025, Commercial Circular No. 08 of 2025**, "Sub: Modification in Tatkal scheme". Signed by Director/Passenger Marketing-II, Railway Board. Addressed to PCCMs of all zones, MD/CRIS and MD/IRCTC. The transcription gives agent windows of "1000 to 1030 hours" (AC) and "1100 to 1130 hours" (non-AC) for opening-day Tatkal.
- **Official confirmation of the contents: PIB PRID 2135694**, posted **11 Jun 2025, 4:27 PM**: https://pib.gov.in/PressReleasePage.aspx?PRID=2135694
  - "Effective 1st July 2025, Tatkal tickets booked through IRCTC's official website and mobile app will be available only to users authenticated with Aadhaar."
  - "Aadhaar-based OTP authentication will become mandatory for Tatkal bookings made online starting 15th July 2025."
  - PRS counters and agents need an OTP sent to the user's mobile, also "from 15th July 2025".
  - "For AC classes, this restriction applies from 10:00 AM to 10:30 AM, and for non-AC classes, from 11:00 AM to 11:30 AM." This applies to **opening-day** Tatkal booking by authorised agents.
- Parliament restates it in **LS Unstarred Q. No. 2787, answered 06.08.2025**: "Agents are barred from booking tickets during first 30 minutes of ARP of Tatkal booking." https://sansad.in/getFile/lsapps/loksabhaquestions/annex/185/AU2787_Ak5anh.pdf?source=lsapps
- Caveat: a later PIB release (29 Jun 2025, PRID 2140614) says "OTP-based authentication will be done for Tatkal bookings from the end of July, 2025". The Dec 2025 reply describes the Aadhaar-OTP rollout as phased by train (claim 6).

## 6. Dec 2025 Lok Sabha reply: the "65%" figure

**Status: CORRECTED.** The reply says availability time increased **in about 65% of the 322 trains**. It does **not** say tickets stay available 65% longer.

- Answer: **LS Unstarred Q. No. 1736, answered 10.12.2025, "Railway Ticket Booking System"** (Dr. Sambit Patra, Ms. Sayani Ghosh): https://sansad.in/getFile/lsapps/loksabhaquestions/annex/186/AU1736_1DQ8MS.pdf?source=lsapps
- PIB coverage: PRID 2202197, posted **11 Dec 2025, 2:12 PM**: https://pib.gov.in/PressReleasePage.aspx?PRID=2202197
- Quotes from the answer and the PIB release (same text in both):
  - "It is already operational in 322 trains as on 04.12.2025."
  - "Due to the above steps, the confirmed tatkal ticket availability time has increased in about 65% of the abovementioned 322 trains."
  - "Aadhaar-based OTP for tatkal bookings at reservation counters has also been introduced in a phased manner and it is implemented in 211 trains as on 04.12.2025."
  - "the confirmed tatkal ticket availability time has increased in about 95% of the 96 popular trains."
  - "About 3.02 cr suspicious user IDs have been deactivated since January 2025."
  - "Anti-bot solutions such as AKAMAI are deployed to filter non-genuine users"
- Several news outlets misreported this as "availability jumps 65%".

## 7. Parliament question numbers and dates

| Topic | House | Q. no. | Date answered | Key figure | URL |
|---|---|---|---|---|---|
| Deactivated IDs (Dec 2025) | Lok Sabha | Unstarred 1736 | 10.12.2025 (PIB 11.12.2025) | "About 3.02 cr suspicious user IDs have been deactivated since January 2025." | https://sansad.in/getFile/lsapps/loksabhaquestions/annex/186/AU1736_1DQ8MS.pdf?source=lsapps |
| Deactivated IDs (Feb 2026) + Akamai + 60.43 bn | Rajya Sabha | Unstarred 1675 | 13.02.2026 | 3.03 crore "in the year 2025" | https://sansad.in/getFile/annex/270/AU1675_EBmrBA.pdf?source=pqars |
| Deactivated IDs (Mar 2026) | Lok Sabha | Unstarred 5426 | 25.03.2026 | "During calendar year 2025, 3.04 crore user accounts were deactivated and 2.94 crore … put under temporary suspension" | https://sansad.in/getFile/lsapps/loksabhaquestions/annex/187/AU5426_I5InOM.pdf?source=lsapps |
| Deactivated IDs (Jul 2026) + bots Jan–Jun 2026 | Lok Sabha | **Starred 43** | 22.07.2026 | "About 3.04 crore suspicious user IDs have been deactivated and 6.22 crore … under revalidation in the year 2025-26 & 2026-27 (till 30.06.2026)" | https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AS43_CDCExZ.pdf?source=lsapps |
| Deactivated IDs (Jul 2026, cumulative) | Lok Sabha | Unstarred 552 | 22.07.2026 | "01.01.2024 to 30.06.2026, more than 6.68 crore user accounts were deactivated" | https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU552_ttuiEc.pdf?source=lsapps |
| Akamai (named) | Lok Sabha | Unstarred 1736 | 10.12.2025 | "Anti-bot solutions such as AKAMAI" | as above |
| Akamai (named) | Rajya Sabha | Unstarred 1675 | 13.02.2026 | "Anti-bot solutions such as AKAMAI" | as above |
| PRS capacity 25,000/min, >4x | Rajya Sabha | Starred 225 | 08.08.2025 | "about 25,000 ticket per minute … more than 4 times" | https://sansad.in/getFile/annex/268/AS225_yz4UeL.pdf?source=pqars |
| PRS capacity 25,000/min, >4x | Lok Sabha | Unstarred 4574 | 20.08.2025 | "about 25,000 tickets per minute" | https://sansad.in/getFile/lsapps/loksabhaquestions/annex/185/AU4574_Po0ILS.pdf?source=lsapps |
| Earlier deactivation (2.5 crore) | Rajya Sabha | Unstarred 758 | 25.07.2025 | "IRCTC has recently deactivated over 2.5 crore user ids" | https://sansad.in/getFile/annex/268/AU758_tFUn1F.pdf?source=pqars |
| Tatkal Aadhaar + agent bar | Lok Sabha | Unstarred 2787 | 06.08.2025 | "Agents are barred … first 30 minutes" | https://sansad.in/getFile/lsapps/loksabhaquestions/annex/185/AU2787_Ak5anh.pdf?source=lsapps |

Notes:
- 2025 deactivations are inconsistent between answers: RS (Feb 2026) gives **3.03 crore** "in the year 2025", while LS (Mar 2026) gives **3.04 crore** in "calendar year 2025". The Jul 2026 3.04 crore figure covers 2025-26 and 2026-27 up to 30.06.2026. Cite each figure with its own window.
- The Jul 2026 answer (LS Starred 43) **does not name Akamai**. It says only "Anti-bot solutions have been deployed". Its bot data: June 2026 had 12.61 bn bots of 19.12 bn requests (65.95%), and the Jan–Jun 2026 average was "8.88 billion were bots(57.74%)".
- LS Unstarred 540 (03.12.2025, "Slowdown of IRCTC Portal") says "IRCTC has implemented advanced Content Delivery Network (CDN) solutions". It names no vendor.

## 8. Tatkal charge rule (RS, 13 May 2016)

**Status: VERIFIED, with a CORRECTION to the citation.** "PQ 239" is the **session number (239)**. The question is **Rajya Sabha Unstarred Q. No. 2392, answered 13.05.2016, "Increase in Tatkal charges"** (asked by Shri Ranjib Biswal, answered by MoS Manoj Sinha).

- URL (DOCX): https://sansad.in/getFile/annex/239/Au2392.docx?source=pqars
- Quote: "With effect from 01.04.2013, Tatkal charges were fixed as a percentage of fare at the rate of 10% of basic fare for second class and 30% … all other classes"
- Min/max limits revised w.e.f. **25.12.2015** (₹, min–max): 2S 10–15; Sleeper 100–200; AC Chair Car 125–225; AC-3 300–400; AC-2 400–500; Executive 400–500. The pre-revision limits from 01.04.2013 were: Sleeper 90–175, CC 100–200, 3A 250–350, 2A 300–400, EC 300–400.
- **Current official table: UNVERIFIABLE.** indianrailways.gov.in was returning "Site Under Construction" 404 pages, and the IRCTC site is a JS app that didn't expose a fare table. Only third-party sites (ixigo, Paytm, erail) were found. They list the same 25.12.2015 min/max values, which suggests no later revision, but that isn't confirmed from an official source.

---

## Summary

| # | Claim | Status | Primary source (date) |
|---|---|---|---|
| 1 | Akamai; 50.8% bots Dec 2025; 60.43 bn blocked | PARTIALLY VERIFIED: Akamai named only as anti-bot; CDN/DNS/WAF unattributed; 50.8% is computed (7.25/14.28) | PIB 2227511 (13 Feb 2026); RS USQ 1675 |
| 2 | New PRS 1.5 lakh/min (from 32,000); 40 lakh enquiries (from 4 lakh); by year end | VERIFIED ("ready by year end"; "PRS by December 2025"); not a Parliament reply | PIB 2140614 (29 Jun 2025) |
| 3 | PRS ~25,000/min; new >4x | VERIFIED | PIB 2154363 (8 Aug 2025); RS SQ 225; LS USQ 4574 (20 Aug 2025) |
| 4 | E-ticketing in-house by CRIS, DC at CRIS | VERIFIED | PIB relid 144930 (5 May 2016) |
| 5 | CC 08/2025, 10 Jun 2025; Aadhaar 1 Jul; OTP 15 Jul; agent windows | PARTIALLY VERIFIED: contents confirmed by PIB 2135694 (11 Jun 2025); circular PDF 404, number/date from snippets and an unofficial copy | PIB 2135694 |
| 6 | "65%" | CORRECTED: availability time increased in ~65% of the 322 trains (not "65% longer"); 211 counter trains; ~95% of 96 popular trains | LS USQ 1736 (10 Dec 2025); PIB 2202197 (11 Dec 2025) |
| 7 | PQ numbers | Found: LS USQ 1736; RS USQ 1675; LS USQ 5426; LS SQ 43; RS SQ 225; LS USQ 4574 | see table |
| 8 | Tatkal 10%/30% with min/max | VERIFIED as RS USQ **2392** (session 239), 13 May 2016; current official table UNVERIFIABLE | sansad.in Au2392.docx |
