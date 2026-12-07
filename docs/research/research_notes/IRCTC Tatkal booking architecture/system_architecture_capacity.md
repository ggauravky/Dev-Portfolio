# IRCTC / CRIS PRS: system architecture and capacity (history to Dec 2026)

Labels: **Confirmed** = official or primary (PIB, Ministry, IRCTC, CRIS, Parliament, prospectus). **Reported** = credible press. **Inferred** = my reasoning. "(snippet)" means the claim came from a search-result excerpt of that page and I could not open the full page (pib.gov.in, deccanherald.com and business-standard.com returned HTTP 403 to the fetcher). Check snippet items before quoting them.

## 1. How the IRCTC website and app connect to the CRIS PRS, and who owns what

### Takeaway
CRIS (the Railway Ministry's IT arm) built and maintains the PRS, the core inventory, seat allocation and ticketing system, and it also built IRCTC's Next Generation e-Ticketing (NGeT) system. NGeT is the internet front end and connects at the back end to the PRS. IRCTC owns the customer channel (irctc.co.in, the Rail Connect app, user IDs, payments, anti-bot policy). The e-ticketing system has historically been run in-house by CRIS from a data centre on CRIS premises.

### Cited Findings
- **Confirmed:** The PRS "was developed and is maintained by the Centre for Railway Information Systems (CRIS)". For online reservations, passengers reach the PRS through IRCTC's website and mobile app. PIB Research, "From Queues to Clicks", 6 Aug 2026. — [PIB PDF](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf)
- **Confirmed:** The PRS manages booking, modification, cancellation, seat allocation, waitlists, RAC, reservation charts and enquiries across counters, websites and apps (same PIB document, 6 Aug 2026). — [PIB PDF](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf)
- **Reported (secondary, Wikipedia):** NGeT is "an Internet-based e-ticketing reservation system developed for IRCTC" that "connects at the back-end to PRS". It cites archived Indian Railways and IRCTC pages. — [Wikipedia: CRIS](https://en.wikipedia.org/wiki/Centre_for_Railway_Information_Systems)
- **Confirmed (snippet):** A 2016 PIB clarification on the IRCTC e-ticket website says the "ticketing system is managed in-house by CRIS, the IT arm of Indian Railways. The Data centre is in the premises of CRIS." — [PIB relid=144930](https://www.pib.gov.in/newsite/PrintRelease.aspx?relid=144930&reg=3&lang=2)
- **Confirmed (snippet):** IRCTC's Draft Red Herring Prospectus (21 Aug 2019) lists reliance on IT for internet ticketing as a risk. It says "a new data center was set up by CRIS" for high daily volumes, and that "the Company is currently contemplating for an additional data centre and separate offsite storage and back-up systems… such measures have not yet been implemented." — [IRCTC DRHP, Aug 2019](https://d2un9pqbzgw43g.cloudfront.net/main/IRCTC-LIMITED-DRHP_20190823183900.pdf); final [Prospectus](https://idbicapital.com/pdf/IRCTC%20Limited%20-Prospectus.pdf)
- **Confirmed:** IRCTC channels are the website www.irctc.co.in and the Rail Connect app (Android/iOS). — [IRCTC Internet Ticketing page](https://irctc.com/internet-ticketing.php) (FY2024-25 data, accessed Dec 2026)
- **Confirmed:** Rail Connect (2017) brought PRS services to smartphones. RailOne (CRIS-built integrated app, July 2025) has 4.55 crore downloads (to 22 July 2026) and about 9.65 lakh ticket bookings a day. The beta of a redesigned IRCTC website launched in July 2026 "will be integrated with the next-generation PRS". — [PIB PDF, 6 Aug 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf)
- **Reported:** The beta IRCTC website launched 15 July 2026 (fewer pop-ups and CAPTCHAs, combined availability across classes). Trak.in, 26 Aug 2026. — [Trak.in](https://trak.in/stories/irctc-to-upgrade-ticket-booking-system-promises-faster-tatkal-bookings-and-fewer-website-disruptions/)

### Inferences
- The architecture is two-tier. IRCTC/NGeT handles user sessions, login, payment and anti-bot work. The CRIS PRS is the authoritative seat inventory. The Tatkal ceiling is therefore set by both the NGeT front end and the PRS transaction rate. The PRS is also shared with counter (PRS terminal) bookings and with RailOne.
- RailOne (CRIS) books reserved tickets through the same PRS without going through IRCTC's own app. The PRS is now a multi-channel back end, not an IRCTC-only one.

### Gaps
- I found no public interface specification for the NGeT-to-PRS link (protocol, middleware, sync or async). The full 2016 PIB clarification and DRHP technology section could not be fetched, so they are quoted from snippets.
- How cost and revenue are split between IRCTC and CRIS for hosting NGeT was not found.

## 2. PRS history and platforms (1985 to present)

### Takeaway
The PRS began at New Delhi in 1985-86, spread to Mumbai, Kolkata and Chennai in 1987 and Secunderabad in 1989, and was networked nationally as CONCERT (VAX/VMS to Alpha/VMS) by 1999. It runs FORTRAN/C applications on OpenVMS with HP/Compaq RTR middleware and a CRIS proprietary database. The current generation, deployed in 2010, runs on Itanium servers with OpenVMS and is being replaced by a "cloud-enabled" next-generation PRS, with phased train migration from August 2026.

### Cited Findings
- **Confirmed:** "The existing PRS, deployed in 2010 on Itanium servers and the OpenVMS platform, was designed for a different scale of digital demand. It is now being upgraded to a cloud-enabled, next-generation reservation system." PIB, 6 Aug 2026. — [PIB PDF](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf)
- **Confirmed:** Official milestone table: 1986 PRS introduced; 1990s network expanded across zones; 2002 internet booking; 2014 NGeT; 2025 RailOne plus next-gen PRS announced; Aug 2026 phased migration of trains to the upgraded PRS. Nationwide networking was "through the Country-wide Network for Computerised Enhanced Reservation and Ticketing (CONCERT)". — [PIB PDF, 6 Aug 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf)
- **Date conflict, Confirmed:** A 2003 PIB release says computerised PRS was first introduced in New Delhi in 1985-86. Other sources give 18 Oct 1985 as the New Delhi pilot. The 2026 PIB document says 1986. — [PIB 2003 archive](https://archive.pib.gov.in/release02/lyr2003/rsep2003/11092003/r110920031.html); [PubAdmin.Institute](https://pubadmin.institute/electronic-governance/evolution-indian-railways-passenger-reservation-system)
- **Reported (secondary, sources include IIT Kanpur SATHEE, Wikipedia, PIB; updated 9 Dec 2025):** 18 Oct 1985 New Delhi pilot on an HP 1000 mini-computer. Mumbai Jun 1987, Calcutta Jul 1987, Chennai Oct 1987 on VAX/VMS. Secunderabad Jul 1989 as the fifth node, on a Cyber system. CONCERT prototype tested at Secunderabad Jan 1995. The five nodes were networked under CONCERT by 18 Apr 1999, with an upgrade from VAX/VMS to Alpha/VMS. — [PubAdmin.Institute](https://pubadmin.institute/electronic-governance/evolution-indian-railways-passenger-reservation-system)
- **Reported (same secondary):** Current stack: blade servers with 64-bit Itanium 9340 processors, OpenVMS 8.4, a CRIS proprietary database, HP Reliable Transaction Router (RTR) middleware, and the IMPRESS application in FORTRAN. Network: Cisco routers on 2 Mbps DoT lines in a mesh using TCP/IP and DECnet. — [PubAdmin.Institute](https://pubadmin.institute/electronic-governance/evolution-indian-railways-passenger-reservation-system)
- **Reported (Wikipedia):** PRS (CONCERT) is written in C and FORTRAN on Digital's OpenVMS with RTR middleware. It "interconnects the four regional computing systems" (New Delhi, Mumbai, Kolkata, Chennai) and reserves over 1.6 million berths a day. Note: this says four centres, not five, and leaves out Secunderabad. — [Wikipedia: CRIS](https://en.wikipedia.org/wiki/Centre_for_Railway_Information_Systems)
- **Reported:** The Railway Minister said the existing PRS (since 1986) is getting its "biggest" upgrade, rebuilt with "significantly higher capacity", with trains to shift gradually from August 2026. Outlook, 8 Jun 2026. — [Outlook India](https://www.outlookindia.com/national/indian-railways-to-launch-biggest-reservation-system-upgrade-since-1986-from-august)
- **Reported:** A CRIS official described the new PRS as microservice-based and cloud-native, integrating with RailOne, and expected it to go live early the following year (single interview). — [NewsStation](https://newsstation.media/latest-news/indian-railways-set-for-major-overhaul-of-passenger-reservation-system-after-30-years-says-cris-official/siddharatha/) (snippet; not fetched)

### Inferences
- The platform line is: HP 1000 (1985) → VAX/VMS (1987) → Alpha/VMS (1999, CONCERT) → Itanium/OpenVMS 8.4 (2010) → cloud-enabled next-gen PRS (2025-26). The OpenVMS lineage (DEC → Compaq → HP) lasted about 35 years. Its end is a main driver of the rewrite, since Itanium was discontinued industry-wide. That last point is my inference; no official source states it.
- Official sources say "cloud-enabled" but do not name a provider (public cloud, MeghRaj/NIC, RailTel or CRIS private cloud).

### Gaps
- No official primary source found for the 2010 Itanium migration vendor or contract value (for example, an HP case study).
- No source confirms whether the new PRS keeps the regional-node model or uses a single national inventory, or which database it uses.
- No confirmed go-live completion date for the migration. The August 2026 start is official; the CRIS official's "early next year" full go-live is unconfirmed.

## 3. Next Generation e-Ticketing (NGeT), 2014

### Takeaway
NGeT went live on 28 April 2014, raising stated capacity from 2,000 to 7,200 tickets/min and concurrent users from 40,000 to 1.2 lakh, at a reported cost of Rs 180 crore. CRIS built it. Later official figures put NGeT at 25,000 to over 30,000 tickets/min.

### Cited Findings
- **Confirmed:** "The Next generation e-ticketing system (NGeT) was launched on 28/04/2014… The capacity was increased from 2000 tickets in a minute to 7200 tickets in a minute." Indian Railways Knowledge Portal blog. — [IR blog](http://www.blog.indianrailways.gov.in/ministry-of-railways-takes-measures-on-irctc-website-to-control-ticket-booking-using-automated-software/) (snippet). The same portal reportedly also gives "15000 tickets in a minute" (a later figure or a contradiction).
- **Confirmed:** IRCTC: the e-ticketing system moved to NGeT on 28 April 2014. Internet ticketing began in August 2002 with 27 tickets on day one. — [IRCTC](https://irctc.com/internet-ticketing.php)
- **Reported (snippet, Aug 2014 coverage):** NGeT cost Rs 180 crore and supports 1.2 lakh concurrent users, up from 40,000. — [GKToday](https://www.gktoday.in/ministry-railways-launches-improved-e-ticketing-system/); [Musafirnamah](https://www.musafirnamah.com/railways-launch-next-gen-irctc-e-ticketing-system/)

### Inferences
- The 2014 "concurrent users" figure (1.2 lakh) is the only official-era concurrency number I found. No later concurrency figure was published.

### Gaps
- The NGeT vendor or partners (hardware, application server, database) are not publicly documented in what I could reach.
- The Rs 180 crore figure was not verified against a primary PIB release.

## 4. Stated capacity numbers over time (with contradictions)

### Takeaway
Booking-rate figures have gone 2,000/min (pre-2014) → 7,200/min (2014) → 15,000 → 25,000/min (Parliament, about 2021-25) → peak 28,000 (PRS) / 30,155 (NGeT, 12 Mar 2025) → "32,000" (PIB Aug 2026) / "37,000" (IRCTC via Trak.in, Aug 2026). The next-gen PRS target is variously "over 1 lakh" / ">4x", 1.25 lakh, or 1.5 lakh/min. These differ because they measure different layers (NGeT vs PRS) and come from different dates.

### Cited Findings (chronological)
| Date / source | Figure | Label |
|---|---|---|
| Pre-28 Apr 2014 | 2,000 tickets/min; 40,000 concurrent users | Confirmed (snippet) — [IR blog](http://www.blog.indianrailways.gov.in/ministry-of-railways-takes-measures-on-irctc-website-to-control-ticket-booking-using-automated-software/); [GKToday](https://www.gktoday.in/ministry-railways-launches-improved-e-ticketing-system/) |
| 28 Apr 2014 NGeT | 7,200 tickets/min; 1.2 lakh concurrent users | Confirmed / Reported (snippet), same sources |
| Undated, IR portal | 15,000 tickets/min | Confirmed (snippet), conflicts with 7,200 — [IR blog](http://www.blog.indianrailways.gov.in/ministry-of-railways-takes-measures-on-irctc-website-to-control-ticket-booking-using-automated-software/) |
| Nov 2021 (Standing Committee on Railways, via PRS India summary) | PRS: >1 crore transactions/day, max 28,000 transactions/min | Reported (secondary) — [PubAdmin.Institute](https://pubadmin.institute/electronic-governance/evolution-indian-railways-passenger-reservation-system) |
| Parliament (Minister's reply; about 2021-22) | IRCTC site can book 25,000 tickets/min | Reported (snippet) — [Trak.in search summary / RRB exam portal](https://rrbexamportal.com/next-generation-e-ticketing-system-by-irctc) |
| Deccan Herald (about 2022-23) | Plan to raise booking capacity from 25,000 to 2.25 lakh/min | Reported (snippet; article blocked) — [Deccan Herald](https://www.deccanherald.com/amp/national/railways-to-upgrade-ticket-booking-capacity-to-225l-a-minute-1187527.html) |
| 21 Mar 2024 | Hourly record 1,85,513 e-tickets in 10:00-11:00 Tatkal hour | Confirmed — [IRCTC](https://irctc.com/internet-ticketing.php) |
| 6 Mar 2025 | Daily record 16,17,404 e-tickets | Confirmed — [IRCTC](https://irctc.com/internet-ticketing.php) |
| 12 Mar 2025, 10:01 | Per-minute record 30,155 tickets; NGeT "capable of handling more than 30,000 bookings per minute" | Confirmed — [IRCTC](https://irctc.com/internet-ticketing.php) |
| 2025 (Vaishnaw in Parliament, via PIB PRID 2154363) | Present PRS ~25,000 tickets/min; upgraded system ">4x" (reported as >1 lakh/min) | Confirmed (snippet) — [PIB 2154363](https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2154363&reg=48&lang=2); [Madhyamam](https://madhyamamonline.com/india/indian-railways-to-boost-ticket-booking-capacity-fourfold-with-prs-upgrade-1436022) |
| 1-2 Jul 2026, CRIS MD G.V.L. Satya Kumar (PTI) | Current 25,000/min → new PRS up to 1.25 lakh/min | Reported — [Daily Excelsior/PTI, 2 Jul 2026](https://www.dailyexcelsior.com/modernised-railway-passenger-reservation-system-will-handle-up-to-1-25-lakh-ticket-bookings-per-minute-cris/amp) |
| 6 Aug 2026, PIB | Existing 32,000 bookings/min → "over 1.5 lakh"; enquiries 4 lakh/min → "over 40 lakh"/min | Confirmed — [PIB PDF](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf) |
| 26 Aug 2026, IRCTC via Trak.in | NGeT now about 37,000 tickets/min; target >1 lakh/min; about Rs 150 crore spent on servers, storage, network and software | Reported — [Trak.in](https://trak.in/stories/irctc-to-upgrade-ticket-booking-system-promises-faster-tatkal-bookings-and-fewer-website-disruptions/) |

Online share and volume:
- **Confirmed:** Online (web plus app) share of reserved tickets was 82.68% in FY24 and 86.38% in FY25. E-tickets: 4,530 lakh (FY24) and 5,065 lakh (FY25). Average 13.88 lakh e-tickets/day in FY25. App share of e-tickets 53.80% in FY25. 14.63 crore app downloads by 31 Mar 2025. Daily maintenance window 23:45-00:20. — [IRCTC](https://irctc.com/internet-ticketing.php)
- **Confirmed:** Jun 2025 to Jun 2026: 65.08 crore reserved tickets, 57.90 crore (89%) online. PRS serves 20.5 lakh+ passengers a day; about 73% of PRS transactions are cashless. — [PIB PDF, 6 Aug 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf)
- **Reported:** About 88% of bookings online (Jun 2026). — [Outlook](https://www.outlookindia.com/national/indian-railways-to-launch-biggest-reservation-system-upgrade-since-1986-from-august)

Contradictions to flag:
- **Current capacity:** 25,000 (Parliament 2025; CRIS MD Jul 2026) vs 32,000 (PIB Aug 2026) vs >30,000 (IRCTC NGeT page) vs 37,000 (IRCTC via Trak.in, Aug 2026). Observed peak: 30,155/min.
- **Target:** >1 lakh / ">4x" (2025) vs 1.25 lakh (CRIS, Jul 2026) vs >1.5 lakh (PIB, Aug 2026) vs the older 2.25 lakh plan (Deccan Herald).
- **2014 NGeT capacity:** 7,200 vs 15,000 on the same Indian Railways portal.
- **Number of PRS regional centres:** five (Delhi, Mumbai, Kolkata, Chennai, Secunderabad, per PubAdmin) vs four (Wikipedia).

### Inferences
- The 25,000 figure is most likely the long-cited PRS/NGeT design figure. 30,155 is the measured NGeT peak. 32,000 and 37,000 look like post-2025 hardware-upgrade figures for the existing setup. This reconciliation is my inference, not an official one.
- The PIB 1.5 lakh figure (Aug 2026) is the latest and most authoritative target. The 1.25 lakh CRIS figure came one month earlier.

### Gaps
- No official logins-per-minute figure found. No post-2014 concurrent-session figure found.
- I could not reach the primary Parliament (Lok Sabha/Rajya Sabha) answer text, because pib.gov.in blocked the fetch.

## 5. Infrastructure: data centres, cloud, CDN, DNS, DDoS, anti-bot

### Takeaway
NGeT has been hosted at CRIS data centres (CRIS premises, New Delhi), with an additional CRIS data centre noted in 2019 and DR described as only "contemplated" at that time. Akamai is officially confirmed for anti-bot, with an enterprise CDN, secure DNS and WAF stack. An active-active DR site at Secunderabad was reported in 2026. The next-gen PRS is officially "cloud-enabled", with no provider named.

### Cited Findings
- **Confirmed (snippet):** A PIB release (13 Feb 2026, PRID 2227511) says Aadhaar-based OTP verification was introduced for online Tatkal, "Anti-bot solutions such as AKAMAI are deployed to filter non-genuine users", and an enterprise CDN, anti-bot, secure DNS and WAF stack is in place. It reports 60.43 billion malicious bot requests blocked in the six months to Dec 2025. — [PIB 2227511](https://pib.gov.in/PressReleasePage.aspx?PRID=2227511)
- **Reported:** IRCTC uses Akamai for bot mitigation and content delivery. About Rs 150 crore has been invested in servers, storage, networking and software. An active-active disaster-recovery setup with a backup site expected at Secunderabad. Tighter bot and agent checks at the 08:00, 10:00 and 11:00 windows. Trak.in, 26 Aug 2026. — [Trak.in](https://trak.in/stories/irctc-to-upgrade-ticket-booking-system-promises-faster-tatkal-bookings-and-fewer-website-disruptions/)
- **Reported:** IRCTC deployed a "Content Delivery Network (CDN) & advanced anti-bot technology" (no vendor named). 3.03 crore suspicious IDs deactivated, 4.86 crore flagged for revalidation, 12,819 email domains blocked in 2025. Only Aadhaar-verified users can book Tatkal/ARP on opening days. Millennium Post, 19 Feb 2026. — [Millennium Post](https://www.millenniumpost.in/amp/business/irctc-ramps-up-website-tightens-tatkal-access-648992)
- **Confirmed:** Aadhaar-authenticated Tatkal from July 2025, with OTP verification added later against bots. — [PIB PDF, 6 Aug 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf)
- **Reported:** Bots made up to about 50% of login attempts in the opening Tatkal minutes (Minister). Deactivated-ID counts vary: 2.5 crore (Jun 2025) vs 3.02-3.03 crore (2026). — [DeshGujarat, 4 Jun 2025](https://deshgujarat.com/2025/06/04/indian-railways-cracks-down-on-tatkal-booking-bots-2-5-crore-irctc-ids-deactivated/); [NewsBytes](https://www.newsbytesapp.com/news/india/ashwini-vaishnaw-says-over-half-irctc-booking-attempts-were-bots/tldr)
- **Confirmed (snippet):** 2016: data centre on CRIS premises. 2019 DRHP: new CRIS data centre set up; additional DC and offsite backup only "contemplated". — see Section 1 sources.
- **Confirmed:** Next-gen PRS is "cloud-enabled". — [PIB PDF, 6 Aug 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf)
- **Reported:** An IRCTC website crash just before Tatkal during the Diwali rush (Business Standard, about 17 Oct 2025; article blocked, headline only). — [Business Standard](https://www.business-standard.com/india-news/diwali-rush-irctc-website-crashes-before-tatkal-bookings-users-frustrated-125101700604_1.html)

### Inferences
- From 2014 to about 2025 there was effectively no geographically separate active DR for NGeT. That follows from the 2019 DRHP wording and from the 2026 reports describing active-active DR as new work. This is inferred.
- Edge mitigation (Akamai CDN, bot manager, WAF, DNS) is used to cut Tatkal-minute load before it reaches NGeT and PRS. 60 billion blocked requests in six months shows how much of peak traffic is non-human.

### Gaps
- No public evidence that IRCTC or the PRS uses AWS, Azure or GCP. The new PRS cloud provider (government/MeghRaj, RailTel, CRIS private cloud, or public) is not named.
- No documented details on the mobile-app backend, separate from NGeT.

## 6. 2023-2026 upgrades: the new PRS and NGeT upgrades

### Takeaway
In 2025 the government announced a CRIS-led next-generation PRS: replacement of hardware, software, network, security and functionality, moving from Itanium/OpenVMS to a cloud-enabled (reportedly microservices) platform. Official targets: over 1.5 lakh bookings/min and over 40 lakh enquiries/min (PIB, Aug 2026). Phased train migration began in August 2026. Separately, IRCTC upgraded NGeT (about Rs 150 crore, Akamai, active-active DR) and launched a beta website in July 2026 that will integrate with the new PRS.

### Cited Findings
- **Confirmed:** 2025: development of a next-gen PRS with "significantly enhanced booking and enquiry capacity" announced. Aug 2026: phased migration of trains started. Targets: >1.5 lakh bookings/min (vs 32,000) and >40 lakh enquiries/min (vs 4 lakh), plus a multilingual interface. — [PIB PDF, 6 Aug 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc202686945401.pdf)
- **Confirmed (snippet):** Vaishnaw in Parliament (2025): CRIS is running the overhaul, covering "upgradation and replacement of hardware, software, network equipment, security infrastructure and functionalities". The present PRS handles about 25,000 tickets/min and the upgrade is designed for more than four times that. — [PIB 2154363](https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2154363&reg=48&lang=2)
- **Reported:** CRIS MD at the 41st foundation day (1 Jul 2026): new PRS up to 1.25 lakh/min. RailOne has 4.35 crore downloads and about 10 lakh transactions a day. — [Daily Excelsior/PTI, 2 Jul 2026](https://www.dailyexcelsior.com/modernised-railway-passenger-reservation-system-will-handle-up-to-1-25-lakh-ticket-bookings-per-minute-cris/amp)
- **Reported:** Minister's review on 8 Jun 2026: trains to shift gradually from August, with no disruption to passengers. — [Outlook](https://www.outlookindia.com/national/indian-railways-to-launch-biggest-reservation-system-upgrade-since-1986-from-august)
- **Reported:** Unverified blog claims that a 1.25 lakh/min platform has already "launched" are not backed by official statements. — [RailMitra](https://www.railmitra.com/blog/irctc-upgrade-boosts-capacity-1-25-lakh-tickets-per-min); [Samachar News](https://thesamacharnews.com/irctc-new-booking-system-2026-tatkal-upgrade/)

### Inferences
- The new PRS (CRIS, inventory and back end) and the NGeT upgrade (IRCTC front end) are parallel programmes. Front-end capacity (about 37,000/min) stays well below the back-end target (1.25-1.5 lakh/min), so NGeT or the new IRCTC portal could become the Tatkal bottleneck after migration. This is inferred.

### Gaps
- No official budget for the new PRS was found. The Rs 150 crore figure is for IRCTC's NGeT upgrade, not the PRS.
- No CAG report on PRS or IRCTC IT was found in this pass.
- No official completion date for the full PRS migration, and no post-migration Tatkal peak figure, as of the sources found (latest: 26 Aug 2026).
