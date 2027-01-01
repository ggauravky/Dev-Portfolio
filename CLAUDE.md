# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Frontend (repo root, ESM):
- `npm run dev` - Vite dev server on :5173
- `npm run build` - generates image variants and `public/sitemap.xml`, runs `vite build`, then the CSP-hash check and `scripts/seo-check.mjs` (per-URL head/JSON-LD/share-image check; `npm run check:seo` alone). This is the only CI gate (`.github/workflows/ci.yml`, Node 22).
- `npm run test:auth` - Google sign-in client: nonce handling, One Tap moments and prompt pauses; `/login` states and the `/backend` proxy
- `npm run test:blog` - `node --test scripts/blog-data.test.mjs`
- `npm run test:passkeys` - passkeys and My Activity (D-257) in real Chrome on the production build, through the proxy (D-256). Run `npm run build` first; needs the test MongoDB below
- `npm run test:botid` - bot check: verdict policy, protected routes, browser side (D-200)
- `npm run test:resilience` - missing app files after a deploy (`chunkRecovery.js`, wrap optional lazy parts in `Optional`, D-237), request deadlines and error kinds, sign-in status text, chat stream failures (D-198). Call the API through `src/lib/request.js`, never a bare `fetch`
- `npm run test:search` - search entries, ranking and typos. In `src/data/commandRegistry.js` the `social-*` entries also feed the assistant's index
- `npm run test:copy` - the shared `CopyButton` in real Chrome: success, failure, repeated presses, reduced motion. Copy only through it (D-230). Offer the email only through `EmailAction` (D-232)
- `npm run test:menu` - the stitched phone menu in real Chrome: open, choose a page, Esc, fast taps, back, widening (D-246). Its motion is in `menuMotion.ts`; never measure an SVG path while it moves
- `npm run test:fold` - Home's folded services in real Chrome: folded first, opening, closing, focus, the visit (D-247)
- `npm run test:arrival` - how a page arrives on refresh and page change, in real Chrome (D-250). Its script, `src/lib/pageArrival.js`, is inlined in every page: after changing it run `npm run build:csp`
- `npm run test:journey` - Journey's groups, photo sizes, certificates and rows, and the popup's previous and next in real Chrome (D-251). A new Journey picture goes in `src/data/journeyPhotos.js` with its size; its strip copy is made by `scripts/generate-image-variants.js`
- `npm run test:unfold` - sections that open and close, in real Chrome. Use `controls/Disclosure` or `lib/unfold.ts` for a new one (D-245)
- `npm run test:documents` - certificates and letters: files, light copies. Link to one only through `DocumentLink` and list it in `src/data/documents.js` (D-238)
- `npm run test:home` - Home's skill links and GitHub graph squares
- `npm run test:notfound` - the 404: closest-page matching; the static and in-app pages stay in step
- `npm run test:services` - shown prices equal checkout's, refund wording is the same everywhere (also a build check, D-208)
- `npm run test:checkout` - one key per checkout, across retries and reloads
- `npm run test:seo:rendered` - after a build: headless-Chrome check of every sitemap URL after JS (head kept, one h1, internal links resolve). Needs local Chrome (`CHROME_PATH`).
- `npm run check:seo:live` - after deployment: read-only GET checks of the production sitemap, raw HTML, same-origin links and static assets, with representative Googlebot user-agent probes. Run with `-- --expect-local` to also require the deployed sitemap to match the current source registry. Runs separately from the offline build.

Backend (`cd backend`, CommonJS, separate `package.json`/`node_modules`):
- `npm run dev` (nodemon) / `npm start` - Express on :5000
- `npm test` - runs `node --test` over `backend/tests/`. One file: `node --test tests/payment.test.js`. One test: `node --test --test-name-pattern="<name>" tests/payment.test.js`
- `*.mongo.test.js` need a loopback MongoDB on port 39173 (`mongod --dbpath <empty dir> --port 39173 --bind_ip 127.0.0.1`) and skip without one; `REQUIRE_TEST_MONGO=1` makes that a failure
- `npm run preflight` - environment/config sanity check
- `test:email`, `test:razorpay`, `test:email:templates`, `email:reconcile`, and `payments:reconcile` hit real external services (Brevo, Razorpay, MongoDB). Don't run them unless asked.

There is no linter or formatter configured.

## Architecture

There are three deployables:
1. **React SPA** (`src/`) on Vercel. It talks to the backend through `import.meta.env.VITE_API_URL` (the origin only, with no `/api` suffix).
2. **Express API** (`backend/server.js`) on Render. It connects to MongoDB, Razorpay, Brevo SMTP (NodeMailer), Cloudinary avatars and Google Identity.
3. **Vercel serverless functions** (`api/`): `content.js` serves `public/llms-full.txt` and `[...path].js` is the JSON 404 catch-all.

`api/backend.js` (`/backend/*`) forwards signed-in API calls to Render so cookies are first-party (D-194); use `API_BASE` from `src/services/apiBase.js` for them, and extend its allowlist when adding a route.

