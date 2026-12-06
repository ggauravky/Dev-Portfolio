# SEO & GEO enhancement: final report (2026-12-07)

Branch: `feat/seo-geo-enhancement`, cut from `main` at `ffceb69`. Nothing is committed, pushed or deployed.
Production: https://ggauravky.vercel.app/. Search Console was accessed read-only (`webmasters.readonly`).
Tool scores below are diagnostic estimates. They don't promise rankings or AI visibility.

## 1. Tools used

| Tool | Version | Status | What it was used for |
|---|---|---|---|
| Claude SEO | 2.7.1 (plugin) | `/seo setup` ok; `/seo doctor`: ready, browser ready, Python 3.14 | Stage 0 static crawl of every page reachable without JS and every sitemap URL (`crawl_site.py`); sitemap discovery |
| GEO SEO Claude | repo `989cae0`, its own Python environment | Python packages import | Citability scorer (5 pages), llms.txt validator, brand scanner, AI-crawler checks |
| Chrome DevTools MCP | 1.15.0, `--isolated` | Connected | Lighthouse (accessibility, SEO, best practices, agentic browsing) on production and the local build, a performance trace, a rendered-head and service-worker check, console |
| GSC MCP | `mcp-search-console` 0.4.2 | Authenticated, read-only | Performance for 7/28/90 days, period comparisons, queries and pages, a 10-URL-per-batch inspection of 46 sitemap URLs plus 7 archived posts, sitemap status |

Raw tool output that was kept: `docs/seo-geo-audit/raw/seo/` (crawl summary) and `raw/geo/` (citability, llms.txt and brand JSON). The Lighthouse HTML reports were not kept; their numbers are below.

## 2. Search Console: real data

**Totals**

| Window | Clicks | Impressions | CTR | Avg. position |
|---|---|---|---|---|
| Last 7 days (Nov 30 – Dec 6) | 11 | 504 | 2.2% | — |
| Previous 7 (Nov 23 – 29) | 8 | 479 | 1.7% | — |
| Last 28 days (Nov 9 – Dec 6) | 38 | 2,029 | 1.9% | 9.8 |
| Previous 28 (Oct 12 – Nov 8) | 24 | 1,133 | 2.1% | ~7.9 |
| Last 90 days (Sep 8 – Dec 7) | 82 | 3,535 | 2.3% | 8.8 |

Compared with the previous 28 days, clicks rose 58% and impressions 79%. Position slipped because the extra impressions came from deeper long-tail positions. By device over the last 28 days: desktop got 21 clicks at position 7.6, mobile got 16 clicks at position **14.7**. Mobile ranking is the weaker side.

**Pages (90 days, without `#` fragments).** Only 15 URLs ever got an impression.

| Page | Clicks | Impressions | CTR | Position |
|---|---|---|---|---|
| `/blog/uber-system-design` | 48 | 2,534 | 1.9% | 9.5 |
| `/` | 28 | 658 | 4.3% | 5.5 |
| `/about` | 3 | 204 | 1.5% | 5.7 |
| `/projects/smartmess` | 0 | 135 | 0% | 4.5 |
| `/privacy` | 1 | 79 | 1.3% | 2.9 |
| `/journey` | 1 | 69 | 1.4% | 9.0 |
| `/projects/real-time-chat-app` | 0 | 54 | 0% | 14.3 |

`/full-stack-development`, `/frontend-development`, `/resume.pdf`, `/projects/kanoon-mate`, `/booknow`, `/ai-data-science-guidance`, `/blog/what-is-mcp` and `/backend-development` each had 20 or fewer impressions.

**Queries (90 days)**
- Biggest opportunity: *"how do ride sharing apps distribute ride requests among drivers?"* had 211 impressions, **0 clicks**, at position 7.1.
- *uber system design*: 173 impressions, 6 clicks, position 12.2. Close variants add about 60 more impressions: *design uber system design*, *system design uber*, *uber high level design*, *uber architecture*.
- *engineering atlas uber system design*: 46 impressions. People search the article under an older series name, "Engineering Atlas".
- **Branded:** *gaurav kumar yadav portfolio* is at position 1 with 12 clicks from 26 impressions. Bare *gaurav kumar yadav* is at position 3.8 (118 impressions, 6 clicks), because other people share the name.
- *ashoksoft technologies* (23 impressions) shows Google already ties the site to the current employer.
- **Cannibalization:** none of note. The Uber post also gets impressions on fragment URLs (`#intro`, `#matching`, `#capacity`); that is Google showing jump links, not competing pages.

