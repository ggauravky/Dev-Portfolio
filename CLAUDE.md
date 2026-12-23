# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Frontend (repo root, ESM):
- `npm run dev` - Vite dev server on :5173
- `npm run build` - generates image variants and `public/sitemap.xml`, runs `vite build`, then the CSP-hash check and `scripts/seo-check.mjs` (per-URL head/JSON-LD/share-image check; `npm run check:seo` alone). This is the only CI gate (`.github/workflows/ci.yml`, Node 22).
- `npm run test:auth` - Google sign-in client: nonce handling, One Tap moments and prompt pauses; `/login` states and the `/backend` proxy
- `npm run test:blog` - `node --test scripts/blog-data.test.mjs`
- `npm run test:botid` - bot check: verdict policy, protected routes, browser side (D-200)
- `npm run test:resilience` - request deadlines and error kinds, sign-in status text, chat stream failures (D-198). Call the API through `src/lib/request.js`, never a bare `fetch`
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

`server.js` mounts only the contact, newsletter, auth, blog, activity and payment routers. The backend has no AI chat endpoint (the old one was removed in `0d4b615`; its leftovers were deleted on `fix/backend-hardening`). The site assistant is the Vercel function `api/chat.js`, with its logic in `lib/chat/` (router, memory, structured records, evidence, limits; D-134) and every limit in `lib/chat/config.js`; run `npm run test:chat`. Counts and filters come from the structured `records` in the index, never from a model. Its main source is the owner's knowledge base `lib/chat/knowledge-base.json` (D-109): after editing it or the site data, run `npm run chat:index` (needs `GEMINI_API_KEY` in `.env.local`) so `corpus-index.json` is re-embedded. Express 4 doesn't catch async rejections, so wrap any async handler without its own try/catch in `utils/asyncHandler.js`; an unhandled rejection shuts the production process down.

**Adding a client route:** register it in `src/App.jsx`, add its title/description to `STATIC` in `src/lib/seo.js`, and add an explicit rewrite to `/<route>/index.html` in `vercel.json`. The build (`scripts/route-heads.js`) writes `dist/<route>/index.html` with that route's own head (title, canonical, OG, JSON-LD) for every entry in `src/lib/seoRoutes.js`; dynamic routes (`/projects/:slug`, `/blog/:slug`, `/services/:slug`) rewrite to `/<path>/index.html`, so an unknown slug has no file and returns the real 404. A route without a rewrite returns a 404 in production.

The full payment and auth design is in `docs/ARCHITECTURE.md`. These invariants matter when editing:
- **Payments:** the price always comes from `backend/data/servicePricing.json`, and amounts sent by the browser are ignored. The checkout callback is not proof of payment. `/api/payment/verify` and the Razorpay webhook (raw-body signature check, idempotent on `x-razorpay-event-id`) both go through the single finalizer in `services/payment/paymentFinalizationService.js`. A failed email must never change the paid state.
- **Auth:** the Google ID token is verified server-side and users are matched on Google `sub` (`User.googleId`). The session is a backend-issued JWT in the HttpOnly cookie `portfolio_session`, so frontend JS never sees it. State-changing auth routes require an exact trusted `Origin` (`config/trustedOrigins.js`, `AUTH_ALLOWED_ORIGINS`), and wildcard origins are rejected on purpose. The frontend fetches the Google client ID from `GET /api/auth/config`, so there is no `VITE_GOOGLE_CLIENT_ID`. Every Google credential must carry a single-use nonce from `POST /api/auth/google/nonce` (D-190), and logout revokes the session's `jti`; both live in the `SpentAuthToken` collection. One Tap is behind `GOOGLE_ONE_TAP_ENABLED` on the backend. `/login` uses the server-side code flow with PKCE (`services/auth/googleOAuthService.js`, D-194); its callback redirects only to the fixed `/login?status=` paths.
- Secrets never go in `VITE_*` variables. Env vars are documented in `docs/DEPLOYMENT.md` and `backend/.env.example`.

## Content and data