`server.js` mounts only the contact and newsletter (saved data: admin reads and unsubscribe only, D-207), auth, blog, activity and payment routers. The backend has no AI chat endpoint (the old one was removed in `0d4b615`; its leftovers were deleted on `fix/backend-hardening`). The site assistant is the Vercel function `api/chat.js`, with its logic in `lib/chat/` (router, memory, structured records, evidence, limits; D-134) and every limit in `lib/chat/config.js`; run `npm run test:chat`. Counts and filters come from the structured `records` in the index, never from a model. Each kind of answer is a file in `lib/chat/operations/`; booking, payment and refund wording is shared with the pages in `src/data/bookingHelp.js` (D-237). `npm run chat:misses` lists the questions it could not answer; `npm run licences:sync` refreshes project licences (D-244). Score changes with `node scripts/chat-score.mjs`; never tune on `scripts/chat-eval/holdout.mjs`. Its main source is the owner's knowledge base `lib/chat/knowledge-base.json` (D-109): after editing it or the site data, run `npm run chat:index` (needs `GEMINI_API_KEY` in `.env.local`) so `corpus-index.json` is re-embedded. Express 4 doesn't catch async rejections, so wrap any async handler without its own try/catch in `utils/asyncHandler.js`; an unhandled rejection shuts the production process down.

**Adding a client route:** register it in `src/App.jsx`, add it to `src/prerender.tsx` and `scripts/og/covers.mjs` if it is public, add its title/description to `STATIC` in `src/lib/seo.js`, add it to `src/lib/routeChunks.js` and `ROUTE_CHUNKS` in `src/main.jsx` if it has a static shell (D-224), and add an explicit rewrite to `/<route>/index.html` in `vercel.json`. The build (`scripts/route-heads.js`) writes `dist/<route>/index.html` with that route's own head (title, canonical, OG, JSON-LD) for every entry in `src/lib/seoRoutes.js`; dynamic routes (`/projects/:slug`, `/blog/:slug`) rewrite to `/<path>/index.html`, so an unknown slug has no file and returns the real 404. A route without a rewrite returns a 404 in production.

The full payment and auth design is in `docs/ARCHITECTURE.md`. These invariants matter when editing:
- **Payments:** the price always comes from `backend/data/servicePricing.json`, and amounts sent by the browser are ignored. The checkout callback is not proof of payment. `/api/payment/verify` and the Razorpay webhook (raw-body signature check, idempotent on `x-razorpay-event-id`) both go through the single finalizer in `services/payment/paymentFinalizationService.js`. A failed email must never change the paid state.
- **Auth:** the Google ID token is verified server-side and users are matched on Google `sub` (`User.googleId`). The session is a backend-issued JWT in the HttpOnly cookie `portfolio_session`, so frontend JS never sees it. State-changing auth routes require an exact trusted `Origin` (`config/trustedOrigins.js`, `AUTH_ALLOWED_ORIGINS`), and wildcard origins are rejected on purpose. The frontend fetches the Google client ID from `GET /api/auth/config`, so there is no `VITE_GOOGLE_CLIENT_ID`. Every Google credential must carry a single-use nonce from `POST /api/auth/google/nonce` (D-190), and logout revokes the session's `jti`; both live in the `SpentAuthToken` collection. One Tap is behind `GOOGLE_ONE_TAP_ENABLED` on the backend. `/login` uses the server-side code flow with PKCE (`services/auth/googleOAuthService.js`, D-194); its callback redirects only to the fixed `/login?status=` paths. Passkeys (D-256, `PASSKEYS_ENABLED`) only sign in to existing accounts; changing them needs `requireRecentGoogle`, and their rpID and origin come from `FRONTEND_URL`, never the request.
- Secrets never go in `VITE_*` variables. Env vars are documented in `docs/DEPLOYMENT.md` and `backend/.env.example`.

## Content and data