**December 3–5 fluctuation**
- Sitewide position was 20.7 and 21.1 on Dec 3–4, against about 8–9 before, and recovered to 11.8 on Dec 5.
- Almost all of it is one page: `/blog/uber-system-design` got 168 impressions at position 21.9 over Dec 3–4, while its fragment URLs stayed at about 8.4.
- The main query *uber system design* was at 18.3 on Dec 3 (only 6 impressions), then back to 7.4 on Dec 4 and 7.6 on Dec 5.
- Impressions on Dec 3 were the highest of the month (118). That pattern means more long-tail and anonymised queries where the page ranks deep, which pulls the average down. It doesn't look like a penalty or a crawl problem; the page was crawled on Dec 4 and is indexed.
- Treat it as ordinary SERP volatility and watch the mobile position.

**Indexing: all 46 sitemap URLs plus 7 archived posts inspected**

| State | Count | URLs |
|---|---|---|
| Submitted and indexed | 14 | `/`, `/about`, `/journey`, `/frontend-development`, `/backend-development`, `/full-stack-development`, `/ai-data-science-guidance`, `/booknow`, `/privacy`, `/blog/uber-system-design`, `/blog/what-is-mcp`, `/projects/smartmess`, `/projects/real-time-chat-app`, `/projects/kanoon-mate` |
| Discovered – currently not indexed | 19 | `/blog`, `/contact`, `/updates`, `/support`, `/refund`, and 14 projects (dev-portfolio-admin-panel, mern-product-store, aireel-studio, glass-morphism-calculator, taskmaster-pro, flappy-bird-game, shopease, focusguard, ziplink, instax, rag-ai-teaching-assistant, mern-linkedin-clone, spotify-clone, insightaudio) |
| URL is unknown to Google | 13 + 7 | `/skills`, `/projects`, `/services`, `/terms`, and 9 projects (notes-app, custom-captcha-generator, pdf-to-audio-book, dishdash, python-grocery-store, buildmyteam, truecert, fire-detection-alert-system, smart-lms); **all 7 archived posts** |

- Rich results report PASS (Breadcrumbs) on every crawled page. None has a canonical or robots problem.
- **Sitemap:** last submitted Dec 2 and downloaded Dec 4, 46 URLs, 0 errors, 0 warnings.
- **Homepage branding:** Google last crawled `/` on **Dec 5**, after the PR #50 branding deploy, so it has fetched the new title, h1 and JSON-LD. Site name and favicon in results update on Google's own schedule (Pending Google processing).

The real SEO bottleneck is **crawl priority, not technical errors.** Google knows about most project pages but doesn't think them worth fetching yet. Two factors are under the site's control:
- What a crawler reads before JS runs was thin, at 45–104 words per case study.
- Several project pages point to source repos that return 404.

Both are addressed below as far as the repo data allows.

## 3. Findings (deduplicated and checked against code, live responses and GSC)