- **Blog:** current articles are structured JSON in `src/data/blogs/*.json` (with `sections[].blocks`). Each one is imported into `src/data/blogsData.js` and run through `normalizeStructuredArticle`, which computes `readTime` and `date`. Old posts live in `archivedBlogsData.js`; don't move them back to make old URLs work, because `getBlogBySlug` already resolves them. `status` controls exposure: `preview` is visible but `noindex` and left out of the sitemap, and `published` is indexable. Discovery surfaces (blog index, Home teaser, command palette, related articles, sitemap) must use the selector functions exported from `blogsData.js`, not the raw arrays. See `docs/blog-authoring.md`; its HTML-`content` description predates the structured JSON format. Before publishing, run `npm run sync:blog-registry` (the API accepts support only for articles in it), `npm run test:blog`, `npm run build` and `git diff --check`.
- **Portfolio JSON copies:** `data/`, `public/data/` and `api/data/` hold identical copies of `portfolioData.json`, while `backend/data/portfolioData.json` has diverged. If you edit one, check whether the others need the same change.
- **AI-discovery files:** `public/llms.txt`, `llms-full.txt`, `openapi.json` and `.well-known/` are hand-maintained. Update them when public pages or APIs change.
- **Build output:** production builds obfuscate our JS chunks and stamp a copyright banner (`vite.config.js`). Keep the `console.log` watermark in `App.jsx`, which is why console output isn't stripped.

## Conventions

- Conventional Commits (`feat(ui): …`, `fix(navbar): …`). Branches are `feat/…` or `fix/…`.
- Use Tailwind with the "Obsidian" design tokens: `#070708` background and `#c5f82a` accent. (Being replaced by the v2 tokens in `docs/DESIGN.md`; once Phase A lands, those win.)

## Redesign v2 (in progress, branch `redesign/v2`)

Before any redesign work, read `docs/REPO_MAP.md`, `docs/DESIGN.md` (direction A - Monograph) and `docs/PROGRESS.md`; the plan is `docs/PLAN.md`. Do one phase per session, run its quality gates, then update `docs/PROGRESS.md` and `docs/DECISIONS.md`.

Anti-slop rules:
- Banned: gradients and gradient text, glassmorphism, glow and coloured shadows, emoji icons, card-in-card, 3-icon feature rows, generic bento, pills (except the dock, buttons and a status dot), `// comment` labels, ALL-CAPS eyebrows, and ghost or marquee text.
- The lime accent `#C2EE3A` has one job, "live / current" (the current page in the dock, the availability dot, the current role, link hover, focus ring), and covers less than 5% of a screen.
- Use 1px hairlines, not shadows; there is one shadow token, for dialogs. Radius is `0/4/8`, and spacing is on 8px (`8 16 24 32 48 64 96 128`).
- Fonts are chosen in P2 from a type specimen (D-032; see DESIGN.md "Type"), self-hosted as woff2. Never use Inter, Roboto, Arial, Space Grotesk, Poppins, Montserrat or Playfair.
- Use only facts already in the repo data. Don't invent numbers or claims, and remove filler stats.
- The **Signature layer** (S1–S8 in DESIGN.md) is mandatory. At most 3 motion "moments" per page. Every phase fully converts what it touches and deletes the old styles; never leave a page half-migrated.
- Motion tokens live only in `src/lib/motion.js` (UI 160/280/520 ms with `cubic-bezier(.22,1,.36,1)`; arrivals `MOTION` 720/680/220/460 ms with `cubic-bezier(.16,1,.3,1)`, D-147). Respect `prefers-reduced-motion`, and animate transform/opacity only. The one exception is the S6 hero-name font axis (D-031). The hero heading and lede (the LCP candidates) paint at full opacity on the first frame and never fade in; they may only rise ≤ 12px (D-147).
- Reveals: content is visible by default, hidden only under a JS-added class, with a timeout fail-safe; never hide content permanently.
- Don't reformat `src/data/projectsData.js`, because `scripts/generate-sitemap.js` regex-parses `slug:`.
