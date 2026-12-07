# Anti-bot, anti-tout and fraud controls in IRCTC Tatkal booking (2016–2026)

Labels: **Confirmed** = official source, or a press report of a Parliament reply or official briefing that quotes it directly. **Reported** = credible press with no official text. **Inferred** = my own reasoning. Several official primary pages (pib.gov.in, eparlib.nic.in, business-standard.com, factly.in) returned 403 or DNS errors to the fetch tool. Where a figure comes from a press account of a Parliament reply, I say so. The report writer should treat those as "Confirmed via press", not as read from the primary text.

## 1. The adversary: illegal Tatkal software and tout networks

### Takeaway
From at least 2017, tout networks used paid, subscription-style automation tools such as ANMS, MAC, Jaguar, Red Mirchi, Black TS and Real Mango. These tools logged in with many IDs, autofilled forms, beat login and booking CAPTCHAs, and relayed bank OTPs automatically. Sellers ran them as layered distribution businesses with servers abroad. After the 2025 Aadhaar mandate, abuse moved to buying and selling Aadhaar-verified accounts and to autofill browser extensions.

### Cited Findings
- **CBI case, Dec 2017 (Confirmed: CBI statements via press).** CBI arrested Ajay Garg, its own Assistant Programmer, who had worked at IRCTC from 2007 to 2011, and distributor Anil Kumar Gupta. They had built software that gave travel agents illegal access to the Tatkal system. The CBI found 3 agents in Mumbai and 7 in Jaunpur, and raided 14 locations in Delhi, Mumbai and Jaunpur. It seized Rs 89 lakh in cash and Rs 69 lakh in jewellery, and said payments came through bitcoin and hawala. The press did not name the software. — [Scroll, 27 Dec 2017](https://scroll.in/latest/862953/scroll_in)
- **What the 2017 software did (Reported).** Press summaries said it supplied proxy IP addresses, bypassed the CAPTCHA and bank OTP, autofilled forms and allowed logins under multiple IDs. One headline said agents could book 800–1,000 Tatkal tickets "at one go". — [Onmanorama, 27 Dec 2017](https://www.onmanorama.com/news/nation/2017/12/27/cbi-programmer-held-for-building-fake-tatkal-software.html); [The Logical Indian](https://thelogicalindian.com/?p=65528) (single source for 800–1,000, date not verified)
- **Political response, Dec 2017 (Reported).** Railway Minister Piyush Goyal told IRCTC and CRIS to strengthen cyber security. — [Scroll, 27 Dec 2017](https://scroll.in/latest/863006/scroll_in)
- **ANMS / Ghulam Mustafa / Hamid Ashraf, Jan–Feb 2020 (Confirmed: RPF DG Arun Kumar briefings via press).** The RPF arrested Ghulam Mustafa in Bhubaneswar and recovered laptops running the ANMS software. Officials said ANMS bypassed the login CAPTCHA, the booking CAPTCHA and the bank OTP, and claimed it held about 80% of the illegal-booking market. The RPF named Dubai-based Hamid Ashraf as the alleged mastermind and said the money had suspected terror-financing links. Those links are the RPF's allegation and have not been independently confirmed. RPF says it disabled ANMS on 23 Jan 2020 and MAC on 8 Feb 2020. — [Tribune (terror-financing story)](https://www.tribuneindia.com/news/nation/rpf-busts-e-ticket-racket-with-suspected-links-to-terror-financing-29591/amp); [Swarajya](https://swarajyamag.com/insta/rpf-busts-e-ticketing-scam-with-suspected-links-to-terror-funding-money-laundering-3000-bank-accounts-found); [Hindustan Times via PressReader, 22 Jan 2020](https://www.pressreader.com/india/hindustan-times-delhi/20200122/282295322162304)
- **The 2020 crackdown summary (Confirmed: RPF DG via PTI).**
  - Tools named: ANMS, MAC and Jaguar. All three beat the login CAPTCHA, the booking CAPTCHA and the bank OTP.
  - Booking speed: about 2.55 minutes for a genuine user against about 1.48 minutes with the software.
  - Arrests: about 60 illegal agents in two months; 7 on 8 Feb 2020, including Jayanta Poddar; developer Satyawan Upadhyay (MAC); 319 authorised IRCTC agents on 11–12 Feb 2020. 317 user IDs were marked for blacklisting.
  - Market size: the illegal software was estimated to earn Rs 50–100 crore a year.
  - DG Arun Kumar: "not one ticket is being booked through illegal software."
  - — [Onmanorama/PTI, 18 Feb 2020](https://www.onmanorama.com/news/india/2020/02/18/indian-railways-tatkal-ticket-illegal-software.html); same PTI copy at [Business Standard](https://www.business-standard.com/article/pti-stories/railways-roots-out-illegal-softwares-more-tatkal-tickets-for-passengers-now-120021801077_1.html) and [Tribune](https://www.tribuneindia.com/news/nation/railways-roots-out-illegal-software-more-tatkal-tickets-for-passengers-now-43526/amp)
- **South Western Railway "Pakistani software" network, Sept 2020 (Reported: SWR/RPF officials via press).**
  - Structure: touts brought in customers; sellers paid panel developers monthly; developers reported to administrators who ran servers abroad.
  - Scale: about 25,000 hackers and touts, about 3,000 bank accounts, and "hundreds of crores" in black money.
  - Arrests: more than 100 panel developers and software sellers. The case was handed to the CBI.
  - Pricing: tickets resold at 4–5 times the fare.
  - — [The News Minute, 2 Sep 2020](https://thenewsminute.com/news/rpf-bust-cross-border-gang-used-illegal-software-online-train-tickets-132121); [NE Now, 2 Sep 2020](https://nenow.in/top-news/rpf-busts-largest-e-ticketing-scam-of-indian-railways-hackers-found-using-pakistani-software.html/amp/)
- **"Real Mango" (first called "Rare Mango"), Aug–Sep 2020 (Confirmed: RPF via press).**
  - First detected on 9 Aug 2020.
  - Method: it bypassed reCAPTCHA v2 and v3, synced bank OTPs through a companion mobile app that filled them in automatically, and logged in through multiple IDs.
  - Arrests: 50, including system developer Chandra Gupta and business manager Rahul Roy. Live tickets worth about Rs 5 lakh were blocked.
  - The "994 arrested" figure in some headlines covers the wider anti-touting drive, not this one tool.
  - — [Deccan Herald, Sep 2020](https://www.deccanherald.com/india/rpf-disrupts-software-used-for-cornering-confirmed-railway-tickets-884475.html); [BusinessWorld (994 figure)](https://businessworld.in/article/994-held-in-connection-with-software-real-mango-used-to-book-train-tickets-illegally-318243); [LatestLY, Sep 2020](https://www.latestly.com/india/news/rpf-arrests-50-people-for-using-illegal-train-ticket-booking-software-real-mango-during-covid-19-pandemic-2016035.html)
- **RPF's list of known tools (Reported: attributed to RPF).** ANMS / Red Mirchi / Black TS, TikTok, I-Ball, Red Bull, MAC, N-GET, Cycle, Star-V2. A Pune RPF cyber-cell case named Red Mirchi and says it was deactivated. Black TS claimed it could bypass the payment OTP. The search snippets showed this list; I could not open the underlying Rajya Sabha PDF ([eparlib AS184](https://eparlib.nic.in/bitstream/123456789/974951/1/AS184.pdf)). — [Bridge Chronicle (Pune RPF case)](https://www.thebridgechronicle.com/pune/pune-rpf-busts-racket-illegal-software-‘tatkal-ticket’-booking-46775); [Zee News (on Black TS)](https://zeenews.india.com/business/news/companies/softwares-for-booking-railways-tatkal-tickets-cheat-users_1885247.html/amp)
- **Nexus, Sikka V2 and BigBoss (Reported, single source, undated).** RPF arrested a Delhi man who used these tools to create anonymous IRCTC profiles. He was caught after the cyber cell noticed many Tatkal bookings tied to one mobile number. — [MySmartPrice](https://www.mysmartprice.com/gear/?p=349725)
- **"BrahMos" (Reported, Dec 2025).** Patrika named it among the apps touts use, said to cost Rs 99 per PNR. — [Patrika, 20 Dec 2025](https://www.patrika.com/en/national-news/how-do-touts-book-tatkal-tickets-in-just-10-15-seconds-youll-be-shocked-to-know-the-names-of-these-illegal-apps-20090248)
- **Adaptation after the Aadhaar mandate (Reported, Jul 2025).** Within days of the 1 Jul 2025 Aadhaar rule, hackers were taking over Aadhaar-linked IRCTC accounts and changing the registered mobile and email. They sold the IDs on Telegram and WhatsApp for Rs 300–400 each. Sellers also promoted an autofill tool called "Ocean" and a browser extension that fills in login, passenger and payment details and is said to beat CAPTCHAs. — [The Quint, 29 Jul 2025](https://www.thequint.com/news/aadhaar-linked-irctc-accounts-hacked-and-sold-on-telegram)
- **IIT graduate's app case (Reported).** A developer of a booking app that was faster than IRCTC was arrested under a Railways Act provision. — [Inc42](https://inc42.com/buzz/iit-grads-faster-rail-ticket-booking-app-puts-him-behind-bars)
- **Legal basis (Confirmed: IRCTC).** Under Section 143 of the Railways Act, it is illegal to run an unauthorised business of procuring and supplying railway tickets. IRCTC says it may deactivate users found using "illegal automation software/scripting" and release their tickets. — [IRCTC press release (PDF)](https://www.irctc.com/assets/images/pressrelease/IIT_Press_release.pdf)

### Inferences
- The tools fall into three classes. (1) Credential farms: many IDs, sometimes with forged identity documents. (2) Form automation: autofill, pre-filled passenger lists, and in the 2017 case proxy IPs to spread requests. (3) Challenge defeat: CAPTCHA solving and OTP relay through a phone app. Each class matches a later control: ID deactivation and Aadhaar for (1), anti-bot and CDN for (2), and OTP binding plus Aadhaar for (3). (Inferred)
- The business model was B2B SaaS-like: admins, then panel developers, then sellers, then touts. Disabling one tool did not remove the distribution network. The record shows a steady stream of new tool names from 2017 to 2025. (Inferred)

### Gaps
- No source found for "NOVA" or "Tatkal Pro" as named illegal tools. "Red Mirchi" and "Black TS" appear only in the RPF list and in press. Nothing links them to the 2017 CBI case. The request's suggested link of "ANMS/Red Mirchi" to a CBI programmer is not supported: the CBI programmer case is 2017 (Ajay Garg, software unnamed), and ANMS is the 2020 RPF case.
- The software in the 2017 CBI case was not named in any source I could open.

## 2. Countermeasures, with dates

### Takeaway
The defences were built up in layers. CAPTCHA arrived in 2012. CAPTCHA on several pages and minimum-time checks followed around 2017–18. RPF takedowns ran in 2019–2020 alongside the Operation Uplabdh drives. A CDN and Akamai anti-bot layer, AI-based bot detection and mass ID deactivation came in 2025. Aadhaar-only Tatkal began on 1 Jul 2025, Aadhaar OTP and a 30-minute agent embargo on 15 Jul 2025, and Aadhaar OTP was extended to counters. In 2026 a new website cut CAPTCHAs because identity checks now carried more of the load.

### Cited Findings
- **2012 (Reported).** The revised Tatkal scheme added CAPTCHA to stop automated software from cornering tickets. — [Governance Now](https://www.governancenow.com/gov-next/egov/revised-tatkal-scheme-check-touts-gets-underway)
- **About 2017–18 (Reported: Factly summary of official checks, page not openable).** CAPTCHA on the login, passenger-details and payment pages, with a minimum 5-second input time. — [Factly](https://factly.in/these-are-the-checks-put-in-place-to-prevent-misuse-of-tatkal-booking/amp) (via search snippet only)
- **RPF Operation Uplabdh (Confirmed: RPF/Ministry via press).**
  - March 2022 month-long pan-India drive: 1,459 touts arrested, 341 of them authorised IRCTC agents; 1,688 tickets worth Rs 43.42 lakh seized.
  - Western Railway in 2022: 747 arrests and tickets worth about Rs 32 crore seized. The "Rs 32 crore" seems high next to the national drive; check it.
  - Eastern Railway, 1 Apr to 31 Oct 2025: 137 cases and 150 arrests.
  - — [ThePrint/ANI](https://theprint.in/india/rpf-arrested-341-irctc-agents-involved-in-ticket-touting-under-month-long-pan-india-drive-operation-uplabdh/899146/); [Lokmat Times](https://www.lokmattimes.com/national/railway-protection-force-nabs-touts-seizes-1688-tickets-valued-at-over-rs-43-lakh/amp); [Free Press Journal](https://www.freepressjournal.in/amp/mumbai/mumbai-western-railway-seized-illegal-tickets-worth-32-crore-arrested-747-for-touting-in-2022); [NewsDrum](https://www.newsdrum.in/national/rpf-arrests-150-persons-for-ticket-touting-under-er-jurisdiction-official-10625205); [PIB 1855247](https://pib.gov.in/PressReleasePage.aspx?PRID=1855247) (not openable)
- **June 2025 (Reported: Railways/IRCTC figures via press, no named official).**
  - AI-based bot detection.
  - A "leading CDN provider" serves 87% of static content.
  - Users not authenticated with Aadhaar must wait 3 days before booking opening-ARP, Tatkal or Premium Tatkal tickets.
  - — [DeshGujarat, 4 Jun 2025](https://deshgujarat.com/2025/06/04/indian-railways-cracks-down-on-tatkal-booking-bots-2-5-crore-irctc-ids-deactivated/)
- **17 Jun 2025 announcement (Confirmed: Minister Vaishnaw via ANI).**
  - From 1 Jul 2025: online Tatkal on the IRCTC website and app is open only to Aadhaar-authenticated users.
  - From 15 Jul 2025: Aadhaar OTP is mandatory for online Tatkal bookings, and an OTP is required for Tatkal at PRS counters and through agents.
  - Authorised agents cannot book opening-day Tatkal in the first 30 minutes: 10:00–10:30 for AC classes and 11:00–11:30 for non-AC.
  - CRIS and IRCTC were told to make the system changes.
  - — [Tribune/ANI, 17 Jun 2025](https://www.tribuneindia.com/news/business/booking-of-railways-tatkal-tickets-needs-aadhar-based-otp-authentication-from-july-1-ashwini-vaishnaw)
- **Akamai named officially (Confirmed via press of Parliament replies, Dec 2025 and Feb 2026).** Railways says anti-bot tools "such as AKAMAI" filter out non-genuine users. Other layers listed are firewalls, intrusion prevention, CERT-In audits and 24x7 monitoring. — [Millennium Post, 13 Dec 2025](https://www.millenniumpost.in/big-stories/irctc-deactivates-302-cr-suspicious-user-ids-in-less-than-12-months-639567); [Telangana Today, 13 Feb 2026](https://telanganatoday.com/railways-deactivate-3-03-crore-fake-user-ids-to-curb-ticket-fraud-vaishnaw)
- **Aadhaar OTP by train (Confirmed via press of Parliament reply, as of 4 Dec 2025).** Online Tatkal Aadhaar OTP was live on 322 trains, and counter Aadhaar OTP on 211 trains. Note: the 1 Jul 2025 rule made Aadhaar authentication account-wide, but OTP-per-booking appears to have been rolled out train by train. — [Millennium Post, 13 Dec 2025](https://www.millenniumpost.in/big-stories/irctc-deactivates-302-cr-suspicious-user-ids-in-less-than-12-months-639567)
- **Other account controls (Confirmed via press of Parliament replies).**
  - 12,819 suspicious email domains blocked in 2025; 13,343 by 30 Jun 2026.
  - 376 complaints on the National Cyber Crime Portal covering 3.99 lakh suspicious bookings (Feb 2026); 530 complaints by Jul 2026.
  - 6.22 crore accounts put under "revalidation" (Jul 2026).
  - — [Telangana Today, 13 Feb 2026](https://telanganatoday.com/railways-deactivate-3-03-crore-fake-user-ids-to-curb-ticket-fraud-vaishnaw); [Millennium Post, 23 Jul 2026](https://www.millenniumpost.in/nation/bots-accounted-for-over-57-of-railway-booking-requests-in-6-months-669317)
- **New IRCTC website, 15 Jul 2026 (Reported).** Minister Vaishnaw announced a new site with fewer CAPTCHAs. Reports differ: some say CAPTCHAs were "reduced", others that booking would need no CAPTCHA at all. Coverage tied the change to Aadhaar verification and stronger backend security. — [Business Today, 11 Jun 2026](https://www.businesstoday.in/india/story/fed-up-with-captcha-ashwini-vaishnaw-announces-new-irctc-website-by-july-15-536395-2026-06-11); [Business Today, 14 Jun 2026](https://businesstoday.in/india/story/no-more-captchas-crashes-and-tatkal-booking-chaos-irctcs-new-website-arrives-on-july-15-536773-2026-06-14); [Sunday Guardian](https://sundayguardianlive.com/india/irctc-website-goes-live-with-major-upgrade-on-july-15-faster-tatkal-booking-fewer-captchas-fare-calendar-everything-you-need-you-know-237081/)

### Inferences
- By 2025–26 the design moved from friction for everyone (CAPTCHAs, typing-time floors) to identity binding (Aadhaar KYC, OTP to a registered mobile) plus invisible edge bot management (Akamai/CDN). That is why the 2026 site could drop CAPTCHAs. For a system-design write-up, this is the main architectural point. (Inferred)
- The agent embargo moves the rush in time. Authorised agents are kept out of the first 30 minutes, when Tatkal demand peaks. (Inferred)

### Gaps
- I found no primary source dating a "disable autofill" rule, a device-fingerprint or session-binding check, or later CAPTCHA changes (image, math, v2/v3) beyond the 2012, 2017–18 and 2026 milestones. The Real Mango reports imply IRCTC used reCAPTCHA v2/v3 in 2020, but that is inference from attacker descriptions.
- The date Akamai was first deployed is not documented. The June 2025 report calls it only a "leading CDN".
- Official text on how the "AI" detection works is limited to the phrase "sophisticated AI algorithms".

## 3. Numbers: IDs deactivated, bot share, arrests, and the contradictions between them

### Takeaway
Officially, IRCTC deactivated about 2.5 crore IDs by mid-2025. That rose to 3.02–3.04 crore by Dec 2025 to Jul 2026. Bot traffic is about 50% of Tatkal-window logins (June 2025 claim), about 51% of monthly requests in Dec 2025, and 57.74% on average in Jan–Jun 2026. 60.43 billion bot requests were blocked in the six months to Dec 2025. The headline counts drift between sources.

### Cited Findings
- **2.5 crore IDs deactivated (Reported, 4 Jun 2025).** Bots were said to be up to 50% of login attempts in the first 5 minutes of Tatkal. Peak bookings hit 31,814 tickets per minute on 22 May 2025. Average daily logins rose from 69.08 lakh in FY24 to 82.57 lakh in FY25. 86.38% of reserved tickets are booked online. — [DeshGujarat, 4 Jun 2025](https://deshgujarat.com/2025/06/04/indian-railways-cracks-down-on-tatkal-booking-bots-2-5-crore-irctc-ids-deactivated/)
- **"3.5 crore fake IDs" (Reported, 4 Jun 2025, headline only, could not open).** — [Business Standard](https://www.business-standard.com/india-news/irctc-deploys-ai-solution-to-curb-illegal-booking-blocks-3-5-cr-fake-ids-125060401414_1.html); [LatestLY](https://www.latestly.com/agency-news/india-news-irctc-deploys-ai-based-solution-to-curb-illegal-booking-practices-blocks-3-5-crore-fake-ids-6906146.html). **Contradiction:** DeshGujarat gives 2.5 crore on the same day. The 3.5 crore figure never appears in later official replies.
- **About 2.5 crore, Parliament (Confirmed via press, Jul 2025).** Vaishnaw told the Rajya Sabha in the monsoon session, answering MP A.D. Singh, that IRCTC "has recently deactivated over 2.5 crore user IDs" with suspicious credentials. — [Business Standard, 26 Jul 2025](https://www.business-standard.com/india-news/irctc-blocks-25-million-user-ids-reason-ticket-fraud-prevention-125072600601_1.html); [Free Press Journal](https://www.freepressjournal.in/business/indian-railways-deactivates-over-25-crore-indian-railway-catering-tourism-corporation-user-ids)
- **3.02 crore since Jan 2025 (Confirmed via press of Parliament reply, about 11 Dec 2025).** — [Millennium Post, 13 Dec 2025](https://www.millenniumpost.in/big-stories/irctc-deactivates-302-cr-suspicious-user-ids-in-less-than-12-months-639567)
- **3.03 crore in 2025, Rajya Sabha (about 13 Feb 2026).** 60.43 billion (6,043 crore) bot requests were blocked in the six months to Dec 2025. — [Telangana Today, 13 Feb 2026](https://telanganatoday.com/railways-deactivate-3-03-crore-fake-user-ids-to-curb-ticket-fraud-vaishnaw). Some headlines garble this as "60,000 crore bots" — [The Hawk](https://www.thehawk.in/news/science/train-tickets-over-3-crore-suspicious-user-ids-deactivated-60000-crore-malicious-bots-blocked-says-ashwini-vaishnaw). Others turn it into "6 crore bots" — [Trak.in](https://trak.in/stories/railways-blocked-6-crore-bots-from-booking-train-tickets-in-6-months/). Both are unit errors.
- **December 2025 monthly figure (Confirmed: Ministry of Railways via PIB, seen only in a search summary).** 7.25 billion of 14.28 billion requests were bots, about 50.8%. — [PIB 2227511](https://pib.gov.in/PressReleasePage.aspx?PRID=2227511) (403 when fetched; figure from search snippet)
- **January–June 2026, Lok Sabha starred question (Confirmed via press, about 22 Jul 2026).** Monthly average of 8.88 billion bot requests out of 15.38 billion, or 57.74%.

  | Month (2026) | Bot requests | Total requests | Bot share |
  |---|---|---|---|
  | Jan | 7.26 bn | 12.35 bn | 58.78% |
  | Feb | 5.01 bn | 11.01 bn | 45.50% |
  | Mar | 5.71 bn | 12.44 bn | 45.90% |
  | Apr | 10.64 bn | 17.33 bn | 61.39% |
  | May | 12.08 bn | 20.07 bn | 60.18% |
  | Jun | 12.61 bn | 19.12 bn | 65.95% |

  Enforcement as of 30 Jun 2026: 3.04 crore IDs deactivated, 6.22 crore accounts under revalidation, 13,343 email domains blocked and 530 cyber-portal complaints. — [Millennium Post, 23 Jul 2026](https://www.millenniumpost.in/nation/bots-accounted-for-over-57-of-railway-booking-requests-in-6-months-669317); [WION](https://www.wionews.com/india-news/bots-accounted-for-58-of-india-s-rail-booking-requests-here-s-how-centre-is-tackling-this-menace-gravitas-1784834203269) (says "58%")
- **Arrests and seizures (see section 1).**
  - Dec 2017: 2 CBI arrests; Rs 89 lakh cash and Rs 69 lakh jewellery seized.
  - Dec 2019 to Feb 2020: about 60 illegal agents and 319 authorised agents arrested; Rs 3.5 crore of tickets seized in the Mustafa case.
  - Sep 2020: more than 100 developers and sellers in the SWR case; 50 in Real Mango; 994 across the wider drive.
  - Mar 2022: 1,459 touts arrested.
  - Apr–Oct 2025, Eastern Railway: 150 arrests.
  - — sources as cited in sections 1 and 2; Rs 3.5 crore from [Tribune](https://www.tribuneindia.com/news/nation/rpf-busts-e-ticket-racket-with-suspected-links-to-terror-financing-29591/amp) (via search snippet)

### Contradictions flagged
- **IDs deactivated.** 2.5 crore (Jun and Jul 2025) vs 3.5 crore (Business Standard/LatestLY headline, Jun 2025) vs 3.02 crore (Dec 2025) vs 3.03 crore (Feb 2026; a Mar 2026 report says "Jul–Dec 2025") vs 3.04 crore (Jul 2026). The 2.5 → 3.04 sequence is consistent as a running total. The 3.5 crore figure is an outlier.
- **Bot share.** "Up to 50% of logins in the first 5 minutes of Tatkal" (June 2025) measures logins in a narrow window. The 2026 figures (45.5%–65.95%) measure all e-ticketing requests over a month. These are different units and should not be compared directly.
- **Bot volume units.** "60.43 billion" is correct. "60,000 crore" is about 10 times too high. "6 crore" is a misreading.
- **Real Mango arrests.** 50 arrests were tied to the tool. 994 is the whole drive.

### Inferences
- Bot share rose in 2026 even after Aadhaar and Akamai. Edge blocking appears to reject automated requests at volume, not to stop bots from trying. The 6.22 crore "revalidation" figure suggests the fight has moved to account trust. (Inferred)

### Gaps
- There is no official figure for tickets booked by bots, or the share of Tatkal PNRs obtained illegally after 2020.
- Arrest totals are not consolidated nationally across years. Figures are zonal and drive-specific.

## 4. Rate limits, session limits and booking-gap rules made public

### Takeaway
The public record is thin. The documented controls are CAPTCHA plus minimum input time, Aadhaar-gated eligibility, OTP binding, the agent time embargo, and the 3-day wait for users without Aadhaar authentication. I found no official numbers on login throttling, concurrent sessions or per-IP limits.

### Cited Findings
- **5-second minimum CAPTCHA input time, and CAPTCHA on 3 pages.** — [Factly](https://factly.in/these-are-the-checks-put-in-place-to-prevent-misuse-of-tatkal-booking/amp) (snippet)
- **3-day wait** before users without Aadhaar authentication can book opening ARP or Tatkal tickets (Jun 2025). — [DeshGujarat, 4 Jun 2025](https://deshgujarat.com/2025/06/04/indian-railways-cracks-down-on-tatkal-booking-bots-2-5-crore-irctc-ids-deactivated/)
- **30-minute agent embargo** (from 15 Jul 2025). — [Tribune/ANI, 17 Jun 2025](https://www.tribuneindia.com/news/business/booking-of-railways-tatkal-tickets-needs-aadhar-based-otp-authentication-from-july-1-ashwini-vaishnaw)
- **Edge filtering through the CDN and Akamai.** 87% of static content is offloaded to the CDN. — [DeshGujarat](https://deshgujarat.com/2025/06/04/indian-railways-cracks-down-on-tatkal-booking-bots-2-5-crore-irctc-ids-deactivated/); [Millennium Post, Dec 2025](https://www.millenniumpost.in/big-stories/irctc-deactivates-302-cr-suspicious-user-ids-in-less-than-12-months-639567)

### Inferences
- Rate limiting is most likely done inside Akamai's bot manager or the CDN, not stated as user-facing rules. Requests are "blocked", which suggests edge enforcement. (Inferred)

### Gaps
- None of the sources I could open cover: one session per user ID, concurrent-login limits, monthly booking caps per ID (Aadhaar-linked vs unlinked), time gaps between bookings, or per-IP throttling. The monthly caps exist in IRCTC's general rules but were outside the sources I fetched. Factly may list some of these, but it returned 403.

## 5. Official statements on impact for genuine users

### Takeaway
Officials have published two outcome measures. In Feb 2020, RPF compared how long Tatkal quotas lasted before and after the takedowns. In Dec 2025, the government said confirmed Tatkal availability improved in about 65% of the 322 trains with Aadhaar OTP. No official success rate for genuine users has been published.

### Cited Findings
- **RPF, Feb 2020 (Confirmed: RPF via PTI).** How long Tatkal tickets lasted before and after the takedowns:

  | Train | Before | After |
  |---|---|---|
  | Magadh Express | 2 min (26 Oct 2019) | more than 10 hours (10 Feb 2020) |
  | Sampoorna Kranti Express | about 4 min (16 Nov 2019) | 18 min (8 Feb 2020) |
  | Swatantrata Senani Express | about 2 min (16 Nov 2019) | more than 1 hour (8 Feb 2020) |

  — [Onmanorama/PTI, 18 Feb 2020](https://www.onmanorama.com/news/india/2020/02/18/indian-railways-tatkal-ticket-illegal-software.html)
- **Dec 2025 Parliament reply (Confirmed via press).** Confirmed Tatkal availability rose in nearly 65% of the 322 trains where Aadhaar OTP was in place. — [Millennium Post, 13 Dec 2025](https://www.millenniumpost.in/big-stories/irctc-deactivates-302-cr-suspicious-user-ids-in-less-than-12-months-639567)
- **July 2026 Lok Sabha reply.** The press report has no data on genuine users' success or availability. — [Millennium Post, 23 Jul 2026](https://www.millenniumpost.in/nation/bots-accounted-for-over-57-of-railway-booking-requests-in-6-months-669317)
- **Side effect (Reported, Jul 2025).** The Aadhaar mandate shut some legitimate users out and fed a black market in hijacked Aadhaar-verified accounts. — [The Quint, 29 Jul 2025](https://www.thequint.com/news/aadhaar-linked-irctc-accounts-hacked-and-sold-on-telegram)

### Inferences
- "How long the quota lasts" and "share of trains with better availability" are proxies. They do not tell you how likely a genuine user is to get a ticket. A longer quota life can also come from lower demand or from a different measurement day. (Inferred)

### Gaps
- No official before-and-after success rate per genuine login exists.
- The 65% figure has no published method: what "improved" means, or which baseline period was used.
- The full Parliament answer texts (Rajya Sabha Jul 2025, Dec 2025, Feb 2026; Lok Sabha Jul 2026) could not be retrieved from sansad.in or eparlib, so question numbers and exact dates are unconfirmed.