- **Blog:** current articles are structured JSON in `src/data/blogs/*.json` (with `sections[].blocks`). Each one is imported into `src/data/blogsData.js` and run through `normalizeStructuredArticle`, which computes `readTime` and `date`. Old posts live in `archivedBlogsData.js`; don't move them back to make old URLs work, because `getBlogBySlug` already resolves them. `status` controls exposure: `preview` is visible but `noindex` and left out of the sitemap, and `published` is indexable. Discovery surfaces (blog index, Home teaser, command palette, related articles, sitemap) must use the selector functions exported from `blogsData.js`, not the raw arrays. See `docs/blog-authoring.md`; its HTML-`content` description predates the structured JSON format. Before publishing, run `npm run sync:blog-registry` (the API accepts support only for articles in it), `npm run test:blog`, `npm run build` and `git diff --check`.
- **How this site works** (`/projects/dev-portfolio`): `src/data/portfolioStudy.ts` (D-241, D-243). When you change the chat, payment or build flow, update it. After adding tests run `npm run study:counts`. Then run `npm run chat:index`. It is public: no limits, keys or private addresses.
- **Project drawings:** `src/data/projectDiagrams.ts` (boxes, arrows with their words, `stack` for the order on phones, `flow` for the dot's order); geometry and timing in `src/lib/diagram.ts` (D-253, D-254). Draw only what the project's code does, not its README. `npm run test:ui` checks them.
- **`gauravData.json`** (`public/data/`, `backend/data/`): not site data. It carries the copyright trap that `DMCA.md` relies on. Don't delete or "correct" it.
- **AI-discovery files:** `llms.txt`, `llms-full.txt`, `src/lib/pageDates.json` and each page's `.md` copy are generated by the build from the rendered pages (D-234); never edit them. `openapi.json` and the rest of `.well-known/` are hand-maintained.
- **Site address:** change `url` in `src/lib/site.json` only, then run `npm run build` (it asks for `npm run og:render`) and `npm run chat:index`. Elsewhere use `SITE_URL` or `absoluteUrl()`.
- **Share images:** `scripts/og/covers.mjs`. After changing a page's title or summary, run `npm run og:render` (needs Chrome); the build fails until you do.
- **Build output:** production builds obfuscate our JS chunks and stamp a copyright banner (`vite.config.js`). Keep the `console.log` watermark in `App.jsx`, which is why console output isn't stripped.

## Conventions

- Conventional Commits (`feat(ui): …`, `fix(navbar): …`). Branches are `feat/…` or `fix/…`.
- Use Tailwind with the design tokens in `docs/redesign/01-design-tokens.md`. `npm run check:design` fails on the previous design's colours and fonts.

## Redesign (in progress, branch `feat/redesign`)

The spec is `docs/redesign/`. Before any redesign work, read `01-design-tokens.md` (Part B), `09-build-plan.md` (ordered tasks) and the doc for the part you are building. `docs/DESIGN.md`, `docs/PLAN.md` and the redesign phases in `docs/PROGRESS.md` describe the previous design and are history only (D-201). Where they disagree, `docs/redesign/` wins.

Do the tasks in order, one at a time. After each one, run its checks, show the owner the result and **wait for a go-ahead**. Record decisions in `docs/DECISIONS.md`.

- **Mechanics:** the design tokens are in `src/styles/tokens.css` (`:root`, and `:root.dark` for dark), the only place they are defined. The previous design is gone (task 14, D-222). The theme rule is in `src/lib/theme.ts` and in the head script in `index.html`: change both, then run `npm run test:theme` and `npm run build:csp`. Inner pages start with `BackRow`. The share image is `scripts/og/template.mjs` (`npm run og:render`).
- **Colour:** neutral pages in light and dark, following the OS until the visitor chooses. Colour is data: one accent per project, set with `--accent-base`. The navbar, buttons, focus ring and posts stay neutral, except the navigation's rose thread (`--thread`, D-246) and the stitched edge of Home's services (D-247). No lime.
- **Type:** Newsreader (titles, post body), Inter (interface), JetBrains Mono (dates, tools, labels, code). Self-hosted woff2 from the official releases, each with its licence file.
- **Layout:** one 768px column (the footer is full width, D-246) with 1px hairlines and a 4px spacing base. Radius is `7.6 / 9.6 / 12 / 16`. Shadows are tokens only: dialogs, buttons and the assistant's pill (D-255).
- **Signature:** the running stitch (6px on, 4px off) means "live or under your hand". Resting dividers stay solid. No other decorative device.
- **Motion:** 400ms entrances, 10px rise, 80ms stagger, once, with `cubic-bezier(.22,1,.36,1)`. Tokens live only in `tokens.css` and `src/lib/motion.js`. Animate transform and opacity only, except where `06-animations-interactions.md` says otherwise. `prefers-reduced-motion` covers every animation.
- **Hero:** the heading and lede (the LCP candidates) paint at full opacity on the first frame and never fade in; they may only rise 12px or less.
- **Reveals:** content is visible by default, hidden only under a JS-added class, with a timeout fail-safe.
- **Banned:** gradients as colour, gradient text, glassmorphism, glows, emoji icons, card-in-card, 3-icon feature rows, generic bento, `// comment` labels, ALL-CAPS eyebrows, ghost or marquee text, custom cursors.
- **The reference site (avichal.me):** use it only for layout, spacing, motion and interaction quality; colours and fonts are shared by the owner's choice. Sections, names, order, content and features come from this website (`12-content-audit.md`). Don't add something because the reference has it, and never copy its text, images, write-ups, code or rocket toggle.
- **Nothing disappears:** no page, section or feature the site has today is removed or moved unless the owner approved it in `12-content-audit.md`.
- **Services:** text and prices come only from `src/data/servicesData.js` and `backend/data/servicePricing.json`. Don't invent services, prices, delivery times, clients or testimonials, and don't change how booking, sign-in or payment work.
- **Content:** use only facts already in the repo data. English only. Don't invent numbers or claims. Drafted project facts are in `11-project-facts.md`; items marked "Check" need the owner's answer before they go live.
- **Conversion:** each task fully converts what it touches and deletes the old styles; never leave a page half-migrated.
- Don't reformat `src/data/projectsData.js`, because `scripts/generate-sitemap.js` regex-parses `slug:`.