| # | Finding | Evidence | Class | Action |
|---|---|---|---|---|
| 1 | No-JS copy of case studies and `/about` was thin. AI crawlers (GPTBot, ClaudeBot, PerplexityBot) run no JS, so 36–104 words was all they could cite; Google also sees this before rendering. | Claude SEO crawl: 37 of 42 pages under 300 words. `<noscript>` text measured live with a GPTBot user agent. | **Confirmed defect (P1)** | Fixed |
| 2 | `/privacy`, `/refund`, `/support`, `/terms` and `/updates` were orphans in the no-JS HTML. They are in the sitemap, but only the React footer links them. | Claude SEO crawl (`orphan_urls` = 5); GSC shows `/terms` unknown. | **Confirmed defect (P2)** | Fixed |
| 3 | Blog posts linked no other post; case studies linked no related project. | Crawl: posts and projects have 1 inlink each. | **Improvement (P2)** | Fixed |
| 4 | `robots.txt`: named AI groups (GPTBot, ClaudeBot, …) said only `Allow: /`. Under RFC 9309 that group replaces `*`, so `Disallow: /api/` and `/admin` didn't apply to those bots. Also, `Disallow: /api/` blocked `/api/content`, which llms.txt, openapi.json and mcp.json document for agents. | File and spec. All 10 AI user agents tested get 200 on `/`, `/llms.txt`, `/llms-full.txt` and the Uber post. | **Confirmed defect (P2)** | Fixed |
| 5 | Uber post: `<dl>` with a `<p>` child; X/Twitter share link and Copy button accessible names don't contain their visible text. | Chrome DevTools Lighthouse: Accessibility 97, `definition-list` and `label-content-name-mismatch`. | **Confirmed defect (P2)** | Fixed |
| 6 | Dock trigger name "Open menu. Current page: Home" doesn't contain the visible "01 / Home" (WCAG 2.5.3), on every page. | Lighthouse on `/` and the post. | **Confirmed defect (P3)** | Fixed (aria only, no visual change) |
| 7 | Uber title grammar: "Apps like Uber, Lyft **Works**". The excerpt doesn't answer the 211-impression, zero-click query about distributing ride requests. | GSC; live `<title>`. | **Confirmed (P2) + CTR improvement** | Fixed (title and excerpt; h1 follows title) |
| 8 | llms-full.txt still said "AI and Machine Learning Program Certificate — IIT Mandi x Masai School" and "AI/ML Developer & Web Developer". It contradicted the JSON-LD fixed in D-137, and the current role was missing from both llms files. | File vs `src/lib/seo.js` PERSON and journeyData. | **Confirmed defect (P2)** | Fixed |
| 9 | Person JSON-LD had no `worksFor`, though journeyData and About show a current role at Ashoksoft Technologies. GSC shows that name as a query. | `seo.js` | **Improvement (P3)** | Added |
| 10 | Legacy JSON copies (`data/`, `public/data/`, `api/data/`, `backend/data/portfolioData.json`, `public/data/gauravData.json`) still served 3–9 URLs that `linkStatus.js` marks unavailable. The `public/data` files are publicly fetchable. | `unavailableLinksIn` | **Confirmed (P3)** | Dead URL values emptied; the 3 copies stay byte-identical |
| 11 | No automatic check kept llms.txt and llms-full.txt in step with the data. They were hand-maintained and had drifted (#8). | — | **Regression risk** | New build gate |
| 12 | 7 archived posts | GSC: all **unknown to Google**, 0 impressions in 90 days; not in sitemap; unlinked | **No change** | Rule from SEO_FINAL_REPORT applied. With no indexing or impressions, there is nothing to surface or suppress yet. |
| 13 | 19 "Discovered – not indexed" and 13 "unknown" sitemap URLs | GSC | **Pending Google processing** (+ #1 and #3 help) | Owner may request indexing for `/projects` and `/blog`; see §6 |
| 14 | Lighthouse "ARD manifest invalid" (agentic browsing) | Lighthouse 13 | **Optional / rejected for now** | `/.well-known/ard.json` is a draft spec; adding an unverified manifest isn't warranted |
| 15 | Citability averages: home 62.5, about 53, Uber 43.9, MCP 45, smartmess 31 | GEO scorer | Diagnostic only | The scorer averages per passage, so adding many short factual list items lowers the average even as citable facts grow (see §4) |

Checked and **not** a defect:
- Production performance. Uber post trace: LCP 426 ms (TTFB 39 ms with the service worker warm), CLS 0, render-blocking savings 0 ms. PSI 100/100 as of Dec 4. No change was made for score's sake.
- Service worker `portfolio-offline-v8` controls the page, with no console errors.
- Rendered head equals static head (title, canonical, robots, one h1, JSON-LD: WebSite, Person, WebPage, BreadcrumbList, BlogPosting).
- Titles and descriptions: no duplicates or missing values across the 42 crawled pages.
- llms.txt passes the GEO validator (10 sections, 36 links).
- AI crawler access: all 200.
- IIT Mandi wording on About ("Minor in AI & Data Science, in progress") versus journeyData ("Minor in Artificial Intelligence, completed 2025"). The knowledge base records these as two separate programmes, so this is left for the owner to confirm (§6), not "fixed".

## 4. Changes made

| Area | Files |
|---|---|
| No-JS case studies: problem, team, what it does, architecture, key decisions, lessons, tech, links, and 3 related projects by category | `scripts/route-heads.js` |
| No-JS `/about` from shared data; About facts moved verbatim into a data module | `src/data/aboutData.js` (new), `src/pages/About.jsx` |
| No-JS posts link the other published posts and `/projects`; every route lists Updates, Support, Privacy, Terms and Refund | `scripts/route-heads.js` |
| Home no-JS block: current role, both Engineering Notes, secondary links | `index.html` |
| robots.txt: one AI group repeating the `*` rules, plus OAI-SearchBot, Claude-SearchBot, Claude-User and Perplexity-User; `Allow: /api/content` | `public/robots.txt` |
| Accessibility: metric `<dl>` structure, share-link name, Copy button name, dock trigger name | `StructuredArticleContent.jsx`, `BlogPost.page.css`, `ArticleShare.jsx`, `Dock.jsx` |
| Uber post title and excerpt | `src/data/blogs/uber-system-design.json`, llms files |
| Person `worksFor` | `src/lib/seo.js` |
| llms.txt and llms-full.txt identity facts; `/.well-known/llms.txt` mirror | `public/llms*.txt`, `public/.well-known/llms.txt` |
| Dead URLs in legacy JSON | 5 JSON files (21 lines changed in total) |
| Chat assistant consistency: 13 changed texts re-embedded | `lib/chat/corpus-index.json` |
| CSP hash for the route-shell inline script, which embeds post titles | `vercel.json` |
| **Regression protection** | `scripts/sync-ai-resources.mjs` (new; build gate `--check`, `npm run sync:ai`). `scripts/seo-check.mjs` now fails on: an orphaned sitemap URL in the no-JS HTML, a case study whose no-JS copy lacks its problem or solution, and any robots group missing the `/api/` and `/admin` rules. `package.json` build chain. |
| Decision log | `docs/DECISIONS.md` (D-138) |

Not done (out of scope or owner-only): dock label "Blog" vs "Engineering Notes"; making the 404 repos public; screenshots; Search Console writes.

## 5. Before and after

| Measure | Before (production) | After (local build) | Tool |
|---|---|---|---|
| No-JS words, `/projects/smartmess` | 73 | 499 | GPTBot-UA fetch vs `dist/` |
| No-JS words, `/projects/kanoon-mate` | 104 | 519 | same |
| No-JS words, `/projects/truecert` | 45 | 344 | same |
| No-JS words, `/projects/real-time-chat-app` | 67 | 367 | same |
| No-JS words, `/about` | 36 | 160 | same |
| No-JS words, `/` | 148 | 194 | same |
| Orphan sitemap URLs (no-JS HTML) | 5 | 0 | Claude SEO crawl → `seo-check` |
| Lighthouse Accessibility, Uber post (mobile) | 97 (3 failing audits) | **100** | Chrome DevTools MCP |
| Lighthouse Accessibility, `/` (mobile) | 100 (dock mismatch flagged) | 100 (none flagged) | Chrome DevTools MCP |
| Lighthouse SEO, `/` and post | 100 / 100 | 100 / 100 | Chrome DevTools MCP |
| robots groups missing `/api/` rules | 7 | 0 | `seo-check` |
| llms files contradicting Person JSON-LD | 2 facts | 0 | `sync-ai-resources --check` |
| GEO citability average: home / about / smartmess / Uber | 62.5 / 53 / 31 / 43.9 | 62.5 / 35 / 32 / 43.5 | GEO scorer (per-passage average) |

Caveats:
- Local Best Practices is 74 only because `vite preview` is plain HTTP and has no backend or `/api` (console 404s). Production was 100.
- The `/about` citability average fell because the scorer averages passage scores, and the new no-JS copy adds short list items. The number of citable facts went up. This is why GEO scores are treated as estimates.
- Search Console effects can only be measured after deploy and recrawl.

## 6. Test results (this branch)

| Gate | Result |
|---|---|
| `npm run build` (image variants, share images, sitemap, chat-index check, **AI-resource check**, Vite, CSP hashes, seo-check) | Pass: 46 sitemap URLs OK, 63 HTML files match CSP |
| `npm run check:seo` | Pass |
| `npm run test:seo:rendered` (local Chrome) | Pass: 46 routes OK after JS |
| `npm run test:blog` | 14/14 pass |
| `npm run test:chat` | 171/171 pass |
| `npm run test:github` | 16/16 pass |
| `npm run check:design` | 0 hits |
| `cd backend && npm test` (backend data touched) | 198/198 pass |
| `npm run chat:index -- --check` | Up to date (332 chunks, version `52d1be6c5ef2c190`) |
| `git diff --check` | Clean |

## 7. Owner actions and blockers

1. **Review, then commit and deploy** this branch. Nothing was committed.
2. After deploy, in Search Console, request indexing once each for `/projects`, `/blog` and `/skills` (URL Inspection → Request indexing). Don't repeat it. They hold the internal links to the rest of the site, and `/projects` and `/skills` are still unknown to Google.
3. **Dead source repos (owner decision, unchanged).** 8 projects link repos that return 404: pdf-to-audio-book, taskmaster-pro, glass-morphism-calculator, custom-captcha-generator, shopease, flappy-bird-game, dishdash, python-grocery-store. Make them public, or decide to remove the case studies. Thin pages with dead sources are a likely reason Google deprioritises crawling them.
4. **IIT Mandi wording:** confirm whether the About page's "Minor in AI & Data Science (in progress)" and the completed "Minor in Artificial Intelligence (2025)" are two programmes. The site and the knowledge base currently treat them as two.
5. **Carried over:** InsightAudio Streamlit app is private; pythonanywhere demo is down; no Smart LMS screenshot exists; Dock label "Blog" vs "Engineering Notes".
6. **Optional:** `--no-performance-crux` for the DevTools MCP if CrUX lookups aren't wanted.

**Waiting on Google:**
- Site name and favicon.
- Indexing of the 32 not-indexed URLs.
- The rewritten Uber title and snippet.
- The `worksFor` entity signal.

## 8. 30-day organic plan

This plan is based on the data above. It makes no ranking promises.

| Week | Action | Leading indicator |
|---|---|---|
| 1 | Deploy, then request indexing for `/projects`, `/blog` and `/skills`. Note the Uber post's CTR baseline (1.9%) and its CTR for the "distribute ride requests" query (0%). | Coverage: `/projects` moves from "unknown" to "indexed". Query CTR above 0. |
| 1–2 | Add a short, direct answer paragraph near the top of the Uber matching section. The title already covers "distribute ride requests among drivers"; this answers it plainly (it's also the most citable passage for AI answers). Mention "Engineering Atlas" once if that series name is still the owner's, since 46 impressions search for it. | Impressions on matching and dispatch queries; AI-answer citations (spot-check Perplexity and ChatGPT search) |
| 2–3 | Publish one companion system-design post in the same cluster from real study notes, for example geospatial indexing (H3/geohash) or surge pricing. Both are sections of the Uber post and searchers already find them through it. Link it both ways with the Uber post. | New post indexed within 2 weeks; Uber-post fragment impressions shift to the new URL |
| 3 | Improve mobile, where position is 14.7 against 7.6 on desktop. Check the Uber post's mobile SERP snippet and its fold: the first paragraph should answer the query. | Mobile average position for the Uber post |
| 4 | Pick 3 of the best indexed-but-quiet case studies (smartmess: 135 impressions at position 4.5 and 0 clicks; real-time-chat-app; kanoon-mate). Sharpen their titles and descriptions around what people search ("hostel mess management system", and so on) using only repo facts. | CTR on those pages above 0 |
| Ongoing | Each month, compare 28-day periods: clicks, impressions, indexed count (currently 14/46) and branded position for *gaurav kumar yadav* (currently 3.8). | Indexed count rising; branded position at 1–2 |
