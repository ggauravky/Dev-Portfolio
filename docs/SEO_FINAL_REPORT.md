# SEO final stabilization — report (2026-12-04)

Branch `fix/seo-final-stabilization`, cut from `main` @ 21449d4 (#46). **Nothing is committed, pushed, merged or deployed.** Decision log: D-137.

Status labels: **Completed** (changed on this branch), **Verified** (checked, already correct, no change), **Pending Google Processing**, **Blocked**, **Requires Owner Decision**.

## 1. Confirmed issues and root causes

| # | Issue | Evidence | Root cause | Status |
|---|---|---|---|---|
| 1 | Home h1 reads "Gaurav Kumar YadavGaurav Kumar Yadav" | Live HTML for Googlebot, `/` | `HeroName` rendered an `sr-only` copy **plus** an `aria-hidden` per-letter copy; crawlers read both | Completed |
| 2 | Person JSON-LD claims BBDU as `alumniOf` | Live JSON-LD; journeyData: BCA "In Progress", Sep 2024 – Mar 2027 | `alumniOf` means a former student; the degree is unfinished | Completed |
| 3 | `hasCredential` named "AI and Machine Learning Program" / "IIT Mandi x Masai School" | journeyData `iitmandi-ai-minor-2025` | Name didn't match the repo record ("Minor in Artificial Intelligence", "IIT Mandi × NSDC × Masai School", Completed) | Completed |
| 4 | Chat assistant could cite 10 known-dead links | `corpus-index.json` held them; the list lived only in `seo.js` | No shared source of truth between the site and `lib/chat` | Completed |
| 5 | InsightAudio demo sends visitors to a sign-in gate | `insightaudio.streamlit.app` → 303 `share.streamlit.io/-/auth/app` → login loop (a sleeping app serves a 200 wake page instead) | Streamlit app is private/viewer-restricted | Completed (hidden); owner action to restore |
| 6 | Journey "Source" link to `github.com/ggauravky/Kanoon-Mate` is 404 | Live check | Wrong repo name; projectsData uses `Kanoon-Mate-HackethonProject` (200) | Completed |
| 7 | KB source link `Dev-Portfolio/blob/main/src/data/portfolioData.json` is 404 | Live check | File lives at `data/portfolioData.json` (200) | Completed |
| 8 | Smart LMS og:image / JSON-LD image is stock "Projects section coming soon" art | `smart-lms.png` | Placeholder treated as a real project image | Completed (metadata only); screenshot Blocked |
| 9 | Intermittent `bug 11` chat test failure | Failed 3/3 at 23:1x IST, passed later; reproduced deterministically by pinning `Date.now` 35 min before IST midnight | Test clock started at `Date.now()` and advanced 61 s per question; near midnight IST the conversation straddled the date line and "summarise **today**" correctly excluded yesterday's turns | Completed |
| 10 | Dock labels `/blog` "Blog"; titles, breadcrumbs, footer and noscript say "Engineering Notes" | `Dock.jsx` `DOCK_PAGES` | Dock widths are tuned per label (`--hb`); renaming is a design change | Requires Owner Decision |
| 11 | `llms-full.txt` listed the InsightAudio demo and nine `Demo: #` placeholders | File | Hand-maintained | Completed |

Not defects (verified, no change):
- **Site name / favicon / sitelinks in Google.** Live `/` (Googlebot UA): `<title>` "Gaurav Kumar Yadav | AI/ML & Full Stack Developer"; WebSite `name` "Gaurav Kumar Yadav", `alternateName` ["ggauravky", "ggauravky.vercel.app"]; `og:site_name`, `application-name`, manifest `name`/`short_name` all "Gaurav Kumar Yadav"; self-canonical. Icons: `favicon.ico` (16/32/48), `favicon-48/96.png` (48×48, 96×96, multiples of 48 as Google requires), `apple-touch-icon`, `icon-192/512`, all 200, byte-identical to the repo's portrait renders, `max-age=86400`. `robots.txt` allows `/` for `*` (Googlebot and Googlebot-Image fall in that group); no `X-Robots-Tag` anywhere. → **Pending Google Processing**: Google recrawls favicons and re-evaluates site names on its own schedule; neither is under the site's control.
- `public/favicon.svg` (the Monograph arch) is still served but **not linked** as an icon; it is the offline connectivity probe in `offline.html`/`sw.js` (D-067). Left as is.
- **Sitelinks** are algorithmic. The site already gives Google every signal it uses: Home links in-body to Projects, About, Skills, Journey, Engineering Notes and Contact with descriptive labels; the footer nav and every route's `<noscript>` list them in the preferred order with each page's own name; breadcrumbs use the same names. No page was removed or noindexed. → **Pending Google Processing**.
- **Sitemap `lastmod`** is already content-derived: only `/blog` (latest post date) and the two published posts carry it; every other URL omits it (no reliable date). **Verified**.
- **All 46 sitemap URLs live**: 200, self-canonical, `index, follow`, no `X-Robots-Tag`, exactly one h1; only `/` had the doubled h1 (#1). **Verified**.
- **Security headers & caching** (live): HSTS preload, CSP with hashes, `X-Frame-Options: DENY`, `nosniff`, Referrer/Permissions policies on every response; `sw.js` `no-store`; HTML `max-age=0, must-revalidate`; unknown routes return real 404s. **Verified**.
- **Author bio** existed on every article; it is now one shared constant (see fixes). **Completed**.

## 2. Fixes implemented

1. **Home h1** (`HeroName.jsx`, static shell in `index.html`): a single per-letter copy of the name with `aria-label` on the h1. The S6 weight-axis motion and the visual are unchanged (checked in the browser). Text is now "Gaurav Kumar Yadav" once.
2. **Person schema** (`src/lib/seo.js`): `alumniOf` removed, `affiliation: BBDU` kept; `hasCredential` renamed to the completed Minor in AI. A comment says when to add `alumniOf` back (degree awarded).
3. **Shared author bio**: `AUTHOR_BIO` in `seo.js`, used by the article footer (`BlogPost.jsx`) and an "About the author" block in each post's no-JS copy (`route-heads.js`). Same facts as the Person node; same visual design.
4. **One dead-link list** `src/lib/linkStatus.js` (`UNAVAILABLE_LINKS`, `isLiveLink`, `withoutUnavailableLinks`): `seo.js`/`projects.js` (UI buttons, shells, JSON-LD) and `lib/chat` (`records.js` drops them; `corpus.js` replaces them in every chunk/record string with "(link currently unavailable)"). `npm run chat:index -- --check` (inside `npm run build`) now **fails** if a listed URL reaches the index. Data strings are unchanged, so restoring a repo is a one-line removal.
5. **InsightAudio demo** added to that list; journeyData Kanoon-Mate repo URL and the KB source path corrected; `Live demo: #` no longer leaks into chat text.
6. **Chat index regenerated** with `npm run chat:index` (key read from `.env.local` by the script, never printed): 17 changed texts re-embedded; 332 chunks, 112 FAQ keys, version `ba6b05afe9be6d6a`.
7. **Smart LMS placeholder** excluded from og:image/JSON-LD (falls back to the default portrait OG). The site still shows it until a real screenshot exists.
8. **`llms-full.txt`**: InsightAudio demo line and nine `Demo: #` lines removed.
9. **Chat test flake**: `chat-overhaul.test.mjs` clock fixed at 09:30 IST (same pattern as `chat-stabilization.test.mjs`); **new** test covers the midnight case on purpose ("summarise today" across IST midnight covers only today's 2 questions; the whole-conversation summary covers both days). No assertion weakened.
10. **Static SEO check** (`scripts/seo-check.mjs`, runs in `npm run build`) now also fails on: doubled or empty h1 text; `og:url` ≠ canonical, wrong `og:site_name`, missing `og:title`; same-site links in the prerendered markup (noscript included) with no page/file; JSON-LD graph problems (duplicate `@id`, dangling `{"@id"}` references, unordered/off-site/non-existent breadcrumbs, last crumb ≠ page, BlogPosting without headline/datePublished/author or with non-ISO dates, `alumniOf` naming an organisation whose degree journeyData lists as in progress). Existing checks kept (canonical, noindex, unique title/description, one Person/WebSite, share image exists/has size/≤ 5 MB, warning > 1 MB).
11. **Rendered SEO check** (`scripts/seo-rendered.mjs`) now also fails on: doubled h1 text, `noindex` after JS, JSON-LD after JS that doesn't parse or lacks exactly one Person and one WebSite.
12. **CI** (`.github/workflows/ci.yml`): after `npm run build`, runs `test:blog`, `test:chat` (offline, mocked providers) and `test:seo:rendered` with the runner's preinstalled Google Chrome via `CHROME_PATH` (no new action, no download, 10-minute timeout, explicit error if Chrome is missing).
13. **CSP**: the route-shell inline script changed (InsightAudio's shell no longer has a demo button), so its hash was regenerated with the documented `csp-hashes --write`; 1 of 3 hashes changed in `vercel.json`. `csp-hashes` check passes over 63 HTML files.
14. **Home noscript**: "AiReel" → "AIReel" (data spelling).

## 3. Files modified

- `src/lib/linkStatus.js` (new), `src/lib/seo.js`, `src/components/home/HeroName.jsx`, `src/pages/BlogPost.jsx`, `src/data/journeyData.js` (one URL)
- `index.html` (home shell h1, noscript spelling)
- `scripts/route-heads.js`, `scripts/seo-check.mjs`, `scripts/seo-rendered.mjs`, `scripts/build-chat-index.mjs`, `scripts/chat-overhaul.test.mjs`
- `lib/chat/corpus.js`, `lib/chat/records.js`, `lib/chat/knowledge-base.json` (2 source URLs), `lib/chat/corpus-index.json` (regenerated)
- `public/llms-full.txt`, `vercel.json` (one CSP hash), `.github/workflows/ci.yml`
- `docs/DECISIONS.md` (D-137), this report

`src/data/projectsData.js` is untouched. Build outputs (`public/sitemap.xml`, image variants) regenerate unchanged.

## 4. Before / after measurements

**Production, PageSpeed Insights web UI, Lighthouse 13.6.0, 2026-12-04 23:35 IST (current `main`, before this branch):**

| `/` | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| Mobile | 100 | 100 | 100 | 100 | 0.9 s | 0.9 s | 50 ms | 0 |
| Desktop | 100 | 100 | 100 | 100 | 0.2 s | 0.2 s | 40 ms | 0.004 |

Field data (CrUX): **none** — "No Data" (not enough real-user traffic), so INP is **not measurable** in the field. The keyless PSI API returned 429 (daily quota); the web UI run for `/projects/smartmess` did not finish in the hidden browser pane, so it has no production number today.

Previous production numbers (2026-12-02, local Lighthouse against live): `/` mobile 99 (LCP 1.89 s), `/about` 98, `/blog/what-is-mcp` 98, `/projects/smartmess` mobile 93 (LCP 2.92 s); desktop 100.

**This branch, `vite preview` on this machine, Lighthouse 13.6.0, median of 3:** see the table in §4a (filled from the run). Local mobile TBT (300–430 ms) is higher than production PSI (50 ms) because of this machine's CPU under simulated 4× throttling with other processes running; treat local numbers as relative. Local Best Practices is 96 only because `vite preview` does not serve the Vercel function `/api/github-activity` (404 in the console); production is 100.

### 4a. Local Lighthouse (this branch)

| Route | Form | Runs | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS | Transfer |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 3/3 | 90 | 100 | 96 | 100 | 1.07 s | 1.07 s | 428 ms | 0 | 186 KB |
| `/` | desktop | 3/3 | 100 | 100 | 96 | 100 | 0.33 s | 0.33 s | 28 ms | 0.003 | 186 KB |
| `/about` | mobile | 3/3 | 91 | 100 | 96 | 100 | 1.17 s | 1.20 s | 390 ms | 0 | 185 KB |
| `/about` | desktop | 3/3 | 100 | 100 | 96 | 100 | 0.37 s | 0.53 s | 10 ms | 0 | 185 KB |
| `/projects` | mobile | 3/3 | 93 | 100 | 96 | 100 | 1.15 s | 1.15 s | 313 ms | 0 | 187 KB |
| `/projects` | desktop | 3/3 | 100 | 100 | 96 | 100 | 0.34 s | 0.36 s | 1 ms | 0 | 187 KB |
| `/projects/smartmess` | mobile | 3/3 | 89 | 100 | 96 | 100 | 1.18 s | 2.19 s | 405 ms | 0 | 193 KB |
| `/projects/smartmess` | desktop | 3/3 | 100 | 100 | 96 | 100 | 0.34 s | 0.72 s | 0 ms | 0 | 193 KB |
| `/blog/what-is-mcp` | mobile | 3/3 | 89 | 100 | 96 | 100 | 1.09 s | 2.50 s | 352 ms | 0 | 234 KB |
| `/blog/what-is-mcp` | desktop | 3/3 | 100 | 100 | 96 | 100 | 0.34 s | 0.56 s | 1 ms | 0 | 234 KB |

Targets: SEO 100 ✔ (every run); Performance ≥ 90: production `/` 100 ✔; local mobile 89–93, held down by this machine's TBT (300–430 ms vs 50 ms in production PSI); SmartMess local mobile LCP 2.19 s (2.20 s on 2026-12-02), MCP post 2.50 s. LCP ≤ 2.5 s ✔ (local worst case at the limit); CLS ≤ 0.1 ✔; INP — no field data; lab TBT 40–50 ms in production. Broken internal links: 0 (static and rendered checks over all 46 URLs).

Not changed (no confirmed problem): bundles (~186 KB transferred for `/`), fonts (3 self-hosted woff2, preloaded), images (AVIF/WebP variants), animations. `label-content-name-mismatch` (informational, not scored) flags the Dock trigger, whose aria-label "Open menu. Current page: Home" doesn't contain the visible "01 / Home" index; pre-existing, left for a design pass.

## 5. Test results (this branch)

| Gate | Result |
|---|---|
| `npm run build` (image variants, share images, sitemap 46 URLs, chat-index check, vite build, CSP check, seo-check) | Pass |
| `npm run check:seo` | 46/46 OK |
| seo-check negative test (8 injected regressions in `dist/`: doubled h1, `alumniOf`, broken link, dangling `@id`, noindex, wrong canonical, non-ISO date, wrong `og:site_name`) | 8/8 caught, then clean |
| `npm run test:seo:rendered` (headless Chrome, all sitemap URLs) | 46/46 OK |
| `npm run test:blog` | 14/14 |
| `npm run test:chat` | 171/171 (was 170 + 1 new); `chat-overhaul` 32/32 at 7 pinned wall-clock starts incl. the formerly failing 35 min before IST midnight |
| `npm run chat:index -- --check` | up to date; no dead links |
| `npm run check:design -- --all` | 0 hits |
| `npm run test:github` | 16/16 |
| CSP hash check | 3 hashes match, 63 HTML files |
| `backend: npm test` (auth, payments, APIs; no backend file changed) | 198/198 |
| `git diff --check` | clean |
| Live link recheck (227 external URLs from data, KB, llms files) | see §6 |

GitHub Actions on `main` @ 21449d4: "CI Build & Quality Gate" success. Vercel: production deployment of `main` @ 21449d4 READY. The new CI steps have **not run on GitHub yet** (needs a push); the Chrome lookup uses the ubuntu-24.04 image's preinstalled `google-chrome`.

## 6. External dependencies and owner actions

| Item | Status |
|---|---|
| Google site name "Gaurav Kumar Yadav", portrait favicon, sitelinks | **Pending Google Processing.** Optional, once: Search Console → URL Inspection → `/` → Request indexing (don't repeat). |
| 8 GitHub repos still 404 (PDF to Audio Book, TaskMaster Pro, Glass-Morphism Calculator, Custom CAPTCHA Generator, ShopEase, Flappy Bird, DishDash, Python Grocery Store); `My-all-*` now redirect to `Python-Projects` / `Html-Css-Js-Projects`, also 404 | **Requires Owner Decision**: make public (then remove from `linkStatus.js`, run `npm run chat:index`) or confirm removal. Repo visibility not changed. |
| `gauravky.pythonanywhere.com` demo 404 | **Blocked** (owner to restore or drop) |
| InsightAudio Streamlit app behind a sign-in gate | **Requires Owner Decision**: in Streamlit Community Cloud set the app to public, then remove it from `linkStatus.js` |
| Smart LMS real screenshot | **Blocked**: no demo (`#`), no screenshot in the repo or its README; never fabricated |
| Render demos (chat app, MERN product store, LinkedIn clone, Spotify clone) | Slow cold starts (free tier); not dead |
| LinkedIn 999 / LeetCode 403 | Bot blocking of automated checks; the profiles exist |
| JSON copies `data/`, `public/data/`, `api/data/portfolioData.json`, `backend/data/*`, `public/data/gauravData.json` still contain the dead URLs | **Requires Owner Decision**: no code reads them (the KB labels them historical/legacy), so they were reported, not rewritten |
| Dock label "Blog" vs "Engineering Notes" | **Requires Owner Decision** (design) |
| 7 archived posts | **Requires Owner Decision**, see below |
| Production PSI for `/projects/smartmess`, CrUX field data/INP | **Blocked** (PSI API quota; no field data yet) |

**Archived posts — evidence and recommended policy.** All 7 return 200, are self-canonical and indexable, have correct author/dates and full no-JS text, are outside the sitemap and have no internal links. Length: 318–413 words for five (`traditional-cybersecurity-dead-ai-revolution`, `hidden-ai-war-cybercriminals-2025`, `ai-inside-every-tool-future`, `learning-to-code-beyond-syntax`, `certificates-computer-science-2025-guide`), 630 (`india-talent-ai-chatgpt-deepseek-future`) and 813 (`stop-asking-which-language-is-best`). Recommendation: keep every URL live (preserves any backlinks; nothing deleted). Then decide from Search Console, not guesswork: open Pages → filter `/blog/` for these slugs. If they are indexed and get impressions, list them on `/blog` as "Archive" and in the sitemap. If they are "Crawled – currently not indexed" or have no impressions after 3 months, set `noindex, follow` on the short generic ones and keep the two longer, first-person posts. Both are one-line data changes; nothing was changed here.

## 7. Production deployment readiness

Ready to ship after owner review: every local gate passes, no dependency added, design/UI/branding/URLs/favicon filenames unchanged, CSP hashes valid, backend untouched. Risks: low. The h1 is now named by `aria-label` (screen readers announce "Gaurav Kumar Yadav"); the CI job's Chrome step is proven locally (Windows) but not yet on the GitHub runner. After merge: watch the first CI run and the Vercel deploy, then re-run PSI for `/` and `/projects/smartmess`.

## 8. SEO maintenance guide

- **Every change:** `npm run build` (runs sitemap, chat-index freshness + dead-link guard, CSP and static SEO checks); then `npm run test:seo:rendered` (needs Chrome; CI runs it).
- **New route:** `src/App.jsx` + `STATIC` in `src/lib/seo.js` + rewrite in `vercel.json` (see CLAUDE.md). The build fails if it lacks a canonical, a single h1, Open Graph or valid JSON-LD.
- **A link dies or comes back:** edit `src/lib/linkStatus.js` only, then `npm run chat:index`. Hand-edit `public/llms-full.txt` to match.
- **Changed inline script** (route shells, boot script): `node scripts/csp-hashes.mjs --write` after the build, and commit `vercel.json`.
- **Data or KB edit:** `npm run chat:index` (needs `GEMINI_API_KEY` in `.env.local`), commit `lib/chat/corpus-index.json`.
- **Degree awarded (BCA, expected March 2027):** set journeyData status to Completed, then add `alumniOf` and a degree credential in `PERSON`; the check allows it automatically.
- **New article:** structured JSON in `src/data/blogs/`, `status: 'published'` puts it in the sitemap with its own `lastmod`; run `npm run test:blog`.
- **Search appearance:** don't rename branding, favicon files or URLs to chase Google; changes there reset Google's caches. Check Search Console monthly (Pages, Enhancements, Core Web Vitals once field data exists).
