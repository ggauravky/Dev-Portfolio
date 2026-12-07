# Verification pass: secondary claims (IRCTC / CRIS)

Checked 7 Dec 2026. Pages were read with WebFetch, curl and the built-in browser (rendered page text). Quotes are verbatim and 25 words or fewer. "Not opened" means the source could not be loaded, so nothing is claimed from it.

---

## 1. IRCTC offer document: single data centre, DR "contemplated", CRIS, technology risk

**Status: VERIFIED in substance, but from the final Prospectus, not the DRHP.**

- The DRHP URL (`d2un9pqbzgw43g.cloudfront.net/...IRCTC-LIMITED-DRHP_20190823183900.pdf`) **could not be opened**: the host no longer resolves (DNS ENOTFOUND, in both WebFetch and curl). I did not find a SEBI-hosted copy of the August 2019 DRHP.
- I used the **final Prospectus dated October 7, 2019**, which SEBI hosts: https://www.sebi.gov.in/sebi_data/attachdocs/oct-2019/1570791583147.pdf (380 pp). The risk-factor wording below is very likely carried over from the DRHP, where "this Prospectus" would read "this Draft Red Herring Prospectus". That carry-over is an inference and was not checked. For the blog, cite the Prospectus (or the RHP), not the DRHP.

Quotes (printed page numbers; the PDF page is in brackets):

- Risk Factor 7, "We rely on information technology to operate our internet ticketing and tourism business…", **p. 26 [PDF p. 29]**:
  - "all of our servers, information technology and storage systems are centrally located at one single location."
  - "We do not currently employ separate offsite storage or back-up systems other than at this location."
  - "the Company is currently contemplating for an additional data centre and separate offsite storage and back-up systems" (it continues: such measures "have not yet been implemented").
- Risk Factor 11, "We rely on telecommunications and information technology systems…", **p. 28 [PDF p. 31]**:
  - "To process and handle the large volume inflow on a daily basis, a new data center was set up by CRIS."
  - "However, we may still experience system interruptions from time to time that prevent some or all of these systems from operating at full capacity"
  - It also says "backup systems and contingency plans are in place" but "may not be sufficient". This sits uneasily with RF 7's "no offsite back-up" and is worth noting in the post.
- Business section ("Our Strengths"), **p. 127 [PDF p. 130]**:
  - "Our internet ticketing system is designed and operated in conjunction with the Centre for Railway Information Systems ("CRIS"), the IT arm of Indian Railways."
  - "under our Next Generation E-Ticketing system, booking of 24,350 tickets per minute was achieved on April 17, 2019."
- p. 132 repeats: "Our internet ticketing system is designed and operated in conjunction with CRIS."

Caveat: the Prospectus does not say IRCTC "depends on CRIS" as a separately headed risk factor. CRIS appears in RF 11 (the data centre) and in the business section.

---

## 2. NGeT launch: 2,000 to 7,200 per minute, 40,000 to 1.2 lakh users, Rs 180 crore; 7,200 vs 15,000

**Status: VERIFIED, with a date nuance (cutover 28 Apr 2014, formal launch 13 Aug 2014). The 7,200 vs 15,000 conflict is resolved: the two figures are sequential.**

- Indian Railways blog URL: **not opened**. `blog.indianrailways.gov.in` no longer resolves, the Wayback Machine was "Temporarily Offline", and the archived snapshot found was a placeholder page ("PITAKA File System"). Nothing is claimed from it.
- **IRCTC official page** (https://www.irctc.com/internet-ticketing.php, current): "The e-Ticketing system was upgraded to the Next Generation e-Ticketing (NGeT) System on 28th April 2014". This is the primary source for the 28 April date.
- **PIB, 26 Feb 2013** (Rail Budget announcement), https://www.pib.gov.in/newsite/PrintRelease.aspx?relid=92500: "the new system shall be able to support 7200 tickets per minute as against 2000 tickets per minute at present." It also says "1, 20,000 simultaneous users … against the present capacity of 40,000 users".
- **Business Standard / PTI, 13 Aug 2014** (formal launch by Minister Sadananda Gowda), https://www.business-standard.com/article/pti-stories/railway-min-launches-next-gen-e-ticketing-system-114081300896_1.html:
  - "developed by Centre for Railway information Systems (CRIS) with an estimated cost of Rs 180 crore would allow booking of 7200 tickets per minute against 2000"
  - "now 1,20,000 concurrent users can book e-tickets simultaneously against the earlier capacity of 40,000"
- **Factly (20 Jan 2016, citing a Ministry release)**, https://factly.in/irctc-improvements-from-9-tickets-booked-in-a-day-to-13-lakh-tickets-irctc-has-come-a-long-way/:
  - "This was first launched in April 2014 to handle increased ticket booking."
  - "The capacity was further augmented to 15000 tickets per minute in 2015."
  - Concurrent users went from 1,20,000 "further increased to 3,00,000 in 2015."
- **How the 7,200 vs 15,000 conflict resolves:** 7,200 per minute was NGeT's capacity at launch (2014). 15,000 per minute and 3 lakh concurrent users came from a 2015 augmentation. A source that gives both is describing that history. Later figures: 24,350 per minute achieved on 17 Apr 2019 (Prospectus p. 127). IRCTC now says the system handles "more than 30,000 ticket bookings per minute", with a record of 30,155 in one minute on 12 Mar 2025 (IRCTC page above).
- **Wording advice:** "NGeT went live on 28 April 2014 (formally launched 13 August 2014)". The Rs 180 crore is an *estimated* cost (PTI). One report frames it as the budget for all phases, but I did not open that report.

---

## 3. Factly: Tatkal anti-misuse checks (CAPTCHA on three pages, 5-second minimum)

**Status: VERIFIED, but the wording needs tightening.**

- Source: Factly, "These are the Checks put in place to prevent misuse of Tatkal Booking", Rakesh Dubbudu, **8 Feb 2018** (updated 3 Apr 2018), https://factly.in/these-are-the-checks-put-in-place-to-prevent-misuse-of-tatkal-booking/
- Exact wording:
  - "CAPTCHA is provided at Login page, Passenger detail page and Payment page"
  - "Minimum input time for CAPTCHA on Passenger Details Page and Payment Page is set to 5 seconds"
  - The same list also gives: "Standard Form Filling time of passenger details in Passenger Detail Form is set at 25 seconds irrespective of number of passengers", a "Minimum time check of 10 seconds for users to carry out payments", "Implementation of Dynamic Field name on Passenger page", and OTP mandatory for net banking.
- Correction: the 5-second minimum applies **only to CAPTCHA input on the Passenger Details and Payment pages**. It is not a general 5-second input floor.
- Official source cited by Factly: a **Lok Sabha starred question reply (AS80)**, linked as `http://164.100.47.190/loksabhaquestions/annex/14/AS80.pdf` (16th Lok Sabha, 14th session, i.e. Budget Session 2018). The link **could not be opened** (connection timed out). Context: the checks followed the CBI case registered 25 Dec 2017 against a CBI programmer, Ajay Garg, over illegal Tatkal software.
- Note: these checks date from 2018. Later measures (Aadhaar-OTP Tatkal from July 2025, per PIB) may have replaced some of them, so present them as historical.

---

## 4. Cloud-native / microservices new PRS (CRIS official via NewsStation)

**Status: PARTIALLY VERIFIED. "Cloud-enabled" and a phased migration are officially confirmed. "Microservices" appears only in press reports. The NewsStation article could not be opened.**

- The NewsStation URL returns **HTTP 404** (checked in a real browser). Its wording could not be confirmed. Similar headlines elsewhere ("three-decade-old" PRS revamp) trace back to a **Mint report of Aug 2022** (Deccan Herald, 18 Aug 2022: "Railways will revamp its three-decade-old passenger reservation system later this year, according to a report by Mint."), https://www.deccanherald.com/india/railways-to-improve-reservation-system-remove-malafide-users-report-1136921.html
- **Official PIB backgrounder, "From Queues to Clicks: Four Decades of Passenger Reservation in Indian Railways", 06 Aug 2026**, https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf (HTML: https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295409):
  - "The existing PRS, deployed in 2010 on Itanium servers and the OpenVMS platform, was designed for a different scale of digital demand."
  - "It is now being upgraded to a cloud-enabled, next-generation reservation system."
  - "Over 1.5 lakh ticket bookings per minute, compared to 32,000 under the existing setup."
  - The milestone table lists "Aug 2026: Phased migration of trains to the upgraded PRS".
  - "It was developed and is maintained by the Centre for Railway Information Systems (CRIS)."
- **PIB, 07 May 2026**, "Shifting of Trains to the Upgraded Passenger Reservation System to Begin in August", https://www.pib.gov.in/PressReleasePage.aspx?PRID=2258800. The headline gives the August start; the release says the "40-year-old reservation system" has "been completely overhauled".
- **PIB, 29 Jun 2025**, https://www.pib.gov.in/PressReleasePage.aspx?PRID=2140614: "Modern Passenger Reservation System (PRS) by December 2025"; "The new upgraded PRS design is agile, flexible, and scalable to handle ten times the current load." The December 2025 target slipped to an August 2026 start.
- **"Microservices" (press only):** Swarajya, 17 Nov 2026, citing the Indian Express: "The cloud-native, microservices-based architecture aims to address long-standing issues". https://swarajyamag.com/news-brief/upgraded-passenger-reservation-system-now-handles-2200-trains-across-indian-railways-network
- **Progress:** Business Today, 18 Nov 2026, citing the Indian Express and a senior Railway Board official: "more than 2,200 trains had been migrated to the new PRS by 30 October 2026." https://www.businesstoday.in/india/story/indian-railways-shifts-2200-trains-to-new-reservation-platform-what-changes-for-passengers-567985-2026-11-18
- **Wording advice:** say "cloud-enabled" (the PIB term). Attribute "microservices" to press reports. I found no official CRIS architecture document.

---

## 5. Deccan Herald: 25,000 to 2.25 lakh per minute plan

**Status: VERIFIED (date: 3 Feb 2023). SUPERSEDED by later official figures.**

- Deccan Herald, Ajith Athrady (DHNS), **last updated 03 Feb 2023, 23:50 IST**, https://www.deccanherald.com/india/railways-to-upgrade-ticket-booking-capacity-to-225l-a-minute-1187527.html
  - "The Indian Railways has decided to upgrade the capacity of ticket booking from the current 25,000 to 2.25 lakh per minute"
  - Context: Railway Minister Ashwini Vaishnaw, speaking on Friday (3 Feb 2023, after the Budget). Enquiry capacity was to go from 40,000 to four lakh per minute.
- **Superseded:** PIB (29 Jun 2025 and 06 Aug 2026) gives the target as "over 1.5 lakh" bookings per minute against a current 32,000, and enquiries from 4 lakh to over 40 lakh per minute. The 2.25 lakh figure does not appear in later official releases, so use 1.5 lakh as the current official target.

---

## 6. Outages

| Date | Status | Source (date) | Duration | Official IRCTC wording |
|---|---|---|---|---|
| 23 Nov 2023 | VERIFIED; duration about 2 h per BS (reports range 2 to 5 h) | Business Standard, 23 Nov 2023, https://www.business-standard.com/india-news/irctc-website-down-e-ticket-booking-services-resume-after-2-hour-outage-123112300529_1.html; Business Today, 23 Nov 2023, https://www.businesstoday.in/latest/trends/story/irctcs-e-ticket-booking-gets-temporarily-affected-due-to-technical-reasons-netizens-say-please-fix-quickly-406852-2023-11-23 | BS: down "At around noon"; IRCTC tweet: "E ticket booking has been resumed at 13:55 hrs" | On X: "E-ticket booking is temporarily affected due to technical reasons. Technical team is working on it and booking will made available soon" (via Business Today). BS also says an IRCTC statement cited "maintenance activity". |
| 9 Dec 2024 | VERIFIED; duration about 1 h (Business Today) | India TV, 9 Dec 2024, https://www.indiatvnews.com/technology/news/irctc-stops-many-user-activities-including-new-registration-after-brief-outage-2024-12-09-965325; Business Today, 31 Dec 2024 (link in the 31 Dec row) | BT: "on December 9, users faced issues for an hour, also attributed to maintenance." India TV: problems "began around 10 AM", back "by noon" | Users saw a maintenance message; no formal statement found. |
| 26 Dec 2024 | VERIFIED (about 1.5 h) | Business Standard, 26 Dec 2024, https://www.business-standard.com/india-news/irctc-down-outage-website-app-train-tatkal-eticket-booking-124122600217_1.html | "an outage that lasted approximately one-and-a-half hours"; over 2,500 Downdetector reports | App error: "Unable to perform action due to maintenance activity". BS: "IRCTC is yet to issue an official statement regarding the cause". |
| 31 Dec 2024 | VERIFIED (date); duration not reported | Business Today, 31 Dec 2024, https://www.businesstoday.in/india/story/irctc-website-down-site-and-app-experience-major-outage-ahead-of-new-year-third-in-a-month-459099-2024-12-31 | "A notable outage occurred around 10 AM" (Tatkal); "third such disruption in December" | No official statement in the article. |
| 17 Oct 2025 | VERIFIED; duration roughly 40 min to 1 h (DT Next) | Business Standard, 17 Oct 2025, https://www.business-standard.com/india-news/diwali-rush-irctc-website-crashes-before-tatkal-bookings-users-frustrated-125101700604_1.html; DT Next, 17 Oct 2025, https://www.dtnext.in/news/national/deepavali-rush-as-irctc-crashes-passengers-rush-to-railway-counters-for-tatkal-bookings-849853 | DT Next: "crashed around 11 am (October 17) and remained down for nearly 40 minutes"; bookings "suspended for about an hour" | Error shown: "The server is temporarily unable to serve requests. Error code 109." No official cause found. |
| 25 Oct 2025 | VERIFIED (date); duration "a few hours", not precise | Lokmat Times, 25 Oct 2025, https://www.lokmattimes.com/technology/irctc-down-indian-railways-ticket-booking-website-crashes-again-during-tatkal-hours-amid-chhath-festival-rush-a517 | "the problem began around 10:00 am" (Downdetector) | "no official statement has been issued by IRCTC so far regarding the latest outage." |

Notes:
- For 25 Oct 2025 I could not reach a tier-1 outlet (BS, ET, Mint, The Hindu, NDTV or Moneycontrol). Several of those block automated access, and the LatestLY page ("IRCTC Responds") returned 502. Lokmat Times is the best source I could open.
- 23 Nov 2023: the "technical reasons" wording is IRCTC's own post on X.

---

## 7. PRS hardware stack: Itanium 9340, OpenVMS 8.4, HP RTR, FORTRAN "IMPRESS"

**Status: PARTIALLY VERIFIED.**

- PubAdmin.Institute (dated 9 Dec 2025), https://pubadmin.institute/electronic-governance/evolution-indian-railways-passenger-reservation-system:
  - "blade servers running 64-bit Itanium 9340 processors, using the OpenVMS 8.4 operating system with an in-house CRIS proprietary database and HP Reliable Transaction Router (RTR) as middleware"
  - "an application called IMPRESS (Integrated Multi-train Passenger Reservation System), built in FORTRAN" (in its account, the early VAX/VMS era, c. 1987 to 1989)
- **Officially confirmed (PIB, 06 Aug 2026):** "deployed in 2010 on Itanium servers and the OpenVMS platform". This confirms **Itanium + OpenVMS** only, not the 9340 model, not version 8.4, and not RTR.
- **Vendor confirmation from the earlier Alpha era:** an HP success story, "Indian Railways Runs State-Of-The-Art Passenger Reservation System On HP OpenVMS AlphaServer Systems". I could only read it as a third-party upload on Scribd (https://www.scribd.com/doc/36262386/indiarr), undated, probably early 2000s. It says the system is "powered by HP AlphaServer systems running the HP OpenVMS operating system and HP Reliable Transaction Router (RTR) middleware", and lists software "running OpenVMS, Reliable Transaction Router, DEC 'C', Fortran". This supports RTR and Fortran on the PRS, but on Alpha, before Itanium.
- **Not confirmed by any official or vendor source I found:** the Itanium 9340 model, OpenVMS 8.4, RTR on the current (2010) Itanium system, and the "IMPRESS" name. No HPE or VMS Software Inc case study naming Indian Railways or CRIS turned up.
- **Wording advice:** "Itanium servers running OpenVMS (PIB)". Give the RTR and Fortran lineage as "per an HP case study from the Alpha era", and give the 9340, 8.4 and IMPRESS details as "according to PubAdmin.Institute".

---

## 8. West Central Railway counter token system for Tatkal from 1 Aug 2026

**Status: PARTIALLY VERIFIED. Credible press confirms it. No official WCR or PIB release was found.**

- Free Press Journal (Bhopal), 25 Jul 2026, https://www.freepressjournal.in/bhopal/token-distribution-system-for-tatkal-reservation-on-bhopal-division-to-be-implemented-from-august-1: "The Bhopal Division of West Central Railway is implementing a new token distribution system for Tatkal reservations." It also says: "Tokens will be issued from 8:30 AM to 9:00 AM for AC Tatkal reservations and from 9:00 AM to 9:30 AM for non-AC". It gives a maximum of 10 AC and 15 non-AC tokens.
- Business Today, 29 Jul 2026, https://www.businesstoday.in/india/story/booking-tatkal-tickets-from-aug-1-this-new-railway-rule-could-make-or-break-your-reservation-545636-2026-07-29: "West Central Railway is set to change the Tatkal counter-booking process from August 1, introducing a token-based system". It also says the change "does not affect the current Tatkal ticket booking times."
- WCR's official press-release page (https://wcr.indianrailways.gov.in/documents/press-release) lists only one item (29.10.2026) and has nothing on the token system. I found no PIB release. The IndiaRailInfo item was not checked.
- Scope: counter (PRS) bookings only; online booking is unaffected. One report gives a different non-AC token window (9:30 to 10:00), so treat the slot times as unconfirmed.

---

## 9. IRCTC nightly maintenance window

**Status: VERIFIED as 23:45 to 00:20 (35 minutes).**

- IRCTC official page, https://www.irctc.com/internet-ticketing.php (current; it cites FY 2024-25 data): "The platform provides 24x7 seamless ticketing services, with a brief technical closure of only 35 minutes (23:45 hrs to 00:20 hrs) for system maintenance."
- History: PIB, 26 Feb 2013 (relid=92500) announced "Extending availability of the facility of internet ticketing from 0030 hours to 2330 hours". That was the older, longer closure window, before the current 23:45 to 00:20.
- The 23:30 to 00:30 figure is therefore the pre-2013 / 2013-era availability window. Use 23:45 to 00:20 for the present.

---

## Summary

| # | Claim | Status | Best source |
|---|---|---|---|
| 1 | Offer document: one DC, offsite DR/backup "contemplated", CRIS data centre | VERIFIED (final Prospectus 7 Oct 2019, pp. 26, 28, 127). DRHP itself unreachable | SEBI-hosted Prospectus |
| 2 | NGeT 2,000→7,200/min, 40k→1.2 lakh users, Rs 180 cr | VERIFIED. Live 28 Apr 2014, formal launch 13 Aug 2014. 15,000/min was the 2015 augmentation | IRCTC page; PIB 2013; BS/PTI 13 Aug 2014; Factly 2016 |
| 3 | CAPTCHA on 3 pages, 5-second minimum | VERIFIED with correction: 5 s is the minimum CAPTCHA input time on Passenger and Payment pages only. Source: Lok Sabha AS80 (2018), unreachable | Factly, 8 Feb 2018 |
| 4 | Cloud-native/microservices new PRS | PARTIAL. "Cloud-enabled" and phased Aug 2026 migration official; "microservices" press only; NewsStation 404 | PIB 6 Aug 2026; PIB 7 May 2026 |
| 5 | 25,000→2.25 lakh/min | VERIFIED (DH, 3 Feb 2023). Superseded by 32,000→1.5 lakh+ (PIB 2025/2026) | Deccan Herald; PIB |
| 6 | Outages 23 Nov 2023, 9/26/31 Dec 2024, 17/25 Oct 2025 | VERIFIED. Durations about 2 h, about 1 h, about 1.5 h, n/a, about 40 min to 1 h, a few hours | BS, BT, India TV, DT Next, Lokmat |
| 7 | Itanium 9340 / OpenVMS 8.4 / RTR / FORTRAN IMPRESS | PARTIAL. Itanium + OpenVMS official (PIB). RTR + Fortran in an HP Alpha-era case study. 9340, 8.4, IMPRESS only in PubAdmin | PIB 6 Aug 2026; HP success story (Scribd copy) |
| 8 | WCR Tatkal counter token system from 1 Aug 2026 | PARTIAL. Credible press; no official WCR/PIB release found | FPJ 25 Jul 2026; Business Today 29 Jul 2026 |
| 9 | Nightly maintenance window | VERIFIED: 23:45–00:20 (35 min) | irctc.com internet-ticketing page |
